import { compactLayout, sheetCoversMap } from '../../panel';
import { swallowNextClick } from '../../touch-click';
import { SIZES, type PanelStore, type Size } from './panel-store';

// The gestures of the sheet on phones (the layouts are those of src/panel.ts).

const DRAG_THRESHOLD = 8;
/** Inside the panel, what keeps its own drag rather than moving the sheet. */
const OWN_GESTURES =
  'input, textarea, select, .point-grip, .switch-row, li.searching';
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
      // As `--sheet-half` in style.css.
      half: Math.min(
        classList.contains('plan-empty') ? 364 : Infinity,
        0.55 * view,
        Math.max(276, view - 310),
      ),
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

  return () => wired.abort();
}
