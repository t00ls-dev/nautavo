// The snackbar: one short notice at a time, in a compact bar near the top of
// the screen, centered, with its words and a discreet button that dismisses
// it, its only action. It never takes focus, and leaves on its own. It shows
// at one place on a screen (style.css), whatever is open: over the planner,
// Export or a dialog alike.
import { iconControl } from './icons';

/** What happened; every kind looks the same, its words say it. */
export type SnackbarKind = 'success' | 'info' | 'warning' | 'error';
/** How long a snackbar shows. */
const SHOWN_MS = 8000;
/**
 * The wait between a move of the live region and its words: a screen reader
 * says only what changes in a region it already knows.
 */
const SAY_AFTER_MOVE_MS = 100;

export interface SnackbarNotice {
  kind: SnackbarKind;
  /** English source text, translated on the page as any other. */
  message: string;
  /**
   * The control whose tap showed it: dismissing it by its × puts the focus
   * back there, if it is still there to take it.
   */
  from?: HTMLElement | undefined;
}

/** Whether `element` can take the focus back: on the page, shown, enabled. */
const focusable = (element: HTMLElement | undefined) =>
  !!element &&
  element.isConnected &&
  element.getClientRects().length > 0 &&
  !element.matches(':disabled');

/**
 * Where the snackbar shows: the open modal dialog on top, whose outside is
 * inert while it shows, else the page.
 */
const host = (): HTMLElement =>
  [...document.querySelectorAll('dialog')]
    .filter((dialog) => dialog.matches(':modal'))
    .at(-1) ?? document.body;

let region: HTMLElement | undefined,
  said: HTMLElement | undefined,
  bar: HTMLElement | undefined,
  timer: number | undefined,
  sayTimer: number | undefined,
  from: HTMLElement | undefined,
  // The words of the notice showing, until they are said.
  unsaid: string | undefined;

/** Says the notice's words after the live region's last move. */
function sayLater() {
  clearTimeout(sayTimer);
  sayTimer = window.setTimeout(() => {
    said!.textContent = unsaid ?? '';
    unsaid = undefined;
  }, SAY_AFTER_MOVE_MS);
}

/**
 * The one region of the page's snackbar, made at its first notice. Its words
 * alone go to a live region (`role="status"`) inside it, so a screen reader
 * says each notice once, as it appears, and not its ×, which keyboards and
 * screen readers still reach in the bar.
 */
function ensureRegion(): HTMLElement {
  if (region) return region;
  region = document.createElement('div');
  region.id = 'snackbar';
  region.className = 'snackbar';
  said = document.createElement('div');
  said.className = 'sr-only';
  said.setAttribute('role', 'status');
  region.append(said);
  document.body.append(region);
  // A dialog that closes with the notice in it hands the notice to what is
  // under it, and one that opens over it takes it: shown, and said there if
  // it was not yet, never twice.
  const follow = () => {
    if (!region || region.parentElement === host()) return;
    clearTimeout(sayTimer);
    said!.textContent = '';
    host().append(region);
    if (unsaid) sayLater();
  };
  document.addEventListener(
    'close',
    (event) => {
      if ((event.target as Node).contains(region!)) follow();
    },
    { capture: true },
  );
  // A dialog that opens over the notice takes it, as its outside is inert.
  new MutationObserver(() => {
    if (bar) follow();
  }).observe(document.body, {
    subtree: true,
    attributeFilter: ['open'],
  });
  return region;
}

function hide() {
  clearTimeout(timer);
  const leaving = bar;
  if (!leaving) return;
  bar = undefined;
  clearTimeout(sayTimer);
  unsaid = undefined;
  said!.textContent = '';
  leaving.classList.add('leaving');
  void Promise.all(leaving.getAnimations().map((a) => a.finished))
    .catch(() => undefined)
    .then(() => leaving.remove());
}

/**
 * Shows `notice` in place of any other: one notice, said once, over the
 * open dialog or the page. Nothing under it moves, scrolls or changes size.
 */
export function notify(notice: SnackbarNotice) {
  const room = ensureRegion();
  clearNotice();
  // Moved where it can be seen and reached: said once the move is known.
  const moved = room.parentElement !== host();
  if (moved) host().append(room);
  const shown = document.createElement('div');
  shown.className = 'snackbar-bar';
  shown.dataset.kind = notice.kind;
  const message = document.createElement('span');
  message.className = 'snackbar-message';
  message.textContent = notice.message;
  // Said by the live region instead, once.
  message.setAttribute('aria-hidden', 'true');
  // The only part that takes a tap: the rest of the bar lets taps through.
  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.className = 'snackbar-dismiss';
  iconControl(dismiss, 'close', 'Dismiss notification', true);
  dismiss.onclick = (event) => {
    // The notice's own tap: a menu holding it stays open.
    event.stopPropagation();
    const back = from;
    clearNotice();
    if (focusable(back)) back!.focus();
  };
  shown.append(message, dismiss);
  from = notice.from;
  bar = shown;
  room.append(shown);
  if (moved) {
    unsaid = notice.message;
    sayLater();
  } else said!.textContent = notice.message;
  timer = window.setTimeout(hide, SHOWN_MS);
}

/** Takes the notice away at once: on a tap on its ×, or a newer notice. */
function clearNotice() {
  if (!region) return;
  clearTimeout(timer);
  clearTimeout(sayTimer);
  unsaid = undefined;
  bar = undefined;
  from = undefined;
  region.querySelectorAll('.snackbar-bar').forEach((old) => old.remove());
  said!.textContent = '';
}
