import { afterEach, describe, expect, it, vi } from 'vitest';
import { encodePolyline } from '../src/road-attributes';
import { silentServer, slowServer, untilRequested } from './fetch-helpers';
import { road } from './local-frame';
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
  /** One matched path of `/trace_route`, as Valhalla writes a trip. */
  const trip = (shape: [number, number][], name: string, km: number) => ({
    status: 0,
    summary: { length: km, time: km * 60 },
    legs: [
      {
        shape: encodePolyline(shape),
        maneuvers: [
          { street_names: [name], length: km, time: km * 60, type: 1 },
          { length: 0, time: 0, type: 4 },
        ],
      },
    ],
  });
  it('takes the paths after a discontinuity as the rest of the piece', async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        trip: trip(road(0, 1000, 100), 'Rua A', 1),
        alternates: [
          { trip: trip(road(1010, 2000, 100), 'Rua A', 1) },
          { trip: trip(road(2010, 3000, 100), 'Rua B', 1) },
          // An invalid path: it and the ones after it are left out.
          { trip: { ...trip(road(3010, 4000, 100), 'Rua C', 1), legs: [] } },
          { trip: trip(road(4010, 5000, 100), 'Rua D', 1) },
        ],
      }),
    });
    vi.stubGlobal('fetch', fetch);
    const { valhallaTrace } = await fresh();
    const [route] = await valhallaTrace('https://valhalla.test', [piece(0.1)]);
    expect(route).toMatchObject({
      distance: 3000,
      duration: 180,
      // One way on: the arrivals between paths go, a departure on the same
      // road continues it and one on another road is a plain continue.
      steps: [
        { name: 'Rua A', kind: 'depart', distance: 2000 },
        { name: 'Rua B', kind: 'continue', distance: 1000 },
        { kind: 'arrive' },
      ],
    });
    expect((route as { segments: unknown[] }).segments).toHaveLength(3);
  });
  it('aligns a piece the matcher covers in parts that join, with one request', async () => {
    const track = road(0, 3000, 10);
    const fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          trip: trip(road(0, 1200, 50), 'Rua A', 1.2),
          alternates: [{ trip: trip(road(1210, 3000, 50), 'Rua A', 1.79) }],
        }),
      ),
    );
    vi.stubGlobal('fetch', fetch);
    vi.resetModules();
    const { checkTrack } = await import('../src/track-check');
    const outcome = await checkTrack(
      {
        segments: [track],
        steps: [],
        distance: 3000,
        duration: null,
        provider: 'Imported GPX',
      },
      'https://valhalla.test',
      'repair',
      [],
    );
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(outcome).toMatchObject({
      kind: 'checked',
      check: { aligned: 1, off: [] },
    });
  });
  it('asks the bicycle profile for a piece the car profile covers only in parts', async () => {
    vi.useFakeTimers();
    // A road closed to cars from 1 to 1.2 km: the car's paths stop before
    // it and start again after, 200 m apart, near 97% of the track.
    const track = road(0, 3000, 10);
    const car = {
      trip: trip(road(0, 1000, 50), 'Rua A', 1),
      alternates: [{ trip: trip(road(1200, 3000, 50), 'Rua A', 1.8) }],
    };
    const bicycle = { trip: trip(road(0, 3000, 50), 'Rua A', 3) };
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(car)))
      .mockResolvedValueOnce(new Response(JSON.stringify(bicycle)));
    vi.stubGlobal('fetch', fetch);
    vi.resetModules();
    const { checkTrack } = await import('../src/track-check');
    const outcome = checkTrack(
      {
        segments: [track],
        steps: [],
        distance: 3000,
        duration: null,
        provider: 'Imported GPX',
      },
      'https://valhalla.test',
      'repair',
      [],
    );
    await vi.runAllTimersAsync();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(
      JSON.parse(
        (fetch.mock.calls[1] as [string, RequestInit])[1].body as string,
      ),
    ).toMatchObject({ costing: 'bicycle' });
    expect(await outcome).toMatchObject({
      kind: 'checked',
      check: { aligned: 1, off: [] },
    });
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
