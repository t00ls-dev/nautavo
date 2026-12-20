/** A field that brings up a keyboard or a picker when it gets the focus. */
export const FIELD =
  'textarea, select, input:not([type=checkbox], [type=radio], [type=range])';

/**
 * Marks the page (`data-keyboard`) while the last thing used was a keyboard,
 * the only time what a script focuses on the way through the page has a ring
 * (`focusQuietly`, and an area's title). What is typed in a field says
 * nothing of how the page is gone through, as it may come from a keyboard on
 * screen; Tab does.
 */
export function watchInput(): void {
  const mark = (keyboard: boolean) =>
    document.body.toggleAttribute('data-keyboard', keyboard);
  addEventListener('pointerdown', () => mark(false), { capture: true });
  addEventListener(
    'keydown',
    ({ key, target }) => {
      if (
        key === 'Tab' ||
        !(target instanceof Element && target.matches(FIELD))
      )
        mark(true);
    },
    { capture: true },
  );
}

/**
 * Focuses a control for whoever goes through the page with a keyboard or a
 * screen reader, where a tap may be what led here. The browsers of an iPhone
 * do not focus what is tapped and then draw a ring round whatever a script
 * focuses, so while it keeps that focus its ring shows only with the keyboard
 * in use (`data-quiet-focus` in src/style.css).
 */
export function focusQuietly(control: HTMLElement): void {
  control.toggleAttribute('data-quiet-focus', true);
  control.addEventListener(
    'blur',
    () => control.removeAttribute('data-quiet-focus'),
    { once: true },
  );
  control.focus({ preventScroll: true });
}
