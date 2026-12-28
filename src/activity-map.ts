import { distanceAt, type Activity } from './activity';
import { PEAK_ICONS, peakLabel } from './activity-values';
import type { Coord } from './core';
import { text } from './dom';
import { icon } from './icons';
import {
  LABEL_GAP,
  placeLabels,
  shorterPlaces,
  squareAt,
  type LabelPlace,
} from './label-places';
import { routeLineColor } from './map-layers';
import type { Box, MapMarker, PlannerMap } from './planner-map';
import { lineFeature, RANK } from './map-features';
import { mapCovers } from './route-fit';
import { COLORING_OVERLAY } from './route-overlays';
import { indexTrack, pointAtDistance } from './track-position';

/** Overlay and marker group of the recorded track. */
const OVERLAY = 'rg-activity',
  GROUP = 'activity';
/** The marker group of an open activity, for what else marks it. */
export const ACTIVITY_GROUP = GROUP;
/** The peaks marked on the map, in this order. */
const PEAKS = ['speed', 'hr', 'altitude'] as const;
/**
 * How far a peak's label reaches from its point, below or above it: the
 * gap and the 24 px label, and half its usual width to each side, px.
 */
const PEAK_REACH = {
  top: LABEL_GAP + 24,
  bottom: LABEL_GAP + 24,
  left: 56,
  right: 56,
};

/**
 * How much shorter, px, the lines of the peaks' labels must get for them to
 * be placed anew when a movement starts or the view changes at once. Less
 * would not be worth moving labels nothing has reached.
 */
const SHORTER_LINES = 60;
/** Width of each end's mark, px. */
const END_SIZE = { start: 14, end: 22 };

/** A peak's label with the line that ties it to its point. */
interface PeakLabel {
  coord: Coord;
  chip: HTMLElement;
  line: HTMLElement;
  /** The label's size, read when it changes. */
  width: number;
  height: number;
  now: LabelPlace | null;
}
/** The interface over the map, each control of a corner by itself, and each
 * of the map tools, which leave the map free between them (style.css). */
const labelCovers = () =>
  mapCovers().flatMap((cover) =>
    cover.matches('.map-corner')
      ? [...cover.children].flatMap((control) =>
          control.matches('.map-action-control')
            ? [...control.children]
            : [control],
        )
      : [cover],
  );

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
    ends: { coord: Coord; size: number }[] = [],
    peakLabels: PeakLabel[] = [],
    covers: Box[] = [];

  // The start, a dot, draws above the end, a ring around it: a ride that
  // ends where it started shows both.
  const endMarker = (coord: Coord, kind: 'start' | 'end') => {
    const size = END_SIZE[kind];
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
   * labels are hidden from assistive technology. `placePeaks` places them.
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
      const line = document.createElement('span');
      line.className = 'activity-peak-line';
      const html = document.createDocumentFragment();
      html.append(line, chip);
      peakLabels.push({ coord, chip, line, width: 0, height: 0, now: null });
      return map.marker(coord, {
        // The point itself, a small ring in the peak's color (as in the
        // share image), under its label.
        className: `map-extreme-marker activity-peak-dot activity-peak-${peak.kind}`,
        html,
        size: [0, 0],
        anchor: [0, 0],
        z: 4,
        framed: true,
        reach: PEAK_REACH,
        group: GROUP,
      });
    });
  }

  /** The labels' sizes and the interface over the map, as they are now. */
  function measure() {
    // Not `offsetWidth`: it rounds the half pixels of a label's text away.
    for (const label of peakLabels)
      ({ width: label.width, height: label.height } =
        label.chip.getBoundingClientRect());
    const { left, top } = map.container.getBoundingClientRect();
    covers = labelCovers()
      .filter((cover) => cover.checkVisibility({ visibilityProperty: true }))
      .map((cover) => cover.getBoundingClientRect())
      .map((box) => ({
        left: box.left - left,
        top: box.top - top,
        right: box.right - left,
        bottom: box.bottom - top,
      }));
  }
  /**
   * Each peak label clear of the others, of the track's ends and points and
   * of the interface over the map, with a line to its point where it is not
   * beside it (`placeLabels`). On every frame of a movement, where a label
   * stays as it is until something reaches it; placed anew only when that
   * makes the lines `shorter` by more than so many px. A label whose point
   * is off the map or under the interface is hidden with its line.
   */
  function placePeaks(shorter?: number) {
    const { x: width, y: height } = map.size();
    // Markers stand on whole pixels once the map is still.
    const still = !map.gl()?.isMoving();
    const project = (coord: Coord) => {
      const at = map.project(coord);
      return at && still ? { x: Math.round(at.x), y: Math.round(at.y) } : at;
    };
    const points = peakLabels.map(({ coord }) => project(coord)),
      marks = ends.map(({ coord, size }) => {
        const at = project(coord);
        return at && squareAt(at, size);
      });
    const labels = peakLabels.flatMap(({ width, height, now }, i) => {
      const point = points[i];
      return point ? [{ point, width, height, now }] : [];
    });
    // Nothing to place, or no map yet.
    if (!labels.length) return;
    const around = [
      { width, height },
      covers,
      marks.filter((mark) => mark !== null),
    ] as const;
    const places =
      shorter === undefined
        ? placeLabels(labels, ...around)
        : shorterPlaces(labels, shorter, ...around);
    places?.forEach((place, i) => showPeak(peakLabels[i], place));
  }
  function showPeak(label: PeakLabel, place: LabelPlace | null) {
    const { chip, line } = label;
    chip.classList.toggle('away', !place);
    line.classList.toggle('away', !place || !!place.side);
    if (!place || place === label.now) return;
    label.now = place;
    for (const side of ['below', 'above', 'right', 'left'])
      chip.classList.toggle(side, side === place.side);
    chip.style.setProperty('--x', `${place.x}px`);
    chip.style.setProperty('--y', `${place.y}px`);
    const { x, y } = place.end;
    line.style.width = `${Math.hypot(x, y)}px`;
    line.style.transform = `rotate(${Math.atan2(y, x)}rad)`;
  }
  function measureAndPlace() {
    if (!peakLabels.length) return;
    measure();
    placePeaks();
  }
  /** The view changes at once (a fit, a resize), not frame by frame. */
  let atOnce = false;
  map.on('movestart', () => {
    if (!peakLabels.length) return;
    atOnce = true;
    queueMicrotask(() => (atOnce = false));
    measure();
    placePeaks(SHORTER_LINES);
  });
  map.on('move', () => placePeaks());
  map.on('moveend', () => {
    measureAndPlace();
    if (atOnce) placePeaks(SHORTER_LINES);
  });
  // The sheet, a control, a notice or a label changes size, comes or goes,
  // also during a movement (the compass of a turned map). Again in the next
  // frame: what stands on the sheet follows its new height only then.
  const changes = new ResizeObserver(() => {
    measureAndPlace();
    requestAnimationFrame(measureAndPlace);
  });
  /** Places the labels, and again when what is around them changes. */
  function placeAndWatch() {
    measureAndPlace();
    changes.disconnect();
    for (const element of new Set([
      ...mapCovers(),
      ...labelCovers(),
      ...peakLabels.map(({ chip }) => chip),
    ]))
      changes.observe(element);
  }

  return {
    show(activity: Activity) {
      setLine(activity.segments.map((segment) => lineFeature(segment)));
      const flat = activity.segments.flat(),
        start = flat[0],
        end = flat.at(-1)!;
      ends = [
        { coord: start, size: END_SIZE.start },
        { coord: end, size: END_SIZE.end },
      ];
      markers = [
        endMarker(start, 'start'),
        endMarker(end, 'end'),
        ...peakMarkers(activity),
      ];
      // The route coloring colors the recorded track too.
      map.solo([OVERLAY, GROUP, COLORING_OVERLAY]);
    },
    placePeaks: placeAndWatch,
    /** The peaks again, after a change of units or language. */
    refresh(activity: Activity) {
      for (const marker of markers.splice(2)) marker.remove();
      markers.push(...peakMarkers(activity));
      placeAndWatch();
    },
    clear() {
      setLine([]);
      for (const marker of markers) marker.remove();
      markers = [];
      peakLabels = [];
      changes.disconnect();
      map.solo(null);
    },
  };
}
