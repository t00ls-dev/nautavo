import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaults } from '../src/core';
import { pause, ServerError, RequestQueue } from '../src/http';
import { lastRouteSource } from '../src/service-status';
import {
  serverFailed,
  silentServer,
  slowServer,
  untilRequested,
} from './fetch-helpers';
import {
  calculate,
  decodePolyline,
  isDetour,
  mayDetour,
  navigationRoute,
  osrmRoute,
  osrmUrl,
  unpavedRoute,
  valhallaRoute,
} from '../src/routing';
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
const response = (x: unknown) => ({ ok: true, json: async () => x });
const osrm = {
  code: 'Ok',
  waypoints: [
    { location: [-43, -22], distance: 0 },
    { location: [-44, -23], distance: 0 },
  ],
  routes: [
    {
      distance: 123,
      duration: 45,
      geometry: {
        coordinates: [
          [-43, -22],
          [-44, -23],
        ],
      },
      legs: [
        {
          steps: [
            {
              name: 'Highway',
              ref: 'BR-101',
              distance: 123,
              duration: 45,
              maneuver: { type: 'depart' },
            },
          ],
        },
      ],
    },
  ],
};
const state = () => {
  const s = defaults();
  s.points = [
    { name: 'A', coord: [-22, -43] },
    { name: 'B', coord: [-23, -44] },
  ];
  return s;
};
/** Both road options off: the only case where OSRM routes first. */
const osrmFirst = () => ({
  ...state(),
  prefer: false,
  avoidUnpaved: false as const,
});
describe('routing adapters', () => {
  it('requests full geometry with lon,lat and returns lat,lon', async () => {
    const fetch = vi.fn().mockResolvedValue(response(osrm));
    vi.stubGlobal('fetch', fetch);
    const r = await osrmRoute(state());
    expect(fetch.mock.calls[0][0]).toContain(
      '-43,-22;-44,-23?overview=full&geometries=geojson&steps=true',
    );
    expect(r.segments[0]).toEqual([
      [-22, -43],
      [-23, -44],
    ]);
    expect(r.steps[0].ref).toBe('BR-101');
  });
  it('keeps OSRM turn direction, roundabout exit and location, omitting unknown values', async () => {
    const data = structuredClone(osrm) as typeof osrm & {
      routes: { legs: { steps: Record<string, unknown>[] }[] }[];
    };
    const step = (maneuver: unknown) => ({
      name: 'Road',
      distance: 1,
      duration: 1,
      maneuver,
    });
    data.routes[0].legs[0].steps.push(
      step({ type: 'turn', modifier: 'left', location: [-43.5, -22.5] }),
      step({ type: 'roundabout', exit: 2, location: [-43.6, -22.6] }),
      step({
        type: 'turn',
        modifier: 'sideways',
        exit: 1.5,
        location: [0, 99],
      }),
    );
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(data)));
    const r = await osrmRoute(state());
    expect(r.steps[1]).toMatchObject({
      kind: 'turn',
      modifier: 'left',
      at: [-22.5, -43.5],
    });
    expect(r.steps[2]).toMatchObject({ kind: 'roundabout', exit: 2 });
    expect(r.steps[3]).not.toHaveProperty('modifier');
    expect(r.steps[3]).not.toHaveProperty('exit');
    expect(r.steps[3]).not.toHaveProperty('at');
  });
  it("keeps OSRM's sign: route numbers, destinations and exit (#135)", async () => {
    const data = structuredClone(osrm) as typeof osrm & {
      routes: { legs: { steps: Record<string, unknown>[] }[] }[];
    };
    const step = (extra: Record<string, unknown>) => ({
      name: '',
      distance: 1,
      duration: 1,
      maneuver: { type: 'fork', modifier: 'slight right' },
      ...extra,
    });
    data.routes[0].legs[0].steps.push(
      step({
        destinations:
          'RJ-071: Ilha do Governador, Aeroporto Internacional, Petrópolis',
        exits: '7A;7B',
      }),
      step({ destinations: 'Jacarepaguá' }),
      step({ destinations: `bad\u0007sign`, exits: '9'.repeat(201) }),
    );
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(data)));
    const r = await osrmRoute(state());
    expect(r.steps[1]).toMatchObject({
      branch: 'RJ-071',
      toward: 'Ilha do Governador, Aeroporto Internacional, Petrópolis',
      exitNumber: '7A',
    });
    expect(r.steps[2]).toMatchObject({ toward: 'Jacarepaguá' });
    expect(r.steps[2]).not.toHaveProperty('branch');
    // Control characters and over-long text are left out, not the route.
    expect(r.steps[3]).not.toHaveProperty('toward');
    expect(r.steps[3]).not.toHaveProperty('exitNumber');
  });
  it("keeps Valhalla's sign elements as OSRM writes them (#135)", async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        response({
          trip: {
            status: 0,
            summary: { length: 1, time: 90 },
            legs: [
              {
                shape: '??_c`|@_gayB',
                maneuvers: [
                  {
                    length: 0.5,
                    time: 1,
                    type: 23,
                    sign: {
                      exit_branch_elements: [{ text: 'RJ-071' }],
                      exit_toward_elements: [
                        { text: 'Ilha do Governador' },
                        { text: 'Aeroporto Internacional' },
                      ],
                      exit_number_elements: [{ text: '12' }],
                    },
                  },
                  {
                    length: 0.5,
                    time: 1,
                    type: 18,
                    sign: { exit_name_elements: [{ text: 'Barra' }] },
                  },
                  { length: 0, time: 0, type: 4, sign: {} },
                ],
              },
            ],
          },
        }),
      ),
    );
    const r = await valhallaRoute(state());
    expect(r.steps[0]).toMatchObject({
      branch: 'RJ-071',
      toward: 'Ilha do Governador, Aeroporto Internacional',
      exitNumber: '12',
    });
    // A named exit stands in for destinations the sign does not give.
    expect(r.steps[1]).toMatchObject({ toward: 'Barra' });
    expect(r.steps[2]).not.toHaveProperty('toward');
  });
  it('maps Valhalla maneuver types to the shared vocabulary', async () => {
    const maneuver = (type: number, extra = {}) => ({
      street_names: ['Road'],
      length: 0.1,
      time: 1,
      type,
      begin_shape_index: 1,
      ...extra,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        response({
          trip: {
            status: 0,
            summary: { length: 1, time: 90 },
            legs: [
              {
                shape: '??_c`|@_gayB',
                maneuvers: [
                  maneuver(1, { begin_shape_index: 0 }),
                  maneuver(15),
                  maneuver(9),
                  maneuver(13),
                  maneuver(26, { roundabout_exit_count: 3 }),
                  maneuver(18),
                  maneuver(23),
                  maneuver(28),
                  maneuver(4, { begin_shape_index: 9 }),
                ],
              },
            ],
          },
        }),
      ),
    );
    const r = await valhallaRoute(state());
    expect(r.steps.map((s) => [s.kind, s.modifier, s.exit])).toEqual([
      ['depart', undefined, undefined],
      ['turn', 'left', undefined],
      ['turn', 'slight right', undefined],
      ['turn', 'uturn', undefined],
      ['roundabout', undefined, 3],
      ['on ramp', 'right', undefined],
      ['fork', 'right', undefined],
      ['ferry', undefined, undefined],
      ['arrive', undefined, undefined],
    ]);
    expect(r.steps[0].at).toEqual([0, 0]);
    expect(r.steps[1].at).toEqual([1, 2]);
    // An index outside the shape gives no location.
    expect(r.steps[8]).not.toHaveProperty('at');
  });
  it('rejects no-route responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(response({ code: 'NoRoute' })),
    );
    await expect(osrmRoute(state())).rejects.toThrow('No driving route');
  });
  it('decodes Valhalla geometry at precision 6', () => {
    expect(decodePolyline('??_c`|@_gayB')).toEqual([
      [0, 0],
      [1, 2],
    ]);
  });
  it('uses Valhalla automatically when OSRM fails', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValueOnce(
        response({
          trip: {
            status: 0,
            summary: { length: 1, time: 90 },
            legs: [
              {
                shape: '??_c`|@_gayB',
                maneuvers: [
                  { street_names: ['BR-101'], length: 1, time: 90, type: 1 },
                ],
              },
            ],
          },
        }),
      );
    vi.stubGlobal('fetch', fetch);
    const promise = calculate(osrmFirst());
    await vi.runAllTimersAsync();
    const r = await promise;
    expect(r.provider).toBe('Valhalla (fallback)');
    expect(r.distance).toBe(1000);
    expect(r.steps[0].ref).toBe('BR-101');
    expect(fetch).toHaveBeenCalledTimes(2);
    // Services in Settings (#51) say the route came from the fallback.
    expect(lastRouteSource()).toEqual({ router: 'valhalla', fallback: true });
  });
  const valhalla = (length: unknown = 1) => ({
    trip: {
      status: 0,
      summary: { length, time: 90 },
      legs: [
        {
          shape: '??_c`|@_gayB',
          maneuvers: [
            { street_names: ['BR-101'], length: 1, time: 90, type: 1 },
          ],
        },
      ],
    },
  });
  const brokenOsrm = (change: (x: typeof osrm) => void) => {
    const copy = structuredClone(osrm);
    change(copy);
    return copy;
  };
  it.each([
    [
      'coordinates outside Earth',
      brokenOsrm((x) => {
        x.routes[0].geometry.coordinates[1] = [-44, -123];
      }),
    ],
    [
      'non-numeric coordinates',
      brokenOsrm((x) => {
        (x.routes[0].geometry.coordinates[0] as unknown[]) = ['a', 'b'];
      }),
    ],
    [
      'missing legs',
      brokenOsrm((x) => {
        delete (x.routes[0] as { legs?: unknown }).legs;
      }),
    ],
    [
      'a negative distance',
      brokenOsrm((x) => {
        x.routes[0].distance = -1;
      }),
    ],
    [
      'a waypoint count that does not match the request',
      brokenOsrm((x) => {
        x.waypoints.pop();
      }),
    ],
  ])('rejects OSRM responses with %s', async (_, body) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(body)));
    await expect(osrmRoute(state())).rejects.toThrow(
      'OSRM returned an invalid route.',
    );
  });
  it('falls back to Valhalla when OSRM returns an invalid route', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        response(
          brokenOsrm((x) => {
            x.routes[0].duration = Number.NaN;
          }),
        ),
      )
      .mockResolvedValueOnce(response(valhalla()));
    vi.stubGlobal('fetch', fetch);
    const promise = calculate(osrmFirst());
    await vi.runAllTimersAsync();
    expect((await promise).provider).toContain('Valhalla');
  });
  it('asks Valhalla first with Prefer main roads, OSRM once after a pause on failure', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(response(valhalla()))
      .mockResolvedValueOnce(serverFailed())
      .mockResolvedValueOnce(response(osrm));
    vi.stubGlobal('fetch', fetch);
    /** One calculation, with the routing queue's spacing let pass. */
    const run = async (s: ReturnType<typeof state>) => {
      const promise = calculate(s);
      await vi.runAllTimersAsync();
      return promise;
    };
    const first = await run(state());
    expect(String(fetch.mock.calls[0][0])).toContain('/route?json=');
    expect(
      JSON.parse(
        decodeURIComponent(String(fetch.mock.calls[0][0]).split('json=')[1]),
      ),
    ).toMatchObject({ costing_options: { auto: { use_highways: 1 } } });
    expect(first.provider).toBe('Valhalla');
    // The route points where Valhalla placed them: the ends of each leg.
    expect(first.snapped).toEqual([
      [0, 0],
      [1, 2],
    ]);
    expect((await run(state())).provider).toBe('OSRM (fallback)');
    expect(String(fetch.mock.calls[2][0])).toContain('/route/v1/driving/');
    expect(fetch).toHaveBeenCalledTimes(3);
  });
  it('cancels a route under way at once, never asks the fallback and frees the queue', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockImplementationOnce(silentServer)
      .mockResolvedValueOnce(response(osrm));
    vi.stubGlobal('fetch', fetch);
    const controller = new AbortController();
    const old = calculate(
      osrmFirst(),
      () => true,
      null,
      'osrm',
      controller.signal,
    );
    old.catch(() => undefined);
    await vi.runAllTimersAsync();
    expect(fetch).toHaveBeenCalledTimes(1);
    controller.abort();
    await expect(old).rejects.toThrow();
    // The next route starts within the queue's 1.5 s, not after 30 s.
    const next = calculate(osrmFirst());
    await vi.advanceTimersByTimeAsync(1500);
    expect((await next).provider).toBe('OSRM');
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(String(fetch.mock.calls[1][0])).toContain('/route/v1/driving/');
  });
  it('cancels a route during the pause before the fallback, which is not asked', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockResolvedValueOnce(serverFailed());
    vi.stubGlobal('fetch', fetch);
    const controller = new AbortController();
    const old = calculate(
      osrmFirst(),
      () => true,
      null,
      'osrm',
      controller.signal,
    );
    old.catch(() => undefined);
    // The queue's spacing, then the failed request: the pause has begun.
    await untilRequested(fetch);
    controller.abort();
    await expect(old).rejects.toThrow();
    await vi.runAllTimersAsync();
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('a route given up while it waits in the queue leaves its turn to the next', async () => {
    vi.useFakeTimers();
    const starts: number[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        starts.push(Date.now());
        return Promise.resolve(response(osrm));
      }),
    );
    await Promise.all([calculate(osrmFirst()), vi.runAllTimersAsync()]);
    // Links opened in a row, each over the one before it.
    let latest = 0;
    const routes = [1, 2, 3, 4].map((link) => {
      latest = link;
      return calculate(osrmFirst(), () => latest === link);
    });
    const settled = Promise.allSettled(routes);
    await vi.runAllTimersAsync();
    expect((await settled).map(({ status }) => status)).toEqual([
      'rejected',
      'rejected',
      'rejected',
      'fulfilled',
    ]);
    expect(starts).toHaveLength(2);
    expect(starts[1] - starts[0]).toBe(1500);
  });
  it('a route that takes over from one whose fallback is being asked starts 1.5 s after that request', async () => {
    vi.useFakeTimers();
    const starts: { at: number; url: string }[] = [];
    const answers = [serverFailed, silentServer, () => response(osrm)];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init: RequestInit) => {
        starts.push({ at: Date.now(), url });
        return answers[starts.length - 1](url, init);
      }),
    );
    const controller = new AbortController();
    const old = calculate(
      state(),
      () => true,
      null,
      undefined,
      controller.signal,
    );
    const gaveUp = expect(old).rejects.toThrow();
    // Valhalla fails, and OSRM is asked and does not answer.
    while (starts.length < 2) await vi.advanceTimersByTimeAsync(100);
    await vi.advanceTimersByTimeAsync(200);
    controller.abort();
    await gaveUp;
    const next = calculate(osrmFirst());
    await vi.runAllTimersAsync();
    expect((await next).provider).toBe('OSRM');
    expect(starts).toHaveLength(3);
    expect(starts[1].url).toContain('/route/v1/driving/');
    expect(starts[2].url).toContain('/route/v1/driving/');
    expect(starts[2].at - starts[1].at).toBe(1500);
  });
  it('awaits a slow answer: nothing cancels a route for taking long', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockImplementationOnce(slowServer(osrm));
    vi.stubGlobal('fetch', fetch);
    const slow = calculate(
      osrmFirst(),
      () => true,
      null,
      'osrm',
      new AbortController().signal,
    );
    await untilRequested(fetch);
    const asked = Date.now();
    await vi.runAllTimersAsync();
    expect((await slow).provider).toBe('OSRM');
    // The request started within the last step of fake time.
    expect(Date.now() - asked).toBeGreaterThan(19_900);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('cancels the detour comparison and a navigation recalculation, freeing the queue', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockImplementation(silentServer);
    vi.stubGlobal('fetch', fetch);
    for (const ask of [
      (signal: AbortSignal) => unpavedRoute(state(), () => true, signal),
      (signal: AbortSignal) =>
        navigationRoute(
          state(),
          [-22, -43],
          [-23, -44],
          null,
          () => true,
          signal,
        ),
    ]) {
      fetch.mockClear();
      const controller = new AbortController();
      const asked = ask(controller.signal);
      asked.catch(() => undefined);
      await untilRequested(fetch);
      controller.abort();
      await expect(asked).rejects.toThrow();
      // No fallback after it: navigation's Valhalla is never asked.
      await vi.advanceTimersByTimeAsync(5000);
      expect(fetch).toHaveBeenCalledTimes(1);
    }
    // The queue is free: the next route starts within its 1.5 s.
    fetch.mockReset().mockResolvedValue(response(osrm));
    const next = calculate(osrmFirst());
    await vi.advanceTimersByTimeAsync(1500);
    expect((await next).provider).toBe('OSRM');
  });
  it('awaits a slow detour comparison and recalculation that nobody cancelled', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockImplementationOnce(slowServer(valhalla()))
      .mockImplementationOnce(slowServer(osrm));
    vi.stubGlobal('fetch', fetch);
    const signal = new AbortController().signal;
    const detour = unpavedRoute(state(), () => true, signal);
    await vi.runAllTimersAsync();
    expect((await detour).provider).toBe('Valhalla');
    const back = navigationRoute(
      state(),
      [-22, -43],
      [-23, -44],
      null,
      () => true,
      signal,
    );
    await vi.runAllTimersAsync();
    expect((await back).provider).toBe('OSRM');
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('keeps OSRM first without Prefer main roads, or when the caller says so', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockResolvedValue(response(osrm));
    vi.stubGlobal('fetch', fetch);
    const plain = calculate(osrmFirst()),
      chosen = calculate(state(), () => true, null, 'osrm');
    await vi.runAllTimersAsync();
    expect((await plain).provider).toBe('OSRM');
    expect((await chosen).provider).toBe('OSRM');
    for (const [url] of fetch.mock.calls)
      expect(String(url)).toContain('/route/v1/driving/');
  });
  it('asks Valhalla first to avoid unpaved roads, even without Prefer main roads (#38)', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockResolvedValue(response(valhalla()));
    vi.stubGlobal('fetch', fetch);
    const sent = () =>
      JSON.parse(
        decodeURIComponent(
          String(fetch.mock.calls.at(-1)![0]).split('json=')[1],
        ),
      ) as { costing_options: { auto: Record<string, unknown> } };
    const avoiding = calculate({ ...state(), prefer: false });
    await vi.runAllTimersAsync();
    expect((await avoiding).provider).toBe('Valhalla');
    expect(sent().costing_options.auto).toEqual({
      use_highways: 0.5,
      use_ferry: 0.9,
      exclude_unpaved: true,
    });
    // Off, nothing is excluded.
    await valhallaRoute({ ...state(), avoidUnpaved: false });
    expect(sent().costing_options.auto).toEqual({
      use_highways: 1,
      use_ferry: 0.9,
    });
  });
  it('rejects Valhalla responses with invalid values', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(valhalla('x'))));
    await expect(valhallaRoute(state())).rejects.toThrow(
      'Valhalla returned an invalid route.',
    );
  });
  it('reports an unavailable fallback', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(response({ error: 'No route' })),
    );
    await expect(valhallaRoute(state())).rejects.toThrow('No route');
  });
  it('serializes requests and spaces starts', async () => {
    vi.useFakeTimers();
    const q = new RequestQueue(1100),
      times: number[] = [];
    const f = async () => {
      times.push(Date.now());
      return 1;
    };
    const a = q.run(f),
      b = q.run(f);
    await vi.runAllTimersAsync();
    await Promise.all([a, b]);
    expect(times[1] - times[0]).toBeGreaterThanOrEqual(1100);
  });
});

it('skips cancelled queue entries without spending request slots', async () => {
  vi.useFakeTimers();
  const queue = new RequestQueue(1100);
  const starts: number[] = [];
  const request = async () => {
    starts.push(Date.now());
    return 1;
  };
  const first = queue.run(request);
  await vi.runAllTimersAsync();
  await first;
  const obsolete = Array.from({ length: 5 }, () =>
    queue.run(request, () => false),
  );
  const rejected = obsolete.map((promise) =>
    expect(promise).rejects.toThrow('Cancelled'),
  );
  const next = queue.run(request);
  await vi.runAllTimersAsync();
  await Promise.all([...rejected, next]);
  expect(starts).toHaveLength(2);
  expect(starts[1] - starts[0]).toBe(1100);
});

it('spaces the next task from a request that started inside the last one', async () => {
  vi.useFakeTimers();
  const queue = new RequestQueue(1100);
  let second = 0;
  await Promise.all([
    queue.run(async () => {
      await pause(5000);
      queue.started();
      second = Date.now();
    }),
    vi.runAllTimersAsync(),
  ]);
  const soon = queue.run(() => Promise.resolve(Date.now()));
  await vi.runAllTimersAsync();
  expect((await soon) - second).toBe(1100);
  // Later than that, nothing is waited for.
  await vi.advanceTimersByTimeAsync(3000);
  const asked = Date.now();
  const later = queue.run(() => Promise.resolve(Date.now()));
  await vi.runAllTimersAsync();
  expect(await later).toBe(asked);
});

it('does not start Valhalla when a route is superseded during the fallback delay', async () => {
  vi.useFakeTimers();
  let current = true;
  const fetch = vi.fn(async () => {
    setTimeout(() => {
      current = false;
    }, 1);
    throw new Error('Offline');
  });
  vi.stubGlobal('fetch', fetch);
  const pending = calculate(osrmFirst(), () => current);
  const assertion = expect(pending).rejects.toThrow('Offline');
  await vi.runAllTimersAsync();
  await assertion;
  expect(fetch).toHaveBeenCalledTimes(1);
});

describe('navigation recalculation', () => {
  it('sends the direction of travel to OSRM for the first point only', () => {
    expect(osrmUrl(state(), 452.4)).toContain('&bearings=92,60;');
    expect(osrmUrl(state())).not.toContain('bearings');
    expect(osrmUrl(state(), null)).not.toContain('bearings');
  });
  it('asks once from the position, with Valhalla as the only fallback', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(serverFailed())
      .mockResolvedValueOnce(serverFailed());
    vi.stubGlobal('fetch', fetch);
    const done = navigationRoute(
      state(),
      [-22.1234, -43.5678],
      [-22.2, -43.6],
      90,
      () => true,
    );
    const failed = expect(done).rejects.toThrow(
      'Could not calculate the route right now.',
    );
    await vi.runAllTimersAsync();
    await failed;
    // OSRM, then Valhalla once; no retries.
    expect(fetch).toHaveBeenCalledTimes(2);
    const [osrmCall, valhallaCall] = fetch.mock.calls.map((c) => String(c[0]));
    expect(osrmCall).toContain(
      '/route/v1/driving/-43.5678,-22.1234;-43.6,-22.2?',
    );
    expect(osrmCall).toContain('bearings=90,60;');
    const body = JSON.parse(
      decodeURIComponent(valhallaCall.split('json=')[1]),
    ) as { locations: Record<string, unknown>[] };
    expect(body.locations[0]).toMatchObject({
      lat: -22.1234,
      lon: -43.5678,
      heading: 90,
      heading_tolerance: 60,
    });
    expect(body.locations[1]).not.toHaveProperty('heading');
  });
});

describe('routing failure', () => {
  it('says what failed in plain words and keeps the reason as its cause', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 503 }),
    );
    const done = calculate(osrmFirst()).catch((e: unknown) => e);
    await vi.runAllTimersAsync();
    const error = (await done) as Error;
    expect(error.message).toBe(
      'Could not calculate the route right now. Check the points or try again.',
    );
    expect(error.message).not.toMatch(/OSRM|Valhalla|HTTP|\d{3}/);
    // The server's own status stays on the cause, out of the message.
    expect(error.cause).toBeInstanceOf(ServerError);
    expect((error.cause as ServerError).status).toBe(503);
    expect((error.cause as Error).message).toBe(
      'The server did not answer correctly.',
    );
  });
});

describe('detours to avoid unpaved roads', () => {
  const state = defaults();
  const route = (distance: number, provider = 'Valhalla') => ({
    segments: [],
    steps: [],
    duration: 1,
    distance,
    provider,
    // About 11.1 km apart.
    snapped: [
      [0, 0],
      [0, 0.1],
    ] as [number, number][],
  });
  it('needs half as long again and 5 km more', () => {
    expect(isDetour(15000, 10000)).toBe(true);
    expect(isDetour(14900, 10000)).toBe(false);
    expect(isDetour(4000, 1000)).toBe(false);
  });
  it('is asked only where one is possible', () => {
    expect(mayDetour(state, route(40000))).toBe(true);
    expect(mayDetour(state, route(13000))).toBe(false);
    expect(mayDetour(state, route(40000, 'OSRM (fallback)'))).toBe(false);
    expect(mayDetour({ ...state, avoidUnpaved: false }, route(40000))).toBe(
      false,
    );
  });
});
