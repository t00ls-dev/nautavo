import {
  AccountError,
  askCode,
  refusal,
  signIn,
  signOut,
  TOO_MANY_CODES,
} from '../../account-client';
import { downloadAccountData } from '../../account-data';
import { CODE_WAIT } from '../../account-format';
import {
  isCode,
  newCodeIn,
  nextSecond,
  reason,
  REPEAT_MS,
  type Limit,
} from '../../account-words';
import { track } from '../../analytics';
import { byId } from '../../dom';
import { onlineAttempt } from '../../offline';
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
  /** The code typed was refused, until it is changed. */
  wrongCode: boolean;
  /** What each button whose request is under way is doing, in English. */
  working: Partial<Record<SignInButton, string>>;
  /** The limits reached by asking for a code and by signing in. */
  codeLimit: Limit | null;
  signInLimit: Limit | null;
  exporting: boolean;
  /** What this page's last sync came to, read with `known`. */
  outcome: SyncOutcome;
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
const TITLE = 'account-title';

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
  /** Takes the sign-in's last notice away, if it still shows. */
  private dropNotice: () => void = () => undefined;
  /** What that notice is about and when it was last to be said. */
  private lastTold: { about: unknown; at: number } | null = null;
  /** The limit it speaks of. */
  private told: Limit | null = null;
  private limitTimer: number | undefined;
  private waitOnline = onlineAttempt();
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
      message: '',
    });
    for (const change of ['account', 'synced'])
      libraryChanges.addEventListener(change, () => void this.read());
  }

  /** Reads what the device knows of the account and, while the area shows,
   * whether all of it is there. */
  read(): Promise<void> {
    return (this.reading = this.readAs(++this.reads));
  }
  private async readAs(turn: number): Promise<void> {
    const known = await syncAccount().catch(() => undefined);
    const outcome = this.shown
      ? await confirmedOutcome(known)
      : syncOutcome(known);
    // Another one began since: what it finds is newer.
    if (turn !== this.reads) return this.reading;
    this.show({ read: true, known, outcome });
    this.signInView(this.shown && !accountOf(this.snapshot()));
  }
  async enter(): Promise<void> {
    this.shown = true;
    this.show({ message: '' });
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
    if (!codeEmail && !email && known?.email) this.show({ email: known.email });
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
    this.show({ codeEmail: address, code: '', wrongCode: false });
    this.spaceCodes(address, wait);
    this.followLimits();
    if (this.signingIn) focusOn('account-otp');
  }

  typeEmail(email: string): void {
    this.show({ email });
    // Another address: a limit the last one reached does not hold it.
    if (this.told && !limitOf(this.snapshot(), 'account-send'))
      this.clearNotice();
  }
  typeCode(code: string): void {
    this.show({ code, wrongCode: false });
  }
  /** Back to the code, selected, so typing replaces it. */
  private correctCode(): void {
    this.show({ wrongCode: true });
    focusOn('account-otp').select();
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
    const check = { pass: () => turnstilePass(byId('account-code-check')) };
    void askCode(address, check, () =>
      this.progress('account-resend', 'Sending code…'),
    ).then(
      (wait) =>
        settled(() => {
          this.show({ code: '', wrongCode: false });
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
    if (this.held('account-sign-in')) return;
    const { code, codeEmail: address } = this.snapshot();
    if (!isCode(code) || !address) {
      this.correctCode();
      this.tell('error', 'Enter the 6-digit code.', 'account-otp');
      return;
    }
    this.clearNotice();
    this.progress('account-sign-in', 'Signing in…');
    void signIn(address, code).then(
      async (user) => {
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
        focusOn(TITLE, { preventScroll: true });
        await syncNow();
        await this.read();
      },
      (error: unknown) => {
        this.progress('account-sign-in');
        // The field first: what is said after the focus moves is not cut.
        const wrong =
          error instanceof AccountError && error.code === 'INVALID_OTP';
        if (wrong) this.correctCode();
        this.refused(
          'account-sign-in',
          error,
          address,
          wrong ? 'account-otp' : 'account-sign-in',
        );
      },
    );
  }

  /** Signs out, keeping what is on this device. */
  signOut(): void {
    // Offline, the session ends on the Worker once the connection returns;
    // syncing stops here at once either way.
    const end = () => void signOut().catch(() => undefined);
    if (!this.waitOnline(end)) end();
    track('account_used', { action: 'signed_out' });
    void stopSync().then(async () => {
      this.show({ message: '' });
      await this.read();
      // The button pressed is gone: the area's title, with no keyboard.
      focusOn(TITLE, { preventScroll: true });
      this.tell(
        'success',
        'Signed out. Your routes stay on this device.',
        TITLE,
      );
    });
  }
  /** The Worker refused the session: it is over here too. */
  async ended(): Promise<void> {
    await setSyncActive(false);
    await this.read();
    focusOn(TITLE, { preventScroll: true });
    this.tell('error', 'Your session ended. Sign in again.', TITLE);
  }
  /** Hands the account's data over, telling `say` what is to be said. */
  download(say = (message: string) => this.show({ message })): void {
    say('');
    this.show({ exporting: true });
    void downloadAccountData(() => this.show({ exporting: false })).then(
      (message) => {
        if (message) say(message);
      },
    );
  }
}
