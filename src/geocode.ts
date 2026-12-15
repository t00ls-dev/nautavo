// The Nominatim proxy on the Worker (docs/NETWORK.md),
// loaded on demand by src/worker.ts: GET /api/geocode/search and
// /api/geocode/reverse pass the listed parameters on to the one Nominatim
// host, keep each answer in Cloudflare's cache for 7 days under its
// normalized query, and start at most one request every 1.1 s worldwide
// (src/service-pace.ts). Nothing of who asked is sent, kept or logged; each
// answer adds one count of its result (`proxyUsage` in src/proxy.ts).
// Runtime imports keep their extension: the Worker loads this file.
import { Hono } from 'hono';
import type { RateLimit } from '@cloudflare/workers-types/index.ts';
import {
  GEOCODE_KINDS,
  GEOCODE_PATH,
  geocodeQuery,
  NOMINATIM_URL,
  type GeocodeKind,
} from './geocode-format.ts';
import {
  failedOutcome,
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
} from './proxy.ts';
import { LIMITS } from './rate-limit.ts';

/** What the proxy needs of the environment (wrangler.jsonc). */
export interface GeocodeEnv extends ProxyEnv {
  /** The per-connection limit; without it, D1 counts (LIMITS.geocode). */
  GEOCODE_LIMIT?: RateLimit;
}

/** How long Cloudflare's cache keeps an answer: 7 days. */
export const CACHE_SECONDS = 7 * 24 * 60 * 60;
/** How long Nominatim may take to answer. */
const UPSTREAM_MS = 10_000;

/** The proxy, on the platform's cache, fetch and timers or a test's. */
export function geocodeApp(deps: ProxyDeps = platform) {
  const app = new Hono<{ Bindings: GeocodeEnv }>();
  // A failure of the Worker itself (the pace, the cache, the limit) is a
  // 503 the page answers with one direct request; nothing is logged.
  app.onError((_error, c) => {
    mark(c, 'worker_error');
    return answer(c, 503, 'Search is unavailable here.');
  });
  app.use(
    '*',
    proxyUsage<GeocodeEnv>((path) => ({
      service: 'nominatim',
      route:
        GEOCODE_KINDS.find((kind) => path === `${GEOCODE_PATH}/${kind}`) ??
        'other',
    })),
  );

  app.get(
    `${GEOCODE_PATH}/:kind`,
    perConnection<GeocodeEnv>(
      'geocode',
      LIMITS.geocode,
      (env) => env.GEOCODE_LIMIT,
      {
        unavailable: 'Search is not set up here.',
        tooMany: 'Too many searches.',
      },
    ),
    async (c) => {
      const kind = c.req.param('kind') as GeocodeKind;
      if (!GEOCODE_KINDS.includes(kind)) {
        mark(c, 'not_found');
        return c.notFound();
      }
      const { AUTH_URL, SERVICE_PACE } = c.env ?? {};
      if (!AUTH_URL || !SERVICE_PACE) {
        mark(c, 'not_configured');
        return answer(c, 503, 'Search is not set up here.');
      }
      const query = geocodeQuery(kind, new URL(c.req.url).searchParams);
      if (!query) {
        mark(c, 'invalid');
        return answer(c, 400, 'Not a valid search.');
      }
      const site = new URL(AUTH_URL).origin;
      const cache = await deps.cache();
      // The cache key is the normalized query on the site's own address, so
      // a hit asks neither Nominatim nor the pace.
      const key = new Request(`${site}${GEOCODE_PATH}/${kind}?${query}`);
      const cached = await cache.match(key);
      if (cached) {
        mark(c, 'cached');
        return cached;
      }

      const busy = await paceStart(c, SERVICE_PACE, 'nominatim', deps);
      if (busy !== null) return answer(c, 429, 'Search is busy.', busy);

      let upstream: Response;
      try {
        // A request of its own: no cookie, forwarded address or header of
        // the visitor's, only the site's name, as Nominatim's policy asks.
        upstream = await deps.fetch(`${NOMINATIM_URL}/${kind}?${query}`, {
          headers: siteHeaders(site),
          signal: AbortSignal.timeout(UPSTREAM_MS),
        });
      } catch (error) {
        mark(c, failedOutcome(c, error));
        return answer(c, 502, 'The search server did not answer.');
      }
      const text = upstream.ok ? await upstream.text() : null;
      if (text === null || !isJson(text)) {
        mark(c, upstream.status === 429 ? 'upstream_busy' : 'upstream_failed');
        return answer(c, 502, 'The search server did not answer correctly.');
      }
      const response = new Response(text, {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': `public, max-age=${CACHE_SECONDS}`,
        },
      });
      // Stored before answering: the cache is in this data center. A failure
      // to store does not fail the answer, as in the other proxies (#454):
      // the page would ask Nominatim again, directly.
      await cache.put(key, response.clone()).catch(() => undefined);
      mark(c, 'ok');
      return response;
    },
  );
  app.all(`${GEOCODE_PATH}/:kind`, (c) => notAllowed(c, 'GET, HEAD'));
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
