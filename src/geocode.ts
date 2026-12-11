// The Nominatim proxy on the Worker (AGENTS.md, Network behavior and
// privacy), loaded on demand by src/worker.ts: GET /api/geocode/search and
// /api/geocode/reverse pass the listed parameters on to the one Nominatim
// host, keep each answer in Cloudflare's cache for 7 days under its
// normalized query, and start at most one request every 1.1 s worldwide
// (src/geocode-pace.ts). Nothing of who asked is sent, kept or logged.
// Runtime imports keep their extension: the Worker loads this file.
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import type {
  D1Database,
  DurableObjectNamespace,
  RateLimit,
} from '@cloudflare/workers-types/index.ts';
import {
  GEOCODE_KINDS,
  GEOCODE_PATH,
  geocodeQuery,
  NOMINATIM_URL,
  type GeocodeKind,
} from './geocode-format.ts';
import { PACE_NAME, type Slot } from './geocode-pace.ts';
import { consume, LIMITS, limitKey } from './rate-limit.ts';

/** What the proxy needs of the environment (wrangler.jsonc). */
export interface GeocodeEnv {
  /** The site's origin, named to Nominatim in the User-Agent and Referer. */
  AUTH_URL?: string;
  /** The worldwide pace (src/geocode-pace.ts). */
  GEOCODE_PACE?: DurableObjectNamespace;
  /** The per-connection limit; without it, D1 counts (LIMITS.geocode). */
  GEOCODE_LIMIT?: RateLimit;
  DB?: D1Database;
  /** Names the connection's limit by an HMAC, so no IP address is passed on. */
  RATE_LIMIT_KEY?: string;
}

/** How long Cloudflare's cache keeps an answer: 7 days. */
export const CACHE_SECONDS = 7 * 24 * 60 * 60;
/** How long Nominatim may take to answer. */
const UPSTREAM_MS = 10_000;

/** What the proxy uses of the platform; tests replace it. */
export interface GeocodeDeps {
  cache: () => Promise<Cache> | Cache;
  fetch: typeof fetch;
  sleep: (ms: number) => Promise<void>;
}
const platform: GeocodeDeps = {
  cache: () => (caches as unknown as { default: Cache }).default,
  fetch: (input, init) => fetch(input, init),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

type GeocodeContext = Context<{ Bindings: GeocodeEnv }>;

/** An answer of the proxy itself, always JSON: the page tells it apart from
 * Cloudflare's own error pages, which call for the direct request. */
const answer = (
  c: GeocodeContext,
  status: 400 | 405 | 429 | 502 | 503,
  message: string,
  retryAfter?: number,
) =>
  c.json(
    { message },
    status,
    retryAfter ? { 'Retry-After': String(retryAfter) } : {},
  );

/** One connection's searches: at most LIMITS.geocode a minute, counted under
 * an HMAC of its address, by the Rate Limiting binding where the
 * environment has it, else in D1. */
const perConnection: MiddlewareHandler<{ Bindings: GeocodeEnv }> = async (
  c,
  next,
) => {
  // The dev server runs the Worker without an environment.
  const { GEOCODE_LIMIT, DB, RATE_LIMIT_KEY } = c.env ?? {};
  if (!RATE_LIMIT_KEY || (!GEOCODE_LIMIT && !DB))
    return answer(c, 503, 'Search is not set up here.');
  const key = `geocode:${c.req.header('cf-connecting-ip') ?? ''}`;
  if (GEOCODE_LIMIT) {
    const { success } = await GEOCODE_LIMIT.limit({
      key: await limitKey(RATE_LIMIT_KEY, key),
    });
    if (!success)
      return answer(c, 429, 'Too many searches.', LIMITS.geocode.window);
  } else {
    const verdict = await consume(DB!, RATE_LIMIT_KEY, key, LIMITS.geocode);
    if (!verdict.allowed)
      return answer(c, 429, 'Too many searches.', verdict.retryAfter!);
  }
  return next();
};

/** The proxy, on the platform's cache, fetch and timers or a test's. */
export function geocodeApp(deps: GeocodeDeps = platform) {
  const app = new Hono<{ Bindings: GeocodeEnv }>();
  // A failure of the Worker itself (the pace, the cache, the limit) is a
  // 503 the page answers with one direct request; nothing is logged.
  app.onError((_error, c) => answer(c, 503, 'Search is unavailable here.'));

  app.get(`${GEOCODE_PATH}/:kind`, perConnection, async (c) => {
    const kind = c.req.param('kind') as GeocodeKind;
    if (!GEOCODE_KINDS.includes(kind)) return c.notFound();
    const { AUTH_URL, GEOCODE_PACE } = c.env ?? {};
    if (!AUTH_URL || !GEOCODE_PACE)
      return answer(c, 503, 'Search is not set up here.');
    const query = geocodeQuery(kind, new URL(c.req.url).searchParams);
    if (!query) return answer(c, 400, 'Not a valid search.');
    const site = new URL(AUTH_URL).origin;
    const cache = await deps.cache();
    // The cache key is the normalized query on the site's own address, so
    // a hit asks neither Nominatim nor the pace.
    const key = new Request(`${site}${GEOCODE_PATH}/${kind}?${query}`);
    const cached = await cache.match(key);
    if (cached) return cached;

    const pace = GEOCODE_PACE.get(GEOCODE_PACE.idFromName(PACE_NAME));
    const slot = await (
      await pace.fetch('https://pace.internal/')
    ).json<Slot>();
    if ('retryAfter' in slot)
      return answer(c, 429, 'Search is busy.', slot.retryAfter);
    if (slot.wait > 0) await deps.sleep(slot.wait);

    let upstream: Response;
    try {
      // A request of its own: no cookie, forwarded address or header of
      // the visitor's, only the site's name, as Nominatim's policy asks.
      upstream = await deps.fetch(`${NOMINATIM_URL}/${kind}?${query}`, {
        headers: {
          'User-Agent': `Nautavo (+${site})`,
          Referer: `${site}/`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(UPSTREAM_MS),
      });
    } catch {
      return answer(c, 502, 'The search server did not answer.');
    }
    const text = upstream.ok ? await upstream.text() : null;
    if (text === null || !isJson(text))
      return answer(c, 502, 'The search server did not answer correctly.');
    const response = new Response(text, {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': `public, max-age=${CACHE_SECONDS}`,
      },
    });
    // Stored before answering: the cache is in this data center.
    await cache.put(key, response.clone());
    return response;
  });
  app.all(`${GEOCODE_PATH}/:kind`, (c) =>
    c.json({ message: 'Method not allowed.' }, 405, { Allow: 'GET, HEAD' }),
  );
  return app;
}

function isJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

export const geocode = geocodeApp();
