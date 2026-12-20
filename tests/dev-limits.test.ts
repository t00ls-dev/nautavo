// @vitest-environment node
import { expect, it } from 'vitest';
import { geocodeApp, type GeocodeEnv } from '../src/geocode';
import { GEOCODE_PATH } from '../src/geocode-format';
import { routingApp, type RoutingEnv } from '../src/routing-proxy';
import { OSRM_PATH, VALHALLA_PATH } from '../src/routing-proxy-format';
import { PACE_MS } from '../src/service-pace';
import { TERRAIN_PATH } from '../src/terrain-format';
import { terrainApp } from '../src/terrain-proxy';
import { onPreview } from './preview-env';
import { fakePlatform, SITE } from './proxy-helpers';

// The development mode (src/dev-mode.ts) turns the proxies' own request limits
// off and nothing the services ask for. The account's limits, and what turns
// the mode on, are in account.test.ts.

const OSRM_ROUTE = `${OSRM_PATH}/route/v1/driving/2,1;3,1?overview=full`;

/** The search and routing proxies with a spent connection limit. */
function proxies(preview: boolean, vars: object = {}) {
  const platform = fakePlatform(() => Response.json([]), { limited: true });
  const site: GeocodeEnv & RoutingEnv = {
    ...platform.env,
    ...vars,
    GEOCODE_LIMIT: platform.limit,
    ROUTING_LIMIT: platform.limit,
  };
  const env = preview ? onPreview(site) : site;
  const geocode = geocodeApp(platform.deps);
  const routing = routingApp(platform.deps);
  return {
    ...platform,
    env,
    search: (q: string, init?: RequestInit) =>
      geocode.fetch(
        new Request(`${SITE}${GEOCODE_PATH}/search?q=${q}`, init),
        env,
      ),
    route: (init?: RequestInit, path = OSRM_ROUTE) =>
      routing.fetch(new Request(SITE + path, init), env),
  };
}

it('counts no connection in the development mode, at the pace of each service', async () => {
  const { search, route, limitKeys, paceCalls, sleeps } = proxies(true);
  expect((await search('Lisboa')).status).toBe(200);
  expect((await search('Porto')).status).toBe(200);
  expect((await route()).status).toBe(200);
  expect(limitKeys).toEqual([]);
  // Each took its start from its service's worldwide pace, the second search
  // after a wait.
  expect(paceCalls).toHaveBeenCalledTimes(3);
  expect(sleeps).toHaveLength(1);
  expect(sleeps[0]).toBeGreaterThan(PACE_MS - 500);
});

it("keeps the connections' limits, for a minute, whatever the variables", async () => {
  for (const vars of [{}, { ENV: 'dev' }, { BEHIND_ACCESS: 'on' }]) {
    const { search, route, upstream } = proxies(false, vars);
    for (const response of [await search('Lisboa'), await route()]) {
      expect(response.status).toBe(429);
      expect(response.headers.get('Retry-After')).toBe('60');
    }
    expect(upstream).not.toHaveBeenCalled();
  }
});

it("keeps the terrain's daily ceiling in the development mode", async () => {
  const platform = fakePlatform(() => new Response());
  const app = terrainApp(platform.deps, {
    take: () => ({ allowed: false }),
  } as never);
  const response = await app.fetch(
    new Request(`${SITE}${TERRAIN_PATH}/3/1/2.png`),
    onPreview({ ...platform.env, DB: {} as never }),
  );
  expect(response.status).toBe(503);
  expect(platform.upstream).not.toHaveBeenCalled();
});

it("passes neither Cloudflare Access's token nor a cookie on to a service", async () => {
  const { search, route, deps, env, upstream } = proxies(true);
  const token = 'header.claims.signature';
  const headers = {
    'Cf-Access-Jwt-Assertion': token,
    Cookie: `CF_Authorization=${token}; CF_Binding=b; session=s`,
  };
  const body = JSON.stringify({
    shape: [
      { lat: 1, lon: 2 },
      { lat: 1, lon: 2.01 },
    ],
    costing: 'bicycle',
    shape_match: 'map_snap',
  });
  await search('Lisboa', { headers });
  await route({ headers });
  await route(
    { headers, method: 'POST', body },
    `${VALHALLA_PATH}/trace_route`,
  );
  await terrainApp(deps).fetch(
    new Request(`${SITE}${TERRAIN_PATH}/3/1/2.png`, { headers }),
    env,
  );
  const { calls } = upstream.mock;
  expect(calls.length).toBeGreaterThanOrEqual(3);
  for (const [url, init] of calls) {
    for (const name of new Headers(init?.headers).keys())
      expect(['accept', 'content-type', 'referer', 'user-agent']).toContain(
        name,
      );
    expect(JSON.stringify([url, init])).not.toContain(token);
  }
});
