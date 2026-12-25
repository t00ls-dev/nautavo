import { measureApart } from './dom';

// How the fields of Plan sit on the page. Apart from src/dom.ts, which the
// public pages load.

/** Makes `field` as tall as the lines of its text or, empty, of what it shows. */
export function fitLines(field: HTMLTextAreaElement): void {
  const height = measureApart(field, (copy) => {
    copy.style.height = '';
    copy.value = field.value || field.placeholder;
    return copy.scrollHeight;
  });
  field.style.height = `${height + 2}px`;
}

/**
 * Runs a change that resizes content above `element` (weather cards, arrival)
 * and scrolls back so the element stays where the user touched it. Browsers
 * without scroll anchoring, such as Safari, would otherwise jump.
 */
export function keepInPlace(element: HTMLElement, change: () => void): void {
  const before = element.getBoundingClientRect().top;
  change();
  // Measured before the next paint, after every change listener has run
  // (the route summary re-renders in its own listener).
  requestAnimationFrame(() => restorePosition(element, before));
}
function restorePosition(element: HTMLElement, before: number) {
  const delta = element.getBoundingClientRect().top - before;
  if (Math.abs(delta) < 1) return;
  let scroller: HTMLElement | null = element.parentElement;
  while (
    scroller &&
    !(
      scroller.scrollHeight > scroller.clientHeight &&
      /auto|scroll/.test(getComputedStyle(scroller).overflowY)
    )
  )
    scroller = scroller.parentElement;
  (scroller ?? document.scrollingElement)?.scrollBy(0, delta);
}
