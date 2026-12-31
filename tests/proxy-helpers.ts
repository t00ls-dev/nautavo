import { vi } from 'vitest';
import type { ProxyDeps, ProxyEnv } from '../src/proxy';
import { ServicePace } from '../src/service-pace';

/** The site the proxies' tests run on. */
export const SITE = 'https://nautavo.example';

/**
 * The platform parts of a proxy (src/proxy.ts), faked: a cache in memory,
 * the service behind it answering `answer`, timers that only record their
 * waits, one pace instance per service name and a Rate Limiting binding that
 * refuses everything when `limited`.
 */
export function fakePlatform(
  answer: () => Response | Promise<Response>,
  options: ProxyOptions = {},
) {
  const stored = new Map<string, Response>();
  const cache = {
    match: async (key: Request) => stored.get(key.url)?.clone(),
    put: async (key: Request, response: Response) => {
      if (options.cacheFails) throw new Error('The cache could not store it.');
      // Read as the Cache API reads it, so the page's copy streams apart.
      stored.set(key.url, new Response(await response.arrayBuffer(), response));
    },
  } as unknown as Cache;
  const upstream = vi.fn<typeof fetch>(async () => answer());
  const sleeps: number[] = [];
  // Each instance is ready once its stored start is read, as the runtime
  // holds requests until `blockConcurrencyWhile` is done.
  const paces = new Map<string, Promise<ServicePace>>();
  const paceOf = (name: string) => {
    if (!paces.has(name)) {
      const kept = new Map<string, unknown>();
      let loaded = Promise.resolve();
      const pace = new ServicePace({
        blockConcurrencyWhile: (run: () => Promise<void>) => (loaded = run()),
        storage: {
          get: async (key: string) => kept.get(key),
          put: async (key: string, value: unknown) => void kept.set(key, value),
        },
      } as never);
      paces.set(
        name,
        loaded.then(() => pace),
      );
    }
    return paces.get(name)!;
  };
  const paceCalls = vi.fn(async (name: string) => {
    if (options.paceFails) throw new Error('unreachable');
    return (await paceOf(name)).fetch();
  });
  const limitKeys: string[] = [];
  const limit = {
    limit: async ({ key }: { key: string }) => {
      limitKeys.push(key);
      return { success: !options.limited };
    },
  };
  const env: ProxyEnv = {
    AUTH_URL: SITE,
    RATE_LIMIT_KEY: 'test-key',
    SERVICE_PACE: {
      idFromName: (name: string) => name,
      get: (name: string) => ({ fetch: () => paceCalls(name) }),
    } as never,
  };
  const deps: ProxyDeps = {
    cache: () => cache,
    fetch: upstream,
    sleep: async (ms) => void sleeps.push(ms),
  };
  return {
    env,
    limit,
    deps,
    cache,
    stored,
    upstream,
    sleeps,
    paceCalls,
    limitKeys,
  };
}

/** How a proxy's tests set up its fake platform. */
export interface ProxyOptions {
  limited?: boolean;
  paceFails?: boolean;
  /** The cache refuses to store. */
  cacheFails?: boolean;
}
