// How a code's field and the deletion's sheet behave in My account
// (docs/ACCOUNTS.md), whoever draws them.
import { CODE_LENGTH } from './account-words';

/** What is selected in a code's field; the caret alone when both are equal. */
export interface Chosen {
  start: number;
  end: number;
  /** What is typed next starts a new code (`typeOver`). */
  over: boolean;
}
/** The fields whose code was refused, until the person acts on them. */
const refused = new WeakSet<HTMLInputElement>();
/**
 * A code refused: what is typed next takes the place of all of it, with
 * nothing selected. A selection the page made would show as a dark band on
 * the digits, which an iPhone draws over the page, where no cover hides it.
 */
export function typeOver(input: HTMLInputElement): void {
  caretAtEnd(input);
  refused.add(input);
  // The caret may be there already, which no event would tell.
  input.dispatchEvent(new Event('select'));
}
/**
 * What an input in a refused code leaves of it: only what was entered, and
 * nothing after a deletion, as if all of it had been selected. Null in any
 * other code, and from here on in this one.
 */
export function enteredOver(
  input: HTMLInputElement,
  code: string,
  how = '',
): string | null {
  if (!refused.delete(input)) return null;
  if (how.startsWith('delete')) return '';
  const { value } = input;
  // Entered after the last digit; a suggestion sets the whole field instead.
  return value.startsWith(code) ? value.slice(code.length) : value;
}
/** Selects a refused code, for the browser itself to take what comes next in
 * place of it: a digit composed by the keyboard would enter twice in a field
 * written meanwhile. */
export function selectRefused(input: HTMLInputElement): void {
  if (refused.delete(input)) input.select();
}
/** The keys that go from a refused code, or copy it, need it selected first:
 * then each does what it does to a selection. */
export function selectForKey(
  input: HTMLInputElement,
  { key, ctrlKey, metaKey }: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey'>,
): void {
  const goes = /^(Arrow|Home$|End$|Delete$)/.test(key);
  const copies = (ctrlKey || metaKey) && /^[cx]$/i.test(key);
  if (goes || copies) selectRefused(input);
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
  /** The mouse is held down: a drag selects from the caret, and the click
   * after it selects a digit (`boxAt`). */
  let pressed = false;
  const now = () => {
    // The space after the last digit is no reason to move them all.
    input.scrollLeft = 0;
    const { length } = input.value;
    const start = input.selectionStart ?? length;
    let end = input.selectionEnd ?? length;
    const focused = document.activeElement === input;
    // Selected or moved by the person: a code as any other.
    if (!length || (focused && Math.min(start, end) < length))
      refused.delete(input);
    const over = refused.has(input);
    const before = start === end && start < length && length === CODE_LENGTH;
    if (focused && before && !pressed) input.setSelectionRange(start, ++end);
    if (
      focused &&
      last?.start === start &&
      last.end === end &&
      last.over === over
    )
      return;
    last = focused ? { start, end, over } : null;
    show(last);
  };
  const stopped = new AbortController();
  const { signal } = stopped;
  input.addEventListener('mousedown', ({ button }) => (pressed = !button), {
    signal,
  });
  for (const event of ['mouseup', 'dragend'])
    document.addEventListener(
      event,
      () => {
        pressed = false;
        now();
      },
      { signal },
    );
  // Back in a refused code, WebKit leaves the caret at its start; in a kept
  // one, a digit in the middle may still be selected.
  input.addEventListener(
    'focus',
    () => {
      if (kept.has(input) || refused.has(input)) caretAtEnd(input);
    },
    { signal },
  );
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
/** The fields whose code stays to be entered again, until it is or changes. */
const kept = new WeakSet<HTMLInputElement>();
/** Goes after the last digit of a code that is to be entered again, whichever
 * was corrected, so the last one typed again changes no other: now, or once
 * the field has the focus, which moving its caret may take in WebKit. */
export function endOfCode(input: HTMLInputElement): void {
  kept.add(input);
  if (document.activeElement !== input) return;
  caretAtEnd(input);
  // WebKit says nothing of a caret moved by code.
  input.dispatchEvent(new Event('select'));
}
/** Whether the code in the field was one to be entered again: once, as what
 * comes now enters it or takes its place. */
export const wasKept = (input: HTMLInputElement): boolean => kept.delete(input);
/** A click in a code's field: the digit of the box under it is selected, or the
 * caret goes after the last one, also for a click on no box, such as a screen
 * reader's. A longer selection stays the browser's. */
export function boxAt(
  input: HTMLInputElement,
  click: Pick<MouseEvent, 'clientX' | 'clientY' | 'detail'>,
): void {
  refused.delete(input);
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
