import { describe, expect, it, vi } from 'vitest';
import {
  terrainProxyFailed,
  terrainProxyUrl,
  withTerrainFallback,
} from '../src/basemap';
import { TERRAIN_PATH, TERRAIN_URL } from '../src/terrain-format';
import { CACHE_SECONDS, terrainApp, terrainTile } from '../src/terrain-proxy';
import worker from '../src/worker';
import { fakePlatform, SITE } from './proxy-helpers';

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

  it('asks S3 once for a tile the proxy failed, and never again for it', async () => {
    const failing = (status: number): Promise<unknown> =>
      Promise.reject(new Error(`Error: Bad response: ${status} for x`));
    /** A tile source whose tiles and contour tiles answer as given. */
    const tiles = (
      tile: () => Promise<unknown>,
      contours: () => Promise<unknown>,
    ) => ({
      fetchTile: vi.fn<(...args: unknown[]) => Promise<unknown>>(tile),
      fetchContourTile:
        vi.fn<(...args: unknown[]) => Promise<unknown>>(contours),
    });
    const proxyTiles = tiles(
      () => failing(503),
      () => failing(503),
    );
    const direct = tiles(
      () => Promise.resolve('s3 tile'),
      () => Promise.resolve('s3 contours'),
    );
    withTerrainFallback(proxyTiles, direct);
    const abort = new AbortController();
    await expect(proxyTiles.fetchTile(3, 1, 2, abort)).resolves.toBe('s3 tile');
    expect(direct.fetchTile).toHaveBeenCalledExactlyOnceWith(3, 1, 2, abort);
    await expect(proxyTiles.fetchContourTile(3, 1, 2, {}, abort)).resolves.toBe(
      's3 contours',
    );
    expect(direct.fetchContourTile).toHaveBeenCalledOnce();
    // S3 failing too ends there, with its error: no retry.
    direct.fetchTile.mockImplementationOnce(() => failing(500));
    await expect(proxyTiles.fetchTile(4, 1, 2, abort)).rejects.toThrow('500');
    expect(direct.fetchTile).toHaveBeenCalledTimes(2);
    // A tile S3 lacks is not asked again there.
    const missing = tiles(
      () => failing(404),
      () => failing(502),
    );
    withTerrainFallback(missing, direct);
    await expect(missing.fetchTile(5, 1, 2, abort)).rejects.toThrow('404');
    await expect(missing.fetchContourTile(5, 1, 2, {}, abort)).rejects.toThrow(
      '502',
    );
    expect(direct.fetchTile).toHaveBeenCalledTimes(2);
    expect(direct.fetchContourTile).toHaveBeenCalledOnce();
  });
});
