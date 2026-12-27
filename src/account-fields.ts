// How a code's field and the deletion's sheet behave in My account
// (docs/ACCOUNTS.md), whoever draws them.
import { CODE_LENGTH } from './account-words';

/** What is selected in a code's field; the caret alone when both are equal. */
export interface Chosen {
  start: number;
  end: number;
}
/**
 * Tells `show` what is selected in a code's field, null while it has no focus,
 * for its boxes to draw. In a whole code the caret before a digit selects it,
 * so the next one typed takes its place, as each box holds one. Gives what
 * tells it now, after the code is written by anything but the person, and
 * what ends it.
 */
export function followSelection(
  input: HTMLInputElement,
  show: (chosen: Chosen | null) => void,
): [now: () => void, stop: () => void] {
  let last: Chosen | null = null;
  const now = () => {
    // The space after the last digit is no reason to move them all.
    input.scrollLeft = 0;
    const { length } = input.value;
    const start = input.selectionStart ?? length;
    let end = input.selectionEnd ?? length;
    const focused = document.activeElement === input;
    if (focused && start === end && start < length && length === CODE_LENGTH)
      input.setSelectionRange(start, ++end);
    if (focused && last?.start === start && last.end === end) return;
    last = focused ? { start, end } : null;
    show(last);
  };
  const stopped = new AbortController();
  const { signal } = stopped;
  // Not at an input: told before React has read it, React would undo it.
  for (const event of ['focus', 'blur', 'select', 'keyup', 'scroll'])
    input.addEventListener(event, now, { signal });
  document.addEventListener('selectionchange', now, { signal });
  return [now, () => stopped.abort()];
}
/** Where the next digit goes. */
export function caretAtEnd(input: HTMLInputElement): void {
  const { length } = input.value;
  input.setSelectionRange(length, length);
}
/** A click in a code's field: the digit of the box under it is selected, or the
 * caret goes after the last one, also for a click on no box, such as a screen
 * reader's. A longer selection stays the browser's. */
export function boxAt(
  input: HTMLInputElement,
  click: Pick<MouseEvent, 'clientX' | 'clientY' | 'detail'>,
): void {
  if (input.selectionEnd! - input.selectionStart! > 1) return;
  const boxes = [...input.parentElement!.querySelectorAll('.code-box')];
  const { length } = input.value;
  const { left, top, bottom } = input.getBoundingClientRect();
  const { clientX: x, clientY: y } = click;
  const inside = click.detail > 0 && x >= left && y >= top && y <= bottom;
  if (!inside) return caretAtEnd(input);
  const box = boxes.findIndex(
    (each) => x <= each.getBoundingClientRect().right,
  );
  const at = box < 0 ? length : Math.min(box, length);
  input.setSelectionRange(at, Math.min(at + 1, length));
}
/** The arrow back from the one digit selected in a whole code selects the one
 * before it: the browser's only drops the selection, which selects it again. */
export function previousBox(input: HTMLInputElement): boolean {
  const start = input.selectionStart!;
  if (input.value.length < CODE_LENGTH || input.selectionEnd !== start + 1)
    return false;
  if (start) input.setSelectionRange(start - 1, start);
  return true;
}

/**
 * Marks the steps whose content the sheet has no room for (`scrolls`), the
 * only ones a drag moves (style.css): anywhere else, a drag would move the
 * page under the sheet.
 */
export function keepStill(dialog: HTMLDialogElement) {
  const bodies = [...dialog.querySelectorAll<HTMLElement>('.delete-body')];
  const measure = new ResizeObserver(() => {
    for (const body of bodies)
      body.classList.toggle('scrolls', body.scrollHeight > body.clientHeight);
  });
  for (const body of bodies) {
    measure.observe(body);
    measure.observe(body.firstElementChild!);
  }
}

/** Keeps an open sheet, its fields and its buttons, above a phone's keyboard,
 * which covers the page without making it shorter. */
export function keepAboveKeyboard(dialog: HTMLDialogElement) {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const place = () => {
    // Zoomed in, the visible part says nothing of a keyboard.
    const covered =
      dialog.open && viewport.scale === 1
        ? Math.max(0, innerHeight - viewport.offsetTop - viewport.height)
        : 0;
    dialog.style.setProperty('--keyboard', `${Math.round(covered)}px`);
  };
  viewport.addEventListener('resize', place);
  viewport.addEventListener('scroll', place);
}
