import {
  avoidsUnpaved,
  meters,
  type Coord,
  type Modifier,
  type Route,
  type State,
  type Step,
  isExit,
  isModifier,
  isSignText,
  serverUrl,
  validCoord,
  validRoute,
} from './core';
import { pause, RequestQueue, json } from './http';
import { reportRoute } from './service-status';
/** Routing servers allow about one request a second: starts at least 1.5 s apart. */
export const routingQueue = new RequestQueue(1500);
export interface OsrmResponse {
  code: string;
  message?: string;
  waypoints: { location: [number, number]; distance: number }[];
  routes: {
    distance: number;
    duration: number;
    geometry: { coordinates: [number, number][] };
    legs: {
      steps: {
        name?: string;
        ref?: string;
        distance: number;
        duration: number;
        mode?: string;
        maneuver?: {
          type?: string;
          modifier?: string;
          exit?: number;
          location?: [number, number];
        };
        /** The sign's route numbers and destinations: "RJ-071: A, B". */
        destinations?: string;
        /** The sign's exit numbers, separated by ";". */
        exits?: string;
      }[];
    }[];
  }[];
}
/**
 * Valhalla's preference for ferries, 0 to 1 (0.5 by default): it compares
 * times at driving speed, where a long way around by road beats a short
 * ferry (Santos to Guarujá: 49 km by road, 11 km by ferry).
 */
const USE_FERRY = 0.9;
/** Allowed difference from the start heading, degrees either way. */
const START_HEADING_RANGE = 60;
/**
 * The OSRM route URL. A start heading (navigation recalculation, degrees
 * from north) keeps the route from starting against the direction of travel.
 */
export function osrmUrl(state: State, startHeading?: number | null): string {
  const pts = state.points
    .map((p) => `${p.coord![1]},${p.coord![0]}`)
    .join(';');
  const bearings =
    typeof startHeading === 'number' && Number.isFinite(startHeading)
      ? `&bearings=${Math.round(((startHeading % 360) + 360) % 360)},${START_HEADING_RANGE}${';'.repeat(state.points.length - 1)}`
      : '';
  return `${serverUrl(state.osrm)}/route/v1/driving/${pts}?overview=full&geometries=geojson&steps=true&continue_straight=true${bearings}`;
}
/**
 * An OSRM route, through the site's proxy (src/routing-proxy.ts).
 * `fromPosition` marks a navigation recalculation, whose first point is the
 * traveler's position: the proxy does not keep it (`UNKEPT`).
 */
export async function osrmRoute(
  state: State,
  startHeading?: number | null,
  provider = 'OSRM',
  signal?: AbortSignal,
  fromPosition = false,
): Promise<Route> {
  const d = (await json(
    osrmUrl(state, startHeading),
    'osrm',
    signal,
    fromPosition,
  )) as OsrmResponse;
  if (d.code !== 'Ok' || !d.routes?.length)
    throw new Error(
      d.code === 'NoRoute'
        ? 'No driving route connects these points.'
        : `OSRM: ${d.code || 'invalid response'}`,
    );
  return checkedRoute('OSRM', () => {
    const r = d.routes[0];
    if (d.waypoints.length !== state.points.length) throw new Error();
    return {
      segments: [r.geometry.coordinates.map(([lon, lat]) => [lat, lon])],
      steps: r.legs.flatMap((l) => l.steps.map(osrmStep)),
      distance: r.distance,
      duration: r.duration,
      provider,
      snapped: d.waypoints.map((w) => [w.location[1], w.location[0]]),
    };
  });
}
/**
 * Optional maneuver fields from untrusted router data: values outside the
 * shared vocabulary are omitted rather than failing the route.
 */
function maneuverDetails(
  modifier: unknown,
  exit: unknown,
  at: Coord | undefined,
): Pick<Step, 'modifier' | 'exit' | 'at'> {
  return {
    ...(isModifier(modifier) ? { modifier } : {}),
    ...(isExit(exit) ? { exit } : {}),
    ...(at && validCoord(at) ? { at } : {}),
  };
}
/**
 * A maneuver's sign from untrusted router data (#135): destinations, route
 * numbers and exit number, each kept only when it is plain short text.
 */
function signDetails(
  toward: unknown,
  branch: unknown,
  exitNumber: unknown,
): Pick<Step, 'toward' | 'branch' | 'exitNumber'> {
  const clean = (value: unknown) =>
    typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : value;
  const [t, b, e] = [toward, branch, exitNumber].map(clean);
  return {
    ...(isSignText(t) ? { toward: t } : {}),
    ...(isSignText(b) ? { branch: b } : {}),
    ...(isSignText(e) ? { exitNumber: e } : {}),
  };
}
/** OSRM's sign: "RJ-071: Ilha do Governador, Aeroporto" (refs, then names). */
function osrmSign(destinations?: string, exits?: string) {
  const [, refs, names] = /^(?:([^:]*):)?(.*)$/s.exec(destinations ?? '') ?? [];
  return signDetails(names, refs, exits?.split(';')[0]);
}
/** Valhalla's sign elements, joined as OSRM writes them. */
function valhallaSign(
  sign: NonNullable<
    ValhallaResponse['trip']
  >['legs'][number]['maneuvers'][number]['sign'],
) {
  const texts = (elements?: { text?: string }[]) =>
    (elements ?? [])
      .map((e) => e.text)
      .filter(
        (text): text is string => typeof text === 'string' && !!text.trim(),
      )
      .join(', ');
  return signDetails(
    texts(sign?.exit_toward_elements) || texts(sign?.exit_name_elements),
    texts(sign?.exit_branch_elements),
    sign?.exit_number_elements?.[0]?.text,
  );
}
/** Valhalla maneuver types in the shared vocabulary (OSRM kinds and modifiers). */
const VALHALLA_TYPES: Record<number, [kind: string, modifier?: Modifier]> = {
  1: ['depart'],
  2: ['depart', 'right'],
  3: ['depart', 'left'],
  4: ['arrive'],
  5: ['arrive', 'right'],
  6: ['arrive', 'left'],
  7: ['new name'],
  8: ['continue', 'straight'],
  9: ['turn', 'slight right'],
  10: ['turn', 'right'],
  11: ['turn', 'sharp right'],
  12: ['turn', 'uturn'],
  13: ['turn', 'uturn'],
  14: ['turn', 'sharp left'],
  15: ['turn', 'left'],
  16: ['turn', 'slight left'],
  17: ['on ramp', 'straight'],
  18: ['on ramp', 'right'],
  19: ['on ramp', 'left'],
  20: ['off ramp', 'right'],
  21: ['off ramp', 'left'],
  22: ['fork', 'straight'],
  23: ['fork', 'right'],
  24: ['fork', 'left'],
  25: ['merge'],
  26: ['roundabout'],
  27: ['exit roundabout'],
  28: ['ferry'],
  37: ['merge', 'right'],
  38: ['merge', 'left'],
};
/** Builds a route from untrusted router JSON; malformed shapes and values become one clear error. */
function checkedRoute(
  server: 'OSRM' | 'Valhalla',
  build: () => unknown,
): Route {
  let route: unknown;
  try {
    route = build();
  } catch {
    route = undefined;
  }
  if (!validRoute(route))
    throw new Error(`${server} returned an invalid route.`);
  return route;
}
export function decodePolyline(str: string): Coord[] {
  let i = 0,
    lat = 0,
    lon = 0;
  const out: Coord[] = [];
  const next = () => {
    let result = 0,
      shift = 0,
      b: number;
    do {
      if (i >= str.length || shift > 30)
        throw new Error('Invalid route geometry.');
      b = str.charCodeAt(i++) - 63;
      result |= (b & 31) << shift;
      shift += 5;
    } while (b >= 32);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };
  while (i < str.length) {
    lat += next();
    lon += next();
    out.push([lat / 1e6, lon / 1e6]);
  }
  return out;
}
export interface ValhallaResponse {
  error?: string;
  trip?: {
    status: number;
    summary: { length: number; time: number };
    legs: {
      shape: string;
      maneuvers: {
        street_names?: string[];
        length: number;
        time: number;
        type: number;
        begin_shape_index?: number;
        roundabout_exit_count?: number;
        sign?: {
          exit_number_elements?: { text?: string }[];
          exit_branch_elements?: { text?: string }[];
          exit_toward_elements?: { text?: string }[];
          exit_name_elements?: { text?: string }[];
        };
      }[];
    }[];
  };
  /**
   * `/trace_route`: the matched paths after the trip, in order, where the
   * trace had a discontinuity (no path between two of its points).
   */
  alternates?: { trip?: ValhallaResponse['trip'] }[];
}
/** A Valhalla route, through the site's proxy, as `osrmRoute`. */
export async function valhallaRoute(
  state: State,
  startHeading?: number | null,
  provider = 'Valhalla',
  signal?: AbortSignal,
  fromPosition = false,
): Promise<Route> {
  const heading =
    typeof startHeading === 'number' && Number.isFinite(startHeading)
      ? Math.round(((startHeading % 360) + 360) % 360)
      : null;
  const body = {
    locations: state.points.map((p, i) => ({
      lat: p.coord![0],
      lon: p.coord![1],
      type: 'break',
      ...(i === 0 && heading !== null
        ? { heading, heading_tolerance: START_HEADING_RANGE }
        : {}),
    })),
    costing: 'auto',
    costing_options: {
      auto: {
        use_highways: state.prefer ? 1 : 0.5,
        use_ferry: USE_FERRY,
        // Avoid unpaved roads (#38): Valhalla still allows them at the start
        // and end of the route, and only where OpenStreetMap maps them.
        ...(avoidsUnpaved(state) ? { exclude_unpaved: true } : {}),
      },
    },
    units: 'kilometers',
    language: 'en-US',
  };
  const d = (await json(
    `${serverUrl(state.valhalla)}/route?json=${encodeURIComponent(JSON.stringify(body))}`,
    'valhalla',
    signal,
    fromPosition,
  )) as ValhallaResponse;
  if (!d.trip || d.trip.status !== 0)
    throw new Error(d.error || 'Valhalla could not find a route.');
  const route = tripRoute(d.trip, provider);
  // Each leg starts and ends where Valhalla placed the route points on the
  // road, as OSRM's waypoints say.
  route.snapped = [
    route.segments[0][0],
    ...route.segments.map((segment) => segment.at(-1)!),
  ];
  return route;
}
/**
 * A route from a Valhalla trip (`/route` or `/trace_route`): legs, maneuvers
 * in the shared vocabulary and totals, checked like every router answer.
 */
export function tripRoute(
  t: NonNullable<ValhallaResponse['trip']>,
  provider: string,
): Route {
  return checkedRoute('Valhalla', () => {
    const segments = t.legs.map((l) => decodePolyline(l.shape));
    const steps: Step[] = t.legs.flatMap((l, leg) =>
      l.maneuvers.map((m) => {
        const [kind, modifier] = VALHALLA_TYPES[m.type] ?? [];
        return {
          name: m.street_names?.join(' / ') || 'Unnamed road',
          ref: (m.street_names ?? [])
            .filter((n) => /\b[A-Z]{1,3}[ -]?\d{1,4}\b/.test(n))
            .join(';'),
          distance: m.length * 1000,
          duration: m.time,
          ...(kind ? { kind } : {}),
          ...maneuverDetails(
            modifier,
            m.type === 26 ? m.roundabout_exit_count : undefined,
            Number.isInteger(m.begin_shape_index)
              ? segments[leg][m.begin_shape_index!]
              : undefined,
          ),
          ...valhallaSign(m.sign),
        };
      }),
    );
    return {
      segments,
      steps,
      distance: t.summary.length * 1000,
      duration: t.summary.time,
      provider,
    };
  });
}
/**
 * Appends the steps of the next part of one matching (an OSRM match chunk,
 * a Valhalla trace past a discontinuity): the previous part's arrival is
 * dropped, and the next part's departure continues the previous road (merged
 * when the name is the same, otherwise a plain continue without a direction).
 * Edits `steps` and the steps of `part`.
 */
export function joinSteps(steps: Step[], part: Step[]) {
  const previous = steps.at(-1);
  if (previous?.kind === 'arrive') steps.pop();
  part.forEach((step, i) => {
    const last = steps.at(-1);
    const continues = step.kind === 'depart' && (steps.length > 0 || i > 0);
    if (continues && last && last.name === step.name && last.ref === step.ref) {
      last.distance += step.distance;
      last.duration += step.duration;
      return;
    }
    if (continues) {
      const { modifier: _modifier, ...rest } = step;
      void _modifier;
      steps.push({ ...rest, kind: 'continue' });
      return;
    }
    // An arrival inside a part (between matchings) is not the end.
    if (step.kind === 'arrive' && i < part.length - 1) return;
    steps.push(step);
  });
}
/** The router asked first; the other one is the fallback. */
export type Router = 'osrm' | 'valhalla';
const ROUTERS = {
  osrm: [osrmRoute, 'OSRM'],
  valhalla: [valhallaRoute, 'Valhalla'],
} as const;
/**
 * One route on the routing queue: the primary router, then the other one
 * once after a pause, with no retries. Prefer main roads and Avoid unpaved
 * roads ask Valhalla first, since only its costing can favor highways
 * (`use_highways`) or exclude unpaved roads (`exclude_unpaved`); otherwise
 * OSRM is the primary.
 *
 * `signal` cancels the route: a request under way stops at once, so the
 * queue moves on, and the fallback is not asked. Nothing else cancels it:
 * a slow answer is awaited until the request's own 30 s deadline.
 */
export async function calculate(
  state: State,
  isCurrent: () => boolean = () => true,
  startHeading?: number | null,
  primary: Router = state.prefer || avoidsUnpaved(state) ? 'valhalla' : 'osrm',
  signal?: AbortSignal,
  /** A navigation recalculation from the traveler's position (`osrmRoute`). */
  fromPosition = false,
): Promise<Route> {
  const [first, firstName] = ROUTERS[primary],
    [second, secondName] = ROUTERS[primary === 'osrm' ? 'valhalla' : 'osrm'];
  const live = () => isCurrent() && !signal?.aborted;
  // One given up while it waits leaves its turn to the next.
  return routingQueue.run(async () => {
    try {
      const route = await first(
        state,
        startHeading,
        firstName,
        signal,
        fromPosition,
      );
      reportRoute({ router: primary, fallback: false });
      return route;
    } catch (e) {
      if (!live()) throw e;
      await pause(1500, signal);
      if (!live()) throw e;
      // Given up, it frees the queue at once: the next route is spaced from it.
      routingQueue.started();
      try {
        const route = await second(
          state,
          startHeading,
          `${secondName} (fallback)`,
          signal,
          fromPosition,
        );
        reportRoute({
          router: primary === 'osrm' ? 'valhalla' : 'osrm',
          fallback: true,
        });
        return route;
      } catch {
        // Plain words for the traveler (#210), with no router name or HTTP
        // code; why the primary router failed stays on the error's cause.
        throw new Error(
          'Could not calculate the route right now. Check the points or try again.',
          { cause: e },
        );
      }
    }
  }, live);
}

/** How much longer a route is, in ratio and meters, to count as a detour. */
const DETOUR_THRESHOLDS = { ratio: 1.5, meters: 5000 } as const;
/** Whether `distance` (meters) is a long way around compared with `other`. */
export const isDetour = (distance: number, other: number): boolean =>
  distance >= other * DETOUR_THRESHOLDS.ratio &&
  distance - other >= DETOUR_THRESHOLDS.meters;
/**
 * Whether avoiding unpaved roads may have made this route a detour: only a
 * Valhalla route with the option on, and long compared with the straight
 * line through its points, since no road is shorter than that line.
 */
export function mayDetour(state: State, route: Route): boolean {
  const on = route.snapped;
  if (!avoidsUnpaved(state) || route.provider !== 'Valhalla' || !on)
    return false;
  const straight = on
    .slice(1)
    .reduce((sum, coord, i) => sum + meters(on[i], coord), 0);
  return isDetour(route.distance, straight);
}
/** The same request with Avoid unpaved roads off. */
export const allowingUnpaved = (state: State): State => ({
  ...state,
  avoidUnpaved: false,
});
/**
 * The route without avoiding unpaved roads, to compare with: one Valhalla
 * request on the routing queue, with no fallback and no retries. `signal`
 * cancels it, as in `calculate`.
 */
export function unpavedRoute(
  state: State,
  isCurrent: () => boolean,
  signal?: AbortSignal,
): Promise<Route> {
  return routingQueue.run(async () => {
    if (!isCurrent() || signal?.aborted) throw new Error('Superseded route');
    return valhallaRoute(allowingUnpaved(state), undefined, undefined, signal);
  });
}

/** One OSRM step in the shared vocabulary (as in `osrmRoute`). */
export function osrmStep(
  s: OsrmResponse['routes'][number]['legs'][number]['steps'][number],
): Step {
  return {
    name: s.name || 'Unnamed road',
    ref: s.ref || '',
    distance: s.distance,
    duration: s.duration,
    ...(s.mode === 'ferry'
      ? { kind: 'ferry' }
      : s.maneuver?.type === undefined
        ? {}
        : { kind: s.maneuver.type }),
    ...maneuverDetails(
      s.maneuver?.modifier,
      s.maneuver?.exit,
      s.maneuver?.location &&
        ([s.maneuver.location[1], s.maneuver.location[0]] as Coord),
    ),
    ...osrmSign(s.destinations, s.exits),
  };
}

/**
 * A navigation recalculation (#31): one route from the traveler's position
 * (from `gpsPoint`) to a point on the planned route,
 * with the route's servers and options, on the routing queue with the
 * OSRM → Valhalla fallback and no retries, whatever Prefer main roads says:
 * the way back is short and needed fast. The caller limits how often. The
 * position goes through the site's proxy, which does not keep it.
 */
export function navigationRoute(
  state: State,
  from: Coord,
  to: Coord,
  heading: number | null,
  isCurrent: () => boolean,
  signal?: AbortSignal,
): Promise<Route> {
  return calculate(
    {
      ...state,
      points: [
        { name: 'Position', coord: from },
        { name: 'Route', coord: to },
      ],
    },
    isCurrent,
    heading,
    'osrm',
    signal,
    true,
  );
}
