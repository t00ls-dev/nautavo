// A snackbar: a short notice in a compact bar at the bottom of the screen,
// with its icon and, when there is something to do, one action in words. It
// never takes focus, and leaves on its own unless pointed at or focused.
import { icon, type IconName } from './icons';

/** Each kind has its color (style.css) and its icon, so neither stands alone. */
export type SnackbarKind = 'success' | 'info' | 'warning' | 'error';
const ICONS: Record<SnackbarKind, IconName> = {
  success: 'check',
  info: 'info-circle',
  warning: 'alert',
  error: 'x-circle',
};
/** How long a snackbar shows, counted again when the pointer or focus leaves it. */
const SHOWN_MS = 8000;
/** The space kept between the snackbar and what it must not cover. */
const CLEARANCE = 8;

export interface SnackbarNotice {
  kind: SnackbarKind;
  /** English source text, translated on the page as any other. */
  message: string;
  action?: { label: string; run: () => void };
  /** Where focus goes when the snackbar leaves while its action holds it. */
  returnFocus?: HTMLElement;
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
 * a modal dialog it is part of that dialog, so its action can be used, and it
 * leaves when the dialog closes.
 */
export function snackbar(region: HTMLElement) {
  let bar: HTMLElement | undefined,
    timer: number | undefined,
    scroller: HTMLElement | undefined,
    returnFocus: HTMLElement | undefined;
  const wait = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  const count = () => {
    wait();
    timer = window.setTimeout(hide, SHOWN_MS);
  };

  function hide() {
    wait();
    const leaving = bar;
    if (!leaving) return;
    bar = undefined;
    if (leaving.contains(document.activeElement))
      returnFocus?.focus({ preventScroll: true });
    scroller?.style.removeProperty('--snackbar-room');
    scroller = undefined;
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
    wait();
    scroller?.style.removeProperty('--snackbar-room');
    scroller = undefined;
    returnFocus = notice.returnFocus;
    bar = document.createElement('div');
    bar.className = 'snackbar-bar';
    bar.dataset.kind = notice.kind;
    const message = document.createElement('span');
    message.className = 'snackbar-message';
    message.textContent = notice.message;
    bar.append(icon(ICONS[notice.kind]), message);
    if (notice.action) {
      const { label, run } = notice.action;
      const action = document.createElement('button');
      action.type = 'button';
      action.className = 'snackbar-action';
      action.textContent = label;
      action.onclick = () => {
        hide();
        run();
      };
      bar.append(action);
    }
    bar.addEventListener('pointerenter', wait);
    bar.addEventListener('pointerleave', () => {
      if (!bar?.contains(document.activeElement)) count();
    });
    bar.addEventListener('focusin', wait);
    bar.addEventListener('focusout', (event) => {
      if (!bar?.contains(event.relatedTarget as Node | null)) count();
    });
    region.append(bar);
    // Measured once its words are translated, which happens before the
    // next frame.
    const { keepClear } = notice,
      shown = bar;
    if (keepClear)
      requestAnimationFrame(() => {
        if (bar === shown) makeRoom(keepClear);
      });
    count();
  }

  region.closest('dialog')?.addEventListener('close', () => {
    wait();
    scroller?.style.removeProperty('--snackbar-room');
    scroller = undefined;
    bar = undefined;
    region.replaceChildren();
  });
  return { show, hide };
}
