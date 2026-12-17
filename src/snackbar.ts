// A snackbar: a short notice in a compact bar at the bottom of the screen,
// with its icon and its words, and nothing to press. It never takes focus,
// and leaves on its own.
import { icon, type IconName } from './icons';

/** Each kind has its color (style.css) and its icon, so neither stands alone. */
export type SnackbarKind = 'success' | 'info' | 'warning' | 'error';
const ICONS: Record<SnackbarKind, IconName> = {
  success: 'check',
  info: 'info-circle',
  warning: 'alert',
  error: 'x-circle',
};
/** How long a snackbar shows. */
const SHOWN_MS = 8000;
/** The space kept between the snackbar and what it must not cover. */
const CLEARANCE = 8;

export interface SnackbarNotice {
  kind: SnackbarKind;
  /** English source text, translated on the page as any other. */
  message: string;
  /** What the snackbar must not cover: its scroller moves it above the bar. */
  keepClear?: HTMLElement;
}

const reducedMotion = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The nearest ancestor of `element` that scrolls up and down. */
function scrollerOf(element: HTMLElement): HTMLElement | undefined {
  for (let node = element.parentElement; node; node = node.parentElement)
    if (/auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  return undefined;
}

/**
 * The snackbar of `region`, a live region (`role="status"`) that stays on
 * the page, so a screen reader says each notice once, as it appears. Inside
 * a modal dialog it shows over that dialog, and leaves when it closes; any
 * other holder that closes calls `clear`.
 */
export function snackbar(region: HTMLElement) {
  let bar: HTMLElement | undefined,
    timer: number | undefined,
    scroller: HTMLElement | undefined;
  /** Gives back the room `makeRoom` took. */
  const unmakeRoom = () => {
    scroller?.style.removeProperty('--snackbar-room');
    scroller = undefined;
  };

  function hide() {
    clearTimeout(timer);
    const leaving = bar;
    if (!leaving) return;
    bar = undefined;
    unmakeRoom();
    leaving.classList.add('leaving');
    void Promise.all(leaving.getAnimations().map((a) => a.finished))
      .catch(() => undefined)
      .then(() => leaving.remove());
  }

  /** Keeps `keepClear` above the bar, scrolling its scroller if need be. */
  function makeRoom(keepClear: HTMLElement) {
    scroller = scrollerOf(keepClear);
    if (!scroller) return;
    const top = region.getBoundingClientRect().top;
    scroller.style.setProperty(
      '--snackbar-room',
      `${innerHeight - top + CLEARANCE}px`,
    );
    const overlap = keepClear.getBoundingClientRect().bottom + CLEARANCE - top;
    if (overlap > 0)
      scroller.scrollBy({
        top: overlap,
        behavior: reducedMotion() ? 'auto' : 'smooth',
      });
  }

  function show(notice: SnackbarNotice) {
    for (const old of region.children) old.remove();
    clearTimeout(timer);
    unmakeRoom();
    const shown = document.createElement('div');
    shown.className = 'snackbar-bar';
    shown.dataset.kind = notice.kind;
    const message = document.createElement('span');
    message.className = 'snackbar-message';
    message.textContent = notice.message;
    shown.append(icon(ICONS[notice.kind]), message);
    bar = shown;
    region.append(shown);
    // Measured once its words are translated, which happens before the
    // next frame.
    const { keepClear } = notice;
    if (keepClear)
      requestAnimationFrame(() => {
        if (bar === shown) makeRoom(keepClear);
      });
    timer = window.setTimeout(hide, SHOWN_MS);
  }

  /** Takes the bar away at once, with what it holds, as its holder closes. */
  function clear() {
    clearTimeout(timer);
    unmakeRoom();
    bar = undefined;
    region.replaceChildren();
  }

  region.closest('dialog')?.addEventListener('close', clear);
  return { show, clear };
}
