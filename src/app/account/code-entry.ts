import { AccountError, refusal } from '../../account-client';
import { keepTyped, typeOver } from '../../account-fields';
import { isCode, reason } from '../../account-words';
import { byId, REPEAT_MS } from '../../dom';
import { focusOn } from './focus-on';

/** The Worker's error for a code that is not the one sent. */
export const WRONG_CODE = 'INVALID_OTP';
/** Its errors for a code sent that takes no more tries. */
const SPENT_CODE = ['OTP_EXPIRED', 'TOO_MANY_ATTEMPTS'];
/** A code corrected in its middle goes once no other digit follows for this
 * long, as each one leaves six and there are few tries. */
const CORRECTION_MS = 1000;

/** Whether a request failed with no answer about its code. */
export const isUnchecked = (error: unknown) =>
  !(error instanceof AccountError && error.status && error.status < 500);
/** Why a code was not taken. With no answer about it, how to send it again,
 * also on a keyboard with no Enter, such as an iPhone's. */
export const codeReason = (error: unknown) =>
  isUnchecked(error)
    ? 'Could not check the code. Check your connection and type it again.'
    : reason(error);

/** The step that takes a code, as its entry needs it. */
interface CodeStep {
  /** The id of its field. */
  field: string;
  /** The code in the field; null while the step takes none. */
  code: () => string | null;
  /** Marks that code as refused. */
  markWrong: () => void;
  /** A request of the step is under way. */
  busy: () => boolean;
  /** Whether a limit takes no code now; it says so. */
  held: () => boolean;
  tell: (kind: 'info' | 'error', message: string) => void;
  /** Sends `code`. If that fails, it calls `refused`, says why and then calls
   * `sendWaiting`. */
  send: (code: string) => void;
}

/**
 * How a code is sent with no button for it, the same in the sign-in and the
 * deletion (docs/ACCOUNTS.md): each whole one by itself, one request at a
 * time, and none the Worker already said is wrong.
 */
export class CodeEntry {
  /** The codes the Worker said are wrong, of the last code sent: none is sent
   * again. Only here, for as long as that code is the last. */
  readonly wrong = new Set<string>();
  /** The whole code entered during another request, sent once it fails. */
  private waiting: string | null = null;
  /** The wait of a code corrected before its last digit. */
  private correcting: number | undefined;
  /** The code last sent, and when last entered. */
  private pressed: { code: string; at: number } | null = null;
  constructor(private step: CodeStep) {}

  /** The step is left, or its field emptied: nothing goes by itself. */
  stop(): void {
    clearTimeout(this.correcting);
    this.waiting = null;
    this.pressed = null;
  }
  /** Another code was sent: what is known of the last one goes. */
  renew(): void {
    this.stop();
    this.wrong.clear();
  }
  /** `code` is in the field now. A whole one is sent if it is `clear` that
   * what was entered is that code: at once, or in a moment when `more` digits
   * may follow. */
  typed(code: string, clear: boolean, more: boolean): void {
    clearTimeout(this.correcting);
    this.waiting = null;
    // Entered again after a change, it is no repeated press.
    if (this.pressed?.code !== code) this.pressed = null;
    if (!isCode(code)) return;
    if (clear && more)
      this.correcting = window.setTimeout(() => this.enter(), CORRECTION_MS);
    else if (clear) this.enter();
    // It may be another number, and a code has few tries.
    else {
      this.keepCode();
      this.step.tell('info', 'Check the code and type it again.');
    }
  }
  /** Sends the code in the field: once whole, or by Enter. */
  enter(): void {
    clearTimeout(this.correcting);
    const { step } = this;
    const code = step.code();
    // Taken meanwhile, as it was before a correction.
    if (code === null) return;
    // Enter held down, or pressed right after the sixth digit: one press with
    // it, even when the first request failed in between.
    const at = Date.now();
    const repeated =
      this.pressed?.code === code && at - this.pressed.at < REPEAT_MS;
    if (this.pressed?.code === code) this.pressed.at = at;
    // One request at a time: this code waits for how the other one ends.
    if (step.busy()) {
      this.waiting = isCode(code) ? code : null;
      return;
    }
    if (step.held()) {
      if (isCode(code)) this.keepCode();
      return;
    }
    if (!isCode(code)) {
      this.correctCode();
      step.tell('error', 'Enter the 6-digit code.');
      return;
    }
    // Known to be wrong: sent again, it would only take another of the tries.
    if (this.wrong.has(code)) {
      this.correctCode();
      step.tell('error', refusal(400, WRONG_CODE, null));
      return;
    }
    if (repeated) return this.keepCode();
    this.pressed = { code, at };
    keepTyped(byId<HTMLInputElement>(step.field));
    step.send(code);
  }
  /** The request with `code` failed. The field first: what is said after the
   * focus moves is not cut. */
  refused(code: string, error: unknown): void {
    const why = error instanceof AccountError ? error.code : undefined;
    // One changed meanwhile was not refused, and stays as it is.
    const kept = this.step.code() === code;
    if (why === WRONG_CODE) this.wrong.add(code);
    if (why === WRONG_CODE && kept) this.correctCode();
    else if (kept) this.keepCode();
    // The code sent is over: what is said of that is what matters.
    if (why && SPENT_CODE.includes(why)) {
      clearTimeout(this.correcting);
      this.waiting = null;
    }
  }
  /** Sends the code entered while the request that just failed was under way,
   * unless it is the one `tried` in it or was changed since. */
  sendWaiting(tried?: string): void {
    const { waiting } = this;
    this.waiting = null;
    if (waiting && waiting !== tried && waiting === this.step.code())
      this.enter();
  }
  /** The code stays, neither sent nor wrong: Enter sends it, and what is typed
   * next takes its place, so typing it again sends it, and another one alone. */
  private keepCode(): void {
    typeOver(byId<HTMLInputElement>(this.step.field), true);
  }
  /** Back to the code, which typing replaces. */
  private correctCode(): void {
    this.step.markWrong();
    typeOver(focusOn(this.step.field));
  }
}
