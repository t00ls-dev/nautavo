// A snackbar: a short notice in a compact bar at the top of the screen,
// centered, with its words and a discreet button that dismisses it, its only
// action. It never takes focus, and leaves on its own.
import { iconControl } from './icons';

/** Each kind has its color (style.css); its words say what happened. */
export type SnackbarKind = 'success' | 'info' | 'warning' | 'error';
/** How long a snackbar shows. */
const SHOWN_MS = 8000;
/** The space kept between the snackbar and what it must not cover. */
const CLEARANCE = 8;

export interface SnackbarNotice {
  kind: SnackbarKind;
  /** English source text, translated on the page as any other. */
  message: string;
  /**
   * What the snackbar must not cover, such as a Close: when its place at the
   * top would cover one, the bar alone goes down below it, if the screen has
   * room.
   */
  keepClear?: HTMLElement[];
  /**
   * The control whose tap showed it: dismissing it by its × puts the focus
   * back there, if it is still there to take it.
   */
  from?: HTMLElement;
}

/** Whether `element` can take the focus back: on the page, shown, enabled. */
const focusable = (element: HTMLElement | undefined) =>
  !!element &&
  element.isConnected &&
  element.getClientRects().length > 0 &&
  !element.matches(':disabled');

/**
 * The snackbar of `region`. Its words alone go to a live region
 * (`role="status"`) that stays in `region`, so a screen reader says each
 * notice once, as it appears, and not its ×, which keyboards and screen
 * readers still reach in the bar. It floats over the screen, or the dialog
 * it belongs to, and nothing under it moves, scrolls or changes size. It
 * never moves the focus as it shows or leaves; inside a modal dialog it
 * leaves when that dialog closes, and any other holder that closes calls
 * `clear`.
 */
export function snackbar(region: HTMLElement) {
  let bar: HTMLElement | undefined,
    timer: number | undefined,
    frame: number | undefined,
    keepClear: HTMLElement[] = [],
    from: HTMLElement | undefined;
  // What a screen reader says: the notice's words only.
  const said = document.createElement('div');
  said.className = 'sr-only';
  said.setAttribute('role', 'status');
  region.append(said);

  /**
   * Moves the bar below each of `keepClear` that its place would cover, top
   * first, as long as the region has room below. Measured from the region
   * and the bar's own size, so the sliding in does not count.
   */
  function place() {
    frame = undefined;
    if (!bar) return;
    const room = region.getBoundingClientRect();
    const left = room.left + bar.offsetLeft,
      height = bar.offsetHeight;
    let drop = 0;
    const boxes = keepClear
      .map((element) => element.getBoundingClientRect())
      .filter((box) => box.width > 0)
      .sort((a, b) => a.top - b.top);
    for (const clear of boxes) {
      const top = room.top + drop;
      const covers =
        clear.left < left + bar.offsetWidth &&
        clear.right > left &&
        clear.top < top + height + CLEARANCE &&
        clear.bottom + CLEARANCE > top;
      if (covers) drop = clear.bottom + CLEARANCE - room.top;
    }
    // Without room for it below, the bar keeps its place at the top.
    region.style.setProperty(
      '--snackbar-drop',
      `${room.top + drop + height <= room.bottom ? drop : 0}px`,
    );
  }
  /** Places the bar again by the next frame, as what is under it moves. */
  const replace = () => {
    frame ??= requestAnimationFrame(place);
  };
  function follow(on: boolean) {
    const method = on ? 'addEventListener' : 'removeEventListener';
    document[method]('scroll', replace, { capture: true });
    window[method]('resize', replace);
    if (on) return;
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    keepClear = [];
  }

  function hide() {
    clearTimeout(timer);
    const leaving = bar;
    if (!leaving) return;
    bar = undefined;
    follow(false);
    said.textContent = '';
    leaving.classList.add('leaving');
    void Promise.all(leaving.getAnimations().map((a) => a.finished))
      .catch(() => undefined)
      .then(() => {
        leaving.remove();
        if (!bar) region.style.removeProperty('--snackbar-drop');
      });
  }

  function show(notice: SnackbarNotice) {
    region.querySelectorAll('.snackbar-bar').forEach((old) => old.remove());
    clearTimeout(timer);
    follow(false);
    region.style.removeProperty('--snackbar-drop');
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
      clear();
      if (focusable(back)) back!.focus();
    };
    shown.append(message, dismiss);
    from = notice.from;
    bar = shown;
    region.append(shown);
    said.textContent = notice.message;
    // Placed once its words are translated, which happens before the next
    // frame, and again whenever what it keeps clear moves.
    if (notice.keepClear?.length) {
      keepClear = notice.keepClear;
      follow(true);
      replace();
    }
    timer = window.setTimeout(hide, SHOWN_MS);
  }

  /**
   * Takes the bar away at once, with what it holds: on a tap on its ×, or
   * as its holder closes.
   */
  function clear() {
    clearTimeout(timer);
    follow(false);
    bar = undefined;
    from = undefined;
    region.querySelectorAll('.snackbar-bar').forEach((old) => old.remove());
    said.textContent = '';
    region.style.removeProperty('--snackbar-drop');
  }

  region.closest('dialog')?.addEventListener('close', clear);
  return { show, clear };
}
