/**
 * Element lookup for every module: `byId` (imported as `$`) for elements the
 * page markup always provides, `optionalById` where an element may be
 * absent (created later, or on another page); `text` creates an element
 * with its text, `classVariable` reads a custom property a class sets,
 * `whenIdle` runs a task once the page has loaded and the browser is idle,
 * `whileFocusStays` leaves a late task behind once the focus went elsewhere,
 * `painted` waits until what was just changed is on the screen,
 * `measureApart` measures a layout on a copy out of the page's flow,
 * `SVG_NS` is the namespace of every SVG element made in code,
 * `REPEAT_MS` tells one press repeated from another, `ignoreHeldEnter`
 * leaves a key held down as one press and `composing` tells a key the input
 * method took.
 */
export const SVG_NS = 'http://www.w3.org/2000/svg';
/** Enter held down repeats well within this, as does a double tap. */
export const REPEAT_MS = 1000;
/** For `keydown`: Enter still held down presses nothing again. */
export const ignoreHeldEnter = (
  event: Pick<KeyboardEvent, 'key' | 'repeat' | 'preventDefault'>,
) => {
  if (event.key === 'Enter' && event.repeat) event.preventDefault();
};
/** For `keydown`: the key belongs to an input method. Safari ends the
 * composition before the Enter that confirms it, and only the key's code, the
 * one every browser gives such a key, still says so. */
export const composing = (
  event: Pick<KeyboardEvent, 'isComposing' | 'keyCode'>,
): boolean => event.isComposing || event.keyCode === 229;
export const byId = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
export const optionalById = <T extends HTMLElement = HTMLElement>(
  id: string,
): T | null => document.getElementById(id) as T | null;
/** A new element with its text and class. */
export const text = (tag: string, value: string, className = '') => {
  const e = document.createElement(tag);
  e.textContent = value;
  e.className = className;
  return e;
};

/** `task` for later, which does nothing once the focus was taken elsewhere:
 * the body has it when what held it is hidden. */
export const whileFocusStays = <A extends unknown[]>(
  task: (...given: A) => void,
) => {
  const held = document.activeElement;
  return (...given: A) => {
    const now = document.activeElement;
    if (now === held || now === document.body) task(...given);
  };
};

/**
 * A custom property's value under a class, such as a coloring's color, read
 * from the stylesheet through a hidden probe element.
 */
export function classVariable(className: string, property: string): string {
  const probe = document.createElement('i');
  probe.className = className;
  probe.hidden = true;
  document.body.append(probe);
  const value = getComputedStyle(probe).getPropertyValue(property).trim();
  probe.remove();
  return value;
}

/**
 * What `measure` reads of a hidden copy of `element`, placed beside it out of
 * the page's flow and as wide as it, so trying a size or a layout on it never
 * moves what follows: the scroll anchoring of the panel holding it would keep
 * that move once the element was put back as it was. The copy keeps the ids
 * the stylesheet sizes it by, and is gone again before `measureApart`
 * returns.
 */
export function measureApart<T, E extends HTMLElement>(
  element: E,
  measure: (copy: E) => T,
): T {
  const copy = element.cloneNode(true) as E;
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  Object.assign(copy.style, {
    position: 'absolute',
    visibility: 'hidden',
    boxSizing: 'border-box',
    width: `${element.offsetWidth}px`,
  });
  element.after(copy);
  try {
    return measure(copy);
  } finally {
    copy.remove();
  }
}

/** Runs `task` once the page has loaded and the browser is idle. */
export function whenIdle(task: () => void): void {
  const idle = () =>
    'requestIdleCallback' in window
      ? requestIdleCallback(task, { timeout: 10_000 })
      : setTimeout(task, 1_000);
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}

/**
 * Resolves once what the page shows by now is painted, for work that then
 * holds it still. A hidden page paints nothing, and nobody waits for it.
 */
export const painted = (): Promise<void> =>
  new Promise((resolve) => {
    const end = () => {
      document.removeEventListener('visibilitychange', hides);
      // After the frame itself, which is painted once its callbacks ran.
      setTimeout(resolve);
    };
    const hides = () => {
      if (document.hidden) end();
    };
    document.addEventListener('visibilitychange', hides);
    if (document.hidden) end();
    else requestAnimationFrame(end);
  });
