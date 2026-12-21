// The optional account (docs/ACCOUNTS.md), My account, an area of its own in
// the main navigation (src/app-areas.ts): signed out, its sign-in (an email
// with Turnstile checking, then the code sent to it); signed in, in rows like Settings: the address, its last
// sync and the sign-out, then under Privacy the download of its data and the
// deletion, confirmed in four steps of its own sheet.
// Loaded only by a build for an environment with accounts (vite.config.ts);
// the requests are in src/account-client.ts.
import {
  AccountError,
  askCode,
  askDeletionCode,
  confirmDeletionCode,
  deleteAccount,
  exportAccount,
  FAILED,
  NO_ANSWER,
  refusal,
  signIn,
  signOut,
  TOO_MANY_CODES,
} from './account-client';
import { CODE_WAIT, DELETION_EXPIRED } from './account-format';
import { track } from './analytics';
import { showArea, showFrom } from './app-areas';
import { opensElsewhere } from './nav-controls';
import { byId as $ } from './dom';
import { getLanguage, t } from './i18n';
import { icon, type IconName } from './icons';
import { onlineAttempt } from './offline';
import {
  bindSyncAccount,
  libraryChanges,
  setSyncActive,
  stopSync,
  syncAccount,
  type SyncAccount,
} from './saved-routes';
import { linkPages } from './page-links';
import { exportFile, JSON_TYPES, sharesFirst } from './share-file';
import { notify, type SnackbarKind } from './snackbar';
import type { AccountSpace, SyncKind } from './sync-format';
import { syncNow, syncOutcome, type OnlyHere, type SyncOutcome } from './sync';
import { notOnAccount, spaceWords, when } from './sync-words';
import {
  dropPass,
  followCheck,
  readyCheck,
  turnstilePass,
  type ReadyCheck,
} from './turnstile';

const CODE = /^\d{6}$/;
/** Enter held down repeats well within this. */
const REPEAT_MS = 1000;
/** What a code pasted from an email may hold between its digits: spaces,
 * no-break and thin ones included, and the zero-width characters. */
const SPACES = /[\s\u200b-\u200d\u2060]+/g;

/** A field in a card: its label above, `input` below. */
const inCard = (id: string, label: string, input: string) =>
  `<div class="settings-card"><div class="settings-field"><label for="${id}">${label}</label>${input}</div></div>`;
const field = (id: string, label: string, attributes: string) =>
  inCard(id, label, `<input id="${id}" ${attributes} />`);
/** The attributes that make My account's space a meter, while one is known. */
const METER = [
  'role',
  'aria-labelledby',
  'aria-valuemin',
  'aria-valuemax',
  'aria-valuenow',
  'aria-valuetext',
] as const;
/** A code's field, the same in the sign-in and the deletion, with the caret
 * `drawCaret` draws; `described` names what describes it. */
const codeField = (id: string, label: string, described: string) =>
  inCard(
    id,
    label,
    `<span class="code-field"><input id="${id}" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" class="code-input" enterkeyhint="go" aria-describedby="${described}" /><span class="code-caret" aria-hidden="true"></span></span>`,
  );

/** My account in its area, under the area's title (plan.html): signed in,
 * the account's rows; signed out, the sign-in. */
const PANEL = `<section class="settings-section account-section" aria-labelledby="account-title">
<div id="account-in" hidden>
  <div class="settings-card">
    <div class="settings-row account-who"><span class="account-row-text"><span id="account-in-email" class="account-address"></span><span class="account-sub account-synced"><span id="account-synced"></span></span></span></div>
    <div class="settings-row account-space"><div id="account-space" class="account-row-text"><span id="account-space-label" class="account-sub">Account space</span><span id="account-space-value" class="account-space-value" aria-hidden="true"></span><span id="account-space-bar" class="account-space-bar" aria-hidden="true"><span></span></span><span id="account-space-unknown" class="sr-only">Not known yet</span></div></div>
    <button id="account-sign-out" class="settings-row" type="button"><span class="account-row-text"><span>Sign out</span><span class="account-sub">Routes stay on this device</span></span></button>
  </div>
  <details id="account-only-here" class="account-only-here" hidden><summary><span id="account-only-count" class="account-only-count"></span><span id="account-only-toggle" class="account-only-toggle"></span></summary><ul id="account-only-list" class="account-only-list"></ul><p class="account-only-backup">To keep a copy, go to Settings and tap Save backup.</p></details>
  <div id="account-unread" class="account-unread" hidden><span class="account-unread-text"><span id="account-unread-count"></span><span class="account-unread-why">We'll try again when you reopen the app.</span></span></div>
  <h3 id="account-privacy-title" class="settings-subtitle">Privacy</h3>
  <div class="settings-card" role="group" aria-labelledby="account-privacy-title">
    <button id="account-export" class="settings-row" type="button">Download my account data</button>
    <button id="account-delete" class="settings-row account-danger" type="button">Delete account</button>
  </div>
</div>
<div id="account-out" class="account-flow account-sign-in" hidden>
<h2 id="account-sign-in-title">Sign in</h2>
<form id="account-email-step" novalidate>
  ${field('account-email', 'Email', 'type="email" autocomplete="email" maxlength="254" enterkeyhint="send"')}
  <div id="account-out-check" class="account-check"></div>
  <button id="account-send" class="primary account-action" type="submit">Sign in</button>
  <p class="hint account-terms"><span>By signing in you accept the</span> <a id="account-terms" data-page-link href="./terms">Terms</a> <span>and the</span> <a id="account-privacy" data-page-link href="./privacy">Privacy notice</a><span>.</span></p>
</form>
<form id="account-code-step" novalidate hidden>
  <div><p id="account-sent" class="account-edit-label">Sent to</p><button id="account-edit-email" class="account-edit" type="button"><span class="sr-only">Edit email</span> <span id="account-code-email" class="account-address"></span></button></div>
  ${codeField('account-otp', 'Enter the code we sent to your email', 'account-sent account-code-email')}
  <div id="account-code-check" class="account-check"></div>
  <button id="account-sign-in" class="primary account-action" type="submit">Confirm code</button>
  <button id="account-resend" class="account-action account-secondary" type="button">New code</button>
</form>
<p id="account-progress" class="sr-only" role="status"></p>
</div>
<p id="account-status" class="hint" role="status"></p>
</section>`;

/** The steps of the deletion, each in a block of its own in the sheet. */
const STEPS = 4;
/** The head of the deletion's step `n`: how far it is, then its title, which
 * takes the focus as the step shows and reads as the sheet's name. */
const stepHead = (n: number, title: string) =>
  `<div class="delete-steps"><span class="delete-bars" aria-hidden="true">${Array.from({ length: STEPS }, (_, i) => `<span${i < n ? ' class="done"' : ''}></span>`).join('')}</span><span id="account-delete-count-${n}">${n} of ${STEPS}</span></div>
<h2 id="account-delete-title-${n}" tabindex="-1" aria-describedby="account-delete-count-${n}">${title}</h2>`;
/** A step's Cancel and `action`, its own button, at the sheet's end. */
const stepActions = (action: string) =>
  `<div class="delete-actions"><button class="account-action account-delete-cancel" type="button">Cancel</button>${action}</div>`;
/** What a step holds over its buttons: the part that scrolls where the sheet
 * has no room for all of it. */
const stepBody = (html: string) =>
  `<div class="delete-body"><div>${html}</div></div>`;
/** A step's line for what went wrong, said at once by a screen reader. */
const stepError = (n: number) =>
  `<p id="account-delete-error-${n}" class="dialog-error" role="alert" hidden></p>`;
/** A card's line: an icon in a circle, then its name and its text. */
const cardLine = (name: string, text: string, id = '') =>
  `<div class="delete-line"><span class="delete-mark"></span><p><strong>${name}</strong><span${id ? ` id="${id}"` : ''}>${text}</span></p></div>`;

const DELETE = `<section id="account-delete-1">
  ${stepBody(`${stepHead(1, 'Delete account?')}
  <p class="delete-lead">Deletion is permanent. Before you continue, check what changes.</p>
  <div class="delete-card">
    ${cardLine('On the account', 'The account and its synced routes and favorites will be deleted.')}
    ${cardLine('On this device', 'The copies already saved in this browser stay.')}
  </div>
  <button id="account-delete-download" class="delete-download" type="button"><span class="delete-mark"></span><span><span class="button-label">Download my account data</span><span class="delete-download-why">Keep a copy before deleting</span></span></button>
  ${stepError(1)}`)}
  ${stepActions('<button id="account-delete-next" class="primary account-action" type="button">Next</button>')}
</section>
<section id="account-delete-2" hidden>
  ${stepBody(`${stepHead(2, 'Send code')}
  <p class="delete-lead">Ask for a one-time code to confirm that you have access to the account's email.</p>
  <div class="delete-card delete-address">
    ${cardLine('Account email', '', 'account-delete-email')}
  </div>
  <div id="account-delete-check" class="account-check"></div>
  ${stepError(2)}`)}
  ${stepActions('<button id="account-delete-send" class="primary account-action" type="button">Send code</button>')}
</section>
<form id="account-delete-3" novalidate hidden>
  ${stepBody(`${stepHead(3, 'Confirm code')}
  <p id="account-delete-sent" class="delete-lead"></p>
  ${codeField('account-delete-otp', '6-digit code', 'account-delete-sent account-delete-error-3')}
  ${stepError(3)}
  <div id="account-delete-resend-check" class="account-check"></div>
  <button id="account-delete-resend" class="account-action account-secondary" type="button">Send a new code</button>`)}
  ${stepActions('<button id="account-delete-check-code" class="primary account-action" type="submit">Confirm code</button>')}
</form>
<section id="account-delete-4" hidden>
  ${stepBody(`${stepHead(4, 'Delete account')}
  <p class="delete-lead">Deletion is permanent. It erases the account and its synced routes and favorites.</p>
  <div class="delete-field"><label for="account-delete-word">Type DELETE to confirm</label><input id="account-delete-word" type="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-describedby="account-delete-error-4" /></div>
  ${stepError(4)}`)}
  ${stepActions('<button id="account-delete-confirm" class="danger account-action" type="button" disabled>Delete account</button>')}
  <div class="delete-actions" hidden><button id="account-delete-close" class="account-action" type="button">Close</button></div>
</section>
<section id="account-delete-done" hidden>
  ${stepBody(`<span class="delete-mark delete-done-mark"></span>
  <h2 id="account-delete-done-title" tabindex="-1">Account deleted</h2>
  <p class="delete-lead">Your session has ended. The routes and favorites already in this browser are still in Saved.</p>`)}
  <div class="delete-actions"><button id="account-delete-saved" class="primary account-action" type="button">Go to Saved</button></div>
</section>
<p id="account-delete-progress" class="sr-only" role="status"></p>`;

/** A sheet from the bottom, like the app's others, holding `html`. */
function sheet(id: string, title: string, html: string): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  dialog.id = id;
  dialog.className = 'nav-notice account-delete-sheet';
  dialog.setAttribute('aria-labelledby', title);
  dialog.tabIndex = -1;
  dialog.innerHTML = html;
  document.body.append(dialog);
  return dialog;
}

/** The message of a refusal, or the general one. */
const reason = (error: unknown) =>
  error instanceof AccountError ? error.message : FAILED;

/** Writes `text` with the address in it (and its full stop) on a line of its
 * own where it does not fit beside the rest; one too long for that breaks
 * after its @ first. */
function showWhole(element: HTMLElement, text: string) {
  const address = /\S+@\S+/.exec(text);
  if (!address) return element.replaceChildren(text);
  const at = address[0].indexOf('@') + 1;
  const whole = document.createElement('span');
  whole.className = 'delete-whole';
  whole.append(
    address[0].slice(0, at),
    document.createElement('wbr'),
    address[0].slice(at),
  );
  element.replaceChildren(
    text.slice(0, address.index),
    whole,
    text.slice(address.index + address[0].length),
  );
}

/** Shows `message` in an error line, or hides it. */
function showError(line: HTMLElement, message: string) {
  line.textContent = message ? t(message) : '';
  line.hidden = !message;
}

/**
 * The account's sync line, as source text, and its icon: "Synced at" only
 * for a sync of this page that the account took whole; a time from before
 * is only the last sync, never a confirmation.
 */
function syncedLine(
  account: SyncAccount,
  outcome: SyncOutcome,
): { text: string; icon: IconName } {
  if (
    outcome.state === 'done' &&
    (outcome.onlyHere.length || account.unread?.length)
  )
    return { text: 'Not everything synced', icon: 'alert' };
  if (outcome.state === 'done' && account.lastSync) {
    const { time, date } = when(account.lastSync);
    return {
      text: date ? `Synced on ${date} at ${time}` : `Synced at ${time}`,
      icon: 'check',
    };
  }
  if (outcome.state === 'pending') return { text: 'Syncing…', icon: 'clock' };
  if (!account.lastSync) return { text: 'Not synced yet', icon: 'clock' };
  const { time, date } = when(account.lastSync);
  return {
    text: date ? `Last synced on ${date} at ${time}` : `Last synced at ${time}`,
    icon: 'clock',
  };
}

/** "1 route …" or "N routes …" before `what`, named after what `entries`
 * hold: routes, places, or both as items. */
function counted(entries: readonly { kind: SyncKind }[], what: string) {
  const n = entries.length;
  const kinds = new Set(entries.map((entry) => entry.kind));
  const noun = kinds.size > 1 ? 'item' : kinds.has('route') ? 'route' : 'place';
  return `${n} ${noun}${n === 1 ? '' : 's'} ${what}`;
}

/** The notice's count and its control, named after what it lists. */
function onlyHereWords(entries: readonly OnlyHere[]): {
  count: string;
  see: string;
} {
  const kinds = new Set(entries.map((entry) => entry.kind));
  return {
    count: counted(entries, 'only on this device'),
    see:
      kinds.size > 1
        ? 'See items'
        : kinds.has('route')
          ? 'See routes'
          : 'See places',
  };
}

/** The entries the last sync left only on this device, by name, each
 * named in full over why. */
function onlyHereList(list: HTMLElement, entries: readonly OnlyHere[]) {
  const byName = [...entries].sort((a, b) => a.name.localeCompare(b.name));
  list.replaceChildren(
    ...byName.map((entry) => {
      const item = document.createElement('li');
      const title = document.createElement('span');
      title.className = 'account-only-name';
      title.textContent = entry.name;
      // Cut after two lines on screen only: the whole name stays its text
      // and its title.
      title.title = entry.name;
      const why = document.createElement('span');
      why.className = 'account-only-why';
      why.textContent = t(notOnAccount(entry.kind, entry.reason));
      item.append(title, why);
      return item;
    }),
  );
}

/** Runs `task` with `button` showing `busy` meanwhile. */
async function busy<T>(
  button: HTMLButtonElement,
  label: string,
  task: () => Promise<T>,
): Promise<T> {
  const text = button.querySelector('.button-label') ?? button;
  const idle = text.textContent;
  button.disabled = true;
  text.textContent = label;
  try {
    return await task();
  } finally {
    button.disabled = false;
    text.textContent = idle;
  }
}

/** The code in `input`, pasted or filled in as the email shows it: its
 * spaces go before its six digits are counted. */
const readCode = (input: HTMLInputElement) =>
  input.value.replace(SPACES, '').slice(0, 6);
/** Keeps what is typed in `input` a code, and no longer a refused one. */
function tidyCode(input: HTMLInputElement) {
  input.removeAttribute('aria-invalid');
  const code = readCode(input);
  if (input.value !== code) input.value = code;
}
/** Back to the code, selected, so typing replaces it. */
function correctCode(input: HTMLInputElement) {
  input.setAttribute('aria-invalid', 'true');
  input.focus();
  input.select();
}
/**
 * Draws the caret of a code's field right after its last digit. The space
 * between the digits is the field's letter spacing, which the browser also
 * puts after the last one, and its own caret after that space. The digits,
 * the selection and the caret anywhere else stay the browser's.
 */
function drawCaret(input: HTMLInputElement) {
  const caret = input.nextElementSibling as HTMLElement;
  const draw = () => {
    const end = input.value.length;
    const last =
      end > 0 &&
      document.activeElement === input &&
      input.selectionStart === end;
    input.classList.toggle('caret-drawn', last);
    caret.textContent = last ? input.value : '';
    // Steady while typing, as the browser's.
    for (const blink of caret.getAnimations()) blink.currentTime = 0;
  };
  for (const event of ['focus', 'blur', 'input', 'select', 'keyup', 'click'])
    input.addEventListener(event, draw);
  document.addEventListener('selectionchange', draw);
}

/** A limit reached: until when, as its answer said, and for a code asked
 * for, the address it was for. */
interface Limit {
  until: number;
  email?: string;
  /** The minute after a code sent: New code alone waits for it, saying how
   * long is left. */
  spacing?: true;
}

/** Writes `button`'s `own` words or, while `limit` holds it, when another code
 * may be asked for. A screen reader gets the plain name, which does not
 * change each second. */
function waitWords(button: HTMLElement, own: string, limit: Limit | null) {
  const text = t(limit ? newCodeIn(limit) : own);
  if (button.textContent !== text) button.textContent = text;
  if (limit) button.setAttribute('aria-label', t(own));
  else button.removeAttribute('aria-label');
}

/** When another code may be asked for, in whole seconds. */
const newCodeIn = ({ until }: Limit) =>
  `New code in ${Math.max(1, Math.ceil((until - Date.now()) / 1000))}s`;
/** How long those seconds stay true, in ms: until the next one ends. */
const nextSecond = ({ until }: Limit) => (until - Date.now()) % 1000 || 1000;

/** A button's text in a span, after its icon. */
function withIcon(button: HTMLElement, name: IconName) {
  const label = document.createElement('span');
  label.className = 'button-label';
  label.append(...button.childNodes);
  button.replaceChildren(icon(name), label);
}

/** My account, in its area: `enter` when the area shows (the sign-in while
 * signed out, else the account), `leave` when another one does. */
export function setupAccount(): {
  enter: () => Promise<void>;
  leave: () => void;
} {
  const panel = $('account-body');
  panel.insertAdjacentHTML('beforeend', PANEL);
  /** Whether the area shows: only then does Turnstile check. */
  let shown = false;
  const deleteSheet = sheet(
    'account-delete-dialog',
    'account-delete-title-1',
    DELETE,
  );

  const signedIn = $('account-in'),
    emailStep = $<HTMLFormElement>('account-email-step'),
    codeStep = $<HTMLFormElement>('account-code-step'),
    email = $<HTMLInputElement>('account-email'),
    otp = $<HTMLInputElement>('account-otp'),
    send = $('account-send'),
    confirm = $('account-sign-in'),
    resend = $('account-resend'),
    edit = $('account-edit-email'),
    signedOut = $('account-out'),
    status = $('account-status');
  for (const id of [
    'account-out-check',
    'account-code-check',
    'account-delete-check',
    'account-delete-resend-check',
  ])
    followCheck($(id));
  withIcon($('account-export'), 'download');
  edit.append(icon('edit'));
  withIcon($('account-sign-out'), 'logout');
  withIcon($('account-delete'), 'trash');
  // The header's profile icon, in the column of the rows' icons below.
  panel.querySelector('.account-who')!.prepend(icon('person'));
  const syncLine = panel.querySelector('.account-synced')!;
  syncLine.prepend(icon('clock'));
  panel.querySelector('.account-space')!.prepend(icon('storage'));
  const onlyHere = $<HTMLDetailsElement>('account-only-here');
  onlyHere.querySelector('summary')!.prepend(icon('alert'));
  /** The notice's control: what it shows, or Hide while open. */
  let see = '';
  const toggleText = () => {
    $('account-only-toggle').textContent = t(onlyHere.open ? 'Hide' : see);
  };
  onlyHere.addEventListener('toggle', toggleText);
  const unreadNotice = $('account-unread');
  unreadNotice.prepend(icon('alert'));

  /** What the device knows of the account, as last read. */
  let known: SyncAccount | undefined;
  /** The address a code was sent to, while the sign-in asks for it. */
  let codeEmail: string | null = null;
  /** Turnstile in the sign-in, ready with the first code's pass. */
  let check: ReadyCheck | null = null;
  const say = (message: string) => {
    status.textContent = message ? t(message) : '';
  };
  /** Takes the sign-in's last notice away, if it still shows. */
  let dropNotice = () => {};
  /** What that notice is about and when it was last to be said. */
  let lastTold: { about: unknown; at: number } | null = null;
  /** The limit it speaks of. */
  let told: Limit | null = null;
  const clearNotice = () => {
    dropNotice();
    dropNotice = () => {};
    lastTold = null;
    told = null;
  };
  /**
   * Says an outcome of the sign-in in the snackbar, its only place, so the
   * form moves nothing and a screen reader says it once; `from` gets the
   * focus back from its ×. Enter held down says
   * what it is `about` only once.
   */
  const tell = (
    kind: SnackbarKind,
    message: string,
    from: HTMLElement,
    about: unknown = message,
  ) => {
    const now = Date.now();
    const repeated =
      lastTold !== null &&
      lastTold.about === about &&
      now - lastTold.at < REPEAT_MS;
    lastTold = { about, at: now };
    if (repeated) return;
    told = null;
    dropNotice = notify({ kind, message, from });
  };

  /** The sign-in's buttons whose request is under way. */
  const working = new Set<HTMLElement>();
  /** The limits reached by asking for a code and by signing in. */
  let codeLimit: Limit | null = null;
  let signInLimit: Limit | null = null;
  let limitTimer: number | undefined;
  const typed = () => email.value.trim().toLowerCase();
  /** The limit that holds `button` now: a code's only for its address, so
   * one typed wrong can be corrected meanwhile. */
  const limitOf = (button: HTMLElement) => {
    const limit = button === confirm ? signInLimit : codeLimit;
    if (!limit || limit.until <= Date.now()) return null;
    // Sign in goes to the code already sent instead.
    if (button === send && limit.spacing) return null;
    const address = button === send ? typed() : codeEmail;
    return button === confirm || limit.email === address ? limit : null;
  };
  /**
   * Draws which of the sign-in's buttons take a tap: not one whose request
   * is under way, nor the code step's other one meanwhile, nor one a limit
   * holds, until its time is up. Such a button is marked `aria-disabled`,
   * not disabled, so it keeps the focus and a screen reader stays there.
   */
  const buttons = () => {
    const codeStepBusy = working.has(confirm) || working.has(resend);
    for (const button of idle.keys()) {
      button.classList.toggle('working', working.has(button));
      const busy = button === send ? working.has(send) : codeStepBusy;
      if (busy || limitOf(button)) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
      words(button);
    }
    // The code being checked is of this address.
    if (working.has(confirm)) edit.setAttribute('aria-disabled', 'true');
    else edit.removeAttribute('aria-disabled');
    clearTimeout(limitTimer);
    const next = Math.min(
      ...[codeLimit, signInLimit].flatMap((limit) => {
        const left = limit ? limit.until - Date.now() : 0;
        if (left <= 0) return [];
        return limit === limitOf(resend) && limit!.spacing
          ? [nextSecond(limit!)]
          : [left];
      }),
    );
    if (next < Infinity)
      limitTimer = window.setTimeout(() => {
        if (told && told.until <= Date.now()) clearNotice();
        buttons();
      }, next);
  };
  /**
   * Writes `button`'s words when no request of its own is under way: New code
   * with the seconds left of the minute after the last one, which a screen
   * reader gets when it is tapped (`tellLimit`).
   */
  const words = (button: HTMLElement) => {
    if (working.has(button)) return;
    const limit = limitOf(button);
    waitWords(button, idle.get(button)!, limit?.spacing ? limit : null);
  };
  /** Shows the code step for `address`, to which another code may go in
   * `wait` ms; null, at once. */
  const codeSent = (address: string, wait: number | null) => {
    codeEmail = address;
    spaceCodes(address, wait);
    otp.value = '';
    otp.removeAttribute('aria-invalid');
    step();
    if (signingIn) otp.focus();
  };
  const spaceCodes = (address: string, wait: number | null) => {
    if (wait === null) return;
    codeLimit = { until: Date.now() + wait, email: address, spacing: true };
    buttons();
  };
  /** Says the limit that holds `button`, if any, with the time left. */
  const tellLimit = (button: HTMLElement) => {
    const limit = limitOf(button);
    if (!limit) return;
    if (limit.spacing) {
      tell('info', `${newCodeIn(limit)}.`, button, limit);
      told = limit;
      return;
    }
    tell(
      'error',
      refusal(
        429,
        undefined,
        limit.until - Date.now(),
        button === confirm ? undefined : TOO_MANY_CODES,
      ),
      button,
      limit,
    );
    told = limit;
  };
  /** Whether `button` takes no tap now; one a limit holds says why. */
  const held = (button: HTMLElement) => {
    // The timer may be late, as on a phone that was locked.
    buttons();
    if (!button.hasAttribute('aria-disabled')) return false;
    if (!working.size) tellLimit(button);
    return true;
  };
  /** Says why `button`'s request failed, and holds it for as long as a limit
   * reached asks, whether or not the notice still shows. */
  const refused = (
    button: HTMLElement,
    error: unknown,
    address: string,
    from = button,
  ) => {
    tell('error', reason(error), from);
    if (!(error instanceof AccountError) || !error.wait) return;
    if (error.code === CODE_WAIT) return spaceCodes(address, error.wait);
    const limit = { until: Date.now() + error.wait, email: address };
    if (button === confirm) signInLimit = limit;
    else codeLimit = limit;
    told = limit;
    buttons();
  };
  /** The sign-in's buttons, each with its own words. */
  const idle = new Map([
    [send, 'Sign in'],
    [confirm, 'Confirm code'],
    [resend, 'New code'],
  ]);
  /** What `button` is doing, in its place and to a screen reader; none, its
   * own words again. */
  const progress = (button: HTMLElement, doing = '') => {
    if (doing) working.add(button);
    else working.delete(button);
    buttons();
    if (doing) button.textContent = t(doing);
    $('account-progress').textContent = doing ? t(doing) : '';
  };
  // Read in place, so the address typed and the route stay; a new tab, when
  // asked for, has the page on its own.
  for (const page of ['terms', 'privacy'] as const) {
    const link = $(`account-${page}`);
    link.onclick = (event) => {
      if (opensElsewhere(event)) return;
      event.preventDefault();
      showFrom(link, page);
    };
  }

  async function render() {
    known = await syncAccount().catch(() => undefined);
    const active = known?.active === true;
    signedIn.hidden = !active;
    signedOut.hidden = active;
    $('account-loading').hidden = true;
    signInView(shown && !active);
    linkPages(getLanguage(), location.hash);
    if (active) {
      const address = known?.email ?? '';
      $('account-in-email').textContent = address;
      $('account-in-email').title = address;
      const outcome = syncOutcome(known);
      const line = syncedLine(known!, outcome);
      $('account-synced').textContent = t(line.text);
      syncLine.firstElementChild!.replaceWith(icon(line.icon));
      syncLine.classList.toggle('account-not-synced', line.icon === 'alert');
      syncLine.classList.toggle('account-synced-ok', line.icon === 'check');
      showSpace(known?.space);
      // Entries the account did not take: how many, and on demand which
      // and why, apart from the account's card.
      const here = outcome.onlyHere;
      if (!here.length) onlyHere.open = false;
      onlyHere.hidden = !here.length;
      if (here.length) {
        const words = onlyHereWords(here);
        $('account-only-count').textContent = t(words.count);
        see = words.see;
        toggleText();
        onlyHereList($('account-only-list'), here);
      }
      // Entries of the account this version could not read, until each
      // reads or the account takes a newer one from here.
      const unread = known?.unread ?? [];
      unreadNotice.hidden = !unread.length;
      if (unread.length)
        $('account-unread-count').textContent = t(
          counted(unread, 'on the account could not be read'),
        );
    }
  }

  /**
   * The account's space as the server last answered it, kept while a sync
   * runs or the page is offline: a meter of its bytes, read once as its
   * words; none known yet, a dash with no bar and no meter.
   */
  function showSpace(space: AccountSpace | undefined) {
    const meter = $('account-space');
    const bar = $('account-space-bar');
    bar.hidden = !space;
    $('account-space-unknown').hidden = !!space;
    if (!space) {
      $('account-space-value').textContent = '–';
      for (const name of METER) meter.removeAttribute(name);
      return;
    }
    const words = spaceWords(space);
    $('account-space-value').textContent = t(words.text);
    meter.setAttribute('role', 'meter');
    meter.setAttribute('aria-labelledby', 'account-space-label');
    meter.setAttribute('aria-valuemin', '0');
    meter.setAttribute('aria-valuemax', String(space.limit));
    meter.setAttribute(
      'aria-valuenow',
      String(Math.min(space.used, space.limit)),
    );
    meter.setAttribute('aria-valuetext', t(words.spoken));
    (bar.firstElementChild as HTMLElement).style.width =
      `${words.share * 100}%`;
    bar.classList.toggle('account-space-high', words.level === 'high');
    bar.classList.toggle('account-space-critical', words.level === 'critical');
    bar.classList.toggle('account-space-full', words.full);
  }

  /** Shows the sheet's step: the email, or the code sent to `codeEmail`. */
  function step() {
    const code = codeEmail !== null;
    emailStep.hidden = code;
    codeStep.hidden = !code;
    if (code) {
      $('account-code-email').textContent = codeEmail;
      $('account-code-email').title = codeEmail ?? '';
    }
    buttons();
  }

  /** Whether the sign-in is in view: the area shows, signed out. */
  let signingIn = false;
  // The sign-in comes into view with no field focused, so no keyboard comes
  // up by itself; Turnstile starts its check as it does, and goes with it.
  function signInView(on: boolean) {
    if (on === signingIn) return;
    signingIn = on;
    if (!on) {
      check?.remove();
      check = null;
      // A code still waiting for that check is not asked for any more; one
      // already asked for goes on.
      if (request && !request.sending) {
        request = null;
        progress(send);
      }
      return;
    }
    if (!codeEmail && !email.value && known?.email) email.value = known.email;
    step();
    check ??= readyCheck($('account-out-check'));
  }

  /** The first code's request under way. */
  let request: { sending: boolean } | null = null;
  emailStep.onsubmit = (event) => {
    event.preventDefault();
    if (held(send)) return;
    const address = typed();
    if (!email.checkValidity() || !address.includes('@')) {
      tell('error', 'Enter a valid email address.', email);
      email.focus();
      return;
    }
    clearNotice();
    // A code went there less than a minute ago: back to it, asking nothing.
    if (
      codeLimit?.spacing &&
      codeLimit.email === address &&
      codeLimit.until > Date.now()
    ) {
      codeSent(address, null);
      tell('info', refusal(429, CODE_WAIT, null), otp);
      return;
    }
    check ??= readyCheck($('account-out-check'));
    const own = { sending: false };
    request = own;
    // Answers the tap at once. With the check's pass ready, as it mostly is,
    // the code is asked for before this is drawn.
    progress(send, 'Wait for the check…');
    // Still waiting: the field lets its keyboard go, which would cover what
    // the check may ask.
    setTimeout(() => {
      if (request === own && !own.sending && document.activeElement === email)
        send.focus({ preventScroll: true });
    });
    const settled = (then: () => void) => {
      if (request !== own) return;
      request = null;
      progress(send);
      then();
    };
    void askCode(address, check, () => {
      own.sending = true;
      progress(send, 'Sending code…');
    }).then(
      (wait) =>
        settled(() => {
          codeSent(address, wait);
          tell('success', 'Code sent.', otp);
        }),
      (error: unknown) =>
        settled(() => {
          // The pass went with this request: another try needs its own.
          check?.renew();
          // Sent from elsewhere, or before a reload: that code is the one to
          // type, and New code waits.
          if (error instanceof AccountError && error.code === CODE_WAIT) {
            codeSent(address, error.wait ?? null);
            tell('info', error.message, otp);
          } else refused(send, error, address);
        }),
    );
  };
  // Another address: a limit the last one reached does not hold it.
  email.addEventListener('input', () => {
    if (told && !limitOf(send)) clearNotice();
    buttons();
  });

  otp.addEventListener('input', () => tidyCode(otp));
  drawCaret(otp);

  codeStep.onsubmit = (event) => {
    event.preventDefault();
    if (held(confirm)) return;
    const code = readCode(otp);
    if (!CODE.test(code) || !codeEmail) {
      correctCode(otp);
      tell('error', 'Enter the 6-digit code.', otp);
      return;
    }
    const address = codeEmail;
    clearNotice();
    progress(confirm, 'Signing in…');
    void signIn(address, code).then(
      async (user) => {
        codeEmail = null;
        track('account_used', { action: 'signed_in' });
        await bindSyncAccount(user.id, {
          active: true,
          email: user.email,
          signedInAt: new Date().toISOString(),
        });
        // Signed in: My account shows the address and the first sync, from
        // its title, as the sign-in's button is gone.
        say('');
        await render();
        progress(confirm);
        $('account-title').focus({ preventScroll: true });
        await syncNow();
        await render();
      },
      (error: unknown) => {
        progress(confirm);
        // The field first: what is said after the focus moves is not cut.
        const wrong =
          error instanceof AccountError && error.code === 'INVALID_OTP';
        if (wrong) correctCode(otp);
        refused(confirm, error, address, wrong ? otp : confirm);
      },
    );
  };

  /** New code's request under way, until its address is edited. */
  let resending: object | null = null;
  resend.onclick = () => {
    if (!codeEmail || held(resend)) return;
    const address = codeEmail;
    clearNotice();
    progress(resend, 'Wait for the check…');
    const own = {};
    resending = own;
    const settled = (then: () => void) => {
      if (resending !== own) return;
      resending = null;
      progress(resend);
      then();
    };
    const check = {
      pass: () => turnstilePass($('account-code-check')),
    };
    void askCode(address, check, () => progress(resend, 'Sending code…')).then(
      (wait) =>
        settled(() => {
          otp.value = '';
          otp.removeAttribute('aria-invalid');
          spaceCodes(address, wait);
          tell('success', 'Code sent.', resend);
        }),
      (error: unknown) => settled(() => refused(resend, error, address)),
    );
  };
  // Back to the email step with the address to correct: nothing is sent until
  // Sign in, not even a new code still waiting for its check.
  edit.onclick = () => {
    if (!codeEmail || working.has(confirm)) return;
    if (resending) {
      resending = null;
      dropPass();
      progress(resend);
    }
    clearNotice();
    // Set anew, so the caret is at its end.
    email.value = '';
    email.value = codeEmail;
    codeEmail = null;
    step();
    // In the tap itself, so a phone brings its keyboard up.
    email.focus();
    check?.renew();
  };

  /** Shows the sign-in, the account signed out, and says so. */
  const left = async (message: string) => {
    say('');
    await render();
    // The button pressed is gone: the area's title, with no keyboard.
    $('account-title').focus({ preventScroll: true });
    tell('success', message, $('account-title'));
  };

  // Offline, the session ends on the Worker once the connection returns;
  // syncing stops here at once either way.
  const waitOnline = onlineAttempt();
  $('account-sign-out').onclick = () => {
    const end = () => void signOut().catch(() => undefined);
    if (!waitOnline(end)) end();
    track('account_used', { action: 'signed_out' });
    void stopSync().then(() =>
      left('Signed out. Your routes stay on this device.'),
    );
  };

  /** Downloads the account's data with `button` busy, telling `report`
   * why it could not (an ended session also stops syncing). */
  const downloadData = (
    button: HTMLButtonElement,
    report: (message: string) => void,
  ) => {
    report('');
    void busy(button, t('Exporting…'), exportAccount).then(
      async ({ text, unreadable }) => {
        track('account_used', { action: 'exported' });
        const result = await exportFile(
          text,
          `nautavo-account-${new Date().toISOString().slice(0, 10)}.json`,
          {
            share: sharesFirst(),
            types: JSON_TYPES,
            downloadType: 'application/json',
          },
        );
        // Entries this version could not read are in the file as stored.
        if (result !== 'cancelled' && unreadable)
          report(
            unreadable === 1
              ? '1 item could not be read here and is in the file as stored.'
              : `${unreadable} items could not be read here and are in the file as stored.`,
          );
      },
      async (error: unknown) => {
        if (error instanceof AccountError && error.status === 401)
          await setSyncActive(false);
        report(reason(error));
      },
    );
  };
  $('account-export').onclick = () =>
    downloadData($<HTMLButtonElement>('account-export'), say);

  setupDeletion(deleteSheet, render, downloadData, async () => {
    await setSyncActive(false);
    await render();
    $('account-title').focus({ preventScroll: true });
    tell('error', 'Your session ended. Sign in again.', $('account-title'));
  });

  libraryChanges.addEventListener('account', () => void render());
  libraryChanges.addEventListener('synced', () => void render());
  $('language').addEventListener('change', () => {
    for (const button of idle.keys())
      if (!working.has(button)) progress(button);
    void render();
  });
  void render();
  return {
    async enter() {
      shown = true;
      say('');
      await render();
    },
    leave() {
      shown = false;
      signInView(false);
    },
  };
}

/**
 * The deletion's sheet, in four steps: what goes and what stays (with the
 * download of the account's data), a code asked for, that code confirmed, and
 * the word typed for the final button. Confirming the code only moves on: the
 * Worker answers with an authorization for this session, kept here alone and
 * good for a few minutes, and only the final button spends it (Enter or Done
 * in a field never does). Cancel, in every step, drops what is under way and
 * the authorization, so the next time starts from the first step. Once the
 * deletion starts nothing offers to cancel it; an answer that never came says
 * the result is not known, without asking again, and only the Worker's word
 * that the account is gone shows it as deleted. `ended` runs when the session
 * turns out to be over.
 */
function setupDeletion(
  dialog: HTMLDialogElement,
  render: () => Promise<void>,
  downloadData: (
    button: HTMLButtonElement,
    report: (message: string) => void,
  ) => void,
  ended: () => Promise<void>,
) {
  const steps = Array.from({ length: STEPS }, (_, i) =>
      $(`account-delete-${i + 1}`),
    ),
    receipt = $('account-delete-done'),
    download = $<HTMLButtonElement>('account-delete-download'),
    send = $<HTMLButtonElement>('account-delete-send'),
    otp = $<HTMLInputElement>('account-delete-otp'),
    resend = $<HTMLButtonElement>('account-delete-resend'),
    checkCode = $<HTMLButtonElement>('account-delete-check-code'),
    word = $<HTMLInputElement>('account-delete-word'),
    confirm = $<HTMLButtonElement>('account-delete-confirm'),
    close = $<HTMLButtonElement>('account-delete-close'),
    cancels = dialog.querySelectorAll<HTMLButtonElement>(
      '.account-delete-cancel',
    );
  const marks = dialog.querySelectorAll('.delete-mark');
  for (const [i, name] of (
    ['cloud', 'phone', 'download', 'mail', 'tick'] as const
  ).entries())
    marks[i].append(icon(name));

  /** The account's address, as the device knows it. */
  let address = '';
  /** What a confirmed code gave, until it is spent, refused or dropped. */
  let authorization = '';
  /** The request under way and its button; none once Cancel drops it. */
  let working: { button: HTMLButtonElement; idle: string } | null = null;
  /** The final button was pressed and its answer is awaited. */
  let deleting = false;
  /** The minute after a code sent: another one waits, as in the sign-in. */
  let waiting: Limit | null = null;
  /** The last code sent takes no confirmation any more. */
  let spent = false;
  let waitTimer: number | undefined;
  /** That minute, while it lasts for this address. */
  const wait = () =>
    waiting && waiting.until > Date.now() && waiting.email === address
      ? waiting
      : null;
  /** The minute that holds `button`. Within it, Send code goes back to a code
   * that still works instead. */
  const holds = (button: HTMLElement) =>
    button === resend || (button === send && spent) ? wait() : null;
  const asks = new Map([
    [send, 'Send code'],
    [resend, 'Send a new code'],
  ]);
  /** Takes the sheet's last notice away, if it still shows. */
  let dropNotice = () => {};
  const tell = (kind: SnackbarKind, message: string, from: HTMLElement) => {
    dropNotice = notify({ kind, message, from });
  };

  const say = (n: number, message: string) => {
    const line = $(`account-delete-error-${n}`);
    showError(line, message);
    if (message) line.scrollIntoView({ block: 'nearest' });
  };
  /** Whether each step's button has what it asks for. */
  const update = () => {
    confirm.disabled = word.value.trim().toUpperCase() !== t('DELETE');
    // At work, a button keeps the focus and takes no tap.
    for (const button of [send, resend, checkCode, confirm]) {
      button.classList.toggle('working', working?.button === button);
      if (working || holds(button))
        button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
    }
    for (const [button, own] of asks)
      if (working?.button !== button) waitWords(button, own, holds(button));
    clearTimeout(waitTimer);
    const held = dialog.open && wait();
    if (held) waitTimer = window.setTimeout(update, nextSecond(held));
    otp.readOnly = working?.button === checkCode;
    word.readOnly = deleting;
    for (const cancel of cancels) cancel.disabled = deleting;
  };
  /** Shows `step`, from its title. */
  const show = (step: HTMLElement) => {
    for (const other of [...steps, receipt]) other.hidden = other !== step;
    const title = step.querySelector('h2')!;
    dialog.setAttribute('aria-labelledby', title.id);
    step.querySelector('.delete-body')!.scrollTop = 0;
    title.focus({ preventScroll: true });
  };
  /** Back to where a code is asked for, saying why. */
  const askAgain = (message: string) => {
    authorization = '';
    show(steps[1]);
    say(2, message);
  };
  /** Says what `button` is doing, in its place and to a screen reader. */
  const doing = (button: HTMLButtonElement, words: string) => {
    button.textContent = t(words);
    $('account-delete-progress').textContent = t(words);
  };
  const settle = () => {
    if (!working) return;
    working.button.textContent = working.idle;
    working = null;
    $('account-delete-progress').textContent = '';
  };
  /**
   * Runs `task` from `button`, in step `n`: one request at a time, and an
   * answer that comes after Cancel changes nothing. `failed` handles a
   * refusal of its own; else the step says why.
   */
  const run = async <T>(
    n: number,
    button: HTMLButtonElement,
    words: string,
    task: (say: (words: string) => void) => Promise<T>,
    done: (answer: T) => void | Promise<void>,
    failed: (code: string, problem: AccountError) => boolean = () => false,
  ) => {
    if (working) return;
    const own = { button, idle: button.textContent };
    working = own;
    say(n, '');
    doing(button, words);
    update();
    const mine = () => working === own;
    let answer: { value: T } | { problem: unknown };
    try {
      answer = {
        value: await task((words) => {
          if (mine()) doing(button, words);
        }),
      };
    } catch (problem) {
      answer = { problem };
    }
    if (!mine()) return;
    settle();
    deleting = false;
    update();
    if ('value' in answer) return done(answer.value);
    const { problem } = answer;
    if (problem instanceof AccountError) {
      if (problem.status === 401) {
        dialog.close();
        return ended();
      }
      if (failed(problem.code ?? '', problem)) return;
    }
    say(n, reason(problem));
  };

  /** Shows the step that takes the code, from step `n`, saying why. */
  const toCode = (n: number, kind: SnackbarKind, message: string) => {
    if (n === 2) {
      say(3, '');
      show(steps[2]);
    }
    tell(kind, message, n === 2 ? otp : resend);
  };
  const startWait = (ms: number | null | undefined) => {
    waiting = ms ? { until: Date.now() + ms, email: address } : null;
    update();
  };
  /** Asks for a code from step `n` with `button`, unless one was sent less
   * than a minute ago, then shows the step that takes it. */
  const ask = (n: number, button: HTMLButtonElement, check: string) => {
    if (working) return;
    // The timer may be late, as on a phone that was locked.
    update();
    const held = holds(button);
    if (held) return tell('info', `${newCodeIn(held)}.`, button);
    const just = refusal(429, CODE_WAIT, null);
    if (wait()) return toCode(n, 'info', just);
    dropNotice();
    void run(
      n,
      button,
      'Wait for the check…',
      (say) =>
        askDeletionCode(address, { pass: () => turnstilePass($(check)) }, () =>
          say('Sending code…'),
        ),
      (ms) => {
        // The last code, replaced, is worth nothing now.
        otp.value = '';
        otp.removeAttribute('aria-invalid');
        spent = false;
        startWait(ms);
        toCode(n, 'success', 'Code sent.');
      },
      (refused, problem) => {
        if (refused !== CODE_WAIT) return false;
        startWait(problem.wait);
        toCode(n, 'info', just);
        return true;
      },
    );
  };

  $('account-delete').onclick = async () => {
    const account = await syncAccount().catch(() => undefined);
    address = account?.email ?? '';
    showWhole($('account-delete-email'), address);
    showWhole(
      $('account-delete-sent'),
      t(`We sent a code to ${address}. It is valid for 10 minutes.`),
    );
    for (let n = 1; n <= STEPS; n++) say(n, '');
    word.value = otp.value = '';
    otp.removeAttribute('aria-invalid');
    confirm.parentElement!.hidden = false;
    close.parentElement!.hidden = true;
    word.disabled = false;
    dialog.showModal();
    update();
    show(steps[0]);
  };
  download.onclick = () => downloadData(download, (message) => say(1, message));
  $('account-delete-next').onclick = () => show(steps[1]);
  send.onclick = () => ask(2, send, 'account-delete-check');
  resend.onclick = () => ask(3, resend, 'account-delete-resend-check');
  otp.addEventListener('input', () => tidyCode(otp));
  drawCaret(otp);
  steps[2].onsubmit = (event) => {
    event.preventDefault();
    if (working) return;
    const code = readCode(otp);
    if (!CODE.test(code)) {
      correctCode(otp);
      say(3, 'Enter the 6-digit code.');
      return;
    }
    dropNotice();
    void run(
      3,
      checkCode,
      'Checking the code…',
      () => confirmDeletionCode(code),
      (given) => {
        authorization = given;
        spent = true;
        word.value = otp.value = '';
        update();
        say(4, '');
        show(steps[3]);
      },
      (refused, { status }) => {
        if (refused === NO_ANSWER || (status ?? 0) >= 500) {
          // The code may have been spent: a new one is needed.
          spent = true;
          otp.value = '';
          say(3, 'Could not check the code. Send a new one.');
          return true;
        }
        if (refused === 'INVALID_OTP') correctCode(otp);
        else if (refused) spent = true;
        return false;
      },
    );
  };
  word.addEventListener('input', update);
  // Enter or Done only ends the typing: the deletion starts from its button.
  word.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    word.blur();
  });
  confirm.onclick = () => {
    if (working || confirm.disabled || !authorization) return;
    deleting = true;
    const given = authorization;
    void run(
      4,
      confirm,
      'Deleting the account…',
      () => deleteAccount(given),
      async () => {
        authorization = '';
        track('account_used', { action: 'deleted' });
        await stopSync(true);
        show(receipt);
        await render();
      },
      (refused, { status }) => {
        if (refused === DELETION_EXPIRED) {
          askAgain('The confirmation expired. Ask for a new code.');
          return true;
        }
        if (refused !== NO_ANSWER && (status ?? 0) < 500) return false;
        // The answer never came, or not from a Worker that finished: say so,
        // offer only to close, ask nothing again.
        authorization = '';
        say(4, 'Could not confirm whether the account was deleted.');
        word.disabled = true;
        confirm.parentElement!.hidden = true;
        close.parentElement!.hidden = false;
        close.focus();
        return true;
      },
    );
  };
  for (const button of [...cancels, close])
    button.onclick = () => dialog.close();
  $('account-delete-saved').onclick = () => {
    dialog.close();
    showArea('saved');
  };
  // While the deletion is under way, Escape does not close the sheet.
  dialog.addEventListener('cancel', (event) => {
    if (deleting) event.preventDefault();
  });
  dialog.addEventListener('close', () => {
    // A browser may close it anyway at a second Escape; its answer is needed.
    if (deleting) {
      dialog.showModal();
      confirm.focus();
      return;
    }
    if (working) {
      // A code whose confirmation is under way may be spent by it.
      if (working.button === checkCode) spent = true;
      settle();
      dropPass();
    }
    authorization = '';
    dropNotice();
    update();
    // Deleted, or not known: the area shows what the device knows now, and
    // the button that opened the sheet may be gone.
    if (!receipt.hidden) $('account-title').focus({ preventScroll: true });
    else void render();
  });
  $('language').addEventListener('change', update);
  keepAboveKeyboard(dialog);
  keepStill(dialog);
}

/**
 * Marks the steps whose content the sheet has no room for (`scrolls`), the
 * only ones a drag moves (style.css): anywhere else, a drag would move the
 * page under the sheet.
 */
function keepStill(dialog: HTMLDialogElement) {
  const bodies = [...dialog.querySelectorAll<HTMLElement>('.delete-body')];
  const measure = new ResizeObserver(() => {
    for (const body of bodies)
      body.classList.toggle('scrolls', body.scrollHeight > body.clientHeight);
  });
  for (const body of bodies) {
    measure.observe(body);
    measure.observe(body.firstElementChild!);
  }
}

/** Keeps an open sheet, its fields and its buttons, above a phone's keyboard,
 * which covers the page without making it shorter. */
function keepAboveKeyboard(dialog: HTMLDialogElement) {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const place = () => {
    // Zoomed in, the visible part says nothing of a keyboard.
    const covered =
      dialog.open && viewport.scale === 1
        ? Math.max(0, innerHeight - viewport.offsetTop - viewport.height)
        : 0;
    dialog.style.setProperty('--keyboard', `${Math.round(covered)}px`);
  };
  viewport.addEventListener('resize', place);
  viewport.addEventListener('scroll', place);
}
