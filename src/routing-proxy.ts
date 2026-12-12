// The routing proxy on the Worker (docs/NETWORK.md),
// loaded on demand by src/worker.ts: /api/osrm/* and /api/valhalla/* pass the
// listed paths and parameters on to the one public OSRM and the one Valhalla
// server (src/routing-proxy-format.ts), keep each answer in Cloudflare's
// cache for CACHE_SECONDS (a GET under its normalized address, a POST under
// the SHA-256 of its body; never a navigation recalculation, which asks with
// `no-store`) and start at most one request every 1.1 s per
// server worldwide (src/service-pace.ts). Answers pass through as a stream,
// never parsed, so the Worker stays within the Free plan's CPU time. Nothing
// of who asked is sent, kept or logged; each answer adds one count of its
// result (`proxyUsage` in src/proxy.ts).
// Runtime imports keep their extension: the Worker loads this file.
import { Hono, type Context } from 'hono';
import type { RateLimit } from '@cloudflare/workers-types/index.ts';
import {
  failedOutcome,
  keepAnswer,
  mark,
  notAllowed,
  paceStart,
  perConnection,
  platform,
  proxyAnswer as answer,
  proxyUsage,
  siteHeaders,
  type ProxyDeps,
  type ProxyEnv,
  type ProxyRoute,
} from './proxy.ts';
import { LIMITS } from './rate-limit.ts';
import { cappedText } from './request-body.ts';
import {
  OSRM_PATH,
  OSRM_URL,
  VALHALLA_PATH,
  VALHALLA_URL,
} from './routing-proxy-format.ts';

/** What the proxy needs of the environment (wrangler.jsonc). */
export interface RoutingEnv extends ProxyEnv {
  /** The per-connection limit; without it, D1 counts (LIMITS.routing). */
  ROUTING_LIMIT?: RateLimit;
}

/** How long Cloudflare's cache keeps an answer: 6 hours, since the public
 * servers update their OpenStreetMap data about once a day. */
export const CACHE_SECONDS = 6 * 60 * 60;
/** The largest body a trace may send: a piece of at most 4,000 points
 * (src/road-attributes.ts) takes about 40 KB at most. */
export const BODY_BYTES = 128 * 1024;
/** How long a server may take to answer, within the page's 30 s deadline. */
const UPSTREAM_MS = 20_000;
/** The most points a route request names: the most a route has. */
const ROUTE_POINTS = 50;
/** The most points an OSRM match request names (src/route-match.ts). */
const MATCH_POINTS = 10;
/** The longest `json` parameter of a Valhalla route, in characters. */
const ROUTE_JSON = 20_000;

/** The costings the page asks for (src/routing.ts, src/valhalla-trace.ts). */
const COSTINGS = ['auto', 'bicycle'];
/** A coordinate pair as OSRM's path names it: `lon,lat`. */
const LON_LAT =
  /^(-?\d{1,3}(?:\.\d+)?(?:e-\d+)?),(-?\d{1,2}(?:\.\d+)?(?:e-\d+)?)$/;
const BEARING = /^\d{1,3},\d{1,3}$/;
/** OSRM's parameters the page sends, each with its values, in this order. */
const OSRM_PARAMS = {
  route: {
    overview: /^(full|simplified|false)$/,
    geometries: /^(geojson|polyline|polyline6)$/,
    steps: /^(true|false)$/,
    continue_straight: /^(true|false|default)$/,
    bearings: /^[\d,;]{1,500}$/,
  },
  match: {
    steps: /^(true|false)$/,
    overview: /^(full|simplified|false)$/,
    waypoints: /^[\d;]{1,100}$/,
  },
} as const;
export type OsrmService = keyof typeof OSRM_PARAMS;
/** Valhalla's fields the page sends: of a route, of a trace. */
const ROUTE_FIELDS = [
  'locations',
  'costing',
  'costing_options',
  'units',
  'language',
];
const TRACE_FIELDS = [
  'encoded_polyline',
  'costing',
  'shape_match',
  'filters',
  'units',
  'language',
];
type TraceEndpoint = 'trace_route' | 'trace_attributes';
const TRACE_ENDPOINTS: readonly TraceEndpoint[] = [
  'trace_route',
  'trace_attributes',
];

/** `value` without the decimals past the 6 of links (about 0.1 m). */
const sixDecimals = (value: number) => String(Number(value.toFixed(6)));

/**
 * The OSRM path and query asked for `service` through `coords` with the
 * page's parameters: only the listed ones, in a fixed order, the
 * coordinates at 6 decimals, so equal requests share one cache entry; any
 * other parameter is dropped. Null when a value is missing or malformed.
 */
export function osrmTarget(
  service: OsrmService,
  coords: string,
  params: URLSearchParams,
): string | null {
  const pairs = coords.split(';');
  const most = service === 'route' ? ROUTE_POINTS : MATCH_POINTS;
  if (pairs.length < 2 || pairs.length > most) return null;
  const points: string[] = [];
  for (const pair of pairs) {
    const [, lon, lat] = LON_LAT.exec(pair) ?? [];
    if (lon === undefined || Math.abs(+lon) > 180 || Math.abs(+lat) > 90)
      return null;
    points.push(`${sixDecimals(+lon)},${sixDecimals(+lat)}`);
  }
  const query = new URLSearchParams();
  for (const [name, values] of Object.entries(OSRM_PARAMS[service])) {
    const value = params.get(name);
    if (value === null) continue;
    if (!values.test(value)) return null;
    query.set(name, value);
  }
  // One bearing (or none) per point, and waypoints among the points.
  const bearings = query.get('bearings')?.split(';');
  if (
    bearings &&
    (bearings.length !== points.length ||
      bearings.some((b) => b && !BEARING.test(b)))
  )
    return null;
  const waypoints = query.get('waypoints')?.split(';');
  if (waypoints?.some((w) => !/^\d+$/.test(w) || +w >= points.length))
    return null;
  // OSRM reads `,` and `;` as they are: the page sends them unescaped.
  const search = query.toString().replace(/%2C/g, ',').replace(/%3B/g, ';');
  return `/${service}/v1/driving/${points.join(';')}${search ? `?${search}` : ''}`;
}

/** `text` as a JSON object with only `fields`, else null. */
function fieldsOf(
  text: string,
  fields: readonly string[],
): Record<string, unknown> | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  if (Object.keys(body).some((key) => !fields.includes(key))) return null;
  if (body.costing !== undefined && !COSTINGS.includes(body.costing as string))
    return null;
  return body;
}

/**
 * The Valhalla route request (`/route?json=`) from the page's `json`
 * parameter: only the listed fields, 2 to 50 locations, written again
 * without spaces, so equal routes share one cache entry. Null otherwise.
 */
export function valhallaRouteTarget(params: URLSearchParams): string | null {
  const json = params.get('json');
  if (!json || json.length > ROUTE_JSON) return null;
  const body = fieldsOf(json, ROUTE_FIELDS);
  const locations = body?.locations;
  if (
    !Array.isArray(locations) ||
    locations.length < 2 ||
    locations.length > ROUTE_POINTS
  )
    return null;
  return `/route?json=${encodeURIComponent(JSON.stringify(body))}`;
}

/**
 * A trace's body (`/trace_route`, `/trace_attributes`) as the server is
 * sent it: only the listed fields and a polyline, written again without
 * spaces. Null otherwise.
 */
export function traceBody(text: string): string | null {
  const body = fieldsOf(text, TRACE_FIELDS);
  if (typeof body?.encoded_polyline !== 'string' || !body.encoded_polyline)
    return null;
  return JSON.stringify(body);
}

/** The SHA-256 of `text`, in hex: a POST's cache key. */
async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

type RoutingContext = Context<{ Bindings: RoutingEnv }>;

/** One request to pass on: its server, the path and query there, the body
 * of a POST and the address of its cache entry on the site. */
interface Target {
  service: 'osrm' | 'valhalla';
  path: string;
  body?: string;
  key: string;
}

/**
 * The server's answer for `target`: from the cache, else after the pace,
 * passed through as a stream and stored as it passes. A refusal (400) passes
 * through unstored; a usage limit is a 429 and any other failure a 502,
 * both the proxy's own JSON, which the page never goes around.
 */
async function forward(
  c: RoutingContext,
  deps: ProxyDeps,
  site: string,
  target: Target,
): Promise<Response> {
  // A request from the traveler's position (UNKEPT) skips the cache.
  const kept = !/\bno-store\b/i.test(c.req.header('Cache-Control') ?? '');
  const cache = await deps.cache();
  const key = new Request(`${site}${target.key}`);
  const cached = kept ? await cache.match(key) : undefined;
  if (cached) {
    mark(c, 'cached');
    return cached;
  }

  const busy = await paceStart(c, c.env.SERVICE_PACE!, target.service, deps);
  if (busy !== null) return answer(c, 429, 'Routing is busy.', busy);
  const server = target.service === 'osrm' ? OSRM_URL : VALHALLA_URL;
  let upstream: Response;
  try {
    // A request of its own: no cookie, forwarded address or header of the
    // visitor's, only the site's name, as the servers' policies ask. The
    // page's cancellation reaches it, so the server stops working for
    // nobody.
    upstream = await deps.fetch(`${server}${target.path}`, {
      ...(target.body === undefined
        ? {}
        : { method: 'POST', body: target.body }),
      headers: {
        ...siteHeaders(site),
        ...(target.body === undefined
          ? {}
          : { 'Content-Type': 'application/json' }),
      },
      signal: AbortSignal.any([
        c.req.raw.signal,
        AbortSignal.timeout(UPSTREAM_MS),
      ]),
    });
  } catch (error) {
    mark(c, failedOutcome(c, error));
    return answer(c, 502, 'The routing server did not answer.');
  }
  const json = { 'Content-Type': 'application/json' };
  if (upstream.status === 400) {
    mark(c, 'upstream_refused');
    return new Response(upstream.body, { status: 400, headers: json });
  }
  if (upstream.status === 429) {
    mark(c, 'upstream_busy');
    const wait = Number(upstream.headers.get('Retry-After'));
    return answer(
      c,
      429,
      'The routing server is busy.',
      Number.isInteger(wait) && wait > 0 ? wait : 60,
    );
  }
  if (!upstream.ok) {
    mark(c, 'upstream_failed');
    return answer(c, 502, 'The routing server did not answer correctly.');
  }
  mark(c, 'ok');
  const response = new Response(upstream.body, {
    headers: { ...json, 'Cache-Control': `public, max-age=${CACHE_SECONDS}` },
  });
  return kept ? keepAnswer(c, cache, key, response) : response;
}

/** The fixed names of the paths the proxy lists, by their address. */
const ROUTING_ROUTES: [RegExp, ProxyRoute][] = [
  [new RegExp(`^${OSRM_PATH}/route/`), 'osrm_route'],
  [new RegExp(`^${OSRM_PATH}/match/`), 'osrm_match'],
  [new RegExp(`^${VALHALLA_PATH}/route$`), 'valhalla_route'],
  [new RegExp(`^${VALHALLA_PATH}/trace_route$`), 'valhalla_trace_route'],
  [
    new RegExp(`^${VALHALLA_PATH}/trace_attributes$`),
    'valhalla_trace_attributes',
  ],
];

/** The service and fixed path name a routing request is counted under. */
function routingUsage(path: string) {
  return {
    service: path.startsWith(`${OSRM_PATH}/`)
      ? ('osrm' as const)
      : ('valhalla' as const),
    route:
      ROUTING_ROUTES.find(([pattern]) => pattern.test(path))?.[1] ?? 'other',
  };
}

/** The proxy, on the platform's cache, fetch and timers or a test's. */
export function routingApp(deps: ProxyDeps = platform) {
  const app = new Hono<{ Bindings: RoutingEnv }>();
  // A failure of the Worker itself (the pace, the cache, the limit) is a
  // 503 the page answers with one direct request; nothing is logged.
  app.onError((_error, c) => {
    mark(c, 'worker_error');
    return answer(c, 503, 'Routing is unavailable here.');
  });
  app.use(
    '*',
    proxyUsage<RoutingEnv>(routingUsage),
    perConnection<RoutingEnv>(
      'routing',
      LIMITS.routing,
      (env) => env.ROUTING_LIMIT,
      {
        unavailable: 'Routing is not set up here.',
        tooMany: 'Too many routes.',
      },
    ),
    async (c, next) => {
      if (c.env?.AUTH_URL && c.env.SERVICE_PACE) return next();
      mark(c, 'not_configured');
      return answer(c, 503, 'Routing is not set up here.');
    },
  );
  const site = (c: RoutingContext) => new URL(c.env.AUTH_URL!).origin;
  const invalid = (c: RoutingContext) => {
    mark(c, 'invalid');
    return answer(c, 400, 'Not a valid route request.');
  };

  const osrm = `${OSRM_PATH}/:service{route|match}/v1/driving/:coords`;
  app.get(osrm, async (c) => {
    const path = osrmTarget(
      c.req.param('service') as OsrmService,
      c.req.param('coords'),
      new URL(c.req.url).searchParams,
    );
    if (!path) return invalid(c);
    return forward(c, deps, site(c), {
      service: 'osrm',
      path,
      key: `${OSRM_PATH}${path}`,
    });
  });
  app.all(osrm, (c) => notAllowed(c, 'GET, HEAD'));

  app.get(`${VALHALLA_PATH}/route`, async (c) => {
    const path = valhallaRouteTarget(new URL(c.req.url).searchParams);
    if (!path) return invalid(c);
    return forward(c, deps, site(c), {
      service: 'valhalla',
      path,
      key: `${VALHALLA_PATH}${path}`,
    });
  });
  app.all(`${VALHALLA_PATH}/route`, (c) => notAllowed(c, 'GET, HEAD'));

  const trace = `${VALHALLA_PATH}/:endpoint{${TRACE_ENDPOINTS.join('|')}}`;
  app.post(trace, async (c) => {
    // A declared length past the limit is refused before the body is read.
    const text = await cappedText(c.req.raw, BODY_BYTES);
    if (text === null) {
      mark(c, 'too_large');
      return answer(c, 413, 'Too large a trace.');
    }
    const body = traceBody(text);
    if (!body) return invalid(c);
    const path = `/${c.req.param('endpoint')}`;
    return forward(c, deps, site(c), {
      service: 'valhalla',
      path,
      body,
      // A POST is kept as a GET of its own address, named by its body.
      key: `${VALHALLA_PATH}${path}?body=${await sha256(body)}`,
    });
  });
  app.all(trace, (c) => notAllowed(c, 'POST'));
  return app;
}

export const routing = routingApp();
