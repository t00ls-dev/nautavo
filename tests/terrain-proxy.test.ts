import { describe, expect, it, vi } from 'vitest';
import {
  terrainProxyFailed,
  terrainProxyUrl,
  withTerrainFallback,
} from '../src/basemap';
import { TERRAIN_PATH, TERRAIN_URL } from '../src/terrain-format';
import { DailyCount } from '../src/daily-count';
import { CACHE_SECONDS, terrainApp, terrainTile } from '../src/terrain-proxy';
import { serviceRecord } from '../src/service-status';
import worker from '../src/worker';
import {
  answerOf,
  countsOf,
  fakePlatform,
  oneCount,
  SITE,
  type ProxyOptions,
} from './proxy-helpers';

/** The bytes of a tile, as S3 sends them. */
const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const tile = () =>
  new Response(PNG, { headers: { 'Content-Type': 'image/png' } });

/** The proxy on fake platform parts: a cache and S3. */
function proxy(answer: () => Response | Promise<Response> = tile) {
  const platform = fakePlatform(answer);
  const app = terrainApp(platform.deps);
  const ask = (path: string, init: RequestInit = {}) =>
    app.fetch(new Request(`${SITE}${TERRAIN_PATH}${path}`, init), platform.env);
  return { ...platform, ask };
}

describe('the terrain proxy', () => {
  it('names one tile by one address, within the zooms S3 holds', () => {
    expect(terrainTile('12', '1955', '1545')).toBe('/12/1955/1545.png');
    expect(terrainTile('0', '0', '0')).toBe('/0/0/0.png');
    expect(terrainTile('15', '32767', '32767')).toBe('/15/32767/32767.png');
    for (const [z, x, y] of [
      ['16', '0', '0'],
      ['2', '4', '0'],
      ['2', '0', '4'],
      ['02', '0', '0'],
      ['2', '-1', '0'],
      ['2', '1.5', '0'],
      ['', '0', '0'],
      ['2', '0x1', '0'],
    ])
      expect(terrainTile(z, x, y), `${z}/${x}/${y}`).toBeNull();
  });

  it('passes a tile on from S3 once, then answers from the cache', async () => {
    const { ask, upstream, stored } = proxy();
    const first = await ask('/12/1955/1545.png');
    expect(first.status).toBe(200);
    expect(new Uint8Array(await first.arrayBuffer())).toEqual(PNG);
    expect(first.headers.get('Content-Type')).toBe('image/png');
    expect(first.headers.get('Cache-Control')).toBe(
      `public, max-age=${CACHE_SECONDS}, immutable`,
    );
    expect(upstream).toHaveBeenCalledOnce();
    const [url, init] = upstream.mock.calls[0];
    expect(url).toBe(TERRAIN_URL.replace('{z}/{x}/{y}', '12/1955/1545'));
    // Only the site's name goes to S3, nothing of the visitor's.
    expect(init?.headers).toEqual({
      'User-Agent': `Nautavo (+${SITE})`,
      Referer: `${SITE}/`,
      Accept: 'image/png',
    });
    expect([...stored.keys()]).toEqual([
      `${SITE}${TERRAIN_PATH}/12/1955/1545.png`,
    ]);
    const again = await ask('/12/1955/1545.png');
    expect(new Uint8Array(await again.arrayBuffer())).toEqual(PNG);
    expect(upstream).toHaveBeenCalledOnce();
  });

  it('keeps the whole tile of a HEAD, which is answered without it', async () => {
    const { ask, upstream } = proxy();
    const head = await ask('/12/1955/1545.png', { method: 'HEAD' });
    expect(head.status).toBe(200);
    expect(head.body).toBeNull();
    const kept = await ask('/12/1955/1545.png');
    expect(new Uint8Array(await kept.arrayBuffer())).toEqual(PNG);
    expect(upstream).toHaveBeenCalledOnce();
  });

  it('refuses another address or method without asking S3', async () => {
    const { ask, upstream } = proxy();
    for (const path of [
      '/16/0/0.png',
      '/1/2/0.png',
      '/1/0/0.jpg',
      '/1/0/0',
      '/1/0/0/0.png',
      '/x/0/0.png',
    ])
      expect((await ask(path)).status, path).toBe(400);
    expect((await ask('/1/0/0.png', { method: 'POST' })).status).toBe(405);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('says a tile S3 lacks is missing and S3 failing is a 502, keeping neither', async () => {
    for (const [answer, status] of [
      [() => new Response('', { status: 404 }), 404],
      [() => new Response('', { status: 403 }), 502],
      [() => new Response('', { status: 500 }), 502],
      [() => Promise.reject(new TypeError('Failed to fetch')), 502],
    ] as const) {
      const { ask, stored } = proxy(answer);
      const response = await ask('/3/1/2.png');
      expect(response.status).toBe(status);
      expect(response.headers.get('Content-Type')).toContain(
        'application/json',
      );
      expect(stored.size).toBe(0);
    }
  });

  it('answers its own 503 past the daily ceiling, without asking S3', async () => {
    const platform = fakePlatform(tile);
    const app = terrainApp(platform.deps, {
      take: () => ({ allowed: false }),
    } as never);
    const response = await app.fetch(
      new Request(`${SITE}${TERRAIN_PATH}/3/1/2.png`),
      { ...platform.env, DB: {} as never },
    );
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      message: "Today's terrain tiles are spent here.",
      limit: 'daily',
    });
    // Until the next UTC midnight.
    const wait = Number(response.headers.get('Retry-After'));
    expect(wait).toBeGreaterThan(0);
    expect(wait).toBeLessThanOrEqual(24 * 60 * 60);
    expect(platform.upstream).not.toHaveBeenCalled();
  });

  it('is not set up without the site, behind the Worker headers', async () => {
    const response = await worker.fetch(
      new Request(`${SITE}${TERRAIN_PATH}/3/1/2.png`),
    );
    expect(response.status).toBe(503);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('lets the browser keep a tile, through the Worker', async () => {
    const { env, cache, upstream } = proxy();
    vi.stubGlobal('caches', { default: cache });
    vi.stubGlobal('fetch', upstream);
    try {
      const response = await worker.fetch(
        new Request(`${SITE}${TERRAIN_PATH}/3/1/2.png`),
        env,
      );
      expect(response.status).toBe(200);
      expect(response.headers.get('Cache-Control')).toBe(
        `public, max-age=${CACHE_SECONDS}, immutable`,
      );
      expect(response.headers.get('Content-Security-Policy')).toBeTruthy();
      const refused = await worker.fetch(
        new Request(`${SITE}${TERRAIN_PATH}/30/1/2.png`),
        env,
      );
      expect(refused.status).toBe(400);
      expect(refused.headers.get('Cache-Control')).toBe('no-store');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('the result counts', () => {
  const count = (outcome: string) => ({
    service: 'terrain_tiles',
    outcome,
    route: 'tile',
    pace: 'none',
  });

  it('counts each tile once, from S3 or the cache, under one name', async () => {
    const { ask, points } = proxy();
    await ask('/12/1955/1545.png');
    await ask('/12/1955/1545.png');
    expect(countsOf(points).map(({ outcome }) => outcome)).toEqual([
      'ok',
      'cached',
    ]);
  });

  it("counts S3's answers and failures, the refusals and its own failures by kind", async () => {
    const cases: [() => Response | Promise<Response>, number, string][] = [
      [() => new Response('', { status: 404 }), 404, 'upstream_missing'],
      [() => new Response('', { status: 403 }), 502, 'upstream_failed'],
      [() => new Response('', { status: 429 }), 502, 'upstream_busy'],
      [
        () => Promise.reject(new TypeError('Failed to fetch')),
        502,
        'upstream_unreachable',
      ],
      [
        () => Promise.reject(new DOMException('late', 'TimeoutError')),
        502,
        'upstream_timeout',
      ],
    ];
    for (const [answer, status, outcome] of cases) {
      const { ask, points } = proxy(answer);
      expect((await ask('/3/1/2.png')).status).toBe(status);
      expect(oneCount(points)).toEqual(count(outcome));
    }
    const { ask, points, env, deps } = proxy();
    for (const [path, init, status, outcome] of [
      ['/16/0/0.png', {}, 400, 'invalid'],
      ['/1/0/0/0.png', {}, 400, 'invalid'],
      ['/1/0/0.png', { method: 'POST' }, 405, 'method'],
    ] as const) {
      expect((await ask(path, init)).status).toBe(status);
      expect(oneCount(points)).toEqual(count(outcome));
    }
    const app = terrainApp(deps);
    const unset = await app.fetch(
      new Request(`${SITE}${TERRAIN_PATH}/3/1/2.png`),
      {
        ...env,
        AUTH_URL: undefined,
      },
    );
    expect(unset.status).toBe(503);
    expect(oneCount(points)).toEqual(count('not_configured'));
    const broken = terrainApp({
      ...deps,
      cache: () => {
        throw new Error('no cache');
      },
    });
    const failed = await broken.fetch(
      new Request(`${SITE}${TERRAIN_PATH}/3/1/2.png`),
      env,
    );
    expect(failed.status).toBe(503);
    expect(oneCount(points)).toEqual(count('worker_error'));
  });

  it('counts a tile past the daily ceiling apart', async () => {
    const platform = fakePlatform(tile);
    const app = terrainApp(platform.deps, {
      take: () => ({ allowed: false }),
    } as never);
    await app.fetch(new Request(`${SITE}${TERRAIN_PATH}/3/1/2.png`), {
      ...platform.env,
      DB: {} as never,
    });
    expect(oneCount(platform.points)).toEqual(count('daily_limit'));
  });

  it('answers the same and writes the same daily count without the dataset or when writing fails', async () => {
    const run = async (options: ProxyOptions) => {
      const platform = fakePlatform(tile, options);
      // D1 as the daily count uses it: every statement it runs, recorded.
      const statements: unknown[][] = [];
      let total = 0;
      const db = {
        prepare: (sql: string) => ({
          bind: (...args: unknown[]) => ({ sql, args }),
        }),
        batch: async (batch: { sql: string; args: unknown[] }[]) => {
          statements.push(batch.map(({ sql, args }) => [sql, ...args]));
          total += batch[0].args[2] as number;
          return [{ results: [{ count: total }] }, { results: [] }];
        },
      };
      const app = terrainApp(platform.deps, new DailyCount('terrain', 3));
      const env = { ...platform.env, DB: db as never };
      const answers = [];
      for (const path of [
        '/3/1/2.png',
        '/3/1/2.png',
        '/3/1/3.png',
        '/9/0/0.png',
        '/30/0/0.png',
      ])
        answers.push(
          await answerOf(
            await app.fetch(new Request(`${SITE}${TERRAIN_PATH}${path}`), env),
          ),
        );
      return {
        answers,
        statements,
        stored: [...platform.stored.keys()],
        asked: platform.upstream.mock.calls.map(([url]) => url),
      };
    };
    vi.useFakeTimers({ now: Date.UTC(2026, 11, 12, 12) });
    try {
      const counted = await run({});
      expect(counted.answers.map(({ status }) => status)).toEqual([
        200, 200, 200, 503, 400,
      ]);
      expect(await run({ usage: 'off' })).toEqual(counted);
      expect(await run({ usage: 'fails' })).toEqual(counted);
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps no zoom, column, row or address of who asked', async () => {
    // Time stands still, so the duration cannot read as a tile number.
    vi.useFakeTimers({ now: 1_000_000 });
    const { ask, points } = proxy();
    try {
      await ask('/14/12345/6789.png', {
        headers: { 'cf-connecting-ip': '203.0.113.7' },
      });
    } finally {
      vi.useRealTimers();
    }
    const written = JSON.stringify(points);
    for (const value of ['14', '12345', '6789', '203.0.113', '.png', '/api/'])
      expect(written).not.toContain(value);
    expect(countsOf(points)).toHaveLength(1);
  });
});

describe('the page', () => {
  it('asks the proxy at an absolute address, for its blob: worker', () => {
    expect(terrainProxyUrl('https://nautavo.com')).toBe(
      'https://nautavo.com/api/terrain/{z}/{x}/{y}.png',
    );
  });

  it('goes to S3 only when the proxy itself failed', () => {
    const response = (status: number) =>
      new Error(
        `Error: Bad response: ${status} for ${SITE}/api/terrain/1/0/0.png`,
      );
    // No answer, the Worker down or its daily requests spent (1027).
    for (const error of [
      new Error('TypeError: Failed to fetch'),
      new Error('TypeError: Load failed'),
      response(500),
      response(503),
      response(429),
      response(403),
    ])
      expect(terrainProxyFailed(error, false), String(error)).toBe(true);
    // A missing tile, S3's own failure, a refusal, the deadline, a cancel.
    for (const error of [
      response(404),
      response(502),
      response(400),
      new Error('Error: Fetching DEM tile x timed out after 10000ms'),
      new Error('aborted'),
    ])
      expect(terrainProxyFailed(error, false), String(error)).toBe(false);
    expect(terrainProxyFailed(new Error('Failed to fetch'), true)).toBe(false);
  });

  /** A failure as maplibre-contour's worker passes it. */
  const failing = (status: number): Promise<unknown> =>
    Promise.reject(new Error(`Error: Bad response: ${status} for x`));
  /** A tile source whose tiles and contour tiles answer as given, adding a
   * fetch mark to the tile's timer as maplibre-contour's worker does. */
  const tiles = (
    tile: () => Promise<unknown>,
    contours: () => Promise<unknown> = tile,
  ) => {
    const marked =
      (answer: () => Promise<unknown>) =>
      (...args: unknown[]) => {
        const timer = args.at(-1) as { marks: { fetch: unknown[] } };
        timer.marks.fetch.push([0, 1]);
        return answer();
      };
    const spies = {
      fetchTile: vi.fn<(...args: unknown[]) => Promise<unknown>>(marked(tile)),
      fetchContourTile: vi.fn<(...args: unknown[]) => Promise<unknown>>(
        marked(contours),
      ),
    };
    // The source withTerrainFallback changes, and the calls it received.
    return { ...spies, spies };
  };
  /** An answer whose worker sent `requests` requests for the tile. */
  const sent =
    (requests: number, answer: () => Promise<unknown>) =>
    (...args: unknown[]) => {
      const { marks } = args.at(-1) as ReturnType<typeof timer>;
      for (let i = 0; i < requests; i++) marks.fetch.push([0, 1]);
      return answer();
    };
  const timer = () => ({ marks: { fetch: [] as unknown[] } });
  const abort = new AbortController();

  it('takes the tiles from S3 for the rest of the visit once the proxy fails', async () => {
    const proxyTiles = tiles(() => failing(503));
    const direct = tiles(
      () => Promise.resolve('s3 tile'),
      () => Promise.resolve('s3 contours'),
    );
    withTerrainFallback(proxyTiles, direct);
    await expect(proxyTiles.fetchTile(3, 1, 2, abort, timer())).resolves.toBe(
      's3 tile',
    );
    expect(direct.fetchTile).toHaveBeenCalledOnce();
    // No later tile spends a request on the proxy.
    await expect(
      proxyTiles.fetchContourTile(3, 1, 2, {}, abort, timer()),
    ).resolves.toBe('s3 contours');
    await expect(proxyTiles.fetchTile(4, 1, 2, abort, timer())).resolves.toBe(
      's3 tile',
    );
    expect(direct.fetchTile).toHaveBeenCalledTimes(2);
    expect(direct.fetchContourTile).toHaveBeenCalledOnce();
    // S3 failing too ends there, with its error: no retry.
    direct.fetchTile.mockImplementationOnce(sent(1, () => failing(500)));
    await expect(proxyTiles.fetchTile(5, 1, 2, abort, timer())).rejects.toThrow(
      '500',
    );
    expect(direct.fetchTile).toHaveBeenCalledTimes(3);
  });

  it("sends the visit's first tile alone, the others after its answer", async () => {
    let fail = () => {};
    const proxyTiles = tiles(
      () =>
        new Promise((_, reject) => {
          fail = () => reject(new Error('Error: Bad response: 503 for x'));
        }),
    );
    const direct = tiles(() => Promise.resolve('s3 tile'));
    withTerrainFallback(proxyTiles, direct);
    const answers = [1, 2, 3].map((x) =>
      proxyTiles.fetchTile(3, x, 2, abort, timer()),
    );
    await Promise.resolve();
    expect(proxyTiles.spies.fetchTile).toHaveBeenCalledOnce();
    fail();
    await expect(Promise.all(answers)).resolves.toEqual([
      's3 tile',
      's3 tile',
      's3 tile',
    ]);
    expect(proxyTiles.spies.fetchTile).toHaveBeenCalledOnce();
    expect(direct.fetchTile).toHaveBeenCalledTimes(3);
  });

  it("goes to S3 at the proxy's daily ceiling as on any failure of the proxy", async () => {
    const proxyTiles = tiles(() => failing(503));
    const direct = tiles(() => Promise.resolve('s3 tile'));
    withTerrainFallback(proxyTiles, direct);
    await proxyTiles.fetchTile(3, 1, 2, abort, timer());
    await proxyTiles.fetchTile(3, 2, 2, abort, timer());
    expect(proxyTiles.spies.fetchTile).toHaveBeenCalledOnce();
  });

  it('keeps the proxy for a tile it lacks or S3 failed, asking S3 nothing', async () => {
    const proxyTiles = tiles(
      () => failing(404),
      () => failing(502),
    );
    const direct = tiles(() => Promise.resolve('s3 tile'));
    withTerrainFallback(proxyTiles, direct);
    await expect(proxyTiles.fetchTile(5, 1, 2, abort, timer())).rejects.toThrow(
      '404',
    );
    await expect(
      proxyTiles.fetchContourTile(5, 1, 2, {}, abort, timer()),
    ).rejects.toThrow('502');
    await expect(proxyTiles.fetchTile(6, 1, 2, abort, timer())).rejects.toThrow(
      '404',
    );
    expect(proxyTiles.spies.fetchTile).toHaveBeenCalledTimes(2);
    expect(direct.fetchTile).not.toHaveBeenCalled();
  });

  it('counts every request either source sent for Services in Settings', async () => {
    const start = serviceRecord('terrain').requests;
    const proxyTiles = tiles(() => Promise.resolve('tile'));
    const direct = tiles(() => Promise.resolve('s3 tile'));
    const { spies } = proxyTiles;
    withTerrainFallback(proxyTiles, direct);
    // A contour tile whose worker requested three tiles, then one from its
    // cache, which requested none.
    spies.fetchContourTile.mockImplementationOnce(
      sent(3, () => Promise.resolve('contours')),
    );
    await proxyTiles.fetchContourTile(11, 1, 2, {}, abort, timer());
    expect(serviceRecord('terrain')).toMatchObject({
      requests: start + 3,
      outcome: 'ok',
    });
    spies.fetchTile.mockImplementationOnce(
      sent(0, () => Promise.resolve('tile')),
    );
    await proxyTiles.fetchTile(11, 1, 2, abort, timer());
    expect(serviceRecord('terrain').requests).toBe(start + 3);
    // The proxy failing, then S3: both counted, S3's result last.
    spies.fetchTile.mockImplementationOnce(sent(1, () => failing(503)));
    await proxyTiles.fetchTile(12, 1, 2, abort, timer());
    expect(serviceRecord('terrain')).toMatchObject({
      requests: start + 5,
      outcome: 'ok',
    });
    direct.fetchTile.mockImplementationOnce(sent(1, () => failing(403)));
    await expect(
      proxyTiles.fetchTile(13, 1, 2, abort, timer()),
    ).rejects.toThrow();
    expect(serviceRecord('terrain')).toMatchObject({
      requests: start + 6,
      outcome: 'error',
      status: 403,
    });
  });
});
