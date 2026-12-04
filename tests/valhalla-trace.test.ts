import { afterEach, describe, expect, it, vi } from 'vitest';
import { encodePolyline } from '../src/road-attributes';
import { silentServer, slowServer, untilRequested } from './fetch-helpers';
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('valhallaTrace', () => {
  // A fresh module, so its routing queue holds no task from other tests.
  const fresh = async () => {
    vi.resetModules();
    return import('../src/valhalla-trace');
  };
  const coords: [number, number][] = [
    [-22.9, -43.2],
    [-22.9, -43.19],
    [-22.9, -43.18],
  ];
  const piece = (shift = 0) => ({
    coords: coords.map(([a, b]) => [a + shift, b] as [number, number]),
    at: [0, 1000, 2000],
  });
  it('matches a piece with map_snap, returns a checked route and caches it', async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        trip: {
          status: 0,
          summary: { length: 2, time: 120 },
          legs: [
            {
              shape: encodePolyline(coords),
              maneuvers: [
                { street_names: ['Rua A'], length: 2, time: 120, type: 1 },
              ],
            },
          ],
        },
      }),
    });
    vi.stubGlobal('fetch', fetch);
    const { valhallaTrace } = await fresh();
    const [route] = await valhallaTrace('https://valhalla.test', [piece()]);
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://valhalla.test/trace_route');
    expect(JSON.parse(init.body as string)).toMatchObject({
      costing: 'auto',
      shape_match: 'map_snap',
    });
    expect(route).toMatchObject({
      provider: 'Valhalla map matching',
      steps: [{ name: 'Rua A', kind: 'depart' }],
    });
    expect((route as { segments: unknown }).segments).toEqual([coords]);
    // The same piece again comes from the page-memory cache.
    await valhallaTrace('https://valhalla.test', [piece()]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('gives null for a trace the server cannot match and stops at a usage limit', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 400,
          json: async () => ({}),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 429,
          json: async () => ({}),
        }),
    );
    const { valhallaTrace, ValhallaLimitError } = await fresh();
    expect(await valhallaTrace('https://valhalla.test', [piece(0.01)])).toEqual(
      [null],
    );
    await expect(
      valhallaTrace('https://valhalla.test', [piece(0.02)]),
    ).rejects.toBeInstanceOf(ValhallaLimitError);
  });
  const answer = () => ({
    trip: {
      status: 0,
      summary: { length: 2, time: 120 },
      legs: [
        {
          shape: encodePolyline(coords),
          maneuvers: [
            { street_names: ['Rua A'], length: 2, time: 120, type: 1 },
          ],
        },
      ],
    },
  });
  it('cancels a track check: the piece under way stops, no other piece or bicycle profile is asked', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockImplementation(silentServer);
    vi.stubGlobal('fetch', fetch);
    vi.resetModules();
    const { checkTrack } = await import('../src/track-check');
    const { valhallaTrace } = await import('../src/valhalla-trace');
    const track = {
      segments: [coords.map(([a, b]) => [a + 0.05, b] as [number, number])],
      steps: [],
      distance: 2000,
      duration: null,
      provider: 'Imported GPX',
    };
    const controller = new AbortController();
    const check = checkTrack(
      track,
      'https://valhalla.test',
      'repair',
      [],
      undefined,
      () => true,
      controller.signal,
    );
    await untilRequested(fetch);
    controller.abort();
    expect(await check).toEqual({ kind: 'failed' });
    await vi.advanceTimersByTimeAsync(5000);
    expect(fetch).toHaveBeenCalledTimes(1);
    // The queue moves on: the next check starts within its 1.5 s.
    fetch.mockReset().mockResolvedValue(new Response(JSON.stringify(answer())));
    const next = valhallaTrace('https://valhalla.test', [piece(0.06)]);
    await vi.advanceTimersByTimeAsync(1500);
    expect((await next)[0]).toMatchObject({
      provider: 'Valhalla map matching',
    });
  });
  it('cancels the rest of the pieces, and awaits a slow piece nobody cancelled', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockImplementationOnce(slowServer(answer()));
    vi.stubGlobal('fetch', fetch);
    const { valhallaTrace } = await fresh();
    const signal = new AbortController().signal;
    const slow = valhallaTrace(
      'https://valhalla.test',
      [piece(0.07)],
      () => true,
      'auto',
      signal,
    );
    await vi.runAllTimersAsync();
    expect((await slow)[0]).toMatchObject({
      provider: 'Valhalla map matching',
    });
    fetch.mockReset().mockImplementation(silentServer);
    const controller = new AbortController();
    const two = valhallaTrace(
      'https://valhalla.test',
      [piece(0.08), piece(0.09)],
      () => true,
      'auto',
      controller.signal,
    );
    two.catch(() => undefined);
    await untilRequested(fetch);
    controller.abort();
    await expect(two).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(5000);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
