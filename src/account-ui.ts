// The optional account (docs/ACCOUNTS.md), My account, an area of its own in
// the main navigation (src/app-areas.ts): signed out, its sign-in (an email
// with Turnstile checking, then the code sent to it); signed in, in rows like Settings: the address, its last
// sync and the sign-out, then under Privacy the download of its data and the
// deletion, confirmed in two steps of its own sheet.
// Loaded only by a build for an environment with accounts (vite.config.ts);
// the requests are in src/account-client.ts.
import {
  AccountError,
  askCode,
  deleteAccount,
  exportAccount,
  NO_ANSWER,
  refusal,
  signIn,
  signOut,
  TOO_MANY_CODES,
} from './account-client';
import { track } from './analytics';
import { byId as $ } from './dom';
import { getLanguage, pageQuery, t } from './i18n';
import { icon, iconControl, type IconName } from './icons';
import { onlineAttempt } from './offline';
import {
  bindSyncAccount,
  libraryChanges,
  setSyncActive,
  stopSync,
  syncAccount,
  type SyncAccount,
} from './saved-routes';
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

/** A sign-in this recent deletes the account without a new code; the
 * Worker allows 15 minutes, and a minute is left for the clocks. */
const FRESH_MS = 14 * 60_000;
const CODE = /^\d{6}$/;
/** Enter held down repeats well within this. */
const REPEAT_MS = 1000;
/** What a code pasted from an email may hold between its digits: spaces,
 * no-break and thin ones included, and the zero-width characters. */
const SPACES = /[\s\u200b-\u200d\u2060]+/g;

/** A field in a card: its label above, the input below. */
const field = (id: string, label: string, attributes: string) =>
  `<div class="settings-card"><div class="settings-field"><label for="${id}">${label}</label><input id="${id}" ${attributes} /></div></div>`;
/** The attributes that make My account's space a meter, while one is known. */
const METER = [
  'role',
  'aria-labelledby',
  'aria-valuemin',
  'aria-valuemax',
  'aria-valuenow',
  'aria-valuetext',
] as const;
const CODE_INPUT =
  'type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" class="code-input"';

/** My account in its area, under the area's title (index.html): signed in,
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
  <p class="hint account-terms"><span>By signing in you accept the</span> <a id="account-terms" target="_blank" rel="noopener">Terms</a> <span>and the</span> <a id="account-privacy" target="_blank" rel="noopener">Privacy notice</a><span>.</span></p>
</form>
<form id="account-code-step" novalidate hidden>
  <div><p id="account-sent" class="account-edit-label">Sent to</p><button id="account-edit-email" class="account-edit" type="button"><span class="sr-only">Edit email</span> <span id="account-code-email" class="account-address"></span></button></div>
  ${field('account-otp', 'Enter the code we sent to your email', `${CODE_INPUT} enterkeyhint="go" aria-describedby="account-sent account-code-email"`)}
  <div id="account-code-check" class="account-check"></div>
  <button id="account-sign-in" class="primary account-action" type="submit">Confirm code</button>
  <button id="account-resend" class="account-action account-secondary" type="button">New code</button>
</form>
<p id="account-progress" class="sr-only" role="status"></p>
</div>
<p id="account-status" class="hint" role="status"></p>
</section>`;

/** A sheet's title, centered between a space and its close button. */
const head = (id: string, title: string) =>
  `<div class="account-sheet-head"><span></span><h2 id="${id}">${title}</h2><button class="account-sheet-close" type="button">Close</button></div>`;

const DELETE = `${head('account-delete-title', 'Delete account?')}
<div id="account-delete-intro">
  <p class="account-delete-what"><strong>Removed from the account</strong><span>The account, its sessions and its synced saved routes and favorites. The server's recovery copies are erased within 7 days.</span></p>
  <p class="account-delete-what"><strong>Kept on your devices</strong><span>The saved routes and favorites on this device and on your others, which stop syncing.</span></p>
  <button id="account-delete-download" class="account-action account-secondary" type="button">Download my data first</button>
  <p id="account-delete-intro-error" class="dialog-error" role="alert" hidden></p>
  <div class="account-pair">
    <button id="account-delete-keep" class="account-action" type="button">Cancel</button>
    <button id="account-delete-next" class="account-action" type="button">Next</button>
  </div>
</div>
<div id="account-delete-form" hidden>
  ${field('account-delete-word', 'Type DELETE to confirm', 'type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done"')}
  <div id="account-delete-code" class="account-confirm" hidden>
    <p class="account-delete-why">For your safety, deleting the account needs a sign-in from the last 15 minutes. Confirm it is you with a code sent to your email.</p>
    <div id="account-delete-entry" class="account-confirm-entry" hidden>
      <p class="account-sent"><span>Code sent to</span><strong id="account-delete-email" class="account-address"></strong></p>
      ${field('account-delete-otp', 'Code', `${CODE_INPUT} maxlength="6" enterkeyhint="done"`)}
    </div>
    <div id="account-delete-check" class="account-check"></div>
    <button id="account-delete-send" class="account-action account-secondary" type="button">Send code</button>
  </div>
  <p id="account-delete-error" class="dialog-error" role="alert" hidden></p>
  <div id="account-delete-actions" class="account-stack">
    <button id="account-delete-confirm" class="danger account-action" type="button" disabled>Delete account</button>
    <button id="account-delete-back" class="account-action" type="button">Back</button>
  </div>
  <button id="account-delete-done" class="account-action" type="button" hidden>Close</button>
</div>`;

/** A sheet from the bottom, like the app's others, holding `html`. */
function sheet(id: string, title: string, html: string): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  dialog.id = id;
  dialog.className = 'nav-notice account-flow';
  dialog.setAttribute('aria-labelledby', title);
  dialog.tabIndex = -1;
  dialog.innerHTML = html;
  document.body.append(dialog);
  return dialog;
}

/** The message of a refusal, or the general one. */
const reason = (error: unknown) =>
  error instanceof AccountError
    ? error.message
    : 'Something went wrong. Try again.';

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

/** A limit reached: until when, as its answer said, and for a code asked
 * for, the address it was for. */
interface Limit {
  until: number;
  email?: string;
}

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
    'account-delete-title',
    DELETE,
  );
  const close = deleteSheet.querySelector<HTMLElement>('.account-sheet-close')!;
  iconControl(close, 'close', 'Close', true);
  close.onclick = () => deleteSheet.close();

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
    }
    // The code being checked is of this address.
    if (working.has(confirm)) edit.setAttribute('aria-disabled', 'true');
    else edit.removeAttribute('aria-disabled');
    clearTimeout(limitTimer);
    const next = Math.min(
      ...[codeLimit, signInLimit].flatMap((limit) =>
        limit && limit.until > Date.now() ? [limit.until] : [],
      ),
    );
    if (next < Infinity)
      limitTimer = window.setTimeout(() => {
        if (told && told.until <= Date.now()) clearNotice();
        buttons();
      }, next - Date.now());
  };
  /** Says the limit that holds `button`, if any, with the time left. */
  const tellLimit = (button: HTMLElement) => {
    const limit = limitOf(button);
    if (!limit) return;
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
    button.textContent = t(doing || idle.get(button)!);
    $('account-progress').textContent = doing ? t(doing) : '';
  };
  const links = () => {
    const query = pageQuery(getLanguage());
    $<HTMLAnchorElement>('account-terms').href = `./terms${query}`;
    $<HTMLAnchorElement>('account-privacy').href = `./privacy${query}`;
  };

  async function render() {
    known = await syncAccount().catch(() => undefined);
    const active = known?.active === true;
    signedIn.hidden = !active;
    signedOut.hidden = active;
    $('account-loading').hidden = true;
    signInView(shown && !active);
    links();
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
      () =>
        settled(() => {
          codeEmail = address;
          otp.value = '';
          otp.removeAttribute('aria-invalid');
          step();
          if (signingIn) otp.focus();
          tell('success', 'Code sent.', otp);
        }),
      (error: unknown) =>
        settled(() => {
          // The pass went with this request: another try needs its own.
          check?.renew();
          refused(send, error, address);
        }),
    );
  };
  // Another address: a limit the last one reached does not hold it.
  email.addEventListener('input', () => {
    if (told && !limitOf(send)) clearNotice();
    buttons();
  });

  // A code is pasted or filled in as the email shows it, spaces included:
  // they go before its six digits are counted.
  const readCode = () => otp.value.replace(SPACES, '').slice(0, 6);
  otp.addEventListener('input', () => {
    otp.removeAttribute('aria-invalid');
    const code = readCode();
    if (otp.value !== code) otp.value = code;
  });
  /** Back to the code, selected, so typing replaces it. */
  const correct = () => {
    otp.setAttribute('aria-invalid', 'true');
    otp.focus();
    otp.select();
  };

  codeStep.onsubmit = (event) => {
    event.preventDefault();
    if (held(confirm)) return;
    const code = readCode();
    if (!CODE.test(code) || !codeEmail) {
      correct();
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
        if (wrong) correct();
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
      pass: () => turnstilePass($('account-code-check'), true),
    };
    void askCode(address, check, () => progress(resend, 'Sending code…')).then(
      () =>
        settled(() => {
          otp.value = '';
          otp.removeAttribute('aria-invalid');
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

  /** Shows the sign-in, the account signed out or deleted, and says so. */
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

  setupDeletion(
    deleteSheet,
    render,
    () => left('Account deleted. Your routes stay on this device.'),
    downloadData,
  );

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
 * The deletion's sheet: what leaves the account and what stays (with the
 * download of its data first), then the word and, for a sign-in older than
 * 15 minutes, a code asked for only by Send code. Nothing goes to the Worker
 * before the final button, and nothing but that button starts the deletion
 * (Enter or Done in a field never does). Once it starts, nothing offers to
 * cancel; an answer that never came says the result is not known, without
 * asking again, and only the Worker's word that the account is gone closes
 * the sheet as done.
 */
function setupDeletion(
  dialog: HTMLDialogElement,
  render: () => Promise<void>,
  deleted: () => Promise<void>,
  downloadData: (
    button: HTMLButtonElement,
    report: (message: string) => void,
  ) => void,
) {
  const intro = $('account-delete-intro'),
    form = $('account-delete-form'),
    word = $<HTMLInputElement>('account-delete-word'),
    codeBlock = $('account-delete-code'),
    entry = $('account-delete-entry'),
    otp = $<HTMLInputElement>('account-delete-otp'),
    send = $<HTMLButtonElement>('account-delete-send'),
    error = $('account-delete-error'),
    actions = $('account-delete-actions'),
    back = $<HTMLButtonElement>('account-delete-back'),
    confirm = $<HTMLButtonElement>('account-delete-confirm'),
    done = $<HTMLButtonElement>('account-delete-done'),
    close = dialog.querySelector<HTMLButtonElement>('.account-sheet-close')!;
  let address = '';
  /** A new code is needed: the sign-in is older than 15 minutes. */
  let reauth = false;
  /** A code went out (the Worker said so) and none was used since. */
  let codeSent = false;
  /** The code was accepted: the sign-in is fresh, the deletion may go. */
  let verified = false;
  /** The final button was pressed and its answer is awaited. */
  let deleting = false;
  const failed = (problem: unknown) => showError(error, reason(problem));
  /** The final button waits for the word and, when asked, the code. */
  const ready = () =>
    word.value.trim().toUpperCase() === t('DELETE') &&
    (!reauth || verified || (codeSent && CODE.test(otp.value.trim())));
  const update = () => {
    codeBlock.hidden = !reauth || verified;
    entry.hidden = !codeSent;
    send.textContent = t(codeSent ? 'New code' : 'Send code');
    confirm.disabled = deleting || !ready();
    for (const control of [back, close, send, word, otp])
      control.disabled = deleting;
    back.hidden = deleting;
  };
  /** Shows the code's block, explaining why; nothing is sent. */
  const askReauth = () => {
    reauth = true;
    verified = false;
    codeSent = false;
    otp.value = '';
    update();
  };
  /** The answer never came: say so, offer only to close, ask nothing. */
  const unknown = () => {
    showError(error, 'Could not confirm whether the account was deleted.');
    actions.hidden = true;
    word.disabled = true;
    otp.disabled = true;
    done.hidden = false;
    done.focus();
  };

  $('account-delete').onclick = async () => {
    const account = await syncAccount().catch(() => undefined);
    address = account?.email ?? '';
    const signedInAt = Date.parse(account?.signedInAt ?? '');
    word.value = '';
    showError(error, '');
    showError($('account-delete-intro-error'), '');
    $('account-delete-email').textContent = address;
    $('account-delete-email').title = address;
    deleting = false;
    actions.hidden = false;
    done.hidden = true;
    reauth = !(Date.now() - signedInAt < FRESH_MS);
    verified = false;
    codeSent = false;
    otp.value = '';
    update();
    intro.hidden = false;
    form.hidden = true;
    dialog.showModal();
    dialog.focus();
  };
  $('account-delete-download').onclick = () =>
    downloadData($<HTMLButtonElement>('account-delete-download'), (message) =>
      showError($('account-delete-intro-error'), message),
    );
  $('account-delete-keep').onclick = () => dialog.close();
  $('account-delete-next').onclick = () => {
    intro.hidden = true;
    form.hidden = false;
    dialog.focus();
  };
  back.onclick = () => {
    showError(error, '');
    form.hidden = true;
    intro.hidden = false;
    dialog.focus();
  };
  done.onclick = () => {
    dialog.close();
    void render();
  };
  // While the deletion is under way, Escape does not close the sheet.
  dialog.addEventListener('cancel', (event) => {
    if (deleting) event.preventDefault();
  });
  // Enter or Done only ends the typing: the deletion starts from its button.
  for (const input of [word, otp])
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      input.blur();
    });
  word.addEventListener('input', update);
  otp.addEventListener('input', update);
  $('language').addEventListener('change', update);

  send.onclick = () => {
    showError(error, '');
    void busy(send, t('Sending code…'), () =>
      askCode(address, $('account-delete-check')),
    ).then(
      () => {
        // Said only once the Worker took it.
        codeSent = true;
        otp.value = '';
        update();
        otp.focus();
      },
      (problem: unknown) => {
        update();
        failed(problem);
      },
    );
  };

  confirm.onclick = () => {
    if (deleting || !ready()) return;
    const code = otp.value.trim();
    showError(error, '');
    deleting = true;
    update();
    // Which request failed: a code is spent once the sign-in is accepted.
    let step: 'sign-in' | 'delete' = 'sign-in';
    void busy(confirm, t('Deleting the account…'), async () => {
      if (reauth && !verified) {
        await signIn(address, code);
        verified = true;
      }
      step = 'delete';
      await deleteAccount();
    }).then(
      async () => {
        deleting = false;
        track('account_used', { action: 'deleted' });
        await stopSync(true);
        dialog.close();
        await deleted();
      },
      (problem: unknown) => {
        deleting = false;
        update();
        const code = problem instanceof AccountError ? problem.code : '';
        if (step === 'delete' && code === NO_ANSWER) unknown();
        // Better Auth asks for a recent sign-in: explain, send nothing.
        else if (code === 'SESSION_EXPIRED') askReauth();
        else if (step === 'sign-in' && code === NO_ANSWER) {
          // The code may have been spent: a new one is needed.
          codeSent = false;
          otp.value = '';
          update();
          showError(error, 'Could not check the code. Send a new one.');
        } else failed(problem);
      },
    );
  };
}
