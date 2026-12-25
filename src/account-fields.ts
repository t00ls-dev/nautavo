// How a code's field and the deletion's sheet behave in My account
// (docs/ACCOUNTS.md), whoever draws them.

/**
 * Draws the caret of a code's field right after its last digit. The space
 * between the digits is the field's letter spacing, which the browser also
 * puts after the last one, and its own caret after that space. The digits,
 * the selection and the caret anywhere else stay the browser's. What it returns
 * draws it again, after the code is written by anything but the person.
 */
export function drawCaret(input: HTMLInputElement): () => void {
  const caret = input.nextElementSibling as HTMLElement;
  const draw = () => {
    const end = input.value.length;
    const last =
      end > 0 &&
      document.activeElement === input &&
      input.selectionStart === end;
    input.classList.toggle('caret-drawn', last);
    caret.textContent = last ? input.value : '';
    // Steady while typing, as the browser's.
    for (const blink of caret.getAnimations()) blink.currentTime = 0;
  };
  for (const event of ['focus', 'blur', 'input', 'select', 'keyup', 'click'])
    input.addEventListener(event, draw);
  document.addEventListener('selectionchange', draw);
  return draw;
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
