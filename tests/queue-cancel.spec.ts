// Work on the routing queue for a route on screen (the track check after an
// import, the directions of an imported track, the detour comparison, the
// step refresh of an older saved route) is cancelled once that route is
// replaced, so a server that does not answer never holds the queue, and its
// late answer changes nothing. (Navigation's recalculation, cancelled when
// navigation ends, is in navigation.spec.ts.)
import { test, expect, type Page } from '@playwright/test';
import { defaults } from '../src/core';
import { encodePolyline } from '../src/road-attributes';
import {
  answerLate,
  base,
  compareTrack,
  holdRequests,
  mockRouting,
  openSavedRoutes,
  openTab,
  setLanguage,
  valhallaAnswer,
  serverFailure,
} from './app-helpers';
import { road } from './local-frame';
import { mapReady, mockBasemap } from './map-helpers';

/** Within this, the queue moved on: a held request would take 30 s. */
const PROMPT = { timeout: 10000 };
const status = (page: Page) => page.locator('#status');
/** The track check has ended: aligned, not checked, or nothing to change. */
const IMPORTED =
  /^(Track aligned to the roads|Route (imported|ready|calculated along the imported track))\./;

async function setup(page: Page) {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(page);
  await mockRouting(page);
}
/** Valhalla's map matching of `coords`, as one leg. */
const traced = (coords: [number, number][]) => ({
  trip: {
    status: 0,
    summary: { length: 3, time: 300 },
    legs: [
      {
        shape: encodePolyline(coords),
        maneuvers: [
          { street_names: ['Rua A'], length: 3, time: 300, type: 1 },
          { street_names: [], length: 0, time: 0, type: 4 },
        ],
      },
    ],
  },
});
/** Each trace request answered with the road under the track it sends. */
async function answerTraces(page: Page) {
  const traces = { count: 0 };
  await page.route('**/trace_route', (r) => {
    traces.count++;
    return r.fulfill({ json: traced(road(0, 3000, 50)) });
  });
  return traces;
}
const importTrack = (page: Page, to: number) =>
  page.locator('#import').setInputFiles({
    name: `ride-${to}.gpx`,
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(
      `<gpx><trk><trkseg>${road(0, to)
        .map(([lat, lon]) => `<trkpt lat="${lat}" lon="${lon}"/>`)
        .join('')}</trkseg></trk></gpx>`,
    ),
  });
test('a new import cancels the track check under way, and its late answer changes nothing', async ({
  page,
}) => {
  await setup(page);
  const check = await holdRequests(
    page,
    (url) => url.endsWith('/trace_route'),
    (r) => r.fulfill({ json: traced(road(0, 3000, 50)) }),
  );
  await page.goto(`${base}plan`);
  await mapReady(page);
  await importTrack(page, 2000);
  await compareTrack(page);
  await expect.poll(() => check.held.length, PROMPT).toBe(1);
  check.hold = false;
  await importTrack(page, 3000);
  await expect(status(page)).toHaveText(IMPORTED, PROMPT);
  await expect.poll(() => check.cancelled).toBe(1);
  const shown = await page.locator('#summary').textContent();
  await answerLate(check.held[0], traced(road(0, 2000, 50)));
  await page.waitForTimeout(1500);
  await expect(page.locator('#summary')).toHaveText(shown!);
});

test("a new import cancels an imported track's directions under way", async ({
  page,
}) => {
  await setup(page);
  const traces = await answerTraces(page);
  const directions = await holdRequests(
    page,
    (url) => url.includes('/match/v1/driving/'),
    (r) => r.fulfill({ json: { code: 'NoMatch' }, status: 400 }),
  );
  await page.goto(`${base}plan`);
  await setLanguage(page, 'en-US');
  await mapReady(page);
  await importTrack(page, 3000);
  await expect(status(page)).toHaveText(IMPORTED, PROMPT);
  await openTab(page, 'itinerary');
  await expect.poll(() => directions.held.length, PROMPT).toBe(1);
  directions.hold = false;
  await importTrack(page, 2000);
  await compareTrack(page);
  // The new track is checked at once: the queue is not held.
  await expect.poll(() => traces.count, PROMPT).toBe(1);
  await expect(status(page)).toHaveText(IMPORTED, PROMPT);
  await expect.poll(() => directions.cancelled).toBe(1);
  // Steps the old track would have shown, had its answer been used.
  await answerLate(directions.held[0], {
    code: 'Ok',
    matchings: [
      {
        legs: [
          {
            steps: [
              {
                name: 'Rua Velha',
                distance: 2000,
                duration: 200,
                maneuver: { type: 'depart', location: [0, 0] },
              },
            ],
          },
        ],
      },
    ],
  });
  await page.waitForTimeout(1500);
  await expect(page.locator('#itinerary')).not.toContainText('Rua Velha');
});

test('an edit cancels the detour comparison under way, and its late answer shows no notice', async ({
  page,
}) => {
  await setup(page);
  // Every route is far longer than the line through its points: compared.
  await page.route(/\/route\?json=/, (r) =>
    r.fulfill({
      json: valhallaAnswer(r.request().url(), { distance: 100000 }),
    }),
  );
  const compare = await holdRequests(
    page,
    (url) => /\/route\?json=/.test(url) && !url.includes('exclude_unpaved'),
    (r) => r.fulfill({ json: valhallaAnswer(r.request().url()) }),
  );
  await page.goto(`${base}plan`);
  await setLanguage(page, 'en-US');
  await mapReady(page);
  await page.locator('#location-0').fill('-22.930929, -43.238286');
  await page.locator('#location-1').fill('-22.951916, -43.210487');
  await page.locator('#location-1').press('Tab');
  await expect(status(page)).toHaveText('Route ready.', PROMPT);
  await expect.poll(() => compare.held.length, PROMPT).toBe(1);
  await page.locator('#location-1').fill('-22.9705, -43.1866');
  await page.locator('#location-1').press('Tab');
  await expect(status(page)).toHaveText('Route ready.', PROMPT);
  await expect.poll(() => compare.cancelled).toBe(1);
  // The old route's shorter way, arriving late, is dropped.
  await answerLate(
    compare.held[0],
    valhallaAnswer(compare.held[0].request().url(), { distance: 5000 }),
  );
  await page.waitForTimeout(1500);
  await expect(page.locator('#detour-alert')).toBeHidden();
});

test('an edit cancels the step refresh of an older saved route under way', async ({
  page,
}) => {
  await setup(page);
  const start: [number, number] = [-22.9, -43.2];
  // The refresh asks first the router that made the saved route (OSRM),
  // from its start; the edited route goes the other way.
  const refresh = await holdRequests(
    page,
    (url) => url.includes('/route/v1/driving/-43.2,-22.9;'),
    (r) => r.fulfill(serverFailure),
  );
  const fallback = { count: 0 };
  page.on('request', (r) => {
    if (
      /\/route\?json=/.test(r.url()) &&
      decodeURIComponent(r.url()).includes(
        '"locations":[{"lat":-22.9,"lon":-43.2,',
      )
    )
      fallback.count++;
  });
  await page.goto(`${base}plan`);
  await setLanguage(page, 'en-US');
  await mapReady(page);
  const state = defaults();
  state.points = [
    { name: 'Start', coord: start },
    { name: 'End', coord: [-22.9, -43.1] },
  ];
  // Steps saved before maneuver details: the Itinerary asks for them.
  const backup = {
    format: 'nautavo-library',
    version: 1,
    routes: [
      {
        name: 'Old route',
        state,
        route: {
          segments: [[start, [-22.9, -43.1]]],
          steps: [
            { name: 'Rua A', ref: '', distance: 5000, duration: 300 },
            { name: 'Rua B', ref: '', distance: 5200, duration: 300 },
          ],
          distance: 10200,
          duration: 600,
          provider: 'OSRM',
        },
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    ],
  };
  await page.locator('#restore-routes').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await openSavedRoutes(page);
  await page
    .getByRole('button', { name: 'Open saved route: Old route', exact: true })
    .click();
  await openTab(page, 'itinerary');
  await expect.poll(() => refresh.held.length, PROMPT).toBe(1);
  await openTab(page, 'points');
  await page.locator('#reverse').click();
  // The reversed route comes at once: the queue is not held.
  await expect(status(page)).toHaveText('Route ready.', PROMPT);
  await expect.poll(() => refresh.cancelled).toBe(1);
  // Past the fallback's pause: the refresh asks no other router.
  await page.waitForTimeout(2500);
  expect(fallback.count).toBe(0);
});
