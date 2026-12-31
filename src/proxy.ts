// What the site's proxies on the Worker share (docs/NETWORK.md):
// the Nominatim proxy (src/geocode.ts) and the routing proxy
// (src/routing-proxy.ts) count each connection under an HMAC of its address,
// take their start from the worldwide pace of their service
// (src/service-pace.ts), name the site and nothing of the visitor's to the
// service, and answer their own failures as JSON, which the page tells apart
// from Cloudflare's error pages. Nothing is logged.
// Runtime imports keep their extension: the Worker loads this file.
import type { Context, MiddlewareHandler } from 'hono';
import type {
  D1Database,
  DurableObjectNamespace,
  RateLimit,
} from '@cloudflare/workers-types/index.ts';
import type { ExecutionContext } from './account-env.ts';
import { isDevelopment } from './dev-mode.ts';
import { consume, limitKey, type Rule } from './rate-limit.ts';
import { PACES, type PacedService, type Slot } from './service-pace.ts';

/** What every proxy needs of the environment (wrangler.jsonc). */
export interface ProxyEnv {
  /** The site's origin, named to the service in the User-Agent and Referer. */
  AUTH_URL?: string;
  /** The worldwide pace, one instance per service (src/service-pace.ts). */
  SERVICE_PACE?: DurableObjectNamespace;
  DB?: D1Database;
  /** Names the connection's limit by an HMAC, so no IP address is passed on. */
  RATE_LIMIT_KEY?: string;
}

/** What the proxies use of the platform; tests replace it. */
export interface ProxyDeps {
  cache: () => Promise<Cache> | Cache;
  fetch: typeof fetch;
  sleep: (ms: number) => Promise<void>;
}
export const platform: ProxyDeps = {
  cache: () => (caches as unknown as { default: Cache }).default,
  fetch: (input, init) => fetch(input, init),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

/** The request's execution context, which tests and the dev server omit. */
export function executionOf(c: Context): ExecutionContext | undefined {
  try {
    return c.executionCtx as ExecutionContext;
  } catch {
    return undefined;
  }
}

/** An answer of the proxy itself, always JSON: the page tells it apart from
 * Cloudflare's own error pages, which call for the direct request. */
export const proxyAnswer = (
  c: Context,
  status: 400 | 404 | 405 | 413 | 429 | 502 | 503,
  message: string,
  retryAfter?: number,
) =>
  c.json(
    { message },
    status,
    retryAfter ? { 'Retry-After': String(retryAfter) } : {},
  );

/** A proxy's answer to a method its path does not take. */
export function notAllowed(c: Context, allow: string): Response {
  return c.json({ message: 'Method not allowed.' }, 405, { Allow: allow });
}

/**
 * One connection's requests to a proxy: at most `rule.max` in `rule.window`
 * seconds, counted under an HMAC of its address and `name`, by the Rate
 * Limiting binding `limit` gives where the environment has it, else in D1.
 * Not counted in the development mode (docs/HOSTING.md).
 */
export function perConnection<E extends ProxyEnv>(
  name: string,
  rule: Rule,
  limit: (env: E) => RateLimit | undefined,
  messages: { unavailable: string; tooMany: string },
): MiddlewareHandler<{ Bindings: E }> {
  return async (c, next) => {
    // The dev server runs the Worker without an environment.
    const env: Partial<E> = c.env ?? {};
    const binding = c.env ? limit(c.env) : undefined;
    const { DB, RATE_LIMIT_KEY } = env;
    if (!RATE_LIMIT_KEY || (!binding && !DB))
      return proxyAnswer(c, 503, messages.unavailable);
    if (isDevelopment(env)) return next();
    const key = `${name}:${c.req.header('cf-connecting-ip') ?? ''}`;
    if (binding) {
      const { success } = await binding.limit({
        key: await limitKey(RATE_LIMIT_KEY, key),
      });
      if (!success) return proxyAnswer(c, 429, messages.tooMany, rule.window);
    } else {
      const verdict = await consume(DB!, RATE_LIMIT_KEY, key, rule);
      if (!verdict.allowed)
        return proxyAnswer(c, 429, messages.tooMany, verdict.retryAfter!);
    }
    return next();
  };
}

/**
 * Waits for the next start of `service` worldwide: null once it may start,
 * else the seconds to try again in, when its wait would pass the longest.
 */
export async function paceStart(
  pace: DurableObjectNamespace,
  service: PacedService,
  deps: ProxyDeps,
): Promise<number | null> {
  const stub = pace.get(pace.idFromName(PACES[service]));
  const slot = await (await stub.fetch('https://pace.internal/')).json<Slot>();
  if ('retryAfter' in slot) return slot.retryAfter;
  if (slot.wait > 0) await deps.sleep(slot.wait);
  return null;
}

/**
 * `response`, kept in `cache` under `key` while it streams to the page; a
 * body cut short is not stored. Without an execution context (tests), it is
 * stored before answering.
 */
export async function keepAnswer(
  c: Context,
  cache: Cache,
  key: Request,
  response: Response,
): Promise<Response> {
  const stored = cache.put(key, response.clone()).catch(() => undefined);
  const ctx = executionOf(c);
  if (ctx) ctx.waitUntil(stored);
  else await stored;
  return response;
}

/** The headers that name the site to a service: nothing of the visitor's. */
export const siteHeaders = (site: string) => ({
  'User-Agent': `Nautavo (+${site})`,
  Referer: `${site}/`,
  Accept: 'application/json',
});
