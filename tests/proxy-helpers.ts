import { expect, vi } from 'vitest';
import type { AnalyticsEngineDataPoint } from '@cloudflare/workers-types/index.ts';
import type { ProxyDeps, ProxyEnv } from '../src/proxy';
import { ServicePace } from '../src/service-pace';

/** The site the proxies' tests run on. */
export const SITE = 'https://nautavo.example';

/**
 * The platform parts of a proxy (src/proxy.ts), faked: a cache in memory,
 * the service behind it answering `answer`, timers that only record their
 * waits, one pace instance per service name, a Rate Limiting binding that
 * refuses everything when `limited` and the dataset of the result counts,
 * which keeps its data points in `points`, throws on every write when
 * `usage` is `fails` and is left out when it is `off`.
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
  const points: AnalyticsEngineDataPoint[] = [];
  const usage = options.usage ?? 'on';
  const env: ProxyEnv = {
    ...(usage !== 'off' && {
      PROXY_USAGE: {
        writeDataPoint: (point?: AnalyticsEngineDataPoint) => {
          if (usage === 'fails') throw new Error('not written');
          points.push(point!);
        },
      },
    }),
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
    points,
  };
}

/** How a proxy's tests set up its fake platform. */
export interface ProxyOptions {
  limited?: boolean;
  paceFails?: boolean;
  usage?: 'on' | 'off' | 'fails';
  /** The cache refuses to store. */
  cacheFails?: boolean;
}

/** The fixed labels a count may hold (src/proxy.ts): nothing else. */
const LABELS = {
  service: ['nominatim', 'osrm', 'valhalla', 'terrain_tiles'],
  outcome: [
    'ok',
    'cached',
    'invalid',
    'too_large',
    'method',
    'not_found',
    'pace_busy',
    'connection_limit',
    'daily_limit',
    'not_configured',
    'upstream_refused',
    'upstream_missing',
    'upstream_busy',
    'upstream_failed',
    'upstream_timeout',
    'upstream_unreachable',
    'cancelled',
    'worker_error',
  ],
  route: [
    'search',
    'reverse',
    'osrm_route',
    'osrm_match',
    'valhalla_route',
    'valhalla_trace_route',
    'valhalla_trace_attributes',
    'tile',
    'other',
  ],
  pace: ['none', 'immediate', 'waited', 'busy'],
};

/** A count as the proxies write it, by name. */
export interface Count {
  service: string;
  outcome: string;
  route: string;
  pace: string;
  ms: number;
}

/**
 * The counts written since the last call, by name, after checking that each
 * holds only fixed labels, the service as its index and doubles [1, ms]:
 * no address, query, coordinate, tile, IP address or body.
 */
export function countsOf(points: AnalyticsEngineDataPoint[]): Count[] {
  const counts = points.splice(0).map((point) => {
    expect(Object.keys(point).sort()).toEqual(['blobs', 'doubles', 'indexes']);
    const [service, outcome, route, pace] = point.blobs as string[];
    expect(point.blobs).toHaveLength(4);
    expect(point.indexes).toEqual([service]);
    expect(LABELS.service).toContain(service);
    expect(LABELS.outcome).toContain(outcome);
    expect(LABELS.route).toContain(route);
    expect(LABELS.pace).toContain(pace);
    const [one, ms] = point.doubles!;
    expect(point.doubles).toHaveLength(2);
    expect(one).toBe(1);
    expect(Number.isInteger(ms) && ms >= 0).toBe(true);
    return { service, outcome, route, pace, ms };
  });
  return counts;
}

/** The counts written since the last call, without their durations. */
export function labelsOf(points: AnalyticsEngineDataPoint[]) {
  return countsOf(points).map(({ service, outcome, route, pace }) => ({
    service,
    outcome,
    route,
    pace,
  }));
}

/** The one count of the last answer, without its duration. */
export function oneCount(points: AnalyticsEngineDataPoint[]) {
  const counts = labelsOf(points);
  expect(counts).toHaveLength(1);
  return counts[0];
}

/** Status, headers and body of an answer, to compare two of them. */
export async function answerOf(response: Response) {
  return {
    status: response.status,
    headers: [...response.headers],
    body: await response.text(),
  };
}
