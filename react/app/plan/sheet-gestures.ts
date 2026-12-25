import { compactLayout, sheetCoversMap, sideSheet } from '../../../src/panel';
import { swallowNextClick } from '../../../src/touch-click';
import { SIZES, type PanelStore, type Size } from './panel-store';

// The gestures of the sheet on phones, by the rules of src/panel.ts, whose
// setup also makes the rest of the current app's panel.

const DRAG_THRESHOLD = 8;
/** Inside the panel, what keeps its own drag rather than moving the sheet. */
const OWN_GESTURES = 'input, textarea, select, .point-grip, .switch-row';
interface Drag {
  id: number;
  x: number;
  y: number;
  height: number;
  /** The closed sheet's height, the lowest a drag takes it. */
  closed: number;
  moved: boolean;
  /** Whether a finger on the panel moves the sheet, once it is known. */
  sheet?: boolean;
}

/** Wires `sheet`'s handle and panel to `store`. Returns what undoes it. */
export function sheetGestures(sheet: HTMLElement, store: PanelStore) {
  const handle = sheet.querySelector<HTMLElement>('#panel-toggle')!;
  const panel = sheet.querySelector<HTMLElement>('#route-panel')!;
  const actions = sheet.querySelector<HTMLElement>('#action-bar')!;
  const { classList } = document.body;
  const wired = new AbortController();
  const { signal } = wired;

  const heights = () => {
    const view = sheet.parentElement!.clientHeight;
    const safeTop =
      document.querySelector('.top-edge')?.getBoundingClientRect().height ?? 0;
    return {
      half: Math.min(0.55 * view, Math.max(276, view - 310)),
      full: view - 60 - safeTop,
    };
  };
  const start = (id: number, x: number, y: number): Drag => ({
    id,
    x,
    y,
    height: sheet.getBoundingClientRect().height,
    closed: 0,
    moved: false,
  });
  const closedHeight = () => {
    const closed = classList.contains('panel-closed');
    classList.add('panel-closed');
    const height =
      handle.getBoundingClientRect().height +
      actions.getBoundingClientRect().height;
    classList.toggle('panel-closed', closed);
    return height;
  };
  /** Follows the finger once it has moved. */
  const follow = (drag: Drag, y: number, capture?: () => void) => {
    const by = drag.y - y;
    if (!drag.moved) {
      if (Math.abs(by) < DRAG_THRESHOLD) return;
      drag.moved = true;
      capture?.();
      classList.add('sheet-dragging');
      sheet.style.height = `${drag.height}px`;
      drag.closed = closedHeight();
      panel.hidden = false;
    }
    const height = Math.min(heights().full, drag.height + by);
    sheet.style.height = `${height}px`;
    classList.remove('panel-closed');
    if (height <= drag.closed || sheet.scrollHeight > sheet.clientHeight) {
      classList.add('panel-closed');
      sheet.style.height = `${drag.closed}px`;
    }
  };
  /** Settles a moved sheet on the nearest height. */
  const settle = ({ closed }: Drag) => {
    const { height } = sheet.getBoundingClientRect();
    const { half, full } = heights();
    sheet.style.height = '';
    classList.remove('sheet-dragging');
    const size: Size =
      height <= Math.max(half / 2, closed + DRAG_THRESHOLD)
        ? 'closed'
        : height > (half + full) / 2
          ? 'full'
          : 'half';
    // React draws only what changes: the drag may have left these otherwise.
    panel.hidden = size === 'closed';
    classList.toggle('panel-closed', size === 'closed');
    store.set(size);
  };

  let drag: Drag | null = null;
  let released = -Infinity;
  handle.addEventListener(
    'pointerdown',
    (event) => {
      if (sheetCoversMap() && event.button <= 0)
        drag = start(event.pointerId, event.clientX, event.clientY);
    },
    { signal },
  );
  handle.addEventListener(
    'pointermove',
    (event) => {
      if (drag?.id === event.pointerId)
        follow(drag, event.clientY, () =>
          handle.setPointerCapture(event.pointerId),
        );
    },
    { signal },
  );
  for (const type of ['pointerup', 'pointercancel'] as const)
    handle.addEventListener(
      type,
      (event) => {
        if (drag?.id !== event.pointerId) return;
        const ended = drag;
        drag = null;
        released = event.timeStamp;
        if (ended.moved) settle(ended);
        else if (type === 'pointerup') {
          store.toggle();
          // The sheet moved: the click would land on what is there now.
          swallowNextClick();
        }
      },
      { signal },
    );
  handle.addEventListener(
    'click',
    (event) => {
      // A keyboard's click has no press before it.
      if (event.detail > 0 && event.timeStamp - released < 1000) return;
      store.toggle();
    },
    { signal },
  );
  handle.addEventListener(
    'keydown',
    (event) => {
      const by = { ArrowUp: 1, ArrowDown: -1 }[event.key];
      if (!by || !compactLayout()) return;
      event.preventDefault();
      const at = SIZES.indexOf(store.size) + by;
      store.set(SIZES[Math.min(2, Math.max(0, at))]);
    },
    { signal },
  );

  // By touch the whole panel drags the sheet, where it would not scroll.
  let touched: Drag | null = null;
  const ofDrag = (event: TouchEvent) =>
    [...event.changedTouches].find(
      ({ identifier }) => identifier === touched?.id,
    );
  panel.addEventListener(
    'touchstart',
    (event) => {
      touched = null;
      const [touch] = event.touches;
      if (event.touches.length !== 1 || !sheetCoversMap()) return;
      if ((event.target as Element).closest(OWN_GESTURES)) return;
      touched = start(touch.identifier, touch.clientX, touch.clientY);
    },
    { signal, passive: true },
  );
  panel.addEventListener(
    'touchmove',
    (event) => {
      const touch = ofDrag(event);
      if (!touched || !touch) return;
      if (touched.sheet === undefined) {
        const aside = Math.abs(touch.clientX - touched.x);
        const up = touched.y - touch.clientY;
        if (aside === 0 && up === 0) return;
        touched.sheet =
          Math.abs(up) > aside &&
          (up > 0 ? store.size !== 'full' : panel.scrollTop <= 0);
      }
      if (!touched.sheet) return;
      event.preventDefault();
      follow(touched, touch.clientY);
    },
    { signal, passive: false },
  );
  for (const type of ['touchend', 'touchcancel'] as const)
    panel.addEventListener(
      type,
      (event) => {
        if (!touched || !ofDrag(event)) return;
        const ended = touched;
        touched = null;
        if (ended.moved) settle(ended);
      },
      { signal },
    );

  raiseForFields(panel, store, signal);
  return () => wired.abort();
}

/**
 * A point's field brings its suggestions into view: the sheet goes to its full
 * height while the points have the focus, and back when they lose it, unless
 * the traveler moved it meanwhile.
 */
function raiseForFields(
  panel: HTMLElement,
  store: PanelStore,
  signal: AbortSignal,
) {
  const points = panel.querySelector<HTMLElement>('#points')!;
  const inField = (element: EventTarget | null) =>
    element instanceof HTMLInputElement && points.contains(element);
  let raised = false;
  let lowering: ReturnType<typeof setTimeout> | undefined;
  /** Scrolls the panel to put a field at its top. */
  const reveal = (field: HTMLElement) => {
    const top =
      field.getBoundingClientRect().top -
      panel.getBoundingClientRect().top +
      panel.scrollTop;
    panel.scrollTo({ top: top - 8 });
  };
  const lower = () => {
    clearTimeout(lowering);
    if (!raised || inField(document.activeElement)) return;
    raised = false;
    if (store.size === 'full') store.set('half', false);
  };
  const raise = (target: EventTarget | null) => {
    if (!inField(target) || !compactLayout() || store.size === 'closed') return;
    clearTimeout(lowering);
    if (store.size === 'half') {
      raised = true;
      const { classList } = document.body;
      // At once: iOS brings the field into view from where it is now.
      classList.add('sheet-raising', 'sheet-full');
      store.set('full', false);
      void panel.offsetHeight;
      requestAnimationFrame(() => classList.remove('sheet-raising'));
    }
    reveal(target as HTMLElement);
  };
  points.addEventListener('focusin', ({ target }) => raise(target), { signal });
  // A field chosen before React took the page over.
  raise(document.activeElement);
  // Beside the map, the summary that leaves as the route is edited can take
  // the field out of the short panel: it comes back once that is laid out.
  points.addEventListener(
    'input',
    ({ target }) => {
      if (!sideSheet() || !inField(target)) return;
      requestAnimationFrame(() => {
        if (document.activeElement !== target) return;
        const box = (target as HTMLElement).getBoundingClientRect(),
          view = panel.getBoundingClientRect();
        if (box.top < view.top || box.bottom > view.bottom)
          reveal(target as HTMLElement);
      });
    },
    { signal },
  );
  points.addEventListener(
    'focusout',
    ({ relatedTarget }) => {
      if (!raised) return;
      clearTimeout(lowering);
      if (!relatedTarget) lowering = setTimeout(lower, 300);
      else if (!inField(relatedTarget)) lower();
    },
    { signal },
  );
}
