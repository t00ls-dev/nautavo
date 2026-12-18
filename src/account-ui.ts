// The optional account (docs/ACCOUNTS.md), opened from its icon in the
// header, apart from Settings: signed out, the sign-in sheet (an email with
// Turnstile in view, then the code sent to it), whose title says when a
// session ended; signed in, My account, in rows like Settings: the address,
// its last sync and the sign-out, then under Privacy the download of its
// data and the deletion, confirmed in two steps of its own sheet.
// Loaded only by a build for an environment with accounts (vite.config.ts);
// the requests are in src/account-client.ts.
import {
  AccountError,
  askCode,
  deleteAccount,
  exportAccount,
  NO_ANSWER,
  signIn,
  signOut,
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
import type { AccountSpace, SyncKind } from './sync-format';
import { syncNow, syncOutcome, type OnlyHere, type SyncOutcome } from './sync';
import { notOnAccount, spaceWords, when } from './sync-words';
import { visibleCheck, type VisibleCheck } from './turnstile';

/** A sign-in this recent deletes the account without a new code; the
 * Worker allows 15 minutes, and a minute is left for the clocks. */
const FRESH_MS = 14 * 60_000;
const CODE = /^\d{6}$/;
/** A main pointer that is precise and can hover (a mouse or trackpad):
 * there Sign in opens with `show()` (showAsModal), at any width; touch
 * screens keep the browser's modal. Its look is the CSS's alone. */
const MOUSE = '(pointer: fine) and (hover: hover)';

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
  'type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" class="code-input"';

const PANEL = `<div class="dialog-header"><h2 id="account-title">My account</h2><button id="close-account" type="button">Close</button></div>
<div class="dialog-body"><section class="settings-section account-section" aria-labelledby="account-title">
<div id="account-in" hidden>
  <div class="settings-card">
    <div class="settings-row account-who"><span class="account-row-text"><span id="account-in-email" class="account-address"></span><span class="account-sub account-synced"><span id="account-synced"></span></span></span></div>
    <div class="settings-row account-space"><div id="account-space" class="account-row-text"><span id="account-space-label" class="account-sub">Account space</span><span id="account-space-value" class="account-space-value" aria-hidden="true"></span><span id="account-space-bar" class="account-space-bar" aria-hidden="true"><span></span></span><span id="account-space-unknown" class="sr-only">Not known yet</span></div></div>
    <button id="account-sign-out" class="settings-row" type="button"><span class="account-row-text"><span>Sign out</span><span class="account-sub">Routes stay on this device</span></span></button>
  </div>
  <details id="account-only-here" class="account-only-here" hidden><summary><span id="account-only-count" class="account-only-count"></span><span id="account-only-toggle" class="account-only-toggle"></span></summary><ul id="account-only-list" class="account-only-list"></ul><p class="account-only-backup">To keep a copy, go to Settings and tap Save backup.</p></details>
  <div id="account-unread" class="account-unread" hidden><span class="account-unread-text"><span id="account-unread-count"></span><span class="account-unread-why">We'll try again when you reopen the app.</span></span></div>
  <h4 id="account-privacy-title" class="settings-subtitle">Privacy</h4>
  <div class="settings-card" role="group" aria-labelledby="account-privacy-title">
    <button id="account-export" class="settings-row" type="button">Download my account data</button>
    <button id="account-delete" class="settings-row account-danger" type="button">Delete account</button>
  </div>
</div>
<p id="account-status" class="hint" role="status" tabindex="-1"></p>
</section></div>`;

/** A sheet's title, centered between a space and its close button. */
const head = (id: string, title: string) =>
  `<div class="account-sheet-head"><span></span><h2 id="${id}">${title}</h2><button class="account-sheet-close" type="button">Close</button></div>`;

const SIGN_IN = `${head('account-sheet-title', 'Sign in')}
<form id="account-email-step" novalidate>
  ${field('account-email', 'Email', 'type="email" autocomplete="email" maxlength="254" enterkeyhint="send"')}
  <div id="account-out-check" class="account-check account-check-shown"></div>
  <button id="account-send" class="primary account-action" type="submit">Send code</button>
  <p class="hint account-terms"><span>By signing in you accept the</span> <a id="account-terms" target="_blank" rel="noopener">Terms</a> <span>and the</span> <a id="account-privacy" target="_blank" rel="noopener">Privacy notice</a><span>.</span></p>
</form>
<form id="account-code-step" novalidate hidden>
  <p class="account-sent"><span>Sent to</span><strong id="account-code-email" class="account-address"></strong></p>
  ${field('account-otp', 'Code', `${CODE_INPUT} enterkeyhint="go"`)}
  <div id="account-code-check" class="account-check"></div>
  <button id="account-sign-in" class="primary account-action" type="submit">Sign in</button>
  <div class="account-pair">
    <button id="account-change" class="account-action account-secondary" type="button">Change email</button>
    <button id="account-resend" class="account-action account-secondary" type="button">New code</button>
  </div>
  <p id="account-sheet-status" class="hint account-sheet-status" role="status"></p>
</form>
<p id="account-sheet-error" class="dialog-error" role="alert" hidden></p>`;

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
      ${field('account-delete-otp', 'Code', `${CODE_INPUT} enterkeyhint="done"`)}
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
  dialog.className = 'nav-notice account-dialog';
  dialog.setAttribute('aria-labelledby', title);
  dialog.tabIndex = -1;
  dialog.innerHTML = html;
  document.body.append(dialog);
  return dialog;
}

/**
 * Opens a sheet with `show()` and keeps a modal's ways: the rest of the page
 * inert, Escape closing it (as a close request where the browser knows
 * `closedby`, else by its key) and, once closed by any means, the
 * page usable again and the focus back where it was. A modal dialog would
 * do all this itself, but a password manager filling a field in one counts
 * each dialog of the page as a layer to stay above, and with eight or more
 * it turns its suggestions off for the page.
 */
function showAsModal(dialog: HTMLDialogElement) {
  if (dialog.open) return;
  const opener = document.activeElement;
  const held = [...document.body.children].filter(
    (element): element is HTMLElement =>
      element instanceof HTMLElement && element !== dialog && !element.inert,
  );
  for (const element of held) element.inert = true;
  dialog.setAttribute('closedby', 'closerequest');
  const escape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.isComposing) return;
    event.preventDefault();
    dialog.close();
  };
  const closeRequests = 'closedBy' in HTMLDialogElement.prototype;
  if (!closeRequests) document.addEventListener('keydown', escape);
  dialog.addEventListener(
    'close',
    () => {
      document.removeEventListener('keydown', escape);
      for (const element of held) element.inert = false;
      const focused = document.activeElement;
      if (
        opener instanceof HTMLElement &&
        (!focused || focused === document.body || dialog.contains(focused))
      )
        opener.focus();
    },
    { once: true },
  );
  dialog.setAttribute('aria-modal', 'true');
  dialog.show();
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

/** A button's text in a span, after its icon. */
function withIcon(button: HTMLElement, name: IconName) {
  const label = document.createElement('span');
  label.className = 'button-label';
  label.append(...button.childNodes);
  button.replaceChildren(icon(name), label);
}

/** The account, opened from its icon in the header: the sign-in sheet
 * while signed out, else My account. Nothing opens it but that icon. */
export function setupAccount(): { open: () => Promise<void> } {
  const panel = document.createElement('dialog');
  panel.id = 'account-dialog';
  panel.className = 'settings';
  panel.setAttribute('aria-labelledby', 'account-title');
  panel.innerHTML = PANEL;
  document.body.append(panel);
  iconControl($('close-account'), 'close', 'Close', true);
  $('close-account').onclick = () => panel.close();
  panel.addEventListener('click', (event) => {
    if (event.target === panel) panel.close();
  });
  const signInSheet = sheet(
    'account-sign-in-dialog',
    'account-sheet-title',
    SIGN_IN,
  );
  const deleteSheet = sheet(
    'account-delete-dialog',
    'account-delete-title',
    DELETE,
  );
  for (const dialog of [signInSheet, deleteSheet]) {
    const close = dialog.querySelector<HTMLElement>('.account-sheet-close')!;
    iconControl(close, 'close', 'Close', true);
    close.onclick = () => dialog.close();
  }

  const signedIn = $('account-in'),
    emailStep = $<HTMLFormElement>('account-email-step'),
    codeStep = $<HTMLFormElement>('account-code-step'),
    email = $<HTMLInputElement>('account-email'),
    otp = $<HTMLInputElement>('account-otp'),
    sheetError = $('account-sheet-error'),
    sheetStatus = $('account-sheet-status'),
    status = $('account-status');
  withIcon($('account-export'), 'download');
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
  /** The address a code was sent to, while the sheet asks for it. */
  let codeEmail: string | null = null;
  /** Turnstile in the open sheet, ready with the first code's pass. */
  let check: VisibleCheck | null = null;
  const say = (message: string) => {
    status.textContent = message ? t(message) : '';
  };
  /** The sheet's lines: why a request failed, or that a code went out. */
  const tell = (error: string, note = '') => {
    showError(sheetError, error);
    sheetStatus.textContent = note ? t(note) : '';
  };
  const fail = (error: unknown) => tell(reason(error));
  const links = () => {
    const query = pageQuery(getLanguage());
    $<HTMLAnchorElement>('account-terms').href = `./terms${query}`;
    $<HTMLAnchorElement>('account-privacy').href = `./privacy${query}`;
  };

  async function render() {
    known = await syncAccount().catch(() => undefined);
    const active = known?.active === true;
    signedIn.hidden = !active;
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
    // A session the Worker refused keeps the sign-in's time.
    const ended = known?.active !== true && Boolean(known?.signedInAt);
    $('account-sheet-title').textContent = t(
      code ? 'Enter the code' : ended ? 'Session ended' : 'Sign in',
    );
    if (code) {
      $('account-code-email').textContent = codeEmail;
      $('account-code-email').title = codeEmail ?? '';
    }
    // The error line sits above the step's main button.
    $(code ? 'account-sign-in' : 'account-send').before(sheetError);
  }

  // The sheet opens with no field focused, so no keyboard comes up by
  // itself; Turnstile starts its check as it opens.
  const openSignIn = () => {
    tell('');
    if (!codeEmail && !email.value && known?.email) email.value = known.email;
    links();
    step();
    if (matchMedia(MOUSE).matches) showAsModal(signInSheet);
    else signInSheet.showModal();
    signInSheet.focus();
    check ??= visibleCheck($('account-out-check'));
  };
  signInSheet.addEventListener('close', () => {
    check?.remove();
    check = null;
  });

  emailStep.onsubmit = (event) => {
    event.preventDefault();
    const address = email.value.trim().toLowerCase();
    if (!email.checkValidity() || !address.includes('@')) {
      tell('Enter a valid email address.');
      email.focus();
      return;
    }
    tell('');
    check ??= visibleCheck($('account-out-check'));
    const pass = check;
    void busy($<HTMLButtonElement>('account-send'), t('Sending code…'), () =>
      askCode(address, pass),
    ).then(() => {
      codeEmail = address;
      otp.value = '';
      step();
      otp.focus();
    }, fail);
  };

  codeStep.onsubmit = (event) => {
    event.preventDefault();
    const code = otp.value.trim();
    if (!CODE.test(code) || !codeEmail) {
      tell('Enter the 6-digit code.');
      otp.focus();
      return;
    }
    const address = codeEmail;
    tell('');
    void busy($<HTMLButtonElement>('account-sign-in'), t('Signing in…'), () =>
      signIn(address, code),
    ).then(async (user) => {
      codeEmail = null;
      signInSheet.close();
      track('account_used', { action: 'signed_in' });
      await bindSyncAccount(user.id, {
        active: true,
        email: user.email,
        signedInAt: new Date().toISOString(),
      });
      // Signed in: My account shows the address and the first sync.
      say('');
      await render();
      panel.showModal();
      await syncNow();
      await render();
    }, fail);
  };

  $('account-resend').onclick = () => {
    if (!codeEmail) return;
    const address = codeEmail;
    tell('');
    void busy($<HTMLButtonElement>('account-resend'), t('Sending code…'), () =>
      askCode(address, $('account-code-check')),
    ).then(() => {
      tell('', 'We sent a new code.');
      otp.value = '';
    }, fail);
  };
  $('account-change').onclick = () => {
    if (codeEmail) email.value = codeEmail;
    codeEmail = null;
    tell('');
    step();
  };

  // Offline, the session ends on the Worker once the connection returns;
  // syncing stops here at once either way.
  const waitOnline = onlineAttempt();
  $('account-sign-out').onclick = () => {
    const end = () => void signOut().catch(() => undefined);
    if (!waitOnline(end)) end();
    track('account_used', { action: 'signed_out' });
    void stopSync().then(async () => {
      say('Signed out. Your routes stay on this device.');
      await render();
      status.focus();
    });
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

  setupDeletion(deleteSheet, render, say, downloadData);

  libraryChanges.addEventListener('account', () => void render());
  libraryChanges.addEventListener('synced', () => void render());
  panel.addEventListener('toggle', () => void render());
  $('language').addEventListener('change', () => {
    step();
    void render();
  });
  void render();
  return {
    async open() {
      await render();
      if (known?.active !== true) {
        openSignIn();
        return;
      }
      say('');
      panel.showModal();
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
  say: (message: string) => void,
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
        say('Account deleted. Your routes stay on this device.');
        await render();
        $('account-status').focus();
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
