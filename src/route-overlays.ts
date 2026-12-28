import type { ExpressionSpecification } from 'maplibre-gl';
import type { Activity } from './activity';
import type { Coord, Route } from './core';
import { byId as $, classVariable, text } from './dom';
import { liveRegion } from './live-region';
import { mapCorner } from './map-corner';
import type { MapMarker, PlannerMap } from './planner-map';
import { lineFeature, RANK } from './map-features';
import { sliceByRanges, type Range } from './route-slices';
import { translateDocument } from './i18n';
import { icon, type IconName } from './icons';
import { PREFERENCE, readPreference, writePreference } from './preferences';

/**
 * Route coloring: one active coloring of the route line at a time, chosen in
 * Layers and analyses, with a legend. Visual only: the route, links and GPX are
 * untouched. Each coloring provides along-track ranges with a kind.
 */

/** What a legend says while its coloring is not drawn. */
export interface LegendStatus {
  /** English source text. */
  text: string;
  /** It failed: Try again shows, and asks once more. */
  retry?: () => void;
  /** The seconds of a wait already said go by: they are not said. */
  counting?: boolean;
  /** Another live region that shows now says the same. */
  saidElsewhere?: boolean;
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
  legendStatus?(): LegendStatus | null;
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
  const corner = mapCorner(map, 'bottom-left');
  corner.append(legendBox);
  // The legend wraps its items before reaching the credits button at the
  // bottom right: the 44 px button, 10 px between them, and what each corner
  // keeps from the map's edges (10 px, a notch's safe areas and, held
  // sideways, the open panel).
  const fitLegend = () => {
    const right = getComputedStyle(mapCorner(map, 'top-right')).right;
    const room = map.size().x - corner.offsetLeft - parseFloat(right) - 54;
    const width = `${Math.max(120, room)}px`;
    if (legendBox.style.maxWidth === width) return;
    legendBox.style.maxWidth = width;
    drawLegend();
  };
  new ResizeObserver(fitLegend).observe(map.container);
  // The panel opened or closed.
  new MutationObserver(fitLegend).observe(document.body, {
    attributes: true,
    attributeFilter: ['class'],
  });
  /** Says what the legend does: an open panel hides it on upright phones. */
  const live = liveRegion(map.container);
  /** The coloring last spoken of, its status then, what was said of it and
   * whether that counts down. */
  let spoken: {
    id?: string;
    status?: string;
    words: string;
    counting?: boolean | undefined;
  } = { words: '' };
  function speakLegend() {
    live.say(() => {
      // An activity has nothing to wait for: the route's legend goes on from
      // where it was once the activity closes.
      if (activity()) return spoken;
      if (!legendOf) return (spoken = { words: '' });
      const { id, label } = legendOf;
      const status = legendOf.legendStatus?.() ?? null;
      const same = id === spoken.id;
      let { words } = spoken;
      if (status) {
        if (!same || status.text !== spoken.status)
          words = status.saidElsewhere ? '' : status.text;
      } else if (!same) words = '';
      // What it waited for came, and its colors show.
      else if (spoken.status) words = `${label} loaded.`;
      const counting = status?.counting;
      return (spoken = {
        id,
        words,
        counting,
        ...(status && { status: status.text }),
      });
    });
  }
  /** The coloring whose legend shows, and whether its folded list is open. */
  let legendOf: Coloring | null = null,
    legendOpen = false,
    shownStatus: string | undefined;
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
      speakLegend();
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
    speakLegend();
  }

  /**
   * The legend of the coloring shown: its status while loading or failed,
   * a scale (grade), or its kinds on one line. Kinds that do not fit on one
   * line fold into a one-line summary (the coloring's icon, name and
   * total) that opens them as a list over the map: only there may a kind's value
   * go under its name, where both do not fit.
   */
  function drawLegend() {
    const coloring = legendOf;
    if (!coloring) return;
    legendBox.classList.remove('route-legend-folded', 'route-legend-open');
    const status = coloring.legendStatus?.() ?? null;
    shownStatus = status?.text;
    if (status) {
      const line = text('span', status.text, 'route-legend-status');
      const items: HTMLElement[] = [line];
      const { retry: again } = status;
      if (again) {
        const retry = text('button', 'Try again', 'route-legend-retry');
        (retry as HTMLButtonElement).type = 'button';
        retry.onclick = () => {
          live.clear();
          again();
        };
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
        const words = text('span', '', 'route-legend-words');
        words.append(text('span', label));
        const value = coloring.legendValue?.(kind);
        if (value) words.append(text('span', value, 'route-legend-value'));
        item.append(name ? kindIcon(kind, name) : swatch(kind), words);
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
    // By the last kind's own edge: a scroll width is rounded to whole pixels.
    const edge = (part: Element) => part.getBoundingClientRect().right;
    const last = legendBox.lastElementChild;
    if (!last || edge(last) <= edge(legendBox)) return;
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
    /** The status of the legend shown may have changed, and no range. */
    restate() {
      if (!legendOf || legendOf.legendStatus?.()?.text === shownStatus) return;
      drawLegend();
      speakLegend();
    },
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
