import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GEOCODE_PATH,
  geocodeQuery,
  NOMINATIM_URL,
} from '../src/geocode-format';
import { CACHE_SECONDS, geocodeApp, type GeocodeEnv } from '../src/geocode';
import { PACE_MS, PACE_WAIT_MS, reserve } from '../src/service-pace';
import { placeName, searchAddress, type SearchResult } from '../src/search';
import worker from '../src/worker';
import { untilRequested } from './fetch-helpers';
import {
  answerOf,
  countsOf,
  fakePlatform,
  oneCount,
  SITE,
  type ProxyOptions,
} from './proxy-helpers';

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
        addressdetails: '1',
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

  it('passes on an area to prefer in whole degrees and nothing finer', () => {
    const area = (viewbox: string) =>
      geocodeQuery('search', new URLSearchParams({ q: 'Lisboa', viewbox }));
    expect(area('-44,-24,-42,-22')?.get('viewbox')).toBe('-44,-24,-42,-22');
    for (const wrong of [
      '-44.21,-24,-42,-22',
      '-44,-24,-42',
      '-42,-24,-44,-22',
      '-44,-91,-42,-22',
      '-44,-24,-42,-22&bounded=1',
      '',
    ])
      expect(area(wrong), wrong).toBeNull();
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
function proxy(options: ProxyOptions = {}) {
  const platform = fakePlatform(() => Response.json(PLACE), options);
  const env: GeocodeEnv = { ...platform.env, GEOCODE_LIMIT: platform.limit };
  const app = geocodeApp(platform.deps);
  const ask = (path: string, headers: Record<string, string> = {}) =>
    app.fetch(new Request(`${SITE}${path}`, { headers }), env);
  return { ...platform, ask, env, nominatim: platform.upstream };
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
      `${NOMINATIM_URL}/search?q=lisboa&format=jsonv2&limit=5&accept-language=en&addressdetails=1`,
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

describe('the result counts', () => {
  beforeEach(() => vi.useFakeTimers({ now: 1_000_000 }));
  afterEach(() => vi.useRealTimers());
  const count = (outcome: string, pace = 'none', route = 'search') => ({
    service: 'nominatim',
    outcome,
    route,
    pace,
  });

  it('answers and counts ok when the cache cannot store it (#454)', async () => {
    const { ask, nominatim, points } = proxy({ cacheFails: true });
    const response = await ask(`${GEOCODE_PATH}/search?q=Lisboa`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(PLACE);
    expect(nominatim).toHaveBeenCalledTimes(1);
    expect(oneCount(points)).toEqual(count('ok', 'immediate'));
  });

  it('counts each answer once: from Nominatim, from the cache, after a wait', async () => {
    const { ask, nominatim, points } = proxy();
    nominatim.mockImplementation(async () => {
      vi.setSystemTime(Date.now() + 250);
      return Response.json(PLACE);
    });
    await ask(`${GEOCODE_PATH}/search?q=Lisboa`);
    expect(countsOf(points)).toEqual([
      { ...count('ok', 'immediate'), ms: 250 },
    ]);
    await ask(`${GEOCODE_PATH}/search?q=lisboa`);
    expect(oneCount(points)).toEqual(count('cached'));
    // The wait for the pace is noted on the answer's count, not counted.
    const waited = await ask(`${GEOCODE_PATH}/reverse?lat=1&lon=2`);
    expect(waited.status).toBe(200);
    expect(oneCount(points)).toEqual(count('ok', 'waited', 'reverse'));
  });

  it("counts the pace's and the connection's refusals apart", async () => {
    const { ask, points } = proxy();
    for (let i = 0; i < 6; i++)
      await ask(`${GEOCODE_PATH}/search?q=place+${i}`);
    expect(
      countsOf(points).map(({ outcome, pace }) => [outcome, pace]),
    ).toEqual([
      ['ok', 'immediate'],
      ...Array.from({ length: 4 }, () => ['ok', 'waited']),
      ['pace_busy', 'busy'],
    ]);
    const limited = proxy({ limited: true });
    await limited.ask(`${GEOCODE_PATH}/search?q=Lisboa`);
    expect(oneCount(limited.points)).toEqual(count('connection_limit'));
  });

  it('counts its refusals, its own failures and the missing set-up', async () => {
    const { ask, env, points } = proxy();
    await ask(`${GEOCODE_PATH}/search?q=`);
    expect(oneCount(points)).toEqual(count('invalid'));
    const app = geocodeApp(proxy().deps);
    await app.fetch(
      new Request(`${SITE}${GEOCODE_PATH}/search?q=Lisboa`, { method: 'POST' }),
      env,
    );
    expect(oneCount(points)).toEqual(count('method'));
    await app.fetch(new Request(`${SITE}${GEOCODE_PATH}/lookup`), env);
    expect(oneCount(points)).toEqual(count('not_found', 'none', 'other'));
    for (const missing of ['RATE_LIMIT_KEY', 'AUTH_URL'] as const) {
      const response = await app.fetch(
        new Request(`${SITE}${GEOCODE_PATH}/search?q=Lisboa`),
        { ...env, [missing]: undefined },
      );
      expect(response.status).toBe(503);
      expect(oneCount(points)).toEqual(count('not_configured'));
    }
    const failing = proxy({ paceFails: true });
    expect((await failing.ask(`${GEOCODE_PATH}/search?q=Lisboa`)).status).toBe(
      503,
    );
    expect(oneCount(failing.points)).toEqual(count('worker_error'));
  });

  it("counts Nominatim's failures by kind, all one 502 to the page", async () => {
    const answers: [() => Promise<Response>, string][] = [
      [async () => new Response('busy', { status: 503 }), 'upstream_failed'],
      [async () => new Response('slow down', { status: 429 }), 'upstream_busy'],
      [async () => new Response('<html>'), 'upstream_failed'],
      [
        async () => {
          throw new TypeError('network');
        },
        'upstream_unreachable',
      ],
      [
        async () => {
          throw new DOMException('late', 'TimeoutError');
        },
        'upstream_timeout',
      ],
    ];
    for (const [answer, outcome] of answers) {
      const { ask, nominatim, points } = proxy();
      nominatim.mockImplementationOnce(answer);
      expect((await ask(`${GEOCODE_PATH}/search?q=Lisboa`)).status).toBe(502);
      expect(oneCount(points)).toEqual(count(outcome, 'immediate'));
    }
  });

  it('answers the same without the dataset or when writing fails', async () => {
    const run = async (options: ProxyOptions) => {
      const { ask, stored, paceCalls, nominatim } = proxy(options);
      const answers = [];
      for (const path of [
        '/search?q=Lisboa',
        '/search?q=lisboa',
        '/reverse?lat=1&lon=2',
        '/search?q=',
      ])
        answers.push(await answerOf(await ask(`${GEOCODE_PATH}${path}`)));
      return {
        answers,
        stored: [...stored.keys()],
        pace: paceCalls.mock.calls.length,
        asked: nominatim.mock.calls.map(([url]) => url),
      };
    };
    const counted = await run({});
    expect(await run({ usage: 'off' })).toEqual(counted);
    expect(await run({ usage: 'fails' })).toEqual(counted);
    const limited = await run({ limited: true });
    expect(await run({ limited: true, usage: 'fails' })).toEqual(limited);
  });

  it('keeps no search, place, coordinate or address of who asked', async () => {
    const { ask, points } = proxy();
    await ask(`${GEOCODE_PATH}/search?q=Rua+Augusta+123`, {
      'cf-connecting-ip': '203.0.113.7',
    });
    await ask(`${GEOCODE_PATH}/reverse?lat=-23.55052&lon=-46.633308`);
    const written = JSON.stringify(points);
    for (const value of [
      'Augusta',
      'augusta',
      '23.55',
      '46.63',
      '203.0.113',
      'Lisboa',
    ])
      expect(written).not.toContain(value);
    expect(countsOf(points)).toHaveLength(2);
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
      `${GEOCODE_PATH}/search?q=porto&format=jsonv2&limit=5&accept-language=en&addressdetails=1`,
    ]);
  });

  it('asks for the region of the map first, and for no region elsewhere', async () => {
    vi.useFakeTimers();
    const ask = vi.fn<(url: string) => Promise<Response>>(async () =>
      Response.json([]),
    );
    vi.stubGlobal('fetch', ask);
    const near = searchAddress('Braga', NOMINATIM_URL, [-22.94, -43.21]);
    const far = searchAddress('Braga', NOMINATIM_URL, [-22.94, -43.21], true);
    // Nearby maps share the answer: the area is the same.
    const again = searchAddress('braga', NOMINATIM_URL, [-23.2, -43.4]);
    await vi.runAllTimersAsync();
    await Promise.all([near, far, again]);
    expect(
      ask.mock.calls.map(([url]) =>
        new URL(url, 'https://nautavo.example').searchParams.get('viewbox'),
      ),
    ).toEqual(['-44,-24,-42,-22', null]);
  });

  it('never sends a search left behind while it waited its turn', async () => {
    vi.useFakeTimers();
    const ask = vi.fn<(url: string) => Promise<Response>>(async () =>
      Response.json([]),
    );
    vi.stubGlobal('fetch', ask);
    let current = true;
    const left = ['Left one', 'Left two'].map((query) =>
      searchAddress(query, NOMINATIM_URL, undefined, false, () => current),
    );
    current = false;
    const dropped = left.map((search) =>
      expect(search).rejects.toMatchObject({ name: 'AbortError' }),
    );
    const wanted = searchAddress('Wanted', NOMINATIM_URL);
    await vi.runAllTimersAsync();
    await Promise.all([...dropped, wanted]);
    expect(
      ask.mock.calls.map(([url]) =>
        new URL(url, 'https://nautavo.example').searchParams.get('q'),
      ),
    ).toEqual(['wanted']);
  });

  it('ends a sent search that was left, keeping the spacing', async () => {
    vi.useFakeTimers({ now: 5_000_000 });
    const sent: [string, number][] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, { signal }: RequestInit) => {
        const q = new URL(url, 'https://nautavo.example').searchParams.get('q');
        sent.push([q!, Date.now()]);
        // A server that never answers the first.
        return q === 'silent'
          ? new Promise<Response>((_, reject) =>
              signal!.addEventListener('abort', () =>
                reject(signal!.reason as Error),
              ),
            )
          : Promise.resolve(Response.json([]));
      }),
    );
    let current = true;
    const left = searchAddress(
      'Silent',
      NOMINATIM_URL,
      undefined,
      false,
      () => current,
    );
    const dropped = expect(left).rejects.toMatchObject({ name: 'AbortError' });
    await vi.advanceTimersByTimeAsync(2000);
    current = false;
    const wanted = searchAddress('Wanted next', NOMINATIM_URL);
    await vi.advanceTimersByTimeAsync(2000);
    await Promise.all([dropped, wanted]);
    expect(sent.map(([q]) => q)).toEqual(['silent', 'wanted next']);
    expect(sent[1][1] - sent[0][1]).toBeGreaterThanOrEqual(1100);
  });

  it('ends a sent search that was left for the name of a moved point', async () => {
    vi.useFakeTimers({ now: 9_000_000 });
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, { signal }: RequestInit) =>
        url.includes('/search')
          ? new Promise<Response>((_, reject) =>
              signal!.addEventListener('abort', () =>
                reject(signal!.reason as Error),
              ),
            )
          : Promise.resolve(Response.json({})),
      ),
    );
    let current = true;
    const left = searchAddress(
      'Silent again',
      NOMINATIM_URL,
      undefined,
      false,
      () => current,
    );
    const dropped = expect(left).rejects.toMatchObject({ name: 'AbortError' });
    await vi.advanceTimersByTimeAsync(2000);
    current = false;
    const named = placeName([1.5, 2.5], NOMINATIM_URL, () => true);
    await vi.advanceTimersByTimeAsync(2000);
    await dropped;
    expect(await named).toBeNull();
  });

  it('lists an address by its street and number, and says it is not exact', async () => {
    const entry = (number?: string) => ({
      display_name: 'As the service writes it',
      name: number ? '' : 'Rua Augusta',
      lat: '38.71',
      lon: '-9.13',
      category: number ? 'place' : 'highway',
      place_rank: number ? 30 : 26,
      address: {
        road: 'Rua Augusta',
        ...(number && { house_number: number }),
        suburb: 'Baixa',
        city: 'Lisbon',
        country: 'Portugal',
        country_code: 'pt',
      },
    });
    const found = async (query: string, ...entries: unknown[]) =>
      (
        (await search(query, () => Response.json(entries)))
          .result as SearchResult[]
      ).map(({ title, detail, approximate, display_name }) => [
        title,
        detail,
        approximate,
        display_name,
      ]);
    expect(await found('25 Rua Augusta', entry(), entry('25'))).toEqual([
      [
        'Rua Augusta, 25',
        'Baixa · Lisbon · Portugal',
        false,
        'Rua Augusta, 25, Baixa, Lisbon, Portugal',
      ],
      [
        'Rua Augusta',
        'Baixa · Lisbon · Portugal',
        true,
        'Rua Augusta, Baixa, Lisbon, Portugal',
      ],
    ]);
  });

  it.each(['Rua dos Pinheiros,134', '134 Rua dos Pinheiros'])(
    'keeps a confirmed number ahead of an unstructured result for %s',
    async (query) => {
      const bare = {
        lat: '-23.56',
        lon: '-46.68',
        display_name: 'Rua dos Pinheiros, São Paulo',
      };
      const exact = {
        ...bare,
        lat: '-23.57',
        address: {
          road: 'Rua dos Pinheiros',
          house_number: '134',
          city: 'São Paulo',
        },
      };
      const { result } = await search(query, () =>
        Response.json([bare, exact]),
      );
      expect(result).toMatchObject([
        { title: 'Rua dos Pinheiros, 134', approximate: false },
        { display_name: bare.display_name, approximate: true },
      ]);
    },
  );

  it('shows only complete entries, and none as no results (#459)', async () => {
    const incomplete = [
      { display_name: 'No position' },
      { display_name: '', lat: '1', lon: '2' },
      { display_name: 'Blank', lat: ' ', lon: '2' },
      { display_name: 'Out of range', lat: '91', lon: '2' },
      { lat: '1', lon: '2' },
      null,
      'Lisboa',
    ];
    const mixed = await search('Sintra', () =>
      Response.json([...incomplete, ...PLACE]),
    );
    expect(mixed.result).toEqual(PLACE);
    const none = await search('Cascais', () => Response.json(incomplete));
    expect(none.result).toEqual([]);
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
