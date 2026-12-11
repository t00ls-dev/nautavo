// The Cloudflare Worker behind nautavo.com (wrangler.jsonc), routed with Hono.
// Static files are served without it: it runs for /api/*
// (assets.run_worker_first) and for paths no file matches, which get its 404.
// The account routes answer only where ACCOUNTS is on
// (docs/agents/ACCOUNTS.md), /api/geocode/* is the Nominatim proxy
// (src/geocode.ts) and /api/osrm/* and /api/valhalla/* the routing proxy
// (src/routing-proxy.ts) and /api/terrain/* the terrain proxy
// (src/terrain-proxy.ts); the code of each loads on demand, as does the daily
// cleanup of its Cron Trigger (src/account-cleanup.ts).
// Runtime imports keep their extension: vite.config.ts loads this file.
import { Hono } from 'hono';
import type { AccountEnv, ExecutionContext } from './account-env.ts';
import type { GeocodeEnv } from './geocode.ts';
import { GEOCODE_KINDS, GEOCODE_PATH } from './geocode-format.ts';
import { executionOf } from './proxy.ts';
import type { RoutingEnv } from './routing-proxy.ts';
import { OSRM_PATH, VALHALLA_PATH } from './routing-proxy-format.ts';
import { REGION_PATH, regionAnswer, type RegionFields } from './region.ts';
import { NOINDEX, SECURITY_HEADERS } from './security-headers.ts';
import { TERRAIN_PATH } from './terrain-format.ts';

/** Answers carry a location or nothing; none may be kept by any cache,
 * but a terrain tile (`withHeaders`). */
const NO_STORE = { 'Cache-Control': 'no-store' };
/** What the Worker serves is never a page to index (only prod pages are);
 * _headers does not reach it, so it sends the security headers itself. */
const HEADERS = { ...SECURITY_HEADERS, ...NO_STORE, ...NOINDEX };
/** Where the account routes live: Better Auth's and the account's own. */
const ACCOUNT_PREFIXES = ['/api/auth/', '/api/account/'];

type Bindings = Partial<AccountEnv> & GeocodeEnv & RoutingEnv;

/** `response` with the Worker's headers, its own cookies and type kept, and
 * its own Cache-Control when `cacheable` (a terrain tile, which holds no
 * location and never changes). */
function withHeaders(response: Response, cacheable: boolean): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(HEADERS))
    if (!(cacheable && name === 'Cache-Control' && headers.has(name)))
      headers.set(name, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

const app = new Hono<{ Bindings: Bindings }>();

app.all('/api/*', async (c, next) => {
  const ctx = executionOf(c);
  if (
    c.env?.ACCOUNTS !== 'on' ||
    !ctx ||
    !ACCOUNT_PREFIXES.some((prefix) => c.req.path.startsWith(prefix))
  )
    return next();
  const { handleAccount } = await import('./account.ts');
  return handleAccount(c.req.raw, c.env as AccountEnv, ctx);
});

// Hono answers HEAD with the GET route, without a body, as static files do.
app.get(REGION_PATH, (c) => {
  const answer = regionAnswer((c.req.raw as { cf?: RegionFields }).cf);
  if (!answer) return c.body(null, 204);
  return c.json(answer);
});
app.all(REGION_PATH, (c) => c.body(null, 405, { Allow: 'GET, HEAD' }));

for (const kind of GEOCODE_KINDS)
  app.all(`${GEOCODE_PATH}/${kind}`, async (c) => {
    const { geocode } = await import('./geocode.ts');
    return geocode.fetch(c.req.raw, c.env);
  });

for (const path of [OSRM_PATH, VALHALLA_PATH])
  app.all(`${path}/*`, async (c) => {
    const { routing } = await import('./routing-proxy.ts');
    return routing.fetch(c.req.raw, c.env, executionOf(c));
  });

app.all(`${TERRAIN_PATH}/*`, async (c) => {
  const { terrain } = await import('./terrain-proxy.ts');
  return terrain.fetch(c.req.raw, c.env, executionOf(c));
});

app.notFound((c) =>
  c.text('Not found', 404, { 'Content-Type': 'text/plain; charset=utf-8' }),
);
// An error is the runtime's to answer, as before Hono: nothing is logged.
app.onError((error) => {
  throw error;
});

export default {
  /** Every answer, the 404 included, carries the Worker's headers, set on
   * the finished response: replacing a Hono response in a middleware would
   * keep the handler's own values of the same headers. */
  async fetch(
    request: Request,
    env?: Bindings,
    ctx?: ExecutionContext,
  ): Promise<Response> {
    const response = await app.fetch(request, env, ctx);
    return withHeaders(
      response,
      response.ok &&
        new URL(request.url).pathname.startsWith(`${TERRAIN_PATH}/`),
    );
  },
  /** The daily Cron Trigger, prod only (wrangler.jsonc): the account's
   * cleanup (src/account-cleanup.ts), loaded only where ACCOUNTS is on.
   * Nothing is logged. */
  async scheduled(
    _controller: unknown,
    env?: Bindings,
    ctx?: ExecutionContext,
  ): Promise<void> {
    if (env?.ACCOUNTS !== 'on' || !env.DB) return;
    const { cleanUp } = await import('./account-cleanup.ts');
    const done = cleanUp(env.DB, Date.now()).then(() => undefined);
    if (ctx) ctx.waitUntil(done);
    else await done;
  },
};
// The Durable Object of the proxies' worldwide pace lives in this module, as
// Workers require.
export { ServicePace } from './service-pace.ts';
