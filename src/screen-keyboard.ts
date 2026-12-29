import { onControl } from './app-nav';
import { byId } from './dom';
import { FIELD } from './focus-ring';
import { dragged, isTap, near, type TouchAt } from './tap-hold';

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
  putDownByTouch();
  followVisibleArea(viewport);
}

/** Milliseconds the visible area rests before the planner is fitted to it. */
const AT_REST = 150;
/**
 * Keeps the planner, and so its bar, on what shows of the page. The planner
 * fills the browser's own fixed area, which follows the address bar as it
 * folds away and comes back; where that area and what shows still differ once
 * both rest, as an iPhone may leave them, it takes the difference
 * (`--view-top`, `--view-gap`), and a page left scrolled by the keyboard goes
 * back. Nothing moves under a finger, with the keyboard up or on a zoomed page.
 */
function followVisibleArea(viewport: VisualViewport): void {
  const { body } = document;
  const app = byId('app');
  let timer: ReturnType<typeof setTimeout>,
    touched = false,
    top = 0,
    gap = 0;
  const fit = () => {
    if (touched) return;
    const free =
      body.matches('.planner:not(.keyboard-open)') &&
      Math.abs(viewport.scale - 1) < 0.01;
    // The planner itself never scrolls.
    if (free && (window.scrollY || viewport.offsetTop)) window.scrollTo(0, 0);
    const box = app.getBoundingClientRect();
    const shown = viewport.offsetTop + viewport.height;
    top = free ? Math.round(top + viewport.offsetTop - box.top) : 0;
    gap = free ? Math.round(gap + box.bottom - shown) : 0;
    const set = (name: string, px: number) =>
      top || gap
        ? body.style.setProperty(name, `${px}px`)
        : body.style.removeProperty(name);
    set('--view-top', top);
    set('--view-gap', gap);
    set('--view-height', Math.round(viewport.height));
  };
  const rest = () => {
    clearTimeout(timer);
    timer = setTimeout(fit, AT_REST);
  };
  viewport.addEventListener('resize', rest);
  viewport.addEventListener('scroll', rest);
  window.addEventListener('resize', rest);
  for (const type of ['touchstart', 'touchend', 'touchcancel'] as const)
    document.addEventListener(
      type,
      (event) => {
        touched = event.touches.length > 0;
        if (!touched) rest();
      },
      { capture: true, passive: true },
    );
}

/** What a touch is for: the field stays as the control's own action has it. */
const TAKES =
  'a, button, input, textarea, select, label, summary, [role="button"], ' +
  '[role="option"], [contenteditable]';
/**
 * `target` and what a drag on it may scroll, inner first, ending at a fixed
 * box: that lies over the page, as the search of a phone does, so nothing
 * behind it moves. Returns whether the page itself is among them.
 */
export function* scrollersOf(
  target: Element | null,
): Generator<[Element, CSSStyleDeclaration], boolean> {
  for (let part = target; part; part = part.parentElement) {
    const style = getComputedStyle(part);
    yield [part, style];
    if (style.position === 'fixed') return false;
  }
  return true;
}
/** Whether a drag from `target` has something to scroll, along `axis`. */
function scrolls(target: Element | null, axis: 'x' | 'y'): boolean {
  const [whole, shown, overflow] =
    axis === 'y'
      ? (['scrollHeight', 'clientHeight', 'overflowY'] as const)
      : (['scrollWidth', 'clientWidth', 'overflowX'] as const);
  for (const [part, style] of scrollersOf(target))
    if (
      part[whole] > part[shown] &&
      (part === document.scrollingElement ||
        /auto|scroll/.test(style[overflow]))
    )
      return true;
  return false;
}

/**
 * Puts the keyboard down as a finger touches beside the field, or drags what
 * cannot scroll. Only the field loses the focus: no touch is taken from the
 * page, and its text and what it searches stay. A control, a scroll, a held
 * finger and a selection keep the keyboard, and only a finger does this,
 * never a change of the viewport. A drag does it as it starts: gone on with
 * the keyboard up, it moves the whole page of an iPhone, whose bars then fold
 * away and leave a band under the app's own (#511).
 */
function putDownByTouch(): void {
  let field: HTMLElement | null = null,
    down: TouchAt | null = null;
  const at = (event: TouchEvent): TouchAt => {
    const { clientX: x, clientY: y } = event.changedTouches[0];
    return { x, y, time: event.timeStamp };
  };
  const leave = (typing: HTMLElement) => {
    if (document.activeElement === typing) typing.blur();
  };
  const passive = { capture: true, passive: true };
  document.addEventListener(
    'touchstart',
    (event) => {
      const focused = document.activeElement;
      field =
        event.touches.length === 1 &&
        document.body.classList.contains('keyboard-open') &&
        focused instanceof HTMLElement &&
        focused.matches(FIELD)
          ? focused
          : null;
      down = field && at(event);
    },
    passive,
  );
  document.addEventListener('touchcancel', () => (field = null), passive);
  document.addEventListener(
    'touchmove',
    (event) => {
      if (!field || !down) return;
      const typing = field,
        now = at(event),
        target = event.target as Element;
      // A press on a control may slip a little and still be one.
      if (target.closest(TAKES) ? near(down, now) : !dragged(down, now)) return;
      field = null;
      // In a field, a drag moves the caret or the text.
      if (
        target.closest('input, textarea, [contenteditable]') ||
        getSelection()?.type === 'Range'
      )
        return;
      const axis =
        Math.abs(now.y - down.y) >= Math.abs(now.x - down.x) ? 'y' : 'x';
      if (!scrolls(target, axis)) leave(typing);
    },
    passive,
  );
  document.addEventListener(
    'touchend',
    (event) => {
      const typing = field;
      field = null;
      if (!typing || !down || event.touches.length) return;
      const target = event.target as Element;
      if (
        target === typing ||
        target.closest(TAKES) ||
        getSelection()?.type === 'Range' ||
        !isTap(down, at(event))
      )
        return;
      // After the click of this touch, so nothing moves from under it.
      setTimeout(leave, 0, typing);
    },
    passive,
  );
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
