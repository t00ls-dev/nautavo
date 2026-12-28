import { onControl } from './app-nav';
import { FIELD } from './focus-ring';
import { isTap, type TouchAt } from './tap-hold';

/** The field that kept the focus when its keyboard was put down. */
let putDown: Element | null = null;
/** A screen this much shorter (px) than it was has a keyboard over it; a
 * browser's own bars take less. */
const KEYBOARD = 120;
/**
 * `keyboard-open` on the page while an on-screen keyboard covers part of it,
 * the only time a field being typed in takes the bar away (style.css). A
 * field with the focus and no keyboard, as after it is put down, keeps the
 * bar in view and working.
 */
export function watchKeyboard(): void {
  const viewport = window.visualViewport;
  if (!viewport) return;
  let width = 0,
    tallest = 0,
    wasOpen = false;
  const update = () => {
    const height = viewport.height * viewport.scale;
    const across = Math.round(viewport.width * viewport.scale);
    if (across !== width) {
      width = across;
      tallest = window.innerHeight;
    }
    tallest = Math.max(tallest, height);
    const open = tallest - height > KEYBOARD;
    document.body.classList.toggle('keyboard-open', open);
    // What it covers of a page that did not shrink for it.
    const covered = open ? Math.max(0, window.innerHeight - height) : 0;
    document.body.style.setProperty('--keyboard', `${Math.round(covered)}px`);
    if (open === wasOpen) return;
    wasOpen = open;
    const field = document.activeElement;
    putDown = !open && field?.matches(FIELD) ? field : null;
  };
  viewport.addEventListener('resize', update);
  update();
}

/**
 * Finishes the first tap on the navigation, or on the button that leaves the
 * search of a point, after a keyboard was put down with its field still in
 * focus. An iPhone sends that tap's touches to the right
 * control but no click after them, so the tap did nothing and a second was
 * needed. Only that tap is finished here, and only when it is one: a single
 * finger, short, in place and lifted on the control it pressed. Its touch is
 * then cancelled, so a browser that would send the click does not send it
 * too. Every other tap, and a screen reader's or a keyboard's press, stays
 * the browser's own click.
 */
export function finishTapAfterKeyboard(place: HTMLElement): void {
  let control: HTMLElement | null = null,
    down: TouchAt | null = null;
  const at = (event: TouchEvent): TouchAt => {
    const { clientX: x, clientY: y } = event.changedTouches[0];
    return { x, y, time: event.timeStamp };
  };
  const drop = () => (control = down = null);
  place.addEventListener(
    'touchstart',
    (event) => {
      drop();
      if (event.touches.length !== 1) return;
      if (!putDown || document.activeElement !== putDown) return;
      const pressed = (event.target as Element).closest<HTMLElement>(
        'button, a',
      );
      down = at(event);
      control = pressed && onControl(pressed, down.x, down.y) ? pressed : null;
    },
    { passive: true },
  );
  place.addEventListener(
    'touchmove',
    (event) => {
      if (down && !isTap(down, at(event))) drop();
    },
    { passive: true },
  );
  place.addEventListener('touchcancel', drop, { passive: true });
  place.addEventListener('touchend', (event) => {
    const pressed = control,
      from = down;
    drop();
    if (!pressed || !from || event.touches.length || !event.cancelable) return;
    const up = at(event);
    if (!isTap(from, up)) return;
    if (!pressed.contains(document.elementFromPoint(up.x, up.y))) return;
    if (!onControl(pressed, up.x, up.y)) return;
    event.preventDefault();
    putDown = null;
    pressed.click();
  });
}
