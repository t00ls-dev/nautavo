import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaults, meters, type Coord, type Route } from '../src/core';
import { decodePolyline } from '../src/routing';
import { silentServer, untilRequested } from './fetch-helpers';
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** A road east along the equator to `lon`, a point every 0.01°. */
function road(lon: number): Route {
  const count = Math.round(lon * 100);
  const coords = Array.from(
    { length: count + 1 },
    (_, i) => [0, (i / count) * lon] as Coord,
  );
  return {
    segments: [coords],
    steps: [],
    distance: meters(coords[0], coords[count]),
    duration: null,
    provider: 'OSRM',
  };
}
/** Valhalla's attributes of the sent shape: one paved edge per stretch. */
function attributes(init: RequestInit) {
  const coords = decodePolyline(
    (JSON.parse(init.body as string) as { encoded_polyline: string })
      .encoded_polyline,
  );
  const edges = coords
    .slice(1)
    .map((c, i) => ({ length: meters(coords[i], c) / 1000, surface: 'paved' }));
  return {
    edges,
    matched_points: coords.map((_, k) => ({
      type: 'matched',
      edge_index: Math.min(k, edges.length - 1),
      distance_along_edge: k < edges.length ? 0 : 1,
    })),
  };
}

describe('road attributes', () => {
  // Fresh modules, so the routing queue and the cache hold nothing.
  async function setup(lon: number) {
    vi.resetModules();
    const { setupRoadAttributes } = await import('../src/road-attributes-ui');
    const { valhallaAttributes } = await import('../src/valhalla-trace');
    const state = defaults();
    state.points = [
      { name: 'Start', coord: [0, 0] },
      { name: 'Destination', coord: [0, lon] },
    ];
    const attrs = setupRoadAttributes({
      state: () => state,
      wanted: () => 'surface',
      onChange: () => undefined,
    });
    return { attrs, valhallaAttributes, route: road(lon) };
  }

  it('a load cancelled with its request held frees the queue and asks nothing more', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockImplementation(silentServer);
    vi.stubGlobal('fetch', fetch);
    // Over 190 km: two pieces, the second never asked.
    const { attrs, valhallaAttributes, route } = await setup(3);
    attrs.setRoute(route);
    attrs.want();
    await untilRequested(fetch);
    const [, init] = fetch.mock.calls[0] as [string, RequestInit];
    // The route is no longer shown: its load is cancelled.
    attrs.setRoute(null);
    expect(init.signal!.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(5000);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(attrs.loaded()).toBeNull();
    expect(attrs.status()).toBeNull();
    // The queue moves on: the next request starts within its 1.5 s.
    fetch
      .mockReset()
      .mockImplementation((_: string, next: RequestInit) =>
        Promise.resolve(new Response(JSON.stringify(attributes(next)))),
      );
    const piece = road(0.1).segments[0];
    const next = valhallaAttributes('https://valhalla.test', [
      { coords: piece, at: piece.map((c) => meters(piece[0], c)) },
    ]);
    await vi.advanceTimersByTimeAsync(1500);
    const [answer] = await next;
    expect(answer).not.toBe('failed');
  });

  it('a new load cancels the one under way, and only its answer is used', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockImplementationOnce(silentServer)
      .mockImplementation((_: string, init: RequestInit) =>
        Promise.resolve(new Response(JSON.stringify(attributes(init)))),
      );
    vi.stubGlobal('fetch', fetch);
    const { attrs, route } = await setup(1);
    attrs.setRoute(route);
    attrs.want();
    await untilRequested(fetch);
    const [, held] = fetch.mock.calls[0] as [string, RequestInit];
    attrs.want();
    expect(held.signal!.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(1500);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(attrs.loaded()?.edges.length).toBeGreaterThan(0);
  });

  it('awaits and uses a 20 s answer nobody cancelled', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockImplementation(
        (_: string, init: RequestInit) =>
          new Promise<Response>((resolve) =>
            setTimeout(
              () => resolve(new Response(JSON.stringify(attributes(init)))),
              20_000,
            ),
          ),
      );
    vi.stubGlobal('fetch', fetch);
    const { attrs, route } = await setup(1);
    attrs.setRoute(route);
    attrs.want();
    await untilRequested(fetch);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(attrs.loaded()?.edges.length).toBeGreaterThan(0);
    expect(attrs.status()).toBeNull();
  });
});
