import type { Coord, Route, Step } from './core';
import { DEFAULT_LANGUAGE } from './languages';
import { maneuverPositions } from './maneuvers';
import { isImportedRoute } from './track-legs';
import {
  headingGap,
  indexTrack,
  legDistances,
  locateOnTrack,
  PASS_SLACK,
  passesNear,
  pointAtDistance,
  rejoinPoint,
  trackSlice,
  type RejoinPoint,
  type TrackIndex,
  type TrackPass,
  bearingBetween,
} from './track-position';
import { withUnit, type DistanceUnits } from './units';
import { append } from './arrays';

/**
 * Guided navigation along the route on screen (#31), locally and without
 * requests: progress from each position fix, the next maneuver and the one
 * after it, remaining distance and whether the destination is reached.
 * Positions are never stored; this module only reads them. Pure; no DOM.
 */

/** Fixes less accurate than this (meters) are shown as a weak GPS signal. */
export const WEAK_ACCURACY = 30;
/** A maneuver this close behind the progress (meters) counts as passed. */
const PASSED = 10;
/** Within this distance (meters) of the end, on the route, the trip is over. */
const ARRIVAL = 30;
/**
 * Farther than this (meters) from the track, a fix neither marks arrival nor
 * reaches a route point, however inaccurate it says it is (#442, #443).
 */
const REACHED_OFF_TRACK = 100;
/** The map points along the route this far ahead (meters), not at GPS noise. */
const HEADING_AHEAD = 40;
/**
 * Off the route: farther from the track than the larger of `OFF_ROUTE_MIN`
 * and `OFF_ROUTE_ACCURACY` times the fix accuracy, for `OFF_ROUTE_DELAY`.
 * Back on it within the larger of `ON_ROUTE_MIN` and the accuracy (the gap
 * between both keeps a fix near the edge from flipping the state). Fixes
 * worse than `OFF_ROUTE_MAX_ACCURACY` leave the state as it is.
 */
const OFF_ROUTE_MIN = 50;
const OFF_ROUTE_ACCURACY = 1.5;
export const OFF_ROUTE_DELAY = 5000;
const ON_ROUTE_MIN = 25;
const OFF_ROUTE_MAX_ACCURACY = 100;
/**
 * Recalculation (#31, rules in docs/NAVIGATION.md): automatic once off
 * the route for `REROUTE_AFTER` and online, then at most once every `REROUTE_INTERVAL`
 * (the Recalculate button too), at most `REROUTE_SESSION_CAP` automatic
 * requests per navigation; the new route rejoins the planned one
 * `REROUTE_AHEAD` past the rejoin point, never past the next route point.
 */
export const REROUTE_AFTER = 15000;
export const REROUTE_INTERVAL = 60000;
export const REROUTE_SESSION_CAP = 20;
const REROUTE_AHEAD = 300;
/** A route point closer than this ahead of the progress counts as reached. */
const STOP_REACHED = 30;
/**
 * Starting where the route uses the same road more than once (#191): a pass
 * within `START_PASS` meters of the route's start is taken as the start (a
 * loop or an out-and-back begins there, never arrives); a GPS course within
 * `COURSE_MATCH` degrees of a single pass's direction takes that pass;
 * otherwise the traveler chooses among the `MAX_PASSES` nearest.
 */
const START_PASS = 300;
const COURSE_MATCH = 60;
const MAX_PASSES = 3;
/** Largest gap between an arrive maneuver and the stop it reaches, meters. */
const STOP_MATCH = 200;

export interface NavigationManeuver {
  step: Step;
  /** Along-track distance of the maneuver, meters. */
  at: number;
}
export interface NavigationFix {
  coord: Coord;
  /** Accuracy radius reported by the device, meters. */
  accuracy: number;
  /** When the fix was taken, ms; defaults to now. */
  time?: number;
  /** GPS course while moving, degrees from north; null or absent otherwise. */
  course?: number | null;
}
export interface NavigationReadout {
  /** Along-track distance travelled, meters. */
  progress: number;
  remaining: number;
  /** Distance from the fix to the track, meters. */
  offTrack: number;
  /** Next maneuver, or null when only the destination is left. */
  next: NavigationManeuver | null;
  /** Distance to the next maneuver, or to the destination without one. */
  toNext: number;
  /** The maneuver after the next one, and its distance from the next. */
  after: NavigationManeuver | null;
  afterGap: number;
  arrived: boolean;
  weak: boolean;
  /** Direction of the route ahead, degrees from north, or null. */
  heading: number | null;
  /** Off the route (sustained, accuracy-aware). */
  offRoute: boolean;
  /** Off the route, where to rejoin it ahead; null otherwise. */
  rejoin: RejoinPoint | null;
  /** Off the route since about this time (ms), or null on it. */
  offSince: number | null;
}

/**
 * When a recalculation may be requested: automatically once off the route
 * long enough and online, by the button online; never while one is in
 * flight, nor within `REROUTE_INTERVAL` of the last attempt.
 */
export function createRerouteSchedule() {
  let last = -Infinity,
    automatic = 0,
    inFlight = false;
  const ready = (now: number, online: boolean) =>
    online && !inFlight && now - last >= REROUTE_INTERVAL;
  return {
    auto(now: number, offSince: number | null, online: boolean): boolean {
      return (
        offSince !== null &&
        now - offSince >= REROUTE_AFTER &&
        automatic < REROUTE_SESSION_CAP &&
        ready(now, online)
      );
    },
    manual: ready,
    /** Milliseconds until the button may ask again (0 when it may). */
    wait(now: number): number {
      return Math.max(0, last + REROUTE_INTERVAL - now);
    },
    get inFlight() {
      return inFlight;
    },
    start(now: number, isAutomatic: boolean) {
      inFlight = true;
      last = now;
      if (isAutomatic) automatic++;
    },
    finish() {
      inFlight = false;
    },
  };
}

/**
 * Off-route state from successive fixes, with the thresholds above. Pure
 * apart from its own state; the caller passes each fix's time.
 */
export function createOffRouteDetector() {
  let off = false,
    since: number | null = null;
  return (offTrack: number, accuracy: number, time: number): boolean => {
    if (!(accuracy <= OFF_ROUTE_MAX_ACCURACY)) return off;
    if (off) {
      if (offTrack <= Math.max(ON_ROUTE_MIN, accuracy)) {
        off = false;
        since = null;
      }
      return off;
    }
    if (offTrack > Math.max(OFF_ROUTE_MIN, OFF_ROUTE_ACCURACY * accuracy)) {
      since ??= time;
      if (time - since >= OFF_ROUTE_DELAY) off = true;
    } else since = null;
    return off;
  };
}

/**
 * Maneuvers to announce, in route order: every step with a maneuver position
 * except the departure. An arrival step is kept even with zero length.
 */
export function navigationManeuvers(route: Route): NavigationManeuver[] {
  const positions = maneuverPositions(route, !isImportedRoute(route));
  const out: NavigationManeuver[] = [];
  route.steps.forEach((step, i) => {
    const at = positions[i];
    if (at === null || step.kind === 'depart') return;
    if (step.distance <= 0 && step.kind !== 'arrive') return;
    out.push({ step, at });
  });
  return out;
}

/** A row of the upcoming list (#137): a maneuver or a route point ahead. */
export type UpcomingItem =
  | { kind: 'maneuver'; at: number; step: Step }
  | { kind: 'stop'; at: number; name: string; destination: boolean };
/**
 * What is still ahead of `progress`, in route order: the maneuvers past the
 * next one's own rule (`PASSED`) and the route points not yet reached, the
 * last being the destination. The arrival maneuver stands for the
 * destination only when the destination is not on the track.
 */
export function upcomingItems(
  maneuvers: NavigationManeuver[],
  stops: { at: number | null; name: string }[],
  progress: number,
): UpcomingItem[] {
  const points = stops.flatMap((s, i) =>
    s.at !== null && s.at > progress + STOP_REACHED
      ? [
          {
            kind: 'stop' as const,
            at: s.at,
            name: s.name,
            destination: i === stops.length - 1,
          },
        ]
      : [],
  );
  const hasDestination = stops.at(-1)?.at != null;
  const turns = maneuvers.flatMap((m) =>
    m.at > progress + PASSED && !(hasDestination && m.step.kind === 'arrive')
      ? [{ kind: 'maneuver' as const, at: m.at, step: m.step }]
      : [],
  );
  return [...turns, ...points].sort((a, b) => a.at - b.at);
}

/**
 * The stretch of road the traveler is on (#252): the step of the latest
 * maneuver passed, or the departure before the first, numbered among the
 * route's stretches; an arrival starts none.
 */
export function currentStretch(
  maneuvers: NavigationManeuver[],
  progress: number,
  departure: Step | null,
): { step: Step; index: number; total: number } | null {
  const stretches = [
    ...(departure ? [{ step: departure, at: 0 }] : []),
    ...maneuvers.filter((m) => m.step.kind !== 'arrive'),
  ];
  if (!stretches.length) return null;
  const passed = stretches.filter((m) => m.at <= progress + PASSED).length;
  const index = Math.max(1, passed);
  return { step: stretches[index - 1].step, index, total: stretches.length };
}

/**
 * The intermediate stop an arrive maneuver reaches (#212): the nearest one
 * within `STOP_MATCH` of it, never the destination, so the banner and voice
 * name the stop instead of saying Arrive.
 */
export function stopAt(
  stops: { at: number | null; name: string }[],
  at: number,
): string | null {
  let best: { name: string; gap: number } | null = null;
  for (const s of stops.slice(0, -1)) {
    if (s.at === null) continue;
    const gap = Math.abs(s.at - at);
    if (gap <= STOP_MATCH && (!best || gap < best.gap))
      best = { name: s.name, gap };
  }
  return best?.name ?? null;
}

/** Direction of the track from a distance to a point a little ahead. */
function headingAt(index: TrackIndex, distance: number): number | null {
  const from = pointAtDistance(index, distance),
    to = pointAtDistance(
      index,
      Math.min(index.total, distance + HEADING_AHEAD),
    );
  if (!from || !to) return null;
  if (from.coord[0] === to.coord[0] && from.coord[1] === to.coord[1])
    return from.bearing;
  return bearingBetween(from.coord, to.coord);
}

/**
 * The pass of the route a navigation starting at `fix` is on (#191): its
 * along-track distance when it can be told (a single pass, the start, or the
 * GPS course matching one pass), the passes to ask about when it cannot, or
 * null while the fix says nothing yet (too inaccurate or off the route).
 */
export function startPass(
  index: TrackIndex,
  fix: NavigationFix,
): number | TrackPass[] | null {
  if (!(fix.accuracy <= OFF_ROUTE_MAX_ACCURACY)) return null;
  const passes = passesNear(
    index,
    fix.coord,
    Math.max(PASS_SLACK, fix.accuracy),
  );
  const nearest = passes[0];
  if (
    !nearest ||
    nearest.offTrack >
      Math.max(OFF_ROUTE_MIN, OFF_ROUTE_ACCURACY * fix.accuracy)
  )
    return null;
  if (passes.length === 1) return nearest.at;
  const start = passes.find((p) => p.at <= START_PASS);
  if (start) return start.at;
  const course = fix.course;
  if (typeof course === 'number' && Number.isFinite(course)) {
    const matching = passes.filter(
      (p) =>
        p.bearing !== null && headingGap(p.bearing, course) <= COURSE_MATCH,
    );
    if (matching.length === 1) return matching[0].at;
  }
  return passes.slice(0, MAX_PASSES);
}

/**
 * The name of the next route point after an along-track distance: the
 * destination's when none is left before it.
 */
export function nextStopName(
  stops: { at: number | null; name: string }[],
  at: number,
): string {
  return (
    stops.find((s) => s.at !== null && s.at > at + STOP_REACHED)?.name ??
    stops.at(-1)?.name ??
    'Destination'
  );
}

/**
 * Follows one route through a sequence of fixes. Progress is kept between
 * fixes so loops and out-and-back routes keep the pass being travelled; a
 * jump back is accepted only within the fix's accuracy (GPS jitter).
 */
export function createNavigationTracker(
  route: Route,
  /** Route points after the start, so hints never skip one. */
  stops: Coord[] = [],
  /**
   * Distance already travelled: 0 at the start, so where the route passes
   * near the start again (a loop ending where it began) the first fix takes
   * the start, not the arrival; more when continuing after a reload.
   */
  initial = 0,
  /**
   * The pass is unknown (a live start, #191): where the first fix on the
   * route matches more than one pass, `choices` lists them until `choose`.
   */
  ask = false,
) {
  const index = indexTrack(route.segments);
  const maneuvers = navigationManeuvers(route);
  const offRoute = createOffRouteDetector();
  const stopsAt = legDistances(route.segments, stops);
  /**
   * Route points reached so far, in order. Progress alone is not enough: off
   * the route, a fix's projection can run past a point never visited (#443).
   */
  let reached = 0;
  const reach = (at: number) => {
    while (reached < stopsAt.length && stopsAt[reached] <= at + STOP_REACHED)
      reached++;
  };
  reach(initial);
  const nextStop = () => stopsAt[reached] ?? index.total;
  let progress = initial,
    lastOnRoute: number | null = null,
    offSince: number | null = null,
    pending = ask,
    choices: TrackPass[] | null = null;
  const choose = (at: number) => {
    progress = at;
    reach(at);
    pending = false;
    choices = null;
  };
  return {
    total: index.total,
    hasManeuvers: maneuvers.length > 0,
    maneuvers,
    /** The route's departure step, the first stretch, if it has one. */
    departure: route.steps.find((s) => s.kind === 'depart') ?? null,
    /**
     * Where a recalculated route should rejoin this one: past the rejoin
     * point by `REROUTE_AHEAD`, never past the next route point.
     */
    rerouteTarget(rejoin: RejoinPoint): { coord: Coord; at: number } | null {
      const at = Math.min(rejoin.at + REROUTE_AHEAD, nextStop(), index.total);
      const point = pointAtDistance(index, at);
      return point ? { coord: point.coord, at } : null;
    },
    /** The passes to ask about, while the traveler has not chosen one. */
    get choices() {
      return choices;
    },
    /** Follows the pass at `at`, an along-track distance from `choices`. */
    choose,
    /**
     * `at`: the along-track distance when it is known (a replay), so a road
     * used both ways or a jump back takes that pass rather than a guess.
     */
    update(fix: NavigationFix, at?: number): NavigationReadout | null {
      if (pending && at === undefined) {
        const found = startPass(index, fix);
        if (typeof found === 'number') choose(found);
        else if (found) choices = found;
      }
      const accuracy = Number.isFinite(fix.accuracy)
        ? Math.max(0, fix.accuracy)
        : Infinity;
      const position = locateOnTrack(
        index,
        fix.coord,
        at === undefined
          ? { progress, backtrack: Math.max(50, Math.min(500, 2 * accuracy)) }
          : { progress: at, backtrack: 5, near: at },
      );
      if (!position) return null;
      progress = position.distance;
      // A fix returning from off the route cannot pass an unseen stop.
      if (at !== undefined) {
        if (position.offTrack <= REACHED_OFF_TRACK) reach(progress);
      } else if (position.offTrack <= REACHED_OFF_TRACK) {
        const stop = nextStop();
        if (
          Math.abs(progress - stop) <= STOP_REACHED ||
          (lastOnRoute !== null && lastOnRoute < stop && progress >= stop)
        )
          reach(progress);
        lastOnRoute = progress;
      } else lastOnRoute = null;
      const time = fix.time ?? Date.now();
      const off = offRoute(position.offTrack, accuracy, time);
      if (!off) offSince = null;
      else offSince ??= time - OFF_ROUTE_DELAY;
      // A route point not reached yet stays ahead of the way back, even when
      // the projection on the track has run past it (#443).
      const stop = nextStop();
      const rejoin = off
        ? rejoinPoint(index, fix.coord, Math.min(progress, stop), stop)
        : null;
      const nextIndex = maneuvers.findIndex((m) => m.at > progress + PASSED);
      const next = nextIndex < 0 ? null : maneuvers[nextIndex];
      const after = nextIndex < 0 ? null : (maneuvers[nextIndex + 1] ?? null);
      return {
        progress,
        // Off the route: the straight line back plus the route from there.
        remaining: rejoin
          ? rejoin.straight + Math.max(0, index.total - rejoin.at)
          : position.remaining,
        offTrack: position.offTrack,
        next,
        toNext: Math.max(0, (next ? next.at : index.total) - progress),
        after,
        afterGap: after && next ? Math.max(0, after.at - next.at) : 0,
        arrived:
          position.remaining <= ARRIVAL &&
          position.offTrack <= REACHED_OFF_TRACK,
        weak: !(accuracy <= WEAK_ACCURACY),
        heading: headingAt(index, progress),
        offRoute: off,
        rejoin,
        offSince,
      };
    },
  };
}

/**
 * Distance to a maneuver, rounded the way it is read while moving: 10 m
 * steps below 100 m, 50 m steps below 1 km, then kilometers (one decimal
 * below 10). Imperial: 50 ft steps below 0.1 mi, then miles.
 */
export function navigationDistanceLabel(
  meters: number,
  units: DistanceUnits = 'metric',
  locale: string = DEFAULT_LANGUAGE,
): string {
  const value = Math.max(0, meters);
  const decimal = (n: number) =>
    n.toLocaleString(locale, {
      maximumFractionDigits: n < 10 ? 1 : 0,
      minimumFractionDigits: n < 10 ? 1 : 0,
    });
  if (units === 'imperial') {
    const miles = value / 1609.344;
    if (miles < 0.1) {
      const feet = Math.round((value * 3.280839895) / 50) * 50;
      return withUnit(Math.max(50, feet).toLocaleString(locale), 'ft');
    }
    return withUnit(decimal(miles), 'mi');
  }
  if (value < 100)
    return withUnit(Math.max(10, Math.round(value / 10) * 10), 'm');
  if (value < 1000) {
    const rounded = Math.round(value / 50) * 50;
    if (rounded < 1000) return withUnit(rounded, 'm');
  }
  return withUnit(decimal(value / 1000), 'km');
}

/** Faster than this (m/s, about 7 km/h) the traveler is moving. */
const MOVING_SPEED = 2;
/** Slower than this (m/s) a moving traveler has stopped (hysteresis). */
const STOPPED_SPEED = 1;

/**
 * Moving or stopped, with hysteresis so GPS speed noise near the threshold
 * does not flip the map between the route direction and the compass.
 * An unknown speed keeps the previous state.
 */
export function isMoving(speed: number | null, wasMoving: boolean): boolean {
  if (speed === null || !Number.isFinite(speed)) return wasMoving;
  return wasMoving ? speed >= STOPPED_SPEED : speed >= MOVING_SPEED;
}

/** Orientation reading as browsers report it; iOS adds its own compass heading. */
export interface OrientationReading {
  alpha: number | null;
  absolute: boolean;
  webkitCompassHeading?: number | undefined;
}
/**
 * Direction the top of the phone points to, degrees clockwise from north,
 * corrected for the screen rotation, or null without a north reference.
 * iOS gives `webkitCompassHeading`; elsewhere an absolute `alpha` counts
 * counterclockwise from north.
 */
export function compassHeading(
  reading: OrientationReading,
  screenAngle = 0,
): number | null {
  const ios = reading.webkitCompassHeading;
  let heading: number;
  if (typeof ios === 'number' && Number.isFinite(ios) && ios >= 0)
    heading = ios;
  else if (
    reading.absolute &&
    reading.alpha !== null &&
    Number.isFinite(reading.alpha)
  )
    heading = 360 - reading.alpha;
  else return null;
  return (((heading + screenAngle) % 360) + 360) % 360;
}

/**
 * Turns `from` a share of the way toward `to` along the shorter arc, to
 * smooth compass jitter without lagging on the 359°→0° wrap.
 */
export function turnToward(from: number, to: number, share: number): number {
  const delta = ((to - from + 540) % 360) - 180;
  return (((from + delta * share) % 360) + 360) % 360;
}

/**
 * The route navigation follows after a recalculation: the recalculated path
 * from the position to the planned route, then the planned track from
 * `targetAt` on (GPX segment gaps kept), with the recalculated steps (not
 * their arrival) and the planned maneuvers after the target. It lives in page
 * memory only; the planned route, links and saved routes do not change.
 */
export function spliceRoute(
  planned: Route,
  recalculated: Route,
  targetAt: number,
): Route {
  const index = indexTrack(planned.segments);
  const rest = trackSlice(index, targetAt, index.total);
  const segments = recalculated.segments.map((part) => [...part]);
  if (rest.length && segments.length) {
    // The router ends on the road near the target: join the two there.
    const [first, ...others] = rest;
    append(segments[segments.length - 1], first);
    segments.push(...others);
  } else segments.push(...rest);
  const positions = maneuverPositions(planned, !isImportedRoute(planned));
  const after = planned.steps.flatMap((step, i) => {
    const at = positions[i];
    if (at === null || at <= targetAt || step.kind === 'depart') return [];
    return [{ ...step, at: step.at ?? pointAtDistance(index, at)!.coord }];
  });
  const restLength = Math.max(0, index.total - targetAt);
  return {
    ...recalculated,
    segments: segments.filter((part) => part.length >= 2),
    steps: [
      ...recalculated.steps.filter((step) => step.kind !== 'arrive'),
      ...after,
    ],
    distance: recalculated.distance + restLength,
    duration:
      recalculated.duration === null || planned.duration === null
        ? null
        : recalculated.duration +
          (planned.distance > 0
            ? (planned.duration * restLength) / planned.distance
            : 0),
  };
}
