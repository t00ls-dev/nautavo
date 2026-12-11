import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GEOCODE_PATH,
  geocodeQuery,
  NOMINATIM_URL,
} from '../src/geocode-format';
import {
  CACHE_SECONDS,
  geocodeApp,
  type GeocodeDeps,
  type GeocodeEnv,
} from '../src/geocode';
import {
  GeocodePace,
  PACE_MS,
  PACE_WAIT_MS,
  reserve,
} from '../src/geocode-pace';
import { placeName, searchAddress } from '../src/search';
import worker from '../src/worker';
import { untilRequested } from './fetch-helpers';

const SITE = 'https://nautavo.example';
const PLACE = [{ display_name: 'Lisboa, Portugal', lat: '38.7', lon: '-9.1' }];

describe('the proxy query', () => {
  it('passes on only the listed parameters, normalized', () => {
    const search = geocodeQuery(
      'search',
      new URLSearchParams({
        q: '  Rua   Augusta, LISBOA ',
        limit: '5',
        'accept-language': 'pt-BR',
        url: 'https://evil.example/',
        host: 'evil.example',
        email: 'someone@example.com',
        polygon_geojson: '1',
      }),
    );
    expect(search?.toString()).toBe(
      new URLSearchParams({
        q: 'rua augusta, lisboa',
        format: 'jsonv2',
        limit: '5',
        'accept-language': 'pt-BR',
      }).toString(),
    );
    const reverse = geocodeQuery(
      'reverse',
      new URLSearchParams({ lat: '38.7123456789', lon: '-9.1', zoom: '17' }),
    );
    expect(reverse?.toString()).toBe(
      'lat=38.712346&lon=-9.100000&format=jsonv2&zoom=17&accept-language=en',
    );
  });

  it('refuses a missing or malformed value', () => {
    for (const params of [
      { q: '   ' },
      { q: 'x'.repeat(256) },
      { q: 'Lisboa', limit: '50' },
      { q: 'Lisboa', 'accept-language': 'en;q=1,<script>' },
    ])
      expect(
        geocodeQuery('search', new URLSearchParams(params)),
        JSON.stringify(params),
      ).toBeNull();
    for (const params of [
      { lat: '91', lon: '0' },
      { lat: '10' },
      { lat: 'NaN', lon: '0' },
      { lat: '10', lon: '0', zoom: '19' },
    ])
      expect(
        geocodeQuery('reverse', new URLSearchParams(params)),
        JSON.stringify(params),
      ).toBeNull();
  });
});

describe('the worldwide pace', () => {
  it('spaces starts and refuses past the longest wait', () => {
    expect(reserve(0, 1000)).toEqual({
      slot: { wait: 0 },
      next: 1000 + PACE_MS,
    });
    expect(reserve(3000, 1000)).toEqual({
      slot: { wait: 2000 },
      next: 3000 + PACE_MS,
    });
    expect(reserve(1000 + PACE_WAIT_MS + 1, 1000)).toEqual({
      slot: { retryAfter: 6 },
      next: 1000 + PACE_WAIT_MS + 1,
    });
  });
});

/** The proxy on fake platform parts: a cache, Nominatim and the pace. */
function proxy(options: { limited?: boolean; paceFails?: boolean } = {}) {
  const stored = new Map<string, Response>();
  const cache = {
    match: async (key: Request) => stored.get(key.url)?.clone(),
    put: async (key: Request, response: Response) => {
      stored.set(key.url, response);
    },
  } as unknown as Cache;
  const nominatim = vi.fn<typeof fetch>(async () => Response.json(PLACE));
  const sleeps: number[] = [];
  const kept = new Map<string, unknown>();
  const pace = new GeocodePace({
    blockConcurrencyWhile: async (run: () => Promise<void>) => run(),
    storage: {
      get: async (key: string) => kept.get(key),
      put: async (key: string, value: unknown) => void kept.set(key, value),
    },
  } as never);
  const paceCalls = vi.fn(() => {
    if (options.paceFails) throw new Error('unreachable');
    return pace.fetch();
  });
  const limitKeys: string[] = [];
  const env: GeocodeEnv = {
    AUTH_URL: SITE,
    RATE_LIMIT_KEY: 'test-key',
    GEOCODE_PACE: {
      idFromName: (name: string) => name,
      get: () => ({ fetch: async () => paceCalls() }),
    } as never,
    GEOCODE_LIMIT: {
      limit: async ({ key }: { key: string }) => {
        limitKeys.push(key);
        return { success: !options.limited };
      },
    },
  };
  const deps: GeocodeDeps = {
    cache: () => cache,
    fetch: nominatim,
    sleep: async (ms) => void sleeps.push(ms),
  };
  const app = geocodeApp(deps);
  const ask = (path: string, headers: Record<string, string> = {}) =>
    app.fetch(new Request(`${SITE}${path}`, { headers }), env);
  return { ask, env, cache, nominatim, sleeps, paceCalls, stored, limitKeys };
}

describe('the proxy', () => {
  beforeEach(() => vi.useFakeTimers({ now: 1_000_000 }));
  afterEach(() => vi.useRealTimers());

  it('asks the one Nominatim host as the site, with nothing of the visitor', async () => {
    const { ask, nominatim, limitKeys } = proxy();
    const response = await ask(
      `${GEOCODE_PATH}/search?q=Lisboa&url=https://evil.example&host=evil.example`,
      {
        Cookie: 'session=1',
        'cf-connecting-ip': '203.0.113.7',
        'X-Forwarded-For': '203.0.113.7',
      },
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(PLACE);
    const [url, init] = nominatim.mock.calls[0];
    expect(url).toBe(
      `${NOMINATIM_URL}/search?q=lisboa&format=jsonv2&limit=5&accept-language=en`,
    );
    expect(init?.headers).toEqual({
      'User-Agent': `Nautavo (+${SITE})`,
      Referer: `${SITE}/`,
      Accept: 'application/json',
    });
    // The connection's limit is counted under an HMAC, never its address.
    expect(limitKeys[0]).toMatch(/^[0-9a-f]{64}$/);
  });

  it('answers a cached search without Nominatim or the pace', async () => {
    const { ask, nominatim, paceCalls, stored } = proxy();
    await ask(`${GEOCODE_PATH}/search?q=Rua+Augusta`);
    const [cached] = stored.values();
    expect(cached.headers.get('Cache-Control')).toBe(
      `public, max-age=${CACHE_SECONDS}`,
    );
    const again = await ask(`${GEOCODE_PATH}/search?q=++rua+AUGUSTA+`);
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual(PLACE);
    expect(nominatim).toHaveBeenCalledTimes(1);
    expect(paceCalls).toHaveBeenCalledTimes(1);
  });

  it('starts requests at least 1.1 s apart, then refuses with Retry-After', async () => {
    const { ask, nominatim, sleeps } = proxy();
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++)
      statuses.push((await ask(`${GEOCODE_PATH}/search?q=place+${i}`)).status);
    // Fake time stands still: each start waits its turn, up to 5 s.
    expect(sleeps).toEqual([1100, 2200, 3300, 4400]);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429, 429]);
    expect(nominatim).toHaveBeenCalledTimes(5);
    const refused = await ask(`${GEOCODE_PATH}/reverse?lat=1&lon=2`);
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get('Retry-After'))).toBeGreaterThan(0);
    vi.advanceTimersByTime(10_000);
    expect((await ask(`${GEOCODE_PATH}/reverse?lat=1&lon=2`)).status).toBe(200);
  });

  it("refuses a connection over its limit and a search it can't read", async () => {
    const limited = proxy({ limited: true });
    const refused = await limited.ask(`${GEOCODE_PATH}/search?q=Lisboa`);
    expect(refused.status).toBe(429);
    expect(refused.headers.get('Retry-After')).toBe('60');
    expect(limited.nominatim).not.toHaveBeenCalled();
    const { ask, nominatim } = proxy();
    expect((await ask(`${GEOCODE_PATH}/search?q=`)).status).toBe(400);
    expect(nominatim).not.toHaveBeenCalled();
  });

  it("tells Nominatim's failures (502) from its own (503)", async () => {
    const upstream = proxy();
    upstream.nominatim.mockResolvedValueOnce(
      new Response('busy', { status: 503 }),
    );
    const failed = await upstream.ask(`${GEOCODE_PATH}/search?q=Lisboa`);
    expect(failed.status).toBe(502);
    expect(upstream.stored.size).toBe(0);
    const own = await proxy({ paceFails: true }).ask(
      `${GEOCODE_PATH}/search?q=Lisboa`,
    );
    expect(own.status).toBe(503);
    expect(own.headers.get('Content-Type')).toContain('application/json');
  });

  it('is not set up without its bindings, behind the Worker headers', async () => {
    const response = await worker.fetch(
      new Request(`${SITE}${GEOCODE_PATH}/search?q=Lisboa`),
    );
    expect(response.status).toBe(503);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(
      (await worker.fetch(new Request(`${SITE}${GEOCODE_PATH}/lookup`))).status,
    ).toBe(404);
  });

  it('never lets the browser keep a cached answer', async () => {
    const { ask, env, cache } = proxy();
    await ask(`${GEOCODE_PATH}/search?q=Lisboa`);
    vi.stubGlobal('caches', { default: cache });
    try {
      const response = await worker.fetch(
        new Request(`${SITE}${GEOCODE_PATH}/search?q=Lisboa`),
        env,
      );
      expect(await response.json()).toEqual(PLACE);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('the page', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
  const answers = {
    ok: () => Response.json(PLACE),
    workerDown: () => Response.json({ message: 'x' }, { status: 503 }),
    platformPage: () =>
      new Response('<h1>Error 1027</h1>', {
        status: 429,
        headers: { 'Content-Type': 'text/html' },
      }),
    busy: () => Response.json({ message: 'x' }, { status: 429 }),
    upstream: () => Response.json({ message: 'x' }, { status: 502 }),
    network: () => Promise.reject(new TypeError('Failed to fetch')),
  };
  /** Searches `query` with the proxy answering `first`; the calls made. */
  async function search(query: string, first: () => unknown) {
    vi.useFakeTimers();
    const fetch = vi.fn(async (url: string) =>
      url.startsWith(GEOCODE_PATH) ? first() : Response.json(PLACE),
    );
    vi.stubGlobal('fetch', fetch);
    const result = searchAddress(query, NOMINATIM_URL).catch(
      (error: unknown) => error,
    );
    await untilRequested(fetch);
    await vi.advanceTimersByTimeAsync(100);
    return {
      result: await result,
      urls: fetch.mock.calls.map(([url]) => String(url)),
    };
  }

  it('asks the proxy, and nothing more when it answers', async () => {
    const { result, urls } = await search('Porto', answers.ok);
    expect(result).toEqual(PLACE);
    expect(urls).toEqual([
      `${GEOCODE_PATH}/search?q=porto&format=jsonv2&limit=5&accept-language=en`,
    ]);
  });

  it('asks Nominatim once directly when the proxy itself fails', async () => {
    for (const [query, failure] of [
      ['Braga', answers.workerDown],
      ['Faro', answers.platformPage],
      ['Évora', answers.network],
    ] as const) {
      const { result, urls } = await search(query, failure);
      expect(result, query).toEqual(PLACE);
      expect(urls, query).toHaveLength(2);
      expect(urls[1], query).toMatch(`${NOMINATIM_URL}/search?q=`);
    }
  });

  it("never goes around the proxy's limits or Nominatim's failures", async () => {
    for (const [query, answer] of [
      ['Leiria', answers.busy],
      ['Viseu', answers.upstream],
    ] as const) {
      const { result, urls } = await search(query, answer);
      expect(result, query).toBeInstanceOf(Error);
      expect(urls, query).toHaveLength(1);
    }
  });

  it('names a moved point through the proxy at the 6 decimals of links', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn<(url: string) => Promise<Response>>(async () =>
      Response.json(PLACE[0]),
    );
    vi.stubGlobal('fetch', fetch);
    const name = placeName([38.7000001, -9.1], NOMINATIM_URL, () => true);
    await untilRequested(fetch);
    expect(await name).toBe('Lisboa, Portugal');
    expect(fetch.mock.calls[0][0]).toBe(
      `${GEOCODE_PATH}/reverse?lat=38.700000&lon=-9.100000&format=jsonv2&zoom=17&accept-language=en`,
    );
  });
});
