import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaults, type State } from '../src/core';
import { encodePolyline } from '../src/road-attributes';
import { navigationRoute, osrmRoute } from '../src/routing';
import {
  BODY_BYTES,
  CACHE_SECONDS,
  osrmTarget,
  routingApp,
  traceBody,
  valhallaRouteTarget,
  type RoutingEnv,
} from '../src/routing-proxy';
import {
  OSRM_PATH,
  OSRM_URL,
  UNKEPT,
  VALHALLA_PATH,
  VALHALLA_URL,
} from '../src/routing-proxy-format';
import { valhallaTrace } from '../src/valhalla-trace';
import worker from '../src/worker';
import { untilRequested } from './fetch-helpers';
import {
  answerOf,
  countsOf,
  fakePlatform,
  labelsOf,
  oneCount,
  SITE,
  type ProxyOptions,
} from './proxy-helpers';

const ROUTE = { code: 'Ok', routes: [] };
const OSRM_ROUTE =
  '/route/v1/driving/-9.1,38.7;-8.6,41.15?overview=full&geometries=geojson&steps=true&continue_straight=true';
const TRACE = JSON.stringify({
  encoded_polyline: '_p~iF~ps|U_ulLnnqC',
  costing: 'auto',
  shape_match: 'map_snap',
});
const valhallaJson = (body: object) =>
  `/route?json=${encodeURIComponent(JSON.stringify(body))}`;
const VALHALLA_BODY = {
  locations: [
    { lat: 38.7, lon: -9.1, type: 'break' },
    { lat: 41.15, lon: -8.6, type: 'break' },
  ],
  costing: 'auto',
};

describe('the requests passed on', () => {
  it('keeps only the listed OSRM parameters, coordinates at 6 decimals', () => {
    expect(
      osrmTarget(
        'route',
        '-9.12345678,38.7;-8.6,41.15',
        new URLSearchParams({
          continue_straight: 'true',
          overview: 'full',
          steps: 'true',
          geometries: 'geojson',
          bearings: '90,60;',
          url: 'https://evil.example/',
          annotations: 'true',
        }),
      ),
    ).toBe(
      '/route/v1/driving/-9.123457,38.7;-8.6,41.15?overview=full&geometries=geojson&steps=true&continue_straight=true&bearings=90,60;',
    );
    expect(
      osrmTarget(
        'match',
        '1,2;3,4;5,6',
        new URLSearchParams({
          steps: 'true',
          overview: 'false',
          waypoints: '0;2',
        }),
      ),
    ).toBe(
      '/match/v1/driving/1,2;3,4;5,6?steps=true&overview=false&waypoints=0;2',
    );
  });

  it('refuses a malformed or oversized OSRM request', () => {
    const none = new URLSearchParams();
    const many = (n: number) =>
      Array.from({ length: n }, () => '1,2').join(';');
    expect(osrmTarget('route', '1,2', none)).toBeNull();
    expect(osrmTarget('route', many(51), none)).toBeNull();
    expect(osrmTarget('match', many(11), none)).toBeNull();
    expect(osrmTarget('route', '181,2;1,2', none)).toBeNull();
    expect(osrmTarget('route', '1,91;1,2', none)).toBeNull();
    expect(osrmTarget('route', 'a,b;1,2', none)).toBeNull();
    for (const params of [
      { overview: 'everything' },
      { bearings: '90,60' },
      { bearings: '90;60;' },
    ])
      expect(
        osrmTarget('route', '1,2;3,4', new URLSearchParams(params)),
        JSON.stringify(params),
      ).toBeNull();
    expect(
      osrmTarget('match', '1,2;3,4', new URLSearchParams({ waypoints: '0;2' })),
    ).toBeNull();
  });

  it('keeps only the listed Valhalla fields and costings', () => {
    expect(
      valhallaRouteTarget(
        new URLSearchParams({ json: JSON.stringify(VALHALLA_BODY, null, 2) }),
      ),
    ).toBe(valhallaJson(VALHALLA_BODY));
    for (const body of [
      { ...VALHALLA_BODY, directions_type: 'none' },
      { ...VALHALLA_BODY, costing: 'truck' },
      { ...VALHALLA_BODY, locations: VALHALLA_BODY.locations.slice(1) },
      VALHALLA_BODY.locations,
    ])
      expect(
        valhallaRouteTarget(
          new URLSearchParams({ json: JSON.stringify(body) }),
        ),
      ).toBeNull();
    expect(valhallaRouteTarget(new URLSearchParams({ json: '{' }))).toBeNull();
    expect(traceBody(` ${TRACE} `)).toBe(TRACE);
    expect(traceBody(JSON.stringify({ costing: 'auto' }))).toBeNull();
    expect(
      traceBody(JSON.stringify({ ...JSON.parse(TRACE), trace_options: {} })),
    ).toBeNull();
  });
});

/** The proxy on fake platform parts: a cache, the servers and the pace. */
function proxy(
  answer: () => Response | Promise<Response> = () => Response.json(ROUTE),
  options: ProxyOptions = {},
) {
  const platform = fakePlatform(answer, options);
  const env: RoutingEnv = { ...platform.env, ROUTING_LIMIT: platform.limit };
  const app = routingApp(platform.deps);
  const ask = (path: string, init: RequestInit = {}) =>
    app.fetch(new Request(`${SITE}${path}`, init), env);
  const trace = (body = TRACE, init: RequestInit = {}) =>
    ask(`${VALHALLA_PATH}/trace_route`, { method: 'POST', body, ...init });
  return { ...platform, ask, trace, env };
}

describe('the proxy', () => {
  beforeEach(() => vi.useFakeTimers({ now: 1_000_000 }));
  afterEach(() => vi.useRealTimers());

  it('asks the one server as the site, with nothing of the visitor', async () => {
    const { ask, upstream, limitKeys } = proxy();
    const response = await ask(`${OSRM_PATH}${OSRM_ROUTE}&host=evil.example`, {
      headers: {
        Cookie: 'session=1',
        'cf-connecting-ip': '203.0.113.7',
        'X-Forwarded-For': '203.0.113.7',
      },
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(ROUTE);
    const [url, init] = upstream.mock.calls[0];
    expect(url).toBe(`${OSRM_URL}${OSRM_ROUTE}`);
    expect(init?.headers).toEqual({
      'User-Agent': `Nautavo (+${SITE})`,
      Referer: `${SITE}/`,
      Accept: 'application/json',
    });
    expect(limitKeys[0]).toMatch(/^[0-9a-f]{64}$/);
  });

  it('passes the answer through as it streams, unread', async () => {
    const text = JSON.stringify(ROUTE);
    const { ask } = proxy(
      () =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(new TextEncoder().encode(text.slice(0, 5)));
              controller.enqueue(new TextEncoder().encode(text.slice(5)));
              controller.close();
            },
          }),
          { headers: { 'Content-Type': 'text/plain' } },
        ),
    );
    const response = await ask(`${OSRM_PATH}${OSRM_ROUTE}`);
    expect(await response.text()).toBe(text);
    expect(response.headers.get('Content-Type')).toBe('application/json');
  });

  it('answers a repeated GET from the cache by its normalized address', async () => {
    const { ask, upstream, paceCalls, stored } = proxy();
    await ask(`${OSRM_PATH}${OSRM_ROUTE}`);
    const [cached] = stored.values();
    expect(cached.headers.get('Cache-Control')).toBe(
      `public, max-age=${CACHE_SECONDS}`,
    );
    const again = await ask(
      `${OSRM_PATH}/route/v1/driving/-9.10000001,38.7;-8.6,41.15?steps=true&geometries=geojson&overview=full&continue_straight=true&x=1`,
    );
    expect(await again.json()).toEqual(ROUTE);
    await ask(
      `${VALHALLA_PATH}${valhallaJson(VALHALLA_BODY).replace('json=', 'json=%20')}`,
    );
    await ask(`${VALHALLA_PATH}${valhallaJson(VALHALLA_BODY)}`);
    expect(upstream).toHaveBeenCalledTimes(2);
    expect(paceCalls).toHaveBeenCalledTimes(2);
    expect(upstream.mock.calls[1][0]).toBe(
      `${VALHALLA_URL}${valhallaJson(VALHALLA_BODY)}`,
    );
  });

  it('neither reads nor keeps a request from the position (no-store)', async () => {
    const { ask, upstream, stored } = proxy();
    await ask(`${OSRM_PATH}${OSRM_ROUTE}`);
    const unkept = { headers: UNKEPT };
    expect(
      await (await ask(`${OSRM_PATH}${OSRM_ROUTE}`, unkept)).json(),
    ).toEqual(ROUTE);
    await ask(`${OSRM_PATH}/route/v1/driving/1,2;3,4`, unkept);
    expect(upstream).toHaveBeenCalledTimes(3);
    expect(stored.size).toBe(1);
  });

  it("ends the server's answer to a HEAD nothing keeps", async () => {
    const cancel = vi.fn();
    const { ask } = proxy(() => new Response(new ReadableStream({ cancel })));
    const head = await ask(`${OSRM_PATH}${OSRM_ROUTE}`, {
      method: 'HEAD',
      headers: UNKEPT,
    });
    expect(head.status).toBe(200);
    expect(head.body).toBeNull();
    expect(cancel).toHaveBeenCalledOnce();
  });

  it('keeps a POST under the SHA-256 of its body, as a GET', async () => {
    const { trace, upstream, stored } = proxy();
    expect((await trace()).status).toBe(200);
    const [init] = [upstream.mock.calls[0][1]];
    expect(upstream.mock.calls[0][0]).toBe(`${VALHALLA_URL}/trace_route`);
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(TRACE);
    expect([...stored.keys()]).toEqual([
      expect.stringMatching(
        new RegExp(`^${SITE}${VALHALLA_PATH}/trace_route\\?body=[0-9a-f]{64}$`),
      ),
    ]);
    expect(await (await trace(`\n${TRACE}`)).json()).toEqual(ROUTE);
    expect(upstream).toHaveBeenCalledTimes(1);
    await trace(TRACE.replace('auto', 'bicycle'));
    expect(upstream).toHaveBeenCalledTimes(2);
  });

  it('refuses a body over the limit (413) by its declared length, unread', async () => {
    const { ask, trace, upstream } = proxy();
    const pulled = vi.fn();
    const declared = await ask(`${VALHALLA_PATH}/trace_attributes`, {
      method: 'POST',
      headers: { 'Content-Length': String(BODY_BYTES + 1) },
      body: new ReadableStream({ pull: pulled }, { highWaterMark: 0 }),
      duplex: 'half',
    } as RequestInit);
    expect(declared.status).toBe(413);
    expect(pulled).not.toHaveBeenCalled();
    expect((await trace('x'.repeat(BODY_BYTES + 1))).status).toBe(413);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('refuses paths, methods and requests it does not list', async () => {
    const { ask, trace, upstream } = proxy();
    expect((await ask(`${OSRM_PATH}/table/v1/driving/1,2;3,4`)).status).toBe(
      404,
    );
    expect((await ask(`${VALHALLA_PATH}/isochrone`)).status).toBe(404);
    expect((await ask(`${VALHALLA_PATH}/trace_route`)).status).toBe(405);
    expect(
      (await ask(`${OSRM_PATH}${OSRM_ROUTE}`, { method: 'POST' })).status,
    ).toBe(405);
    expect((await ask(`${OSRM_PATH}/route/v1/driving/1,2`)).status).toBe(400);
    expect((await trace('{"costing":"auto"}')).status).toBe(400);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('starts each server at least 1.1 s apart worldwide, then refuses with Retry-After', async () => {
    const { ask, trace, upstream, sleeps } = proxy();
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++)
      statuses.push(
        (await ask(`${OSRM_PATH}/route/v1/driving/1,${i};3,4`)).status,
      );
    // Fake time stands still: each start waits its turn, up to 5 s.
    expect(sleeps).toEqual([1100, 2200, 3300, 4400]);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429, 429]);
    // Valhalla has its own pace: its first request waits for no one.
    expect((await trace()).status).toBe(200);
    expect(sleeps).toHaveLength(4);
    expect(upstream).toHaveBeenCalledTimes(6);
    const refused = await ask(`${OSRM_PATH}/route/v1/driving/5,6;7,8`);
    expect(Number(refused.headers.get('Retry-After'))).toBeGreaterThan(0);
    vi.advanceTimersByTime(10_000);
    expect((await ask(`${OSRM_PATH}/route/v1/driving/5,6;7,8`)).status).toBe(
      200,
    );
  });

  it('refuses a connection over its limit (429)', async () => {
    const { ask, upstream } = proxy(undefined, { limited: true });
    const refused = await ask(`${OSRM_PATH}${OSRM_ROUTE}`);
    expect(refused.status).toBe(429);
    expect(refused.headers.get('Retry-After')).toBe('60');
    expect(upstream).not.toHaveBeenCalled();
  });

  it("passes refusals through and tells the server's failures (502, 429) from its own (503)", async () => {
    const refusal = { code: 'NoRoute', message: 'Impossible route' };
    const refused = proxy(() => Response.json(refusal, { status: 400 }));
    const answer = await refused.ask(`${OSRM_PATH}${OSRM_ROUTE}`);
    expect(answer.status).toBe(400);
    expect(await answer.json()).toEqual(refusal);
    expect(refused.stored.size).toBe(0);

    const limited = proxy(
      () => new Response('', { status: 429, headers: { 'Retry-After': '30' } }),
    );
    const busy = await limited.trace();
    expect(busy.status).toBe(429);
    expect(busy.headers.get('Retry-After')).toBe('30');
    expect(busy.headers.get('Content-Type')).toContain('application/json');

    const down = proxy(() => new Response('<h1>down</h1>', { status: 503 }));
    const failed = await down.ask(`${OSRM_PATH}${OSRM_ROUTE}`);
    expect(failed.status).toBe(502);
    expect(failed.headers.get('Content-Type')).toContain('application/json');
    expect(down.stored.size).toBe(0);

    const own = await proxy(undefined, { paceFails: true }).ask(
      `${OSRM_PATH}${OSRM_ROUTE}`,
    );
    expect(own.status).toBe(503);
    expect(own.headers.get('Content-Type')).toContain('application/json');
  });

  it("stops the server's request when the page cancels its own", async () => {
    const { ask, upstream } = proxy(
      () => new Promise<Response>(() => undefined),
    );
    const cancel = new AbortController();
    void ask(`${OSRM_PATH}${OSRM_ROUTE}`, { signal: cancel.signal });
    await vi.waitFor(() => expect(upstream).toHaveBeenCalled());
    const signal = upstream.mock.calls[0][1]!.signal!;
    expect(signal.aborted).toBe(false);
    cancel.abort();
    expect(signal.aborted).toBe(true);
  });

  it('is not set up without its bindings, behind the Worker headers', async () => {
    for (const request of [
      new Request(`${SITE}${OSRM_PATH}${OSRM_ROUTE}`),
      new Request(`${SITE}${VALHALLA_PATH}/trace_route`, {
        method: 'POST',
        body: TRACE,
      }),
    ]) {
      const response = await worker.fetch(request);
      expect(response.status).toBe(503);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    }
  });

  it('never lets the browser keep a cached answer', async () => {
    const { ask, env, cache } = proxy();
    await ask(`${OSRM_PATH}${OSRM_ROUTE}`);
    vi.stubGlobal('caches', { default: cache });
    try {
      const response = await worker.fetch(
        new Request(`${SITE}${OSRM_PATH}${OSRM_ROUTE}`),
        env,
      );
      expect(await response.json()).toEqual(ROUTE);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('the result counts', () => {
  beforeEach(() => vi.useFakeTimers({ now: 1_000_000 }));
  afterEach(() => vi.useRealTimers());
  const osrm = (outcome: string, pace = 'none', route = 'osrm_route') => ({
    service: 'osrm',
    outcome,
    route,
    pace,
  });

  it('counts each path by its service and fixed name, from the server, then the cache', async () => {
    const paths: [string, string, string, RequestInit?][] = [
      ['osrm', 'osrm_route', `${OSRM_PATH}${OSRM_ROUTE}`],
      [
        'osrm',
        'osrm_match',
        `${OSRM_PATH}/match/v1/driving/-9.1,38.7;-8.6,41.15?steps=true`,
      ],
      [
        'valhalla',
        'valhalla_route',
        `${VALHALLA_PATH}${valhallaJson(VALHALLA_BODY)}`,
      ],
      [
        'valhalla',
        'valhalla_trace_route',
        `${VALHALLA_PATH}/trace_route`,
        { method: 'POST', body: TRACE },
      ],
      [
        'valhalla',
        'valhalla_trace_attributes',
        `${VALHALLA_PATH}/trace_attributes`,
        { method: 'POST', body: TRACE },
      ],
    ];
    for (const [service, route, path, init] of paths) {
      const { ask, points } = proxy();
      expect((await ask(path, init)).status).toBe(200);
      expect((await ask(path, init)).status).toBe(200);
      expect(labelsOf(points)).toEqual([
        { service, outcome: 'ok', route, pace: 'immediate' },
        { service, outcome: 'cached', route, pace: 'none' },
      ]);
    }
  });

  it('counts a request from the position as passed on each time (no-store)', async () => {
    const { ask, points } = proxy();
    await ask(`${OSRM_PATH}${OSRM_ROUTE}`, { headers: UNKEPT });
    await ask(`${OSRM_PATH}${OSRM_ROUTE}`, { headers: UNKEPT });
    expect(
      countsOf(points).map(({ outcome, pace }) => [outcome, pace]),
    ).toEqual([
      ['ok', 'immediate'],
      ['ok', 'waited'],
    ]);
  });

  it("counts the pace's and the connection's refusals apart, a wait on its answer", async () => {
    const { ask, points } = proxy();
    for (let i = 0; i < 6; i++)
      await ask(`${OSRM_PATH}/route/v1/driving/1,${i};3,4`);
    expect(
      countsOf(points).map(({ outcome, pace }) => [outcome, pace]),
    ).toEqual([
      ['ok', 'immediate'],
      ...Array.from({ length: 4 }, () => ['ok', 'waited']),
      ['pace_busy', 'busy'],
    ]);
    const limited = proxy(undefined, { limited: true });
    await limited.trace();
    expect(oneCount(limited.points)).toEqual({
      service: 'valhalla',
      outcome: 'connection_limit',
      route: 'valhalla_trace_route',
      pace: 'none',
    });
  });

  it('counts its refusals, its own failures and the missing set-up', async () => {
    const { ask, trace, env, points, deps } = proxy();
    const cases: [() => Response | Promise<Response>, number, object][] = [
      [() => ask(`${OSRM_PATH}/route/v1/driving/1,2`), 400, osrm('invalid')],
      [
        () => trace('x'.repeat(BODY_BYTES + 1)),
        413,
        {
          service: 'valhalla',
          outcome: 'too_large',
          route: 'valhalla_trace_route',
          pace: 'none',
        },
      ],
      [
        () => ask(`${OSRM_PATH}${OSRM_ROUTE}`, { method: 'POST' }),
        405,
        osrm('method'),
      ],
      [
        () => ask(`${OSRM_PATH}/table/v1/driving/1,2;3,4`),
        404,
        osrm('not_found', 'none', 'other'),
      ],
      [
        () => ask(`${VALHALLA_PATH}/isochrone`),
        404,
        {
          service: 'valhalla',
          outcome: 'not_found',
          route: 'other',
          pace: 'none',
        },
      ],
    ];
    for (const [request, status, count] of cases) {
      expect((await request()).status).toBe(status);
      expect(oneCount(points)).toEqual(count);
    }
    const app = routingApp(deps);
    for (const missing of [
      'RATE_LIMIT_KEY',
      'AUTH_URL',
      'SERVICE_PACE',
    ] as const) {
      const response = await app.fetch(
        new Request(`${SITE}${OSRM_PATH}${OSRM_ROUTE}`),
        { ...env, [missing]: undefined },
      );
      expect(response.status).toBe(503);
      expect(oneCount(points)).toEqual(osrm('not_configured'));
    }
    const failing = proxy(undefined, { paceFails: true });
    expect((await failing.ask(`${OSRM_PATH}${OSRM_ROUTE}`)).status).toBe(503);
    expect(oneCount(failing.points)).toEqual(osrm('worker_error'));
  });

  it("counts the server's answers and failures by kind", async () => {
    const answers: [() => Promise<Response>, number, string][] = [
      [
        async () => Response.json({ code: 'NoRoute' }, { status: 400 }),
        400,
        'upstream_refused',
      ],
      [async () => new Response('', { status: 429 }), 429, 'upstream_busy'],
      [
        async () => new Response('<h1>down</h1>', { status: 503 }),
        502,
        'upstream_failed',
      ],
      [
        async () => {
          throw new TypeError('network');
        },
        502,
        'upstream_unreachable',
      ],
      [
        async () => {
          throw new DOMException('late', 'TimeoutError');
        },
        502,
        'upstream_timeout',
      ],
    ];
    for (const [answer, status, outcome] of answers) {
      const { ask, points } = proxy(answer);
      expect((await ask(`${OSRM_PATH}${OSRM_ROUTE}`)).status).toBe(status);
      expect(oneCount(points)).toEqual(osrm(outcome, 'immediate'));
    }
  });

  it('counts a request the page cancelled once, as cancelled', async () => {
    const { ask, upstream, points } = proxy();
    upstream.mockImplementationOnce(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) =>
          init!.signal!.addEventListener('abort', () =>
            reject(new Error('cancelled')),
          ),
        ),
    );
    const cancel = new AbortController();
    const answered = ask(`${OSRM_PATH}${OSRM_ROUTE}`, {
      signal: cancel.signal,
    });
    await vi.waitFor(() => expect(upstream).toHaveBeenCalled());
    cancel.abort();
    expect((await answered).status).toBe(502);
    expect(oneCount(points)).toEqual(osrm('cancelled', 'immediate'));
  });

  it('answers the same without the dataset or when writing fails', async () => {
    const run = async (options: ProxyOptions) => {
      const { ask, trace, stored, paceCalls, upstream } = proxy(
        undefined,
        options,
      );
      const answers = [];
      for (const request of [
        () => ask(`${OSRM_PATH}${OSRM_ROUTE}`),
        () => ask(`${OSRM_PATH}${OSRM_ROUTE}`),
        () => ask(`${OSRM_PATH}${OSRM_ROUTE}`, { headers: UNKEPT }),
        () => trace(),
        () => ask(`${OSRM_PATH}/route/v1/driving/1,2`),
        () => ask(`${OSRM_PATH}/table/v1/driving/1,2;3,4`),
      ])
        answers.push(await answerOf(await request()));
      return {
        answers,
        stored: [...stored.keys()],
        pace: paceCalls.mock.calls.length,
        asked: upstream.mock.calls.map(([url]) => url),
      };
    };
    const counted = await run({});
    expect(await run({ usage: 'off' })).toEqual(counted);
    expect(await run({ usage: 'fails' })).toEqual(counted);
    const limited = await run({ limited: true });
    expect(await run({ limited: true, usage: 'fails' })).toEqual(limited);
  });

  it('keeps no coordinate, polyline, body or address of who asked', async () => {
    const { ask, trace, points, stored } = proxy();
    await ask(
      `${OSRM_PATH}/route/v1/driving/-46.633308,-23.55052;-43.1729,-22.9068`,
      {
        headers: { 'cf-connecting-ip': '203.0.113.7' },
      },
    );
    await ask(`${VALHALLA_PATH}${valhallaJson(VALHALLA_BODY)}`);
    await trace();
    const written = JSON.stringify(points);
    const hashes = [...stored.keys()]
      .map((key) => key.split('body=')[1])
      .filter(Boolean);
    for (const value of [
      '46.63',
      '23.55',
      '38.7',
      '9.1',
      '_p~iF',
      'map_snap',
      '203.0.113',
      'driving',
      '/api/',
      ...hashes,
    ])
      expect(written).not.toContain(value);
    expect(countsOf(points)).toHaveLength(3);
  });
});

describe('the page', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
  const route: State = {
    ...defaults(),
    points: [
      { name: 'A', coord: [38.7, -9.1] },
      { name: 'B', coord: [41.15, -8.6] },
    ],
  };
  const answer = {
    code: 'Ok',
    waypoints: [
      { location: [-9.1, 38.7], distance: 0 },
      { location: [-8.6, 41.15], distance: 0 },
    ],
    routes: [
      {
        distance: 300000,
        duration: 12000,
        geometry: {
          coordinates: [
            [-9.1, 38.7],
            [-8.6, 41.15],
          ],
        },
        legs: [],
      },
    ],
  };
  const answers = {
    ok: () => Response.json(answer),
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
  /** Asks OSRM for `state` with the proxy answering `first`. */
  async function ask(first: () => unknown, state = route) {
    const fetch = vi.fn(async (url: string) =>
      url.startsWith('/api/') ? first() : Response.json(answer),
    );
    vi.stubGlobal('fetch', fetch);
    const result = await osrmRoute(state).catch((error: unknown) => error);
    return { result, urls: fetch.mock.calls.map(([url]) => String(url)) };
  }

  it('asks the proxy with the same path and query, and nothing more', async () => {
    const { result, urls } = await ask(answers.ok);
    expect(result).toMatchObject({ distance: 300000 });
    expect(urls).toHaveLength(1);
    expect(urls[0]).toMatch(
      `${OSRM_PATH}/route/v1/driving/-9.1,38.7;-8.6,41.15?`,
    );
  });

  it('asks the server once directly when the proxy itself fails', async () => {
    for (const failure of [
      answers.workerDown,
      answers.platformPage,
      answers.network,
    ]) {
      const { result, urls } = await ask(failure);
      expect(result).toMatchObject({ distance: 300000 });
      expect(urls).toHaveLength(2);
      expect(urls[1]).toBe(urls[0].replace(OSRM_PATH, OSRM_URL));
    }
  });

  it("never goes around the proxy's limits or the server's failures", async () => {
    for (const failure of [answers.busy, answers.upstream]) {
      const { result, urls } = await ask(failure);
      expect(result).toBeInstanceOf(Error);
      expect(urls).toHaveLength(1);
    }
  });

  it('asks another server than the default one directly', async () => {
    const { urls } = await ask(answers.ok, {
      ...route,
      osrm: 'https://osrm.example',
    });
    expect(urls).toEqual([expect.stringMatching(/^https:\/\/osrm\.example\//)]);
  });

  it('asks the proxy not to keep a recalculation from the position, and only the proxy', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(
      async (url) =>
        url.startsWith('/api/') ? answers.workerDown() : Response.json(answer),
    );
    vi.stubGlobal('fetch', fetch);
    const done = navigationRoute(
      route,
      [38.7, -9.1],
      [41.15, -8.6],
      90,
      () => true,
    );
    await untilRequested(fetch, 2);
    await done;
    const [[proxyUrl, proxied], [direct, sent]] = fetch.mock.calls;
    expect(proxyUrl).toMatch(OSRM_PATH);
    expect(proxied.headers).toEqual(UNKEPT);
    expect(direct).toMatch(OSRM_URL);
    expect(sent.headers).toBeUndefined();
    fetch.mockClear();
    await osrmRoute(route);
    expect(fetch.mock.calls[0][1].headers).toBeUndefined();
  });

  it('sends a trace to the proxy by POST, with the direct fallback', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn(async (url: string) =>
      url.startsWith('/api/') ? answers.workerDown() : Response.json({}),
    );
    vi.stubGlobal('fetch', fetch);
    const coords: [number, number][] = [
      [38.7, -9.1],
      [38.71, -9.11],
    ];
    const done = valhallaTrace(defaults().valhalla, [
      { coords, at: [0, 1000] },
    ]);
    await untilRequested(fetch, 2);
    await done;
    const [[proxyUrl, init], [direct]] = fetch.mock.calls as unknown as [
      string,
      RequestInit,
    ][];
    expect(proxyUrl).toBe(`${VALHALLA_PATH}/trace_route`);
    expect(JSON.parse(init.body as string)).toMatchObject({
      encoded_polyline: encodePolyline(coords),
    });
    expect(direct).toBe(`${VALHALLA_URL}/trace_route`);
  });
});
