import { flushSync } from 'react-dom';
import {
  AccountError,
  askDeletionCode,
  confirmDeletionCode,
  deleteAccount,
  NO_ANSWER,
  refusal,
} from '../../account-client';
import { CODE_WAIT, DELETION_EXPIRED } from '../../account-format';
import { newCodeIn, nextSecond, reason, type Limit } from '../../account-words';
import { track } from '../../analytics';
import { byId, REPEAT_MS } from '../../dom';
import { t } from '../../i18n';
import { stopSync, syncAccount } from '../../saved-routes';
import { notify, type SnackbarKind } from '../../snackbar';
import { dropPass, turnstilePass } from '../../turnstile';
import { Store } from '../../session/store';
import { CodeEntry, codeReason, WRONG_CODE } from './code-entry';
import { focusOn } from './focus-on';
import { SAID_AGAIN_MS, type AccountStore } from './sign-in';

export type DeletionStep = 1 | 2 | 3 | 4 | 'done';
/** What asks the Worker for something in the sheet, by its id: its buttons,
 * and the code's field, which confirms it. */
export type DeletionControl =
  | 'account-delete-send'
  | 'account-delete-resend'
  | 'account-delete-otp'
  | 'account-delete-confirm';

export interface DeletionView {
  open: boolean;
  step: DeletionStep;
  /** The account's address, as the device knows it. */
  address: string;
  code: string;
  /** The code typed was refused, until it is changed. */
  wrongCode: boolean;
  word: string;
  /** What went wrong in a step, in English. */
  errors: Partial<Record<DeletionStep, string>>;
  /** The request under way: its control and what it is doing, in English. */
  working: { button: DeletionControl; doing: string } | null;
  /** The final button was pressed and its answer is awaited. */
  deleting: boolean;
  /** The minute after a code sent: another one waits, as in the sign-in. */
  waiting: Limit | null;
  /** The last code sent takes no confirmation any more. */
  spent: boolean;
  /** Nobody knows whether the account was deleted: the sheet only closes. */
  unknown: boolean;
}
const CLOSED: DeletionView = {
  open: false,
  step: 1,
  address: '',
  code: '',
  wrongCode: false,
  word: '',
  errors: {},
  working: null,
  deleting: false,
  waiting: null,
  spent: false,
  unknown: false,
};

/** The minute after the last code, while it lasts for this address. */
const wait = ({ waiting, address }: DeletionView) =>
  waiting && waiting.until > Date.now() && waiting.email === address
    ? waiting
    : null;
/** The minute that holds `button`. Within it, Send code goes back to a code
 * that still works instead. */
export const minuteOf = (view: DeletionView, button: DeletionControl) =>
  button === 'account-delete-resend' ||
  (button === 'account-delete-send' && view.spent)
    ? wait(view)
    : null;
export const wordTyped = ({ word }: DeletionView) =>
  word.trim().toUpperCase() === t('DELETE');

/**
 * The deletion's sheet, in four steps: what goes and what stays (with the
 * download of the account's data), a code asked for, that code confirmed, and
 * the word typed for the final button. Confirming the code only moves on: the
 * Worker answers with an authorization for this session, kept here alone and
 * good for a few minutes, and only the final button spends it. Cancel, in
 * every step, drops what is under way and the authorization, so the next time
 * starts from the first step. Once the deletion starts nothing offers to
 * cancel it; an answer that never came says the result is not known, without
 * asking again, and only the Worker's word that the account is gone shows it
 * as deleted.
 */
export class DeletionStore extends Store<DeletionView> {
  /** What a confirmed code gave, until it is spent, refused or dropped. */
  private authorization = '';
  /** The code typed, which confirms itself but deletes nothing. */
  private entry = new CodeEntry({
    field: 'account-delete-otp',
    code: () => {
      const { open, step, code } = this.snapshot();
      return open && step === 3 ? code : null;
    },
    markWrong: () => this.show({ wrongCode: true }),
    busy: () => this.snapshot().working !== null,
    held: () => this.limited(),
    tell: (kind, message) => {
      if (kind === 'error') return this.sayAgain(message);
      this.say(3, '');
      this.tell(kind, message, 'account-delete-otp');
    },
    send: (code) => this.checkCode(code),
  });
  /** When the limit on checking codes ends. */
  private limit = 0;
  /** When the code step last said why a code was not taken. */
  private saidAt = 0;
  private waitTimer: number | undefined;
  /** Takes the sheet's last notice away, if it still shows. */
  private dropNotice: () => void = () => undefined;
  constructor(private account: AccountStore) {
    super(CLOSED);
  }

  async start(): Promise<void> {
    const known = await syncAccount().catch(() => undefined);
    const { waiting, spent, address: last } = this.snapshot();
    const address = known?.email ?? '';
    if (address !== last) this.entry.renew();
    this.show({
      ...CLOSED,
      open: true,
      address,
      waiting,
      spent,
    });
    this.followWait();
    flushSync(() => undefined);
    this.sheet.showModal();
    this.focusTitle(1);
  }
  private get sheet(): HTMLDialogElement {
    return byId<HTMLDialogElement>('account-delete-dialog');
  }
  /** Draws again at each second of the minute after a code. */
  private followWait(): void {
    clearTimeout(this.waitTimer);
    const held = this.snapshot().open && wait(this.snapshot());
    if (held)
      this.waitTimer = window.setTimeout(() => {
        this.show({});
        this.followWait();
      }, nextSecond(held));
  }
  private focusTitle(step: DeletionStep): void {
    focusOn(
      `account-delete-${step === 'done' ? 'done-title' : `title-${step}`}`,
      {
        preventScroll: true,
      },
    );
  }
  /** Shows `step`, from its title. */
  go(step: DeletionStep): void {
    this.show({ step });
    this.focusTitle(step);
  }
  say(step: DeletionStep, message: string): void {
    this.show({ errors: { ...this.snapshot().errors, [step]: message } });
  }
  /** Says why the code was not taken. The words already there go first for a
   * moment, or a screen reader would not hear them again; Enter held down says
   * them once. */
  private sayAgain(message: string): void {
    const at = Date.now();
    const lately = at - this.saidAt < REPEAT_MS;
    this.saidAt = at;
    if (this.snapshot().errors[3] !== message) return this.say(3, message);
    if (lately) return;
    this.say(3, '');
    setTimeout(() => {
      const { errors, working } = this.snapshot();
      if (!errors[3] && !working) this.say(3, message);
    }, SAID_AGAIN_MS);
  }
  private tell(kind: SnackbarKind, message: string, from: string): void {
    this.dropNotice = notify({ kind, message, from: byId(from) });
  }
  private startWait(ms: number | null | undefined): void {
    const { address: email } = this.snapshot();
    this.show({ waiting: ms ? { until: Date.now() + ms, email } : null });
    this.followWait();
  }

  /**
   * Runs `task` from `button`, in `step`: one request at a time, and an answer
   * that comes after Cancel changes nothing. `failed` handles a refusal of its
   * own; else the step says why.
   */
  private async run<T>(
    step: DeletionStep,
    button: DeletionControl,
    doing: string,
    task: (doing: (words: string) => void) => Promise<T>,
    done: (answer: T) => void | Promise<void>,
    failed: (code: string, problem: AccountError) => boolean = () => false,
  ): Promise<void> {
    if (this.snapshot().working) return;
    let own = { button, doing };
    this.say(step, '');
    this.show({ working: own });
    const mine = () => this.snapshot().working === own;
    let answer: { value: T } | { problem: unknown };
    try {
      answer = {
        value: await task((doing) => {
          if (!mine()) return;
          own = { button, doing };
          this.show({ working: own });
        }),
      };
    } catch (problem) {
      answer = { problem };
    }
    if (!mine()) return;
    this.show({ working: null, deleting: false });
    if ('value' in answer) return done(answer.value);
    const { problem } = answer;
    if (problem instanceof AccountError) {
      if (problem.status === 401) {
        this.close();
        return this.account.ended();
      }
      if (failed(problem.code ?? '', problem)) return;
    }
    this.say(step, reason(problem));
  }

  /** Shows the step that takes the code, from `step`, saying why. */
  private toCode(step: 2 | 3, kind: SnackbarKind, message: string): void {
    if (step === 2) {
      this.say(3, '');
      this.go(3);
    }
    this.tell(
      kind,
      message,
      step === 2 ? 'account-delete-otp' : 'account-delete-resend',
    );
  }
  /** Asks for a code from `step`, unless one was sent less than a minute ago,
   * then shows the step that takes it. */
  ask(step: 2 | 3): void {
    const view = this.snapshot();
    if (view.working) return;
    const [button, check] =
      step === 2
        ? (['account-delete-send', 'account-delete-check'] as const)
        : (['account-delete-resend', 'account-delete-resend-check'] as const);
    // The timer may be late, as on a phone that was locked.
    this.show({});
    const held = minuteOf(view, button);
    if (held) return this.tell('info', `${newCodeIn(held)}.`, button);
    const just = refusal(429, CODE_WAIT, null);
    if (wait(view)) return this.toCode(step, 'info', just);
    this.dropNotice();
    void this.run(
      step,
      button,
      'Wait for the check…',
      (doing) =>
        askDeletionCode(
          view.address,
          { pass: () => turnstilePass(byId(check), byId(button)) },
          () => doing('Sending code…'),
        ),
      (ms) => {
        // The last code, replaced, is worth nothing now.
        this.entry.renew();
        this.show({ code: '', wrongCode: false, spent: false });
        this.startWait(ms);
        this.toCode(step, 'success', 'Code sent.');
      },
      (refused, problem) => {
        if (refused !== CODE_WAIT) return false;
        // Another one was sent from elsewhere meanwhile.
        this.entry.wrong.clear();
        this.startWait(problem.wait);
        this.toCode(step, 'info', just);
        return true;
      },
    ).then(() => this.entry.sendWaiting());
  }

  /** Types the code, which is checked once whole (`CodeEntry`). */
  typeCode(code: string, clear: boolean, more: boolean): void {
    this.show({ code, wrongCode: false });
    this.entry.typed(code, clear, more);
  }
  /** Checks the code typed, by Enter. */
  confirmCode(): void {
    this.entry.enter();
  }
  /** Whether a limit on checking codes still lasts, which it says. */
  private limited(): boolean {
    const left = this.limit - Date.now();
    if (left <= 0) return false;
    this.sayAgain(refusal(429, undefined, left));
    return true;
  }
  private checkCode(code: string): void {
    this.dropNotice();
    void this.run(
      3,
      'account-delete-otp',
      'Checking the code…',
      () => confirmDeletionCode(code),
      (given) => {
        this.authorization = given;
        this.entry.stop();
        this.show({ spent: true, word: '', code: '' });
        this.say(4, '');
        this.go(4);
      },
      (refused, problem) => {
        this.entry.refused(code, problem);
        if (problem.wait) this.limit = Date.now() + problem.wait;
        // Over; or, with no answer, maybe spent, which another try would say.
        // Offline it never left, and still works.
        else if (
          (refused && refused !== WRONG_CODE) ||
          (problem.status ?? 0) >= 500
        )
          this.show({ spent: true });
        this.saidAt = Date.now();
        this.say(3, codeReason(problem));
        return true;
      },
    ).then(() => this.entry.sendWaiting(code));
  }

  typeWord(word: string): void {
    this.show({ word });
  }
  delete(): void {
    const view = this.snapshot();
    const { authorization } = this;
    if (view.working || !wordTyped(view) || !authorization) return;
    this.show({ deleting: true });
    void this.run(
      4,
      'account-delete-confirm',
      'Deleting the account…',
      () => deleteAccount(authorization),
      async () => {
        this.authorization = '';
        track('account_used', { action: 'deleted' });
        this.account.forgetEmail(view.address);
        await stopSync(true);
        this.go('done');
        await this.account.read();
      },
      (refused, { status }) => {
        if (refused === DELETION_EXPIRED) {
          // Back to where a code is asked for, saying why.
          this.authorization = '';
          this.go(2);
          this.say(2, 'The confirmation expired. Ask for a new code.');
          return true;
        }
        if (refused !== NO_ANSWER && (status ?? 0) < 500) return false;
        // The answer never came, or not from a Worker that finished: say so,
        // offer only to close, ask nothing again.
        this.authorization = '';
        this.say(4, 'Could not confirm whether the account was deleted.');
        this.show({ unknown: true });
        focusOn('account-delete-close');
        return true;
      },
    );
  }

  close(): void {
    this.sheet.close();
  }
  /** The sheet closed, by whichever way. */
  closed(): void {
    const { deleting, working, step } = this.snapshot();
    if (deleting) {
      // A browser may close it anyway at a second Escape; the answer is
      // needed.
      this.sheet.showModal();
      focusOn('account-delete-confirm');
      return;
    }
    if (working) {
      // A code whose confirmation is under way may be spent by it.
      if (working.button === 'account-delete-otp') this.show({ spent: true });
      this.show({ working: null });
      dropPass();
    }
    this.authorization = '';
    this.entry.stop();
    this.dropNotice();
    this.show({ open: false });
    this.followWait();
    // Deleted, or not known, or the session over: the area shows what the
    // device knows now, and the button that opened the sheet may be gone.
    if (step === 'done') focusOn('account-title', { preventScroll: true });
    else void this.account.sheetClosed();
  }
}
