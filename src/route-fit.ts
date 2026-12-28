import type { Coord } from './core';
import { byId as $, optionalById } from './dom';
import { uprightPhone } from './panel';
import {
  clearInsets,
  sameInsets,
  widestInsets,
  type Insets,
  type PlannerMap,
} from './planner-map';

/**
 * Framing the route on the planner map clear of the interface drawn over it,
 * and framing it again while the map still shows that fit.
 */
/** Pixels kept between the route's markers and whatever covers the map. */
const FIT_GAP = 12;
/** Fewer pixels than this left for the route: the covers are left out. */
const FIT_MIN_SPACE = 48;

/**
 * What is drawn over the planner map: the bottom sheet and header on phones,
 * the map note, the map tools and legend corners and the credits.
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

export function createRouteFit(map: PlannerMap, coords: () => Coord[]) {
  /**
   * Padding that frames the route clear of the interface drawn over the map
   * (`mapCovers`) with its markers whole; passing notices are left out. An
   * axis left with less than `FIT_MIN_SPACE` (the full-height sheet) keeps
   * only the markers' reach.
   */
  function fitPadding(): Insets {
    const element = $('map'),
      box = element.getBoundingClientRect(),
      tools = optionalById('map-corner-top-right'),
      credits = element.querySelector(':scope > .map-credits');
    const over = mapCovers().filter((e) => e.getClientRects().length > 0);
    const boxes = new Map(over.map((e) => [e, e.getBoundingClientRect()]));
    // Avoid the tools and the credits below or beside them (credits-aside,
    // src/map-credits.ts) from the same edge on an upright phone. Padding the
    // top for the tools and the bottom for the credits can leave too little
    // room above the sheet and put a marker behind it.
    if (uprightPhone() && tools && credits) {
      const column = boxes.get(tools),
        info = boxes.get(credits);
      if (
        column &&
        info &&
        ((info.left >= column.left && info.right <= column.right) ||
          credits.classList.contains('credits-aside'))
      ) {
        // Beside the tools they widen the column, still the right edge's.
        const beside = info.left < column.left,
          left = Math.min(column.left, info.left);
        boxes.set(
          tools,
          DOMRect.fromRect({
            x: left,
            y: beside ? box.top : Math.min(column.top, info.top),
            width: column.right - left,
            height: beside
              ? box.bottom - box.top
              : Math.max(column.bottom, info.bottom) -
                Math.min(column.top, info.top),
          }),
        );
        boxes.delete(credits);
      }
    }
    const covers = clearInsets(box, [...boxes.values()]),
      reach = map.markerReach();
    const padding = (edge: keyof Insets, withCovers: boolean) =>
      (withCovers ? covers[edge] : 0) + reach[edge] + FIT_GAP;
    const room = (size: number, a: keyof Insets, b: keyof Insets) =>
      size - padding(a, true) - padding(b, true) >= FIT_MIN_SPACE;
    const vertical = room(box.bottom - box.top, 'top', 'bottom'),
      horizontal = room(box.right - box.left, 'left', 'right');
    return {
      top: padding('top', vertical),
      bottom: padding('bottom', vertical),
      left: padding('left', horizontal),
      right: padding('right', horizontal),
    };
  }
  /**
   * The last route fit: its coordinates, padding, map size and the camera it left, until
   * something else moves the map.
   */
  let fitted: {
    pts: Coord[];
    padding: Insets;
    view: string;
    size: string;
  } | null = null;
  const sizeKey = () => {
    const { width, height } = $('map').getBoundingClientRect();
    return `${width} ${height}`;
  };
  function fitTo(pts: Coord[], padding: Insets) {
    map.fit(pts, { padding, maxZoom: 14 });
    const done = { pts, padding, view: map.viewKey(), size: sizeKey() };
    fitted = done;
    // Before the map exists, the fit is done when it does: remember that view.
    if (done.view === 'pending')
      map.ready(() => {
        if (fitted === done) done.view = map.viewKey();
      });
  }
  function fit() {
    const pts = coords();
    if (pts.length) fitTo(pts, fitPadding());
  }
  /**
   * Fits the same coordinates again once the sheet, the map's size or the
   * route's markers change, as long as the map still shows the last fit: a
   * pan, zoom or any other move since then keeps the view, and an edited point
   * never moves it. Marker changes only widen the padding, since the markers
   * themselves change with the zoom (weather clusters), so the view settles
   * instead of swinging.
   */
  function refit(widenOnly: boolean) {
    if (!fitted) return;
    if (fitted.view !== map.viewKey()) {
      fitted = null;
      return;
    }
    const last = fitted.padding,
      next = fitPadding();
    const padding = widenOnly ? widestInsets(last, next) : next;
    // A map of another size needs another fit, with the same padding too.
    if (sameInsets(padding, last) && fitted.size === sizeKey()) return;
    fitTo(fitted.pts, padding);
  }
  let refitTimer = 0;
  /** Once a sheet drag or transition, or a resize, has settled. */
  function refitSoon() {
    clearTimeout(refitTimer);
    refitTimer = window.setTimeout(() => refit(false), 150);
  }
  new ResizeObserver(() => {
    map.resize();
    refitSoon();
  }).observe($('map'));
  new ResizeObserver(refitSoon).observe($('sheet'));
  // At once, in the batch that drew the markers, so they never show covered.
  map.onFramedChange(() => refit(true));
  /** Whether all of `coords` is on screen, clear of what covers the map. */
  function shows(pts: Coord[]): boolean {
    const box = $('map').getBoundingClientRect(),
      padding = fitPadding();
    return pts.every((coord) => {
      const p = map.project(coord);
      return (
        p !== null &&
        p.x >= padding.left &&
        p.x <= box.width - padding.right &&
        p.y >= padding.top &&
        p.y <= box.height - padding.bottom
      );
    });
  }
  return { fit, shows, padding: fitPadding };
}
