// The terrain proxy on the Worker (docs/NETWORK.md),
// loaded on demand by src/worker.ts: /api/terrain/{z}/{x}/{y}.png passes one
// Terrain Tile on from the fixed S3 host (src/terrain-format.ts), as the
// Tilezen documentation suggests (a cache in front of S3), and keeps it in
// Cloudflare's cache for CACHE_SECONDS; the tiles never change, so the
// browser may keep them as long. The image passes through as a stream,
// never read, so the Worker stays within the Free plan's CPU time. S3
// publishes no rate to keep, so there is no pace or per-connection limit:
// each tile is one request whether or not it passes here. A daily ceiling
// (DAILY_TILES, src/daily-count.ts) keeps most of the Worker's requests of a
// day for the account, routes and search: past it the proxy answers 503 with
// `limit: 'daily'`, and the page takes the tiles from S3 for the rest of its
// visit. Nothing of who asked is sent, kept or logged; each answer adds one
// count of its result (`proxyUsage` in src/proxy.ts).
// Runtime imports keep their extension: the Worker loads this file.
import { Hono } from 'hono';
import { DailyCount, untilNextDay } from './daily-count.ts';
import {
  executionOf,
  failedOutcome,
  keepAnswer,
  mark,
  notAllowed,
  platform,
  proxyAnswer as answer,
  proxyUsage,
  siteHeaders,
  type ProxyDeps,
  type ProxyEnv,
} from './proxy.ts';
import {
  TERRAIN_MAXZOOM,
  TERRAIN_PATH,
  TERRAIN_URL,
} from './terrain-format.ts';

/** How long Cloudflare's cache and the browser keep a tile: a year, since
 * Terrain Tiles are a finished dataset whose tiles do not change. */
export const CACHE_SECONDS = 365 * 24 * 60 * 60;
/**
 * The most tiles the proxy serves in a UTC day: 40% of the Workers Free
 * plan's 100,000 requests a day, so the account, routes, search and region
 * keep at least 55,000 even with what isolates serve before their count is
 * written (docs/SERVICES.md, Terrain proxy).
 */
const DAILY_TILES = 40_000;
/** How long S3 may take, within maplibre-contour's 10 s per tile. */
const UPSTREAM_MS = 8000;
/** A tile number as the page writes it: no sign, no leading zero. */
const NUMBER = /^(0|[1-9]\d{0,4})$/;

/**
 * The tile's path on the S3 host, `/{z}/{x}/{y}.png`, for a zoom of 0 to
 * TERRAIN_MAXZOOM and a column and row inside it; null otherwise, so one
 * tile has one address and one cache entry.
 */
export function terrainTile(z: string, x: string, y: string): string | null {
  if (![z, x, y].every((part) => NUMBER.test(part))) return null;
  const zoom = Number(z);
  const size = 2 ** zoom;
  if (zoom > TERRAIN_MAXZOOM || Number(x) >= size || Number(y) >= size)
    return null;
  return `/${zoom}/${x}/${y}.png`;
}

/** The proxy, on the platform's cache and fetch or a test's. */
export function terrainApp(
  deps: ProxyDeps = platform,
  served = new DailyCount('terrain', DAILY_TILES),
) {
  const app = new Hono<{ Bindings: ProxyEnv }>();
  // A failure of the Worker itself (the cache, for instance) is a 503 the
  // page answers with the tile from S3; nothing is logged.
  app.onError((_error, c) => {
    mark(c, 'worker_error');
    return answer(c, 503, 'Terrain is unavailable here.');
  });
  // Every tile is counted under one name: never its zoom, column or row.
  app.use(
    '*',
    proxyUsage<ProxyEnv>(() => ({ service: 'terrain_tiles', route: 'tile' })),
  );
  const route = `${TERRAIN_PATH}/:z/:x/:file{[0-9]+\\.png}`;
  app.get(route, async (c) => {
    if (!c.env?.AUTH_URL) {
      mark(c, 'not_configured');
      return answer(c, 503, 'Terrain is not set up here.');
    }
    const tile = terrainTile(
      c.req.param('z'),
      c.req.param('x'),
      c.req.param('file').slice(0, -'.png'.length),
    );
    if (!tile) {
      mark(c, 'invalid');
      return answer(c, 400, 'Not a terrain tile.');
    }
    // Every tile counts, from the cache or not: each is a Worker request.
    const now = Date.now();
    const taken = served.take(c.env.DB, now);
    if (taken.write) {
      const ctx = executionOf(c);
      if (ctx) ctx.waitUntil(taken.write);
      else await taken.write;
    }
    if (!taken.allowed) {
      mark(c, 'daily_limit');
      return c.json(
        { message: "Today's terrain tiles are spent here.", limit: 'daily' },
        503,
        { 'Retry-After': String(untilNextDay(now)) },
      );
    }
    const site = new URL(c.env.AUTH_URL).origin;
    const cache = await deps.cache();
    const key = new Request(`${site}${TERRAIN_PATH}${tile}`);
    const cached = await cache.match(key);
    if (cached) {
      mark(c, 'cached');
      return cached;
    }
    let upstream: Response;
    try {
      // A request of its own: nothing of the visitor's, only the site's name.
      upstream = await deps.fetch(
        TERRAIN_URL.replace('/{z}/{x}/{y}.png', tile),
        {
          headers: { ...siteHeaders(site), Accept: 'image/png' },
          signal: AbortSignal.any([
            c.req.raw.signal,
            AbortSignal.timeout(UPSTREAM_MS),
          ]),
        },
      );
    } catch (error) {
      mark(c, failedOutcome(c, error));
      return answer(c, 502, 'The terrain server did not answer.');
    }
    // A tile S3 does not hold is missing there too: the page asks no more.
    if (upstream.status === 404) {
      mark(c, 'upstream_missing');
      return answer(c, 404, 'No such tile.');
    }
    if (!upstream.ok) {
      mark(c, upstream.status === 429 ? 'upstream_busy' : 'upstream_failed');
      return answer(c, 502, 'The terrain server did not answer correctly.');
    }
    mark(c, 'ok');
    return keepAnswer(
      c,
      cache,
      key,
      new Response(upstream.body, {
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': `public, max-age=${CACHE_SECONDS}, immutable`,
        },
      }),
    );
  });
  app.all(route, (c) => notAllowed(c, 'GET, HEAD'));
  app.notFound((c) => {
    mark(c, 'invalid');
    return answer(c, 400, 'Not a terrain tile.');
  });
  return app;
}

export const terrain = terrainApp();
