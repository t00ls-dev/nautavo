import { flushSync } from 'react-dom';
import { stillScrolls } from '../../autocomplete';
import { dragged, isTap, type TouchAt } from '../../tap-hold';

/**
 * Opens the search of a point by a tap on its empty field, and only then gives
 * the field the focus. A browser focuses it in the middle of the tap, and the
 * search moves it right then: at the first tap an iPhone drew the caret by
 * where the finger had been, over the hint. The focus comes within the touch,
 * so the keyboard opens as ever; the tap ends there, with no click after it. A
 * field with text keeps the browser's own tap, which places the caret in it,
 * and so does whatever is no plain tap. `open` says whether the search opened.
 */
export function openByTap(
  field: HTMLInputElement,
  open: () => boolean,
): () => void {
  const wired = new AbortController();
  const { signal } = wired;
  let down: TouchAt | null = null;
  const at = (event: TouchEvent): TouchAt => {
    const { clientX: x, clientY: y } = event.changedTouches[0];
    return { x, y, time: event.timeStamp };
  };
  const drop = () => (down = null);
  field.addEventListener(
    'touchstart',
    (event) => {
      down =
        event.touches.length === 1 &&
        !field.value &&
        document.activeElement !== field &&
        !stillScrolls(field, event.timeStamp)
          ? at(event)
          : null;
    },
    { passive: true, signal },
  );
  field.addEventListener(
    'touchmove',
    (event) => {
      if (down && dragged(down, at(event))) drop();
    },
    { passive: true, signal },
  );
  field.addEventListener('touchcancel', drop, { signal });
  field.addEventListener(
    'touchend',
    (event) => {
      const from = down;
      drop();
      if (!from || event.touches.length || !event.cancelable) return;
      if (!isTap(from, at(event)) || !flushSync(open)) return;
      event.preventDefault();
      field.focus({ preventScroll: true });
    },
    { passive: false, signal },
  );
  return () => wired.abort();
}
