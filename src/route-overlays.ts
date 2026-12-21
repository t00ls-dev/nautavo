import type { ExpressionSpecification } from 'maplibre-gl';
import type { Activity } from './activity';
import { firstIndex, meters, type Coord, type Route } from './core';
import { byId as $, classVariable, text } from './dom';
import { mapCorner } from './map-controls';
import {
  lineFeature,
  RANK,
  type MapMarker,
  type PlannerMap,
} from './planner-map';
import { translateDocument } from './i18n';
import { icon, type IconName } from './icons';
import { PREFERENCE, readPreference, writePreference } from './preferences';
import { append } from './arrays';

/**
 * Route coloring: one active coloring of the route line at a time, chosen in
 * Layers and analyses, with a legend. Visual only: the route, links and GPX are
 * untouched. Each coloring provides along-track ranges with a kind.
 */

export interface Range {
  /** Along-track distances in meters (GPX segment gaps excluded). */
  from: number;
  to: number;
  kind: string;
  /**
   * On a stretch travelled twice in opposite directions: in a coloring, on
   * the same road (each pass colors one half of the line).
   */
  repeated?: boolean;
  /**
   * On such a stretch, how far apart the passes are in meters (0 on the same
   * road), and on which side of its direction the pass lies away from the
   * other (1 right, -1 left).
   */
  separation?: number;
  side?: 1 | -1;
}
export interface Coloring {
  id: string;
  /** English source text; the DOM translator localizes it. */
  label: string;
  /** The coloring's own icon: a folded legend shows it before the name. */
  icon: IconName;
  /**
   * The kinds in the legend; a kind with an icon (a crossing) shows it in
   * its color instead of a swatch of the line.
   */
  legend: { kind: string; label: string; icon?: IconName }[];
  /** Why the coloring cannot be drawn now, or null when it can. */
  unavailable(): string | null;
  /** The ranges on the planned route; without it, activities only. */
  ranges?(route: Route): Range[];
  /**
   * The ranges on an open recorded activity (#156); without it, the
   * coloring is unavailable while one is open.
   */
  activityRanges?(activity: Activity): Range[];
  /** Called when the coloring is chosen, or already chosen on load. */
  activate?(): void;
  /** A value after a kind's label in the legend (its share of the route). */
  legendValue?(kind: string): string | null;
  /** A total after the coloring's name in a folded legend (44 crossings). */
  legendTotal?(): string | null;
  /**
   * Where a kind is on the route: its legend item becomes a button that
   * frames them on the map.
   */
  legendFocus?(kind: string): Coord[];
  /** Places drawn on the route with an icon while the coloring is shown. */
  marks?(route: Route): { kind: string; coord: Coord; icon: IconName }[];
  /**
   * What the legend says while its data is not drawn yet (loading, or a
   * failure with Try again); null once it is.
   */
  legendStatus?(): { text: string; retry?: () => void } | null;
  /**
   * A compact color scale instead of the item list: icons at both ends, one
   * continuous bar with a swatch per kind (same order as `legend`) and the
   * limits between them, each centred on its boundary. The full labels are
   * still read out to screen readers.
   */
  scale?: {
    start: IconName;
    /** The icon at the high end, or `unit` there instead. */
    end?: IconName;
    unit?: string;
    limits: string[];
  };
}

const longitudeDelta = (from: number, to: number) =>
  ((to - from + 540) % 360) - 180;
const between = (a: Coord, b: Coord, f: number): Coord => [
  a[0] + (b[0] - a[0]) * f,
  ((a[1] + longitudeDelta(a[1], b[1]) * f + 540) % 360) - 180,
];

/**
 * Splits the full-resolution track at range boundaries. Distances restart
 * nowhere and never span a GPX segment gap, as in `cumulativeTrack`.
 */
export function sliceByRanges(
  segments: Coord[][],
  ranges: Range[],
): {
  kind: string;
  repeated: boolean;
  separation?: number;
  side?: 1 | -1;
  coords: Coord[];
}[] {
  const out: {
    kind: string;
    repeated: boolean;
    separation: number | undefined;
    side: 1 | -1 | undefined;
    coords: Coord[];
    to: number;
  }[] = [];
  if (!ranges.length) return [];
  let total = 0;
  for (const segment of segments) {
    let current: (typeof out)[number] | null = null;
    for (let i = 1; i < segment.length; i++) {
      const a = segment[i - 1],
        b = segment[i],
        length = meters(a, b),
        start = total,
        end = total + length;
      total = end;
      if (length <= 0) continue;
      let position = start;
      while (position < end - 1e-9) {
        const range = ranges.find((r) => position >= r.from && position < r.to);
        if (!range) {
          // Outside every range: close the current slice and skip ahead.
          current = null;
          const next = ranges.find((r) => r.from > position);
          position = next ? Math.min(end, next.from) : end;
          continue;
        }
        const stop = Math.min(end, range.to);
        const p1 = between(a, b, (position - start) / length),
          p2 = between(a, b, (stop - start) / length);
        const repeated = !!range.repeated,
          { separation, side } = range;
        if (
          !current ||
          current.kind !== range.kind ||
          current.repeated !== repeated ||
          current.separation !== separation ||
          current.side !== side ||
          current.to !== position
        ) {
          current = {
            kind: range.kind,
            repeated,
            separation,
            side,
            coords: [p1],
            to: position,
          };
          out.push(current);
        }
        current.coords.push(p2);
        current.to = stop;
        position = stop;
      }
    }
  }
  return out.map(({ kind, repeated, separation, side, coords }) => ({
    kind,
    repeated,
    ...(separation !== undefined && { separation, side: side ?? 1 }),
    coords,
  }));
}

/**
 * Along-track distance of every point of each segment, counted as
 * `sliceByRanges` counts it, once per track.
 */
const measured = new WeakMap<Coord[][], number[][]>();
function measure(segments: Coord[][]): number[][] {
  let at = measured.get(segments);
  if (!at) {
    let total = 0;
    at = segments.map((segment) =>
      segment.map(
        (coord, i) => (total += i ? meters(segment[i - 1], coord) : 0),
      ),
    );
    measured.set(segments, at);
  }
  return at;
}
/** The first index of `values` (ascending) above `value`, or their length. */
const firstAbove = (values: number[], value: number) =>
  firstIndex(values.length, (i) => values[i] > value);
/**
 * The same pieces as `sliceByRanges`, for ranges in track order that do not
 * overlap, found by their ends on the measured track instead of a walk over
 * every edge: what a line redrawn many times a second needs (the travelled
 * and ahead lines of navigation). Between its cut ends a piece keeps the
 * track's own points.
 */
export function sliceInOrder(
  segments: Coord[][],
  ranges: Range[],
): { kind: string; repeated: boolean; coords: Coord[] }[] {
  const at = measure(segments);
  const out: {
    kind: string;
    repeated: boolean;
    coords: Coord[];
    to: number;
  }[] = [];
  for (const range of ranges) {
    const repeated = !!range.repeated;
    segments.forEach((segment, s) => {
      const d = at[s],
        last = segment.length - 1;
      const from = Math.max(range.from, d[0]),
        to = Math.min(range.to, d[last]);
      if (last < 1 || to - from <= 1e-9) return;
      // The edge from point i - 1 to i holds `from`; the one to j + 1, `to`.
      const i = Math.max(1, firstAbove(d, from)),
        j = Math.min(last, firstAbove(d, to - 1e-9)) - 1;
      const cut = (distance: number, k: number) =>
        between(
          segment[k - 1],
          segment[k],
          (distance - d[k - 1]) / (d[k] - d[k - 1]),
        );
      const coords = [cut(from, i)];
      for (let k = i; k <= j; k++) if (d[k] > d[k - 1]) coords.push(segment[k]);
      coords.push(cut(to, j + 1));
      const previous = out.at(-1);
      // Touching ranges of the same kind are one piece, as in `sliceByRanges`.
      if (
        previous &&
        previous.kind === range.kind &&
        previous.repeated === repeated &&
        previous.to === from &&
        d[0] < from
      ) {
        append(previous.coords, coords.slice(1));
        previous.to = to;
      } else out.push({ kind: range.kind, repeated, coords, to });
    });
  }
  return out.map(({ kind, repeated, coords }) => ({ kind, repeated, coords }));
}

/** A kind's color, from the stylesheet that also colors the legend. */
export function coloringColor(kind: string): string {
  return (
    classVariable(`route-coloring-${kind}`, '--route-coloring') || '#7d8890'
  );
}
/**
 * A kind's dash pattern (in line widths), from `--route-coloring-dash` in
 * the stylesheet, or a solid line.
 */
function coloringDash(kind: string): number[] {
  const value = classVariable(
    `route-coloring-${kind}`,
    '--route-coloring-dash',
  );
  const dash = value.split(/\s+/).map(Number);
  return value && dash.every((n) => Number.isFinite(n) && n >= 0)
    ? dash
    : [1, 0];
}
/** The overlay that draws the active coloring. */
export const COLORING_OVERLAY = 'rg-coloring';
/** Width of the route line and its coloring on the planner map, px. */
export const PASS_LINE = 4;
/** Meters a CSS pixel covers at zoom 9 on the equator (512 px tiles). */
const METERS_AT_9 = 40075016.686 / (512 * 2 ** 9);
/** How far apart two passes `separation` meters apart are at zoom 9, px. */
export const passPixels = (separation: number, latitude: number) =>
  separation / (METERS_AT_9 * Math.cos((latitude * Math.PI) / 180));
/** The zooms at which the planner map works out how far apart passes are. */
const PASS_ZOOMS = Array.from({ length: 29 }, (_, i) => 4 + i / 2);
/**
 * A value by zoom from how far apart the passes of a road used both ways
 * are on screen (`s`, px, from the feature's `px9`), up to the line's width,
 * where they no longer cover each other (#467).
 */
function byPassPixels(
  value: (s: ExpressionSpecification) => ExpressionSpecification,
): ExpressionSpecification {
  return [
    'interpolate',
    ['linear'],
    ['zoom'],
    ...PASS_ZOOMS.flatMap((zoom) => [
      zoom,
      value([
        'min',
        PASS_LINE,
        ['*', ['coalesce', ['get', 'px9'], 0], 2 ** (zoom - 9)],
      ]),
    ]),
  ] as ExpressionSpecification;
}

export function setupRouteOverlays(
  map: PlannerMap,
  deps: {
    route: () => Route | null;
    /** Optional roads used both ways from route-marks, kept as a dependency. */
    repeats?: {
      of: (route: Route) => Range[];
      split: (ranges: Range[], repeated: Range[]) => Range[];
    };
    /** The recorded activity open in the activity view, if any. */
    activity?: () => Activity | null;
    /** Frames coordinates on the map, clear of the interface over it. */
    focus?: (coords: Coord[]) => void;
  },
) {
  /** The active coloring's marks on the map. */
  let marks: MapMarker[] = [];
  function drawMarks(coloring: Coloring | undefined, route: Route | null) {
    for (const mark of marks) mark.remove();
    marks = [];
    if (!coloring?.marks || !route || activity()) return;
    for (const { kind, coord, icon: name } of coloring.marks(route)) {
      const body = icon(name);
      body.classList.add('route-mark-icon');
      marks.push(
        map.marker(coord, {
          className: `route-mark route-coloring-${kind}`,
          html: body,
          size: [30, 30],
          anchor: [15, 15],
          z: 4,
        }),
      );
    }
  }
  // Above the route line, below marks and highlighted stretches.
  const setLines = map.overlay(COLORING_OVERLAY, RANK.coloring, () => [
    {
      id: COLORING_OVERLAY,
      type: 'line',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['get', 'color'],
        // Where both passes of a road cover each other on screen, each
        // colors the side of the line away from the other: half of it on
        // the same road, more as they part, and its whole line on its own
        // points once they no longer cover each other (#467).
        'line-width': byPassPixels((s) => [
          'case',
          ['get', 'repeated'],
          ['+', PASS_LINE / 2, ['/', s, 2]],
          PASS_LINE,
        ]),
        'line-offset': byPassPixels((s) => [
          'case',
          ['get', 'repeated'],
          [
            '*',
            ['coalesce', ['get', 'side'], 1],
            ['-', PASS_LINE / 4, ['/', s, 4]],
          ],
          0,
        ]),
        // Tunnels and ferries read without color too (#39).
        'line-dasharray': ['get', 'dash'],
      },
    },
  ]);
  const colorings: Coloring[] = [];
  let active = readPreference(PREFERENCE.routeColoring) ?? 'none';
  /**
   * The coloring of an open activity: not stored, it starts from the
   * planner's when that one colors activities too, and the planner's choice
   * is back once the activity closes.
   */
  let activityActive: string | null = null;
  const activity = () => deps.activity?.() ?? null;
  const chosen = () => (activity() ? (activityActive ?? 'none') : active);
  /**
   * Why a coloring cannot draw what is open now, or null. While an activity
   * is open, a coloring that cannot color it is left out of the menu
   * instead of listed with its reason.
   */
  const reason = (coloring: Coloring): string | null =>
    activity() && !coloring.activityRanges
      ? 'planner only'
      : coloring.unavailable();
  const menu = $('layers-menu');
  const group = document.createElement('div');
  group.className = 'coloring-group';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-labelledby', 'coloring-heading');
  const heading = document.createElement('p');
  heading.id = 'coloring-heading';
  heading.className = 'coloring-heading';
  heading.textContent = 'Route coloring';
  group.append(heading);
  menu.append(group);
  const notes = document.createElement('p');
  notes.className = 'coloring-notes';
  notes.setAttribute('aria-hidden', 'true');

  const legendBox = document.createElement('div');
  legendBox.className = 'route-legend map-control';
  legendBox.hidden = true;
  mapCorner(map, 'bottom-left').append(legendBox);
  // The legend wraps its items before reaching the credits button at the
  // bottom right: 10 px margins on both sides, the 44 px button and 10 px
  // between them.
  const fitLegend = () => {
    legendBox.style.maxWidth = `${Math.max(120, map.size().x - 74)}px`;
  };
  fitLegend();
  new ResizeObserver(() => {
    fitLegend();
    drawLegend();
  }).observe(map.container);
  /** The coloring whose legend shows, and whether its folded list is open. */
  let legendOf: Coloring | null = null,
    legendOpen = false;
  // A tap elsewhere or Escape folds an open list again.
  document.addEventListener('pointerdown', (event) => {
    if (legendOpen && !legendBox.contains(event.target as Node)) {
      legendOpen = false;
      drawLegend();
    }
  });
  legendBox.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && legendOpen) {
      legendOpen = false;
      drawLegend();
      legendBox
        .querySelector<HTMLButtonElement>('.route-legend-toggle')
        ?.focus();
    }
  });

  function option(id: string, label: string) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('role', 'menuitemradio');
    button.dataset.coloring = id;
    const name = document.createElement('span');
    name.textContent = label;
    const reason = document.createElement('small');
    reason.className = 'coloring-reason sr-only';
    button.append(name, reason);
    button.onclick = () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      // The activity view sends no request: activate loads planner data.
      if (!activity()) return choose(id);
      activityActive = id;
      refresh();
    };
    group.append(button);
  }
  option('none', 'None');

  function draw() {
    legendBox.hidden = true;
    const route = deps.route(),
      open = activity();
    const coloring = colorings.find((c) => c.id === chosen());
    // Null when nothing can be drawn; empty while its data still loads,
    // with the legend already shown.
    const slices =
      !coloring || reason(coloring)
        ? null
        : open
          ? sliceByRanges(open.segments, coloring.activityRanges!(open))
          : route && coloring.ranges
            ? sliceByRanges(
                route.segments,
                deps.repeats
                  ? deps.repeats.split(
                      coloring.ranges(route),
                      deps.repeats.of(route),
                    )
                  : coloring.ranges(route),
              )
            : null;
    if (!coloring || !slices) {
      setLines([]);
      drawMarks(undefined, null);
      legendOf = null;
      legendOpen = false;
      return;
    }
    const colors = new Map<string, string>(),
      dashes = new Map<string, number[]>();
    setLines(
      slices.map(({ kind, repeated, separation, side, coords }) => {
        if (!colors.has(kind)) {
          colors.set(kind, coloringColor(kind));
          dashes.set(kind, coloringDash(kind));
        }
        return lineFeature(coords, {
          kind,
          repeated,
          px9: repeated ? passPixels(separation ?? 0, coords[0][0]) : 0,
          side: side ?? 1,
          color: colors.get(kind),
          // In line widths: a half line on the same road keeps the full
          // line's dashes.
          dash:
            repeated && !separation
              ? dashes.get(kind)!.map((n) => n * 2)
              : dashes.get(kind),
        });
      }),
    );
    drawMarks(coloring, route);
    if (legendOf?.id !== coloring.id) legendOpen = false;
    legendOf = coloring;
    drawLegend();
  }

  /**
   * The legend of the coloring shown: its status while loading or failed,
   * a scale (grade), or its kinds on one line. Kinds that do not fit on one
   * line fold into a one-line summary (the coloring's icon, name and
   * total) that opens them as a list over the map: a legend never wraps.
   */
  function drawLegend() {
    const coloring = legendOf;
    if (!coloring) return;
    legendBox.classList.remove('route-legend-folded', 'route-legend-open');
    const status = coloring.legendStatus?.() ?? null;
    if (status) {
      const line = text('span', status.text, 'route-legend-status');
      const items: HTMLElement[] = [line];
      if (status.retry) {
        const retry = text('button', 'Try again', 'route-legend-retry');
        (retry as HTMLButtonElement).type = 'button';
        retry.onclick = status.retry;
        items.push(retry);
      }
      legendBox.classList.remove('route-legend-scale');
      legendBox.replaceChildren(...items);
      legendBox.setAttribute('aria-label', coloring.label);
      legendBox.hidden = false;
      return;
    }
    const swatch = (kind: string) => {
      const mark = document.createElement('i');
      mark.className = `route-legend-swatch route-coloring-${kind}`;
      mark.setAttribute('aria-hidden', 'true');
      return mark;
    };
    const kindIcon = (kind: string, name: IconName) => {
      const mark = icon(name);
      mark.classList.add('route-legend-icon', `route-coloring-${kind}`);
      return mark;
    };
    legendBox.classList.toggle('route-legend-scale', !!coloring.scale);
    if (coloring.scale) {
      const { start, end, unit, limits } = coloring.scale;
      const bar = document.createElement('span');
      bar.className = 'route-legend-bar';
      bar.append(...coloring.legend.map(({ kind }) => swatch(kind)));
      // Limits sit on the boundaries between swatches, by percentage of the
      // bar, each centred on its own tick.
      const ticks = document.createElement('span');
      ticks.className = 'route-legend-ticks';
      limits.forEach((limit, i) => {
        const tick = text('span', limit, 'route-legend-tick');
        tick.style.left = `${((i + 1) * 100) / coloring.legend.length}%`;
        ticks.append(tick);
      });
      const scale = document.createElement('span');
      scale.className = 'route-legend-scale-body';
      scale.setAttribute('aria-hidden', 'true');
      scale.append(
        icon(start),
        bar,
        end ? icon(end) : text('span', unit ?? '', 'route-legend-unit'),
        ticks,
      );
      // The full labels, one per class, for screen readers (translated like
      // any other text); the drawn scale is hidden from them.
      legendBox.replaceChildren(
        scale,
        ...coloring.legend.map(({ label }) => text('span', label, 'sr-only')),
      );
      legendBox.setAttribute('aria-label', coloring.label);
      legendBox.hidden = false;
      return;
    }
    // A kind with places to show is a button that frames them.
    const focus = !!coloring.legendFocus && !!deps.focus;
    const items = () =>
      coloring.legend.map(({ kind, label, icon: name }) => {
        const item = document.createElement(focus ? 'button' : 'span');
        item.className = 'route-legend-item';
        item.append(
          name ? kindIcon(kind, name) : swatch(kind),
          text('span', label),
        );
        const value = coloring.legendValue?.(kind);
        if (value) item.append(text('span', value, 'route-legend-value'));
        if (focus) {
          (item as HTMLButtonElement).type = 'button';
          item.classList.add('route-legend-focus');
          item.onclick = () => deps.focus!(coloring.legendFocus!(kind));
        }
        return item;
      });
    legendBox.setAttribute('aria-label', coloring.label);
    legendBox.replaceChildren(...items());
    legendBox.hidden = false;
    // Measured in the interface language: translation would widen it later.
    translateDocument(legendBox);
    if (legendBox.scrollWidth <= legendBox.clientWidth + 1) return;
    // Too wide for one line: the summary, and the list when open.
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'route-legend-toggle';
    toggle.setAttribute('aria-expanded', String(legendOpen));
    const own = icon(coloring.icon);
    own.classList.add('route-legend-icon');
    const total = coloring.legendTotal?.();
    const arrow = icon('chevron');
    arrow.classList.add('route-legend-arrow');
    toggle.append(
      own,
      text('span', coloring.label),
      ...(total ? [text('span', total, 'route-legend-value')] : []),
      arrow,
    );
    toggle.onclick = () => {
      legendOpen = !legendOpen;
      drawLegend();
      legendBox
        .querySelector<HTMLButtonElement>('.route-legend-toggle')
        ?.focus();
    };
    legendBox.classList.add('route-legend-folded');
    legendBox.classList.toggle('route-legend-open', legendOpen);
    legendBox.replaceChildren(...(legendOpen ? items() : []), toggle);
  }

  /** Chooses a planner coloring, as its Layers and analyses option does. */
  function choose(id: string) {
    active = id;
    writePreference(PREFERENCE.routeColoring, id);
    refresh();
    colorings.find((c) => c.id === id)?.activate?.();
  }

  function refresh() {
    group
      .querySelectorAll<HTMLButtonElement>('[data-coloring]')
      .forEach((button) => {
        const coloring = colorings.find(
          (c) => c.id === button.dataset.coloring,
        );
        const why = coloring ? reason(coloring) : null;
        // Activity-only colorings show only while an activity is open, and
        // an activity's menu lists only the colorings it can draw.
        button.hidden = !!coloring && (activity() ? !!why : !coloring.ranges);
        button.setAttribute(
          'aria-checked',
          String(button.dataset.coloring === chosen()),
        );
        button.setAttribute('aria-disabled', String(!!why));
        button.querySelector('.coloring-reason')!.textContent = why ?? '';
      });
    // Two columns with no empty slot: None spans the row only when the
    // other choices shown are an even number.
    const shown = group.querySelectorAll(
      '[data-coloring]:not([hidden]):not([data-coloring="none"])',
    ).length;
    group.classList.toggle('coloring-none-wide', shown % 2 === 0);
    // One row of choices (#308): why one is unavailable shows below them,
    // named, in English source text for the DOM translator.
    notes.replaceChildren(
      ...[...group.querySelectorAll<HTMLButtonElement>('[data-coloring]')]
        .filter((button) => !button.hidden)
        .flatMap((button) => {
          const why = button.querySelector('.coloring-reason')!.textContent;
          if (!why) return [];
          const line = document.createElement('span');
          const name = document.createElement('span');
          name.textContent = button.querySelector('span')!.textContent;
          const text = document.createElement('span');
          text.textContent = why;
          line.append(name, ': ', text);
          return [line];
        }),
    );
    group.append(notes);
    draw();
  }

  return {
    register(coloring: Coloring) {
      colorings.push(coloring);
      option(coloring.id, coloring.label);
      refresh();
      if (coloring.id === active) coloring.activate?.();
    },
    refresh,
    /**
     * An activity opened or closed: an opened one starts with the planner's
     * coloring when it colors activities too.
     */
    activityChanged() {
      const planner = colorings.find((c) => c.id === active);
      activityActive =
        activity() && planner?.activityRanges && !planner.unavailable()
          ? active
          : null;
      refresh();
    },
    /** The id of the planner's coloring ('none' when off). */
    active: () => active,
    choose,
  };
}
