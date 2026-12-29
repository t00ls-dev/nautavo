import type { Box } from './planner-map';
import { compareStrength } from './weather-wind';

/**
 * Weather marker clusters: a marker with no room on screen (`placeForecasts`,
 * src/map-layout.ts) is counted by the nearest one shown, the alerts first,
 * then the route's points, then the worst. Visual only; samples, cards and
 * links never change.
 */

/** Marker icon size and anchors, in pixels (see the weather marker CSS). */
export const MARKER_SIZE: [number, number] = [68, 52];
export const OUTBOUND_ANCHOR: [number, number] = [2, 40];
/** A return marker hangs to the left, beside the outbound one. */
export const RETURN_ANCHOR: [number, number] = [66, 40];

/** Weather icons from mildest to worst, for choosing a cluster's marker. */
const CONDITION_ORDER = [
  'weather-sun',
  'weather-partly-cloudy',
  'weather-cloud',
  'weather-fog',
  'weather-drizzle',
  'weather-rain',
  'weather-snow',
  'weather-heavy-rain',
  'weather-freezing-rain',
  'weather-hail',
  'weather-thunderstorm',
] as const;

/**
 * The "+N" count on a marker's corner, px: the box of the widest, two digits
 * in a wide font, how far it rises above the marker and, lower, how far under
 * its top it is (see its CSS).
 */
export const COUNT_SIZE = { width: 34, height: 22, rise: 6, low: 11 };
/**
 * Pixels at the anchor side left out of the box: an outbound and a return
 * marker on the same point share them by design, side by side.
 */
const SHARED_EDGE = 3;

interface PassBox {
  box: Box;
  pass?: 'outbound' | 'return' | undefined;
}
/** Whether two markers collide; an outbound and a return pass share the edge at their point. */
export function collide(a: PassBox, b: PassBox): boolean {
  if (!a.pass || !b.pass || a.pass === b.pass) return overlaps(a.box, b.box);
  const trim = ({ box, pass }: PassBox): Box =>
    pass === 'return'
      ? { ...box, right: box.right - SHARED_EDGE }
      : { ...box, left: box.left + SHARED_EDGE };
  return overlaps(trim(a), trim(b));
}

/** What tells how much a sample matters beside others. */
export interface ForecastRank {
  /** Alert severity of the sample, 0 without an alert. */
  severity: number;
  /** Weather icon name, ranked by `CONDITION_ORDER`. */
  condition: string;
  headwind: boolean;
  /** Mean wind in km/h, null when unknown. */
  wind: number | null;
  /** Start, stop or destination. */
  point: boolean;
  pass?: 'outbound' | 'return';
}

/** What a marker says of the samples it stands for. */
export interface Cluster {
  /** No hidden member is worse than the one shown. */
  noneWorse: boolean;
  /** Members with an alert, the shown one included. */
  alerts: number;
  /** Hidden members with an alert. */
  hiddenAlerts: number;
}

/** Positive when `a` is worse than `b`: alert, condition, wind's band, headwind, speed. */
export function compareSeverity(a: ForecastRank, b: ForecastRank): number {
  return (
    a.severity - b.severity ||
    CONDITION_ORDER.indexOf(a.condition as never) -
      CONDITION_ORDER.indexOf(b.condition as never) ||
    compareStrength(a.wind, b.wind) ||
    Number(a.headwind) - Number(b.headwind) ||
    (a.wind ?? -1) - (b.wind ?? -1)
  );
}

/** Touching or overlapping, with a 2 px gap required between markers. */
function overlaps(a: Box, b: Box): boolean {
  return (
    a.left < b.right + 2 &&
    a.right > b.left - 2 &&
    a.top < b.bottom + 2 &&
    a.bottom > b.top - 2
  );
}

/** The cluster of `members`, the shown one first. */
export function clusterOf(
  items: ForecastRank[],
  [shown, ...hidden]: number[],
): Cluster {
  const hiddenAlerts = hidden.filter((i) => items[i].severity > 0).length;
  return {
    noneWorse: hidden.every(
      (i) => compareSeverity(items[i], items[shown]) <= 0,
    ),
    alerts: hiddenAlerts + (items[shown].severity > 0 ? 1 : 0),
    hiddenAlerts,
  };
}
