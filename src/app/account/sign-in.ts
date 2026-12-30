import {
  AccountError,
  askCode,
  refusal,
  signIn,
  signOut,
  TOO_MANY_CODES,
} from '../../account-client';
import { downloadAccountData } from '../../account-data';
import { keepTyped, typeOver } from '../../account-fields';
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

/** What asks for something in the sign-in, by its id: its buttons, and the
 * code's field, which signs in. */
export type SignInControl = 'account-send' | 'account-otp' | 'account-resend';

export interface AccountView {
  /** What the device knows of the account was read at least once. */
  read: boolean;
  known: SyncAccount | undefined;
  email: string;
  /** The address a code was sent to, while the sign-in asks for it. */
  codeEmail: string | null;
  code: string;
  /** The code typed was refused, until it is changed. */
  wrongCode: boolean;
  /** What each control whose request is under way is doing, in English. */
  working: Partial<Record<SignInControl, string>>;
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
export function limitOf(
  view: AccountView,
  button: SignInControl,
): Limit | null {
  const signing = button === 'account-otp';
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
export function heldBack(view: AccountView, button: SignInControl): boolean {
  const { working } = view;
  const busy =
    button === 'account-send'
      ? working[button]
      : (working['account-otp'] ?? working['account-resend']);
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
/** Its errors for a code sent that takes no more tries. */
const SPENT_CODE = ['OTP_EXPIRED', 'TOO_MANY_ATTEMPTS'];
/** Why a sign-in failed. With no answer about the code, how to send it again,
 * also on a keyboard with no Enter, such as an iPhone's. */
const uncheckedReason = (error: unknown) =>
  error instanceof AccountError && error.status && error.status < 500
    ? reason(error)
    : 'Could not check the code. Check your connection and type it again.';
/** A code corrected in its middle goes once no other digit follows for this
 * long, as each one leaves six and there are few tries. */
const CORRECTION_MS = 1000;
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
  /** The codes the server said are wrong, of the last code sent to `address`:
   * none is sent again. Only here, for as long as that code is the last. */
  private wrong = { address: '', codes: new Set<string>() };
  /** The whole code entered during another request, sent once it fails. */
  private waiting: string | null = null;
  /** The wait of a code corrected before its last digit. */
  private correcting: number | undefined;
  /** The code last sent, and when last entered. */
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
      wrongCode: false,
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
  private progress(button: SignInControl, doing?: string): void {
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
  private held(button: SignInControl): boolean {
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
          button === 'account-otp' ? undefined : TOO_MANY_CODES,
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
    button: SignInControl,
    error: unknown,
    address: string,
    message = reason(error),
  ): void {
    this.tell('error', message, button);
    if (!(error instanceof AccountError) || !error.wait) return;
    if (error.code === CODE_WAIT) {
      this.spaceCodes(address, error.wait);
      return;
    }
    const limit = { until: Date.now() + error.wait, email: address };
    this.show(
      button === 'account-otp' ? { signInLimit: limit } : { codeLimit: limit },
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
  /** Shows the code step for `address`, `again` with the code it had. */
  private codeSent(address: string, wait: number | null, again = false): void {
    if (!again || this.wrong.address !== address) this.newCode(address);
    this.show({ codeEmail: address, code: '', wrongCode: false });
    this.pressed = null;
    this.spaceCodes(address, wait);
    this.followLimits();
    if (this.signingIn) focusOn('account-otp');
  }

  /** Another code went to `address`: what is known of the last one goes. */
  private newCode(address: string): void {
    clearTimeout(this.correcting);
    this.wrong = { address, codes: new Set() };
    this.waiting = null;
    this.pressed = null;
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
  /** Types the code, and signs in with each one that gets whole, if it is
   * `clear` that what was entered is that code: at once, or in a moment when
   * `more` digits may follow. */
  typeCode(code: string, clear: boolean, more = false): void {
    clearTimeout(this.correcting);
    this.show({ code, wrongCode: false });
    this.waiting = null;
    // Entered again after a change, it is no repeated press.
    if (this.pressed?.code !== code) this.pressed = null;
    if (!isCode(code)) return;
    if (clear && more)
      this.correcting = window.setTimeout(() => this.confirm(), CORRECTION_MS);
    else if (clear) this.confirm();
    // It may be another number, and a code has few tries.
    else {
      this.codeOver();
      this.tell('info', 'Check the code and type it again.', 'account-otp');
    }
  }
  /** Sends the code entered while the request that just failed was under way,
   * unless it is the one `tried` in it or was changed since. */
  private sendWaiting(tried?: string): void {
    const { waiting } = this;
    this.waiting = null;
    if (waiting && waiting !== tried && waiting === this.snapshot().code)
      this.confirm();
  }
  /** The code stays, neither sent nor wrong: Enter sends it, and what is typed
   * next takes its place, so typing it again sends it, and another one alone. */
  private codeOver(): void {
    typeOver(byId<HTMLInputElement>('account-otp'), true);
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
      this.codeSent(address, null, true);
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
          this.newCode(address);
          this.show({ code: '', wrongCode: false });
          this.spaceCodes(address, wait);
          this.tell('success', 'Code sent.', 'account-resend');
        }),
      (error: unknown) =>
        settled(() => {
          // Another one was sent from elsewhere meanwhile.
          if (error instanceof AccountError && error.code === CODE_WAIT)
            this.wrong.codes.clear();
          this.refused('account-resend', error, address);
          this.sendWaiting();
        }),
    );
  }
  /**
   * Back to the email step with the address to correct: nothing is sent until
   * Sign in, not even a new code still waiting for its check.
   */
  editEmail(): void {
    const { codeEmail, working } = this.snapshot();
    if (!codeEmail || working['account-otp']) return;
    if (this.resending) {
      this.resending = null;
      dropPass();
      this.progress('account-resend');
    }
    clearTimeout(this.correcting);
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
  /** Signs in with the code typed: once whole, or by Enter. */
  confirm(): void {
    clearTimeout(this.correcting);
    const { code, codeEmail: address, working } = this.snapshot();
    // Signed in meanwhile, by the code as it was before a correction.
    if (!address) return;
    // Enter held down, or pressed right after the sixth digit: one press with
    // it, even when the first request failed in between.
    const at = Date.now();
    const repeated =
      this.pressed?.code === code && at - this.pressed.at < REPEAT_MS;
    if (this.pressed?.code === code) this.pressed.at = at;
    // One request at a time: this code waits for how the other one ends.
    if (working['account-otp'] || working['account-resend']) {
      this.waiting = isCode(code) ? code : null;
      return;
    }
    if (this.held('account-otp')) {
      if (isCode(code)) this.codeOver();
      return;
    }
    if (!isCode(code)) {
      this.correctCode();
      this.tell('error', 'Enter the 6-digit code.', 'account-otp');
      return;
    }
    // Known to be wrong: sent again, it would only take another of the tries.
    if (this.wrong.codes.has(code)) {
      this.correctCode();
      this.tell('error', refusal(400, WRONG_CODE, null), 'account-otp');
      return;
    }
    if (repeated) return this.codeOver();
    this.pressed = { code, at };
    keepTyped(byId<HTMLInputElement>('account-otp'));
    this.clearNotice();
    this.progress('account-otp', 'Signing in…');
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
        this.progress('account-otp');
        this.focusTitle();
        await syncNow();
        await this.read();
      },
      (error: unknown) => {
        this.progress('account-otp');
        // The field first: what is said after the focus moves is not cut.
        // One changed meanwhile was not refused, and stays as it is.
        const why = error instanceof AccountError ? error.code : undefined;
        const kept = this.snapshot().code === code;
        if (why === WRONG_CODE) this.wrong.codes.add(code);
        if (why === WRONG_CODE && kept) this.correctCode();
        else if (kept) this.codeOver();
        // The code sent is over: what is said of that is what matters.
        if (why && SPENT_CODE.includes(why)) {
          clearTimeout(this.correcting);
          this.waiting = null;
        }
        this.refused('account-otp', error, address, uncheckedReason(error));
        this.sendWaiting(code);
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
