import { departureOf } from './departure';
import { RoutingCache } from './routing-cache';
import { setupWeather } from './weather-ui';
import { darkTrip } from './daylight-ui';
import { renderAttentionRow, setupAttentionRow } from './attention-ui';
import {
  markDirectionsChecked,
  updateSavedSteps,
  type SavedRoute,
} from './saved-routes';
import { missingDirections, sameRoad } from './directions';
import {
  indexTrack,
  legDistances,
  legPositions,
  pointAtDistance,
} from './track-position';
import {
  speedToKmh,
  speedFromKmh,
  speedInputBounds,
  snapSpeed,
  speedNotches,
  convertSpeedUnits,
  storedSpeedKmh,
  rememberSpeedKmh,
} from './travel-time';
import {
  distanceLabel,
  milepostLabel,
  shortDistanceLabel,
  stepDistanceLabel,
  withUnit,
} from './units';
import { UndoHistory } from './history';
import {
  getLanguage,
  isLanguage,
  observeTranslations,
  preferredLanguage,
  rememberLanguage,
  setLanguage,
  t,
  type Language,
} from './i18n';
import { languageQuery } from './seo';
import {
  markHomeScreenApp,
  onlineAttempt,
  removeServiceWorker,
  watchConnection,
} from './offline';
import './style.css';
import {
  defaults,
  avoidsUnpaved,
  addressHash,
  decodeState,
  filename,
  generateGpx,
  highways,
  importParsed,
  readTrackFile,
  localSections,
  meters,
  namedEnds,
  parseCoordinates,
  trackStops,
  validateState,
  type Coord,
  type ParsedTrack,
  type Point,
  type Route,
  type State,
  MAX_POINTS,
  MAX_SHARED_LINK,
  type LeftWaypoints,
} from './core';
import {
  allowingUnpaved,
  calculate,
  isDetour,
  mayDetour,
  unpavedRoute,
} from './routing';
import { osrmMatch } from './route-match';
import {
  defaultPhotonUrl,
  placeName,
  searchAddress,
  shortName,
} from './search';
import { ROAD_DATA_LIMIT } from './valhalla-trace';
import {
  isImportedRoute,
  legsAt,
  rememberLegs,
  routeKeepingLegs,
} from './track-legs';
import {
  exportFile,
  FIT_DOWNLOAD,
  FIT_TYPES,
  GPX_DOWNLOAD,
  GPX_TYPES,
  sharesFirst,
  TCX_DOWNLOAD,
  TCX_TYPES,
} from './share-file';
import { notify, say } from './snackbar';
import { setupSync } from './sync';
import { courseCues, generateFit, generateTcx } from './course-export';
import { setupPointMenu } from './point-menu';
import { navigationSwitches } from './navigation-settings';
import { resumableNavigation } from './navigation-resume';
import { setupElevation } from './elevation-ui';
import { setupRoadAttributes } from './road-attributes-ui';
import { SURFACE_KINDS, surfaceRanges, type SurfaceRange } from './surface';
import {
  SHOULDER_KINDS,
  shoulderLength,
  shoulderRanges,
  type ShoulderKind,
} from './shoulders';
import { kindShare, type KindRange } from './road-attributes';
import {
  crossingRanges,
  crossings as findCrossings,
  crossingTotals,
  isStretch,
  type Crossing,
  type CrossingKind,
} from './crossings';
import { elevationStats, gradeRanges, trackElevations } from './elevation';
import { setupRouteOverlays } from './route-overlays';
import { passesFor, setupRouteMarks, splitByRepeat } from './route-marks';
import {
  highlightLayers,
  lineFeature,
  PlannerMap,
  RANK,
  type MapMarker,
} from './planner-map';
import { createRouteFit } from './route-fit';
import { setupLibrary } from './library-ui';
import {
  itineraryList,
  showAscent,
  summaryStats,
  tripLine,
  renderDetourAlert,
  renderFerryAlert,
  setupDetourAlert,
  setupFerryAlert,
} from './summary-ui';
import { checkTrack, type TrackCheck } from './track-check';
import { daylightOf } from './daylight';
import {
  ATTENTION_KINDS,
  attentionRanges,
  attentionStretches,
  type AttentionKind,
} from './attention';
import { addressAutocomplete, placeOption } from './autocomplete';
import { setupMapView } from './map-view';
import { defaultView } from './default-view';
import { routeLineColor, setupMapLayers } from './map-layers';
import { moveItem, setupPointOrder } from './point-order';
import { gpsPoint, getPosition, locationError, positionView } from './location';
import {
  createCrosshair,
  createLoupe,
  placementMode,
  rememberPlacementMode,
  type PlacementMode,
} from './point-placement';
import { setupMapControls } from './map-controls';
import {
  areaChanges,
  currentArea,
  holdPlace,
  rememberedArea,
  setupAreas,
  type AreaChange,
  showArea,
} from './app-areas';
import { acceptArea } from './area-return';
import { setupPages } from './app-pages';
import { linkPages } from './page-links';
import {
  compactLayout,
  exportFormat,
  setupPanel,
  sheetCoversMap,
} from './panel';
import { setupRouteTabs } from './route-tabs';
import { stopTapHoldLoupe } from './tap-hold';
import { keepPageScale } from './page-zoom';
import { setupRouteDrag } from './route-drag';
import { createPointPopup, createTrash, pointRole } from './point-removal';
import { activityOf, activityProfile, type Activity } from './activity';
import { setupActivityView } from './activity-ui';
import {
  pointsRange,
  startAnalytics,
  track,
  trackLanguage,
  trackPreference,
} from './analytics';
import { activityColorings } from './activity-colorings';
import { icon, iconControl, type IconName } from './icons';
import { coordText, FAVORITE_ICONS } from './favorite-dialog';
import { byId as $, measureApart, optionalById, text, whenIdle } from './dom';
import { setupServices } from './services-ui';
import { mapServiceUrl } from './basemap';
import { DEFAULT_WEATHER_URL } from './weather';
import {
  chosenDistanceUnits,
  chosenTemperatureUnits,
  detectedUnits,
  distanceUnits,
  rememberDistanceUnits,
  rememberTemperatureUnits,
  type DistanceChoice,
  type TemperatureChoice,
} from './unit-preferences';
let state: State = defaults(),
  selected = 0,
  // A point chosen in the list (its number or field) for the next map click
  // (#295): with every point set, a click elsewhere on the map moves nothing.
  placing = false,
  // The last calculation failed: Calculate route offers Try again (#296).
  routeFailed = false,
  current: Route | null = null,
  revision = 0,
  // The route a load asked to frame; edits keep the user's view (#117).
  fitRevision = -1,
  // Whether this page has shown a route: the first one is framed.
  routeSeen = false,
  timer: ReturnType<typeof setTimeout>;
/** The interface language as a locale, for numbers, dates and speech. */
const pageLocale = () => (state.language === 'pt' ? 'pt-BR' : 'en');
/** Counts status messages, so background work can tell it was superseded. */
let statusCount = 0;
/**
 * The empty planner's prompt: the sheet's header shows it, and the panel's
 * status row leaves it out while the start options show (#306).
 */
const EMPTY_PROMPT = 'Set your start and destination.';
/**
 * Shows `message` in the status line, which screen readers say as it
 * changes; `announce` false shows it unsaid, when a snackbar already says
 * the notice, so it is said once. Returns what takes it back to Route ready,
 * unsaid, while nothing newer has replaced it: for a later outcome of the
 * same action on the route on screen.
 */
function status(message: string, error = false, announce = true) {
  const mine = ++statusCount;
  $('status').setAttribute('aria-live', announce ? 'polite' : 'off');
  $('status').textContent = message;
  $('status').classList.toggle('error', error);
  $('status').toggleAttribute('data-empty-prompt', message === EMPTY_PROMPT);
  // Route ready is said to screen readers; the route on screen shows it.
  $('status').toggleAttribute('data-quiet', message === 'Route ready.');
  return () => {
    if (statusCount === mine) status('Route ready.', false, false);
  };
}
/**
 * Edit lock, kept in page memory only. Every route edit entry point checks
 * `editBlocked()`; viewing, export and sharing stay available.
 */
let locked = false;
/** The open activity's track, set once the activity view exists (#156). */
let activityCoords = (): Coord[] | null => null;
/** The open recorded activity, once the activity view exists. */
let openActivity = (): Activity | null => null;
function editBlocked(): boolean {
  // An open activity leaves the planned route as it is (#156).
  if (activityCoords()) return true;
  if (!locked) return false;
  status('Route locked. Unlock editing to change it.', true);
  return true;
}
/**
 * The app chooses its servers: those named by a link, a saved route or a
 * backup from when they were a setting are never asked.
 */
function withOwnServers(next: State): State {
  const { osrm, valhalla, nominatim } = defaults();
  return { ...next, osrm, valhalla, nominatim };
}
// `?lang=` names the page's language (one indexable URL per language); it
// wins over the language in a route link and the device preference.
const linkedLanguage = new URLSearchParams(location.search).get('lang');
try {
  state = withOwnServers(decodeState(location.hash));
} catch {
  status('This route link is invalid. Start a new route below.', true);
}
/** Language is a preference, not a route edit, so undo never reverts it. */
const routeSnapshot = (s: State): State => {
  const snapshot = { ...s };
  delete snapshot.language;
  return snapshot;
};
/** Each undo step keeps the route shown for it, so undoing restores that exact geometry. */
const undoHistory = new UndoHistory<State, Route>(routeSnapshot(state));
let drafts = new WeakMap<Point, string>();
const dirty = new Set<Point>();
const lookupVersions = new WeakMap<Point, number>();
const routingCache = new RoutingCache();
/** The last displayed imported track and the points it was shown for. */
let trackBase: { route: Route; points: Coord[] } | null = null;
let autocompleteCleanups: (() => void)[] = [];
const localView = defaultView(
  Intl.DateTimeFormat().resolvedOptions().timeZone,
  navigator.languages,
);
const map = new PlannerMap($('map'), localView.center, localView.zoom);
if (import.meta.env.DEV)
  (window as unknown as { plannerMap: PlannerMap }).plannerMap = map;
// Touch devices that can share files export through the share sheet, with a
// named file (see src/share-file.ts): the route file's action and the saved
// routes share. Elsewhere they download, with Share beside the route file's
// download where files can be shared.
const shareExports = sharesFirst();
const library = setupLibrary({
  state: () => state,
  route: () => current,
  pending: () => dirty.size > 0,
  locked: () => locked,
  editBlocked,
  status,
  open: openSavedRoute,
  pointValue: (point) => pointValue(point),
  rename: (name) => {
    showRouteName(name);
    renameRoute();
  },
  undoMark: () => undoHistory.mark,
  map,
  photonUrl: () => defaultPhotonUrl,
  shareExports,
});
/** Route point markers on the map. */
let markers: MapMarker[] = [];
/**
 * What checking an imported track against the roads found, per route shown:
 * the track aligned to the roads (with the recording it replaced) and the
 * stretches it cannot follow exactly
 * (highlighted on the map, listed in the summary). Page memory only.
 */
const trackChecks = new WeakMap<
  Route,
  TrackCheck & { raw?: { route: Route; points: Point[] } }
>();
let checkRevision = 0;
/**
 * Requests on the routing queue for one route on screen (its track check,
 * its directions or step refresh, its detour comparison): cancelled once
 * that route is no longer the one shown, at a new revision or when another
 * route shows, so a stuck request never holds the queue. Their own checks
 * still drop late answers. Each is listed only while it is under way.
 */
const routeWork = new Map<AbortController, Route>();
/**
 * Runs `work` for `route` with a signal that `cancelRouteWork` aborts, and
 * lists it until it settles (answered, failed or cancelled).
 */
async function routeTask<T>(
  route: Route,
  work: (signal: AbortSignal) => Promise<T>,
  controller = new AbortController(),
): Promise<T> {
  routeWork.set(controller, route);
  try {
    return await work(controller.signal);
  } finally {
    routeWork.delete(controller);
  }
}
/** Cancels the requests of every route but `shown`. */
function cancelRouteWork(shown?: Route) {
  for (const [controller, route] of routeWork)
    if (route !== shown) {
      controller.abort();
      routeWork.delete(controller);
    }
}
/** The track check under way, cancelled by the next one or Keep the recorded track. */
let checkAbort = new AbortController();
/** Starts a new track check, ending the one under way: its token and controller. */
function newCheck(): { token: number; controller: AbortController } {
  checkAbort.abort();
  checkAbort = new AbortController();
  return { token: ++checkRevision, controller: checkAbort };
}
const setOffTrack = map.overlay('rg-unfollowable', RANK.highlight, () =>
  highlightLayers('rg-unfollowable-line'),
);
/** The route line: a white casing under the route color, per base map. */
const setRouteLine = map.overlay('rg-route', RANK.route, () => [
  {
    id: 'rg-route-casing',
    type: 'line',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': '#fff',
      'line-opacity': 0.95,
      'line-width': 8,
    },
  },
  {
    id: 'rg-route-line',
    type: 'line',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': routeLineColor(),
      'line-width': 4,
    },
  },
]);
const line = { clearLayers: () => setRouteLine([]) };
// Moving a point precisely under the finger (Settings): a loupe while a
// marker is dragged by touch, or a fixed marker over a panning map.
const loupe = createLoupe(map);
const crosshair = createCrosshair(map);
/** The point being placed with the crosshair, drawn by it, not as a marker. */
let adjusting: Point | null = null;
/** A stop from the route line being placed with the crosshair (#285). */
let inserting = false;
// Removing a point from the map (#285): the trash zone while a marker is
// dragged and the popup of a tapped marker.
const trash = createTrash(map);
const pointPopup = createPointPopup(map);
let touchDrag = false;
/** A finger or the mouse is down on the map. */
let pressing = false;
map.container.addEventListener(
  'pointerdown',
  (event) => {
    touchDrag = event.pointerType !== 'mouse';
    pressing = true;
  },
  { capture: true, passive: true },
);
for (const end of ['pointerup', 'pointercancel'])
  window.addEventListener(end, () => (pressing = false), { capture: true });
/**
 * Places `point` with the crosshair: from its marker (Settings) or from Choose
 * on map in its field, which starts at the map center when the point is empty.
 */
function adjustPoint(point: Point, fromField = false) {
  const i = state.points.indexOf(point);
  const start: Coord | null =
    point.coord && !dirty.has(point)
      ? point.coord
      : fromField
        ? map.getCenter()
        : null;
  if (i < 0 || !start || editBlocked()) return;
  if (!$('route-panel').hidden && compactLayout()) $('panel-toggle').click();
  adjusting = point;
  renderMarkers();
  crosshair.start(start, i + 1, (coord) => {
    adjusting = null;
    const index = state.points.indexOf(point);
    if (coord && index >= 0 && !editBlocked()) {
      selected = index;
      setPoint(point, index, coord);
    } else renderMarkers();
  });
}
/**
 * My location in a point's field: one position on this explicit choice,
 * at full precision, never stored apart from the
 * route point it sets.
 */
function useMyLocation(point: Point) {
  if (editBlocked()) return;
  // The field whose menu asked: Dismiss puts the focus back there.
  const field = () =>
    document.getElementById(`location-${state.points.indexOf(point)}`) ??
    undefined;
  const failed = (code: number) =>
    notify({ kind: 'error', message: locationError(code), from: field() });
  if (!navigator.geolocation || !window.isSecureContext) {
    failed(2);
    return;
  }
  // Progress shows in the status line while any field is finding; a
  // failure is a notice, and once the last search has ended, the line goes
  // back to what it said before the first, unsaid.
  if (!locating.searches)
    locating.was = {
      text: $('status').textContent ?? '',
      error: $('status').classList.contains('error'),
    };
  locating.searches++;
  status('Finding your location…');
  locating.finding = statusCount;
  const before = revision;
  const ended = () => {
    locating.searches--;
    if (!locating.searches && statusCount === locating.finding)
      status(locating.was.text, locating.was.error, false);
  };
  getPosition()
    .then((position) => {
      ended();
      const index = state.points.indexOf(point);
      // A later edit wins over a late position.
      if (index < 0 || revision !== before || editBlocked()) return;
      const coord = gpsPoint(positionView(position).center);
      setPoint(point, index, coord, pointLabel(index));
      map.panTo(coord);
    })
    .catch((error: unknown) => {
      ended();
      if (revision !== before) return;
      failed((error as { code?: number }).code ?? 2);
    });
}
/**
 * The searches of My location under way, in any field, and what the status
 * line said before the first: it shows Finding your location until the
 * last one ends.
 */
const locating = {
  searches: 0,
  finding: 0,
  was: { text: '', error: false },
};
/** Distance shown beside a suggestion: from the point before it, or after. */
function suggestionDistance(point: Point, coord: Coord): string | null {
  const i = state.points.indexOf(point);
  const known = (p: Point | undefined) =>
    p && p !== point && p.coord && !dirty.has(p) ? p.coord : null;
  let reference: Coord | null = null;
  for (let j = i - 1; j >= 0 && !reference; j--)
    reference = known(state.points[j]);
  for (let j = i + 1; j < state.points.length && !reference; j++)
    reference = known(state.points[j]);
  return reference
    ? stepDistanceLabel(meters(reference, coord), distanceUnits(), pageLocale())
    : null;
}
// Maneuver chosen in the itinerary, shown until the next map click or route.
let maneuver: MapMarker | null = null;
const maneuverLayer = {
  clearLayers() {
    maneuver?.remove();
    maneuver = null;
  },
};
map.on('click', (event: { originalEvent: Event }) => {
  maneuverLayer.clearLayers();
  // A tap on a marker opens its popup; any other tap on the map closes it.
  if (!(event.originalEvent.target as Element).closest('.maplibregl-marker'))
    pointPopup.close();
});
function showManeuver(coord: Coord) {
  if (!$('route-panel').hidden && compactLayout()) $('panel-toggle').click();
  map.stop();
  map.setView(coord, Math.max(map.getZoom(), 16));
  maneuverLayer.clearLayers();
  maneuver = map.marker(coord, {
    className: 'maneuver-marker',
    size: [24, 24],
    anchor: [12, 12],
    z: 3,
  });
}
/** The traveler's average speed (km/h): a device preference, changed only by the user. */
let speedKmh = storedSpeedKmh(distanceUnits());
/** Distance units the speed was last shown in, for converting it on a change. */
let previousUnits = distanceUnits();
/** What the print sheet can include changed: it builds again (#25). */
let refreshPrint = () => undefined as void;
const weather = setupWeather(
  map,
  () => state,
  () => current,
  syncUrl,
  () => speedKmh,
  () => refreshPrint(),
);
/** Recorded `<ele>` of imported GPX routes, in page memory only. */
const recordedElevation = new WeakMap<Route, (number | null)[][]>();
const elevation = setupElevation(map, {
  state: () => state,
  endpoint: () => weather.endpoint(),
  recorded: (route) => recordedElevation.get(route),
  speed: () => speedKmh,
  // The Grade coloring and Show ascent are explicit choices that need the
  // profile too; a recorded profile asks for nothing.
  wanted: () =>
    overlays.active() === 'grade' ||
    overlays.active() === 'attention' ||
    ascentShown ||
    (!!current && recordedElevation.has(current)),
  onProfile: () => {
    overlays.refresh();
    refreshAttention();
    refreshExportElevation();
    refreshAscent();
    refreshPrint();
    // A terrain profile is levelled across tunnels and bridges.
    attributes.want();
  },
  structures: () => roadViews()?.structures ?? null,
  onStatus: () => refreshAscent(),
});
/** Show ascent was chosen in the summary: later routes show it too (#302). */
let ascentShown = false;
/** The summary's Ascent, from the profile when it is known. */
function refreshAscent() {
  const cell = optionalById('summary-ascent');
  if (!cell) return;
  const loaded = elevation.profile();
  showAscent(
    cell,
    loaded
      ? (elevationStats(loaded.profile, loaded.source)?.ascent ?? null)
      : null,
    elevation.loading(),
    pageLocale(),
    () => {
      ascentShown = true;
      // On wide screens the profile opens with it, in the strip under the
      // map (#305); opening it is the same explicit choice.
      if (!compactLayout()) $<HTMLDetailsElement>('elevation').open = true;
      elevation.want();
      refreshAscent();
    },
  );
}
const attributes = setupRoadAttributes({
  state: () => state,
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
    refreshAscent();
    overlays.refresh();
    refreshAttention();
  },
  // The printed route shows no status of theirs: only new attributes (its
  // surface) rebuild its sheet.
  onLoaded: () => refreshPrint(),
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
    ? daylightOf(route, departure, speedKmh).ranges
    : null;
}
const crossingsOf = () => roadViews()?.crossings ?? null;
const shouldersOf = () => roadViews()?.shoulders ?? null;
const overlays = setupRouteOverlays(map, {
  route: () => current,
  repeats: {
    of: passesFor,
    split: splitByRepeat,
  },
  activity: () => openActivity(),
  // A legend item frames its places clear of the interface over the map.
  focus: (coords) => {
    if (!coords.length) return;
    if (!$('route-panel').hidden && sheetCoversMap()) $('panel-toggle').click();
    map.fit(coords, { padding: routeFit.padding(), maxZoom: 16 });
  },
});
const marks = setupRouteMarks(map, {
  route: () => current,
});
const departureTime = () =>
  departureOf(state) ? Date.parse(departureOf(state)!) : NaN;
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
    const locale = pageLocale();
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
    current
      ? stretchCoords(
          current,
          (crossingsOf() ?? [])
            .filter((c) => c.kind === kind)
            .flatMap((c) => [
              { ...c, to: c.from },
              { ...c, from: c.to },
            ]),
        )
      : [],
  marks: (route) =>
    (crossingsOf() ?? [])
      .filter((c) => c.kind !== 'bridge')
      .map((c) => ({
        kind: c.kind,
        icon: CROSSING_ICONS[c.kind],
        coord: stretchCoords(route, [c])[0],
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
  if (!attention || sources.some((value, i) => value !== attention!.sources[i]))
    attention = {
      sources,
      stretches: attentionStretches({ grade, surface, daylight }),
    };
  return attention.stretches;
}
overlays.register({
  id: 'attention',
  label: 'Attention',
  icon: 'alert',
  // Only the kinds the route has, with how many stretches and their length.
  get legend() {
    const found = current ? stretchesOf(current) : null;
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
    const list = current ? stretchesOf(current)[kind as AttentionKind] : [];
    if (!list?.length) return null;
    const length = list.reduce((n, r) => n + r.to - r.from, 0);
    return `${list.length} · ${distanceLabel(length, distanceUnits(), pageLocale())}`;
  },
  legendTotal: () => {
    const found = current ? stretchesOf(current) : null;
    const count = found
      ? Object.values(found).reduce((n, list) => n + list.length, 0)
      : 0;
    return count ? String(count) : null;
  },
  legendStatus: () => {
    const status = attributes.status();
    if (status) return status;
    if (elevation.loading()) return { text: 'Loading elevation…' };
    if (!elevation.profile())
      return { text: 'Grades not checked: elevation unavailable.' };
    if (!attributes.loaded()) return null;
    const found = current ? stretchesOf(current) : null;
    return found && !Object.values(found).some((list) => list.length)
      ? { text: 'No steep, unpaved or dark stretch on this route.' }
      : null;
  },
  // Both ends of each stretch, so the whole of it is in view.
  legendFocus: (kind) =>
    current
      ? stretchCoords(
          current,
          (stretchesOf(current)[kind as AttentionKind] ?? []).flatMap((r) => [
            { from: r.from, to: r.from },
            { from: r.to, to: r.to },
          ]),
        )
      : [],
});
/** Shows a coloring with the route in view, clear of the sheet. */
function showColoring(id: string) {
  overlays.choose(id);
  if (!$('route-panel').hidden && sheetCoversMap()) $('panel-toggle').click();
  if (current) routeFit.fit();
}
// The Attention row under the trip line shows its coloring, the explicit
// choice that loads what it reads; each notice below it shows where.
setupAttentionRow(() => showColoring('attention'));
/** A route's Attention stretches, and whether grades and surface are loaded. */
function attentionOf(route: Route) {
  return {
    stretches: stretchesOf(route),
    grades: !!gradesOf(),
    surface: !!surfaceOf(),
  };
}
/** The Attention row of the route shown, from what the page already has. */
function refreshAttention() {
  renderAttentionRow(
    current
      ? {
          ...attentionOf(current),
          dark: darkTrip(state, current, speedKmh),
          daylight: Number.isFinite(departureTime()),
          mayBeUnpaved:
            avoidsUnpaved(state) && current.provider.startsWith('OSRM'),
        }
      : null,
    pageLocale(),
  );
}
setupFerryAlert(() => showColoring('crossings'));
setupDetourAlert(() => {
  if (!editBlocked()) setAvoidUnpaved(false);
});
for (const coloring of activityColorings({
  activity: () => openActivity(),
  locale: pageLocale,
}))
  overlays.register(coloring);
// Registered after the weather handler, which stores the new departure first.
$('departure').addEventListener('change', (event) => {
  // The automatic departure moving is a CustomEvent, not the user's choice.
  if (!(event instanceof CustomEvent)) trackPreference('departure');
  if (current) renderSummary(current);
});
$('auto-departure').addEventListener('change', () =>
  trackPreference('departure'),
);
const routeFit = createRouteFit(
  map,
  () =>
    activityCoords() ??
    current?.segments.flat() ??
    state.points.flatMap((p) => (p.coord ? [p.coord] : [])),
);
const fit = () => routeFit.fit();
/** Typed text not yet resolved to a place is the change Undo takes back first. */
function historyButtons() {
  $<HTMLButtonElement>('undo').disabled =
    locked || (!undoHistory.canUndo && !dirty.size);
  $<HTMLButtonElement>('redo').disabled =
    locked || !undoHistory.canRedo || dirty.size > 0;
}
/** False while the route on screen is too large for the page address (#445). */
let addressFits = true;
/**
 * Says while the route on screen is too large for the page address, which
 * then holds none, so no older address seems to keep these changes: in full
 * in the panel, with Save route and Export when they can be used, and in
 * short on the phone sheet's handle, below the status.
 */
function addressNotice() {
  $('address-notice').hidden = $('peek-address').hidden = addressFits;
  if (addressFits) return;
  const save = !$<HTMLButtonElement>('save-route').disabled,
    exports = !$<HTMLButtonElement>('download').disabled;
  $('address-notice-text').textContent =
    save && exports
      ? `${ADDRESS_TOO_LARGE}: save the route or export a file.`
      : save
        ? `${ADDRESS_TOO_LARGE}: save the route.`
        : exports
          ? `${ADDRESS_TOO_LARGE}: export a file.`
          : `${ADDRESS_TOO_LARGE}.`;
}
const ADDRESS_TOO_LARGE =
  'This route is too large for the page address. Reloading the page may lose your changes';
// Save route and Export change on their own (a route ready, a save under way).
for (const id of ['save-route', 'download'])
  new MutationObserver(addressNotice).observe($(id), {
    attributes: true,
    attributeFilter: ['disabled'],
  });
function syncUrl() {
  library.updateSaveButton();
  undoHistory.record(routeSnapshot(state));
  const hash = addressHash(state);
  addressFits = hash !== '';
  addressNotice();
  historyButtons();
  writeAddress(hash);
}

/** Puts the route in the address shown: the planner's, or Help's or What's
 * new's over it (src/app-pages.ts). */
function writeAddress(hash: string) {
  history.replaceState(
    history.state,
    '',
    location.pathname + languageQuery(getLanguage()) + hash,
  );
  linkPages(getLanguage(), hash);
}
function settings() {
  weather.syncInputs();
  const input = $<HTMLInputElement>('average-speed');
  const bounds = speedInputBounds(distanceUnits());
  const notches = speedNotches(distanceUnits());
  const value = snapSpeed(
    speedFromKmh(speedKmh, distanceUnits()),
    distanceUnits(),
  );
  // The slider moves through the notches: fine at low speeds, coarser above.
  input.min = '0';
  input.max = String(notches.length - 1);
  input.step = '1';
  input.value = String(notches.indexOf(value));
  input.setAttribute('aria-valuemin', '1');
  input.setAttribute('aria-valuemax', String(bounds.max));
  showSpeed(value);
  $('speed-range').textContent = withUnit(
    `1–${bounds.max}`,
    distanceUnits() === 'imperial' ? 'mph' : 'km/h',
  );
  $('speed-unit').textContent = distanceUnits() === 'imperial' ? 'mph' : 'km/h';
  unitSelects();
  showRouteName(state.name);
  $<HTMLInputElement>('prefer').checked = state.prefer;
  $<HTMLInputElement>('avoid-unpaved').checked = avoidsUnpaved(state);
}
function pointLabel(i: number): string {
  return i === 0
    ? 'Start'
    : i === state.points.length - 1
      ? 'Destination'
      : `Stop ${i}`;
}
function selectPoint(i: number, showMap = false) {
  selected = i;
  placing = true;
  updateSelection();
  renderMarkers();
  if (showMap) {
    $('map').scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (state.points[i].coord) map.panTo(state.points[i].coord);
  }
}
function updateSelection() {
  $('points')
    .querySelectorAll('li')
    .forEach((row, i) => {
      row.classList.toggle('selected', i === selected);
      row
        .querySelector('button')
        ?.setAttribute('aria-pressed', String(i === selected));
    });
  // A sentence, not the field label: "Set the start on the map".
  const target =
    selected === 0
      ? 'the start'
      : selected === state.points.length - 1
        ? 'the destination'
        : `stop ${selected}`;
  // Phones set points by typing or by moving markers, so their map has no
  // hint unless the route is locked; on desktop it shows while a click
  // would set a point.
  const note = $('map-note');
  note.hidden =
    !locked && (matchMedia('(pointer: coarse)').matches || !clickPlaces());
  note.textContent = locked
    ? 'Route locked. Unlock editing to change it.'
    : `Set ${target} on the map`;
  historyButtons();
  $<HTMLButtonElement>('calculate').disabled =
    locked || state.points.some((p) => !p.coord) || dirty.size > 0;
}
/** Whether a desktop map click sets the selected point (#295). */
const clickPlaces = () => placing || !state.points[selected]?.coord;
function setPoint(
  point: Point,
  index: number,
  coord: Coord,
  name?: string,
  preserveEditor = false,
) {
  // An address search for the point's former text no longer applies.
  lookupVersions.set(point, (lookupVersions.get(point) ?? 0) + 1);
  point.coord = coord;
  // Only the map (a tap, a drag, the crosshair) gives a place without a name.
  if (name === undefined) mapPlaced.add(point);
  else mapPlaced.delete(point);
  const moved = name === undefined && renamePlace(point, index, coord);
  if (name) {
    point.name = name;
    placeNamed.delete(point);
  }
  placing = false;
  drafts.delete(point);
  dirty.delete(point);
  const next = state.points.findIndex((p, i) => i > index && !p.coord);
  if (next >= 0) selected = next;
  changed(preserveEditor);
  if (moved) findPlaceName(point, coord);
  if (preserveEditor) {
    const input = $<HTMLInputElement>(`location-${index}`);
    input.value = pointValue(point);
    input.removeAttribute('aria-invalid');
    $(`point-results-${index}`).replaceChildren();
  }
}
/** Points set on the map itself, rather than by their field. */
const mapPlaced = new WeakSet<Point>();
/** Points that had a place's name and were moved: they get the new place's. */
const placeNamed = new WeakSet<Point>();
/** The name of a point moved offline is asked for when the connection returns. */
const placeNameOnline = onlineAttempt();
/**
 * A moved point stops being the place it was named after: it takes its
 * role's name at once, so its field shows the coordinates, or the name of
 * the favorite it landed on. Whether its new place's name should be asked.
 */
function renamePlace(point: Point, index: number, coord: Coord): boolean {
  if (!generatedName(point)) placeNamed.add(point);
  if (!placeNamed.has(point)) return false;
  const favorite = library.favoriteAt(coord);
  point.name = favorite?.name ?? pointLabel(index);
  return !favorite;
}
/**
 * Names a moved point after its new place. Until the answer, and when there
 * is none, the point keeps its coordinates; an answer for a point that moved
 * again, was edited or left the route is dropped.
 */
function findPlaceName(point: Point, coord: Coord) {
  const isCurrent = () =>
    state.points.includes(point) &&
    point.coord === coord &&
    generatedName(point) &&
    !dirty.has(point);
  placeName(coord, state.nominatim, isCurrent)
    .then((name) => {
      if (name && isCurrent()) namePoint(point, name);
    })
    .catch(() => {
      if (isCurrent())
        placeNameOnline(() => {
          if (isCurrent()) findPlaceName(point, coord);
        });
    });
}
/**
 * Gives a point the name found for it, in place: no new route, no undo step
 * of its own and no rebuilt list or markers under a finger or a caret.
 */
function namePoint(point: Point, name: string) {
  point.name = name;
  undoHistory.amend(routeSnapshot(state));
  syncUrl();
  const input = optionalById<HTMLInputElement>(
    `location-${state.points.indexOf(point)}`,
  );
  if (input) input.value = pointValue(point);
  // Redrawn under a finger, a marker would lose its drag: after the press.
  if (pressing)
    window.addEventListener('pointerup', () => setTimeout(renderMarkers), {
      once: true,
    });
  else renderMarkers();
  // An open activity has the summary; closing it draws the route's again.
  if (!current || activityCoords()) return;
  renderSummary(current);
  trackNotes(current);
}
/** Names the app gives points: the field shows the point, not the name. */
const generatedName = (point: Point) =>
  /^(Start|Destination|Stop \d+|Point \d+|Return to start)$/.test(point.name);
/**
 * The automatic stops an imported track was given (#208), by their
 * coordinates, which undo and redo keep while they copy the points. A stop
 * the user adds, or moves, is not one of them. Page memory only. Entries are
 * never removed when a stop moves or the route changes: kept on purpose, they
 * bring the label back when undo or redo restores the stop where it was.
 */
const automaticStops = new Set<string>();
const coordKey = ([lat, lon]: Coord) => `${lat},${lon}`;
const isStopName = (point: Point) => /^Stop \d+$/.test(point.name);
/** Remembers the automatic stops among the points of an imported track. */
function rememberAutomaticStops(points: Point[]) {
  for (const point of points)
    if (isStopName(point) && point.coord)
      automaticStops.add(coordKey(point.coord));
}
const isAutomaticStop = (point: Point) =>
  isStopName(point) &&
  point.coord !== null &&
  automaticStops.has(coordKey(point.coord));
/**
 * Along-track distance of each placed point on a route, for the points it
 * was measured with: undo and redo bring copies of the points, so the
 * positions belong to their coordinates, in order, not to the objects.
 */
const pointPositions = new WeakMap<
  Route,
  { points: string; at: (number | null)[] }
>();
/**
 * An automatic stop of an imported track, named by its place on the route
 * ("Stop · km 1.2", #208), locally: phones cut its coordinates, which stay in
 * the GPX and on the map.
 */
function stopLabel(point: Point, route = current): string | null {
  const at = stopPosition(point, route);
  return at === null ? null : t(`Stop · ${at}`);
}
/** An automatic stop's place on the route shown ("km 1.2"), or null. */
function stopPosition(point: Point, route = current): string | null {
  if (!isAutomaticStop(point) || !route) return null;
  const placed = state.points.filter((p) => p.coord);
  const points = placed.map((p) => coordKey(p.coord!)).join(';');
  let positions = pointPositions.get(route);
  if (positions?.points !== points) {
    positions = {
      points,
      at: legPositions(
        route.segments,
        placed.map((p) => p.coord!),
      ),
    };
    pointPositions.set(route, positions);
  }
  const at = positions.at[placed.indexOf(point)];
  if (at === null || at === undefined) return null;
  const locale = getLanguage() === 'pt' ? 'pt-BR' : 'en';
  return milepostLabel(at, distanceUnits(), locale);
}
function pointValue(point: Point, route = current): string {
  return (
    drafts.get(point) ??
    (point.coord
      ? generatedName(point)
        ? (stopLabel(point, route) ??
          point.coord.map((n) => n.toFixed(6)).join(', '))
        : point.name
      : '')
  );
}
/** Closes the menu of any point's field. */
const closeSuggestions = () => autocompleteCleanups.forEach((close) => close());
/**
 * With no point set, the ways to start a plan show instead of the route's
 * actions (#306).
 */
function markEmptyPlan() {
  document.body.classList.toggle(
    'plan-empty',
    state.points.every((p) => !p.coord),
  );
}
function renderPoints() {
  const list = $('points');
  const scroll = list.scrollTop;
  closeSuggestions();
  autocompleteCleanups = [];
  list.replaceChildren();
  $('point-count').textContent = `${state.points.length} points`;
  markEmptyPlan();
  state.points.forEach((point, i) => {
    const row = document.createElement('li');
    row.className = i === selected ? 'selected' : '';
    const choose = text(
      'button',
      String(i + 1),
      'point-number',
    ) as HTMLButtonElement;
    choose.type = 'button';
    choose.setAttribute('aria-label', `Select point ${i + 1}`);
    choose.setAttribute('aria-pressed', String(i === selected));
    choose.title = 'Set on map';
    choose.onclick = () => selectPoint(i, true);
    const fields = document.createElement('div');
    fields.className = 'point-fields';
    const label = text('label', pointLabel(i));
    label.setAttribute('for', `location-${i}`);
    const form = document.createElement('form');
    form.className = 'point-location-form';
    const input = document.createElement('input');
    input.id = `location-${i}`;
    input.value = pointValue(point);
    // The point's role, which the list no longer shows as a label; short
    // enough for the field at 320 px (tests/point-order.spec.ts).
    input.placeholder =
      i === 0
        ? 'Starting point'
        : i === state.points.length - 1
          ? 'Destination'
          : 'Add a stop';
    input.autocomplete = 'off';
    input.setAttribute('aria-label', `Location of point ${i + 1}`);
    input.enterKeyHint = 'search';
    input.readOnly = locked;
    const results = document.createElement('div');
    results.id = `point-results-${i}`;
    // Enter results read like the suggestions, in the same card (#214).
    results.className = 'point-results suggestions';
    // A named group: aria-label is not allowed on a plain div.
    results.setAttribute('role', 'group');
    results.setAttribute('aria-label', `Results for point ${i + 1}`);
    const suggestions = document.createElement('div');
    suggestions.id = `suggestions-${i}`;
    suggestions.className = 'point-results suggestions';
    suggestions.setAttribute('aria-label', `Results for point ${i + 1}`);
    const closeOwn = addressAutocomplete(input, suggestions, {
      base: () => defaultPhotonUrl,
      center: () => map.getCenter(),
      valid: () => state.points[i] === point && input.isConnected,
      choose: (result) => {
        if (editBlocked()) return;
        const coord = parseCoordinates(`${result.lat},${result.lon}`);
        if (!coord) return;
        setPoint(point, i, coord, result.display_name.slice(0, 240), true);
        map.panTo(coord);
      },
      pending: () => status('Searching…'),
      completed: (count) =>
        status(
          count
            ? 'Choose a place.'
            : 'No suggestions found. Press Enter to search addresses.',
        ),
      failed: () =>
        status('Suggestions unavailable. Press Enter to search addresses.'),
      actions: () => [
        {
          label: 'My location',
          icon: 'locate',
          run: () => useMyLocation(point),
        },
        {
          label: 'Choose on map',
          icon: 'pin',
          run: () => adjustPoint(point, true),
        },
        // Favorites (#52): each with its icon and distance.
        ...library.favoritesFor(input.value, point).map((favorite, n) => ({
          heading: n ? undefined : t('Favorite places'),
          label: favorite.name,
          note: favorite.place ?? coordText(favorite.coord),
          icon: FAVORITE_ICONS[favorite.kind ?? 'place'],
          detail:
            point.coord && library.favoriteAt(point.coord) === favorite
              ? t('This point')
              : (suggestionDistance(point, favorite.coord) ?? undefined),
          run: () => {
            if (editBlocked()) return;
            setPoint(point, i, favorite.coord, favorite.name, true);
            map.panTo(favorite.coord);
          },
        })),
      ],
      distance: (coord) => suggestionDistance(point, coord),
    });
    autocompleteCleanups.push(closeOwn);
    let coordinateTimer: ReturnType<typeof setTimeout>;
    let addressTimer: ReturnType<typeof setTimeout>;
    function commitCoordinates() {
      if (state.points[i] !== point || !input.isConnected) return false;
      const c = parseCoordinates(input.value);
      if (!c) return false;
      clearTimeout(coordinateTimer);
      if (
        !dirty.has(point) &&
        point.coord &&
        point.coord[0] === c[0] &&
        point.coord[1] === c[1]
      )
        return true;
      setPoint(point, i, c, pointLabel(i), true);
      return true;
    }
    input.onfocus = () => selectPoint(i);
    // A route that came while the field had focus left its text alone: with
    // no edit under way, the field shows the point again on leaving it.
    input.onblur = () => {
      if (state.points[i] === point && !drafts.has(point))
        input.value = pointValue(point);
    };
    input.oninput = () => {
      drafts.set(point, input.value);
      dirty.add(point);
      selected = i;
      newRevision();
      clearTimeout(timer);
      current = null;
      weather.invalidate();
      library.updateSaveButton();
      line.clearLayers();
      clearSummary();
      exportable(false);
      results.replaceChildren();
      input.removeAttribute('aria-invalid');
      updateSelection();
      renderMarkers();
      clearTimeout(coordinateTimer);
      if (parseCoordinates(input.value))
        coordinateTimer = setTimeout(commitCoordinates, 600);
      status('Enter a place, or paste coordinates.');
    };
    input.onchange = () => {
      commitCoordinates();
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      closeOwn();
      if (editBlocked()) return;
      if (commitCoordinates()) return;
      const q = input.value.trim();
      if (q.length < 3) {
        input.setAttribute('aria-invalid', 'true');
        status('Enter a place or valid coordinates.', true);
        return;
      }
      if (/^[\s(+-]*\d/.test(q) && /[,;]/.test(q)) {
        input.setAttribute('aria-invalid', 'true');
        status(
          'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).',
          true,
        );
        return;
      }
      const version = (lookupVersions.get(point) ?? 0) + 1;
      lookupVersions.set(point, version);
      status('Searching…');
      results.replaceChildren();
      clearTimeout(addressTimer);
      addressTimer = setTimeout(() => {
        void searchAddress(q, state.nominatim)
          .then((matches) => {
            if (
              version !== lookupVersions.get(point) ||
              state.points[i] !== point ||
              input.value.trim() !== q
            )
              return;
            if (!matches.length) {
              status(
                'No address found. Try a nearby street, city, or coordinates.',
                true,
              );
              return;
            }
            matches.forEach((r) => {
              const b = document.createElement('button');
              b.type = 'button';
              placeOption(b, r, (coord) => suggestionDistance(point, coord));
              b.onclick = () => {
                if (editBlocked()) return;
                const c = parseCoordinates(`${r.lat},${r.lon}`);
                if (!c) {
                  status('Search returned invalid coordinates.', true);
                  return;
                }
                setPoint(point, i, c, shortName(r.display_name), true);
                map.panTo(c);
              };
              results.append(b);
            });
            status('Choose a place.');
          })
          .catch(() => {
            if (version === lookupVersions.get(point))
              status(
                'Address search unavailable. Try again later or paste coordinates.',
                true,
              );
          });
      }, 500);
    };
    form.append(input);
    fields.append(label, form, suggestions, results);
    // The grip sits inside the field, at its end: drag it, or focus it and
    // use the arrow keys (src/point-order.ts).
    const grip = document.createElement('button');
    grip.type = 'button';
    grip.className = 'point-grip';
    iconControl(grip, 'grip', `Move point ${i + 1}`, true);
    grip.title = 'Drag or use the arrow keys to reorder';
    grip.disabled = locked;
    // Clears the field's text, shown while it has some; the × beside the
    // field removes the point. It keeps the field's focus, so the keyboard
    // and the menu stay, and the field's commands come back.
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'point-clear';
    iconControl(clear, 'close', `Clear location of point ${i + 1}`, true);
    clear.onpointerdown = (event) => event.preventDefault();
    clear.onclick = () => {
      if (input.readOnly) return;
      input.focus();
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    form.append(clear, grip);
    const remove = text('button', '×') as HTMLButtonElement;
    remove.type = 'button';
    remove.className = 'point-remove';
    iconControl(remove, 'close', `Remove point ${i + 1}`, true);
    remove.disabled = locked || state.points.length <= 2;
    remove.onclick = () => removePoint(i);
    row.append(choose, fields, remove);
    list.append(row);
  });
  list.scrollTop = scroll;
  renderMarkers();
  updateSelection();
  $<HTMLButtonElement>('add').disabled =
    locked || state.points.length >= MAX_POINTS;
}
setupPointOrder($('points'), {
  enabled: () => !locked,
  start: closeSuggestions,
  moved: (from, to) => {
    if (editBlocked()) return;
    // The selection stays with its point.
    const chosen = state.points[selected];
    moveItem(state.points, from, to);
    selected = Math.max(0, state.points.indexOf(chosen));
    changed();
  },
});
/**
 * Removes route point `index`: the list's ×, or the map (its popup, the
 * trash zone or the Delete key).
 */
function removePoint(index: number) {
  if (editBlocked() || state.points.length <= 2) return;
  dirty.delete(state.points[index]);
  state.points.splice(index, 1);
  selected = Math.min(selected, state.points.length - 1);
  changed();
}
/** A point can leave from the map: editing open and more than two points. */
const removableFromMap = () =>
  !locked && !activityCoords() && state.points.length > 2;
/**
 * The popup of a marker: Remove, and Move with the crosshair preference.
 * False with only two points, which cannot be removed.
 */
function openPointPopup(point: Point): boolean {
  const index = state.points.indexOf(point);
  const move =
    placementMode() === 'crosshair' && !locked && !activityCoords()
      ? () => adjustPoint(point)
      : undefined;
  // With two points there is nothing to remove: no popup, as before.
  if (index < 0 || !point.coord || !removableFromMap()) return false;
  pointPopup.show({
    coord: point.coord,
    number: index + 1,
    // Beside its number: a stop's place on the route, the role of a point
    // the app named, or the name the user gave.
    name: generatedName(point)
      ? (stopPosition(point) ?? pointLabel(index))
      : point.name,
    role: pointRole(index, state.points.length),
    remove: () => removePoint(state.points.indexOf(point)),
    move,
  });
  return true;
}
function renderMarkers() {
  // Locking, undo or removing the point ends its placement (its callback
  // draws the markers again, so this comes before clearing them).
  if (
    crosshair.active &&
    (locked || (adjusting ? !state.points.includes(adjusting) : !inserting))
  )
    crosshair.cancel();
  for (const m of markers) m.remove();
  markers = [];
  const mode = placementMode();
  state.points.forEach((p, i) => {
    if (!p.coord || dirty.has(p) || p === adjusting) return;
    const head = document.createElement('span');
    head.append(text('b', String(i + 1)));
    // The point's name on hover and focus, as a tooltip.
    const tip = text('div', t(p.name), 'marker-tooltip');
    const m = map.marker(p.coord, {
      className: `route-marker ${i === selected ? 'active' : ''}`,
      html: head,
      size: [30, 38],
      anchor: [15, 36],
      draggable: !locked && mode !== 'crosshair',
      interactive: true,
      z: 6,
      framed: true,
    });
    m.element.append(tip);
    // The number drawn on it first, so voice control finds it.
    m.element.setAttribute('aria-label', `${i + 1}, ${t(p.name)}`);
    markers.push(m);
    // A drag ends with a click on the marker; that click is not a selection.
    let dragged = false;
    m.element.addEventListener('click', (event) => {
      event.stopPropagation();
      if (dragged) {
        dragged = false;
        return;
      }
      selectPoint(i);
      // With only two points the crosshair starts at once, as before.
      if (!openPointPopup(p) && mode === 'crosshair' && !locked) adjustPoint(p);
    });
    // A right click on a marker opens its popup, not the map point menu.
    m.element.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      event.stopPropagation();
      selectPoint(i);
      openPointPopup(p);
    });
    m.element.addEventListener('keydown', (event) => {
      if (event.key !== 'Delete' && event.key !== 'Backspace') return;
      event.preventDefault();
      if (removableFromMap()) removePoint(i);
    });
    // Dropped on the trash zone, the point leaves the route.
    let overTrash = false;
    m.on('dragstart', () => {
      dragged = true;
      pointPopup.close();
      if (removableFromMap()) trash.show();
      if (touchDrag) loupe.move(m.getCoord());
    });
    m.on('drag', () => {
      overTrash = trash.over(m.getCoord());
      m.element.classList.toggle('over-trash', overTrash);
      if (!touchDrag) return;
      if (overTrash) loupe.hide();
      else loupe.move(m.getCoord());
    });
    m.on('dragend', () => {
      loupe.hide();
      trash.hide();
      // The click that may follow a mouse drag comes at once, if at all.
      setTimeout(() => (dragged = false), 0);
      if (overTrash) {
        removePoint(i);
        return;
      }
      selected = i;
      setPoint(p, i, m.getCoord());
    });
  });
}
function drawRoute(route: Route) {
  // Every pass on its own points: both ways of one road draw as one line,
  // the carriageways of a divided road as two (#467).
  setRouteLine(route.segments.map((coords) => lineFeature(coords)));
}
function clearSummary() {
  showCalculate(null);
  $('summary').hidden = true;
  $('route-details').hidden = true;
  document.body.classList.remove('route-shown');
  $('peek-main').textContent = '';
  $('peek-name').replaceChildren();
  for (const id of ['summary-content', 'summary-notes', 'itinerary'])
    $(id).replaceChildren();
  renderFerryAlert(null);
  renderDetourAlert(null, undefined, '');
  maneuverLayer.clearLayers();
  elevation.setRoute(null);
  attributes.setRoute(null);
  overlays.refresh();
  renderAttentionRow(null, '');
  refreshExportElevation();
  marks.refresh();
}
const ROAD_CHANGED =
  'Directions not added: the road has changed. Calculate route to update it.';
/**
 * Directions asked per route, in flight or done, so re-rendering never asks
 * again and an export started meanwhile waits for the same request (#452).
 */
const directionsAsked = new WeakMap<Route, Promise<void>>();
/**
 * Routes whose directions failed (not offline): the next explicit use asks
 * once more, as "Try again later" says, never a re-render (#452).
 */
const directionsFailed = new WeakSet<Route>();
/** Progress or outcome of a directions request, per route. */
const directionsStatus = new WeakMap<Route, string>();
/** Directions that failed offline wait for the connection (one attempt). */
const directionsOnline = onlineAttempt();
/** Itinerary open across re-renders (language, units, new directions). */
let itineraryOpen = false;
/**
 * The geometry of the saved route opened, to store directions added to it in
 * that entry (`library.savedOnScreen`, which follows a rename).
 */
let savedOrigin: Route | null = null;

/**
 * Adds missing turn directions without changing the geometry: map matching
 * for an imported track, or one step-only route request for a route saved
 * before directions existed (kept only when it follows the same road).
 */
function addDirections(route: Route, explicit = false): Promise<void> {
  const need = missingDirections(route);
  if (!need) return Promise.resolve();
  const asked = directionsAsked.get(route);
  if (asked && !(explicit && directionsFailed.has(route))) return asked;
  directionsFailed.delete(route);
  const request = askDirections(route, need);
  directionsAsked.set(route, request);
  return request;
}
async function askDirections(
  route: Route,
  need: NonNullable<ReturnType<typeof missingDirections>>,
) {
  const version = revision;
  const shown = () => current === route && revision === version;
  const show = (message: string) => {
    directionsStatus.set(route, message);
    const element = optionalById('directions-status');
    if (element && shown()) {
      element.textContent = t(message);
      element.hidden = false;
    }
  };
  show('Finding directions…');
  try {
    const steps = await routeTask(route, async (signal) => {
      if (need === 'match')
        // Traces restart at every route point, so after an edit only the legs
        // next to the changed point are requested again; the rest is cached.
        return osrmMatch(
          state.osrm,
          route.segments,
          legDistances(
            route.segments,
            state.points.flatMap((p) => (p.coord ? [p.coord] : [])),
          ),
          shown,
          (done, all) => show(`Finding directions… ${done}/${all}`),
          signal,
        );
      // The router that made the saved route is asked first, so the fresh
      // route can follow the same road.
      const fresh = await calculate(
        structuredClone(state),
        shown,
        null,
        route.provider.startsWith('Valhalla') ? 'valhalla' : 'osrm',
        signal,
      );
      return sameRoad(route, fresh) ? fresh.steps : null;
    });
    if (!shown()) return;
    if (steps) {
      route.steps = steps;
      directionsStatus.delete(route);
      const savedId = savedOrigin === route && library.savedOnScreen();
      if (savedId)
        void updateSavedSteps(savedId, route)
          .then(() => library.refreshSavedRoutes())
          .catch(() => {
            /* Directions still show; the saved entry keeps its old steps. */
          });
    } else {
      directionsStatus.set(route, ROAD_CHANGED);
      // Remembered in the saved entry: reopening does not ask again.
      const savedId = savedOrigin === route && library.savedOnScreen();
      if (savedId)
        void markDirectionsChecked(savedId)
          .then(() => library.refreshSavedRoutes())
          .catch(() => {
            /* Only means it may be asked again next time. */
          });
    }
  } catch (error) {
    if (!shown() || (error as Error).name === 'AbortError') return;
    // Offline: asked again when the connection returns, if the Itinerary is
    // open then, or the next time it opens; until then the route stays tried,
    // so re-rendering the summary asks nothing.
    if (
      directionsOnline(() => {
        directionsAsked.delete(route);
        if (current === route) renderSummary(route);
      })
    ) {
      directionsStatus.set(
        route,
        'No connection. Directions will be added when the connection returns.',
      );
    } else {
      directionsFailed.add(route);
      directionsStatus.set(
        route,
        need === 'match'
          ? 'Directions unavailable for this track.'
          : 'Directions unavailable. Try again later.',
      );
    }
  }
  if (current === route) renderSummary(route);
}

/** Meters from a route point to the road the route uses, above which it warns. */
const FAR_FROM_ROAD = 500;
/**
 * The summary's heading (#302): the route's name, else its first and last
 * points by the first part of their names.
 */
/** A point's name up to its first comma, as the route's title shows it. */
const titleName = (point: Point) => point.name.split(',')[0].trim();
function routeTitle(): Node[] {
  if (state.name) return [document.createTextNode(state.name)];
  // The arrow is drawn; screen readers hear "to".
  return [
    text('span', titleName(state.points[0])),
    icon('right'),
    text('span', 'to', 'sr-only'),
    document.createTextNode(' '),
    text('span', titleName(state.points.at(-1)!)),
  ];
}
/** Trip options closes to one line once a route is shown, until opened (#303). */
let tripOptionsTouched = false;
$('trip-options')
  .querySelector('summary')!
  .addEventListener('click', () => {
    tripOptionsTouched = true;
  });
function showTripLine(departure: number, locale: string) {
  const lines = tripLine(departure, speedKmh, state, locale);
  $('trip-line').replaceChildren(
    ...lines.map((parts) => {
      const line = document.createElement('span');
      line.append(
        ...parts.flatMap((part, i) => [
          ...(i ? [document.createTextNode(' · ')] : []),
          text('span', part),
        ]),
      );
      return line;
    }),
  );
  if (!tripOptionsTouched) $<HTMLDetailsElement>('trip-options').open = false;
}
/** Route summary card; departure, units, speed and language changes only re-render this. */
function renderSummary(route: Route) {
  const locale = pageLocale();
  const summary = $('summary-content'),
    notes = $('summary-notes'),
    itinerary = $('itinerary');
  $('summary').hidden = false;
  $('route-details').hidden = false;
  // The route's tabs and trip options show with a route (#305).
  document.body.classList.add('route-shown');
  summary.replaceChildren();
  notes.replaceChildren();
  itinerary.replaceChildren();
  const leaving = departureOf(state);
  const departure = leaving ? Date.parse(leaving) : NaN;
  const { stats, peek } = summaryStats(route, speedKmh, departure, locale);
  // Shown on the handle of the closed bottom sheet, below the route's name.
  $('peek-main').textContent = peek;
  peekName();
  $('summary-title').replaceChildren(...routeTitle());
  // On wide screens the name field is the title: unnamed, it shows the ends,
  // translated as the title's own spans are (Start, Return to start), since
  // the page's translation knows the placeholder only as a whole.
  $<HTMLTextAreaElement>('route-name').placeholder =
    `${t(titleName(state.points[0]))} → ${t(titleName(state.points.at(-1)!))}`;
  fitRouteName();
  showTripLine(departure, locale);
  // The local roads to review are in the Itinerary (#305).
  summary.append(stats);
  renderFerryAlert(route);
  renderDetourAlert(
    route,
    avoidsUnpaved(state) ? detours.get(route) : undefined,
    locale,
  );
  elevation.setRoute(route);
  refreshAscent();
  attributes.setRoute(route);
  overlays.refresh();
  refreshAttention();
  refreshExportElevation();
  marks.refresh();
  const chips = document.createElement('div');
  chips.className = 'chips';
  const refs = highways(route.steps);
  refs.forEach((ref) => chips.append(text('span', ref)));
  const local = state.prefer ? localSections(route.steps) : [];
  // Street-by-street detail: the Itinerary row of the summary card.
  const roads = document.createElement('details');
  roads.className = 'road-list';
  // The router and the point count are not shown (#210): Help explains them.
  roads.append(
    text(
      'summary',
      `Itinerary (${route.steps.filter((s) => s.distance > 0).length})`,
    ),
  );
  // Directions missing (imported track, or saved before they existed) are
  // fetched when the itinerary is opened; their progress or outcome shows here.
  const directions = text('p', directionsStatus.get(route) ?? '', 'hint');
  directions.id = 'directions-status';
  directions.hidden = !directionsStatus.has(route);
  roads.append(directions);
  roads.open = itineraryOpen;
  roads.addEventListener('toggle', () => {
    // Opened by the traveler, not restored by a re-render: an explicit use.
    const opened = roads.open && !itineraryOpen;
    itineraryOpen = roads.open;
    if (roads.open) void addDirections(route, opened);
  });
  if (roads.open) void addDirections(route);
  if (local.length) {
    roads.append(
      text('p', 'Highlighted roads are local sections to review.', 'hint'),
    );
    // Information, not a warning (#299): with Prefer main roads, the local
    // roads left on the route; the line leads to the first one.
    const length = distanceLabel(
      local.reduce((sum, step) => sum + step.distance, 0),
      distanceUnits(),
      locale,
    );
    const review = text(
      'button',
      local.length === 1
        ? `1 local road section · ${length}`
        : `${local.length} local road sections · ${length}`,
      'warning info review-link',
    ) as HTMLButtonElement;
    review.type = 'button';
    review.onclick = () => {
      roads.open = true;
      const first = roads.querySelector<HTMLElement>('.local-road');
      if (!first) return;
      first.scrollIntoView({ block: 'nearest' });
      (first.querySelector('button') ?? first).focus({ preventScroll: true });
    };
    roads.append(review);
  }
  maneuverLayer.clearLayers();
  const ul = itineraryList(route, local, locale, showManeuver);
  roads.append(chips, ul);
  itinerary.append(roads);
  if (route.snapped) {
    const far = route.snapped
      .map((p, i) => ({
        distance: state.points[i]?.coord ? meters(p, state.points[i].coord) : 0,
        index: i,
      }))
      .filter((p) => p.distance > 100);
    // Points placed away from a road (a park, a building) are routed from
    // the nearest one: information, a warning only when that is far (#299).
    if (far.length)
      notes.append(
        text(
          'p',
          `Off the road: ${far.map((p) => `point ${p.index + 1} (${p.distance < 1000 ? shortDistanceLabel(p.distance, distanceUnits()) : distanceLabel(p.distance, distanceUnits(), locale)})`).join(', ')}. The route uses the nearest road.`,
          far.some((p) => p.distance > FAR_FROM_ROAD)
            ? 'warning'
            : 'warning info',
        ),
      );
  }
}
/** Waypoints left out of an imported file, and why. */
const leftWaypoints = new WeakMap<Route, LeftWaypoints>();
/** The summary's notes about an imported track checked against the roads. */
function trackNotes(route: Route) {
  const { far = 0, overLimit = 0 } = leftWaypoints.get(route) ?? {};
  const note = (message: string) =>
    $('summary-notes').append(text('p', message, 'warning info'));
  if (far)
    note(
      far === 1
        ? '1 point far from the track was not imported.'
        : `${far} points far from the track were not imported.`,
    );
  if (overLimit)
    note(
      overLimit === 1
        ? '1 point past the 50-point limit was not imported.'
        : `${overLimit} points past the 50-point limit were not imported.`,
    );
  const check = trackChecks.get(route);
  if (!check) return;
  const notes = $('summary-notes');
  const locale = pageLocale();
  if (check.raw) {
    const fixed = text('p', 'Track aligned to the roads.', 'track-fixed');
    const keep = text('button', 'Keep the recorded track') as HTMLButtonElement;
    keep.type = 'button';
    keep.className = 'link-button';
    keep.onclick = () => keepRecorded(route);
    fixed.append(' ', keep);
    notes.append(fixed);
  }
  if (check.off.length) {
    const box = document.createElement('div');
    box.className = 'warning unfollowable';
    box.append(
      text(
        'p',
        check.off.length === 1
          ? 'This route cannot be followed exactly in 1 place:'
          : `This route cannot be followed exactly in ${check.off.length} places:`,
      ),
    );
    const list = document.createElement('ul');
    for (const stretch of check.off) {
      const label = `${milepostLabel(stretch.from, distanceUnits(), locale)}–${milepostLabel(stretch.to, distanceUnits(), locale)}`;
      const item = document.createElement('li');
      const show = text('button', label) as HTMLButtonElement;
      show.type = 'button';
      show.className = 'link-button';
      show.setAttribute('aria-label', `${t('Show on map')}: ${label}`);
      show.onclick = () => {
        if (!$('route-panel').hidden && compactLayout())
          $('panel-toggle').click();
        map.fit(stretch.coords.flat(), {
          padding: routeFit.padding(),
          maxZoom: 16,
        });
      };
      item.append(show);
      list.append(item);
    }
    box.append(list);
    notes.append(box);
  }
}
/** Back to the track as recorded, before it was aligned to the roads. */
function keepRecorded(route: Route) {
  const raw = trackChecks.get(route)?.raw;
  if (!raw || editBlocked() || current !== route) return;
  newCheck();
  state.points = structuredClone(raw.points);
  current = raw.route;
  syncUrl();
  renderPoints();
  renderRoute(raw.route);
  status('Recorded track restored.');
}
/** An import made offline is checked when the connection returns, once. */
const importOnline = onlineAttempt();
/**
 * After an import: checks the track against the roads and replaces its GPS
 * glitches with the road taken. Offline, it waits for the connection once.
 * Its messages never replace a newer status, such as the error of a later
 * import that failed (#267); its result still applies to the route.
 */
async function checkImported(
  raw: Route,
  autoStops: boolean,
  mark = statusCount,
) {
  const { token, controller } = newCheck();
  const fresh = () => token === checkRevision && current === raw;
  const report = (message: string) => {
    if (statusCount !== mark) return;
    status(message);
    mark = statusCount;
  };
  // Nothing to add to the import's notice: Route ready, unsaid, in place of
  // the check's progress.
  const ready = () => {
    if (statusCount === mark) status('Route ready.', false, false);
  };
  if (
    importOnline(() => {
      if (fresh()) void checkImported(raw, autoStops, mark);
    })
  ) {
    report(
      'Route imported. No connection: the track will be checked against the roads when the connection returns.',
    );
    return;
  }
  report('Checking the track against the roads…');
  // Waypoints from the file are the traveler's own and protect their
  // stretch; automatic stops do not, since they are placed again after.
  const stops = autoStops
    ? []
    : state.points.flatMap((p) => (p.coord ? [p.coord] : []));
  const outcome = await routeTask(
    raw,
    (signal) =>
      checkTrack(
        raw,
        state.valhalla,
        'repair',
        stops,
        recordedElevation.get(raw),
        fresh,
        signal,
      ),
    controller,
  );
  if (!fresh()) return;
  // The check is an extra: when it cannot run, the import stands as it is.
  if (outcome.kind !== 'checked') {
    // Not checked, the import stands as its notice said: Route ready again.
    if (outcome.kind === 'limit')
      report(
        'Route imported. The track could not be checked against the roads now.',
      );
    else ready();
    return;
  }
  const { check } = outcome;
  if (!check.glitches && !check.aligned) {
    ready();
    trackChecks.set(raw, check);
    renderRoute(raw);
    return;
  }
  report('Track aligned to the roads.');
  const points = structuredClone(state.points);
  adoptAligned(check, { route: raw, points }, autoStops);
}
/**
 * Shows a track aligned to the roads, keeping the recording for Keep the
 * recorded track. Automatic stops are placed again on it, so none sits on a
 * removed glitch; otherwise the start and end follow it onto the street.
 */
function adoptAligned(
  check: TrackCheck,
  raw: { route: Route; points: Point[] },
  autoStops: boolean,
) {
  const route = check.route;
  trackChecks.set(route, { ...check, raw });
  if (check.elevations) recordedElevation.set(route, check.elevations);
  const left = leftWaypoints.get(raw.route);
  if (left) leftWaypoints.set(route, left);
  const flat = route.segments.flat();
  if (autoStops) {
    const stops = trackStops(flat);
    state.points = stops.points;
    rememberAutomaticStops(stops.points);
    rememberLegs(route, legsAt(route.segments, stops.indices));
  } else {
    const ends = [state.points[0], state.points.at(-1)];
    if (ends[0]?.coord) ends[0].coord = flat[0];
    if (ends[1]?.coord) ends[1].coord = flat.at(-1)!;
  }
  current = route;
  syncUrl();
  renderPoints();
  renderRoute(route);
}
/**
 * Calculate route on an imported track: the road it follows, from map
 * matching, with its directions; stretches no road explains stay as
 * recorded and are flagged. Never a different road in place of the track.
 */
async function followImported(base: Route) {
  const { token, controller } = newCheck();
  const fresh = () => token === checkRevision && current === base;
  status('Calculating…');
  $<HTMLButtonElement>('calculate').disabled = true;
  // A track already aligned is matched again from its recording, whose
  // pieces are cached: the same road, now with its directions.
  const raw = trackChecks.get(base)?.raw;
  const source = raw?.route ?? base;
  const outcome = await routeTask(
    base,
    (signal) =>
      checkTrack(
        source,
        state.valhalla,
        'follow',
        state.points.flatMap((p) => (p.coord ? [p.coord] : [])),
        recordedElevation.get(source),
        fresh,
        signal,
      ),
    controller,
  );
  if (!fresh()) return;
  updateSelection();
  if (outcome.kind !== 'checked' || !outcome.check.complete) {
    status(
      outcome.kind === 'limit'
        ? ROAD_DATA_LIMIT
        : 'The route could not be calculated along the imported track now. The imported track is kept.',
      true,
    );
    return;
  }
  const { check } = outcome;
  if (raw || check.aligned || check.glitches)
    adoptAligned(
      check,
      raw ?? { route: base, points: structuredClone(state.points) },
      false,
    );
  else {
    trackChecks.set(check.route, check);
    current = check.route;
    renderRoute(check.route);
  }
  status('Route calculated along the imported track.');
}
function renderRoute(route: Route) {
  cancelRouteWork(route);
  routeSeen = true;
  showCalculate(route);
  undoHistory.attach(route);
  routeDrag.reset();
  // Automatic stops are named by their place on this route (#208).
  state.points.forEach((point, i) => {
    const input = optionalById<HTMLInputElement>(`location-${i}`);
    if (input && document.activeElement !== input && !drafts.has(point))
      input.value = pointValue(point, route);
  });
  trackBase =
    isImportedRoute(route) && state.points.every((p) => p.coord)
      ? { route, points: state.points.map((p) => p.coord!) }
      : null;
  drawRoute(route);
  setOffTrack(
    (trackChecks.get(route)?.off ?? []).flatMap((o) =>
      o.coords.map((c) => lineFeature(c)),
    ),
  );
  renderSummary(route);
  trackNotes(route);
  exportable(true);
  library.updateSaveButton();
  weather.render();
}
/**
 * The first point still to set, named by its role or its number in the
 * editor (#212): an empty field or typed text not yet resolved to a place.
 */
function missingPoint(): string | null {
  const i = state.points.findIndex((p) => !p.coord || dirty.has(p));
  if (i < 0) return null;
  if (i === 0)
    return state.points.at(-1)!.coord ? 'Set your start.' : EMPTY_PROMPT;
  if (i === state.points.length - 1) return 'Set your destination.';
  return `Set point ${i + 1}.`;
}
/**
 * After a failed calculation, Calculate route says Try again, beside the
 * message (#210): the same action on the same queue, never automatic.
 */
function routingFailed(failed: boolean) {
  routeFailed = failed;
  iconControl(
    $('calculate'),
    'refresh',
    failed ? 'Try again' : 'Calculate route',
  );
  showCalculate(current);
}
/**
 * Calculate route shows only where it does something (#296): Try again after
 * a failed calculation, and on an imported track, which it matches to the
 * roads again. Routing runs on its own after every edit otherwise.
 */
function showCalculate(route: Route | null) {
  $('calculate').hidden = !(
    routeFailed ||
    (route !== null && isImportedRoute(route))
  );
}
/** The much shorter route without Avoid unpaved roads, per route with it. */
const detours = new WeakMap<Route, Route>();
/** Routes already compared, so undo and cache hits never ask again. */
const detourTried = new WeakSet<Route>();
/**
 * Compares a calculated route with the one without Avoid unpaved roads, once
 * it has settled; the notice then offers that route, already in the cache. A
 * failure only leaves the notice out.
 */
function checkDetour(snapshot: State, route: Route, version: number) {
  if (detourTried.has(route) || !mayDetour(snapshot, route)) return;
  const isCurrent = () => version === revision && current === route;
  setTimeout(() => {
    if (!isCurrent()) return;
    detourTried.add(route);
    const plain = allowingUnpaved(snapshot),
      cached = routingCache.get(plain);
    (cached
      ? Promise.resolve(cached)
      : routeTask(route, (signal) => unpavedRoute(snapshot, isCurrent, signal))
    )
      .then((shorter) => {
        if (!isDetour(route.distance, shorter.distance)) return;
        if (!cached) routingCache.set(plain, shorter);
        detours.set(route, shorter);
        if (current === route) renderSummary(route);
      })
      .catch(() => undefined);
  }, DETOUR_DELAY);
}
/** Milliseconds a route settles before it is compared. */
const DETOUR_DELAY = 2000;
/** A route that failed offline is calculated when the connection returns, once. */
const routeOnline = onlineAttempt();
/**
 * Milliseconds a route is awaited before the status says so and offers
 * Cancel: about four times the slowest answer measured from the public
 * routers (1.9 s). Text only: the requests keep their 30 s deadline.
 */
const STILL_WAITING = 8000;
/** Cancels the route calculation under way, if any. */
let routingAbort: AbortController | null = null;
let waitingTimer: ReturnType<typeof setTimeout> | undefined;
function stopWaiting() {
  clearTimeout(waitingTimer);
  $('cancel-route').hidden = true;
}
/**
 * A new route edit, typed text, import or opened route: any answer for the
 * one before is dropped (`revision`), and its requests under way (the route,
 * and the work of the route shown) are cancelled so the routing queue moves
 * on at once.
 */
function newRevision() {
  revision++;
  routingAbort?.abort();
  routingAbort = null;
  cancelRouteWork();
  stopWaiting();
}
function changed(preserveEditor = false, forceRouting = false) {
  weather.invalidate();
  newRevision();
  routingFailed(false);

  current = null;
  routeDrag.reset();
  pointPopup.close();
  exportable(false);
  clearTimeout(timer);
  syncUrl();
  if (preserveEditor) {
    updateSelection();
    renderMarkers();
    markEmptyPlan();
  } else renderPoints();
  settings();
  line.clearLayers();
  clearSummary();
  const missing = missingPoint();
  if (missing) {
    status(missing);
    return;
  }
  status('Updating…');
  const version = revision;
  const snapshot = structuredClone(state);
  // Calculate route asks for a fresh router result over the whole route.
  const base = forceRouting ? null : trackBase;
  timer = setTimeout(() => {
    status('Calculating…');
    $<HTMLButtonElement>('calculate').disabled = true;
    const isCurrent = () => version === revision;
    const controller = new AbortController();
    routingAbort = controller;
    // A slow answer is still awaited: the status only says so, with Cancel.
    waitingTimer = setTimeout(() => {
      if (!isCurrent()) return;
      status('Still waiting for the server…');
      $('cancel-route').hidden = false;
    }, STILL_WAITING);
    const route = (s: State) => {
      const cached = forceRouting ? undefined : routingCache.get(s);
      return cached
        ? Promise.resolve(cached)
        : calculate(s, isCurrent, undefined, undefined, controller.signal).then(
            (r) => {
              if (isCurrent()) routingCache.set(s, r);
              return r;
            },
          );
    };
    // Imported tracks keep every unchanged leg; only edited legs are rerouted.
    void (
      base
        ? routeKeepingLegs(snapshot, base, route).then(
            (r) => r ?? route(snapshot),
          )
        : route(snapshot)
    )
      .then((route) => {
        if (version !== revision) return;
        stopWaiting();
        const first = !routeSeen && !activityCoords();
        current = route;
        renderRoute(route);
        routingFailed(false);
        status('Route ready.');
        track('route_planned', { points: pointsRange(snapshot.points.length) });
        checkDetour(snapshot, route, version);
        updateSelection();
        // Points placed on the map are already in view at the chosen zoom:
        // their first route moves the map only when part of it is hidden.
        if (
          version === fitRevision ||
          (first &&
            !(
              state.points.every((p) => mapPlaced.has(p)) &&
              routeFit.shows(route.segments.flat())
            ))
        )
          fit();
      })
      .catch((e: unknown) => {
        if (version !== revision) return;
        stopWaiting();
        updateSelection();
        // One new attempt when the browser is back online, if nothing
        // changed meanwhile: a single request, not a retry loop.
        if (
          routeOnline(() => {
            if (version === revision) changed(true, forceRouting);
          })
        ) {
          status(
            'No connection. The route will be calculated when the connection returns.',
            true,
          );
          return;
        }
        status(
          e instanceof Error
            ? e.message
            : 'Routing server unavailable. Please try again.',
          true,
        );
        routingFailed(true);
      });
  }, 900);
}
/** A stop added from the route line, between the points of its leg. */
function insertStop(index: number, coord: Coord) {
  if (editBlocked() || state.points.length >= MAX_POINTS) return;
  state.points.splice(index, 0, { name: '', coord });
  state.points[index].name = pointLabel(index);
  selected = index;
  changed();
}
const routeDrag = setupRouteDrag(map, {
  // Only a current route of set points takes a stop from its line.
  route: () =>
    current &&
    !locked &&
    !activityCoords() &&
    !crosshair.active &&
    !dirty.size &&
    state.points.length < 50 &&
    state.points.every((p) => p.coord)
      ? current
      : null,
  points: () => state.points.map((p) => p.coord!),
  insert: insertStop,
  place: (index, coord) => {
    if (placementMode() !== 'crosshair' || editBlocked()) return false;
    const before = revision;
    inserting = true;
    crosshair.start(coord, index + 1, (chosen) => {
      inserting = false;
      // A later edit wins: the leg may not be there any more.
      if (chosen && revision === before) insertStop(index, chosen);
    });
    return true;
  },
  loupe,
});
setupPointMenu(map, {
  click: (coord) => {
    if (!crosshair.active && clickPlaces())
      setPoint(state.points[selected], selected, coord);
  },
  editable: () => !editBlocked() && !crosshair.active,
  elevation: (coord) => elevation.queryPoint(coord),
  dismiss: () => elevation.closePoint(),
});
// Cancel stops the calculation under way: no fallback router is asked, and
// Try again calculates the route again.
$('cancel-route').onclick = () => {
  newRevision();
  updateSelection();
  status('Calculation cancelled.');
  routingFailed(true);
};
$('calculate').onclick = () => {
  if (editBlocked()) return;
  const missing = missingPoint();
  if (missing) {
    status(missing, true);
    return;
  }
  // Without a connection the request can only fail: keep the route on screen.
  if (!navigator.onLine) {
    // Nothing failed: the route is intact, so this is information, not an error.
    status(
      'No connection. The route on screen is kept; calculate it again when you are back online.',
    );
    return;
  }
  // An imported track is matched to the roads it follows, never rerouted.
  if (current && isImportedRoute(current)) {
    void followImported(current);
    return;
  }
  changed(false, true);
};
/** Shows an undone or redone step, with the exact route it had. */
function restore(step: State, message: string) {
  state = step;
  const restoredLanguage = state.language ?? getLanguage();
  state.language = restoredLanguage;
  setLanguage(restoredLanguage);
  $<HTMLSelectElement>('language').value = restoredLanguage;
  drafts = new WeakMap();
  dirty.clear();
  selected = Math.max(
    0,
    state.points.findIndex((p) => !p.coord),
  );
  const cached = undoHistory.attachment;
  changed();
  if (cached) {
    clearTimeout(timer);
    current = cached;
    renderRoute(cached);
  }
  status(message);
}
/**
 * Undo or Redo, keeping keyboard focus on the page's controls: a focused
 * button the step leaves unavailable hands focus to the other one, else to
 * Lock editing, else to a point field (no map, or Lock in a closed menu),
 * rather than losing it to the page. Focus elsewhere stays where it is.
 */
function historyStep(id: 'undo' | 'redo', step: () => void) {
  const button = $<HTMLButtonElement>(id);
  button.onclick = () => {
    const focused = document.activeElement === button;
    step();
    if (!focused || !button.disabled) return;
    // Shown as route-fit.ts tells it, which every browser supports (Safari
    // has checkVisibility only from 17.4): laid out and not made invisible.
    const usable = (element: HTMLElement) =>
      !(element as HTMLButtonElement).disabled &&
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== 'hidden';
    [
      $(id === 'undo' ? 'redo' : 'undo'),
      $('lock'),
      ...$('points').querySelectorAll<HTMLElement>('input'),
    ]
      .find(usable)
      ?.focus();
  };
}
historyStep('undo', () => {
  if (editBlocked()) return;
  if (dirty.size) {
    dirty.clear();
    drafts = new WeakMap();
    changed();
    status('Change undone.');
    return;
  }
  if (!undoHistory.canUndo) return;
  library.undoing(undoHistory.mark);
  restore(undoHistory.undo()!, 'Change undone.');
});
historyStep('redo', () => {
  if (editBlocked() || dirty.size || !undoHistory.canRedo) return;
  const next = undoHistory.redo()!;
  library.redone(undoHistory.mark);
  restore(next, 'Change redone.');
});
window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  // Undo and Redo edit the route, so only where it shows: in Plan.
  if (
    currentArea() !== 'plan' ||
    !(e.ctrlKey || e.metaKey) ||
    (e.target instanceof Element &&
      e.target.closest('input,textarea,[contenteditable]'))
  )
    return;
  // Ctrl+Y redoes too; with the Mac's command key it belongs to the browser.
  const redo = key === 'z' ? e.shiftKey : key === 'y' && e.ctrlKey;
  if (key !== 'z' && !redo) return;
  e.preventDefault();
  $(redo ? 'redo' : 'undo').click();
});
$('add').onclick = () => {
  if (editBlocked() || state.points.length >= MAX_POINTS) return;
  state.points.splice(state.points.length - 1, 0, {
    name: `Stop ${state.points.length - 1}`,
    coord: null,
  });
  selected = state.points.length - 2;
  changed();
};
$('reverse').onclick = () => {
  if (editBlocked()) return;
  state.points.reverse();
  selected = 0;
  changed();
};
$('roundtrip').onclick = () => {
  if (editBlocked()) return;
  if (state.points.length * 2 - 1 > MAX_POINTS) {
    status('A round trip would exceed the 50-point limit.', true);
    return;
  }
  state.points.push(...structuredClone(state.points.slice(0, -1).reverse()));
  state.points.at(-1)!.name = 'Return to start';
  changed();
  status('Round trip added. Check stops on divided roads.');
};
$('fit').onclick = fit;
/** Unit selects in Settings; Automatic names what this device resolves to. */
function unitSelects() {
  const found = detectedUnits();
  const label = (id: string, texts: string[]) =>
    texts.forEach((text, i) => {
      $<HTMLSelectElement>(id).options[i].textContent = t(text);
    });
  label('distance-units', [
    `Auto (${found.distance === 'imperial' ? 'mi' : 'km'})`,
    'Kilometers',
    'Miles',
  ]);
  label('temperature-units', [
    `Auto (${found.temperature === 'fahrenheit' ? '°F' : '°C'})`,
    'Celsius',
    'Fahrenheit',
  ]);
  label('point-placement', ['Magnifier', 'Crosshair']);
  $<HTMLSelectElement>('distance-units').value = chosenDistanceUnits();
  $<HTMLSelectElement>('temperature-units').value = chosenTemperatureUnits();
}
// Units are device preferences applied at once: no rerouting or new requests.
$<HTMLSelectElement>('distance-units').onchange = () => {
  rememberDistanceUnits(
    $<HTMLSelectElement>('distance-units').value as DistanceChoice,
  );
  trackPreference('units');
  const units = distanceUnits();
  // Switching units keeps the speed on a notch of the new scale (the default
  // of one system becomes the other's).
  speedKmh = convertSpeedUnits(speedKmh, previousUnits, units);
  previousUnits = units;
  rememberSpeedKmh(speedKmh);
  settings();
  if (current) renderRoute(current);
  activityView.refresh();
  void library.refreshSavedRoutes();
};
$<HTMLSelectElement>('temperature-units').onchange = () => {
  rememberTemperatureUnits(
    $<HTMLSelectElement>('temperature-units').value as TemperatureChoice,
  );
  trackPreference('units');
  if (current) renderRoute(current);
  activityView.refresh();
};

// The road options change the route: it is calculated again (an imported
// track keeps its legs), and undo restores the previous one.
$<HTMLInputElement>('prefer').onchange = () => {
  if (editBlocked()) return settings();
  state.prefer = $<HTMLInputElement>('prefer').checked;
  trackPreference('prefer_main_roads');
  changed(true);
};
$<HTMLInputElement>('avoid-unpaved').onchange = () => {
  if (editBlocked()) return settings();
  trackPreference('avoid_unpaved');
  setAvoidUnpaved($<HTMLInputElement>('avoid-unpaved').checked);
};
/** Avoid unpaved roads changes the route, from Trip options or its notice. */
function setAvoidUnpaved(avoid: boolean) {
  if (avoid) delete state.avoidUnpaved;
  else state.avoidUnpaved = false;
  changed(true);
}
/**
 * The name field is the summary's title on wide screens: it wraps like a
 * title, up to three lines, and holds one line of text (Enter ends it).
 */
function fitRouteName() {
  const field = $<HTMLTextAreaElement>('route-name');
  const height = measureApart(field, (copy) => {
    copy.style.height = '';
    // Unnamed, it is as tall as the route's ends it shows.
    copy.value = field.value || field.placeholder;
    return copy.scrollHeight;
  });
  field.style.height = `${height + 2}px`;
}
function showRouteName(name: string) {
  $<HTMLTextAreaElement>('route-name').value = name;
  fitRouteName();
}
$<HTMLTextAreaElement>('route-name').onkeydown = (event) => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  $('route-name').blur();
};
$<HTMLTextAreaElement>('route-name').oninput = () => {
  const field = $<HTMLTextAreaElement>('route-name');
  if (/[\r\n]/.test(field.value))
    field.value = field.value.replace(/[\r\n]+/g, ' ');
  fitRouteName();
  state.name = field.value.trim();
  library.updateSaveButton();
};
// Its width changes with the layout, and with it the lines it takes.
new ResizeObserver(fitRouteName).observe($('route-name'));
/** The route takes the Route name field's name, in the link and undo. */
/**
 * The route's name on the closed sheet's handle, its first line: the ends
 * when it has none. The handle's description, so said in full.
 */
function peekName() {
  $('peek-name').replaceChildren(...(current ? routeTitle() : []));
}
function renameRoute() {
  state.name = $<HTMLTextAreaElement>('route-name').value.trim();
  peekName();
  syncUrl();
  if (current) undoHistory.attach(current);
}
$<HTMLTextAreaElement>('route-name').onchange = renameRoute;
/** The route's exports (GPX and the courses) follow the route shown. */
function exportable(ready: boolean) {
  for (const id of [
    'download',
    'download-tcx',
    'download-fit',
    'share-image',
    'print-route',
  ])
    $<HTMLButtonElement>(id).disabled = !ready;
}
const exportName = () => {
  const points = namedEnds(state.points);
  return state.name || `${points[0].name} to ${points.at(-1)!.name}`;
};
/**
 * Elevation of every track point for the exports, from what the page already
 * has: recorded in the imported file, else the profile Elevation loaded for
 * this route. Never a request (#290).
 */
function exportElevations(route: Route) {
  const recorded = recordedElevation.get(route);
  if (recorded) return recorded;
  const loaded = elevation.profile();
  return loaded?.source === 'terrain'
    ? trackElevations(route.segments, loaded.profile)
    : undefined;
}
/** Elevation is never requested for an export: say when it is missing. */
const WITHOUT_ELEVATION = 'Download started, without elevation.';
const SHARED_WITHOUT_ELEVATION = 'Shared without elevation.';
/**
 * The Export menu says beforehand when the file would go without elevation:
 * neither recorded nor loaded by Elevation.
 */
function refreshExportElevation() {
  $('export-no-elevation').hidden = !current || exportsElevation(current);
}
/** Whether a file of the route carries elevation: recorded or loaded. */
function exportsElevation(route: Route) {
  return (
    recordedElevation.has(route) || elevation.profile()?.source === 'terrain'
  );
}
function gpxContent(): string {
  return generateGpx(
    current!,
    state.points,
    exportName(),
    undefined,
    exportElevations(current!),
  );
}
/** The course formats: how each is written, shared and announced. */
const COURSES = {
  tcx: {
    generate: generateTcx,
    types: TCX_TYPES,
    downloadType: TCX_DOWNLOAD,
    downloaded: 'TCX download started.',
  },
  fit: {
    generate: generateFit,
    types: FIT_TYPES,
    downloadType: FIT_DOWNLOAD,
    downloaded: 'FIT download started.',
  },
};
/**
 * A course with the route's turns, TCX (#288) or FIT. An imported track
 * without directions gets them as the Itinerary does, on this explicit
 * choice.
 */
async function exportCourse(format: keyof typeof COURSES, share: boolean) {
  const course = COURSES[format];
  const route = current;
  if (!route) return;
  await addDirections(route, true);
  if (current !== route) return;
  const cues = courseCues(
    route,
    state.points,
    (i) =>
      t(generatedName(state.points[i]) ? pointLabel(i) : state.points[i].name),
    t,
  );
  const result = await exportFile(
    course.generate(route, exportName(), cues, {
      speedKmh,
      // The course starts at the departure, as the planner's times do.
      ...(Number.isFinite(departureTime())
        ? { date: new Date(departureTime()) }
        : {}),
      elevations: exportElevations(route),
    }),
    filename(state.points, state.name, format),
    { share, types: course.types, downloadType: course.downloadType },
  );
  // A cancelled share says nothing, as the GPX export (#452).
  if (result === 'cancelled') return;
  track('file_exported', { format, kind: 'course' });
  if (missingDirections(route))
    exported(
      result,
      'error',
      'Course exported without turns: directions are not available now.',
    );
  else exported(result, null, course.downloaded, route);
}
/**
 * Says how an export went, as a notice from Export: a download started (the
 * browser saves the file; nothing here knows when), or a file handed to the
 * share sheet, which says nothing more. The file's own caveats come first.
 */
function exported(
  result: 'shared' | 'downloaded',
  kind: 'error' | null,
  message: string,
  route?: Route,
) {
  const from = $('export');
  if (kind) notify({ kind, message, from });
  else if (route && !exportsElevation(route))
    notify({
      kind: 'warning',
      message:
        result === 'shared' ? SHARED_WITHOUT_ELEVATION : WITHOUT_ELEVATION,
      from,
    });
  else if (result === 'downloaded') notify({ kind: 'success', message, from });
}
function exportGpx(share: boolean) {
  if (!current) return;
  const name = filename(state.points, state.name);
  void exportFile(gpxContent(), name, {
    share,
    types: GPX_TYPES,
    downloadType: GPX_DOWNLOAD,
  }).then((result) => {
    if (result === 'cancelled') return;
    track('file_exported', { format: 'gpx', kind: 'track' });
    exported(result, null, 'GPX download started.', current!);
  });
}
// Desktop browsers that can share files offer Share beside the download.
$('share-file').onclick = () => {
  const format = exportFormat();
  if (format === 'gpx') exportGpx(true);
  else void exportCourse(format, true);
};
$('download-tcx').onclick = () => void exportCourse('tcx', shareExports);
$('download-fit').onclick = () => void exportCourse('fit', shareExports);
$('download').onclick = () => exportGpx(shareExports);
$('share').onclick = (event) => {
  const link = routeLink();
  if (!link) {
    // Nothing copied: the menu stays open on the files to share (#445).
    // The snackbar alone says it.
    event.stopPropagation();
    notify({
      kind: 'warning',
      message: 'Link not copied: route too long. Share the file instead.',
      from: $('share'),
    });
    return;
  }
  // The menu closes on the tap: Dismiss returns to Export.
  void navigator.clipboard
    .writeText(link)
    .then(() => {
      track('route_shared');
      notify({
        kind: current && isImportedRoute(current) ? 'info' : 'success',
        message:
          current && isImportedRoute(current)
            ? 'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.'
            : 'Link copied.',
        from: $('export'),
      });
    })
    .catch(() =>
      notify({
        kind: 'error',
        message: 'Copy the link from your address bar.',
        from: $('export'),
      }),
    );
};
/**
 * A file read by Import, used as the route: its geometry, names and recorded
 * elevation; times and sensor values are not kept.
 */
function adoptImport(parsed: ParsedTrack) {
  const imported = importParsed(parsed);
  newRevision();
  clearTimeout(timer);
  dirty.clear();
  drafts = new WeakMap();
  state.points = imported.points;
  library.forgetSaved();
  // A file without a name gets one in the current interface language.
  state.name = imported.name || t('Imported route');
  selected = 0;
  weather.invalidate();
  current = imported.route;
  leftWaypoints.set(current, imported.leftWaypoints);
  if (imported.elevations) recordedElevation.set(current, imported.elevations);
  if (imported.indices) {
    rememberLegs(current, legsAt(current.segments, imported.indices));
    rememberAutomaticStops(imported.points);
  }
  syncUrl();
  renderPoints();
  settings();
  renderRoute(current);
  fit();
  status('Route ready.', false, false);
  importNotice = notify({
    kind: 'info',
    message: 'Route imported. Edits recalculate only the changed sections.',
  });
  void checkImported(current, imported.automaticStops);
}
/** The file the open activity came from, for Use as route. */
let activityFile: ParsedTrack | null = null;
/** Takes away the last import's notice, once a newer import says otherwise. */
let importNotice = () => {};
/** An import that failed: its error, never with an earlier import's notice. */
const importFailed = (message: string) => {
  importNotice();
  status(message, true);
};
$<HTMLInputElement>('import').onchange = () => {
  const file = $<HTMLInputElement>('import').files?.[0];
  if (!file) return;
  if (editBlocked()) {
    $<HTMLInputElement>('import').value = '';
    return;
  }
  if (file.size > 10_000_000) {
    importFailed('Choose a file smaller than 10 MB.');
    return;
  }
  void file
    .arrayBuffer()
    .then((buffer) => {
      const parsed = readTrackFile(new Uint8Array(buffer));
      track('track_imported', {
        format: parsed.format.toLowerCase() as Lowercase<typeof parsed.format>,
      });
      // A recording with times opens as an activity (#156), apart from the
      // planned route; any other file becomes the route, as before.
      const activity = activityOf(parsed);
      if (!activity) {
        adoptImport(parsed);
        return;
      }
      activityFile = parsed;
      activityView.show(
        activity,
        file.name.replace(/\.(gpx|fit|tcx)(\.gz)?$/i, ''),
      );
    })
    .catch((e: unknown) => importFailed((e as Error).message))
    .finally(() => {
      $<HTMLInputElement>('import').value = '';
    });
};
window.addEventListener('hashchange', (event) => {
  // Back from Help or What's new: the route on screen is the one to keep, and
  // the address was already brought up to date with it (src/app-pages.ts).
  if (new URL(event.oldURL).pathname !== new URL(event.newURL).pathname) return;
  try {
    state = withOwnServers(decodeState(location.hash));
    library.forgetSaved();
    // A link stores points, not imported geometry: route it from scratch.
    trackBase = null;
    const lang = state.language ?? getLanguage();
    state.language = lang;
    setLanguage(lang);
    settings();
    $<HTMLSelectElement>('language').value = lang;
    selected = 0;
    changed();
    fitRevision = revision;
    fit();
  } catch {
    status('Invalid route link. Your current route has been kept.', true);
  }
});
settings();
renderPoints();
// A reload during navigation shows the route that was being followed, as it
// was (a link would recalculate it), and offers to continue (#138).
const resumable = resumableNavigation(location.hash, Date.now());
if (resumable) {
  current = resumable.route;
  renderRoute(current);
} else if (state.points.every((p) => p.coord)) changed();
fitRevision = revision;
fit();

const initialLanguage: Language = isLanguage(linkedLanguage)
  ? linkedLanguage
  : (state.language ?? preferredLanguage());
state.language = initialLanguage;
$<HTMLSelectElement>('language').value = initialLanguage;
setLanguage(initialLanguage);
history.replaceState(
  history.state,
  '',
  location.pathname + languageQuery(initialLanguage) + location.hash,
);
linkPages(initialLanguage, addressHash(state));
renderPoints();
observeTranslations();
watchConnection($('offline-notice'));
markHomeScreenApp();
removeServiceWorker();
startAnalytics();
$<HTMLSelectElement>('language').onchange = () => {
  const lang = $<HTMLSelectElement>('language').value as Language;
  rememberLanguage(lang);
  trackLanguage(lang);
  state.language = lang;
  setLanguage(lang);
  settings();
  linkPages(lang, addressHash(state));
  renderPoints();
  if (current) renderRoute(current);
  // The legend fits its line again in the new language's words.
  overlays.refresh();
  activityView.refresh();
  syncUrl();
  void library.refreshSavedRoutes();
};

function updateSpeedEstimate() {
  if (current) renderRoute(current);
  // A route still calculating or failed keeps its own status.
  const missing = current ? null : missingPoint();
  if (current || missing) status(missing ?? 'Route ready.');
}
/** The chosen speed in the slider's value, readout and accessible text. */
function showSpeed(value: number) {
  const input = $<HTMLInputElement>('average-speed');
  input.setAttribute('aria-valuenow', String(value));
  input.setAttribute(
    'aria-valuetext',
    withUnit(value, distanceUnits() === 'imperial' ? 'mph' : 'km/h'),
  );
  $('average-speed-value').textContent = String(value);
}
$<HTMLInputElement>('average-speed').oninput = () => {
  const notches = speedNotches(distanceUnits());
  const index = Number($<HTMLInputElement>('average-speed').value);
  const value = notches[Math.max(0, Math.min(notches.length - 1, index))];
  speedKmh = speedToKmh(value, distanceUnits());
  rememberSpeedKmh(speedKmh);
  showSpeed(value);
  updateSpeedEstimate();
};
// Counted once the slider is let go, not at every notch it passes.
$<HTMLInputElement>('average-speed').onchange = () => trackPreference('speed');
void library.refreshSavedRoutes();
void library.refreshFavorites();
library.updateSaveButton();

/** Opens a saved route as it was stored: no routing request. */
function openSavedRoute(record: SavedRoute): boolean {
  if (editBlocked()) return false;
  const language = state.language;
  newRevision();
  clearTimeout(timer);
  dirty.clear();
  drafts = new WeakMap();
  // Validation strips legacy fields such as a stored average speed.
  state = withOwnServers(validateState(structuredClone(record.state)));
  if (language) state.language = language;
  else delete state.language;
  selected = 0;
  weather.invalidate();
  current = structuredClone(record.route);
  savedOrigin = current;
  // A saved route does not say which stops were automatic: on a saved
  // imported track, its unnamed stops are taken to be.
  if (isImportedRoute(current)) rememberAutomaticStops(state.points);
  // Tried before and the road had changed: show that, ask nothing.
  if (record.directionsChecked) {
    directionsAsked.set(current, Promise.resolve());
    directionsStatus.set(current, ROAD_CHANGED);
  }
  syncUrl();
  library.showSaved(record.id, undoHistory.mark);
  settings();
  renderPoints();
  renderRoute(current);
  fit();
  // The route on screen shows it opened: said once, with no bar, and
  // unsaid in the status line.
  status('Route ready.', false, false);
  say('Saved route opened.');
  void library.refreshSavedRoutes();
  return true;
}

/** What a part of the page that could not load says. */
const OFFLINE_PART =
  'This needs a connection. Try again when you are back online.';
setupPanel(map);
setupAreas({ account: import.meta.env.ACCOUNTS });
// One tap on the navigation also closes the menu of the field being typed in.
$('app-nav').addEventListener('click', closeSuggestions);
areaChanges.addEventListener('change', closeSuggestions);
setupRouteTabs({ elevationInStrip: () => !compactLayout() });
stopTapHoldLoupe();
keepPageScale();
// Guided navigation (#31): its switches are set up with the page, since
// Settings shows them; the navigation screen itself loads on its first use,
// or once the page is idle so it still opens if the connection drops later.
const switches = navigationSwitches({
  locale: pageLocale,
  screen: $<HTMLDialogElement>('nav-screen'),
});
const navigation = onDemand(() =>
  import('./navigation-ui').then(({ setupNavigation }) =>
    setupNavigation({
      route: () => current,
      state: () => state,
      speedKmh: () => speedKmh,
      locale: pageLocale,
      status,
      switches,
      attention: () => (current ? stretchesOf(current) : null),
    }),
  ),
);
// Navigation is offered exactly when the route can be downloaded: a route
// is on screen and no edit has made it stale. Simulate route (#154)
// replays the same route on the navigation screen.
const navigate = $<HTMLButtonElement>('navigate'),
  travel = $<HTMLButtonElement>('travel-route'),
  download = $<HTMLButtonElement>('download');
const syncNavigate = () =>
  (navigate.disabled = travel.disabled = download.disabled || !current);
new MutationObserver(syncNavigate).observe(download, {
  attributes: true,
  attributeFilter: ['disabled'],
});
syncNavigate();
navigate.onclick = () => void navigation().then((screen) => screen?.navigate());
travel.onclick = () => void navigation().then((screen) => screen?.travel());
if (resumable)
  void navigation().then((screen) => screen?.offerResume(resumable.progress));
else whenIdle(() => void navigation());
// The account's sync, which asks nothing without a current sign-in, and in
// a build for an environment with accounts (wrangler.jsonc), My account in
// the main navigation: loaded once the page is idle or when the area is
// first shown, it shows its sign-in only while the area does.
whenIdle(setupSync);
if (import.meta.env.ACCOUNTS) {
  const account = onDemand(() =>
    import('./account-ui').then(({ setupAccount }) => setupAccount()),
  );
  areaChanges.addEventListener('change', (event) => {
    const { from, to } = (event as AreaChange).detail;
    if (to === 'account') {
      if ($('account-offline').textContent) holdPlace('account', true);
      void account().then((area) => {
        if (area) return area.enter();
        holdPlace('account', false, t(OFFLINE_PART));
      });
    } else if (from === 'account') void account().then((area) => area?.leave());
  });
  whenIdle(() => void account());
}
setupPages({
  hash: () => addressHash(state),
  restoreAddress: () => writeAddress(addressHash(state)),
  offline: OFFLINE_PART,
});
// The area shown before a reload, then the one chosen on Help or What's new
// (src/area-return.ts); My account only
// in a build that has it.
showArea(rememberedArea(), { focus: false });
acceptArea((area) => {
  if (!$(`nav-${area}`).hidden) showArea(area, { focus: false });
});
const activityView = setupActivityView({
  map,
  overlays,
  locale: pageLocale,
  fit,
  replay: (activity, back) => {
    track('replay_started');
    void navigation().then((screen) => screen?.replayActivity(activity, back));
  },
  useAsRoute: () => {
    const parsed = activityFile;
    activityFile = null;
    if (parsed) adoptImport(parsed);
  },
  restore: () => {
    activityFile = null;
    if (current) renderSummary(current);
    else {
      $('peek-main').textContent = '';
      $('peek-name').replaceChildren();
    }
    status('Activity closed. The planned route is as you left it.');
  },
  status,
});
activityCoords = activityView.coords;
openActivity = activityView.current;
/**
 * The route's link, brought up to date, or null when too long to share or
 * too large for the address.
 */
const routeLink = () => {
  syncUrl();
  return addressFits && location.hash.length <= MAX_SHARED_LINK
    ? location.href
    : null;
};
/** The route's title as text: its name, else its ends' names, else Route. */
const titleText = () =>
  state.name ||
  (state.points.some(generatedName)
    ? t('Route')
    : `${state.points[0].name} ${t('to')} ${state.points.at(-1)!.name}`);
/**
 * A part of the page loaded on its first use: the import and its setup run
 * once; an import that fails (no connection) says so and is tried again on
 * the next use.
 */
function onDemand<T>(load: () => Promise<T>): () => Promise<T | null> {
  let loading: Promise<T> | null = null;
  return () =>
    (loading ??= load()).catch(() => {
      loading = null;
      status(OFFLINE_PART);
      return null;
    });
}
/**
 * Route image and Share image (#45): the route as a boarding pass, or the
 * activity, loaded on its first use.
 */
const shareImage = onDemand(() =>
  import('./share-image-ui').then(({ setupShareImage }) =>
    setupShareImage({
      state: () => state,
      route: () => current,
      speedKmh: () => speedKmh,
      weather: () => weather.shared(),
      profile: () => elevation.profile(),
      activity: activityView.current,
      title: titleText,
      placeName: (i) =>
        generatedName(state.points[i]) ? null : state.points[i].name,
      link: routeLink,
      fileName: (extension) => filename(state.points, state.name, extension),
      locale: pageLocale,
    }),
  ),
);
$('share-image').onclick = () =>
  void shareImage().then((sheet) => sheet?.open('route'));
/**
 * Print route (#25): the summary, turn by turn and the weather on paper,
 * loaded on its first use; until then there is no sheet to refresh.
 */
let printing: ReturnType<typeof printRoute> | null = null;
const printRoute = onDemand(() =>
  import('./print-ui').then(({ setupPrint }) =>
    setupPrint({
      state: () => state,
      route: () => current,
      speedKmh: () => speedKmh,
      weather: () => weather.printed(),
      samples: () => weather.shared(),
      profile: () => elevation.profile(),
      title: titleText,
      pointName: (i) =>
        generatedName(state.points[i])
          ? (stopLabel(state.points[i]) ?? t(pointLabel(i)))
          : state.points[i].name,
      surface: surfaceOf,
      shoulders: shouldersOf,
      crossings: crossingsOf,
      attention: () => (current ? attentionOf(current) : null),
      link: routeLink,
      addDirections,
      fileName: (extension) => filename(state.points, state.name, extension),
      locale: pageLocale,
    }),
  ),
);
$('print-route').onclick = () =>
  void (printing = printRoute()).then((sheet) => sheet?.open());
refreshPrint = () => void printing?.then((sheet) => sheet?.refresh());
$('activity-share').onclick = () =>
  void shareImage().then((sheet) => sheet?.open('activity'));
// Settings always show the values in use; unapplied edits are dropped.
areaChanges.addEventListener('change', (event) => {
  if ((event as AreaChange).detail.to !== 'settings') return;
  settings();
  switches.syncSetting();
});
// Services in Settings (#51): the address each service is asked at.
setupServices({
  address: (id) => {
    switch (id) {
      case 'valhalla':
      case 'osrm':
      case 'nominatim':
        return state[id];
      case 'photon':
        return defaultPhotonUrl;
      case 'open-meteo':
        return DEFAULT_WEATHER_URL;
      default:
        return mapServiceUrl(id) ?? null;
    }
  },
});
// Development in Settings, only in a development build (src/dev-mode.ts).
if (import.meta.env.ENV === 'dev')
  void import('./dev-settings').then(({ setupDevSettings }) =>
    setupDevSettings(),
  );
setupMapView(map, {
  hasRoute: () => state.points.some((p) => p.coord !== null),
});

setupMapLayers(map);
const placementSelect = $<HTMLSelectElement>('point-placement');
placementSelect.value = placementMode();
placementSelect.onchange = () => {
  rememberPlacementMode(placementSelect.value as PlacementMode);
  crosshair.cancel();
  renderMarkers();
};

setupMapControls(map);

function setLocked(value: boolean) {
  locked = value;
  $('lock').setAttribute('aria-pressed', String(locked));
  $('lock-notice').hidden = !locked;
  for (const id of ['reverse', 'roundtrip'])
    $<HTMLButtonElement>(id).disabled = locked;
  $<HTMLInputElement>('import').disabled = locked;
  library.syncLock();
  // Rebuild the editor and markers with the new read-only/draggable state.
  renderPoints();
  status(
    locked
      ? 'Route locked. Map, export and sharing still work.'
      : 'Editing unlocked.',
  );
}
$('lock').onclick = () => setLocked(!locked);
// The empty planner's ways to start (#306).
$('start-map').onclick = () => adjustPoint(state.points[0], true);
$('start-import').onclick = () => $('import').click();
$('unlock').onclick = () => {
  setLocked(false);
  // Upright phones keep it in the More map tools menu.
  ($('map-more').offsetParent ? $('map-more') : $('lock')).focus();
};
