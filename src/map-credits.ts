import type { PlannerMap } from './planner-map';
import { isolate } from './map-features';
import { creditsDialog } from './credits-dialog';
import { mapCredits, type BaseLayer } from './basemap';
import { optionalById } from './dom';
import { mapCorner } from './map-corner';
import { lowLandscape, uprightPhone } from './panel';

/** Room kept between the credits' 44 px button and a map tool, in pixels. */
const TOOL_CLEARANCE = 8;
/** Whether two boxes come within `room` pixels of each other. */
const within = (a: DOMRect, b: DOMRect, room: number) =>
  a.left - b.right < room &&
  b.left - a.right < room &&
  a.top - b.bottom < room &&
  b.top - a.bottom < room;
/**
 * On an upright phone the credits sit at the map's right edge, just above the
 * sheet, and follow it as it moves. They step left of the tool column
 * (credits-aside, style.css) only while the right edge would bring their
 * button within TOOL_CLEARANCE of a visible tool or onto the column's
 * box, which would take the tap; where a tool stands beside the column there
 * too (the strip of the shortest phones), they step left of it as well.
 * They come back as soon as there is room.
 *
 * Held sideways under 375 px tall, beside the open panel, where the map
 * tools take two rows and the route is locked (Undo and Redo away), the map
 * above the bar is too short for the lock hint, a notice and the credits in
 * one column: the credits join the tools' corner, at the free end of their
 * second row (style.css), and return to the map's corner when that ends.
 */
function keepCreditsClear(
  map: PlannerMap,
  credits: HTMLElement,
  dialog: HTMLElement,
) {
  const corner = mapCorner(map, 'top-right');
  const shown = (element: Element) =>
    element.getClientRects().length > 0 &&
    getComputedStyle(element).visibility !== 'hidden';
  const inToolRow = () => {
    const body = document.body.classList;
    return (
      lowLandscape() &&
      body.contains('map-tools-wrapped') &&
      !body.contains('panel-closed') &&
      !body.contains('map-fullscreen') &&
      !corner.querySelector('.map-history > :not([disabled])')
    );
  };
  /** Under the header, a strip as wide as an upright phone, as the sheet is
   * dragged up to its full height, which hides them too (style.css). */
  const hideBehindHeader = () => {
    const header = document.querySelector('#sheet > header')!;
    credits.style.visibility =
      uprightPhone() &&
      credits.getBoundingClientRect().top <
        header.getBoundingClientRect().bottom
        ? 'hidden'
        : '';
  };
  const place = () => {
    placeBeside();
    hideBehindHeader();
  };
  const placeBeside = () => {
    const parent = inToolRow() ? corner : map.container;
    if (credits.parentElement !== parent) {
      const focused = credits.contains(document.activeElement)
        ? (document.activeElement as HTMLElement)
        : null;
      if (parent === corner) corner.append(credits);
      else map.container.insertBefore(credits, dialog);
      focused?.focus();
    }
    // Where the credits would stand at the right edge, then what is there.
    credits.classList.remove('credits-aside');
    credits.style.removeProperty('right');
    if (!uprightPhone()) return;
    const box = credits.getBoundingClientRect();
    if (!box.width) return;
    const tools = [...corner.querySelectorAll('button')]
      .filter((tool) => !tool.closest('#layers-menu') && shown(tool))
      .map((tool) => tool.getBoundingClientRect());
    const near = (at: DOMRect) =>
      tools.filter((tool) => within(at, tool, TOOL_CLEARANCE));
    const crowded =
      near(box).length > 0 ||
      [...corner.children].some(
        (group) =>
          group.getClientRects().length > 0 &&
          within(box, group.getBoundingClientRect(), 0),
      );
    credits.classList.toggle('credits-aside', crowded);
    if (!crowded) return;
    // Beside the column, left of any tool still near, as often as it takes.
    for (let at = credits.getBoundingClientRect(); ;) {
      const close = near(at);
      if (!close.length) break;
      const shift = at.right - (Math.min(...close.map((t) => t.left)) - 10);
      const right = parseFloat(getComputedStyle(credits).right) + shift;
      credits.style.right = `${right}px`;
      at = credits.getBoundingClientRect();
    }
  };
  // The sheet's height (--sheet-height) and state live on the body; the
  // tools show, hide and move in their corner; the map's size changes.
  new MutationObserver(place).observe(document.body, {
    attributes: true,
    attributeFilter: ['class', 'style'],
  });
  new MutationObserver(place).observe(corner, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['disabled', 'hidden'],
  });
  new ResizeObserver(place).observe(map.container);
  place();
}

export function setupMapCredits(map: PlannerMap) {
  const { elements, setCredits } = creditsDialog({
    id: 'map-credits-dialog',
    name: 'map-credits',
    fallback: () => optionalById('panel-toggle'),
  });
  for (const element of elements) {
    isolate(element);
    map.container.append(element);
  }
  keepCreditsClear(map, elements[0], elements[1]);
  return (layer: BaseLayer) =>
    setCredits(
      [
        ...mapCredits(layer),
        { text: 'Weather data by Open-Meteo', url: 'https://open-meteo.com/' },
        {
          text: 'Elevation data: Copernicus DEM GLO-90 via Open-Meteo',
          url: 'https://doi.org/10.5270/ESA-c5d3d65',
        },
        {
          text: 'Weather data license: CC BY 4.0',
          url: 'https://creativecommons.org/licenses/by/4.0/',
        },
      ],
      ['Passage times and risk summaries calculated by Nautavo.'],
    );
}
