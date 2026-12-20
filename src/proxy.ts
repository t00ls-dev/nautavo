// What the site's proxies on the Worker share (docs/NETWORK.md):
// the Nominatim proxy (src/geocode.ts) and the routing proxy
// (src/routing-proxy.ts) count each connection under an HMAC of its address,
// take their start from the worldwide pace of their service
// (src/service-pace.ts), name the site and nothing of the visitor's to the
// service, and answer their own failures as JSON, which the page tells apart
// from Cloudflare's error pages. No request is logged: each final answer
// adds one count of its result to Workers Analytics Engine (`proxyUsage`),
// in fixed labels only.
// Runtime imports keep their extension: the Worker loads this file.
import type { Context, MiddlewareHandler } from 'hono';
import type {
  AnalyticsEngineDataset,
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
  /** `dev` for the development mode (src/dev-mode.ts); anything else is
   * production. */
  ENV?: string;
  /** The site's origin, named to the service in the User-Agent and Referer. */
  AUTH_URL?: string;
  /** The worldwide pace, one instance per service (src/service-pace.ts). */
  SERVICE_PACE?: DurableObjectNamespace;
  DB?: D1Database;
  /** Names the connection's limit by an HMAC, so no IP address is passed on. */
  RATE_LIMIT_KEY?: string;
  /** The proxies' result counts (`proxyUsage`); without it, none is kept. */
  PROXY_USAGE?: AnalyticsEngineDataset;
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

/** The services the proxies pass requests on to, as the counts name them. */
export type ProxyService = 'nominatim' | 'osrm' | 'valhalla' | 'terrain_tiles';
/** Each path a proxy lists, by a fixed name: never the address itself. */
export type ProxyRoute =
  | 'search'
  | 'reverse'
  | 'osrm_route'
  | 'osrm_match'
  | 'valhalla_route'
  | 'valhalla_trace_route'
  | 'valhalla_trace_attributes'
  | 'tile'
  | 'other';
/** How an answer was decided, one per answer. */
export type ProxyOutcome =
  /** The service's answer, passed on. */
  | 'ok'
  /** From Cloudflare's cache, asking neither the service nor the pace. */
  | 'cached'
  /** The proxy's refusals of the request itself. */
  | 'invalid'
  | 'too_large'
  | 'method'
  | 'not_found'
  /** The worldwide pace had no start within its longest wait. */
  | 'pace_busy'
  /** The connection passed its per-minute limit. */
  | 'connection_limit'
  /** The terrain proxy's daily ceiling. */
  | 'daily_limit'
  /** A binding or value of the environment is missing. */
  | 'not_configured'
  /** The service's answers: a refusal passed on (400), a missing tile
   * (404), its usage limit (429) or another failure. */
  | 'upstream_refused'
  | 'upstream_missing'
  | 'upstream_busy'
  | 'upstream_failed'
  /** No answer from the service: past the deadline, or no connection. */
  | 'upstream_timeout'
  | 'upstream_unreachable'
  /** The page cancelled its request while the service was asked. */
  | 'cancelled'
  /** A failure of the Worker itself (the pace, the cache, the limit). */
  | 'worker_error';
/** What the request's start waited for the pace: kept apart from the
 * outcome, so a wait before an answer adds no count of its own. */
export type PaceWait = 'none' | 'immediate' | 'waited' | 'busy';

interface Usage {
  outcome?: ProxyOutcome;
  pace: PaceWait;
}
const usages = new WeakMap<Context, Usage>();

/** Notes how the request is being answered; the last note before the
 * answer is the one counted. */
export function mark(c: Context, outcome: ProxyOutcome, pace?: PaceWait): void {
  const usage = usages.get(c);
  if (!usage) return;
  usage.outcome = outcome;
  if (pace) usage.pace = pace;
}

/** The outcome of a failed request to a service: cancelled by the page,
 * past its deadline or unreachable. */
export function failedOutcome(c: Context, error: unknown): ProxyOutcome {
  if (c.req.raw.signal?.aborted) return 'cancelled';
  if ((error as { name?: unknown } | null)?.name === 'TimeoutError')
    return 'upstream_timeout';
  return 'upstream_unreachable';
}

/** The outcome noted, else Hono's own 404 for an address no route lists. */
const outcomeOf = (usage: Usage, status: number): ProxyOutcome =>
  usage.outcome ?? (status === 404 ? 'not_found' : 'worker_error');

/**
 * Counts each final answer of a proxy once, in the dataset PROXY_USAGE:
 * the service and path `classify` names from the address, the outcome its
 * handlers `mark`, the pace's wait, and the doubles [1, total ms]. Fixed
 * labels only: never the address, a coordinate, a tile, a query, the IP
 * address, its HMAC or a body. Registered first, so it sees the answers of
 * the limits and of `onError` too. Without the binding, or when writing
 * fails, the answer is the same.
 */
export function proxyUsage<E extends ProxyEnv>(
  classify: (path: string) => { service: ProxyService; route: ProxyRoute },
): MiddlewareHandler<{ Bindings: E }> {
  return async (c, next) => {
    const started = Date.now();
    const usage: Usage = { pace: 'none' };
    usages.set(c, usage);
    await next();
    try {
      const dataset = c.env?.PROXY_USAGE;
      if (!dataset) return;
      const { service, route } = classify(new URL(c.req.url).pathname);
      dataset.writeDataPoint({
        indexes: [service],
        blobs: [service, outcomeOf(usage, c.res.status), route, usage.pace],
        doubles: [1, Date.now() - started],
      });
    } catch {
      // A count that fails to be written leaves the answer as it is.
    }
  };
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
  mark(c, 'method');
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
    if (!RATE_LIMIT_KEY || (!binding && !DB)) {
      mark(c, 'not_configured');
      return proxyAnswer(c, 503, messages.unavailable);
    }
    if (isDevelopment(env.ENV)) return next();
    const key = `${name}:${c.req.header('cf-connecting-ip') ?? ''}`;
    if (binding) {
      const { success } = await binding.limit({
        key: await limitKey(RATE_LIMIT_KEY, key),
      });
      if (!success) {
        mark(c, 'connection_limit');
        return proxyAnswer(c, 429, messages.tooMany, rule.window);
      }
    } else {
      const verdict = await consume(DB!, RATE_LIMIT_KEY, key, rule);
      if (!verdict.allowed) {
        mark(c, 'connection_limit');
        return proxyAnswer(c, 429, messages.tooMany, verdict.retryAfter!);
      }
    }
    return next();
  };
}

/**
 * Waits for the next start of `service` worldwide: null once it may start,
 * else the seconds to try again in, when its wait would pass the longest.
 * The wait is noted for the request's count (`mark`), never counted apart.
 */
export async function paceStart(
  c: Context,
  pace: DurableObjectNamespace,
  service: PacedService,
  deps: ProxyDeps,
): Promise<number | null> {
  const stub = pace.get(pace.idFromName(PACES[service]));
  const slot = await (await stub.fetch('https://pace.internal/')).json<Slot>();
  if ('retryAfter' in slot) {
    mark(c, 'pace_busy', 'busy');
    return slot.retryAfter;
  }
  const usage = usages.get(c);
  if (usage) usage.pace = slot.wait > 0 ? 'waited' : 'immediate';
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
