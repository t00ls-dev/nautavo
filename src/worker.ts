// The Cloudflare Worker behind nautavo.com (wrangler.jsonc), routed with
// Hono. Static files are served without it: it runs for /api/*
// (assets.run_worker_first) and for paths no file matches, which get its 404.
// The account routes answer only where ACCOUNTS is on (AGENTS.md, Accounts),
// and /api/geocode/* is the Nominatim proxy (src/geocode.ts); the code of
// both loads on demand.
// Runtime imports keep their extension: vite.config.ts loads this file.
import { Hono, type Context } from 'hono';
import type { AccountEnv, ExecutionContext } from './account-env.ts';
import type { GeocodeEnv } from './geocode.ts';
import { GEOCODE_KINDS, GEOCODE_PATH } from './geocode-format.ts';
import { REGION_PATH, regionAnswer, type RegionFields } from './region.ts';
import { NOINDEX, SECURITY_HEADERS } from './security-headers.ts';

/** Answers carry a location or nothing; none may be kept by any cache. */
const NO_STORE = { 'Cache-Control': 'no-store' };
/** What the Worker serves is never a page to index (only prod pages are);
 * _headers does not reach it, so it sends the security headers itself. */
const HEADERS = { ...SECURITY_HEADERS, ...NO_STORE, ...NOINDEX };
/** Where the account routes live: Better Auth's and the account's own. */
const ACCOUNT_PREFIXES = ['/api/auth/', '/api/account/'];

type Bindings = Partial<AccountEnv> & GeocodeEnv;
type WorkerContext = Context<{ Bindings: Bindings }>;

/** `response` with the Worker's headers, its own cookies and type kept. */
function withHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(HEADERS)) headers.set(name, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/** The request's execution context, which tests and the dev server omit. */
function executionOf(c: WorkerContext): ExecutionContext | undefined {
  try {
    return c.executionCtx as ExecutionContext;
  } catch {
    return undefined;
  }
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
    return withHeaders(await app.fetch(request, env, ctx));
  },
};
// The Durable Object of the proxy's worldwide pace lives in this module, as
// Workers require.
export { GeocodePace } from './geocode-pace.ts';
