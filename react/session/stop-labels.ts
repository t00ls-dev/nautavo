import type { Coord, Point, Route } from '../../src/core';
import { getLanguage } from '../../src/i18n';
import { legPositions } from '../../src/track-position';
import { distanceUnits } from '../../src/unit-preferences';
import { milepostLabel } from '../../src/units';

const coordKey = ([lat, lon]: Coord) => `${lat},${lon}`;
const isStopName = ({ name }: Point) => /^Stop \d+$/.test(name);

/**
 * The stops the app gave an imported track, named by their place on it
 * (#208): their coordinates say nothing to a person. They are known by those
 * coordinates, which undo and redo keep while they copy the points, and none
 * is ever forgotten, so the name comes back with a stop put back where it was.
 */
export class StopLabels {
  private automatic = new Set<string>();
  private measured: {
    route: Route;
    points: string;
    at: (number | null)[];
  } | null = null;
  remember(points: Point[]): void {
    for (const point of points)
      if (isStopName(point) && point.coord)
        this.automatic.add(coordKey(point.coord));
  }
  /** The place on `route` of one of these stops ("km 1.2"), or null. */
  placeOf(point: Point, points: Point[], route: Route | null): string | null {
    if (!route || !point.coord || !isStopName(point)) return null;
    if (!this.automatic.has(coordKey(point.coord))) return null;
    const placed = points.filter(({ coord }) => coord);
    const key = placed.map(({ coord }) => coordKey(coord!)).join(';');
    if (this.measured?.route !== route || this.measured.points !== key)
      this.measured = {
        route,
        points: key,
        at: legPositions(
          route.segments,
          placed.map(({ coord }) => coord!),
        ),
      };
    const at = this.measured.at[placed.indexOf(point)] ?? null;
    if (at === null) return null;
    const locale = getLanguage() === 'pt' ? 'pt-BR' : 'en';
    return milepostLabel(at, distanceUnits(), locale);
  }
}
