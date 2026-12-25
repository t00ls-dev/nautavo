import { distanceAt, type Activity } from './activity';
import { PEAK_ICONS, peakLabel } from './activity-values';
import type { Coord } from './core';
import { text } from './dom';
import { icon } from './icons';
import { routeLineColor } from './map-layers';
import type { MapMarker, PlannerMap } from './planner-map';
import { lineFeature, RANK } from './map-features';
import { COLORING_OVERLAY } from './route-overlays';
import { indexTrack, pointAtDistance } from './track-position';

/** Overlay and marker group of the recorded track. */
const OVERLAY = 'rg-activity',
  GROUP = 'activity';
/** The marker group of an open activity, for what else marks it. */
export const ACTIVITY_GROUP = GROUP;
/** The peaks marked on the map, in this order. */
const PEAKS = ['speed', 'hr', 'altitude'] as const;
/** Room between the track and a peak's label, px (as the CSS offset). */
const PEAK_GAP = 12;
/**
 * How far a peak's label reaches from its point, below or above it: the
 * gap and the 24 px label, and half its usual width to each side, px.
 */
const PEAK_REACH = {
  top: PEAK_GAP + 24,
  bottom: PEAK_GAP + 24,
  left: 56,
  right: 56,
};

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
/** The area two boxes share, px². */
const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/**
 * The recorded track of an open activity on the map, with its ends and its
 * peaks; the planned route, its points and its weather step aside meanwhile
 * (`PlannerMap.solo`).
 */
export function setupActivityMap(map: PlannerMap, locale: () => string) {
  // Drawn as the route line is, in the same color for the base map.
  const setLine = map.overlay(OVERLAY, RANK.route, () => [
    {
      id: `${OVERLAY}-casing`,
      type: 'line',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#fff', 'line-opacity': 0.95, 'line-width': 8 },
    },
    {
      id: `${OVERLAY}-line`,
      type: 'line',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': routeLineColor(), 'line-width': 4 },
    },
  ]);
  let markers: MapMarker[] = [],
    peakLabels: { coord: Coord; chip: HTMLElement }[] = [];

  // The start, a dot, draws above the end, a ring around it: a ride that
  // ends where it started shows both.
  const endMarker = (coord: Coord, kind: 'start' | 'end') => {
    const size = kind === 'start' ? 14 : 22;
    return map.marker(coord, {
      className: `activity-marker activity-${kind}`,
      size: [size, size],
      anchor: [size / 2, size / 2],
      z: kind === 'start' ? 2 : 1,
      framed: true,
      group: GROUP,
    });
  };

  /**
   * The fastest point, the highest heart rate and the highest point on the
   * map, each a ring labeled with its value. The summary has them as text, so the
   * labels are hidden from assistive technology. Labels that would cover
   * each other point from different sides of the track (`placePeaks`).
   */
  function peakMarkers(activity: Activity): MapMarker[] {
    const index = indexTrack(activity.segments);
    const shown = PEAKS.flatMap((kind) => {
      const peak = activity.peaks.find((p) => p.kind === kind);
      const point =
        peak && pointAtDistance(index, distanceAt(activity, peak.time));
      return peak && point ? [{ peak, coord: point.coord }] : [];
    });
    peakLabels = [];
    return shown.map(({ peak, coord }) => {
      const chip = document.createElement('span');
      chip.className = `map-extreme activity-peak activity-peak-${peak.kind}`;
      chip.append(
        icon(PEAK_ICONS[peak.kind]),
        text('span', peakLabel(peak, locale())),
      );
      chip.setAttribute('aria-hidden', 'true');
      peakLabels.push({ coord, chip });
      return map.marker(coord, {
        // The point itself, a small ring in the peak's color (as in the
        // share image), under its label.
        className: `map-extreme-marker activity-peak-dot activity-peak-${peak.kind}`,
        html: chip,
        size: [0, 0],
        anchor: [0, 0],
        z: 4,
        framed: true,
        reach: PEAK_REACH,
        group: GROUP,
      });
    });
  }

  /**
   * Each peak label below its point, else above, right or left of it, the
   * first side where it covers no label placed before and stays on the map
   * (or, failing that, only covers none); where every side covers one, the
   * side that covers least. Again after every zoom or turn of the map.
   */
  function placePeaks() {
    const placed: Box[] = [];
    const { x: width, y: height } = map.size();
    for (const { coord, chip } of peakLabels) {
      const p = map.project(coord);
      if (!p) return;
      const w = chip.offsetWidth,
        h = chip.offsetHeight;
      const at = (left: number, top: number): Box => ({
        left,
        top,
        right: left + w,
        bottom: top + h,
      });
      const sides = [
        ['below', at(p.x - w / 2, p.y + PEAK_GAP)],
        ['above', at(p.x - w / 2, p.y - PEAK_GAP - h)],
        ['right', at(p.x + PEAK_GAP, p.y - h / 2)],
        ['left', at(p.x - PEAK_GAP - w, p.y - h / 2)],
      ] as const;
      const covered = (box: Box) =>
        placed.reduce((sum, other) => sum + overlap(box, other), 0);
      const inside = (box: Box) =>
        box.left >= 0 &&
        box.top >= 0 &&
        box.right <= width &&
        box.bottom <= height;
      const [side, box] =
        sides.find(([, box]) => !covered(box) && inside(box)) ??
        sides.find(([, box]) => !covered(box)) ??
        sides.reduce((best, next) =>
          covered(next[1]) < covered(best[1]) ? next : best,
        );
      for (const [name] of sides)
        if (name !== 'below') chip.classList.toggle(name, name === side);
      placed.push(box);
    }
  }
  map.on('zoomend', placePeaks);
  map.on('rotateend', placePeaks);

  return {
    show(activity: Activity) {
      setLine(activity.segments.map((segment) => lineFeature(segment)));
      const flat = activity.segments.flat();
      markers = [
        endMarker(flat[0], 'start'),
        endMarker(flat.at(-1)!, 'end'),
        ...peakMarkers(activity),
      ];
      // The route coloring colors the recorded track too.
      map.solo([OVERLAY, GROUP, COLORING_OVERLAY]);
    },
    placePeaks,
    /** The peaks again, after a change of units or language. */
    refresh(activity: Activity) {
      for (const marker of markers.splice(2)) marker.remove();
      markers.push(...peakMarkers(activity));
      placePeaks();
    },
    clear() {
      setLine([]);
      for (const marker of markers) marker.remove();
      markers = [];
      map.solo(null);
    },
  };
}
