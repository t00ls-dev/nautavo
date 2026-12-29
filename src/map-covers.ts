import { byId as $ } from './dom';
import type { Box } from './planner-map';

/**
 * What is drawn over the planner map, for everything that has to stand clear
 * of it: the route's fit, a popup, the labels and marks of the map.
 */

/**
 * The bottom sheet and header on phones, the map note, the map tools and
 * legend corners and the credits.
 */
export function mapCovers(): Element[] {
  return [
    $('sheet'),
    $('sheet').querySelector('header'),
    // At Plan's place in every area: beside another one the header is
    // left without it (src/app/Brand.tsx).
    document.querySelector('.brand'),
    $('map-note'),
    // The closed Elevation button over the map on wide screens.
    document.querySelector('.elevation-strip #elevation:not([open])'),
    ...$('map').querySelectorAll(':scope > .map-corner, :scope > .map-credits'),
  ].filter((e): e is Element => !!e);
}

/**
 * The same, each control of a corner by itself: a corner's own box is as wide
 * as its widest row and covers map that shows beside the others.
 */
export const coverParts = (): Element[] =>
  mapCovers().flatMap((cover) =>
    cover.matches('.map-corner')
      ? [...cover.children].flatMap((part) =>
          part.matches('.map-action-control') ? [...part.children] : [part],
        )
      : [cover],
  );

/** An element's box in the pixels of `container`. */
export function boxIn(container: Element, element: Element): Box {
  const { left, top } = container.getBoundingClientRect(),
    box = element.getBoundingClientRect();
  return {
    left: box.left - left,
    top: box.top - top,
    right: box.right - left,
    bottom: box.bottom - top,
  };
}

/** Whether an element shows; `checkVisibility` came to Safari in 17.4. */
export const showsNow = (element: Element): boolean =>
  element.getClientRects().length > 0 &&
  getComputedStyle(element).visibility !== 'hidden';

/** The boxes of the parts that show now, in the map's pixels. */
export const coverBoxes = (container: Element): Box[] =>
  coverParts()
    .filter(showsNow)
    .map((part) => boxIn(container, part))
    .filter(({ left, right }) => right > left);
