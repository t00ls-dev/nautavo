import type { Feature, LineString, Point } from 'geojson';
import type { Coord } from './core';

/**
 * What is drawn on a MapLibre map, the planner's or navigation's: features
 * from [lat, lon] coordinates, their draw order and controls over them.
 */

export const lngLat = (c: Coord): [number, number] => [c[1], c[0]];
/** A line feature from [lat, lon] coordinates. */
export function lineFeature(
  coords: Coord[],
  properties: Record<string, unknown> = {},
): Feature<LineString> {
  return {
    type: 'Feature',
    properties,
    geometry: { type: 'LineString', coordinates: coords.map(lngLat) },
  };
}
/** A point feature from a [lat, lon] coordinate. */
export function pointFeature(
  coord: Coord,
  properties: Record<string, unknown> = {},
): Feature<Point> {
  return {
    type: 'Feature',
    properties,
    geometry: { type: 'Point', coordinates: lngLat(coord) },
  };
}
/**
 * Draw order of the overlays above the base map, low to high, as the former
 * Leaflet panes: route, coloring, marks, highlighted stretches, cursors.
 */
export const RANK = {
  accuracy: 10,
  route: 20,
  coloring: 30,
  marks: 40,
  highlight: 50,
} as const;

/** Makes Enter and Space press an element that is a button by its role. */
export function clickByKeys(element: HTMLElement) {
  element.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) element.click();
  });
}

/**
 * Keeps clicks, drags and wheel on a control from reaching the map. Pointer
 * events still bubble, so menus close on a press outside them.
 */
export function isolate(element: HTMLElement) {
  for (const type of [
    'mousedown',
    'touchstart',
    'dblclick',
    'wheel',
    'contextmenu',
    'click',
  ])
    element.addEventListener(type, (event) => event.stopPropagation(), {
      passive: type !== 'contextmenu' && type !== 'click',
    });
}
