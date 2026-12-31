import { pointsRange, track } from '../analytics';
import { departureError } from '../departure-time';
import {
  addressHash,
  avoidsUnpaved,
  decodeState,
  defaults,
  MAX_POINTS,
  MAX_SHARED_LINK,
  parseCoordinates,
  trackStops,
  validateState,
  type Coord,
  type ImportedTrack,
  type LeftWaypoints,
  type Point,
  type Route,
  type State,
} from '../core';
import {
  declineAutomaticDeparture,
  departureOf,
  isAutomaticDeparture,
  setAutomaticDeparture,
} from '../departure';
import { UndoHistory } from '../history';
import { ofShortCode, shortCode, t, type Language } from '../i18n';
import {
  getPosition,
  gpsPoint,
  setDevicePosition,
  locationError,
  positionView,
} from '../location';
import { onlineAttempt } from '../offline';
import { moveItem } from '../point-order';
import { routeDirections } from '../route-directions';
import {
  allowingUnpaved,
  calculate,
  isDetour,
  mayDetour,
  unpavedRoute,
} from '../routing';
import { RoutingCache } from '../routing-cache';
import type { SavedRoute } from '../saved-routes';
import { placeName } from '../search';
import { pointsOffRoad } from '../summary-words';
import type { TrackCheck } from '../track-check';
import {
  isImportedRoute,
  legsAt,
  rememberLegs,
  routeKeepingLegs,
} from '../track-legs';
import { StopLabels } from './stop-labels';
import { Store } from './store';

/** What compares a track with the roads: a file apart (`prepare`). */
const trackCheck = () => import('../track-check');

/** A route point as the panel and the map show it. */
export interface PointView {
  /** Its place in the lists React draws: the same while the point is. */
  key: number;
  coord: Coord | null;
  /** What its field shows: the text being typed, its name or coordinates. */
  value: string;
  name: string;
  /** Beside its number on the map: its place on the route, role or name. */
  title: string;
  /** Text typed and not resolved to a place yet: not on the map. */
  typed: boolean;
}
interface Status {
  text: string;
  error: boolean;
  /** Said elsewhere already, or before: shown and not said. */
  unsaid?: boolean;
}
/** A request to frame the route: another object, another request. */
interface Frame {
  /** Only when part of it is out of view (points placed on the map). */
  unlessShown: boolean;
}
export interface PlannerView {
  points: readonly PointView[];
  selected: number;
  /** A press on the map sets the point selected. */
  awaits: boolean;
  /** Editing is locked: the route is seen, saved and exported. */
  locked: boolean;
  name: string;
  route: Route | null;
  status: Status;
  frame: Frame | null;
  /** The last calculation failed: Try again shows. */
  failed: boolean;
  /** A server is taking long: Cancel shows. */
  waiting: boolean;
  /** Text typed in some field is not a place yet. */
  pending: boolean;
  canUndo: boolean;
  canRedo: boolean;
  prefersMainRoads: boolean;
  avoidsUnpaved: boolean;
  /** The points of the file that its import left out, while its track shows. */
  leftOut: LeftWaypoints | null;
  /** The route as its link holds it, '' when too large for the address. */
  hash: string;
  /** When the route leaves (ISO): chosen, or the next half hour. */
  departure: string | undefined;
  automaticDeparture: boolean;
  /** What is wrong with the departure typed, '' when nothing is. */
  departureError: string;
  /** The route on screen is an imported track, or one saved from it. */
  isImported: boolean;
  /** The track on screen is being compared with the roads, as asked. */
  aligning: boolean;
  /** What that found of the track on screen, once it was asked for. */
  alignment: { aligned: boolean; off: TrackCheck['off'] } | null;
  /** The much shorter route there is with unpaved roads, if any. */
  shorter: Route | null;
  /**
   * What is said of the turns the route on screen came without; another
   * object, too, whenever its steps changed.
   */
  directions: { text: string };
}

/** Milliseconds an edit waits, for the next ones, before the route is
 * calculated: a link's own route does not. */
const SETTLE = 900;
/** Milliseconds before the status says a server is still awaited. */
const STILL_WAITING = 8000;
/** Milliseconds a route rests before it is compared with a shorter one. */
const DETOUR_REST = 2000;
/** The empty planner's prompt, which the stylesheet looks for. */
export const EMPTY_PROMPT = 'Set your start and destination.';
const READY = 'Route ready.';
/** Whether a status only says that the route is ready, which the route on
 * screen shows: it is heard and takes no room. */
export const saysReady = (text: string): boolean => text.startsWith(READY);
const KEPT_OFFLINE =
  'No connection. The route on screen is kept; calculate it again when you are back online.';
/** No point is set yet. */
export const planEmpty = ({ points }: Pick<PlannerView, 'points'>): boolean =>
  points.every((point) => !point.coord);
/** Names the app gives points: the field shows the point, not the name. */
export const generatedName = (point: Pick<Point, 'name'>) =>
  /^(Start|Destination|Stop \d+|Point \d+|Return to start)$/.test(point.name);
/** What a point is on the route, by its place among `count`. */
export function roleOf(index: number, count: number): string {
  if (index === 0) return 'Start';
  return index === count - 1 ? 'Destination' : `Stop ${index}`;
}
const said = (text: string): Status => ({ text, error: false });
const failure = (text: string): Status => ({ text, error: true });

/** The app chooses its servers, never a link or a saved route. */
function withOwnServers(state: State): State {
  const { osrm, valhalla, nominatim } = defaults();
  return { ...state, osrm, valhalla, nominatim };
}
/** Language is a preference, not a route edit: undo never brings it back. */
function routeSnapshot(state: State): State {
  const snapshot = { ...state };
  delete snapshot.language;
  return snapshot;
}

/**
 * The route being edited, outside React: its points, its calculation and its
 * undo steps. No component holds any of it, so
 * no change of area can lose it, and nothing here knows which area shows.
 */
export class PlannerSession extends Store<PlannerView> {
  private state = defaults();
  private route: Route | null = null;
  private history: UndoHistory<State, Route>;
  private cache = new RoutingCache();
  /** What is typed in the fields and is not a place yet. */
  private drafts = new Map<Point, string>();
  private keys = new WeakMap<Point, number>();
  private lastKey = 0;
  private selected = 0;
  /** A point chosen in the list, for the next press on the map (#295). */
  private placing = false;
  private locked = false;
  private status = said(EMPTY_PROMPT);
  private failed = false;
  private waiting = false;
  /** Points set on the map itself, rather than by their field. */
  private mapPlaced = new WeakSet<Point>();
  /** Points that had a place's name and were moved: they get the new one's. */
  private placeNamed = new WeakSet<Point>();
  private stops = new StopLabels();
  /** The imported track on screen, whose legs an edit keeps. */
  private imported: { route: Route; points: Coord[] } | null = null;
  private leftOut = new WeakMap<Route, LeftWaypoints>();
  /** Recorded elevations of imported tracks, in page memory only. */
  private recorded = new WeakMap<Route, (number | null)[][]>();
  /** Imported tracks whose stops the app placed, as their file names none. */
  private ownStops = new WeakSet<Route>();
  /** What Calculate route found of a track, and the recording it replaced. */
  private checks = new WeakMap<
    Route,
    TrackCheck & { raw?: { route: Route; points: Point[] } }
  >();
  /** The much shorter route without Avoid unpaved roads, null for none. */
  private detours = new WeakMap<Route, Route | null>();
  /** Requests for the route on screen, cancelled as another one shows. */
  private tasks = new Map<AbortController, Route>();
  private aligning: AbortController | null = null;
  private departureError = '';
  /** Every edit is another one: late answers for an older one are dropped. */
  private revision = 0;
  /** The revision whose route is framed whatever the view (a link's). */
  private framedRevision = -1;
  private routeSeen = false;
  private settling: ReturnType<typeof setTimeout> | undefined;
  private slow: ReturnType<typeof setTimeout> | undefined;
  private request: AbortController | null = null;
  private routeOnline = onlineAttempt();
  private placeNameOnline = onlineAttempt();
  /**
   * The searches of My location under way, in any field, and what the status
   * said before the first: it comes back once the last one ends.
   */
  private locating = { searches: 0, finding: this.status, was: this.status };
  /** Undo leaves a step, or redo returns to it (`mark`). */
  onUndo: (left: object) => void = () => undefined;
  onRedo: (back: object) => void = () => undefined;
  /** The name of the favorite place at a coordinate, if there is one. */
  favoriteAt: (coord: Coord) => string | undefined = () => undefined;
  /** Whether something else is on the map, which leaves the route as it is. */
  aside: () => boolean = () => false;
  /** The saved entry a route was opened from, which keeps its turns too. */
  savedAs: (route: Route) => string | undefined = () => undefined;
  /** That entry was written. */
  stored: () => void = () => undefined;
  private directions = routeDirections({
    state: () => this.state,
    following: (route) => {
      const { revision } = this;
      return () => this.route === route && this.revision === revision;
    },
    task: (route, work) => this.task(route, work),
    savedAs: (route) => this.savedAs(route),
    stored: () => this.stored(),
    progress: () => this.publish(),
    ended: (route) => {
      if (this.route === route) this.publish();
    },
  });

  constructor(hash: string) {
    super({
      points: [],
      selected: 0,
      awaits: true,
      locked: false,
      name: '',
      route: null,
      status: said(EMPTY_PROMPT),
      frame: null,
      failed: false,
      waiting: false,
      pending: false,
      canUndo: false,
      canRedo: false,
      prefersMainRoads: true,
      avoidsUnpaved: true,
      leftOut: null,
      hash: '',
      departure: undefined,
      automaticDeparture: true,
      departureError: '',
      isImported: false,
      aligning: false,
      alignment: null,
      shorter: null,
      directions: { text: '' },
    });
    try {
      this.state = withOwnServers(decodeState(hash));
    } catch {
      this.status = failure(
        'This route link is invalid. Start a new route below.',
      );
    }
    this.history = new UndoHistory<State, Route>(routeSnapshot(this.state));
    this.publish();
    // The time it opens at is not the time its HTML was made.
    this.first = {
      ...(hash ? new PlannerSession('').snapshot() : this.snapshot()),
      departure: undefined,
      automaticDeparture: true,
    };
  }

  /** The language of the link the page was opened with, if it has one. */
  get linkLanguage(): Language | undefined {
    const { language } = this.state;
    return language && ofShortCode(language);
  }
  /** The route on screen as the domain modules take it. */
  get current(): { state: State; route: Route | null } {
    return { state: this.state, route: this.route };
  }
  /** The undo step on screen (`UndoHistory.mark`). */
  get mark(): object {
    return this.history.mark;
  }
  /** The route and its points, while its line takes a new stop (#285). */
  get takesStop(): { route: Route; points: Coord[] } | null {
    const { route, locked, drafts } = this;
    const { points } = this.state;
    return route &&
      !locked &&
      !this.aside() &&
      !drafts.size &&
      points.length < MAX_POINTS &&
      points.every(({ coord }) => coord)
      ? { route, points: points.map(({ coord }) => coord!) }
      : null;
  }

  /**
   * Frames what the page was opened with, or `followed`, the route a reload
   * interrupted the navigation of. True: it has a route.
   */
  start(language: Language, followed?: Route): boolean {
    this.sayLanguage(language);
    const whole = this.state.points.every((point) => point.coord);
    if (followed) this.ready(followed);
    else if (whole) this.changed({ atOnce: true });
    this.framedRevision = this.revision;
    this.frame();
    return whole;
  }
  /** Puts `language` in the route's link, if links have a code for it. */
  private sayLanguage(language: Language): void {
    const code = shortCode(language);
    if (code) this.state.language = code;
    else delete this.state.language;
  }
  /** The interface's language, which a link of the route carries. */
  speak(language: Language): void {
    this.sayLanguage(language);
    this.publish();
  }
  /** What is shown, written again: the time went by, or the units changed. */
  refresh(): void {
    this.publish();
  }
  /**
   * Opens the route of a link followed in this page, or come `back` to by
   * Back or Forward, which may be pressed again. False: not a route.
   */
  openLink(hash: string, language: Language, back: boolean): boolean {
    try {
      this.state = withOwnServers(decodeState(hash));
    } catch {
      this.say('Invalid route link. Your current route has been kept.', true);
      return false;
    }
    if (!this.state.language) this.sayLanguage(language);
    this.drafts.clear();
    // A link holds points, not an imported track: it is routed from scratch.
    this.imported = null;
    this.selected = 0;
    this.changed({ atOnce: !back });
    this.framedRevision = this.revision;
    this.frame();
    return true;
  }
  /**
   * Opens a saved route as it was stored: no request to any router. False:
   * editing is locked.
   */
  openSaved(record: SavedRoute): boolean {
    if (this.refused()) return false;
    const { language } = this.state;
    this.newRevision();
    this.drafts.clear();
    this.state = withOwnServers(validateState(structuredClone(record.state)));
    if (language) this.state.language = language;
    else delete this.state.language;
    const route = structuredClone(record.route);
    // It does not say which stops of an imported track were automatic: the
    // unnamed ones are taken to be.
    if (isImportedRoute(route)) this.stops.remember(this.state.points);
    // Asked for before, and the road had changed: said, with no new request.
    if (record.directionsChecked) this.directions.changedBefore(route);
    this.history.record(routeSnapshot(this.state));
    this.arrive(route);
    return true;
  }
  /**
   * Opens a file's track as it was recorded: no request to any router, and
   * none to compare it with the roads. The road options stay as they are.
   * False: editing is locked.
   */
  openTrack(track: ImportedTrack): boolean {
    if (this.refused()) return false;
    this.newRevision();
    this.drafts.clear();
    const { route, points, indices, elevations } = track;
    this.state.points = points;
    this.state.name = track.name || t('Imported route');
    this.leftOut.set(route, track.leftWaypoints);
    if (elevations) this.recorded.set(route, elevations);
    // Where its points are on it, for the edits that keep the rest.
    if (indices) rememberLegs(route, legsAt(route.segments, indices));
    if (track.automaticStops) {
      this.stops.remember(points);
      this.ownStops.add(route);
    }
    // Two tracks may have the same points: Undo tells them apart.
    this.history.record(routeSnapshot(this.state), true);
    this.arrive(route);
    return true;
  }

  /** Chooses a point: the next press on the map sets it. */
  select(index: number): void {
    this.selected = index;
    this.placing = true;
    this.publish();
  }
  /** Text typed in a field: the route on screen is no longer its route. */
  type(index: number, text: string): void {
    if (this.refused()) return;
    this.newRevision();
    this.route = null;
    this.drafts.set(this.state.points[index], text);
    this.selected = index;
    this.publish(said('Enter a place, or paste coordinates.'));
  }
  /** Coordinates typed or pasted. False: the text is something else. */
  typeCoordinates(index: number): boolean {
    const text = this.drafts.get(this.state.points[index]);
    const coord = text === undefined ? null : parseCoordinates(text);
    if (coord) this.place(index, coord, this.label(index));
    return coord !== null;
  }
  /** A point set by its field, with the place's name, or on the map. */
  place(index: number, coord: Coord, name?: string): void {
    if (this.refused()) return;
    const { points } = this.state;
    const point = points[index];
    point.coord = coord;
    let nameless = false;
    if (name === undefined) {
      this.mapPlaced.add(point);
      nameless = this.leavePlace(index, coord);
    } else {
      this.mapPlaced.delete(point);
      this.placeNamed.delete(point);
      point.name = name;
    }
    this.placing = false;
    this.drafts.delete(point);
    const next = points.findIndex((p, i) => i > index && !p.coord);
    if (next >= 0) this.selected = next;
    this.changed();
    if (nameless) this.findPlaceName(point, coord);
  }
  /** A press on the map sets the point it waits for, if any. */
  pressMap(coord: Coord): void {
    if (!this.refused() && this.awaits) this.place(this.selected, coord);
  }
  /**
   * My location in a point's field: one position, on this choice alone, kept
   * nowhere but in the point. Answers where it is, or why it is not known.
   */
  async locate(key: number): Promise<{ at?: Coord; error?: string }> {
    if (this.refused()) return {};
    if (!navigator.geolocation || !window.isSecureContext)
      return { error: locationError(2) };
    const { locating, revision } = this;
    if (!locating.searches) locating.was = this.status;
    locating.searches++;
    this.say('Finding your location…');
    locating.finding = this.status;
    const found = await getPosition().catch(
      (error: unknown) => (error as { code?: number }).code ?? 2,
    );
    locating.searches--;
    if (!locating.searches && this.status === locating.finding)
      this.publish({ ...locating.was, unsaid: true });
    // A later edit wins over a late position.
    if (revision !== this.revision || this.locked) return {};
    if (typeof found === 'number') return { error: locationError(found) };
    const index = this.state.points.findIndex((p) => this.keyOf(p) === key);
    const at = gpsPoint(positionView(found).center);
    setDevicePosition(at);
    this.place(index, at, this.label(index));
    return { at };
  }

  add(): void {
    const { points } = this.state;
    if (this.refused() || points.length >= MAX_POINTS) return;
    points.splice(points.length - 1, 0, {
      name: `Stop ${points.length - 1}`,
      coord: null,
    });
    this.selected = points.length - 2;
    this.changed();
  }
  /** A stop put on the route's line, between the points of its leg. */
  insert(index: number, coord: Coord): void {
    const { points } = this.state;
    if (this.refused() || points.length >= MAX_POINTS) return;
    points.splice(index, 0, { name: `Stop ${index}`, coord });
    this.selected = index;
    this.changed();
  }
  remove(index: number): void {
    const { points } = this.state;
    if (this.refused() || points.length <= 2) return;
    this.drafts.delete(points[index]);
    points.splice(index, 1);
    this.selected = Math.min(this.selected, points.length - 1);
    this.changed();
  }
  /** Moves a point in the order; the selection stays with its point. */
  move(from: number, to: number): void {
    if (this.refused()) return;
    const { points } = this.state;
    const chosen = points[this.selected];
    moveItem(points, from, to);
    this.selected = Math.max(0, points.indexOf(chosen));
    this.changed();
  }
  reverse(): void {
    if (this.refused()) return;
    this.state.points.reverse();
    this.selected = 0;
    this.changed();
  }
  /** The way back too, by the same points. */
  roundTrip(): void {
    if (this.refused()) return;
    const { points } = this.state;
    if (points.length * 2 - 1 > MAX_POINTS) {
      this.say('A round trip would exceed the 50-point limit.', true);
      return;
    }
    points.push(...structuredClone(points.slice(0, -1).reverse()));
    points.at(-1)!.name = 'Return to start';
    this.changed();
    this.say('Round trip added. Check stops on divided roads.');
  }
  /** The road options are part of the route: undo restores them. */
  preferMainRoads(prefer: boolean): void {
    if (this.refused()) return;
    this.state.prefer = prefer;
    this.changed();
  }
  avoidUnpaved(avoid: boolean): void {
    if (this.refused()) return;
    if (avoid) delete this.state.avoidUnpaved;
    else this.state.avoidUnpaved = false;
    this.changed();
  }
  rename(name: string): void {
    this.state.name = name.trim();
    this.keep();
  }
  /**
   * The departure as its field has it, '' for none: a wrong one is none too,
   * and says why. Any choice of a person ends the automatic one.
   */
  depart(value: string): void {
    const date = new Date(value);
    const iso = Number.isFinite(date.getTime()) ? date.toISOString() : '';
    this.departureError = (value && departureError(iso)) || '';
    if (value && !this.departureError) this.state.departure = iso;
    else {
      declineAutomaticDeparture();
      delete this.state.departure;
    }
    this.keep();
  }
  /** Leaves at the next half hour, whichever it is by then, or not any more. */
  departAutomatically(automatic: boolean): void {
    setAutomaticDeparture(automatic);
    if (automatic) {
      delete this.state.departure;
      this.departureError = '';
    }
    this.keep();
  }
  /** A change that leaves the route on screen as it is. */
  private keep(): void {
    this.history.record(routeSnapshot(this.state));
    if (this.route) this.history.attach(this.route);
    this.publish();
  }
  /** The route's address to share, or null when it is too long for one. */
  get link(): string | null {
    const { hash } = this.snapshot();
    return hash && hash.length <= MAX_SHARED_LINK ? hash : null;
  }
  /** The elevations a file recorded along `route`, if it did. */
  recordedOf(route: Route): (number | null)[][] | undefined {
    return this.recorded.get(route);
  }
  /**
   * Finds the turns of a route that came without them, on an explicit use of
   * them, and leaves its line as it is.
   */
  addDirections(route: Route, explicit = false): Promise<void> {
    return this.directions.add(route, explicit);
  }

  /** Loads what a press on Calculate route may need, ahead of it. */
  prepare(): void {
    trackCheck().catch(() => undefined);
  }
  /**
   * Calculate route on an imported track: compares it with the roads and
   * takes the one it follows, with its turns, where one explains it. The only
   * thing that ever changes a track that nobody edited, and only as asked: an
   * undo step of its own, with the recording a press away.
   */
  async align(): Promise<void> {
    const { route: shown } = this;
    if (!shown || !isImportedRoute(shown) || this.refused()) return;
    if (!navigator.onLine) {
      this.say(KEPT_OFFLINE);
      return;
    }
    // An aligned track is compared again from its recording.
    const raw = this.checks.get(shown)?.raw;
    const source = raw?.route ?? shown;
    // A person's points keep the track where they are; the app's own stops,
    // placed again after it, do not.
    const placed = this.ownStops.has(source);
    const points = placed
      ? []
      : this.state.points.flatMap(({ coord }) => (coord ? [coord] : []));
    this.aligning?.abort();
    const own = (this.aligning = new AbortController());
    const isCurrent = () => this.aligning === own && this.route === shown;
    const calculating = said('Calculating…');
    this.publish(calculating);
    const outcome = await this.task(
      shown,
      (signal) =>
        trackCheck().then(
          ({ checkTrack }) =>
            checkTrack(
              source,
              this.state.valhalla,
              'follow',
              points,
              this.recorded.get(source),
              isCurrent,
              signal,
            ),
          () => ({ kind: 'failed' as const }),
        ),
      own,
    );
    if (!isCurrent()) return;
    this.aligning = null;
    // What was said meanwhile, as of a file that is not good, stays.
    const newer = this.status === calculating ? null : this.status;
    if (outcome.kind !== 'checked' || !outcome.check.complete) {
      this.publish(
        newer ??
          failure(
            outcome.kind === 'limit'
              ? outcome.message
              : 'The route could not be calculated along the imported track now. The imported track is kept.',
          ),
      );
      return;
    }
    const { check } = outcome;
    const { route, elevations = this.recorded.get(source) } = check;
    if (elevations) this.recorded.set(route, elevations);
    const left = this.leftOut.get(source);
    if (left) this.leftOut.set(route, left);
    const changes = !!raw || check.aligned > 0 || check.glitches > 0;
    this.checks.set(route, {
      ...check,
      ...(changes && {
        raw: raw ?? {
          route: shown,
          points: structuredClone(this.state.points),
        },
      }),
    });
    if (changes) {
      const line = route.segments.flat();
      if (placed) {
        const stops = trackStops(line);
        this.state.points = stops.points;
        this.selected = Math.min(this.selected, stops.points.length - 1);
        this.stops.remember(stops.points);
        rememberLegs(route, legsAt(route.segments, stops.indices));
      } else {
        // The ends follow the track onto the street.
        this.state.points[0].coord = line[0];
        this.state.points.at(-1)!.coord = line.at(-1)!;
      }
      this.history.record(routeSnapshot(this.state), true);
    }
    this.ready(route);
    this.publish(newer ?? said('Route calculated along the imported track.'));
  }
  /** Back to the track as it was recorded, before it was aligned. */
  keepRecorded(): void {
    const raw = this.route && this.checks.get(this.route)?.raw;
    if (!raw || this.refused()) return;
    this.aligning?.abort();
    this.aligning = null;
    this.state.points = structuredClone(raw.points);
    this.history.record(routeSnapshot(this.state), true);
    this.ready(raw.route);
    this.say('Recorded track restored.');
  }
  lock(locked: boolean): void {
    this.locked = locked;
    this.publish(
      said(
        locked
          ? 'Route locked. Map, export and sharing still work.'
          : 'Editing unlocked.',
      ),
    );
  }

  undo(): void {
    if (this.refused()) return;
    // Typed text not yet a place is what Undo takes back first.
    if (this.drafts.size) {
      this.drafts.clear();
      this.changed();
      this.say('Change undone.');
      return;
    }
    if (!this.history.canUndo) return;
    this.onUndo(this.history.mark);
    this.restore(this.history.undo()!, 'Change undone.');
  }
  redo(): void {
    if (this.refused() || this.drafts.size || !this.history.canRedo) return;
    const step = this.history.redo()!;
    this.onRedo(this.history.mark);
    this.restore(step, 'Change redone.');
  }
  /**
   * Try again: from the router, whatever is known of its answers. An imported
   * track still keeps every leg the edit left as it was.
   */
  retry(): void {
    if (this.refused()) return;
    const missing = this.missingPoint();
    if (missing) this.say(missing, true);
    // It could only fail again, and nothing is lost by waiting.
    else if (!navigator.onLine) this.say(KEPT_OFFLINE);
    else this.changed({ again: true });
  }
  /** Stops waiting for a server that does not answer. */
  cancel(): void {
    this.newRevision();
    this.failed = true;
    this.publish(said('Calculation cancelled.'));
  }
  say(text: string, error = false): void {
    this.status = { text, error };
    this.show({ status: this.status });
  }
  /**
   * Says `text` while something lasts. Returns what ends it: what was said
   * before comes back, unsaid, if nothing else was said since.
   */
  sayWhile(text: string): () => void {
    const before = this.status;
    this.say(text);
    const { status } = this;
    return () => {
      if (this.status === status) this.publish({ ...before, unsaid: true });
    };
  }
  /** Takes back what was said of something now past, a failure of the route on
   * screen or a search left, unsaid: what Plan says of its points is back. */
  takeBack(text: string): void {
    if (this.status.text === text)
      this.publish({ ...said(this.missingPoint() ?? READY), unsaid: true });
  }
  /** The line of the route on screen or, without one, its points. */
  get whole(): Coord[] {
    return (
      this.route?.segments.flat() ??
      this.state.points.flatMap((point) => (point.coord ? [point.coord] : []))
    );
  }
  frame(unlessShown = false): void {
    if (this.whole.length) this.show({ frame: { unlessShown } });
  }

  /** Whether editing is locked, which it says: every edit asks first. */
  private refused(): boolean {
    if (this.aside()) return true;
    if (this.locked)
      this.say('Route locked. Unlock editing to change it.', true);
    return this.locked;
  }
  private get awaits(): boolean {
    return this.placing || !this.state.points[this.selected]?.coord;
  }
  /** Shows an undone or redone step with the exact route it had. */
  private restore(step: State, message: string): void {
    const { language } = this.state;
    this.state = { ...step, ...(language ? { language } : {}) };
    this.drafts.clear();
    const empty = this.state.points.findIndex((point) => !point.coord);
    this.selected = Math.max(0, empty);
    const route = this.history.attachment;
    if (route) {
      this.newRevision();
      this.ready(route);
    } else this.changed();
    this.say(message);
  }
  /** Shows a route that came whole, with nothing left of the one before. */
  private arrive(route: Route): void {
    this.selected = 0;
    this.placing = false;
    this.ready(route);
    this.show({ status: (this.status = { ...this.status, unsaid: true }) });
    this.frame();
  }
  /** Drops what waits for an answer, and what the last one said. */
  private newRevision(): void {
    this.revision++;
    clearTimeout(this.settling);
    clearTimeout(this.slow);
    this.request?.abort();
    this.request = null;
    this.failed = false;
    this.waiting = false;
    this.cancelTasks();
  }
  /** Runs requests for `route`, given up once it is no longer on screen. */
  private async task<T>(
    route: Route,
    work: (signal: AbortSignal) => Promise<T>,
    controller = new AbortController(),
  ): Promise<T> {
    this.tasks.set(controller, route);
    try {
      return await work(controller.signal);
    } finally {
      this.tasks.delete(controller);
    }
  }
  /** Gives up the requests of every route but `shown`. */
  private cancelTasks(shown?: Route): void {
    for (const [controller, route] of this.tasks)
      if (route !== shown) {
        controller.abort();
        this.tasks.delete(controller);
        if (this.aligning === controller) this.aligning = null;
      }
  }
  /**
   * Compares a route just calculated with the one that takes unpaved roads,
   * once it has rested; a failure only leaves that unsaid.
   */
  private compare(asked: State, route: Route): void {
    if (this.detours.has(route) || !mayDetour(asked, route)) return;
    const { revision } = this;
    const isCurrent = () => revision === this.revision && this.route === route;
    setTimeout(() => {
      if (!isCurrent() || this.detours.has(route)) return;
      this.detours.set(route, null);
      const plain = allowingUnpaved(asked);
      const known = this.cache.get(plain);
      (known
        ? Promise.resolve(known)
        : this.task(route, (signal) => unpavedRoute(asked, isCurrent, signal))
      )
        .then((shorter) => {
          if (!isDetour(route.distance, shorter.distance)) return;
          // Then choosing it asks for nothing more.
          if (!known) this.cache.set(plain, shorter);
          this.detours.set(route, shorter);
          if (this.route === route) this.publish();
        })
        .catch(() => undefined);
    }, DETOUR_REST);
  }
  /**
   * The route is another one, to be calculated: once no other edit came for a
   * moment, or `atOnce`; `again`, whatever is known of its answers.
   */
  private changed({ again = false, atOnce = false } = {}): void {
    this.newRevision();
    this.route = null;
    this.history.record(routeSnapshot(this.state));
    const missing = this.missingPoint();
    this.publish(said(missing ?? 'Updating…'));
    if (missing) return;
    const { revision } = this;
    const ask = () => void this.calculate(revision, again);
    if (atOnce) ask();
    else this.settling = setTimeout(ask, SETTLE);
  }
  private async calculate(revision: number, again: boolean): Promise<void> {
    const isCurrent = () => revision === this.revision;
    const snapshot = structuredClone(this.state);
    const { signal } = (this.request = new AbortController());
    this.say('Calculating…');
    this.slow = setTimeout(() => {
      this.waiting = true;
      this.publish(said('Still waiting for the server…'));
    }, STILL_WAITING);
    const ask = async (state: State): Promise<Route> => {
      const known = again ? undefined : this.cache.get(state);
      if (known) return known;
      const route = await calculate(
        state,
        isCurrent,
        undefined,
        undefined,
        signal,
      );
      if (isCurrent()) this.cache.set(state, route);
      return route;
    };
    try {
      // An imported track keeps every leg the edit leaves as it was.
      const kept = this.imported
        ? await routeKeepingLegs(snapshot, this.imported, ask)
        : null;
      const route = kept ?? (await ask(snapshot));
      if (!isCurrent()) return;
      clearTimeout(this.slow);
      this.waiting = false;
      const first = !this.routeSeen;
      this.ready(route);
      track('route_planned', { points: pointsRange(snapshot.points.length) });
      this.compare(snapshot, route);
      if (revision === this.framedRevision) this.frame();
      else if (first)
        this.frame(this.state.points.every((p) => this.mapPlaced.has(p)));
    } catch (error) {
      if (!isCurrent()) return;
      clearTimeout(this.slow);
      this.waiting = false;
      // One new attempt when the browser is back online, if nothing changed.
      const awaited = this.routeOnline(() => {
        if (isCurrent()) this.changed({ again });
      });
      this.failed = !awaited;
      this.publish(
        failure(
          awaited
            ? 'No connection. The route will be calculated when the connection returns.'
            : error instanceof Error
              ? error.message
              : 'Routing server unavailable. Please try again.',
        ),
      );
    }
  }
  private ready(route: Route): void {
    const { points } = this.state;
    this.cancelTasks(route);
    this.route = route;
    this.routeSeen = true;
    this.imported =
      isImportedRoute(route) && points.every(({ coord }) => coord)
        ? { route, points: points.map(({ coord }) => coord!) }
        : null;
    this.history.attach(route);
    // The summary shows them, with how far each is.
    const off = pointsOffRoad(route, points)
      .map(({ number }) => `point ${number}`)
      .join(', ');
    this.publish(said(off ? `${READY} Off the road: ${off}.` : READY));
  }
  /** The first point still to set, as the status asks for it. */
  private missingPoint(): string | null {
    const { points } = this.state;
    const i = points.findIndex((p) => !p.coord || this.drafts.has(p));
    if (i < 0) return null;
    if (i === 0) return points.at(-1)!.coord ? 'Set your start.' : EMPTY_PROMPT;
    if (i === points.length - 1) return 'Set your destination.';
    return `Set point ${i + 1}.`;
  }

  /**
   * A point moved on the map is no longer the place it was named after: it is
   * the favorite it landed on, or takes its role's name until its new place's
   * is found. Whether that is to be asked.
   */
  private leavePlace(index: number, coord: Coord): boolean {
    const point = this.state.points[index];
    if (!generatedName(point)) this.placeNamed.add(point);
    if (!this.placeNamed.has(point)) return false;
    const favorite = this.favoriteAt(coord);
    point.name = favorite ?? this.label(index);
    return favorite === undefined;
  }
  /**
   * Asks once for the name of a moved point's new place. An answer for a point
   * that moved again, was edited or left the route is dropped.
   */
  private findPlaceName(point: Point, coord: Coord): void {
    const isCurrent = () =>
      this.state.points.includes(point) &&
      point.coord === coord &&
      generatedName(point) &&
      !this.drafts.has(point);
    placeName(coord, this.state.nominatim, isCurrent)
      .then((name) => {
        if (!name || !isCurrent()) return;
        point.name = name;
        // Part of the move, not an undo step of its own.
        this.history.amend(routeSnapshot(this.state));
        this.publish();
      })
      .catch(() => {
        if (isCurrent())
          this.placeNameOnline(() => {
            if (isCurrent()) this.findPlaceName(point, coord);
          });
      });
  }

  private label(index: number): string {
    return roleOf(index, this.state.points.length);
  }
  private keyOf(point: Point): number {
    let key = this.keys.get(point);
    if (key === undefined) this.keys.set(point, (key = ++this.lastKey));
    return key;
  }
  private viewOf(point: Point, index: number): PointView {
    const { coord, name } = point;
    const typed = this.drafts.get(point);
    const unnamed = generatedName(point);
    const place = unnamed
      ? this.stops.placeOf(point, this.state.points, this.route)
      : null;
    return {
      key: this.keyOf(point),
      coord,
      value:
        typed ??
        (!coord
          ? ''
          : !unnamed
            ? name
            : place
              ? t(`Stop · ${place}`)
              : coord.map((n) => n.toFixed(6)).join(', ')),
      name,
      title: unnamed ? (place ?? this.label(index)) : name,
      typed: typed !== undefined,
    };
  }
  /** Shows the session as it is now, and what `status` says of it. */
  private publish(status = this.status): void {
    this.status = status;
    const { state, locked, history, route } = this;
    const pending = this.drafts.size > 0;
    const check = route && this.checks.get(route);
    this.show({
      points: state.points.map((point, index) => this.viewOf(point, index)),
      selected: this.selected,
      awaits: this.awaits,
      locked,
      name: state.name,
      route,
      status,
      failed: this.failed,
      waiting: this.waiting,
      pending,
      canUndo: !locked && (pending || history.canUndo),
      canRedo: !locked && !pending && history.canRedo,
      prefersMainRoads: state.prefer,
      avoidsUnpaved: avoidsUnpaved(state),
      leftOut: (route && this.leftOut.get(route)) ?? null,
      hash: addressHash(state),
      departure: departureOf(state),
      automaticDeparture: isAutomaticDeparture(state),
      departureError: this.departureError,
      isImported: route !== null && isImportedRoute(route),
      aligning: this.aligning !== null,
      alignment: check ? { aligned: !!check.raw, off: check.off } : null,
      shorter:
        (route && avoidsUnpaved(state) && this.detours.get(route)) || null,
      directions: { text: (route && this.directions.status(route)) ?? '' },
    });
  }
}
