import { activityColorings } from './activity-colorings';
import { DEFAULT_WEATHER_URL } from './open-meteo-budget';
import { activityProfile, type Activity } from './activity';
import {
  ATTENTION_KINDS,
  attentionRanges,
  attentionStretches,
  type AttentionKind,
} from './attention';
import type { AttentionSummary } from './attention-words';
import { avoidsUnpaved, type Coord, type Route, type State } from './core';
import {
  crossingRanges,
  crossings as findCrossings,
  crossingTotals,
  isStretch,
  type Crossing,
  type CrossingKind,
} from './crossings';
import { daylightOf } from './daylight';
import { darkTrip } from './daylight-ui';
import { departureOf } from './departure';
import { elevationStats, gradeRanges, trackElevations } from './elevation';
import { setupElevation } from './elevation-ui';
import type { IconName } from './icons';
import type { Arranger } from './map-arranger';
import type { PlannerMap } from './planner-map';
import { kindShare, type KindRange } from './road-attributes';
import { setupRoadAttributes } from './road-attributes-ui';
import { passesFor, setupRouteMarks, splitByRepeat } from './route-marks';
import { setupRouteOverlays } from './route-overlays';
import type { createRouteFit } from './route-fit';
import {
  SHOULDER_KINDS,
  shoulderLength,
  shoulderRanges,
  type ShoulderKind,
} from './shoulders';
import { SURFACE_KINDS, surfaceRanges, type SurfaceRange } from './surface';
import { indexTrack, pointAtDistance } from './track-position';
import { distanceUnits } from './unit-preferences';
import { distanceLabel, milepostLabel } from './units';

/** Icons of the crossings drawn on the route (#39). */
const CROSSING_ICONS: Record<CrossingKind, IconName> = {
  bridge: 'bridge',
  tunnel: 'tunnel',
  ferry: 'ferry',
  toll: 'toll',
  gate: 'gate',
  border: 'border',
};
/** Where each stretch is: its middle, or its place when it has no length. */
function stretchCoords(
  route: Route,
  list: { from: number; to: number }[],
): Coord[] {
  const index = indexTrack(route.segments);
  return list.flatMap((c) => {
    const point = pointAtDistance(index, (c.from + c.to) / 2);
    return point ? [point.coord] : [];
  });
}
/**
 * What the app knows along the route on screen: its elevation profile, the
 * attributes of its roads and the light, with the colorings that draw them,
 * their legend and the Attention summary made of them. Each is asked only on
 * the explicit choices docs/NETWORK.md lists.
 */
export function setupRouteAnalyses(
  map: PlannerMap,
  deps: {
    state: () => State;
    route: () => Route | null;
    speedKmh: () => number;
    locale: () => string;
    /** The recorded activity open in the activity view, if any. */
    activity: () => Activity | null;
    /** Recorded elevations for an imported route, if any. */
    recorded: (route: Route) => (number | null)[][] | undefined;
    /** Leaves the map in view, on phones, for what is about to show on it. */
    reveal: () => void;
    arranger: Arranger;
    /** Frames the route. */
    fit: () => void;
    /** Frames part of it, closer. */
    focus: ReturnType<typeof createRouteFit>['focus'];
    /** The profile, the ascent, its loading or the Attention changed. */
    onChange: () => void;
    /** What the printed route can include changed. */
    onPrintable: () => void;
  },
) {
  /** Show ascent was chosen in the summary: later routes show it too (#302). */
  let ascentShown = false;
  /** Shows a stretch of the route on the map, on phones over the panel too. */
  const focus = (coords: Coord[]) => {
    if (!coords.length) return;
    deps.reveal();
    deps.focus(coords);
  };
  const elevation = setupElevation(map, {
    state: deps.state,
    endpoint: () => DEFAULT_WEATHER_URL,
    recorded: deps.recorded,
    speed: deps.speedKmh,
    arranger: deps.arranger,
    focus,
    // The Grade coloring and Show ascent are explicit choices that need the
    // profile too; a recorded profile asks for nothing.
    wanted: () => {
      const route = deps.route();
      return (
        overlays.active() === 'grade' ||
        overlays.active() === 'attention' ||
        ascentShown ||
        (!!route && deps.recorded(route) !== undefined)
      );
    },
    onProfile: () => {
      overlays.refresh();
      deps.onChange();
      deps.onPrintable();
      // A terrain profile is levelled across tunnels and bridges.
      attributes.want();
    },
    structures: () => roadViews()?.structures ?? null,
    onStatus: () => {
      overlays.restate();
      deps.onChange();
    },
  });
  const attributes = setupRoadAttributes({
    state: deps.state,
    // The Surface, Crossings and Shoulder colorings, and a terrain profile
    // (levelled across tunnels and bridges), are the explicit choices that
    // need the road attributes, asked once for all.
    wanted: () => {
      const id = overlays.active();
      if (
        id === 'surface' ||
        id === 'crossings' ||
        id === 'shoulder' ||
        id === 'attention'
      )
        return id;
      return elevation.profile()?.source === 'terrain' ? 'elevation' : null;
    },
    onChange: () => {
      // A levelled profile changes the chart, the ascent and the Grade coloring.
      elevation.refresh();
      overlays.refresh();
      deps.onChange();
    },
    // The printed route shows no status of theirs: only new attributes (its
    // surface) rebuild its sheet.
    onLoaded: deps.onPrintable,
  });
  /** The surface, crossings and shoulders of the loaded attributes, made once each. */
  const attributeViews = new WeakMap<
    object,
    {
      surface: SurfaceRange[];
      shoulders: KindRange<ShoulderKind>[];
      crossings: Crossing[];
      structures: { from: number; to: number }[];
    }
  >();
  function roadViews() {
    const loaded = attributes.loaded();
    if (!loaded) return null;
    let views = attributeViews.get(loaded);
    if (!views) {
      const crossings = findCrossings(loaded.edges);
      views = {
        surface: surfaceRanges(loaded.edges, loaded.total),
        shoulders: shoulderRanges(loaded.edges, loaded.total),
        crossings,
        structures: crossings.filter(
          (c) => c.kind === 'tunnel' || c.kind === 'bridge',
        ),
      };
      attributeViews.set(loaded, views);
    }
    return views;
  }
  const surfaceOf = () => roadViews()?.surface ?? null;
  /**
   * The grade classes of the elevation profile shown, made once per profile and
   * shared by the Grade and Attention colorings (null while none is loaded).
   */
  const grades = new WeakMap<object, ReturnType<typeof gradeRanges>>();
  function gradesOf() {
    const loaded = elevation.profile();
    if (!loaded) return null;
    let ranges = grades.get(loaded.profile);
    if (!ranges) {
      ranges = gradeRanges(loaded.profile, loaded.source);
      grades.set(loaded.profile, ranges);
    }
    return ranges;
  }
  /** The light along a route at the departure, shared by Daylight and Attention. */
  function daylightRanges(route: Route) {
    const departure = departureTime();
    return Number.isFinite(departure)
      ? daylightOf(route, departure, deps.speedKmh()).ranges
      : null;
  }
  /** Both ends of each stretch of the route on screen. */
  const ends = (list: { from: number; to: number }[]): Coord[] => {
    const route = deps.route();
    return route
      ? stretchCoords(
          route,
          list.flatMap(({ from, to }) => [
            { from, to: from },
            { from: to, to },
          ]),
        )
      : [];
  };
  const crossingsOf = () => roadViews()?.crossings ?? null;
  const shouldersOf = () => roadViews()?.shoulders ?? null;
  const overlays = setupRouteOverlays(map, {
    route: deps.route,
    repeats: {
      of: passesFor,
      split: splitByRepeat,
    },
    activity: deps.activity,
    arranger: deps.arranger,
    // A legend item frames its places clear of the interface over the map.
    focus,
  });
  const marks = setupRouteMarks(map, {
    route: deps.route,
  });
  const departureTime = () =>
    departureOf(deps.state()) ? Date.parse(departureOf(deps.state())!) : NaN;
  overlays.register({
    id: 'grade',
    label: 'Grade',
    icon: 'slope-up',
    legend: [
      { kind: 'steep-down', label: 'Steep descent (8%+)' },
      { kind: 'down', label: 'Descent (3–8%)' },
      { kind: 'flat', label: 'Flat (under 3%)' },
      { kind: 'up', label: 'Climb (3–8%)' },
      { kind: 'steep-up', label: 'Steep climb (8%+)' },
    ],
    unavailable: () => null,
    // A compact color scale on the map; the ranges above are read out in full.
    scale: {
      start: 'slope-down',
      end: 'slope-up',
      limits: ['−8%', '−3%', '+3%', '+8%'],
    },
    // Drawn once the elevation profile arrives (requested on this choice).
    ranges: () => gradesOf() ?? [],
    // An activity's own recorded altitude, with no request.
    activityRanges: (activity) =>
      gradeRanges(activityProfile(activity), 'recorded'),
    activate: () => elevation.want(),
    // The scale alone would be one with no color on the route. An activity has
    // its own altitude, with nothing to wait for.
    legendStatus: () => (deps.activity() ? null : elevation.status()),
  });
  overlays.register({
    id: 'surface',
    label: 'Surface',
    icon: 'surface',
    // Paved and unpaved; Unknown only when the route has unmatched stretches.
    get legend() {
      const present = new Set(surfaceOf()?.map((r) => r.kind));
      return SURFACE_KINDS.filter(
        ({ kind }) => kind !== 'unknown' || present.has(kind),
      );
    },
    unavailable: () => null,
    // Drawn once the road attributes arrive (requested on this choice).
    ranges: () => surfaceOf() ?? [],
    activate: () => attributes.want(),
    legendValue: (kind) => {
      const ranges = surfaceOf();
      return ranges ? kindShare(ranges, kind) : null;
    },
    legendStatus: () => attributes.status(),
  });
  overlays.register({
    id: 'daylight',
    label: 'Daylight',
    icon: 'sunset',
    legend: [
      { kind: 'day', label: 'Day' },
      { kind: 'twilight', label: 'Twilight' },
      { kind: 'night', label: 'Dark' },
    ],
    unavailable: () =>
      Number.isFinite(departureTime()) ? null : 'Choose a departure date',
    ranges: (route) => daylightRanges(route) ?? [],
  });
  overlays.register({
    id: 'crossings',
    label: 'Crossings',
    icon: 'crossings',
    // Only the kinds the route has, with their count, length and icon.
    get legend() {
      return crossingTotals(crossingsOf() ?? []).map(({ kind, label }) => ({
        kind,
        label,
        icon: CROSSING_ICONS[kind],
      }));
    },
    unavailable: () => null,
    ranges: () => {
      const loaded = attributes.loaded();
      return loaded ? crossingRanges(crossingsOf() ?? [], loaded.total) : [];
    },
    activate: () => attributes.want(),
    legendValue: (kind) => {
      const total = crossingTotals(crossingsOf() ?? []).find(
        (t) => t.kind === kind,
      );
      if (!total) return null;
      const locale = deps.locale();
      return isStretch(total.kind)
        ? `${total.count} · ${distanceLabel(total.length, distanceUnits(), locale)}`
        : String(total.count);
    },
    // The folded legend's total: how many crossings the route has.
    legendTotal: () => {
      const count = crossingsOf()?.length ?? 0;
      return count ? String(count) : null;
    },
    legendStatus: () =>
      attributes.status() ??
      (crossingsOf()?.length === 0
        ? { text: 'No crossing mapped on this route.' }
        : null),
    // Both ends of each stretch, so the whole bridge or tunnel is in view.
    legendFocus: (kind) =>
      ends((crossingsOf() ?? []).filter((c) => c.kind === kind)),
    marks: (route) =>
      (crossingsOf() ?? [])
        .filter((c) => c.kind !== 'bridge')
        .map((c) => ({
          kind: c.kind,
          icon: CROSSING_ICONS[c.kind],
          coord: stretchCoords(route, [c])[0],
          distance: milepostLabel(c.from, distanceUnits(), deps.locale()),
        }))
        .filter((m) => !!m.coord),
  });
  overlays.register({
    id: 'shoulder',
    label: 'Shoulder',
    icon: 'shoulder',
    legend: SHOULDER_KINDS,
    unavailable: () => null,
    // Drawn once the road attributes arrive (requested on this choice).
    ranges: () => shouldersOf() ?? [],
    activate: () => attributes.want(),
    legendValue: (kind) => {
      const ranges = shouldersOf();
      return ranges ? kindShare(ranges, kind) : null;
    },
    // Valhalla cannot tell a road without a shoulder from an unmapped one:
    // a route with none mapped says so rather than showing "not mapped" alone.
    legendStatus: () =>
      attributes.status() ??
      (shouldersOf() && !shoulderLength(shouldersOf()!)
        ? { text: 'No shoulder mapped on this route.' }
        : null),
  });
  /**
   * Attention (#43): a summary of the Grade, Surface and Daylight colorings,
   * read from the ranges they already have (the same elevation profile, road
   * attributes and daylight, from the same requests and caches); choosing it
   * asks for the profile and the attributes as those colorings do. Made again
   * only when one of them changes.
   */
  let attention: {
    sources: unknown[];
    stretches: Record<AttentionKind, { from: number; to: number }[]>;
  } | null = null;
  function stretchesOf(route: Route) {
    const grade = gradesOf(),
      surface = surfaceOf(),
      daylight = daylightRanges(route);
    const sources = [route, grade, surface, daylight];
    if (
      !attention ||
      sources.some((value, i) => value !== attention!.sources[i])
    )
      attention = {
        sources,
        stretches: attentionStretches({ grade, surface, daylight }),
      };
    return attention.stretches;
  }
  /** The Attention stretches of the route on screen, if there is one. */
  const stretches = () => {
    const route = deps.route();
    return route && stretchesOf(route);
  };
  overlays.register({
    id: 'attention',
    label: 'Attention',
    icon: 'alert',
    // Only the kinds the route has, with how many stretches and their length.
    get legend() {
      const found = stretches();
      return ATTENTION_KINDS.filter(({ kind }) => found?.[kind].length);
    },
    unavailable: () => null,
    ranges: (route) =>
      attentionRanges(stretchesOf(route), indexTrack(route.segments).total),
    activate: () => {
      elevation.want();
      attributes.want();
    },
    legendValue: (kind) => {
      const list = stretches()?.[kind as AttentionKind];
      if (!list?.length) return null;
      const length = list.reduce((n, r) => n + r.to - r.from, 0);
      return `${list.length} · ${distanceLabel(length, distanceUnits(), deps.locale())}`;
    },
    legendTotal: () => {
      const found = stretches();
      const count = found
        ? Object.values(found).reduce((n, list) => n + list.length, 0)
        : 0;
      return count ? String(count) : null;
    },
    legendStatus: () => {
      const status = attributes.status();
      if (status) return status;
      if (elevation.loading())
        return {
          text: 'Loading elevation…',
          saidElsewhere: !!elevation.status()?.saidElsewhere,
        };
      if (!elevation.profile())
        return { text: 'Grades not checked: elevation unavailable.' };
      if (!attributes.loaded()) return null;
      const found = stretches();
      return found && !Object.values(found).some((list) => list.length)
        ? { text: 'No steep, unpaved or dark stretch on this route.' }
        : null;
    },
    // Both ends of each stretch, so the whole of it is in view.
    legendFocus: (kind) => ends(stretches()?.[kind as AttentionKind] ?? []),
  });
  for (const coloring of activityColorings({
    activity: deps.activity,
    locale: deps.locale,
  }))
    overlays.register(coloring);
  /** A route's Attention stretches, and whether grades and surface are loaded. */
  const attentionOf = (route: Route) => ({
    stretches: stretchesOf(route),
    grades: !!gradesOf(),
    surface: !!surfaceOf(),
  });
  /** Whether a file of the route carries elevation: recorded or loaded. */
  const exportsElevation = (route: Route) =>
    deps.recorded(route) !== undefined ||
    elevation.profile()?.source === 'terrain';
  return {
    elevation,
    attributes,
    overlays,
    marks,
    surfaceOf,
    shouldersOf,
    crossingsOf,
    stretchesOf,
    departureTime,
    exportsElevation,
    /**
     * Elevation of every track point for the exports, from what the page
     * already has: recorded in the imported file, else the profile Elevation
     * loaded for this route. Never a request (#290).
     */
    exportElevations(route: Route) {
      const recorded = deps.recorded(route);
      if (recorded) return recorded;
      const loaded = elevation.profile();
      return loaded?.source === 'terrain'
        ? trackElevations(route.segments, loaded.profile)
        : undefined;
    },
    /** Meters climbed, null until the profile is asked for and known. */
    ascent(): number | null {
      const loaded = elevation.profile();
      return loaded
        ? (elevationStats(loaded.profile, loaded.source)?.ascent ?? null)
        : null;
    },
    attentionOf,
    /** What the Attention row says of the route on screen; null: no row. */
    attentionRow(): AttentionSummary | null {
      const route = deps.route(),
        state = deps.state();
      return route
        ? {
            ...attentionOf(route),
            dark: darkTrip(state, route, deps.speedKmh()),
            daylight: Number.isFinite(departureTime()),
            mayBeUnpaved:
              avoidsUnpaved(state) && route.provider.startsWith('OSRM'),
          }
        : null;
    },
    /** Follows the route on screen (null: none, or one being edited). */
    show(route: Route | null) {
      elevation.setRoute(route);
      attributes.setRoute(route);
      overlays.refresh();
      marks.refresh();
      deps.onChange();
    },
    /** Show ascent: the explicit choice that loads the profile. */
    showAscent() {
      ascentShown = true;
      elevation.want();
      deps.onChange();
    },
    /** Shows a coloring with the route in view, clear of the sheet. */
    showColoring(id: string) {
      overlays.choose(id);
      deps.reveal();
      if (deps.route()) deps.fit();
    },
  };
}
