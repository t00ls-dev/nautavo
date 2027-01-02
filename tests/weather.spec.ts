import {
  expect,
  test,
  type APIRequestContext,
  type Page,
  type Route,
} from '@playwright/test';
import { shortCode } from '../src/languages';
import { readFile } from 'node:fs/promises';
import { defaults, decodeState, encodeState } from '../src/core';
import { weatherResponse } from './weather-fixture';
import { chooseUnits, setSpeed } from './unit-settings';
import {
  closePanel,
  chooseColoring,
  coloringKinds,
  holdMap,
  overlayCount,
} from './map-helpers';
import {
  base,
  libraryEntry,
  exportAs,
  saveRoute,
  openTripOptions,
  setLanguage,
  openTab,
  openSavedRoutes,
  pauseClock,
  pressMapTool,
  expectSaved,
  mapLibrary,
  hearPage,
  limited,
  heardOnce,
  said,
} from './app-helpers';
import { hiddenMarks } from './busy-map';
const gpx =
  '<gpx><trk><name>Weather route</name><trkseg><trkpt lat="0" lon="0"/><trkpt lat="0" lon="1"/></trkseg></trk></gpx>';
async function setup(
  page: Page,
  routed = false,
  speed: number | null = 60,
  longNames = false,
  automatic = false,
) {
  await page.clock.setFixedTime(new Date('2026-11-07T10:00:00Z'));
  // Most tests check a departure the user chooses; the automatic one has its own.
  if (!automatic)
    await page.addInitScript(() =>
      localStorage.setItem('auto-departure', 'off'),
    );
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await page.route('**/v1/forecast?**', (r) =>
    r.fulfill({ json: weatherResponse(new URL(r.request().url())) }),
  );
  await page.route('**/route/v1/driving/**', (r) =>
    r.fulfill({
      json: {
        code: 'Ok',
        waypoints: [
          { location: [0, 0], distance: 0 },
          { location: [1, 0], distance: 0 },
        ],
        routes: [
          {
            distance: 111195,
            duration: 7200,
            geometry: {
              coordinates: [
                [0, 0],
                [1, 0],
              ],
            },
            legs: [],
          },
        ],
      },
    }),
  );
  // The average speed is a device preference; null keeps the 60 km/h default.
  if (speed !== null)
    await page.addInitScript(
      (value) => localStorage.setItem('average-speed', String(value)),
      speed,
    );
  const state = { ...defaults(), language: 'en' as const };
  if (routed)
    state.points = [
      { name: longNames ? 'A'.repeat(240) : 'Start', coord: [0, 0] },
      { name: longNames ? 'B'.repeat(240) : 'Destination', coord: [0, 1] },
    ];
  await page.goto(base + encodeState(state));
  if (!routed)
    await page.locator('#import').setInputFiles({
      name: 'weather.gpx',
      mimeType: 'application/gpx+xml',
      buffer: Buffer.from(gpx),
    });
  await expect(page.locator('#download')).toBeEnabled();
  await openTab(page, 'weather-section');
}
async function date(page: Page, value = '2026-11-08T10:00') {
  await openTripOptions(page);
  await page.locator('#departure').fill(value);
  await page.locator('#departure').press('Tab');
}
async function fetchWeather(page: Page) {
  await expect(page.locator('#weather-result')).toBeVisible();
}
/** The forecast with one mean wind everywhere. */
const steadyWind = (
  page: Page,
  speed: number | null,
  direction: number | null,
) =>
  page.route('**/v1/forecast?**', (r) =>
    r.fulfill({
      json: weatherResponse(new URL(r.request().url())).map((row) => ({
        ...row,
        hourly: {
          ...row.hourly,
          wind_speed_10m: row.hourly.time.map(() => speed),
          wind_direction_10m: row.hourly.time.map(() => direction),
        },
      })),
    }),
  );
for (const mobile of [false, true])
  test(`automatic weather, keyboard and translations: ${mobile ? 'mobile' : 'desktop'}`, async ({
    page,
  }) => {
    await page.setViewportSize(
      mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    );
    await setup(page, true);
    let calls = 0;
    page.on('request', (r) => {
      if (r.url().includes('/v1/forecast?')) calls++;
    });
    await expect(page.locator('#weather-section a')).toHaveCount(0);
    await expect(page.locator('.map-credits-dialog')).toContainText(
      'Weather data by Open-Meteo',
    );
    await expect(page.locator('#weather-fetch')).toHaveCount(0);
    await expect(page.locator('#weather-stops')).toHaveCount(0);
    await expect(page.locator('#weather-timezone')).toHaveCount(0);
    await expect(page.locator('#weather-privacy')).toHaveCount(0);
    await date(page);
    await fetchWeather(page);
    expect(calls).toBe(1);
    await expect(page.locator('#weather-details').first()).toContainText(
      'Heavy rain',
    );
    await expect(page.locator('.weather-item')).toHaveCount(0);
    await expect(page.locator('#weather-details li')).toHaveCount(7);
    expect(
      await page
        .locator('#weather-details')
        .evaluate((el) => el.scrollHeight <= el.clientHeight),
    ).toBe(true);
    await expect(page.locator('#weather-alerts')).toHaveCount(0);
    await expect(page.locator('.weather-card')).toHaveCount(7);
    await expect(page.locator('.weather-card').first()).toHaveAttribute(
      'data-severity',
      '3',
    );
    // The tab names the main risk (#215).
    await expect(page.locator('.weather-card-severity').first()).toHaveText(
      'Heavy rain',
    );
    // UV 7 from the fixture: shown with its WHO category, below the alert threshold.
    await expect(page.locator('.weather-card-uv').first()).toHaveText(
      'UV 7 · High',
    );
    await expect(page.locator('#weather-details').first()).not.toContainText(
      'Very high UV',
    );
    await expect(page.locator('.weather-marker')).toHaveCount(7);
    const marker = page.locator('.weather-marker').first();
    await expect(marker).toHaveAttribute('aria-label', /View weather.*Nov.*km/);
    expect(await marker.getAttribute('aria-label')).not.toContain('Start');
    await openTab(page, 'weather-section');
    await page.locator('#panel-toggle').click();
    await marker.focus();
    await page.keyboard.press('Enter');
    const firstCard = page.locator('.weather-card').first();
    await expect(firstCard).toBeFocused();
    await expect(firstCard).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('#weather-section')).toHaveAttribute('open', '');
    await expect(page.locator('#route-panel')).toBeVisible();
    await expect(page.locator('.weather-tooltip,.map-popup')).toHaveCount(0);
    await setLanguage(page, 'pt-BR');
    await expect(page.locator('#weather-details').first()).toContainText(
      'Chuva forte',
    );
    await expect(page.locator('.weather-card-severity').first()).toHaveText(
      'Chuva forte',
    );
    await expect(page.locator('.weather-card-uv').first()).toHaveText(
      'UV 7 · alto',
    );
    await expect(page.locator('#trip-line')).toContainText(
      '60 km/h, sem paradas',
    );
    await setLanguage(page, 'en-US');
    await expect(page.locator('#trip-line')).toContainText('60 km/h, no stops');
    expect(calls).toBe(1);
  });
test('the Attention row says how far the trip is in the dark only when it is, says when to leave, shows it on the map and translates', async ({
  page,
}) => {
  await setup(page, true);
  let routes = 0;
  page.on('request', (r) => {
    if (r.url().includes('/route/v1/driving/')) routes++;
  });
  const notice = page.locator('#attention-alert');
  const title = notice.locator('.attention-facts > span'),
    detail = notice.locator('.route-alert-detail').last();
  // No departure, nothing in the dark.
  await expect(notice).toBeVisible();
  await expect(title).toHaveCount(0);
  // About 1 h 51 min at 60 km/h from 16:30 UTC; the equator gets dark near 18:06.
  await date(page, '2026-11-08T16:30');
  // The distance in the dark, the advice below it.
  await expect(title).toHaveText(/^[\d.]+\skm in the dark$/);
  await expect(detail).toHaveText(
    /^Leave by \d\d:\d\d [AP]M to arrive before sunset\.$/,
  );
  await expect(page.locator('#summary dd').nth(2).locator('strong')).toHaveText(
    '06:21 PM',
  );
  // A trip in daylight shows nothing in the dark.
  await date(page, '2026-11-08T10:00');
  await expect(title).toHaveCount(0);
  // Leaving before sunrise waits for it.
  await date(page, '2026-11-08T03:00');
  await expect(detail).toHaveText(
    /^Daylight at the start from \d\d:\d\d [AP]M\.$/,
  );
  await setLanguage(page, 'pt-BR');
  await expect(title).toHaveText(/no escuro$/);
  await expect(detail).toHaveText(
    /^Luz do dia no início a partir de \d\d:\d\d\.$/,
  );
  await setLanguage(page, 'en-US');
  // About 22 h at 5 km/h: no departure arrives before sunset without leaving
  // in the dark, so the notice says so instead of a time.
  await date(page, '2026-11-08T16:30');
  await setSpeed(page, 5);
  await expect(detail).toHaveText('Longer than the daylight at this speed.');
  await setLanguage(page, 'pt-BR');
  await expect(detail).toHaveText(
    'Mais longa que a luz do dia nessa velocidade.',
  );
  await setLanguage(page, 'en-US');
  await page.locator('#trip-options > summary').click();
  // A tap shows the dark stretches with the Attention coloring.
  await notice.click();
  await expect(page.locator('.route-legend')).toHaveAttribute(
    'aria-label',
    'Attention',
  );
  expect(routes).toBe(0);
});
test('route coloring by daylight needs a departure, colors dark stretches, persists and translates', async ({
  page,
}) => {
  await setup(page, true);
  let routes = 0;
  page.on('request', (r) => {
    if (r.url().includes('/route/v1/driving/')) routes++;
  });
  const daylight = page.locator('[data-coloring=daylight]');
  await page.locator('#layers-toggle').click();
  await expect(page.locator('#coloring-heading')).toHaveText('Route coloring');
  await expect(daylight).toHaveAttribute('aria-disabled', 'true');
  await expect(daylight).toContainText('Choose a departure date');
  await expect.poll(() => overlayCount(page, 'rg-coloring')).toBe(0);
  await page.keyboard.press('Escape');
  // About 1 h 51 min at 60 km/h from 16:30 UTC; the equator gets dark near 18:06.
  await date(page, '2026-11-08T16:30');
  await page.locator('#layers-toggle').click();
  await expect(daylight).toHaveAttribute('aria-disabled', 'false');
  await daylight.click();
  await expect(daylight).toHaveAttribute('aria-checked', 'true');
  await expect.poll(() => coloringKinds(page)).toContain('day');
  await expect.poll(() => coloringKinds(page)).toContain('night');
  await expect(page.locator('.route-legend')).toHaveText(
    /Day\s*Twilight\s*Dark/,
  );
  // A device preference: kept across reloads, never in the link.
  expect(new URL(page.url()).hash).not.toContain('daylight');
  expect(routes).toBe(0);
  await page.reload();
  await expect(page.locator('#download')).toBeEnabled();
  // Reopening the link routes once, as always; coloring adds no request.
  routes = 0;
  await expect.poll(() => coloringKinds(page)).toContain('night');
  await setLanguage(page, 'pt-BR');
  await expect(page.locator('.route-legend')).toHaveText(
    /Dia\s*Crepúsculo\s*Escuro/,
  );
  await page.locator('#layers-toggle').click();
  await expect(page.locator('#coloring-heading')).toHaveText('Colorir a rota');
  await page.locator('[data-coloring=none]').click();
  await expect.poll(() => overlayCount(page, 'rg-coloring')).toBe(0);
  await expect(page.locator('.route-legend')).toBeHidden();
  expect(routes).toBe(0);
});
for (const width of [320, 360, 390, 430])
  test(`the daylight legend stays on one line beside the credits at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(() =>
      localStorage.setItem('route-coloring', 'daylight'),
    );
    await setup(page, true);
    await date(page, '2026-11-08T16:30');
    // On phones the legend shows on the map once the sheet is lowered.
    await page.locator('#panel-toggle').click();
    const legend = page.locator('.route-legend');
    for (const language of ['pt-BR', 'en-US']) {
      await setLanguage(page, language);
      await expect(legend).toBeVisible();
      const layout = await legend.evaluate((box) => {
        const items = [...box.children].map((c) => c.getBoundingClientRect());
        const credits = document
          .querySelector('.map-credits')!
          .getBoundingClientRect();
        return {
          tops: items.map((r) => Math.round(r.top)),
          right: box.getBoundingClientRect().right,
          credits: credits.left,
        };
      });
      expect(layout.tops).toHaveLength(3);
      expect(new Set(layout.tops).size).toBe(1);
      expect(layout.right).toBeLessThanOrEqual(layout.credits);
    }
  });
test('elevation is requested only when opened, shows stats and the map cursor, and converts units without refetching', async ({
  page,
}) => {
  await setup(page, true);
  // Registered after setup so it takes precedence over its catch-all route.
  let fail = true;
  const requests: URL[] = [];
  await page.route('**/v1/elevation?**', (r) => {
    const url = new URL(r.request().url());
    requests.push(url);
    if (fail) return r.fulfill({ status: 500 });
    // Elevation rises with longitude: 0 m at the start, 1,000 m at the end.
    const lons = url.searchParams.get('longitude')!.split(',').map(Number);
    return r.fulfill({ json: { elevation: lons.map((lon) => lon * 1000) } });
  });
  await page.waitForTimeout(300);
  expect(requests).toHaveLength(0);
  await openTab(page, 'elevation');
  await expect(page.locator('#elevation-status')).toHaveText(
    'Elevation unavailable. Try again.',
  );
  fail = false;
  await page.locator('#elevation-retry').click();
  await expect(page.locator('#elevation-stats')).toContainText(
    'Min 0 m · Max 1,000 m · Avg 500 m',
  );
  await expect(page.locator('#elevation-stats')).toContainText(
    'Elevation gain 1,000 m · Elevation loss 0 m',
  );
  await expect(page.locator('#elevation-stats')).toContainText(
    'Elevation estimated from terrain.',
  );
  await expect(page.locator('#elevation-stats a')).toHaveCount(0);
  // About 300 samples in chunks of 100, plus the failed first attempt.
  expect(requests.length).toBeLessThanOrEqual(5);
  const count = requests.length;
  const chart = (await page.locator('#elevation .chart-frame').boundingBox())!;
  await page.mouse.move(chart.x + chart.width / 2, chart.y + chart.height / 2);
  await expect(page.locator('div.chart-cursor')).toHaveCount(1);
  // Halfway along a steady climb from 0 to 1,000 m: about 500 m gained so far.
  await expect(page.locator('.elevation-readout')).toContainText(
    /Gain so far (4|5)\d\d\sm · Loss so far 0\sm/,
  );
  await chooseUnits(page, { distance: 'imperial' });
  await expect(page.locator('#elevation-stats')).toContainText('Max 3,281 ft');
  await setLanguage(page, 'pt-BR');
  await expect(page.locator('#elevation-stats')).toContainText('Mín 0 ft');
  await expect(page.locator('#elevation-stats')).toContainText(
    'Ganho de elevação 3.281 ft',
  );
  await expect(page.locator('#elevation-stats')).toContainText(
    'Elevação estimada pelo relevo.',
  );
  expect(requests).toHaveLength(count);
});
test('the automatic departure follows the next half hour until the user chooses one', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-11-07T10:07:00Z') });
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  const forecasts: URL[] = [];
  await page.route('**/v1/forecast?**', (r) => {
    forecasts.push(new URL(r.request().url()));
    return r.fulfill({ json: weatherResponse(new URL(r.request().url())) });
  });
  await page.route('**/route/v1/driving/**', (r) =>
    r.fulfill({
      json: {
        code: 'Ok',
        waypoints: [
          { location: [0, 0], distance: 0 },
          { location: [1, 0], distance: 0 },
        ],
        routes: [
          {
            distance: 111195,
            duration: 7200,
            geometry: {
              coordinates: [
                [0, 0],
                [1, 0],
              ],
            },
            legs: [],
          },
        ],
      },
    }),
  );
  const state = { ...defaults(), language: 'en' as const };
  state.points = [
    { name: 'Start', coord: [0, 0] },
    { name: 'Destination', coord: [0, 1] },
  ];
  await page.goto(base + encodeState(state));
  await expect(page.locator('#download')).toBeEnabled();
  // 10:07 UTC (the test browser's time zone) leaves at 10:30, automatically.
  await expect(page.locator('#departure')).toHaveValue('2026-11-07T10:30');
  await expect(page.locator('#auto-departure')).toBeChecked();
  await expect(page.locator('#summary dt')).toHaveText([
    'Distance',
    'Ascent',
    'Arrival',
  ]);
  await openTab(page, 'weather-section');
  await expect(page.locator('#weather-result')).toBeVisible();
  expect(forecasts).toHaveLength(1);
  // Never written to the link.
  expect(decodeState(new URL(page.url()).hash).departure).toBeUndefined();

  // Half an hour later it moves to 11:00 and refreshes the weather.
  await page.clock.fastForward(30 * 60_000);
  await expect(page.locator('#departure')).toHaveValue('2026-11-07T11:00');
  await expect(page.locator('#weather-result')).toBeVisible();
  expect(forecasts).toHaveLength(2);

  // Choosing the same time fixes it: it no longer moves.
  await openTripOptions(page);
  await page.locator('#departure').fill('2026-11-07T11:00');
  await page.locator('#departure').press('Tab');
  await expect(page.locator('#auto-departure')).not.toBeChecked();
  expect(decodeState(new URL(page.url()).hash).departure).toBe(
    '2026-11-07T11:00:00.000Z',
  );
  await page.clock.fastForward(30 * 60_000);
  await expect(page.locator('#departure')).toHaveValue('2026-11-07T11:00');

  // Checking Automatic departure again returns to the next half hour.
  await page.locator('#auto-departure').check();
  await expect(page.locator('#departure')).toHaveValue('2026-11-07T11:30');
  expect(decodeState(new URL(page.url()).hash).departure).toBeUndefined();

  // Clearing turns it off: no new time and no request until reload.
  const before = forecasts.length;
  await page.locator('#departure').fill('');
  await page.locator('#departure').press('Tab');
  await expect(page.locator('#auto-departure')).not.toBeChecked();
  // Weather explains why it is empty.
  await expect(page.locator('#weather-status')).toHaveText(
    'Choose a departure to see the weather along the route. Choose departure',
  );
  // The link takes the user to the departure field.
  await page
    .locator('#weather-status')
    .getByRole('button', { name: 'Choose departure' })
    .click();
  await expect(page.locator('#departure')).toBeFocused();
  await page.locator('#departure').blur();
  await page.clock.fastForward(30 * 60_000);
  await expect(page.locator('#departure')).toHaveValue('');
  expect(forecasts).toHaveLength(before);

  // A link with its own departure keeps it; Portuguese labels.
  await page.goto(
    base +
      encodeState({
        ...state,
        language: 'pt',
        departure: '2026-11-08T15:00:00.000Z',
      }),
  );
  await expect(page.locator('#download')).toBeEnabled();
  await expect(page.locator('#departure')).toHaveValue('2026-11-08T15:00');
  await expect(page.locator('#auto-departure')).not.toBeChecked();
  await expect(page.locator('label.departure-automatic')).toHaveText(
    'Partida automática',
  );
});
test('departure changes keep the field in place without scroll anchoring', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page, true, 60, false, true);
  await fetchWeather(page);
  // Like Safari, which does not compensate for content resized above.
  // A sheet of the page's own, which its Content-Security-Policy allows.
  await page.evaluate(() => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync('* { overflow-anchor: none !important; }');
    document.adoptedStyleSheets.push(sheet);
  });
  await openTripOptions(page);
  const box = page.locator('#auto-departure');
  await box.scrollIntoViewIfNeeded();
  const top = (locator = box) =>
    locator.evaluate((e) => Math.round(e.getBoundingClientRect().top));
  const before = await top();
  await box.uncheck();
  await expect(page.locator('#weather-result')).toBeHidden();
  await expect.poll(() => top()).toBe(before);
  await box.check();
  await expect.poll(() => top()).toBe(before);
  const field = page.locator('#departure');
  const fieldTop = await top(field);
  await field.fill('');
  await field.press('Tab');
  await expect.poll(() => top(field)).toBe(fieldTop);
});
test('the automatic departure can be turned off on the device', async ({
  page,
}) => {
  await setup(page, true, 60, false, true);
  // setup opened Weather; the automatic departure already requested it.
  await expect(page.locator('#departure')).toHaveValue('2026-11-07T10:00');
  await expect(page.locator('#weather-result')).toBeVisible();
  await openTripOptions(page);
  await page.locator('#auto-departure').uncheck();
  await expect(page.locator('#departure')).toHaveValue('');
  await expect(page.locator('#weather-result')).toBeHidden();
  await expect(page.locator('#weather-status')).toHaveText(
    'Choose a departure to see the weather along the route. Choose departure',
  );
  await page.reload();
  await expect(page.locator('#download')).toBeEnabled();
  await expect(page.locator('#departure')).toHaveValue('');
  await expect(page.locator('#auto-departure')).not.toBeChecked();
});
test('routes with more than 20 stops still get weather', async ({ page }) => {
  await setup(page);
  // 23 named waypoints (the import maximum) plus start and destination.
  const wpts = Array.from(
    { length: 23 },
    (_, i) =>
      `<wpt lat="0" lon="${((i + 1) / 24).toFixed(5)}"><name>Town ${i + 1}</name></wpt>`,
  ).join('');
  const track = Array.from(
    { length: 25 },
    (_, i) => `<trkpt lat="0" lon="${(i / 24).toFixed(5)}"/>`,
  ).join('');
  await page.locator('#import').setInputFiles({
    name: 'towns.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(
      `<gpx><trk><name>Towns</name><trkseg>${track}</trkseg></trk>${wpts}</gpx>`,
    ),
  });
  await expect(page.locator('#points li')).toHaveCount(25);
  await date(page);
  await fetchWeather(page);
  await expect(page.locator('.weather-card')).toHaveCount(20);
  await expect(page.locator('#weather-status')).toHaveText(
    'Weather sampled at 20 of 25 stops.',
  );
  await setLanguage(page, 'pt-BR');
  await expect(page.locator('#weather-status')).toHaveText(
    'Clima amostrado em 20 de 25 paradas.',
  );
});
test('weather and elevation that fail without a connection load once it returns', async ({
  page,
  context,
}) => {
  await setup(page, true);
  await date(page);
  await fetchWeather(page);
  // Registered after setup so they take precedence over its routes.
  const network = { offline: false, forecast: 0, elevation: 0 };
  await page.route('**/v1/forecast?**', (r) => {
    network.forecast++;
    return network.offline
      ? r.abort('internetdisconnected')
      : r.fulfill({ json: weatherResponse(new URL(r.request().url())) });
  });
  await page.route('**/v1/elevation?**', (r) => {
    network.elevation++;
    if (network.offline) return r.abort('internetdisconnected');
    const lons = new URL(r.request().url()).searchParams
      .get('longitude')!
      .split(',')
      .map(Number);
    return r.fulfill({ json: { elevation: lons.map((lon) => lon * 1000) } });
  });
  network.offline = true;
  await context.setOffline(true);
  await date(page, '2026-11-09T10:00');
  // Open-Meteo requests start at least 6 s apart.
  await expect(page.locator('#weather-status')).toHaveText(
    'No connection. The weather will load when the connection returns.',
    { timeout: 10000 },
  );
  await openTab(page, 'elevation');
  await expect(page.locator('#elevation-status')).toHaveText(
    'No connection. The elevation will load when the connection returns.',
  );
  // Waiting, not failed: no Try again while there is no connection.
  await expect(page.locator('#weather-retry')).toBeHidden();
  await expect(page.locator('#elevation-retry')).toBeHidden();
  await setLanguage(page, 'pt-BR');
  await expect(page.locator('#weather-status')).toHaveText(
    'Sem conexão. O clima será carregado quando a conexão voltar.',
  );
  await setLanguage(page, 'en-US');
  // Nothing more is asked while offline: no retry loop.
  const asked = { ...network };
  await page.waitForTimeout(1500);
  expect([network.forecast, network.elevation]).toEqual([
    asked.forecast,
    asked.elevation,
  ]);
  network.offline = false;
  await context.setOffline(false);
  // One attempt, on the same 6 s spacing.
  await expect(page.locator('#weather-result')).toBeVisible({
    timeout: 10000,
  });
  await expect(page.locator('#weather-status')).not.toContainText(
    'No connection',
  );
  expect(network.forecast).toBe(asked.forecast + 1);
  await expect(page.locator('#elevation-stats')).toContainText(
    'Min 0 m · Max 1,000 m',
  );
});
// Rolling terrain: ±500 m every 22 km, grades up to about 14 % both ways.
const rolling = (lon: number) => 600 + 500 * Math.sin(lon * Math.PI * 10);
test('the Grade coloring requests elevation on its own choice and draws every class with a legend', async ({
  page,
}) => {
  await setup(page, true);
  const requests: URL[] = [];
  await page.route('**/v1/elevation?**', (r) => {
    const url = new URL(r.request().url());
    requests.push(url);
    const lons = url.searchParams.get('longitude')!.split(',').map(Number);
    return r.fulfill({ json: { elevation: lons.map(rolling) } });
  });
  await page.waitForTimeout(300);
  expect(requests).toHaveLength(0);
  // Elevation row closed: choosing the coloring is the explicit request.
  await page.locator('#layers-toggle').click();
  await page.locator('[data-coloring="grade"]').click();
  for (const kind of ['steep-down', 'down', 'flat', 'up', 'steep-up'])
    await expect.poll(() => coloringKinds(page)).toContain(kind);
  // A continuous color scale with a slope icon at each end and the signed
  // limits centred on the boundaries; the five ranges for screen readers.
  await expect(page.locator('.route-legend .icon-slope-down')).toHaveCount(1);
  await expect(page.locator('.route-legend .icon-slope-up')).toHaveCount(1);
  await expect(
    page.locator('.route-legend-bar .route-legend-swatch'),
  ).toHaveCount(5);
  await expect(page.locator('.route-legend-tick')).toHaveText([
    '−8%',
    '−3%',
    '+3%',
    '+8%',
  ]);
  const centring = await page.locator('.route-legend').evaluate((box) => {
    const bar = box.querySelector('.route-legend-bar')!.getBoundingClientRect();
    return [...box.querySelectorAll('.route-legend-tick')].map((tick, i) => {
      const text = document.createRange();
      text.selectNodeContents(tick);
      const r = text.getBoundingClientRect();
      // Distance between the text's centre and its boundary on the bar.
      return Math.abs(
        r.left + r.width / 2 - (bar.left + ((i + 1) * bar.width) / 5),
      );
    });
  });
  for (const offset of centring) expect(offset).toBeLessThan(1.5);
  await expect(page.locator('.route-legend .sr-only')).toHaveText([
    'Steep descent (8%+)',
    'Descent (3–8%)',
    'Flat (under 3%)',
    'Climb (3–8%)',
    'Steep climb (8%+)',
  ]);
  // The open Layers and analyses menu stays above the legend where they meet.
  const menu = (await page.locator('#layers-menu').boundingBox())!;
  const legendBox = (await page.locator('.route-legend').boundingBox())!;
  const x = Math.max(menu.x, legendBox.x) + 5,
    y = Math.max(menu.y, legendBox.y) + 5;
  if (
    x < Math.min(menu.x + menu.width, legendBox.x + legendBox.width) &&
    y < Math.min(menu.y + menu.height, legendBox.y + legendBox.height)
  )
    expect(
      await page.evaluate(
        ([px, py]) =>
          !!document.elementFromPoint(px, py)?.closest('#layers-menu'),
        [x, y],
      ),
    ).toBe(true);
  expect(requests.length).toBeGreaterThan(0);
  expect(requests.length).toBeLessThanOrEqual(4);
  const count = requests.length;
  // Other colorings and coming back reuse the profile: no new request.
  await page.locator('[data-coloring="none"]').click();
  await expect.poll(() => coloringKinds(page)).not.toContain('up');
  await page.locator('[data-coloring="grade"]').click();
  await expect.poll(() => coloringKinds(page)).toContain('up');
  await page.keyboard.press('Escape');
  await setLanguage(page, 'pt-BR');
  await expect(page.locator('.route-legend .sr-only').last()).toHaveText(
    'Subida íngreme (8%+)',
  );
  expect(requests).toHaveLength(count);
});

test('the Grade coloring uses recorded GPX elevation without any request', async ({
  page,
}) => {
  await setup(page);
  let requests = 0;
  await page.route('**/v1/elevation?**', (r) => {
    requests++;
    return r.fulfill({ status: 500 });
  });
  const points = Array.from({ length: 401 }, (_, i) => {
    const lon = (i / 400) * 0.5;
    return `<trkpt lat="0" lon="${lon}"><ele>${rolling(lon).toFixed(1)}</ele></trkpt>`;
  }).join('');
  await page.locator('#import').setInputFiles({
    name: 'hills.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(
      `<gpx><trk><name>Hills</name><trkseg>${points}</trkseg></trk></gpx>`,
    ),
  });
  await expect(page.locator('#route-name')).toHaveValue('Hills');
  await page.locator('#layers-toggle').click();
  await page.locator('[data-coloring="grade"]').click();
  await expect.poll(() => coloringKinds(page)).toContain('steep-up');
  expect(requests).toBe(0);
});

for (const width of [320, 360, 390, 430, 1280])
  for (const language of ['en-US', 'pt-BR'] as const)
    test(`grade legend items stay whole inside the map at ${width}px in ${language}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await setup(page, true);
      await page.route('**/v1/elevation?**', (r) => {
        const lons = new URL(r.request().url()).searchParams
          .get('longitude')!
          .split(',')
          .map(Number);
        return r.fulfill({ json: { elevation: lons.map(rolling) } });
      });
      await setLanguage(page, language);
      await page.locator('#layers-toggle').click();
      await page.locator('[data-coloring="grade"]').click();
      await page.keyboard.press('Escape');
      // Phones show the legend with the sheet closed; wide screens collapse
      // the side panel, the widest map and so the longest legend.
      await page.locator('#panel-toggle').click();
      const legend = page.locator('.route-legend');
      // Its scale shows once the elevation came: until then it says so.
      await expect(legend.locator('.route-legend-bar')).toBeVisible();
      const layout = await legend.evaluate((box) => {
        const map = document.getElementById('map')!.getBoundingClientRect();
        // Map tools and the credits button must stay uncovered.
        const tools = [
          ...document.querySelectorAll('.map-top-right > *, .map-credits'),
        ].map((c) => c.getBoundingClientRect());
        const b = box.getBoundingClientRect();
        const overlaps = (r: DOMRect) =>
          r.width > 0 &&
          !(
            r.right <= b.left ||
            r.left >= b.right ||
            r.bottom <= b.top ||
            r.top >= b.bottom
          );
        return {
          inside: b.left >= map.left && b.right <= map.right,
          clearOfTools: !tools.some(overlaps),
          compact: b.height < 56,
          // Each limit on one line, centred on its boundary, clear of the next.
          ticks: (() => {
            const bar = box
              .querySelector('.route-legend-bar')!
              .getBoundingClientRect();
            const texts = [
              ...box.querySelectorAll<HTMLElement>('.route-legend-tick'),
            ].map((tick) => {
              const probe = document.createRange();
              probe.selectNodeContents(tick);
              return {
                rect: probe.getBoundingClientRect(),
                line: parseFloat(getComputedStyle(tick).lineHeight),
              };
            });
            return (
              texts.length === 4 &&
              texts.every(
                ({ rect, line }, i) =>
                  rect.height < 1.5 * line &&
                  Math.abs(
                    rect.left +
                      rect.width / 2 -
                      (bar.left + ((i + 1) * bar.width) / 5),
                  ) < 1.5 &&
                  (i === 0 || rect.left - texts[i - 1].rect.right >= 4),
              )
            );
          })(),
        };
      });
      expect(layout).toEqual({
        inside: true,
        clearOfTools: true,
        compact: true,
        ticks: true,
      });
      if (width < 760) {
        // Opened over the legend, the Layers and analyses menu stays on top of it.
        await page.locator('#layers-toggle').click();
        const top = await page.evaluate(() => {
          const menu = document
            .getElementById('layers-menu')!
            .getBoundingClientRect();
          const box = document
            .querySelector('.route-legend')!
            .getBoundingClientRect();
          const left = Math.max(menu.left, box.left),
            right = Math.min(menu.right, box.right),
            top = Math.max(menu.top, box.top),
            bottom = Math.min(menu.bottom, box.bottom);
          if (right <= left || bottom <= top) return 'apart';
          const hit = document.elementFromPoint(
            (left + right) / 2,
            (top + bottom) / 2,
          );
          return hit?.closest('#layers-menu') ? 'menu' : 'legend';
        });
        expect(['menu', 'apart']).toContain(top);
      }
    });

test('climbs are listed, shaded in the chart and shown on the map', async ({
  page,
}) => {
  await setup(page, true);
  // Flat at 100 m, a 500 m climb between longitude 0.40 and 0.45 (about 9%),
  // then flat again: one climb near km 44.
  await page.route('**/v1/elevation?**', (r) => {
    const lons = new URL(r.request().url()).searchParams
      .get('longitude')!
      .split(',')
      .map(Number);
    const ele = (lon: number) =>
      100 + 500 * Math.min(1, Math.max(0, (lon - 0.4) / 0.05));
    return r.fulfill({ json: { elevation: lons.map(ele) } });
  });
  await date(page);
  await openTab(page, 'elevation');
  const climbs = page.locator('.climbs .climb');
  await expect(page.locator('.climbs-heading')).toHaveText('Climbs (1)');
  await expect(climbs).toHaveCount(1);
  // Position, length, gain, average and steepest grade, then passage time.
  await expect(climbs.first()).toHaveText(
    /^km\s4[45]\.\d · [56](\.\d)?\skm · \+(49\d|500)\sm · (9|8\.\d|9\.\d)% · max (9|1\d)(\.\d)?% · \d\d:\d\d( [AP]M)?Hardest$/,
  );
  await expect(page.locator('rect.elevation-climb')).toHaveCount(1);
  await expect.poll(() => overlayCount(page, 'rg-climb')).toBe(0);
  await climbs.first().click();
  await expect(climbs.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('rect.elevation-climb.selected')).toHaveCount(1);
  await expect.poll(() => overlayCount(page, 'rg-climb')).toBe(1);
  // The climb's summit is the route's highest point: one mark there, the
  // label below the route, so route point pins above it never cover it.
  await expect(page.locator('.climb-summit')).toHaveCount(0);
  const label = page.locator('.map-extreme.highest');
  await expect(label.locator('svg.icon-summit')).toHaveCount(1);
  // Measured in one frame against its own anchor, the route point, so the
  // map's zoom animation cannot skew it.
  const below = await label.evaluate(
    (chip) =>
      chip.getBoundingClientRect().top -
      chip.parentElement!.getBoundingClientRect().top,
  );
  expect(below).toBeGreaterThanOrEqual(10);
  // Units and language re-render without a new request.
  await chooseUnits(page, { distance: 'imperial' });
  await expect(climbs.first()).toContainText('mi 2');
  await setLanguage(page, 'pt-BR');
  await expect(page.locator('.climbs-heading')).toHaveText('Subidas (1)');
  await expect(climbs.first()).toContainText('máx');
  // The hardest climb: a summit icon on the row, its name for screen readers.
  await expect(climbs.first().locator('svg.climb-mark')).toHaveCount(1);
  await expect(climbs.first().locator('.sr-only')).toHaveText('Mais difícil');
  // Closing Elevation removes the highlight from the map.
  await page.locator('#elevation > summary').click();
  await expect.poll(() => overlayCount(page, 'rg-climb')).toBe(0);
});
test('a climb whose summit is not the highest point keeps its summit mark', async ({
  page,
}) => {
  await setup(page, true);
  // A climb to 400 m near longitude 0.2, back down, then the highest climb to
  // 900 m near 0.7.
  await page.route('**/v1/elevation?**', (r) => {
    const lons = new URL(r.request().url()).searchParams
      .get('longitude')!
      .split(',')
      .map(Number);
    const ramp = (lon: number, from: number, to: number) =>
      Math.min(1, Math.max(0, (lon - from) / (to - from)));
    const ele = (lon: number) =>
      100 +
      300 * ramp(lon, 0.15, 0.2) -
      300 * ramp(lon, 0.3, 0.35) +
      800 * ramp(lon, 0.6, 0.7);
    return r.fulfill({ json: { elevation: lons.map(ele) } });
  });
  await openTab(page, 'elevation');
  await expect(page.locator('.climbs .climb')).toHaveCount(2);
  await page.locator('.climbs .climb').first().click();
  await expect(page.locator('.climb-summit svg')).toHaveCount(1);
  await page.locator('.climbs .climb').nth(1).click();
  await expect(page.locator('.climb-summit')).toHaveCount(0);
  await expect(page.locator('.map-extreme.highest')).toHaveCount(1);
});
test('the highest and lowest points are marked on the map while Elevation is open', async ({
  page,
}) => {
  await setup(page, true);
  // Down to 40 m at longitude 0.2, up to 900 m at 0.7, then down to 300 m.
  await page.route('**/v1/elevation?**', (r) => {
    const lons = new URL(r.request().url()).searchParams
      .get('longitude')!
      .split(',')
      .map(Number);
    const ele = (lon: number) =>
      lon < 0.2
        ? 200 - 800 * lon
        : lon < 0.7
          ? 40 + 1720 * (lon - 0.2)
          : 900 - 2000 * (lon - 0.7);
    return r.fulfill({ json: { elevation: lons.map(ele) } });
  });
  await openTab(page, 'elevation');
  await expect(page.locator('#elevation-stats')).toContainText(
    /Min (4\d|5\d)\sm · Max (8[89]\d|900)\sm/,
  );
  const highest = page.locator('.map-extreme.highest');
  const lowest = page.locator('.map-extreme.lowest');
  await expect(highest).toHaveText(/^(8[89]\d|900)\sm$/);
  await expect(lowest).toHaveText(/^(4\d|5\d)\sm$/);
  await expect(highest.locator('svg.icon-summit')).toHaveCount(1);
  await expect(lowest.locator('svg.icon-summit')).toHaveCount(1);
  // At the right places along the route: the lowest west of the highest.
  const lowBox = (await lowest.boundingBox())!,
    highBox = (await highest.boundingBox())!;
  expect(lowBox.x).toBeLessThan(highBox.x);
  // Its route point dragged to the map's edge, a label slides inside the map
  // instead of being cut (#297).
  const mapBox = (await page.locator('#map').boundingBox())!;
  await page.mouse.move(lowBox.x + lowBox.width / 2, lowBox.y + 60);
  await page.mouse.down();
  await page.mouse.move(mapBox.x + 4, lowBox.y + 60, { steps: 8 });
  // Held still first: let go in motion, the map runs on and takes the point
  // out of it, where it has no label.
  await page.waitForTimeout(200);
  await page.mouse.up();
  // The new route waits its turn behind the road attributes the profile
  // asked for (routing queue), then its own profile.
  await expect
    .poll(async () => (await lowest.boundingBox())?.x ?? -Infinity, {
      timeout: 15000,
    })
    .toBeGreaterThanOrEqual(mapBox.x);
  await chooseUnits(page, { distance: 'imperial' });
  await expect(highest).toHaveText(/\sft$/);
  await page.locator('#elevation > summary').click();
  await expect(page.locator('.map-extreme')).toHaveCount(0);
});
for (const mobile of [false, true])
  test(`the point menu asks the elevation of one map point: ${mobile ? 'mobile' : 'desktop'}`, async ({
    browser,
  }) => {
    const context = await browser.newContext(
      mobile
        ? {
            viewport: { width: 320, height: 640 },
            hasTouch: true,
            isMobile: true,
          }
        : {},
    );
    const page = await context.newPage();
    await setup(page, true);
    const requests: URL[] = [];
    await page.route('**/v1/elevation?**', (r) => {
      const url = new URL(r.request().url());
      requests.push(url);
      const count = url.searchParams.get('latitude')!.split(',').length;
      return r.fulfill({ json: { elevation: Array(count).fill(812.4) } });
    });
    await setLanguage(page, 'pt-BR');
    if (mobile) {
      // The sheet closed shows the map; a long press opens the menu.
      if (await page.locator('#route-panel').isVisible())
        await closePanel(page);
      await holdMap(page, 160, 200);
    } else
      await page
        .locator('#map')
        .click({ button: 'right', position: { x: 210, y: 140 } });
    await page
      .locator('#point-menu')
      .getByRole('menuitem', { name: 'Elevação aqui' })
      .click();
    const popup = page.locator('.elevation-point');
    await expect(popup.locator('.elevation-point-value')).toHaveText(
      'Cerca de 812 m',
    );
    await expect(popup).toContainText('Elevação estimada pelo relevo.');
    // Exactly one request, for one point.
    expect(requests).toHaveLength(1);
    expect(requests[0].searchParams.get('latitude')!.split(',')).toHaveLength(
      1,
    );
    // The popup stays whole inside the map, its title on one line.
    const fit = await page.evaluate(() => {
      const map = document.getElementById('map')!.getBoundingClientRect();
      const box = document
        .querySelector('.elevation-point-popup')!
        .getBoundingClientRect();
      const title = document.querySelector('.elevation-point-header strong')!;
      return {
        inside:
          box.left >= map.left - 0.5 &&
          box.right <= map.right + 0.5 &&
          box.top >= map.top - 0.5,
        lines: Math.round(
          title.getBoundingClientRect().height /
            parseFloat(getComputedStyle(title).lineHeight || '20'),
        ),
      };
    });
    expect(fit.inside).toBe(true);
    expect(fit.lines).toBeLessThanOrEqual(1);
    // Units and language reformat without another request.
    await chooseUnits(page, { distance: 'imperial' });
    await expect(popup.locator('.elevation-point-value')).toHaveText(
      'Cerca de 2.665 ft',
    );
    await setLanguage(page, 'en-US');
    await expect(popup.locator('.elevation-point-value')).toHaveText(
      'About 2,665 ft',
    );
    expect(requests).toHaveLength(1);
    // A map tap closes the popup without placing a route point.
    const before = await page.locator('#location-0').inputValue();
    const map = (await page.locator('#map').boundingBox())!;
    if (mobile) await page.touchscreen.tap(map.x + 30, map.y + 330);
    else await page.mouse.click(map.x + 60, map.y + 300);
    await expect(popup).toHaveCount(0);
    expect(await page.locator('#location-0').inputValue()).toBe(before);
    await context.close();
  });
test('the point elevation popup closes by its button and reports missing data', async ({
  page,
}) => {
  await setup(page, true);
  await page.route('**/v1/elevation?**', (r) =>
    r.fulfill({ json: { elevation: [null] } }),
  );
  await page
    .locator('#map')
    .click({ button: 'right', position: { x: 210, y: 140 } });
  await page.getByRole('menuitem', { name: 'Elevation here' }).click();
  await expect(page.locator('.elevation-point-value')).toHaveText(
    'No elevation data here.',
  );
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.locator('.elevation-point')).toHaveCount(0);
});
test('a recalculated route waits to settle and reuses cached elevation', async ({
  page,
}) => {
  await setup(page, true);
  const requests: string[] = [];
  await page.route('**/v1/elevation?**', (r) => {
    requests.push(r.request().url());
    const count = new URL(r.request().url()).searchParams
      .get('longitude')!
      .split(',').length;
    return r.fulfill({ json: { elevation: Array(count).fill(80) } });
  });
  await openTab(page, 'elevation');
  await expect(page.locator('#elevation-stats')).toContainText('Min 80 m');
  const first = requests.length;
  expect(first).toBeGreaterThan(0);
  // Editing a point recalculates the route (the mock returns the same road):
  // the row waits for the route to settle, then every sample is cached.
  await openTab(page, 'points');
  await page.locator('#location-1').fill('0, 1.0000001');
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#elevation-status')).toHaveText(
    'Loading elevation…',
  );
  await expect(page.locator('#elevation-stats')).toContainText('Min 80 m', {
    timeout: 10000,
  });
  expect(requests).toHaveLength(first);
});
test('a usage limit counts down, retries once by itself, then offers the button', async ({
  page,
}) => {
  // The countdowns' seconds pass on the page clock, not in real time.
  await page.clock.install();
  await setup(page, true);
  let refusals = 2;
  const requests: string[] = [];
  await page.route('**/v1/elevation?**', async (r) => {
    requests.push(r.request().url());
    // The first refusal starts the countdown: it waits for the test's clock.
    if (requests.length === 1) await pauseClock(page);
    if (refusals-- > 0)
      // Exposed, as a cross-origin script can only read exposed headers.
      return r.fulfill({
        status: 429,
        headers: {
          'Retry-After': '2',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Expose-Headers': 'Retry-After',
        },
      });
    const count = new URL(r.request().url()).searchParams
      .get('longitude')!
      .split(',').length;
    return r.fulfill({ json: { elevation: Array(count).fill(70) } });
  });
  await openTab(page, 'elevation');
  const status = page.locator('#elevation-status');
  // A live countdown and no button while waiting.
  await expect(status).toHaveText(
    'Elevation usage limit reached. Try again in 2s.',
  );
  await expect(page.locator('#elevation-retry')).toBeHidden();
  await page.clock.runFor(1000);
  await expect(status).toHaveText(
    'Elevation usage limit reached. Try again in 1s.',
  );
  // Both seconds checked: time runs again, for the retry's queue too.
  await page.clock.resume();
  // It retried once on its own, was refused again, counted down again and
  // only then offers the button: two requests, no third attempt.
  await page.clock.runFor(1000);
  await expect.poll(() => requests.length).toBe(2);
  await page.clock.runFor(2000);
  await expect(page.locator('#elevation-retry')).toBeVisible();
  await expect(status).toHaveText('Elevation usage limit reached.');
  expect(requests).toHaveLength(2);
  await page.clock.runFor(2500);
  // Long enough for a third request, if one were sent, to reach the mock.
  await page.waitForTimeout(300);
  expect(requests).toHaveLength(2);
  await page.locator('#elevation-retry').click();
  await expect(page.locator('#elevation-stats')).toContainText('Min 70 m');
  await setLanguage(page, 'pt-BR');
  await expect(page.locator('#elevation-stats')).toContainText('Mín 70 m');
});
test('a flat route has no climbs', async ({ page }) => {
  await setup(page, true);
  await page.route('**/v1/elevation?**', (r) => {
    const count = new URL(r.request().url()).searchParams
      .get('longitude')!
      .split(',').length;
    return r.fulfill({ json: { elevation: Array(count).fill(50) } });
  });
  await openTab(page, 'elevation');
  await expect(page.locator('.climbs')).toHaveText(
    'No significant climbs on this route.',
  );
});
test('recorded GPX elevations need no request', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/v1/elevation')) requests.push(r.url());
  });
  await setup(page);
  const track = Array.from(
    { length: 11 },
    (_, i) =>
      `<trkpt lat="0" lon="${i * 0.01}"><ele>${100 + i * 10}</ele></trkpt>`,
  ).join('');
  await page.locator('#import').setInputFiles({
    name: 'climb.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(`<gpx><trk><trkseg>${track}</trkseg></trk></gpx>`),
  });
  await expect(page.locator('#download')).toBeEnabled();
  await openTab(page, 'elevation');
  await expect(page.locator('#elevation-stats')).toContainText(
    'Min 100 m · Max 200 m',
  );
  await expect(page.locator('#elevation-stats')).toContainText(
    'Recorded in the imported file.',
  );
  // The summary's Ascent shows it at once (#302): it costs nothing.
  await expect(page.locator('#summary-ascent')).toHaveText('100 m');
  expect(requests).toHaveLength(0);
});
test('the summary asks for the ascent only on a tap, then keeps showing it (#302)', async ({
  page,
}) => {
  const requests: string[] = [];
  await setup(page, true);
  await page.route('**/v1/elevation?**', (r) => {
    requests.push(r.request().url());
    const lons = new URL(r.request().url()).searchParams
      .get('longitude')!
      .split(',')
      .map(Number);
    return r.fulfill({
      json: { elevation: lons.map((lon) => 100 + 400 * lon) },
    });
  });
  const ascent = page.locator('#summary-ascent');
  await expect(
    ascent.getByRole('button', { name: 'Show ascent' }),
  ).toBeVisible();
  await page.waitForTimeout(2500);
  expect(requests).toHaveLength(0);
  await ascent.getByRole('button', { name: 'Show ascent' }).click();
  await expect(ascent).toHaveText(/^4\d\d\sm$/);
  expect(requests.length).toBeGreaterThan(0);
  // In miles and feet, without asking again.
  const asked = requests.length;
  await chooseUnits(page, { distance: 'imperial' });
  await expect(ascent).toHaveText(/\sft$/);
  expect(requests).toHaveLength(asked);
  await setLanguage(page, 'pt-BR');
  await expect(
    page.locator('#summary dt').filter({ hasText: 'Subida' }),
  ).toBeVisible();
});
test('Trip options folds into its values once the route shows (#303, #38)', async ({
  page,
}) => {
  await setup(page, true);
  const options = page.locator('#trip-options');
  await expect(options).not.toHaveAttribute('open', '');
  // The road options on a line of their own.
  const lines = page.locator('#trip-line > span');
  await expect(lines).toHaveText([
    'No departure · 60 km/h, no stops',
    'Main roads · Avoid unpaved',
  ]);
  await setLanguage(page, 'pt-BR');
  await expect(lines).toHaveText([
    'Sem partida · 60 km/h, sem paradas',
    'Vias principais · Evitar sem asfalto',
  ]);
  // Opened by the user, it stays open.
  await options.locator('summary').click();
  await expect(page.locator('#departure')).toBeVisible();
  await expect(page.locator('#trip-line')).toBeHidden();
});
test('no date or invalid dates never request weather', async ({ page }) => {
  await setup(page);
  let calls = 0;
  page.on('request', (r) => {
    if (r.url().includes('/v1/forecast?')) calls++;
  });
  for (const [value, message] of [
    ['2026-08-08T10:00', '90 days'],
    ['2026-11-24T10:00', '16-day'],
  ]) {
    await date(page, value);
    await expect(page.locator('#departure-error')).toContainText(message);
    await expect(page.locator('#departure')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  }
  await date(page, '');
  await page.locator('#route-name').fill('No weather');
  await saveRoute(page);
  await expectSaved(page, { routes: 1 });
  expect(calls).toBe(0);
});
for (const failure of ['429', 'network', 'invalid', 'timeout'])
  test(`automatic weather ${failure}, manual retry and usable download`, async ({
    page,
  }) => {
    await setup(page);
    await page.clock.install({ time: new Date('2026-11-07T10:00:00Z') });
    let calls = 0;
    await page.route('**/v1/forecast?**', async (r) => {
      calls++;
      if (calls > 1)
        return r.fulfill({ json: weatherResponse(new URL(r.request().url())) });
      if (failure === 'network') return r.abort();
      if (failure === 'timeout') return;
      // The countdown starts with this answer: it waits for the test's clock.
      if (failure === '429') await pauseClock(page);
      return r.fulfill(
        failure === '429' ? { status: 429 } : { json: { broken: true } },
      );
    });
    await date(page);
    await expect.poll(() => calls).toBe(1);
    if (failure === 'timeout') await page.clock.fastForward(21000);
    await expect(page.locator('#weather-status')).toContainText(
      failure === '429'
        ? 'limit'
        : failure === 'network'
          ? 'network'
          : failure === 'timeout'
            ? 'timed out'
            : 'invalid',
    );
    await expect(page.locator('#download')).toBeEnabled();
    expect(calls).toBe(1);
    if (failure === '429') {
      // Usage limit: a countdown (60 s without Retry-After), no button, then
      // one retry on its own.
      await expect(page.locator('#weather-status')).toHaveText(
        'Weather usage limit reached. Try again in 60s.',
      );
      await expect(page.locator('#weather-retry')).toBeHidden();
      // Checked at its first second: time runs again, as before the limit.
      await page.clock.resume();
      for (let i = 0; i < 61; i++) await page.clock.runFor(1000);
      await page.clock.fastForward(6500);
      await fetchWeather(page);
      expect(calls).toBe(2);
      return;
    }
    await page.locator('#weather-retry').click();
    // Pass only the 6 s weather queue spacing: advancing past the retry's 20 s
    // request deadline would race the mocked response and time it out again.
    await page.clock.fastForward(6500);
    await fetchWeather(page);
    expect(calls).toBe(2);
  });
test('selected speeds recalculate weather locally and support slow/fast travel and miles', async ({
  page,
}) => {
  await setup(page, false, null);
  // Nothing stored yet: the 20 km/h default, also for an imported GPX.
  await expect(page.locator('#trip-line')).toContainText('20 km/h, no stops');
  await date(page);
  await fetchWeather(page);
  let calls = 0;
  page.on('request', (r) => {
    if (r.url().includes('/v1/forecast?')) calls++;
  });
  const before = await page
    .locator('.weather-marker')
    .last()
    .getAttribute('aria-label');
  await setSpeed(page, 30);
  await expect(page.locator('#trip-line')).toContainText('30 km/h, no stops');
  await expect(page.locator('.weather-marker').last()).not.toHaveAttribute(
    'aria-label',
    before!,
  );
  await setSpeed(page, 5);
  await expect(page.locator('#weather-status')).toContainText('exceed');
  await expect(page.locator('#weather-retry')).toBeVisible();
  await setSpeed(page, 120);
  await expect(page.locator('#trip-line')).toContainText('120 km/h');
  await expect(page.locator('#weather-result')).toBeVisible();
  await chooseUnits(page, { distance: 'imperial' });
  await expect(page.locator('#trip-line')).toContainText('75 mph');
  expect(calls).toBe(0);
});
test('changed departure refreshes automatically and obsolete responses cannot restore old weather', async ({
  page,
}) => {
  await setup(page);
  await date(page);
  await fetchWeather(page);
  await page.clock.install({ time: new Date('2026-11-07T10:00:00Z') });
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  let started = false;
  await page.route('**/v1/forecast?**', async (r) => {
    started = true;
    await pending;
    await r.fulfill({ json: weatherResponse(new URL(r.request().url())) });
  });
  await date(page, '2026-11-09T10:00');
  await expect(page.locator('.weather-marker')).toHaveCount(0);
  await page.clock.fastForward(61000);
  await expect.poll(() => started).toBe(true);
  await date(page, '');
  release();
  await expect(page.locator('#weather-result')).toBeHidden();
  await expect(page.locator('.weather-marker')).toHaveCount(0);
});
test('departure persists but forecasts and samples do not; reload refreshes; GPX bytes are unchanged', async ({
  page,
}) => {
  await setup(page);
  const download = async () => {
    const [d] = await Promise.all([
      page.waitForEvent('download'),
      exportAs(page, 'download'),
    ]);
    return readFile(await d.path(), 'utf8');
  };
  const original = await download();
  await date(page);
  await fetchWeather(page);
  expect(await download()).toBe(original);
  const state = decodeState(new URL(page.url()).hash);
  expect(state.departure).toBe('2026-11-08T10:00:00.000Z');
  expect(Object.keys(state).sort()).toEqual(
    [...Object.keys(defaults()), 'departure', 'language'].sort(),
  );
  await page.locator('#route-name').fill('Weather saved');
  await saveRoute(page);
  await expectSaved(page, { routes: 1 });
  const stored = {
    ...(await page.evaluate(() => ({
      local: { ...localStorage },
      session: { ...sessionStorage },
    }))),
    rows: (await libraryEntry(page, 'routes')) as { state: typeof state }[],
  };
  for (const word of [
    'temperature',
    'precipitation',
    'windDirection',
    'wind_direction_10m',
    'bearing',
    '0.500',
  ])
    expect(JSON.stringify(stored)).not.toContain(word);
  expect(stored.rows[0].state).toEqual({
    ...state,
    name: 'Weather saved',
  });
  await page.reload();
  await expect(page.locator('#departure')).toHaveValue('2026-11-08T10:00');
  await openTab(page, 'weather-section');
  await fetchWeather(page);
  await page.goto(`${base}plan`);
  await openSavedRoutes(page);
  await page
    .getByRole('button', {
      name: 'Open saved route: Weather saved',
      exact: true,
    })
    .click();
  await openTab(page, 'weather-section');
  await fetchWeather(page);
});
test.describe('device timezone', () => {
  test.use({ timezoneId: 'America/Sao_Paulo' });
  test('local input sends UTC while retaining local display', async ({
    page,
  }) => {
    await setup(page);
    const request = page.waitForRequest('**/v1/forecast?**');
    await date(page);
    await fetchWeather(page);
    expect(decodeState(new URL(page.url()).hash).departure).toBe(
      '2026-11-08T13:00:00.000Z',
    );
    const url = new URL((await request).url());
    expect(url.searchParams.get('start_hour')).toBe('2026-11-08T12:00');
    await expect(page.locator('.weather-marker').first()).toHaveAttribute(
      'aria-label',
      /10:00/,
    );
  });
});
for (const width of [320, 360, 390, 430])
  for (const language of ['en-US', 'pt-BR'])
    test(`weather stays within the mobile panel at ${width}px in ${language}, including long names`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
      await page.emulateMedia({ colorScheme: 'dark' });
      await setup(page, true, 60, true);
      await setLanguage(page, language);
      await date(page);
      await fetchWeather(page);
      const overflow = await page.evaluate(() => {
        const panel = document.getElementById('route-panel')!;
        const box = panel.getBoundingClientRect();
        return {
          page: document.documentElement.scrollWidth > innerWidth,
          panel: panel.scrollWidth > panel.clientWidth,
          escaped: [
            ...document.querySelectorAll(
              '#weather-section input,#weather-section p,.weather-card,.weather-card-header,.weather-card-conditions,.weather-card-wind',
            ),
          ]
            .filter((el) => {
              const b = el.getBoundingClientRect();
              return b.left < box.left || b.right > box.right;
            })
            .map((el) => el.id),
        };
      });
      expect(overflow).toEqual({ page: false, panel: false, escaped: [] });
      // Clustered markers are hidden at this zoom; take one on the map.
      const marker = page
        .locator('.weather-marker:not(.weather-marker-clustered)')
        .last();
      await marker.focus();
      await expect(marker).toBeFocused();
      await expect(marker).not.toHaveAttribute('aria-label', /BBBBB/);
    });

for (const language of ['en-US', 'pt-BR'])
  test(`weather card values use the ${language} number format and show one topic per line at 320px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await setup(page);
    await page.route('**/v1/forecast?**', (route) => {
      const rows = weatherResponse(new URL(route.request().url()));
      for (const { hourly } of rows) {
        hourly.temperature_2m.fill(24.1);
        hourly.precipitation.fill(0.2);
        hourly.precipitation_probability.fill(13);
        hourly.weather_code.fill(1);
      }
      return route.fulfill({ json: rows });
    });
    await setLanguage(page, language);
    await date(page);
    await fetchWeather(page);
    const card = page.locator('.weather-card').first();
    const pt = language === 'pt-BR';
    await expect(card.locator('.weather-card-conditions')).toHaveText(
      pt ? 'Predominantemente limpo' : 'Mainly clear',
    );
    await expect(card.locator('.weather-card-temperature')).toHaveText(
      pt ? '24,1 °C' : '24.1 °C',
    );
    await expect(card.locator('.weather-card-rain')).toHaveText(
      pt ? '13% · 0,2 mm' : '13% · 0.2 mm',
    );
    await expect(
      card.locator('.weather-card-temperature .icon-thermometer'),
    ).toHaveCount(1);
    await expect(card.locator('.weather-card-rain .icon-droplet')).toHaveCount(
      1,
    );
    // Three lines (#215): when and where; sky, temperature and rain; wind
    // and UV. A line breaks only between whole topics: at 320 px the sky
    // line may take two, never more, and no topic wraps inside.
    const lines = await card.evaluate((element) => {
      const count = (e: Element) =>
        Math.round(
          e.getBoundingClientRect().height /
            parseFloat(getComputedStyle(e).lineHeight),
        );
      return {
        lines: [...element.querySelectorAll('.weather-card-line')].map(count),
        topics: [...element.querySelectorAll('.weather-card-line > *')].map(
          count,
        ),
      };
    });
    expect(lines.lines).toHaveLength(3);
    expect(Math.max(...lines.lines)).toBeLessThanOrEqual(2);
    expect(new Set(lines.topics)).toEqual(new Set([1]));
    await expect(card).toHaveAttribute(
      'aria-label',
      pt
        ? /Predominantemente limpo · 24,1\s°C · Chuva 13% · 0,2\smm/
        : /Mainly clear · 24.1\s°C · Rain 13% · 0.2\smm/,
    );
  });

test.describe('phone page height', () => {
  test.use({
    viewport: { width: 390, height: 664 },
    isMobile: true,
    hasTouch: true,
  });
  test('selecting a weather marker never scrolls the page off screen', async ({
    page,
  }) => {
    await setup(page, true);
    await date(page);
    await fetchWeather(page);
    const page_ = () =>
      page.evaluate(() => ({
        scrollY: Math.round(scrollY),
        height: document.documentElement.scrollHeight,
        screen: innerHeight,
      }));
    // Nothing inside the panel (hidden status, screen-reader text) may make
    // the page taller than the screen; otherwise revealing a card scrolls it.
    expect(await page_()).toEqual({ scrollY: 0, height: 664, screen: 664 });
    // A marker on the map (clustered ones are hidden), and the card it opens.
    const marker = page
      .locator('.weather-marker:not(.weather-marker-clustered)')
      .last();
    const card = await marker.getAttribute('aria-controls');
    await marker.click();
    await expect(page.locator(`#${card}`)).toHaveAttribute(
      'aria-current',
      'true',
    );
    await page.waitForTimeout(600); // Smooth scrolling of the panel.
    expect(await page_()).toEqual({ scrollY: 0, height: 664, screen: 664 });
    expect((await page.locator('header').boundingBox())!.y).toBeGreaterThan(0);
  });
});

test('weather icons can be hidden from the map, keeping the cards and the forecast', async ({
  page,
}) => {
  await setup(page, true);
  let calls = 0;
  page.on('request', (r) => {
    if (r.url().includes('/v1/forecast?')) calls++;
  });
  await date(page);
  await fetchWeather(page);
  const cards = await page.locator('.weather-card').count();
  await expect(page.locator('.weather-marker').first()).toBeVisible();
  const before = calls;
  await page.locator('#layers-toggle').click();
  const toggle = page.locator('#marks-weather');
  await expect(toggle).toBeChecked();
  await expect(page.locator('label:has(#marks-weather)')).toHaveText(
    'Weather on the map',
  );
  await toggle.uncheck();
  await expect(page.locator('.weather-marker').first()).toBeHidden();
  await expect(page.locator('.weather-card')).toHaveCount(cards);
  expect(calls).toBe(before);
  // A device preference: kept across reloads, never in the link.
  expect(new URL(page.url()).hash).not.toMatch(/weather/);
  await page.reload();
  await expect(page.locator('#download')).toBeEnabled();
  await openTab(page, 'weather-section');
  await fetchWeather(page);
  await expect(page.locator('.weather-card')).toHaveCount(cards);
  await expect(page.locator('.weather-marker').first()).toBeHidden();
  await setLanguage(page, 'pt-BR');
  await page.locator('#layers-toggle').click();
  await expect(page.locator('label:has(#marks-weather)')).toHaveText(
    'Clima no mapa',
  );
  await page.locator('#marks-weather').check();
  await expect(page.locator('.weather-marker').first()).toBeVisible();
});

test('a sharp bend gets its own weather sample with the wind relation of the new direction', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-07T10:00:00Z'));
  await page.addInitScript(() => localStorage.setItem('auto-departure', 'off'));
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  let calls = 0;
  await page.route('**/v1/forecast?**', (r) => {
    calls++;
    const rows = weatherResponse(new URL(r.request().url()));
    // Wind from the north everywhere.
    for (const { hourly } of rows) hourly.wind_direction_10m.fill(0);
    return r.fulfill({ json: rows });
  });
  // 8 km east, then 25 km north: the corner is far from the leg's middle.
  await page.route('**/route/v1/driving/**', (r) =>
    r.fulfill({
      json: {
        code: 'Ok',
        waypoints: [
          { location: [0, 0], distance: 0 },
          { location: [0.072, 0.225], distance: 0 },
        ],
        routes: [
          {
            distance: 33000,
            duration: 2000,
            geometry: {
              coordinates: [
                [0, 0],
                [0.072, 0],
                [0.072, 0.225],
              ],
            },
            legs: [],
          },
        ],
      },
    }),
  );
  const state = { ...defaults(), language: 'en' as const };
  state.points = [
    { name: 'Start', coord: [0, 0] },
    { name: 'Destination', coord: [0.225, 0.072] },
  ];
  await page.goto(base + encodeState(state));
  await expect(page.locator('#download')).toBeEnabled();
  await openTab(page, 'weather-section');
  await date(page);
  await fetchWeather(page);
  const wind = page.locator('.weather-card-wind');
  // Heading east the north wind is a crosswind; past the corner, a headwind.
  await expect(wind.first()).toContainText('Moderate crosswind');
  const corner = page.locator('.weather-card').filter({
    has: page.locator('.weather-card-place', { hasText: '8.1 km' }),
  });
  await expect(corner).toHaveCount(1);
  await expect(corner.locator('.weather-card-wind')).toContainText(
    'Moderate headwind',
  );
  expect(calls).toBe(1);
});

test('consecutive samples with equivalent weather share one card and one marker', async ({
  page,
}) => {
  // 111 km at 5 km/h: samples about every 9.3 km between start and destination.
  await setup(page, true, 5);
  let calls = 0;
  await page.route('**/v1/forecast?**', (route) => {
    calls++;
    const rows = weatherResponse(new URL(route.request().url()));
    rows.forEach(({ hourly }, i) => {
      hourly.temperature_2m.fill(22 + (i % 3) * 0.5);
      hourly.precipitation.fill(0);
      hourly.precipitation_probability.fill(10);
      hourly.weather_code.fill(0);
      hourly.wind_gusts_10m.fill(10);
    });
    return route.fulfill({ json: rows });
  });
  await date(page);
  await fetchWeather(page);
  const cards = page.locator('.weather-card');
  // Start and destination keep their own cards; the stretch between merges.
  await expect(cards).toHaveCount(3);
  // Every route point has a card, so no "sampled at N of M stops" note.
  await expect(page.locator('#weather-section')).not.toContainText(
    'Weather sampled at',
  );
  await expect(page.locator('.weather-marker')).toHaveCount(3);
  const merged = cards.nth(1);
  await expect(merged.locator('.weather-card-place')).toContainText(
    '9.3–101.9 km',
  );
  // From the first to the last hour of the stretch, ending the next day:
  // the end time with its day offset. The day is the departure's, so the
  // card leaves the date to its accessible name (#215).
  await expect(merged.locator('.weather-card-header strong')).toHaveText(
    /^\d{2}:\d{2} [AP]M–\d{2}:\d{2} [AP]M \(\+1\)$/,
  );
  // The card after it starts on the next day, so it shows the date.
  await expect(cards.nth(2).locator('.weather-card-header strong')).toHaveText(
    /^Nov 9 · \d{2}:\d{2} [AP]M$/,
  );
  await expect(merged).toHaveAttribute(
    'aria-label',
    /^\d{2}:\d{2} [AP]M–\d{2}:\d{2} [AP]M \(\+1\) .*Nov 8/,
  );
  await expect(merged.locator('.weather-card-temperature')).toHaveText(
    '22–23 °C',
  );
  await expect(merged).toHaveAttribute('aria-label', /9\.3–101\.9\skm/);
  await page.locator('.weather-marker').nth(1).click();
  await expect(merged).toHaveAttribute('aria-current', 'true');
  await setLanguage(page, 'pt-BR');
  await expect(merged.locator('.weather-card-place')).toContainText(
    '9,3–101,9 km',
  );
  await expect(merged.locator('.weather-card-rain')).toHaveText('10% · 0 mm');
  // Merging only changes the presentation: still one weather request.
  expect(calls).toBe(1);
});

test('one more request samples where the alerts change, and none where they do not (#65)', async ({
  page,
}) => {
  // 111 km at 60 km/h: samples every 20 km, at about 0°, 0.2°, … 1° east.
  await setup(page, true);
  const asked: number[][] = [];
  let wetFrom = 0.5;
  await page.route('**/v1/forecast?**', (route) => {
    const url = new URL(route.request().url());
    const lons = url.searchParams.get('longitude')!.split(',').map(Number);
    asked.push(lons);
    const rows = weatherResponse(url);
    // Dry and calm up to `wetFrom`, heavy rain after it.
    rows.forEach(({ hourly }, i) => {
      const wet = lons[i] >= wetFrom;
      hourly.temperature_2m.fill(22);
      hourly.precipitation.fill(wet ? 12 : 0);
      hourly.precipitation_probability.fill(wet ? 80 : 10);
      hourly.weather_code.fill(wet ? 65 : 0);
      hourly.wind_gusts_10m.fill(10);
    });
    return route.fulfill({ json: rows });
  });
  await date(page);
  await fetchWeather(page);
  await expect.poll(() => asked.length, { timeout: 15_000 }).toBe(2);
  // The second request asks only between the two samples around the change,
  // every 2.5 km or more.
  const first = asked[0].sort((a, b) => a - b);
  const below = first.filter((lon) => lon < wetFrom).at(-1)!,
    above = first.find((lon) => lon >= wetFrom)!;
  expect(asked[1].length).toBeGreaterThan(0);
  expect(asked[1].length).toBeLessThanOrEqual(20);
  for (const lon of asked[1]) {
    expect(lon).toBeGreaterThan(below);
    expect(lon).toBeLessThan(above);
  }
  // The cards now place the start of the rain within a few kilometres.
  await expect(page.locator('.weather-card .weather-card-place')).toContainText(
    [/km/],
  );
  const places = await page
    .locator('.weather-card')
    .evaluateAll((cards) =>
      cards.map((c) => [
        c.querySelector('.weather-card-place')?.textContent ?? '',
        c.textContent?.includes('Heavy rain') ?? false,
      ]),
    );
  const firstWet = places.findIndex(([, wet]) => wet);
  const km = (text: string) =>
    Number(/([\d.]+)(?:–[\d.]+)?\s*km/.exec(text)![1]);
  const step = (above - below) * 111.2;
  expect(km(places[firstWet][0] as string) - wetFrom * 111.2).toBeLessThan(
    step / 2,
  );
  // The same alerts all along: no second request.
  wetFrom = 2;
  asked.length = 0;
  await date(page, '2026-11-09T10:00');
  await expect.poll(() => asked.length, { timeout: 15_000 }).toBe(1);
  await page.waitForTimeout(7000);
  expect(asked).toHaveLength(1);
});

for (const width of [320, 360, 390, 430])
  for (const language of ['en-US', 'pt-BR'] as const)
    test(`weather card lines stay whole at ${width}px in ${language}, with the alert tab clear of them`, async ({
      page,
    }) => {
      // Worst case: slow travel past midnight on a two-digit day, out and
      // back (Outbound/Return labels), uniform weather merging into ranges.
      await page.setViewportSize({ width, height: 844 });
      await page.clock.setFixedTime(new Date('2026-11-17T10:00:00Z'));
      await page.addInitScript(() => {
        localStorage.setItem('auto-departure', 'off');
        localStorage.setItem('average-speed', '5');
      });
      await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
      await page.route('**/v1/forecast?**', (r) => {
        const rows = weatherResponse(new URL(r.request().url()));
        for (const { hourly } of rows) {
          hourly.temperature_2m.fill(22);
          hourly.precipitation.fill(0);
          hourly.precipitation_probability.fill(10);
          hourly.weather_code.fill(0);
          hourly.wind_gusts_10m.fill(10);
        }
        return r.fulfill({ json: rows });
      });
      await page.route('**/route/v1/driving/**', (r) =>
        r.fulfill({
          json: {
            code: 'Ok',
            waypoints: [
              { location: [0, 0], distance: 0 },
              { location: [0.5, 0], distance: 0 },
              { location: [0, 0], distance: 0 },
            ],
            routes: [
              {
                distance: 111195,
                duration: 7200,
                geometry: {
                  coordinates: [
                    [0, 0],
                    [0.5, 0],
                    [0, 0],
                  ],
                },
                legs: [],
              },
            ],
          },
        }),
      );
      const state = { ...defaults(), language: shortCode(language)! };
      state.points = [
        { name: 'Start', coord: [0, 0] },
        { name: 'Turn', coord: [0, 0.5] },
        { name: 'Destination', coord: [0, 0] },
      ];
      await page.goto(base + encodeState(state));
      await expect(page.locator('#download')).toBeEnabled();
      await openTab(page, 'weather-section');
      await date(page, '2026-11-18T22:00');
      await fetchWeather(page);
      await expect(
        page.locator('.weather-card-header strong').nth(1),
      ).toHaveText(/\(\+1\)$/);
      const problems = await page
        .locator('.weather-card')
        .evaluateAll((cards) =>
          cards.flatMap((card) => {
            const heading = card.querySelector<HTMLElement>(
              '.weather-card-header strong',
            )!;
            const place = card.querySelector<HTMLElement>(
              '.weather-card-place',
            )!;
            const tab = card
              .querySelector('.weather-card-severity')
              ?.getBoundingClientRect();
            const box = heading.getBoundingClientRect();
            const oneLine = (element: HTMLElement) =>
              element.getBoundingClientRect().height <
              1.5 * parseFloat(getComputedStyle(element).lineHeight);
            const issues: string[] = [];
            if (
              heading.scrollWidth > heading.clientWidth + 1 ||
              box.right > card.getBoundingClientRect().right
            )
              issues.push(`overflow: ${heading.textContent}`);
            if (!oneLine(heading)) issues.push(`wrap: ${heading.textContent}`);
            if (!oneLine(place)) issues.push(`wrap: ${place.textContent}`);
            if (tab && tab.bottom > box.top + 1)
              issues.push(`tab over: ${heading.textContent}`);
            return issues;
          }),
        );
      expect(problems).toEqual([]);
    });

test('a road used both ways labels outbound and return, with both markers visible', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-07T10:00:00Z'));
  await page.addInitScript(() => localStorage.setItem('auto-departure', 'off'));
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  let calls = 0;
  await page.route('**/v1/forecast?**', (r) => {
    calls++;
    return r.fulfill({ json: weatherResponse(new URL(r.request().url())) });
  });
  // East along the equator to 1°, then back west on the same road.
  await page.route('**/route/v1/driving/**', (r) =>
    r.fulfill({
      json: {
        code: 'Ok',
        waypoints: [
          { location: [0, 0], distance: 0 },
          { location: [1, 0], distance: 0 },
          { location: [0, 0], distance: 0 },
        ],
        routes: [
          {
            distance: 222390,
            duration: 14400,
            geometry: {
              coordinates: [
                [0, 0],
                [1, 0],
                [0, 0],
              ],
            },
            legs: [],
          },
        ],
      },
    }),
  );
  const state = { ...defaults(), language: 'en' as const };
  state.points = [
    { name: 'Start', coord: [0, 0] },
    { name: 'Turn', coord: [0, 1] },
    { name: 'Destination', coord: [0, 0] },
  ];
  await page.goto(base + encodeState(state));
  await expect(page.locator('#download')).toBeEnabled();
  await openTab(page, 'weather-section');
  await date(page);
  await fetchWeather(page);
  const cards = page.locator('.weather-card');
  const first = cards.first(),
    last = cards.last();
  await expect(first.locator('.weather-card-place')).toContainText(
    '0 km · Outbound',
  );
  await expect(last.locator('.weather-card-place')).toContainText('Return');
  // Wind from the east: against the outbound pass, behind the return.
  await expect(first.locator('.weather-card-wind')).toContainText(
    'Moderate headwind',
  );
  await expect(last.locator('.weather-card-wind')).toContainText(
    'Moderate tailwind',
  );
  await expect(last).toHaveAttribute('aria-label', /Return/);
  // Start and destination share a place; their markers sit side by side.
  const markers = page.locator('.weather-marker');
  const start = markers.first(),
    end = markers.last();
  await expect(start).not.toHaveClass(/weather-marker-return/);
  await expect(end).toHaveClass(/weather-marker-return/);
  const a = (await start.boundingBox())!,
    b = (await end.boundingBox())!;
  // The return stands to the left, over the pin the two points share where
  // the panel is beside it, and neither hides the other.
  expect(b.x + b.width / 2).toBeLessThan(a.x + a.width / 2);
  expect(await hiddenMarks(page)).toEqual([]);
  await end.click();
  await expect(last).toHaveAttribute('aria-current', 'true');
  await start.click();
  await expect(first).toHaveAttribute('aria-current', 'true');
  await setLanguage(page, 'pt-BR');
  await expect(first.locator('.weather-card-place')).toContainText('Ida');
  await expect(last.locator('.weather-card-place')).toContainText('Volta');
  // Labels come from the route itself: no extra weather request.
  expect(calls).toBe(1);
});

test('temperature units switch the weather card to °F and inches without another request', async ({
  page,
}) => {
  await setup(page);
  let calls = 0;
  await page.route('**/v1/forecast?**', (route) => {
    calls++;
    const rows = weatherResponse(new URL(route.request().url()));
    for (const { hourly } of rows) {
      hourly.temperature_2m.fill(24.1);
      hourly.precipitation.fill(12.7);
      hourly.precipitation_probability.fill(13);
    }
    return route.fulfill({ json: rows });
  });
  await date(page);
  await fetchWeather(page);
  const card = page.locator('.weather-card').first();
  await expect(card.locator('.weather-card-temperature')).toHaveText('24.1 °C');
  await expect(card.locator('.weather-card-rain')).toHaveText('13% · 12.7 mm');
  const requests = calls;
  await chooseUnits(page, { temperature: 'fahrenheit' });
  await expect(card.locator('.weather-card-temperature')).toHaveText('75.4 °F');
  await expect(card.locator('.weather-card-rain')).toHaveText('13% · 0.5 in');
  // Distance units are a separate choice.
  await expect(card.locator('.weather-card-place')).toContainText('km');
  await setLanguage(page, 'pt-BR');
  await expect(card.locator('.weather-card-rain')).toHaveText('13% · 0,5 in');
  await expect(card).toHaveAttribute('aria-label', /Chuva 13% · 0,5\sin/);
  expect(calls).toBe(requests);
});

test('a UV alert shows on the UV line as the range up to the worst hour of its window', async ({
  page,
}) => {
  await setup(page);
  await page.route('**/v1/forecast?**', (route) => {
    const rows = weatherResponse(new URL(route.request().url()));
    for (const { hourly } of rows) {
      hourly.precipitation.fill(0);
      hourly.precipitation_probability.fill(0);
      hourly.weather_code.fill(0);
      hourly.wind_gusts_10m.fill(10);
      // UV 7 at the departure hour, 8 within the hour after it.
      hourly.uv_index = hourly.time.map((time) =>
        new Date(time * 1000).getUTCHours() === 10 ? 7 : 8,
      );
    }
    return route.fulfill({ json: rows });
  });
  await date(page);
  await fetchWeather(page);
  const card = page.locator('.weather-card').first();
  await expect(card.locator('.weather-card-severity')).toHaveText(
    'Very high UV',
  );
  const uv = card.locator('.weather-card-uv');
  await expect(uv).toHaveText('UV 7–8 · Very high');
  await expect(uv.locator('.icon-alert')).toHaveCount(1);
  // One UV line: the alert is not repeated as a separate warning.
  await expect(card.locator('.weather-card-risks')).toHaveCount(0);
  await expect(card).toHaveAttribute('aria-label', /UV 7–8 · Very high/);
  await setLanguage(page, 'pt-BR');
  await expect(uv).toHaveText('UV 7–8 · muito alto');
});

for (const [severity, color] of [
  [0, 'rgb(245, 247, 249)'],
  [1, 'rgb(255, 248, 221)'],
  [2, 'rgb(255, 240, 223)'],
  [3, 'rgb(255, 240, 240)'],
] as const) {
  test(`one consolidated weather card per point, with alert level ${severity} and matching color`, async ({
    page,
  }) => {
    await setup(page);
    await page.route('**/v1/forecast?**', (route) => {
      const rows = weatherResponse(new URL(route.request().url()));
      for (const [location, row] of rows.entries()) {
        const values = row.hourly;
        values.temperature_2m.fill(location % 2 ? 23 : 20);
        values.precipitation_probability.fill(severity === 1 ? 80 : 0);
        values.precipitation.fill(severity === 3 ? 12 : severity === 1 ? 2 : 0);
        values.weather_code.fill(severity === 3 ? 65 : 0);
        values.wind_gusts_10m.fill(severity === 2 ? 65 : 10);
      }
      return route.fulfill({ json: rows });
    });
    await date(page);
    await fetchWeather(page);
    await expect(page.locator('.weather-card')).toHaveCount(7);
    await expect(page.locator('#weather-alerts')).toHaveCount(0);
    await expect(page.locator('#weather-summary')).toHaveCount(0);
    const card = page.locator('.weather-card').first();
    await expect(card).toHaveAttribute('data-severity', String(severity));
    await expect(card).toHaveCSS('background-color', color);
    // The tab names the main risk; a card without one has no tab (#215).
    const tab = card.locator('.weather-card-severity');
    if (severity)
      await expect(tab).toHaveText(
        ['', 'Rain risk', 'Strong wind gusts', 'Heavy rain'][severity],
      );
    else await expect(tab).toHaveCount(0);
    await expect(card).toContainText('20 °C');
    await expect(card).toContainText('0 km');
    // The first card's day is the departure's: the date is in its name only.
    await expect(card.locator('.weather-card-header')).not.toContainText('Nov');
    await expect(card).toHaveAttribute('aria-label', /Nov 8/);
    expect(
      await card.locator('.weather-card-conditions').textContent(),
    ).not.toContain('Heavy rain · Heavy rain');
  });
}

for (const native of [false, true]) {
  test(`weather marker opens its matching card in one click from ${native ? 'native' : 'fallback'} fullscreen`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setup(page, true);
    await date(page);
    await fetchWeather(page);
    if (!native)
      await page.evaluate(() =>
        Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', {
          value: undefined,
        }),
      );
    await openTab(page, 'weather-section');
    await page.locator('#panel-toggle').click();
    await pressMapTool(page, 'fullscreen');
    await expect(page.locator('body')).toHaveClass(/map-fullscreen/);
    await page.locator('.weather-marker').nth(3).click();
    const target = page.locator('#weather-point-3');
    await expect(target).toBeFocused();
    await expect(target).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('body')).not.toHaveClass(/map-fullscreen/);
    await expect(page.locator('#route-panel')).toBeVisible();
    // The pointer stays where the marker was; once the layout leaves full
    // screen a route pin may sit under it and show its own hover tooltip.
    await page.mouse.move(1, 1);
    await expect(
      page.locator('.marker-tooltip:visible,.map-popup'),
    ).toHaveCount(0);
    await expect
      .poll(async () => {
        const card = (await target.boundingBox())!,
          panel = (await page.locator('#route-panel').boundingBox())!;
        return (
          card.y >= panel.y && card.y + card.height <= panel.y + panel.height
        );
      })
      .toBe(true);
  });
}

test('slower travel adds hourly samples automatically and faster travel reuses them', async ({
  page,
}) => {
  await setup(page, false, 60);
  // Temperature follows longitude (about 2.4 °C per 15 km sample along the
  // equator), so samples from separate requests never merge into one card.
  await page.route('**/v1/forecast?**', (route) => {
    const url = new URL(route.request().url());
    const longitudes = url.searchParams.get('longitude')!.split(',');
    const rows = weatherResponse(url);
    rows.forEach(({ hourly }, i) =>
      hourly.temperature_2m.fill(20 + Number(longitudes[i]) * 18),
    );
    return route.fulfill({ json: rows });
  });
  const requests: URL[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/v1/forecast?'))
      requests.push(new URL(request.url()));
  });
  await date(page);
  await fetchWeather(page);
  await expect(page.locator('.weather-card')).toHaveCount(7);
  expect(requests).toHaveLength(1);
  expect(requests[0].searchParams.get('latitude')!.split(',')).toHaveLength(7);
  await page.clock.install({ time: new Date('2026-11-07T10:00:00Z') });
  await setSpeed(page, 15);
  await setSpeed(page, 60);
  await expect(page.locator('#weather-result')).toBeVisible();
  await setSpeed(page, 15);
  await page.clock.fastForward(6500);
  await expect(page.locator('#trip-line')).toContainText('15 km/h');
  await expect(page.locator('.weather-card')).toHaveCount(9, {
    timeout: 15000,
  });
  await expect(page.locator('#weather-result')).toBeVisible();
  expect(requests).toHaveLength(2);
  expect(requests[1].searchParams.get('latitude')!.split(',')).toHaveLength(6);
  await expect(page.locator('.weather-card').nth(1)).toContainText('13.9 km');
  await setSpeed(page, 60);
  await expect(page.locator('#weather-result')).toBeVisible();
  await expect(page.locator('#trip-line')).toContainText('60 km/h');
  expect(requests).toHaveLength(2);
});

for (const mixed of [false, true])
  test(`recent past weather ${mixed ? 'crossing into the forecast' : 'at the 90-day boundary'} uses one request and translates`, async ({
    page,
  }) => {
    await setup(page);
    const requests: URL[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/v1/forecast?'))
        requests.push(new URL(request.url()));
    });
    await expect(page.locator('#weather-section > summary')).toHaveText(
      'Weather',
    );
    await date(page, mixed ? '2026-11-07T09:00' : '2026-08-09T00:00');
    await fetchWeather(page);
    expect(requests).toHaveLength(1);
    expect(requests[0].searchParams.has('past_days')).toBe(false);
    if (!mixed)
      expect(requests[0].searchParams.get('start_hour')).toBe(
        '2026-08-08T23:00',
      );
    await expect(page.locator('.weather-card')).toHaveCount(7);
    await setLanguage(page, 'pt-BR');
    await expect(page.locator('#weather-section > summary')).toHaveText(
      'Clima',
    );
    await setLanguage(page, 'en-US');
    await expect(page.locator('#weather-section > summary')).toHaveText(
      'Weather',
    );
    expect(decodeState(new URL(page.url()).hash).departure).toBe(
      mixed ? '2026-11-07T09:00:00.000Z' : '2026-08-09T00:00:00.000Z',
    );
    expect(requests).toHaveLength(1);
  });

for (const mobile of [false, true])
  test(`weather card returns to its point on the map by click and keyboard: ${mobile ? 'mobile' : 'desktop'}`, async ({
    page,
  }) => {
    await page.setViewportSize(
      mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    );
    await setup(page);
    await date(page);
    await fetchWeather(page);
    const card = page.locator('.weather-card').nth(3);
    const marker = page.locator('.weather-marker').nth(3);
    let calls = 0;
    page.on('request', (request) => {
      if (request.url().includes('/v1/forecast?')) calls++;
    });
    await expect(card).toHaveAttribute('aria-label', /55\.6\skm.*Show on map/);
    await card.click();
    await expect(marker).toBeFocused();
    await expect(page.locator('#panel-toggle')).toHaveAttribute(
      'aria-expanded',
      String(!mobile),
    );
    const map = (await page.locator('#map').boundingBox())!,
      icon = (await marker.boundingBox())!;
    expect(
      Math.abs(icon.x + icon.width / 2 - map.x - map.width / 2),
    ).toBeLessThan(60);
    expect(
      Math.abs(icon.y + icon.height / 2 - map.y - map.height / 2),
    ).toBeLessThan(60);
    await marker.press('Enter');
    await expect(card).toBeFocused();
    await card.press('Space');
    await expect(marker).toBeFocused();
    await marker.press('Enter');
    await expect(card).toBeFocused();
    await card.press('Enter');
    await expect(marker).toBeFocused();
    expect(calls).toBe(0);
  });

for (const mobile of [false, true])
  test(`a weather card chosen before the map is there finds its point once it is: ${mobile ? 'mobile' : 'desktop'}`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(
      mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    );
    const come = await withoutMapLibrary(page, request);
    await setup(page);
    await date(page);
    await fetchWeather(page);
    // Pressed with no focus on them, as Safari does: the last one counts.
    for (const at of [1, 3])
      await page
        .locator('.weather-card')
        .nth(at)
        .evaluate((card: HTMLElement) => {
          (document.activeElement as HTMLElement).blur();
          card.click();
        });
    come();
    const marker = page.locator('.weather-marker').nth(3);
    await expect(marker).toBeFocused();
    await expect(marker).toBeInViewport();
  });

test('a weather card chosen before the map is there takes no focus from a field used since', async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const come = await withoutMapLibrary(page, request);
  await setup(page);
  await date(page);
  await fetchWeather(page);
  await page.locator('.weather-card').nth(3).click();
  await page.locator('#route-name').focus();
  come();
  await expect(page.locator('.weather-marker').first()).toBeVisible();
  await expect(page.locator('#route-name')).toBeFocused();
});

for (const mobile of [false, true])
  test(`long routes share a maximum of 20 weather cards, markers and queried points: ${mobile ? 'mobile' : 'desktop'}`, async ({
    page,
  }) => {
    await page.setViewportSize(
      mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    );
    await setup(page);
    await page.locator('#import').setInputFiles({
      name: 'long.gpx',
      mimeType: 'application/gpx+xml',
      buffer: Buffer.from(
        '<gpx><trk><trkseg><trkpt lat="0" lon="0"/><trkpt lat="0" lon="19.7"/></trkseg></trk></gpx>',
      ),
    });
    await expect(page.locator('#download')).toBeEnabled();
    const requests: URL[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/v1/forecast?'))
        requests.push(new URL(request.url()));
    });
    await date(page);
    await fetchWeather(page);
    await expect(page.locator('.weather-card')).toHaveCount(20);
    await expect(page.locator('.weather-marker')).toHaveCount(20);
    expect(requests).toHaveLength(1);
    const longitudes = requests[0].searchParams.get('longitude')!.split(',');
    expect(longitudes).toHaveLength(20);
    expect(longitudes[0]).toBe('0.000');
    expect(longitudes.at(-1)).toBe('19.700');
    await expect(page.locator('.weather-card').nth(1)).toContainText(
      '115.3 km',
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
    ).toBe(false);
  });

test('wind follows bends, translates and switches units without another weather request', async ({
  page,
}) => {
  await setup(page);
  await page.locator('#import').setInputFiles({
    name: 'wind.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(
      '<gpx><trk><name>Wind bend</name><trkseg><trkpt lat="0" lon="0"/><trkpt lat="0" lon="0.1"/><trkpt lat="0.1" lon="0.1"/></trkseg></trk></gpx>',
    ),
  });
  await expect(page.locator('#route-name')).toHaveValue('Wind bend');
  const requests: URL[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/v1/forecast?')) requests.push(new URL(r.url()));
  });
  await date(page);
  await fetchWeather(page);
  // Start, the middle of the 22 km leg (which is the corner, facing the new
  // direction, so no extra bend sample) and the destination.
  await expect(page.locator('.weather-card')).toHaveCount(3);
  await expect(page.locator('.weather-card-wind .icon-wind')).toHaveCount(3);
  await expect(
    page.locator('.weather-card-wind .icon-wind').first(),
  ).toHaveAttribute('aria-hidden', 'true');
  // Wind from the east: against the first leg, across the second one.
  await expect(page.locator('.weather-card-wind').nth(1)).toHaveText(
    'Moderate crosswind · 20 km/h',
  );
  await expect(page.locator('.weather-card-wind').first()).toHaveText(
    'Moderate headwind · 20 km/h',
  );
  await expect(page.locator('.weather-card-wind').last()).toHaveText(
    'Moderate crosswind · 20 km/h',
  );
  expect(requests[0].searchParams.get('hourly')).toContain(
    'wind_direction_10m',
  );
  await setLanguage(page, 'pt-BR');
  await expect(page.locator('.weather-card-wind').first()).toHaveText(
    'Vento contra moderado · 20 km/h',
  );
  await expect(page.locator('.weather-card-wind').last()).toHaveText(
    'Vento lateral moderado · 20 km/h',
  );
  await chooseUnits(page, { distance: 'imperial' });
  await expect(page.locator('.weather-card-wind').first()).toHaveText(
    'Vento contra moderado · 12,4 mph',
  );
  await setLanguage(page, 'en-US');
  await expect(page.locator('.weather-card-wind').first()).toHaveText(
    'Moderate headwind · 12.4 mph',
  );
  expect(requests).toHaveLength(1);
});

for (const [speed, direction, label] of [
  [20, 270, 'Moderate tailwind'],
  [0.5, null, 'Calm wind'],
  [20, null, 'Moderate wind, direction unavailable'],
  [null, 90, 'Wind unavailable'],
] as const)
  test(`wind handles ${label} without blocking the route`, async ({ page }) => {
    await setup(page);
    await steadyWind(page, speed, direction);
    await date(page);
    await fetchWeather(page);
    await expect(page.locator('.weather-card-wind').first()).toContainText(
      label,
    );
    await expect(page.locator('#download')).toBeEnabled();
    expect(
      await page.locator('.weather-card-wind').first().innerText(),
    ).not.toContain('NaN');
  });

test('changing passage speed selects the wind at the new hour without another request', async ({
  page,
}) => {
  await setup(page);
  await page.route('**/v1/forecast?**', (route) => {
    const rows = weatherResponse(new URL(route.request().url()));
    return route.fulfill({
      json: rows.map((row) => ({
        ...row,
        hourly: {
          ...row.hourly,
          wind_direction_10m: row.hourly.time.map((time) =>
            new Date(time * 1000).getUTCHours() >= 11 ? 270 : 90,
          ),
        },
      })),
    });
  });
  let calls = 0;
  page.on('request', (r) => {
    if (r.url().includes('/v1/forecast?')) calls++;
  });
  await date(page);
  await fetchWeather(page);
  await expect(page.locator('.weather-card-wind').nth(3)).toContainText(
    'Moderate tailwind',
  );
  await setSpeed(page, 120);
  await expect(page.locator('.weather-card-wind').nth(3)).toContainText(
    'Moderate headwind',
  );
  expect(calls).toBe(1);
});

/** Checks that the first weather icon on the map is in the middle of its box. */
async function expectCentered(page: Page) {
  const geometry = await page
    .locator('.weather-marker-symbol')
    .first()
    .locator('svg')
    .evaluate((svg) => {
      const b = (svg as SVGSVGElement).getBBox();
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    });
  expect(geometry.x).toBeCloseTo(12, 2);
  expect(geometry.y).toBeCloseTo(12, 2);
}

/** Keeps MapLibre from the page until the function it returns is called. */
async function withoutMapLibrary(page: Page, request: APIRequestContext) {
  const mapFile = await mapLibrary(request, `${base}plan`);
  let come = () => {};
  const wait = new Promise<void>((resolve) => (come = resolve));
  await page.route(
    (url) => url.pathname.startsWith(mapFile),
    async (route) => {
      await wait;
      await route.continue();
    },
  );
  return come;
}

test('a forecast that comes before the map has its icons centered too', async ({
  page,
  request,
}) => {
  const come = await withoutMapLibrary(page, request);
  await setup(page);
  await date(page);
  await fetchWeather(page);
  await expect(page.locator('.weather-card').first()).toBeVisible();
  come();
  await expect(page.locator('.weather-marker').first()).toBeVisible();
  await expectCentered(page);
});

for (const [code, name, description] of [
  [0, 'weather-sun', 'Clear sky'],
  [2, 'weather-partly-cloudy', 'Partly cloudy'],
  [3, 'weather-cloud', 'Overcast'],
  [45, 'weather-fog', 'Fog'],
  [51, 'weather-drizzle', 'Light drizzle'],
  [61, 'weather-rain', 'Light rain'],
  [65, 'weather-heavy-rain', 'Heavy rain'],
  [66, 'weather-freezing-rain', 'Freezing rain'],
  [71, 'weather-snow', 'Light snow'],
  [95, 'weather-thunderstorm', 'Thunderstorm'],
  [96, 'weather-hail', 'Thunderstorm with hail'],
  [null, 'help', 'Weather unavailable'],
] as const)
  test(`matching outline weather icons in cards and map: ${name}`, async ({
    page,
  }) => {
    await setup(page);
    await page.route('**/v1/forecast?**', (route) => {
      const rows = weatherResponse(new URL(route.request().url()));
      return route.fulfill({
        json: rows.map((row) => ({
          ...row,
          hourly: {
            ...row.hourly,
            weather_code: row.hourly.time.map(() => code),
          },
        })),
      });
    });
    await date(page);
    await fetchWeather(page);
    const card = page.locator('.weather-card').first();
    const symbol = card.locator(`.weather-card-conditions .icon-${name}`);
    await expect(symbol).toHaveCount(1);
    await expect(symbol).toHaveAttribute('aria-hidden', 'true');
    await expect(symbol).toHaveCSS('stroke-width', '2px');
    await expectCentered(page);
    await expect(card.locator('.weather-card-conditions')).toContainText(
      description,
    );
    await expect(
      page.locator('.weather-marker').first().locator(`.icon-${name}`),
    ).toHaveCount(1);
    await expect(page.locator('.weather-marker').first()).toHaveAttribute(
      'aria-label',
      new RegExp(description),
    );
    expect(await symbol.evaluate((el) => getComputedStyle(el).color)).toBe(
      await card
        .locator('.icon-wind')
        .evaluate((el) => getComputedStyle(el).color),
    );
  });

/** The badge's colors by strength: the text and arrow, and the background. */
const NEUTRAL = ['rgb(83, 97, 112)', 'rgb(243, 245, 247)'],
  AMBER = ['rgb(133, 96, 19)', 'rgb(255, 245, 217)'],
  RED = ['rgb(154, 34, 39)', 'rgb(255, 240, 240)'];
for (const [speed, direction, words, [color, background], sign] of [
  // The same direction at each strength, then each direction at one.
  [1, 90, 'Light headwind', NEUTRAL, 270],
  [20, 90, 'Moderate headwind', AMBER, 270],
  [39, 90, 'Strong headwind', RED, 270],
  [62, 90, 'Very strong headwind', RED, 270],
  [42, 90, 'Strong headwind', RED, 270],
  [42, 270, 'Strong tailwind', RED, 90],
  [42, 0, 'Strong crosswind', RED, 180],
  [12, 180, 'Light crosswind', NEUTRAL, 0],
  // What has no arrow has a sign of its own.
  [0.5, 90, 'Calm wind', NEUTRAL, 'wind-calm'],
  [12, null, 'Light wind, direction unavailable', NEUTRAL, 'help'],
  [42, null, 'Strong wind, direction unavailable', RED, 'help'],
  [null, 90, 'Wind unavailable', NEUTRAL, 'wind'],
] as const)
  test(`map wind color and words: ${speed} km/h from ${direction}`, async ({
    page,
  }) => {
    await setup(page);
    await steadyWind(page, speed, direction);
    await date(page);
    await fetchWeather(page);
    const marker = page.locator('.weather-marker').first(),
      badge = marker.locator('.weather-marker-wind'),
      arrow = badge.locator('.weather-wind-arrow');
    const sameInAnyUnit = async () => {
      await expect(badge).toHaveCSS('color', color);
      await expect(badge).toHaveCSS('border-top-color', color);
      await expect(badge).toHaveCSS('background-color', background);
      // The words are in the card and in the marker's name.
      await expect(page.locator('.weather-card-wind').first()).toHaveText(
        new RegExp(`^${words}`),
      );
      await expect(marker).toHaveAttribute(
        'aria-label',
        new RegExp(` · ${words}( · Wind toward [A-Z][a-z-]+)?$`),
      );
    };
    await sameInAnyUnit();
    await expect(badge.locator('.weather-marker-wind-unit')).toHaveText('km/h');
    await expect(badge.locator('.weather-marker-wind-value')).toHaveText(
      speed === null ? '-' : String(speed),
    );
    if (typeof sign === 'number')
      await expect(arrow).toHaveAttribute('data-direction', String(sign));
    else {
      await expect(arrow).toHaveCount(0);
      await expect(badge.locator(`.icon-${sign}`)).toHaveCount(1);
    }
    // Missing data has a dashed border; calm does not.
    await expect(badge).toHaveCSS(
      'border-top-style',
      speed === null || direction === null ? 'dashed' : 'solid',
    );
    // The gusts of the forecast, 65 km/h, keep their alert at any mean wind.
    await expect(page.locator('.weather-card').first()).toContainText(
      'Strong wind gusts',
    );
    await chooseUnits(page, { distance: 'imperial' });
    await expect(badge.locator('.weather-marker-wind-unit')).toHaveText('mph');
    await sameInAnyUnit();
    await openTab(page, 'weather-section');
    await page.locator('#panel-toggle').click();
    await badge.click();
    await expect(page.locator('.weather-card').first()).toBeFocused();
  });

test('a light wind with strong gusts keeps a neutral badge beside the gust alert', async ({
  page,
}) => {
  await setup(page);
  await page.route('**/v1/forecast?**', (r) => {
    const rows = weatherResponse(new URL(r.request().url()));
    for (const { hourly } of rows) {
      hourly.weather_code.fill(0);
      hourly.precipitation.fill(0);
      hourly.precipitation_probability.fill(0);
      hourly.wind_speed_10m.fill(12);
      hourly.wind_direction_10m.fill(0);
    }
    return r.fulfill({ json: rows });
  });
  await date(page);
  await fetchWeather(page);
  const card = page.locator('.weather-card').first();
  await expect(card.locator('.weather-card-severity')).toHaveText(
    'Strong wind gusts',
  );
  await expect(card).toHaveAttribute('data-severity', '2');
  await expect(card.locator('.weather-card-wind')).toHaveText(
    'Light crosswind · 12 km/h',
  );
  await expect(page.locator('.weather-marker-wind').first()).toHaveCSS(
    'color',
    NEUTRAL[0],
  );
});

for (const width of [320, 360, 390, 430, 1280])
  test(`the words of the wind fit the card at ${width}px, in both languages and units`, async ({
    page,
  }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width, height: 800 });
    // 111 km at 5 km/h: the start, two stretches of samples that share a card
    // each, the second with no wind direction, and the destination.
    await setup(page, true, 5);
    let calls = 0;
    await page.route('**/v1/forecast?**', (r) => {
      calls++;
      const rows = weatherResponse(new URL(r.request().url()));
      rows.forEach(({ hourly }, i) => {
        const [speeds, direction] =
          i === 0
            ? [[160.7], 0]
            : i < 7
              ? [[52.1, 61.1, 62.1], 270]
              : [[30.1, 39.9, 40.1], null];
        hourly.temperature_2m.fill(22);
        hourly.wind_speed_10m.fill(speeds[(i - 1 + 3) % speeds.length]);
        (hourly.wind_direction_10m as (number | null)[]).fill(direction);
      });
      return r.fulfill({ json: rows });
    });
    await date(page);
    await fetchWeather(page);
    await expect(page.locator('.weather-card')).toHaveCount(4);
    for (const [language, words] of [
      [
        'en-US',
        [
          'Very strong crosswind · 160.7 km/h',
          'Strong to very strong tailwind · 52.1–62.1 km/h',
          'Moderate to strong wind, direction unavailable · 30.1–40.1 km/h',
        ],
      ],
      [
        'pt-BR',
        [
          'Vento lateral muito forte · 160,7 km/h',
          'Vento a favor forte a muito forte · 52,1–62,1 km/h',
          'Vento moderado a forte, direção indisponível · 30,1–40,1 km/h',
        ],
      ],
    ] as const) {
      await setLanguage(page, language);
      for (const distance of ['metric', 'imperial'] as const) {
        await chooseUnits(page, { distance });
        await openTab(page, 'weather-section');
        for (const [i, text] of words.entries()) {
          const wind = page.locator('.weather-card-wind').nth(i);
          // The same words in both units; only the speeds change.
          if (distance === 'metric') await expect(wind).toHaveText(text);
          else await expect(wind).toContainText(text.split(' · ')[0]);
          await expect(wind).toContainText(
            distance === 'metric' ? 'km/h' : 'mph',
          );
          const box = await wind.evaluate((el) => {
            const card = el.closest('.weather-card')!;
            const words = el.querySelector(':scope > span')!;
            const tops = (e: Element) => {
              const text = document.createRange();
              text.selectNodeContents(e);
              return new Set(
                [...text.getClientRects()].map((r) => Math.round(r.top)),
              ).size;
            };
            return {
              right: words.getBoundingClientRect().right,
              inner:
                card.getBoundingClientRect().right -
                parseFloat(getComputedStyle(card).paddingRight),
              lines: tops(words),
              speedLines: tops(el.querySelector('.weather-card-speed')!),
              page: document.documentElement.scrollWidth - innerWidth,
            };
          });
          expect(box.right, text).toBeLessThanOrEqual(box.inner + 0.5);
          expect(box.page, text).toBeLessThanOrEqual(0);
          // One strength stays on a line from 360 px, even this speed; a range
          // of them, and 320 px, may take two. The speed is never cut.
          expect(box.lines, text).toBeLessThanOrEqual(
            i === 0 && width >= 360 ? 1 : 2,
          );
          expect(box.speedLines, text).toBe(1);
        }
      }
    }
    // Languages and units asked for nothing more.
    expect(calls).toBe(1);
  });

// The longest badge texts: 99.9 km/h (62.1 mph) and, without decimals from
// 100 km/h, 161 km/h (100 mph).
for (const speed of [99.9, 160.7])
  test(`the map wind badge keeps a long speed beside its unit: ${speed} km/h`, async ({
    page,
  }) => {
    await setup(page);
    await steadyWind(page, speed, 90);
    await date(page);
    await fetchWeather(page);
    const badge = page.locator('.weather-marker-wind').first();
    const check = async (value: string, unit: string) => {
      await expect(badge.locator('.weather-marker-wind-value')).toHaveText(
        value,
      );
      await expect(badge.locator('.weather-marker-wind-unit')).toHaveText(unit);
      const box = await badge.evaluate((el) => {
        const outer = el.getBoundingClientRect();
        const [arrow, text, label] = [...el.children].map((child) =>
          child.getBoundingClientRect(),
        );
        const value = el.children[1] as HTMLElement;
        return {
          left: outer.left + 4,
          right: outer.right - 4,
          arrow: arrow.right,
          textLeft: text.left,
          textRight: text.right,
          overflow: value.scrollWidth - value.clientWidth,
          unitLeft: label.left,
          unitRight: label.right,
          lines: Math.round(outer.height),
        };
      });
      expect(box.overflow, `${value} ${unit}`).toBeLessThanOrEqual(0);
      expect(box.arrow).toBeLessThanOrEqual(box.textLeft);
      expect(box.textRight, `${value} ${unit}`).toBeLessThanOrEqual(
        box.unitLeft,
      );
      expect(box.unitRight, `${value} ${unit}`).toBeLessThanOrEqual(box.right);
      expect(box.lines).toBe(18);
    };
    const [kmh, mph] = speed < 100 ? ['99.9', '62.1'] : ['161', '100'];
    await check(kmh, 'km/h');
    await chooseUnits(page, { distance: 'imperial' });
    await check(mph, 'mph');
    await setLanguage(page, 'pt-BR');
    await check(mph.replace('.', ','), 'mph');
    await chooseUnits(page, { distance: 'metric' });
    await check(kmh.replace('.', ','), 'km/h');
  });

test('automatic routing reuses recent geometry, and Calculate route shows only where it does something', async ({
  page,
}) => {
  let calls = 0;
  page.on('request', (r) => {
    if (r.url().includes('/route/v1/driving/')) calls++;
  });
  await setup(page, true);
  expect(calls).toBe(1);
  await openTab(page, 'points');
  await page.locator('#location-1').fill('0, 0.5');
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#download')).toBeEnabled();
  await expect.poll(() => calls).toBe(2);
  await page.locator('#location-1').fill('0, 1');
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#download')).toBeEnabled();
  expect(calls).toBe(2);
  // A ready route needs no button (#296): routing runs after every edit.
  await expect(page.locator('#calculate')).toBeHidden();
});

test('weather markers leave route endpoint controls clickable', async ({
  page,
}) => {
  await setup(page, true);
  await date(page);
  await fetchWeather(page);
  const destination = page.locator('.route-marker').last();
  await destination.click();
  await expect(destination).toHaveClass(/active/);
  await expect(page.locator('.weather-marker').first()).toHaveCSS(
    'pointer-events',
    'none',
  );
});

/** Whether each part of `selector` is inside it and the screen, uncut. */
const whole = (page: Page, selector: string) =>
  page.locator(selector).evaluate((box) => {
    const outer = box.getBoundingClientRect();
    return (
      outer.left >= 0 &&
      outer.right <= innerWidth &&
      [...box.querySelectorAll('*')]
        .filter((e) => e.checkVisibility() && !e.closest('.sr-only, svg'))
        .every((e) => {
          const { left, right } = e.getBoundingClientRect();
          return (
            left >= outer.left - 0.5 &&
            right <= outer.right + 0.5 &&
            e.scrollWidth <= e.clientWidth + 1
          );
        })
    );
  });
for (const language of ['en-US', 'pt-BR'] as const) {
  const pt = language === 'pt-BR';
  test(`the forecast's countdown is heard as it starts, not every second, in ${language} (#563)`, async ({
    page,
  }) => {
    await page.clock.install();
    await setup(page, true);
    if (pt) await setLanguage(page, 'pt-BR');
    let calls = 0;
    await page.route('**/v1/forecast?**', async (r) => {
      if (++calls === 1) await pauseClock(page);
      return r.fulfill(limited(3));
    });
    await hearPage(page);
    await date(page);
    const status = page.locator('#weather-status');
    const wait = (seconds: number) =>
      pt
        ? `Limite de uso do clima atingido. Tente em ${seconds}s.`
        : `Weather usage limit reached. Try again in ${seconds}s.`;
    await expect(status).toHaveText(wait(3), { timeout: 15000 });
    await heardOnce(page, wait(3));
    for (const seconds of [2, 1]) {
      await page.clock.runFor(1000);
      await expect(status).toHaveText(wait(seconds));
    }
    await page.waitForTimeout(300);
    const counted = await said(page);
    expect(counted).not.toContain(wait(2));
    expect(counted).not.toContain(wait(1));
    // Its one retry is refused too: the end of the second wait is heard.
    await page.clock.resume();
    await page.clock.runFor(1000);
    await page.clock.fastForward(6500);
    await expect.poll(() => calls).toBe(2);
    for (let i = 0; i < 4; i++) await page.clock.runFor(1000);
    await expect(page.locator('#weather-retry')).toBeVisible();
    await heardOnce(
      page,
      pt ? 'Limite de uso do clima atingido.' : 'Weather usage limit reached.',
    );
    expect(calls).toBe(2);
  });

  for (const width of [320, 360, 390, 430, 1280])
    test(`Grade says that it loads, failed or has its colors at ${width}px in ${language} (#563)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await setup(page, true);
      if (pt) await setLanguage(page, 'pt-BR');
      let fail = true,
        requests = 0,
        holding = true;
      const held: (() => void)[] = [];
      await page.route('**/v1/elevation?**', async (r) => {
        // A route's points take more than one request: the first is held.
        if (holding) await new Promise<void>((resolve) => held.push(resolve));
        holding = false;
        requests++;
        if (fail) return r.fulfill({ status: 500 });
        const lons = new URL(r.request().url()).searchParams
          .get('longitude')!
          .split(',');
        return r.fulfill({
          json: {
            elevation: lons.map((_, i) => (i % 2 ? 9000 : 0)),
          },
        });
      });
      const release = async () => {
        await expect.poll(() => held.length).toBe(1);
        held.pop()!();
      };
      const words = pt
        ? {
            loading: 'Buscando elevação…',
            failed: 'Elevação indisponível.',
            again: 'Tentar novamente',
            loaded: 'Inclinação carregada.',
          }
        : {
            loading: 'Loading elevation…',
            failed: 'Elevation unavailable.',
            again: 'Try again',
            loaded: 'Grade loaded.',
          };
      const legend = page.locator('.route-legend');
      const scale = legend.locator('.route-legend-scale-body');
      if (width < 760) await page.locator('#panel-toggle').click();
      await hearPage(page);
      await chooseColoring(page, 'grade');
      await expect(legend).toHaveText(words.loading);
      await expect(scale).toHaveCount(0);
      await heardOnce(page, words.loading);
      await release();
      await expect(legend.locator('.route-legend-status')).toHaveText(
        words.failed,
      );
      await heardOnce(page, words.failed);
      expect(await whole(page, '.route-legend')).toBe(true);
      // Try again on one line, as tall as its least height.
      const again = legend.locator('.route-legend-retry');
      await expect(again).toHaveText(words.again);
      expect((await again.boundingBox())!.height).toBe(32);
      const credits = (await page.locator('.map-credits').boundingBox())!;
      const box = (await legend.boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(credits.x);
      // Nothing more is asked until the press.
      const asked = requests;
      await page.waitForTimeout(500);
      expect(requests).toBe(asked);
      // Refused again, it says so again.
      await hearPage(page);
      await again.click();
      await heardOnce(page, words.failed);
      fail = false;
      holding = true;
      await again.click();
      await expect(legend).toHaveText(words.loading);
      await page.waitForTimeout(300);
      await release();
      await expect(scale).toBeVisible();
      await heardOnce(page, words.loaded);
    });

  test(`Grade's usage limit is heard as its wait starts, and a quick refusal of Try again too, in ${language} (#563)`, async ({
    page,
  }) => {
    await page.clock.install();
    await setup(page, true);
    if (pt) await setLanguage(page, 'pt-BR');
    let answer: Parameters<Route['fulfill']>[0] = limited(3);
    let requests = 0;
    await page.route('**/v1/elevation?**', async (r) => {
      if (++requests === 1) await pauseClock(page);
      return r.fulfill(answer);
    });
    const wait = (seconds: number) =>
      pt
        ? `Limite de uso da elevação atingido. Tente em ${seconds}s.`
        : `Elevation usage limit reached. Try again in ${seconds}s.`;
    const legend = page.locator('.route-legend-status');
    await hearPage(page);
    await chooseColoring(page, 'grade');
    await expect(legend).toHaveText(wait(3), { timeout: 15000 });
    await page.clock.runFor(200);
    await heardOnce(page, wait(3));
    await page.clock.runFor(1000);
    await expect(legend).toHaveText(wait(2));
    await page.waitForTimeout(300);
    expect(await said(page)).not.toContain(wait(2));
    // The one retry of its own fails: heard, with Try again.
    answer = { status: 500 };
    await expect
      .poll(async () => {
        await page.clock.runFor(1000);
        return requests;
      })
      .toBe(2);
    const failed = pt ? 'Elevação indisponível.' : 'Elevation unavailable.';
    await expect(legend).toHaveText(failed);
    await page.clock.runFor(200);
    await heardOnce(page, failed);
    // Refused again at once, with no time for the word that it loads: a minute
    // on, past the spacing between requests, the next one leaves right away.
    await page.clock.setFixedTime(new Date('2026-11-07T10:01:00Z'));
    await hearPage(page);
    await page.locator('.route-legend-retry').click();
    await page.clock.runFor(20);
    await expect.poll(() => requests).toBe(3);
    await expect(legend).toHaveText(failed);
    await page.clock.runFor(200);
    await heardOnce(page, failed);
  });

  test(`Grade tells once what Elevation tells too, in ${language} (#563)`, async ({
    page,
  }) => {
    await setup(page, true);
    if (pt) await setLanguage(page, 'pt-BR');
    await page.route('**/v1/elevation?**', (r) => {
      const { searchParams } = new URL(r.request().url());
      const count = searchParams.get('longitude')!.split(',').length;
      return r.fulfill({ json: { elevation: Array(count).fill(null) } });
    });
    await hearPage(page);
    await openTab(page, 'elevation');
    await chooseColoring(page, 'grade');
    const words = pt
      ? 'Sem dados de elevação para esta rota.'
      : 'No elevation data for this route.';
    await expect(page.locator('.route-legend')).toHaveText(words);
    await expect(page.locator('#elevation-status')).toHaveText(words);
    await heardOnce(page, words);
  });

  for (const width of [320, 390, 1280])
    test(`Elevation here is heard, and a failure has Try again, at ${width}px in ${language} (#563)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await setup(page, true);
      if (pt) await setLanguage(page, 'pt-BR');
      let fail = true;
      let requests = 0;
      await page.route('**/v1/elevation?**', (r) => {
        requests++;
        return fail
          ? r.fulfill({ status: 500 })
          : r.fulfill({ json: { elevation: [812.4] } });
      });
      const words = pt
        ? {
            failed: 'Elevação indisponível. Tente novamente.',
            again: 'Tentar novamente',
            close: 'Fechar',
            value: 'Cerca de 812 m',
          }
        : {
            failed: 'Elevation unavailable. Try again.',
            again: 'Try again',
            close: 'Close',
            value: 'About 812 m',
          };
      if (width < 760) await closePanel(page);
      await hearPage(page);
      await page
        .locator('#map')
        .click({ button: 'right', position: { x: 160, y: 200 } });
      await page.locator('#point-menu [role=menuitem]').click();
      const popup = page.locator('.elevation-point');
      await expect(popup.locator('.elevation-point-value')).toHaveText(
        words.failed,
      );
      await heardOnce(page, words.failed);
      expect(requests).toBe(1);
      const again = popup.getByRole('button', { name: words.again });
      expect(await whole(page, '.elevation-point-popup')).toBe(true);
      // The same failure again, on a press, is heard again.
      await hearPage(page);
      await again.click();
      await heardOnce(page, words.failed);
      expect(requests).toBe(2);
      fail = false;
      await again.click();
      await expect(popup.locator('.elevation-point-value')).toHaveText(
        words.value,
      );
      await heardOnce(page, words.value);
      expect(requests).toBe(3);
      // The button left, and the focus stays in the popup.
      await expect(again).toHaveCount(0);
      await expect(
        popup.getByRole('button', { name: words.close }),
      ).toBeFocused();
      // An answer kept from before is heard as well.
      await popup.getByRole('button', { name: words.close }).click();
      await hearPage(page);
      await page
        .locator('#map')
        .click({ button: 'right', position: { x: 160, y: 200 } });
      await page.locator('#point-menu [role=menuitem]').click();
      await heardOnce(page, words.value);
      // The popup moves a map this narrow, to fit clear of the tools: it is
      // another place then.
      if (width > 390) expect(requests).toBe(3);
    });

  test(`Elevation here is heard for each place, the same words included, in ${language} (#563)`, async ({
    page,
  }) => {
    await setup(page, true);
    if (pt) await setLanguage(page, 'pt-BR');
    let requests = 0;
    await page.route('**/v1/elevation?**', (r) => {
      requests++;
      return r.fulfill({ json: { elevation: [2] } });
    });
    // The popup stays open from one to the next; the last is kept from before.
    for (const y of [250, 650, 250]) {
      await hearPage(page);
      await page
        .locator('#map')
        .click({ button: 'right', position: { x: 450, y } });
      await page.locator('#point-menu [role=menuitem]').click();
      await heardOnce(page, pt ? 'Cerca de 2 m' : 'About 2 m');
    }
    expect(requests).toBe(2);
  });

  test(`the limit of Elevation here counts down once in words, and only then has Try again, in ${language} (#563)`, async ({
    page,
  }) => {
    await page.clock.install();
    await setup(page, true);
    if (pt) await setLanguage(page, 'pt-BR');
    let requests = 0;
    await page.route('**/v1/elevation?**', async (r) => {
      if (++requests === 1) await pauseClock(page);
      return r.fulfill(limited(2));
    });
    const wait = (seconds: number) =>
      pt
        ? `Limite de uso da elevação atingido. Tente em ${seconds}s.`
        : `Elevation usage limit reached. Try again in ${seconds}s.`;
    await hearPage(page);
    await page
      .locator('#map')
      .click({ button: 'right', position: { x: 210, y: 140 } });
    await page.locator('#point-menu [role=menuitem]').click();
    const popup = page.locator('.elevation-point');
    const value = popup.locator('.elevation-point-value');
    const again = popup.locator('.elevation-point-retry');
    await expect(value).toHaveText(wait(2));
    await page.clock.runFor(200);
    await heardOnce(page, wait(2));
    // A control in it keeps the focus as the seconds go by.
    await popup.locator('.elevation-point-close').focus();
    await page.clock.runFor(800);
    await expect(value).toHaveText(wait(1));
    await expect(popup.locator('.elevation-point-close')).toBeFocused();
    await expect(again).toBeHidden();
    // Past the moment its words would take to be said.
    await page.clock.runFor(200);
    await page.waitForTimeout(300);
    expect(await said(page)).not.toContain(wait(1));
    await page.clock.resume();
    await page.clock.runFor(1000);
    await page.clock.fastForward(1500);
    await expect.poll(() => requests).toBe(2);
    for (let i = 0; i < 3; i++) await page.clock.runFor(1000);
    await expect(again).toBeVisible();
    await heardOnce(
      page,
      pt
        ? 'Limite de uso da elevação atingido.'
        : 'Elevation usage limit reached.',
    );
    expect(requests).toBe(2);
    // A press asks once: refused, it counts down and asks no more by itself.
    await again.click();
    await expect.poll(() => requests).toBe(3);
    await expect(again).toBeHidden();
    for (let i = 0; i < 4; i++) await page.clock.runFor(1000);
    await expect(again).toBeVisible();
    expect(requests).toBe(3);
  });
}
