// The snackbar: one short notice at a time, in a compact bar near the top of
// the screen, centered, with its words and a discreet button that dismisses
// it, its only action. It never takes focus, and leaves on its own. It shows
// at one place on a screen (style.css), whatever is open: over the planner,
// Export or a dialog alike.
import { focusQuietly } from './focus-ring';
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

/**
 * Where the snackbar shows: the open modal dialog on top, whose outside is
 * inert while it shows, else the page. A dialog shown as modal by making the
 * rest of the page inert (src/app/account/DeleteSheet.tsx) counts as one.
 */
const host = (): HTMLElement =>
  [...document.querySelectorAll('dialog')]
    .filter(
      (dialog) =>
        dialog.matches(':modal') ||
        (dialog.open && dialog.getAttribute('aria-modal') === 'true'),
    )
    .at(-1) ?? document.body;
/**
 * Puts the region in `room`. Inside a dialog it is reachable as the dialog
 * is, even when it was made inert with the rest of the page as the dialog
 * opened; whatever made it so makes it reachable again as the dialog closes.
 */
function place(room: HTMLElement) {
  room.append(region!);
  if (room !== document.body) region!.inert = false;
}

/** What a keyboard reaches. */
const TABBABLE =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
/**
 * Whether `element` can take the focus back: in what is open (a dialog or
 * the page), shown, enabled, not inert, and not the snackbar's own.
 */
const focusable = (element: Element | null | undefined): boolean =>
  element instanceof HTMLElement &&
  element.isConnected &&
  element.getClientRects().length > 0 &&
  !element.matches(':disabled') &&
  !element.closest('[inert], #snackbar') &&
  host().contains(element);

/**
 * Puts the focus back on `back` where it can take it, else on the first
 * control of what is open, without scrolling either.
 */
function refocus(back: HTMLElement | undefined) {
  const target = focusable(back)
    ? back
    : [...host().querySelectorAll<HTMLElement>(TABBABLE)].find(focusable);
  if (target) focusQuietly(target);
}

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
 * Gives `words` to the live region: at once, or `later`, once a region just
 * made or moved is known.
 */
function speak(words: string, later: boolean) {
  if (later) {
    unsaid = words;
    sayLater();
  } else said!.textContent = words;
}

/**
 * Moves the region where it can be seen and reached: into a dialog that
 * opens over the notice, as its outside is inert, and out of one that
 * closes. Words not said yet are said there; words already said are not said
 * again, and stay readable on the bar.
 */
function follow() {
  if (!region || region.parentElement === host()) return;
  clearTimeout(sayTimer);
  said!.textContent = '';
  place(host());
  if (unsaid) sayLater();
  else bar?.querySelector('.snackbar-message')?.removeAttribute('aria-hidden');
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
  document.addEventListener(
    'close',
    (event) => {
      if ((event.target as Node).contains(region!)) follow();
    },
    { capture: true },
  );
  new MutationObserver(() => {
    if (bar) follow();
  }).observe(document.body, {
    subtree: true,
    attributeFilter: ['open'],
  });
  return region;
}

/**
 * Takes the notice away: sliding out when its time is up, at once otherwise
 * (a newer notice, its ×, a later outcome of its action). The focus, if it
 * was on the notice, goes back to a control of what is open; elsewhere, it
 * stays where it is.
 */
function leave(slide: boolean) {
  clearTimeout(timer);
  clearTimeout(sayTimer);
  const leaving = bar,
    back = from,
    focused = !!region?.contains(document.activeElement);
  bar = undefined;
  from = undefined;
  unsaid = undefined;
  if (said) said.textContent = '';
  if (slide && leaving) {
    leaving.classList.add('leaving');
    void Promise.all(leaving.getAnimations().map((a) => a.finished))
      .catch(() => undefined)
      .then(() => leaving.remove());
  } else
    region?.querySelectorAll('.snackbar-bar').forEach((old) => old.remove());
  if (focused) refocus(back);
}

/**
 * Says `message` (English source text, translated as a notice's) to screen
 * readers once, with no bar: for an outcome the screen itself shows, such as
 * a saved route opened. A notice showing stays, as it was; its words, said
 * already or not, can still be read on its bar.
 */
export function say(message: string) {
  // A region just made or moved is said once the screen reader knows it.
  const later = !region || region.parentElement !== host();
  ensureRegion();
  if (later) place(host());
  bar?.querySelector('.snackbar-message')?.removeAttribute('aria-hidden');
  clearTimeout(sayTimer);
  unsaid = undefined;
  if (later) said!.textContent = '';
  speak(message, later);
}

/**
 * Shows `notice` in place of any other: one notice, said once, over the
 * open dialog or the page. Nothing under it moves, scrolls or changes size.
 * Returns what takes this notice away while it still shows, for a later
 * outcome of the same action that says otherwise.
 */
export function notify(notice: SnackbarNotice): () => void {
  const room = ensureRegion();
  leave(false);
  // Moved where it can be seen and reached: said once the move is known.
  const moved = room.parentElement !== host();
  if (moved) place(host());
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
    leave(false);
    refocus(back);
  };
  shown.append(message, dismiss);
  from = notice.from;
  bar = shown;
  room.append(shown);
  speak(notice.message, moved);
  timer = window.setTimeout(() => leave(true), SHOWN_MS);
  return () => {
    if (bar === shown) leave(false);
  };
}
