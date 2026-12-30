import {
  AccountError,
  askCode,
  refusal,
  signIn,
  signOut,
  TOO_MANY_CODES,
} from '../../account-client';
import { downloadAccountData } from '../../account-data';
import { typeOver } from '../../account-fields';
import { CODE_WAIT } from '../../account-format';
import {
  isCode,
  newCodeIn,
  nextSecond,
  reason,
  syncedLine,
  syncNote,
  type Limit,
} from '../../account-words';
import { track } from '../../analytics';
import { byId, REPEAT_MS } from '../../dom';
import { pause } from '../../http';
import { onlineAttempt } from '../../offline';
import { PREFERENCE, readPreference, writePreference } from '../../preferences';
import {
  bindSyncAccount,
  libraryChanges,
  setSyncActive,
  stopSync,
  syncAccount,
  type SyncAccount,
} from '../../saved-routes';
import { notify, type SnackbarKind } from '../../snackbar';
import {
  confirmedOutcome,
  isSyncing,
  requestSync,
  syncNow,
  syncOutcome,
  type SyncOutcome,
} from '../../sync';
import {
  dropPass,
  readyCheck,
  turnstilePass,
  type ReadyCheck,
} from '../../turnstile';
import { Store } from '../../session/store';
import { focusOn } from './focus-on';

/** The sign-in's buttons, by their ids. */
export type SignInButton =
  'account-send' | 'account-sign-in' | 'account-resend';

export interface AccountView {
  /** What the device knows of the account was read at least once. */
  read: boolean;
  known: SyncAccount | undefined;
  email: string;
  /** The address a code was sent to, while the sign-in asks for it. */
  codeEmail: string | null;
  code: string;
  /** Another object with each code sent. */
  turn: object;
  /** The code typed was refused, until it is changed. */
  wrongCode: boolean;
  /** The code sent signs in by itself once whole: only its first try does, as
   * it has few and correcting one digit makes it whole again. */
  byItself: boolean;
  /** What each button whose request is under way is doing, in English. */
  working: Partial<Record<SignInButton, string>>;
  /** The limits reached by asking for a code and by signing in. */
  codeLimit: Limit | null;
  signInLimit: Limit | null;
  exporting: boolean;
  /** What this page's last sync came to, read with `known`. */
  outcome: SyncOutcome;
  /** This page is at a sync, asked for or not. */
  syncing: boolean;
  /** What a screen reader hears of the sync asked for, in English. */
  syncSaid: string;
  /** What the area says below all of it, in English. */
  message: string;
}
/** The account signed in to, null while signed out. */
export const accountOf = ({ known }: AccountView): SyncAccount | null =>
  known?.active === true ? known : null;

/** The limit that holds `button` now: a code's only for its address, so one
 * typed wrong can be corrected meanwhile. */
export function limitOf(view: AccountView, button: SignInButton): Limit | null {
  const signing = button === 'account-sign-in';
  const limit = signing ? view.signInLimit : view.codeLimit;
  if (!limit || limit.until <= Date.now()) return null;
  if (signing) return limit;
  // Sign in goes to the code already sent instead.
  if (button === 'account-send' && limit.spacing) return null;
  const address =
    button === 'account-send' ? addressOf(view.email) : view.codeEmail;
  return limit.email === address ? limit : null;
}
/** Whether `button` takes no tap: at work, as the code step's other one is,
 * or held by a limit. */
export function heldBack(view: AccountView, button: SignInButton): boolean {
  const { working } = view;
  const busy =
    button === 'account-send'
      ? working[button]
      : (working['account-sign-in'] ?? working['account-resend']);
  return busy !== undefined || limitOf(view, button) !== null;
}
const addressOf = (typed: string) => typed.trim().toLowerCase();
/** The address the email field starts with: the last one that signed in with a
 * code in this browser. Browsers that signed in before it was kept have only
 * the account's, which a code was then the only way to sign in to. */
const rememberedEmail = (known: SyncAccount | undefined) =>
  readPreference(PREFERENCE.signInEmail) ?? known?.email ?? '';
const TITLE = 'account-title';
/** Better Auth's error for a code that is not the one sent. */
const WRONG_CODE = 'INVALID_OTP';
/** How long what is said of a sync stays empty at each press, so the same
 * words are heard again. */
const SAID_AGAIN_MS = 100;

/**
 * My account (docs/ACCOUNTS.md): the sign-in, by a code sent to an email, and
 * the account signed in to, for as long as the page lives.
 */
export class AccountStore extends Store<AccountView> {
  /** Whether the area shows: only then does Turnstile check. */
  private shown = false;
  /** The sign-in is in view: the area shows, signed out. */
  private signingIn = false;
  /** Turnstile in the sign-in, ready with the first code's pass. */
  private check: ReadyCheck | null = null;
  /** The first code's request under way, and New code's. */
  private request: { sending: boolean } | null = null;
  private resending: object | null = null;
  /** The addresses whose last code had its one try by itself, or lost it. */
  private readonly tried = new Set<string>();
  /** The code last sent, by itself or not, and when last pressed. */
  private pressed: { code: string; at: number } | null = null;
  /** Takes the sign-in's last notice away, if it still shows. */
  private dropNotice: () => void = () => undefined;
  /** What that notice is about and when it was last to be said. */
  private lastTold: { about: unknown; at: number } | null = null;
  /** The limit it speaks of. */
  private told: Limit | null = null;
  private limitTimer: number | undefined;
  private waitOnline = onlineAttempt();
  /** A press of Sync now waits for its end. */
  private syncAsked = false;
  /** The last read of what the device knows of the account. */
  private reading: Promise<void> = Promise.resolve();
  private reads = 0;

  constructor() {
    super({
      read: false,
      known: undefined,
      email: '',
      codeEmail: null,
      code: '',
      turn: {},
      wrongCode: false,
      byItself: true,
      working: {},
      codeLimit: null,
      signInLimit: null,
      exporting: false,
      outcome: syncOutcome(undefined),
      syncing: false,
      syncSaid: '',
      message: '',
    });
    for (const change of ['account', 'synced'])
      libraryChanges.addEventListener(change, () => void this.read());
    libraryChanges.addEventListener('syncing', () => {
      // Its end shows with what it came to, read again.
      if (!isSyncing()) void this.read();
      else
        this.show({
          syncing: true,
          syncSaid: this.syncAsked ? 'Syncing…' : '',
        });
    });
    // Another tab may have synced, or signed out, meanwhile.
    const seenAgain = () => {
      if (
        this.shown &&
        accountOf(this.snapshot()) &&
        document.visibilityState === 'visible'
      )
        void this.read();
    };
    window.addEventListener('focus', seenAgain);
    document.addEventListener('visibilitychange', seenAgain);
  }

  /** Reads what the device knows of the account and, while the area shows,
   * whether all of it is there. */
  read(): Promise<void> {
    return (this.reading = this.readAs(++this.reads));
  }
  private async readAs(turn: number): Promise<void> {
    let known;
    try {
      known = await syncAccount();
    } catch {
      // Unread, it is not signed out: what is shown stays.
      if (accountOf(this.snapshot())) return;
    }
    const outcome = this.shown
      ? await confirmedOutcome(known)
      : syncOutcome(known);
    // Another one began since: what it finds is newer.
    if (turn !== this.reads) return this.reading;
    const focused =
      this.shown && byId('account-in').contains(document.activeElement);
    this.show({ read: true, known, outcome, syncing: isSyncing() });
    const signedOut = !accountOf(this.snapshot());
    // The control it was on went with the account's rows.
    if (focused && signedOut) this.focusTitle();
    this.signInView(this.shown && signedOut);
  }
  /** The area's title takes the focus, with no keyboard. */
  private focusTitle(): void {
    focusOn(TITLE, { preventScroll: true });
  }
  /** The sheet over the area closed: reads the account again. The browser
   * gives the focus back to the button that opened it, which a session that
   * ended meanwhile took away: the title takes it then. */
  async sheetClosed(): Promise<void> {
    await this.read();
    if (!this.shown || accountOf(this.snapshot())) return;
    // Until it next lays the page out, a browser may still name what had the
    // focus in the closed sheet.
    const at = document.activeElement;
    if (!at || at === document.body || !at.getClientRects().length)
      this.focusTitle();
  }
  async enter(): Promise<void> {
    this.shown = true;
    this.show({ message: '', syncSaid: '' });
    await this.read();
  }
  leave(): void {
    this.shown = false;
    this.signInView(false);
  }
  /**
   * The sign-in comes into view with no field focused, so no keyboard comes
   * up by itself; Turnstile starts its check as it does, and goes with it.
   */
  private signInView(on: boolean): void {
    if (on === this.signingIn) return;
    this.signingIn = on;
    if (!on) {
      this.check?.remove();
      this.check = null;
      // A code still waiting for that check is not asked for any more; one
      // already asked for goes on.
      if (this.request && !this.request.sending) {
        this.request = null;
        this.progress('account-send');
      }
      return;
    }
    const { codeEmail, email, known } = this.snapshot();
    if (!codeEmail && !email) this.show({ email: rememberedEmail(known) });
    this.checkAhead();
  }
  private checkAhead(): ReadyCheck {
    return (this.check ??= readyCheck(byId('account-out-check')));
  }

  /** `button` is `doing` that; nothing, once it ended. */
  private progress(button: SignInButton, doing?: string): void {
    const working = { ...this.snapshot().working };
    if (doing) working[button] = doing;
    else delete working[button];
    this.show({ working });
  }
  /** Draws again as a limit ends and, for New code, at each of its seconds. */
  private followLimits(): void {
    clearTimeout(this.limitTimer);
    const { codeLimit, signInLimit, codeEmail } = this.snapshot();
    const next = Math.min(
      ...[codeLimit, signInLimit].flatMap((limit) => {
        const left = limit ? limit.until - Date.now() : 0;
        if (!limit || left <= 0) return [];
        const counts = limit.spacing && limit.email === codeEmail;
        return [counts ? nextSecond(limit) : left];
      }),
    );
    if (next === Infinity) return;
    this.limitTimer = window.setTimeout(() => {
      if (this.told && this.told.until <= Date.now()) this.clearNotice();
      this.show({});
      this.followLimits();
    }, next);
  }
  private clearNotice(): void {
    this.dropNotice();
    this.dropNotice = () => undefined;
    this.lastTold = null;
    this.told = null;
  }
  /**
   * Says an outcome of the sign-in in the snackbar, its only place, so the
   * form moves nothing and a screen reader says it once; `from`, by its id,
   * gets the focus back from its ×. Enter held down says what it is `about`
   * only once.
   */
  private tell(
    kind: SnackbarKind,
    message: string,
    from: string,
    about: unknown = message,
  ): void {
    const at = Date.now();
    const { lastTold } = this;
    this.lastTold = { about, at };
    if (lastTold && lastTold.about === about && at - lastTold.at < REPEAT_MS)
      return;
    this.told = null;
    this.dropNotice = notify({ kind, message, from: byId(from) });
  }
  /** Whether `button` takes no tap now; one a limit holds says why. */
  private held(button: SignInButton): boolean {
    // The timer may be late, as on a phone that was locked.
    this.show({});
    const view = this.snapshot();
    if (!heldBack(view, button)) return false;
    const limit = limitOf(view, button);
    if (!limit || Object.keys(view.working).length) return true;
    if (limit.spacing) this.tell('info', `${newCodeIn(limit)}.`, button, limit);
    else
      this.tell(
        'error',
        refusal(
          429,
          undefined,
          limit.until - Date.now(),
          button === 'account-sign-in' ? undefined : TOO_MANY_CODES,
        ),
        button,
        limit,
      );
    this.told = limit;
    return true;
  }
  /** Says why `button`'s request failed, and holds it for as long as a limit
   * reached asks, whether or not the notice still shows. */
  private refused(
    button: SignInButton,
    error: unknown,
    address: string,
    from: string = button,
  ): void {
    this.tell('error', reason(error), from);
    if (!(error instanceof AccountError) || !error.wait) return;
    if (error.code === CODE_WAIT) {
      this.spaceCodes(address, error.wait);
      return;
    }
    const limit = { until: Date.now() + error.wait, email: address };
    this.show(
      button === 'account-sign-in'
        ? { signInLimit: limit }
        : { codeLimit: limit },
    );
    this.told = limit;
    this.followLimits();
  }
  /** Another code may go to `address` in `wait` ms; null, at once. */
  private spaceCodes(address: string, wait: number | null): void {
    if (wait === null) return;
    this.show({
      codeLimit: { until: Date.now() + wait, email: address, spacing: true },
    });
    this.followLimits();
  }
  /** Shows the code step for `address`. */
  private codeSent(address: string, wait: number | null): void {
    this.show({
      codeEmail: address,
      code: '',
      turn: {},
      wrongCode: false,
      byItself: !this.tried.has(address),
    });
    this.spaceCodes(address, wait);
    this.followLimits();
    if (this.signingIn) focusOn('account-otp');
  }

  /** The account of `address` was deleted: the field forgets it too. */
  forgetEmail(address: string): void {
    if (readPreference(PREFERENCE.signInEmail) === addressOf(address))
      writePreference(PREFERENCE.signInEmail, null);
    if (addressOf(this.snapshot().email) === addressOf(address))
      this.show({ email: '' });
  }
  typeEmail(email: string): void {
    this.show({ email });
    // Another address: a limit the last one reached does not hold it.
    if (this.told && !limitOf(this.snapshot(), 'account-send'))
      this.clearNotice();
  }
  /** Types the code, and signs in with the first one that gets whole, if it is
   * `clear` that what was entered is that code. */
  typeCode(code: string, clear: boolean): void {
    this.show({ code, wrongCode: false });
    const { byItself, codeEmail } = this.snapshot();
    if (!byItself || !isCode(code)) return;
    // In doubt, or held back, as while New code is asked for: never sent later
    // by itself.
    if (!clear || this.held('account-sign-in')) this.triedCode(codeEmail);
    else this.confirm();
  }
  /** The code sent to `address` had its one try by itself, or lost it. */
  private triedCode(address: string | null): void {
    if (address) this.tried.add(address);
    this.show({ byItself: false });
  }
  /** Back to the code, which typing replaces. */
  private correctCode(): void {
    this.show({ wrongCode: true });
    typeOver(focusOn('account-otp'));
  }

  /** Asks for the first code, for the address typed. */
  ask(): void {
    if (this.held('account-send')) return;
    const { email, codeLimit } = this.snapshot();
    const address = addressOf(email);
    const field = byId<HTMLInputElement>('account-email');
    if (!field.checkValidity() || !address.includes('@')) {
      this.tell('error', 'Enter a valid email address.', 'account-email');
      field.focus();
      return;
    }
    this.clearNotice();
    // A code went there less than a minute ago: back to it, asking nothing.
    if (
      codeLimit?.spacing &&
      codeLimit.email === address &&
      codeLimit.until > Date.now()
    ) {
      this.codeSent(address, null);
      this.tell('info', refusal(429, CODE_WAIT, null), 'account-otp');
      return;
    }
    const check = this.checkAhead();
    const own = { sending: false };
    this.request = own;
    // Answers the tap at once. With the check's pass ready, as it mostly is,
    // the code is asked for before this is drawn.
    this.progress('account-send', 'Wait for the check…');
    // Still waiting: the field lets its keyboard go, which would cover what
    // the check may ask.
    setTimeout(() => {
      if (
        this.request === own &&
        !own.sending &&
        document.activeElement === field
      )
        byId('account-send').focus({ preventScroll: true });
    });
    const settled = (then: () => void) => {
      if (this.request !== own) return;
      this.request = null;
      this.progress('account-send');
      then();
    };
    void askCode(address, check, () => {
      own.sending = true;
      this.progress('account-send', 'Sending code…');
    }).then(
      (wait) =>
        settled(() => {
          this.tried.delete(address);
          this.codeSent(address, wait);
          this.tell('success', 'Code sent.', 'account-otp');
        }),
      (error: unknown) =>
        settled(() => {
          // The pass went with this request: another try needs its own.
          this.check?.renew();
          // Sent from elsewhere, or before a reload: that code is the one to
          // type, and New code waits.
          if (error instanceof AccountError && error.code === CODE_WAIT) {
            this.codeSent(address, error.wait ?? null);
            this.tell('info', error.message, 'account-otp');
          } else this.refused('account-send', error, address);
        }),
    );
  }
  /** Asks for another code for the same address. */
  askAgain(): void {
    const { codeEmail: address } = this.snapshot();
    if (!address || this.held('account-resend')) return;
    this.clearNotice();
    this.progress('account-resend', 'Wait for the check…');
    const own = {};
    this.resending = own;
    const settled = (then: () => void) => {
      if (this.resending !== own) return;
      this.resending = null;
      this.progress('account-resend');
      then();
    };
    const check = {
      pass: () =>
        turnstilePass(byId('account-code-check'), byId('account-resend')),
    };
    void askCode(address, check, () =>
      this.progress('account-resend', 'Sending code…'),
    ).then(
      (wait) =>
        settled(() => {
          this.tried.delete(address);
          this.show({
            code: '',
            turn: {},
            wrongCode: false,
            byItself: true,
          });
          this.spaceCodes(address, wait);
          this.tell('success', 'Code sent.', 'account-resend');
        }),
      (error: unknown) =>
        settled(() => this.refused('account-resend', error, address)),
    );
  }
  /**
   * Back to the email step with the address to correct: nothing is sent until
   * Sign in, not even a new code still waiting for its check.
   */
  editEmail(): void {
    const { codeEmail, working } = this.snapshot();
    if (!codeEmail || working['account-sign-in']) return;
    if (this.resending) {
      this.resending = null;
      dropPass();
      this.progress('account-resend');
    }
    this.clearNotice();
    this.show({ email: codeEmail, codeEmail: null });
    this.followLimits();
    // In the tap itself, so a phone brings its keyboard up.
    const field = focusOn<HTMLInputElement>('account-email');
    // Set anew, so the caret is at its end.
    field.value = '';
    field.value = codeEmail;
    this.check?.renew();
  }
  /** Signs in with the code typed. */
  confirm(): void {
    const { code, codeEmail: address, wrongCode } = this.snapshot();
    // A double tap, Enter held down or pressed right after the sixth digit:
    // one press with it, even when the first request failed in between.
    const at = Date.now();
    const repeated =
      this.pressed?.code === code && at - this.pressed.at < REPEAT_MS;
    if (this.pressed?.code === code) this.pressed.at = at;
    if (this.held('account-sign-in')) return;
    if (!isCode(code) || !address) {
      this.correctCode();
      this.tell('error', 'Enter the 6-digit code.', 'account-otp');
      return;
    }
    // Refused already, as when Enter comes after the code went by itself:
    // the same one again would only take another of its tries.
    if (wrongCode) {
      this.correctCode();
      this.tell('error', refusal(400, WRONG_CODE, null), 'account-otp');
      return;
    }
    if (repeated) return;
    this.pressed = { code, at };
    this.clearNotice();
    this.progress('account-sign-in', 'Signing in…');
    void signIn(address, code).then(
      async (user) => {
        writePreference(PREFERENCE.signInEmail, address);
        track('account_used', { action: 'signed_in' });
        await bindSyncAccount(user.id, {
          active: true,
          email: user.email,
          signedInAt: new Date().toISOString(),
        });
        // Signed in: My account shows the address and the first sync, from
        // its title, as the sign-in's button is gone.
        this.show({ message: '', codeEmail: null });
        await this.read();
        this.progress('account-sign-in');
        this.focusTitle();
        await syncNow();
        await this.read();
      },
      (error: unknown) => {
        this.progress('account-sign-in');
        this.triedCode(address);
        // The field first: what is said after the focus moves is not cut.
        // One changed meanwhile was not refused, and stays as it is.
        const wrong =
          error instanceof AccountError && error.code === WRONG_CODE;
        if (wrong && this.snapshot().code === code) this.correctCode();
        this.refused(
          'account-sign-in',
          error,
          address,
          wrong ? 'account-otp' : 'account-sign-in',
        );
      },
    );
  }

  /**
   * Asks for a sync now. My account shows how it ended, and says it once to
   * screen readers; a press that asks for nothing says nothing.
   */
  async sync(): Promise<void> {
    const asked = requestSync();
    if (!asked) return;
    this.syncAsked = true;
    this.show({ syncSaid: '' });
    await Promise.all([asked, pause(SAID_AGAIN_MS)]);
    this.syncAsked = false;
    await this.read();
    const { known, outcome } = this.snapshot();
    if (known?.active)
      this.show({
        syncSaid:
          syncNote(known, outcome, !navigator.onLine) ??
          syncedLine(known, outcome, false).text,
      });
    // The session ended, in this tab or another; a sign-out has said its own.
    else if (known?.signedInAt) await this.ended();
  }

  /** Signs out, keeping what is on this device. */
  signOut(): void {
    // Offline, the session ends on the Worker once the connection returns;
    // syncing stops here at once either way.
    const end = () => void signOut().catch(() => undefined);
    const waits = this.waitOnline(end);
    if (!waits) end();
    track('account_used', { action: 'signed_out' });
    void stopSync().then(async () => {
      this.show({ message: '' });
      await this.read();
      // The button pressed is gone.
      this.focusTitle();
      if (waits)
        this.tell(
          'info',
          'Signed out on this device. Keep this page open: the account ends the session once you are online.',
          TITLE,
        );
      else
        this.tell(
          'success',
          'Signed out. Your routes stay on this device.',
          TITLE,
        );
    });
  }
  /** The Worker refused the session: it is over here too. Told in any area,
   * the focus moves only in this one. */
  async ended(): Promise<void> {
    await setSyncActive(false);
    await this.read();
    if (this.shown) this.focusTitle();
    this.tell('error', 'Your session ended. Sign in again.', TITLE);
  }
  /** Hands the account's data over from the button `from`, telling `say` what
   * is to be said beside it. */
  download(
    from = 'account-export',
    say = (message: string) => this.show({ message }),
  ): void {
    if (this.snapshot().exporting) return;
    say('');
    this.show({ exporting: true });
    void downloadAccountData(() => this.show({ exporting: false })).then(
      ({ message, started }) => {
        if (started) this.tell('success', message, from);
        else if (message) say(message);
      },
    );
  }
}
