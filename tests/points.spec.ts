import {
  holdMap,
  mapCanvas,
  mapIdle,
  mapReady,
  mockBasemap,
  overlayFeatures,
  overlayLines,
} from './map-helpers';
import { languages, type Language } from '../src/languages';
import {
  decodeState,
  defaults,
  encodeState,
  encodeStateV1,
  meters,
  MAX_POINTS,
  readTrackFile,
  type State,
} from '../src/core';
import { random } from './random';
import { decodePolyline } from '../src/routing';
import { encodePolyline } from '../src/road-attributes';
import { readFile } from 'node:fs/promises';
import { LIBRARY_DATABASE } from '../src/saved-routes';
import { SESSION } from '../src/preferences';
import { Fit, le, name, recordFields, semi } from './fit-fixture';
import { test, expect, type Page, type Route } from '@playwright/test';
import { chooseUnits, setSpeed } from './unit-settings';
import {
  heard,
  hearSnackbar,
  base,
  mockRouting,
  osrmAnswer,
  osrmPoints,
  valhallaAnswer,
  libraryEntry,
  routedPoints,
  mockRegion,
  exportAs,
  saveRoute,
  setLanguage,
  drawIn,
  textFrom,
  mockTurnDirections,
  openTab,
  openSavedRoutes,
  routeBeforeTurns,
  osrmFirstState,
  pressMapTool,
  replaceInApp,
  geocodeRoute,
  serverFailure,
  twoPointLink,
  surfaceLayout,
  controlsUnder,
  snackbarTaps,
  snackbarPlace,
  safeArea,
  SNACKBAR_SIZES,
  NO_INSETS,
  snackbarShown,
  snackbarSpeech,
  SNACKBAR_GONE,
  openArea,
  expectSaved,
  hearPage,
  COAST_LOOP,
  heardOnce,
  routeReady,
  said,
  fitsWidth,
} from './app-helpers';
import { OSRM_PATH } from '../src/routing-proxy-format';
const start = '-22.930929, -43.238286',
  end = '-23.050160, -43.535240';
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
});
/** The mocked router's answer: one step along the main road. */
const ROUTE = {
  legs: [
    {
      steps: [
        {
          name: 'Main road',
          ref: 'BR-101',
          distance: 42000,
          duration: 2940,
          maneuver: { type: 'depart' },
        },
      ],
    },
  ],
};
async function setup(page: Page) {
  await mockBasemap(page);
  await mockRouting(page, ROUTE);
  await page.goto(`${base}plan`);
  await setLanguage(page, 'en-US');
  await mapReady(page);
}
async function fillPair(page: Page) {
  await page.locator('#location-0').fill(start);
  await page.locator('#location-0').press('Enter');
  await page.locator('#location-1').fill(end);
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
}
for (const mobile of [false, true]) {
  test.describe(mobile ? 'mobile points' : 'desktop points', () => {
    test.use({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1280, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    test('typing two coordinate pairs creates a route, then undo restores the prior point', async ({
      page,
    }) => {
      await setup(page);
      await expect(page.locator('#location-0')).toBeVisible();
      await expect(page.locator('#location-1')).toBeVisible();
      await fillPair(page);
      await expect(page.locator('.route-marker')).toHaveCount(2);
      await expect(page.locator('#summary')).toContainText('42 km');
      // The automatic departure (next half hour) also gives an arrival.
      // Distance, ascent (asked on a tap) and the arrival with the time (#302).
      await expect(page.locator('#summary dt')).toHaveText([
        'Distance',
        'Ascent',
        'Arrival',
      ]);
      // Our own estimate from the default 20 km/h, never the router's 49 min.
      await expect(page.locator('#trip-line')).toContainText(
        '20 km/h, no stops',
      );
      await expect(page.locator('#summary')).toContainText('2h 6 min');
      // The route's analyses, in the order of their tabs (#305); on wide
      // screens Elevation is the strip under the map.
      expect(
        await page
          .locator('#route-details > *')
          .evaluateAll((rows) => rows.map((row) => row.id)),
      ).toEqual(
        mobile
          ? ['itinerary', 'weather-section', 'elevation']
          : ['itinerary', 'weather-section'],
      );
      await expect(page.locator('#itinerary .chips')).toHaveText('BR-101');
      await expect(page.locator('#itinerary summary')).toHaveText(
        'Itinerary (1)',
      );
      await page.locator('#undo').click();
      await expect(page.locator('#location-1')).toHaveValue('');
      await expect(page.locator('#location-0')).toHaveValue(start);
      await expect(page.locator('#download')).toBeDisabled();
      await expect(page.locator('.route-marker')).toHaveCount(1);
    });
    test('desktop map clicks fill start and destination', async ({ page }) => {
      test.skip(mobile, 'Phones set points by typing or moving markers.');
      await setup(page);
      await page.locator('#map').click({ position: { x: 130, y: 95 } });
      await expect(page.locator('#location-0')).not.toHaveValue('');
      await expect(page.locator('#location-1')).toHaveValue('');
      await page.locator('#map').click({ position: { x: 210, y: 140 } });
      await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
      await expect(page.locator('.route-marker')).toHaveCount(2);
      // With every point set, a stray click moves nothing (#295) and the
      // hint leaves; choosing a point's number sets it with the next click.
      await expect(page.locator('#map-note')).toBeHidden();
      const first = await page.locator('#location-0').inputValue();
      await page.locator('#map').click({ position: { x: 170, y: 220 } });
      await page.waitForTimeout(300);
      await expect(page.locator('#location-0')).toHaveValue(first);
      await page.getByRole('button', { name: 'Select point 1' }).click();
      await expect(page.locator('#map-note')).toHaveText(
        'Set the start on the map',
      );
      await mapIdle(page);
      await page.locator('#map').click({ position: { x: 170, y: 220 } });
      await expect(page.locator('#location-0')).not.toHaveValue(first);
      await expect(page.locator('#map-note')).toBeHidden();
    });
    test('the edit lock blocks route edits while viewing and download keep working', async ({
      page,
    }) => {
      let routeRequests = 0;
      page.on('request', (request) => {
        if (request.url().includes('/route/v1/driving/')) routeRequests++;
      });
      await setup(page);
      await fillPair(page);
      const requestsBefore = routeRequests;
      await expect(page.locator('.map-marker-draggable')).toHaveCount(2);

      await pressMapTool(page, 'lock');
      await expect(page.locator('#lock')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(page.locator('#lock-notice')).toBeVisible();
      await expect(page.locator('#location-0')).toHaveJSProperty(
        'readOnly',
        true,
      );
      for (const id of ['add', 'reverse', 'roundtrip', 'undo', 'calculate'])
        await expect(page.locator(`#${id}`)).toBeDisabled();
      await expect(page.locator('#import')).toBeDisabled();
      await expect(page.locator('.map-marker-draggable')).toHaveCount(0);

      // The point menu keeps only the elevation query, which is not an edit.
      if (mobile) await holdMap(page);
      else
        await page
          .locator('#map')
          .click({ button: 'right', position: { x: 210, y: 140 } });
      const menu = page.locator('#point-menu');
      await expect(menu).toBeVisible();
      await expect(menu.getByRole('menuitem')).toHaveText(['Elevation here']);
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
      // Map gestures that would place points report the lock instead.
      if (!mobile) {
        await page.locator('#map').click({ position: { x: 130, y: 95 } });
        await page.locator('body').press('Control+z');
        await expect(page.locator('#status')).toHaveText(
          'Route locked. Unlock editing to change it.',
        );
      }
      await expect(page.locator('#point-menu')).toBeHidden();
      await expect(page.locator('#location-0')).toHaveValue(start);
      await expect(page.locator('#location-1')).toHaveValue(end);

      // Viewing and export stay available.
      if (mobile) await mapCanvas(page).press('+');
      else await page.locator('.map-zoom-in').click();
      await pressMapTool(page, 'fit');
      const download = page.waitForEvent('download');
      await exportAs(page, 'download');
      await download;
      expect(routeRequests).toBe(requestsBefore);

      await page.locator('#unlock').click();
      await expect(page.locator('#lock')).toHaveAttribute(
        'aria-pressed',
        'false',
      );
      await expect(page.locator('#lock-notice')).toBeHidden();
      await expect(page.locator('#location-0')).toHaveJSProperty(
        'readOnly',
        false,
      );
      await expect(page.locator('.map-marker-draggable')).toHaveCount(2);
      // Lock toggles are not undo steps: undo still reverts the last edit.
      await page.locator('#undo').click();
      await expect(page.locator('#location-1')).toHaveValue('');
      await expect(page.locator('#location-0')).toHaveValue(start);
    });
  });
}
test('route marks: arrows by default, a round trip on one road as one line with two-way arrows, on two carriageways as two real lines with their own, persisted and translated (#467)', async ({
  page,
}) => {
  let routes = 0;
  page.on('request', (request) => {
    if (/\/route\?json=|\/route\/v1\/driving\//.test(request.url())) routes++;
  });
  await setup(page);
  // The round trip comes back on the same road, or `apart` meters north of
  // it on a carriageway of its own.
  let apart = 0;
  await page.route(/\/route\?json=/, (r) => {
    const answer = valhallaAnswer(r.request().url(), ROUTE);
    const legs = answer.trip.legs;
    if (legs.length === 2 && apart) {
      const [from, to] = [legs[0].shape, legs[1].shape].map(
        (shape) => decodePolyline(shape)[0],
      );
      const north = apart * 0.0000089932;
      legs[1].shape = encodePolyline([
        to,
        [to[0] + north, to[1]],
        [from[0] + north, from[1]],
        from,
      ]);
      legs[1].maneuvers.at(-1)!.begin_shape_index = 3;
    }
    return r.fulfill({ json: answer });
  });
  await fillPair(page);
  // A typed route is not framed on its own; arrows are drawn in view.
  await pressMapTool(page, 'fit');
  const arrows = async () => (await overlayFeatures(page, 'rg-marks')).length;
  const length = (coords: [number, number][]) =>
    coords.slice(1).reduce((sum, c, i) => sum + meters(coords[i], c), 0);
  /** Meters of the route the arrows mark two-way and one-way. */
  const marked = async () => {
    const lines = await overlayLines(page, 'rg-marks');
    const of = (two: boolean) =>
      lines
        .filter((l) => !!l.properties.two === two)
        .reduce((sum, l) => sum + length(l.coords), 0);
    return { two: of(true), one: of(false) };
  };
  const total = (lines: { coords: [number, number][] }[]) =>
    lines.reduce((sum, l) => sum + length(l.coords), 0);
  const coord = (p: string) => p.split(', ').map(Number);
  const fixed = (coords: number[][]) =>
    coords.map((c) => c.map((n) => n.toFixed(6)).join(' '));
  /** The points of drawn lines, in order, each joint once. */
  const points = (lines: { coords: [number, number][] }[]) =>
    fixed(lines.flatMap((l) => l.coords)).filter(
      (c, i, all) => i === 0 || c !== all[i - 1],
    );
  /** The route as drawn, and whether its line is shifted off its points. */
  const drawn = () =>
    Promise.all([
      overlayLines(page, 'rg-route'),
      page.evaluate(() =>
        (
          window as unknown as {
            plannerMap: {
              gl(): { getPaintProperty(id: string, name: string): unknown };
            };
          }
        ).plannerMap
          .gl()
          .getPaintProperty('rg-route-line', 'line-offset'),
      ),
    ]);
  await expect.poll(arrows).toBeGreaterThan(0);
  expect((await marked()).two).toBe(0);
  // Round trip: the mocked router returns the same straight road back.
  await page.locator('#roundtrip').click();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  // One line on the road's own points, both ways shown on it: two-way
  // arrows all along it, none of the way back on top of them.
  const way = total(await overlayLines(page, 'rg-route')) / 2;
  await expect
    .poll(async () => (await marked()).two)
    .toBeGreaterThan(way * 0.95);
  expect((await marked()).one).toBeLessThan(way * 0.05);
  const [lines, offset] = await drawn();
  // Each leg on the road's own points, the way back over the way out.
  expect(points(lines)).toEqual(fixed([start, end, start].map(coord)));
  expect(offset).toBeUndefined();
  const before = routes;
  await page.locator('#layers-toggle').click();
  await expect(page.locator('#marks-heading')).toHaveText('Route marks');
  await expect(page.locator('#marks-arrows')).toBeChecked();
  // On, its fill is the switch's, not that of the menu's chosen cards.
  await expect(page.locator('#marks-arrows')).toHaveCSS(
    'background-color',
    'rgb(15, 122, 107)',
  );
  // The halfway point was removed: no switch for it.
  await expect(page.locator('#marks-halfway')).toHaveCount(0);
  await page.locator('#marks-arrows').uncheck();
  await expect.poll(arrows).toBe(0);
  await page.keyboard.press('Escape');
  // Device preferences: kept across reloads, never in the link.
  expect(new URL(page.url()).hash).not.toMatch(/arrows/);
  expect(routes).toBe(before);
  await page.reload();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await mapReady(page);
  expect(await arrows()).toBe(0);
  await setLanguage(page, 'pt-BR');
  await page.locator('#layers-toggle').click();
  await expect(page.locator('#marks-heading')).toHaveText('Marcas da rota');
  await expect(page.locator('label:has(#marks-arrows)')).toHaveText(
    'Setas de direção',
  );
  await page.locator('#marks-arrows').check();
  await expect.poll(arrows).toBeGreaterThan(0);
  // The way back on a carriageway of its own, 25 m north: two lines, each
  // on the router's own points with no shift, each with its own arrows.
  apart = 25;
  await page.reload();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await mapReady(page);
  const north = 25 * 0.0000089932;
  const [s, e] = [start, end].map(coord);
  await expect
    .poll(async () => points((await drawn())[0]))
    .toEqual(fixed([s, e, [e[0] + north, e[1]], [s[0] + north, s[1]], s]));
  const [apartLines, apartOffset] = await drawn();
  expect(apartOffset).toBeUndefined();
  await expect
    .poll(async () => (await marked()).one)
    .toBeGreaterThan(total(apartLines) * 0.95);
  expect((await marked()).two).toBe(0);
});
test('address searches belong to their own point and do not fire while typing', async ({
  page,
}) => {
  let searches = 0;
  await page.route(geocodeRoute('search'), async (r) => {
    searches++;
    // The proxy's query is normalized: single-spaced, in lower case.
    const q = new URL(r.request().url()).searchParams.get('q')!;
    const isStart = q.includes('uruguai');
    await r.fulfill({
      json: [
        {
          display_name: isStart
            ? 'Metrô Uruguai, Rio de Janeiro'
            : 'Grumari, Rio de Janeiro',
          lat: isStart ? '-22.930929' : '-23.050160',
          lon: isStart ? '-43.238286' : '-43.535240',
        },
      ],
    });
  });
  await setup(page);
  await page.locator('#location-0').fill('Metrô Uruguai');
  await page.locator('#location-1').fill('Grumari');
  expect(searches).toBe(0);
  await page.locator('#location-0').press('Enter');
  await page.locator('#suggestions-0 .suggestion-place').click();
  await expect(page.locator('#location-0')).toHaveValue(
    'Metrô Uruguai, Rio de Janeiro',
  );
  await expect(page.locator('#location-1')).toHaveValue('Grumari');
  await page.locator('#location-1').press('Enter');
  // An Enter result reads like a suggestion (#214): pin, name, the rest of
  // the address and the distance from the start, in the same card.
  const result = page.locator('#suggestions-1 .suggestion-place');
  await expect(result).toHaveClass(/suggestion-place/);
  await expect(result.locator('svg')).toHaveCount(1);
  await expect(result.locator('b')).toHaveText('Grumari');
  await expect(result.locator('small')).toHaveText('Rio de Janeiro');
  await expect(result.locator('em')).toHaveText(/km/);
  await expect(result).toHaveAttribute(
    'aria-label',
    /^Grumari, Rio de Janeiro, .+km/,
  );
  await result.click();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  expect(searches).toBe(2);
});
test('a search asks Nominatim directly once only when the proxy itself fails', async ({
  page,
}) => {
  const asked: string[] = [];
  let proxy = { status: 503, json: { message: 'Search is unavailable here.' } };
  await page.route(geocodeRoute('search'), (r) => {
    asked.push('proxy');
    return r.fulfill(proxy);
  });
  await page.route('https://nominatim.openstreetmap.org/search?**', (r) => {
    asked.push('direct');
    return r.fulfill({
      json: [
        {
          display_name: 'Grumari, Rio de Janeiro',
          lat: '-23.05',
          lon: '-43.53',
        },
      ],
    });
  });
  await setup(page);
  await page.locator('#location-1').fill('Grumari');
  await page.locator('#location-1').press('Enter');
  await expect(page.locator('#suggestions-1 .suggestion-place')).toHaveCount(1);
  expect(asked).toEqual(['proxy', 'direct']);
  // The proxy's own limit is an answer: Nominatim is never asked around it.
  proxy = { status: 429, json: { message: 'Search is busy.' } };
  await page.locator('#location-1').fill('Prainha');
  await page.locator('#location-1').press('Enter');
  await expect.poll(() => asked.length).toBe(3);
  await page.waitForTimeout(1500);
  expect(asked).toEqual(['proxy', 'direct', 'proxy']);
});
test('a search shows its complete results past an incomplete one (#459)', async ({
  page,
}) => {
  await page.route(geocodeRoute('search'), (r) =>
    r.fulfill({
      json: [
        { display_name: 'No position' },
        {
          display_name: 'Grumari, Rio de Janeiro',
          lat: '-23.05',
          lon: '-43.53',
        },
      ],
    }),
  );
  await setup(page);
  await page.locator('#location-1').fill('Grumari');
  await page.locator('#location-1').press('Enter');
  await expect(page.locator('#suggestions-1 .suggestion-place')).toHaveCount(1);
  await expect(page.locator('#suggestions-1 .suggestion-place')).toContainText(
    'Grumari',
  );
  await expect(page.locator('#status')).not.toContainText('unavailable');
});
test('a failed route says so in plain words and offers Try again', async ({
  page,
}) => {
  await setup(page);
  let fail = true;
  const answer = (r: Route, json: unknown) =>
    fail ? r.fulfill(serverFailure) : r.fulfill({ json });
  await page.route('**/route/v1/driving/**', (r) =>
    answer(r, osrmAnswer(r.request().url())),
  );
  await page.route(/\/route\?json=/, (r) =>
    answer(r, valhallaAnswer(r.request().url())),
  );
  await page.locator('#location-0').fill(start);
  await page.locator('#location-1').fill(end);
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#status')).toHaveText(
    'Could not calculate the route right now. Check the points or try again.',
    { timeout: 15000 },
  );
  const calculate = page.locator('#calculate');
  /** Its text, accessible name and tooltip all say `label`. */
  const says = async (label: string) => {
    await expect(calculate).toHaveText(label);
    await expect(calculate).toHaveAttribute('aria-label', label);
    await expect(calculate).toHaveAttribute('title', label);
  };
  await says('Try again');
  // Switching language translates the new label, both ways.
  await setLanguage(page, 'pt-BR');
  await says('Tentar novamente');
  await setLanguage(page, 'en-US');
  await says('Try again');
  fail = false;
  await calculate.click();
  await expect(page.locator('#status')).toHaveText('Route ready.', {
    timeout: 15000,
  });
  // A route ready again needs no button (#296), and its label is back.
  await expect(calculate).toBeHidden();
  await expect(calculate).toHaveAttribute('aria-label', 'Calculate route');
  await setLanguage(page, 'pt-BR');
  await expect(calculate).toHaveAttribute('aria-label', 'Calcular rota');
  await expect(calculate).toHaveAttribute('title', 'Calcular rota');
});
test('the status names the point still to set', async ({ page }) => {
  await setup(page);
  await expect(page.locator('#status')).toHaveText(
    'Set your start and destination.',
  );
  await page.locator('#location-0').fill(start);
  await page.locator('#location-0').press('Tab');
  await expect(page.locator('#status')).toHaveText('Set your destination.');
  await page.locator('#location-1').fill(end);
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await page.locator('#add').click();
  await expect(page.locator('#status')).toHaveText('Set point 2.');
  await setLanguage(page, 'pt-BR');
  await expect(page.locator('#status')).toHaveText('Defina o ponto 2.');
});
test('undo restores a moved marker and a removed stop', async ({ page }) => {
  await setup(page);
  await fillPair(page);
  // A typed route is not framed on its own; bring the marker into view.
  await pressMapTool(page, 'fit');
  const original = await page.locator('#location-0').inputValue();
  const marker = page.locator('.route-marker').first();
  await marker.scrollIntoViewIfNeeded();
  const box = await marker.boundingBox();
  await page.mouse.move(box!.x + 15, box!.y + 15);
  await page.mouse.down();
  await page.mouse.move(box!.x + 45, box!.y + 30, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator('#location-0')).not.toHaveValue(original);
  await page.locator('#undo').click();
  await expect(page.locator('#location-0')).toHaveValue(original);
  await page.locator('#add').click();
  await expect(page.locator('#points li')).toHaveCount(3);
  await page
    .getByRole('button', { name: 'Remove point 2', exact: true })
    .click();
  await expect(page.locator('#points li')).toHaveCount(2);
  await page.locator('#undo').click();
  await expect(page.locator('#points li')).toHaveCount(3);
});
test('redo brings back an undone move and its route without a request', async ({
  page,
}) => {
  await setup(page);
  await fillPair(page);
  await expect(page.locator('#download')).toBeEnabled();
  const redo = page.locator('#redo'),
    first = page.locator('#location-0');
  const original = await first.inputValue();
  await expect(redo).toBeDisabled();
  await page.locator('#reverse').click();
  await expect(page.locator('#download')).toBeEnabled();
  const reversed = await first.inputValue();
  expect(reversed).not.toBe(original);
  let requests = 0;
  page.on('request', (r) => {
    if (/\/route/.test(r.url()) && !r.url().startsWith(base)) requests++;
  });
  await page.locator('#undo').click();
  await expect(first).toHaveValue(original);
  await redo.click();
  await expect(first).toHaveValue(reversed);
  await expect(page.locator('#status')).toHaveText('Change redone.');
  await expect(page.locator('#download')).toBeEnabled();
  await expect(redo).toBeDisabled();
  // The shortcuts do the same.
  for (const keys of ['Control+Shift+Z', 'Control+Y']) {
    await page.locator('#fit').focus();
    await page.keyboard.press('Control+Z');
    await expect(first).toHaveValue(original);
    await page.keyboard.press(keys);
    await expect(first).toHaveValue(reversed);
  }
  // Past the route-change debounce, nothing was asked.
  await page.waitForTimeout(1200);
  expect(requests).toBe(0);
  // Locked, it waits; a new change drops what was undone.
  await page.locator('#undo').click();
  await pressMapTool(page, 'lock');
  await expect(redo).toBeDisabled();
  await pressMapTool(page, 'lock');
  await expect(redo).toBeEnabled();
  await page.locator('#add').click();
  await expect(redo).toBeDisabled();
});
for (const [width, height, language] of [
  [320, 568, 'pt-BR'],
  [390, 664, 'en-US'],
  [568, 320, 'pt-BR'],
  [1366, 800, 'en-US'],
] as const)
  test(`map tools are whole at ${width}x${height}, in More map tools on phones`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await setup(page);
    await setLanguage(page, language);
    const more = page.locator('#map-more'),
      phone = width < 760 || height <= 500;
    const reachable = (id: string) =>
      page.locator(`#${id}`).evaluate((e) => {
        const box = e.getBoundingClientRect(),
          top = document.elementFromPoint(
            box.x + box.width / 2,
            box.y + box.height / 2,
          );
        return (
          box.left >= 0 &&
          box.right <= innerWidth &&
          // Its contents whole within it, its own words too. A tool's
          // `::before`, which widens the area it takes a press over, reaches
          // outside.
          [...e.childNodes]
            .flatMap((part) => {
              const range = document.createRange();
              range.selectNode(part);
              return [...range.getClientRects()];
            })
            .every(
              (part) => part.left >= box.left && part.right <= box.right,
            ) &&
          e.contains(top)
        );
      });
    const held = ['fullscreen', 'fit', 'lock'];
    // Phones show Undo and Redo only once they can act; wider screens always.
    const history = ['undo', 'redo'];
    if (phone) {
      for (const id of [...held, ...history])
        await expect(page.locator(`#${id}`)).toBeHidden();
      await more.click();
      await expect(page.locator('#fullscreen')).toBeFocused();
    } else await expect(more).toBeHidden();
    for (const id of [
      'locate',
      'layers-toggle',
      ...(phone ? [] : history),
      ...held,
    ])
      expect(await reachable(id), id).toBe(true);
    if (!phone) return;
    await page.keyboard.press('Escape');
    await expect(page.locator('#fit')).toBeHidden();
    await expect(more).toBeFocused();
    // Unlocking returns to the button that holds the padlock.
    await pressMapTool(page, 'lock');
    await expect(page.locator('#lock')).toBeHidden();
    await page.locator('#unlock').click();
    await expect(more).toBeFocused();
  });
/**
 * Three steps with OSRM's maneuvers, which answers as the fallback when
 * Valhalla fails; registered after `setup`, so it overrides the shared mock.
 */
async function mockSteps(page: Page, roads = ['Rua A', 'Rua B', 'Rua C']) {
  await page.route(/\/route\?json=/, (r) => r.abort());
  await page.route('**/route/v1/driving/**', async (r) => {
    const coords = osrmPoints(r.request().url());
    const step = (name: string, maneuver: object) => ({
      name,
      distance: 1000,
      duration: 60,
      maneuver,
    });
    await r.fulfill({
      json: osrmAnswer(r.request().url(), {
        distance: 3000,
        duration: 180,
        legs: [
          {
            steps: [
              step(roads[0], { type: 'depart', location: coords[0] }),
              {
                ...step(roads[1], {}),
                ref: 'RJ-116',
                maneuver: {
                  type: 'turn',
                  modifier: 'left',
                  location: [
                    (coords[0][0] + coords[1][0]) / 2,
                    (coords[0][1] + coords[1][1]) / 2,
                  ],
                },
              },
              // No location: plain text, positioned by step lengths.
              step(roads[2], { type: 'roundabout', exit: 2 }),
            ],
          },
        ],
      }),
    });
  });
}
test('the itinerary shows turn directions in both languages', async ({
  page,
}) => {
  await setup(page);
  await mockSteps(page);
  await page.goto(`${base}plan`);
  await page.locator('#location-0').fill(start);
  await page.locator('#location-0').press('Tab');
  await page.locator('#location-1').fill(end);
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  // Long local roads: in the Itinerary (#305), the review line goes to the
  // first one.
  await expect(page.locator('#itinerary details')).not.toHaveAttribute(
    'open',
    '',
  );
  await openTab(page, 'itinerary');
  await page.locator('.review-link').click();
  await expect(page.locator('#itinerary details')).toHaveAttribute('open', '');
  await expect(page.locator('#itinerary')).toContainText(
    'Highlighted roads are local sections to review.',
  );
  await expect(
    page.locator('#itinerary li.local-road').first(),
  ).toBeInViewport();
  const items = page.locator('#itinerary li');
  await expect(items).toHaveText([
    'km 0.0 Depart R. A 1 km',
    'km 16.6 Turn left R. B 1 km',
    // No location: placed by the step lengths, never before the turn
    // before it (#455), and not a map button.
    'km 16.6 Roundabout, exit 2 R. C 1 km',
  ]);
  await expect(items.locator('button.maneuver-link')).toHaveCount(2);
  // The grid lives inside the button (older Safari ignores grid on buttons),
  // so every row starts at its left edge.
  for (const item of await items.locator('.step-item').all()) {
    const offset = await item.evaluate(
      (e) =>
        e.querySelector('.step-row')!.getBoundingClientRect().left -
        e.getBoundingClientRect().left,
    );
    expect(offset).toBeLessThan(8);
  }
  // The highway reference is in the chips, not on the line.
  await expect(page.locator('#itinerary .chips')).toHaveText('RJ-116');
  // Shortened names are display only; the accessible label keeps them whole.
  await expect(items.nth(1).locator('button')).toHaveAttribute(
    'aria-label',
    // Numbers keep their units with a no-break space (`withUnit`).
    'Show on map: km\u00a016.6 · Turn left · RJ-116 · Rua B · 1\u00a0km',
  );
  await expect(items.nth(2).locator('button')).toHaveCount(0);
  // Choosing an instruction centers the map on it, at street zoom.
  await items.nth(1).locator('button').click();
  await expect(page.locator('.maneuver-marker')).toHaveCount(1);
  const view = await page.evaluate(() => {
    const box = document.querySelector('#map')!.getBoundingClientRect();
    const marker = document
      .querySelector('.maneuver-marker')!
      .getBoundingClientRect();
    return {
      dx: Math.abs(marker.x + marker.width / 2 - (box.x + box.width / 2)),
      dy: Math.abs(marker.y + marker.height / 2 - (box.y + box.height / 2)),
    };
  });
  expect(view.dx).toBeLessThan(3);
  expect(view.dy).toBeLessThan(3);
  await chooseUnits(page, { distance: 'imperial' });
  await expect(items.nth(1)).toContainText('mi 10.3');
  await chooseUnits(page, { distance: 'metric' });
  await expect(items.nth(1).locator('svg.icon-maneuver-left')).toHaveCount(1);
  await expect(items.nth(1).locator('svg')).toHaveAttribute(
    'aria-hidden',
    'true',
  );
  await setLanguage(page, 'pt-BR');
  await expect(items.nth(1)).toContainText('Vire à esq. R. B');
  await expect(items.nth(2)).toContainText('Rotatória, 2ª saída');
  await setLanguage(page, 'en-US');
  await expect(items.nth(1)).toContainText('Turn left R. B');
});
for (const language of ['en-US', 'pt-BR'] as const)
  test(`itinerary steps keep their instruction and length whole at 320px in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await setup(page);
    await mockSteps(page, [
      'Avenida Prefeito Dulcídio Cardoso',
      'Estrada Engenheiro Rufino de Almeida Sobrinho',
      'Avenida Presidente Juscelino Kubitschek de Oliveira',
    ]);
    await page.goto(`${base}plan?lang=${language}`);
    // Miles: the longest lengths.
    await chooseUnits(page, { distance: 'imperial' });
    await page.locator('#location-0').fill(start);
    await page.locator('#location-0').press('Tab');
    await page.locator('#location-1').fill(end);
    await page.locator('#location-1').press('Tab');
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    await page.locator('#itinerary summary').dispatchEvent('click');
    await expect(page.locator('#itinerary li')).toHaveCount(3);
    // The road may give way; the instruction and the length never do.
    const cut = await page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          '#itinerary .maneuver, #itinerary .step-length',
        ),
      ]
        .filter((e) => {
          const box = e.getBoundingClientRect(),
            row = e.closest('.step-row')!.getBoundingClientRect();
          return (
            e.scrollWidth > e.clientWidth + 1 || box.right > row.right + 0.5
          );
        })
        .map((e) => e.textContent),
    );
    expect(cut).toEqual([]);
    await expect(page.locator('#itinerary .step-length').first()).toHaveText(
      language === 'pt-BR' ? '0,6 mi' : '0.6 mi',
    );
  });
test('imports FIT and TCX files by content and reports damaged files', async ({
  page,
}) => {
  await setup(page);
  await page.goto(`${base}plan`);
  const fit = new Fit()
    .define(1, 31, [[5, 16, 0x07]])
    .data(1, name('Serra FIT'))
    .define(0, 20, recordFields);
  for (let i = 0; i < 20; i++)
    fit.record(-22.9, -43.2 + i * 0.005, 100 + i * 5);
  fit
    .define(2, 32, [
      [2, 4, 0x85],
      [3, 4, 0x85],
      [6, 16, 0x07],
    ])
    .data(2, le(semi(-22.9), 4), le(semi(-43.15), 4), name('Viewpoint'));
  const bytes = Buffer.from(fit.file());
  await page.locator('#import').setInputFiles({
    name: 'serra.fit',
    mimeType: 'application/octet-stream',
    buffer: bytes,
  });
  await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
    'Route imported. Edits recalculate only the changed sections.',
  );
  await expect(page.locator('#download')).toBeEnabled();
  await expect(page.locator('#location-1')).toHaveValue('Viewpoint');
  // Recorded FIT altitude needs no elevation request.
  const requests: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/v1/elevation')) requests.push(r.url());
  });
  await openTab(page, 'elevation');
  await expect(page.locator('#elevation-stats')).toContainText(
    'Recorded in the imported file.',
  );
  expect(requests).toEqual([]);

  // TCX detected by content even with another extension, in Portuguese.
  await setLanguage(page, 'pt-BR');
  const point = (lon: number) =>
    `<Trackpoint><Position><LatitudeDegrees>-22.95</LatitudeDegrees><LongitudeDegrees>${lon}</LongitudeDegrees></Position></Trackpoint>`;
  await page.locator('#import').setInputFiles({
    name: 'course.xml',
    mimeType: 'application/xml',
    buffer: Buffer.from(
      `<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Courses><Course><Name>Costa</Name><Track>${point(-43.3)}${point(-43.25)}${point(-43.2)}</Track></Course></Courses></TrainingCenterDatabase>`,
    ),
  });
  await expect(page.locator('#route-name')).toHaveValue('Costa');
  await expect(page.locator('#download')).toBeEnabled();
  // The track check of this import ends first, at Route ready, so it cannot
  // replace the error below.
  await expect(page.locator('#status')).toHaveText('Rota pronta.');

  const damaged = Buffer.from(bytes);
  damaged[30] ^= 0xff;
  await page.locator('#import').setInputFiles({
    name: 'damaged.fit',
    mimeType: 'application/octet-stream',
    buffer: damaged,
  });
  await expect(page.locator('#status')).toHaveText(
    'Este arquivo FIT está corrompido (soma de verificação não confere).',
  );
  // Its error alone: the earlier import's notice is gone.
  await expect(page.locator('#snackbar .snackbar-bar')).toHaveCount(0);
  // The previous route is kept.
  await expect(page.locator('#route-name')).toHaveValue('Costa');
  await expect(page.locator('#download')).toBeEnabled();
});
// Undo and Redo keep keyboard focus: the focused button a step leaves
// unavailable hands it to the other, else to Lock editing, else to a point
// field when there is no map; focus elsewhere stays where it is.
// Browsers without Element.checkVisibility (Safari before 17.4) too, and a
// phone held sideways, whose Undo and Redo hide while they cannot act and
// whose Lock editing waits in the closed More map tools.
for (const [map, older, sideways] of [
  [true, false, false],
  [false, false, false],
  [true, true, false],
  [true, false, true],
] as const)
  test(`Undo and Redo keep keyboard focus ${map ? 'with' : 'without'} a map${older ? ', without checkVisibility' : ''}${sideways ? ' on a phone held sideways' : ''}`, async ({
    page,
  }) => {
    if (sideways) await page.setViewportSize({ width: 568, height: 320 });
    if (older)
      await page.addInitScript(() => {
        Reflect.deleteProperty(Element.prototype, 'checkVisibility');
      });
    if (map) await mockBasemap(page);
    else
      await page.addInitScript(() => {
        HTMLCanvasElement.prototype.getContext = () => null;
      });
    // A link opens with no history: one change, then undone, empties it.
    await mockRouting(page);
    await page.goto(twoPointLink());
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    // The route may be ready before the page finds that no map can be drawn,
    // which hides the map's tools and Lock editing with them.
    if (!map) await expect(page.locator('#map-no-gl')).toBeVisible();
    const undo = page.locator('#undo'),
      redo = page.locator('#redo'),
      first = page.locator('#location-0');
    // Typed text undone with no history: neither stays available.
    await page.locator('#location-1').fill('Rua sem nome');
    // On a phone that is its search, which is left first.
    await page.keyboard.press('Escape');
    await undo.focus();
    await page.keyboard.press('Enter');
    await expect(undo).toBeDisabled();
    await expect(redo).toBeDisabled();
    await expect(
      page.locator(map && !sideways ? '#lock' : '#location-0'),
    ).toBeFocused();
    const original = await first.inputValue();
    await page.locator('#reverse').click();
    await expect(page.locator('#download')).toBeEnabled();
    await undo.focus();
    await page.keyboard.press('Enter');
    await expect(first).toHaveValue(original);
    await expect(redo).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(first).not.toHaveValue(original);
    await expect(undo).toBeFocused();
    // A shortcut pressed elsewhere leaves focus there.
    await page.locator('#reverse').focus();
    await page.keyboard.press('Control+Z');
    await expect(first).toHaveValue(original);
    await expect(page.locator('#reverse')).toBeFocused();
  });
test('undo restores the geometry of each GPX import, even with equal points', async ({
  page,
}) => {
  await setup(page);
  await page.goto(`${base}plan`);
  const gpx = (lat: number, lon: number) =>
    Buffer.from(
      `<gpx><trk><name>Same trip</name><trkseg><trkpt lat="-22.9" lon="-43.2"/><trkpt lat="${lat}" lon="${lon}"/><trkpt lat="-23" lon="-43.4"/></trkseg></trk></gpx>`,
    );
  const load = async (buffer: Buffer) => {
    await page.locator('#import').setInputFiles({
      name: 'trip.gpx',
      mimeType: 'application/gpx+xml',
      buffer,
    });
    await expect(page.locator('#download')).toBeEnabled();
  };
  await load(gpx(-22.95, -43.3));
  const summaryA = await page.locator('#summary strong').first().innerText();
  await page.locator('#location-0').fill(start);
  await page.locator('#location-0').press('Tab');
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await load(gpx(-22.5, -42.8));
  const summaryB = await page.locator('#summary strong').first().innerText();
  expect(summaryB).not.toBe(summaryA);
  await page.locator('#undo').click();
  await page.locator('#undo').click();
  await expect(page.locator('#summary strong').first()).toHaveText(summaryA);
});
test('editing an imported track reroutes only the track around the edit', async ({
  page,
}) => {
  await setup(page);
  const routes: number[] = [];
  page.on('request', (r) => {
    const points = routedPoints(r.url());
    if (points !== null) routes.push(points);
  });
  // A 30 km straight track with a 4 km out-and-back spur in the middle.
  const track = [
    ...Array.from({ length: 150 }, (_, i) => [-22.9, -43.4 + i * 0.002]),
    ...Array.from({ length: 41 }, (_, i) => [
      -22.9 + (20 - Math.abs(20 - i)) * 0.001,
      -43.4 + 150 * 0.002,
    ]),
    ...Array.from({ length: 150 }, (_, i) => [
      -22.9,
      -43.4 + (150 + i) * 0.002,
    ]),
  ];
  await page.locator('#import').setInputFiles({
    name: 'spur.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(
      `<gpx><trk><name>Spur</name><trkseg>${track.map(([lat, lon]) => `<trkpt lat="${lat}" lon="${lon}"/>`).join('')}</trkseg></trk></gpx>`,
    ),
  });
  await expect(page.locator('#download')).toBeEnabled();
  // The check against the roads ends at Route ready, as it changes nothing:
  // waited for, so it cannot replace a later status (Settings applied)
  // under load.
  await expect(page.locator('#status')).toHaveText('Route ready.', {
    timeout: 15000,
  });
  const count = await page.locator('#points li').count();
  expect(count).toBeGreaterThan(3);
  // Automatic stops are named by their place on the route (#208), in order.
  const stops = await Promise.all(
    Array.from({ length: count - 2 }, (_, i) =>
      page.locator(`#location-${i + 1}`).inputValue(),
    ),
  );
  for (const stop of stops) expect(stop).toMatch(/^Stop · km\s\d+\.\d$/);
  const kms = stops.map((s) => Number(s.split('km ')[1]));
  expect(kms).toEqual([...kms].sort((a, b) => a - b));
  await setLanguage(page, 'pt-BR');
  await expect(page.locator('#location-1')).toHaveValue(
    /^Parada · km\s\d+,\d$/,
  );
  await setLanguage(page, 'en-US');

  await page.locator('#route-name').fill('Renamed spur');
  await page.locator('#route-name').blur();
  await expect(page.locator('#download')).toBeEnabled();

  await page.locator('#location-1').fill('-22.95, -43.39');
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  expect(routes).toEqual([3]);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, 'download'),
  ]);
  const gpx = await readFile(await download.path(), 'utf8');
  const exported = gpx.match(/<trkpt[^>]*\/>/g)!;
  // Every point after the edited stop's next neighbour is the original track.
  expect(exported.slice(-150)).toEqual(
    track.slice(-150).map(([lat, lon]) => `<trkpt lat="${lat}" lon="${lon}"/>`),
  );
  // The router and the point count stay out of the Itinerary (#210).
  await expect(page.locator('#itinerary')).not.toContainText(
    /Valhalla|OSRM|Imported GPX|points/,
  );

  // Undo returns to the renamed step with the exact imported track, no request.
  await page.locator('#undo').click();
  // Restored synchronously: a reroute would leave the download disabled.
  expect(await page.locator('#download').isEnabled()).toBe(true);
  await expect(page.locator('#route-name')).toHaveValue('Renamed spur');
  expect(routes).toEqual([3]);

  // Calculate route matches an imported track to its roads (#173), never
  // reroutes it through its points; without a match the track is kept.
  await page.locator('#calculate').click();
  await expect(page.locator('#status')).toHaveText(
    'The route could not be calculated along the imported track now. The imported track is kept.',
  );
  await expect(page.locator('#download')).toBeEnabled();
  expect(routes).toEqual([3]);
});
test('invalid coordinates cannot enable a stale GPX download', async ({
  page,
}) => {
  await setup(page);
  await fillPair(page);
  await page.locator('#location-1').fill('99, 200');
  await page.locator('#location-1').press('Enter');
  await expect(page.locator('#status')).toHaveClass('error');
  await expect(page.locator('#download')).toBeDisabled();
  await page.locator('#undo').click();
  await expect(page.locator('#location-1')).toHaveValue(end);
});

test('distance units change without rerouting, changing GPX geometry or the link, and stay on the device', async ({
  page,
}) => {
  await setup(page);
  await fillPair(page);
  let routingRequests = 0;
  page.on('request', (r) => {
    if (r.url().includes('/route/v1/driving/')) routingRequests++;
  });
  const [before] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, 'download'),
  ]);
  const originalGeometry = (await readFile(await before.path(), 'utf8')).match(
    /<trkpt[^>]*\/>/g,
  );
  const hashBefore = page.url();
  await chooseUnits(page, { distance: 'imperial' });
  await expect(page.locator('#summary')).toContainText('26.1 mi');
  // A viewer preference: the link stays the same.
  expect(page.url()).toBe(hashBefore);
  const [after] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, 'download'),
  ]);
  const newGeometry = (await readFile(await after.path(), 'utf8')).match(
    /<trkpt[^>]*\/>/g,
  );
  expect(newGeometry).toEqual(originalGeometry);
  expect(routingRequests).toBe(0);
  // A device preference, not a route edit: a reload keeps miles.
  await page.reload();
  await expect(page.locator('#summary')).toContainText('26.1 mi', {
    timeout: 15000,
  });
  await chooseUnits(page, { distance: 'auto' });
  await expect(page.locator('#summary')).toContainText('42 km');
});

test('a new device starts at 13 mph in miles, the counterpart of 20 km/h', async ({
  page,
}) => {
  await setup(page);
  await chooseUnits(page, { distance: 'imperial' });
  await fillPair(page);
  await expect(page.locator('#average-speed-value')).toHaveText('13');
  await expect(page.locator('#trip-line')).toContainText('13 mph, no stops');
  // Back in km, the default is 20 km/h again.
  await chooseUnits(page, { distance: 'metric' });
  await expect(page.locator('#average-speed-value')).toHaveText('20');
});

test('average speed: keyboard steps, units, kept on the device and never taken from links', async ({
  page,
}) => {
  await setup(page);
  await fillPair(page);
  // 42 km at the default 20 km/h; the router's 49 min is not used.
  await expect(page.locator('#summary')).toContainText('2h 6 min');
  await expect(page.locator('#average-speed')).toBeEnabled();
  await expect(page.locator('#use-average-speed, #reset-speed')).toHaveCount(0);
  await expect(page.locator('#average-speed-value')).toHaveText('20');
  // Fine steps at low speeds, coarser above, up to 120 km/h. Trip options
  // folds into one line once the route shows (#303).
  await page.locator('#trip-options > summary').click();
  await page.locator('#average-speed').focus();
  await expect(page.locator('#average-speed')).toBeFocused();
  await page.locator('#average-speed').press('Home');
  await expect(page.locator('#average-speed-value')).toHaveText('1');
  await page.locator('#average-speed').press('ArrowRight');
  await expect(page.locator('#average-speed-value')).toHaveText('2');
  await page.locator('#average-speed').press('ArrowRight');
  await expect(page.locator('#average-speed-value')).toHaveText('3');
  await page.locator('#average-speed').press('End');
  await expect(page.locator('#average-speed-value')).toHaveText('120');
  await page.locator('#average-speed').press('ArrowLeft');
  await expect(page.locator('#average-speed-value')).toHaveText('110');
  await expect(page.locator('#speed-range')).toHaveText('1–120 km/h');
  await chooseUnits(page, { distance: 'imperial' });
  // 110 km/h is 68.4 mph: the 70 mph notch.
  await expect(page.locator('#average-speed-value')).toHaveText('70');
  await expect(page.locator('#speed-range')).toHaveText('1–75 mph');
  await expect(page.locator('#average-speed')).toHaveAttribute('step', '1');
  // Settings hands focus back as it closes, which can take the slider's
  // focus after it was given; press End again until the slider gets it.
  const slider = page.locator('#average-speed');
  await expect(async () => {
    await slider.focus();
    await expect(slider).toBeFocused();
    await slider.press('End');
    await expect(page.locator('#average-speed-value')).toHaveText('75', {
      timeout: 1000,
    });
  }).toPass();
  await expect(page.locator('#summary')).toContainText('21 min');
  await chooseUnits(page, { distance: 'metric' });
  await setSpeed(page, 25);
  await expect(page.locator('#trip-line')).toContainText('25 km/h, no stops');
  // Kept on this device across reloads, not in the link.
  await page.reload();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await expect(page.locator('#average-speed-value')).toHaveText('25');
  await expect(page.locator('#trip-line')).toContainText('25 km/h, no stops');
});

test('an older route link with a speed opens with its points and the device speed', async ({
  page,
}) => {
  await setup(page);
  const state = defaults();
  state.points = [
    { name: 'Start', coord: [-22.930929, -43.238286] },
    { name: 'Destination', coord: [-23.05016, -43.53524] },
  ];
  // Legacy links carried averageSpeedKmh, including out-of-range values.
  for (const averageSpeedKmh of [500, 20]) {
    await page.goto(
      base + encodeStateV1({ ...state, averageSpeedKmh } as typeof state),
    );
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    await expect(page.locator('#location-0')).toHaveValue(start);
    await expect(page.locator('#location-1')).toHaveValue(end);
    await expect(page.locator('#trip-line')).toContainText('20 km/h, no stops');
    await expect(page.locator('#summary')).toContainText('2h 6 min');
  }
});

test('an older route link in miles opens in the units detected on this device', async ({
  page,
}) => {
  await setup(page);
  const state = defaults();
  state.points = [
    { name: 'Start', coord: [-22.930929, -43.238286] },
    { name: 'Destination', coord: [-23.05016, -43.53524] },
  ];
  await page.goto(
    base + encodeStateV1({ ...state, units: 'imperial' } as typeof state),
  );
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await expect(page.locator('#location-0')).toHaveValue(start);
  // The test browser reads English without a country in UTC: km.
  await expect(page.locator('#summary')).toContainText('42 km');
});

test('editing points keeps the map view; only loads and Fit route frame the route', async ({
  page,
}) => {
  await setup(page);
  const state = defaults();
  state.points = [
    { name: 'Start', coord: [-22.930929, -43.238286] },
    { name: 'Destination', coord: [-23.05016, -43.53524] },
  ];
  // Opening a link frames the route it loads.
  await page.goto(base + encodeState(state));
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  const marker = page.locator('.route-marker').first();
  const framed = (await marker.boundingBox())!;
  const view = async () => {
    const box = (await marker.boundingBox())!;
    return [Math.round(box.x), Math.round(box.y)];
  };
  await page.locator('.map-zoom-in').click();
  await page.locator('.map-zoom-in').click();
  await expect
    .poll(view)
    .not.toEqual([Math.round(framed.x), Math.round(framed.y)]);
  // Wait for both zoom animations to settle.
  let settled: number[] = [];
  await expect
    .poll(async () => {
      const previous = settled;
      settled = await view();
      return previous.join() === settled.join();
    })
    .toBe(true);
  const zoomed = await view();
  // Moving the destination reroutes without moving the map.
  await page.locator('#location-1').fill('-23.1, -43.6');
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#download')).toBeDisabled();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await expect(page.locator('#status')).toHaveText('Route ready.');
  expect(await view()).toEqual(zoomed);
  // Undo restores the earlier route in place, too.
  await page.locator('#undo').click();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  expect(await view()).toEqual(zoomed);
  // Fit route is the user's way back to the whole route.
  await pressMapTool(page, 'fit');
  expect(await view()).not.toEqual(zoomed);
});

test.describe('a browser set to American English', () => {
  test.use({ locale: 'en-US' });
  test('Automatic units follow the browser region and Settings name them', async ({
    page,
  }) => {
    await setup(page);
    await fillPair(page);
    await expect(page.locator('#summary')).toContainText('26.1 mi');
    await expect(page.locator('#speed-unit')).toHaveText('mph');
    await openArea(page, 'settings');
    await expect(page.locator('#distance-units')).toHaveValue('auto');
    await expect(page.locator('#distance-units option[value=auto]')).toHaveText(
      'Auto (mi)',
    );
    await expect(
      page.locator('#temperature-units option[value=auto]'),
    ).toHaveText('Auto (°F)');
    await page.locator('#distance-units').selectOption('metric');
    await page.locator('#nav-plan').click();
    await expect(page.locator('#summary')).toContainText('42 km');
    await setLanguage(page, 'pt-BR');
    await openArea(page, 'settings');
    await expect(page.locator('#distance-units option[value=auto]')).toHaveText(
      'Auto (mi)',
    );
    await expect(
      page.locator('#distance-units option[value=metric]'),
    ).toHaveText('Quilômetros');
  });
});

test.describe('a browser set to British English in Australia', () => {
  test.use({ locale: 'en-GB', timezoneId: 'Australia/Sydney' });
  test('Automatic units follow the time zone over the language region', async ({
    page,
  }) => {
    await setup(page);
    await fillPair(page);
    await expect(page.locator('#summary')).toContainText('42 km');
    await expect(page.locator('#speed-unit')).toHaveText('km/h');
    await openArea(page, 'settings');
    await expect(page.locator('#distance-units option[value=auto]')).toHaveText(
      'Auto (km)',
    );
    await expect(
      page.locator('#temperature-units option[value=auto]'),
    ).toHaveText('Auto (°C)');
  });
});

test('a v1 route link still opens and is rewritten as a short v2 link', async ({
  page,
}) => {
  await setup(page);
  const state = defaults();
  state.name = 'Legacy link';
  state.points = [
    { name: 'Start', coord: [-22.930929, -43.238286] },
    { name: 'Destination', coord: [-23.05016, -43.53524] },
  ];
  const legacy = encodeStateV1(state);
  await page.goto(base + legacy);
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await expect(page.locator('#location-0')).toHaveValue(start);
  await expect(page.locator('#location-1')).toHaveValue(end);
  await expect(page.locator('#route-name')).toHaveValue('Legacy link');
  await expect(page).toHaveURL(/#v2=/);
  expect(new URL(page.url()).hash.length).toBeLessThan(legacy.length);
});

test.describe('a route with the longest names the editor allows (#445)', () => {
  const letters = 'aZ09áçãõéÉñüß -.,ªºÀÕ';
  const words = (next: () => number, length: number) =>
    Array.from(
      { length },
      () => letters[Math.floor(next() * letters.length)],
    ).join('');
  /** 50 points with names of up to 240 varied characters and a 160-character name. */
  function longNames(name = true): State {
    const next = random(445);
    const state = defaults();
    state.points = Array.from({ length: MAX_POINTS }, (_, i) => ({
      name: words(next, i ? 120 + Math.floor(next() * 121) : 240),
      coord: [-22.93 + i * 0.002, -43.24 + i * 0.002],
    }));
    state.name = words(next, 160);
    if (!name) state.name = '';
    state.language = 'en';
    return state;
  }
  const route = longNames();
  const LINK_TOO_LONG = {
    'en-US': 'This route is too long for a link. Share the file instead.',
    'pt-BR': 'Esta rota é longa demais para um link. Compartilhe o arquivo.',
  };
  const DISMISS = {
    'en-US': 'Dismiss notification',
    'pt-BR': 'Dispensar aviso',
  };
  const NOT_COPIED = {
    'en-US': 'Link not copied: route too long. Share the file instead.',
    'pt-BR': 'Link não copiado: rota longa demais. Compartilhe o arquivo.',
  };
  /** The planner shows the whole route, its 50 points and its name. */
  async function shown(page: Page) {
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    await expect(page.locator('#route-name')).toHaveValue(route.name);
    await expect(page.locator(`#location-${MAX_POINTS - 1}`)).toHaveValue(
      route.points.at(-1)!.name,
    );
  }
  const widths = [320, 360, 390, 430];

  test("reopens after a reload, a language change, Help and What's new", async ({
    page,
  }) => {
    // Five loads of a route of 50 points.
    test.setTimeout(90000);
    await setup(page);
    // An older link of the route: its short link is past 8,000 characters.
    await page.goto(base + encodeStateV1(route));
    await shown(page);
    await expect(page).toHaveURL(/#v2=/);
    const written = new URL(page.url()).hash;
    expect(written.length).toBeGreaterThan(8000);
    expect(decodeState(written).points).toHaveLength(MAX_POINTS);
    await expect(page.locator('#address-notice')).toBeHidden();
    await page.reload();
    await shown(page);
    await setLanguage(page, 'pt-BR');
    await expect(page).toHaveURL(/\?lang=pt-BR#v2=/);
    await page.reload();
    await shown(page);
    // Help and What's new opened on their own, from their links' address.
    for (const link of ['help', 'changelog']) {
      const href = await page.locator(`#nav-${link}`).getAttribute('href');
      expect(href).toMatch(/#v2=/);
      await page.goto(new URL(href!, page.url()).href);
      await expect(page.locator('#nav-plan')).toHaveAttribute('href', /#v2=/);
      await page.locator('#nav-plan').click();
      await shown(page);
    }
  });

  for (const language of ['en-US', 'pt-BR'] as const)
    test(`offers no link past 8,000 characters, only its files (${language})`, async ({
      page,
      context,
    }) => {
      test.setTimeout(120000);
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await setup(page);
      await page.goto(
        `${base}${language === 'pt-BR' ? '?lang=pt-BR' : ''}${encodeStateV1(route)}`,
      );
      await shown(page);
      // Time moves on when the test says, so the snackbar shows for as long
      // as each width's checks take.
      await page.clock.install();
      const clipboard = () =>
        page.evaluate(() => navigator.clipboard.readText());
      await page.evaluate(() => navigator.clipboard.writeText('before'));
      const sheet = '#export-menu',
        menu = page.locator(sheet),
        region = page.locator('#snackbar'),
        bar = region.locator('.snackbar-bar');
      const safe = await safeArea(page);
      for (const size of SNACKBAR_SIZES) {
        await page.setViewportSize(size);
        await safe.set(size.insets);
        if (await menu.isHidden()) await page.locator('#export').click();
        // The route's analyses load with the map. Measure the menu once the
        // warning for this route without elevation is in place.
        await expect(menu.locator('#export-no-elevation')).toBeVisible();
        const before = await surfaceLayout(page, sheet);
        const said = await page.locator('#status').textContent();
        // A tap on Copy link: the warning snackbar, nothing copied, the
        // sheet still open.
        await page.locator('#share').click();
        await expect(bar.locator('.snackbar-message')).toHaveText(
          NOT_COPIED[language],
        );
        await expect(bar).toHaveAttribute('data-kind', 'warning');
        await expect(menu).toBeVisible();
        await expect(page.locator('#status')).not.toHaveText(
          LINK_TOO_LONG[language],
        );
        expect(await clipboard()).toBe('before');
        // Said once, by the snackbar alone: not in the status line.
        expect(
          await snackbarSpeech(page, '#snackbar', DISMISS[language]),
        ).toEqual({
          words: 'polite',
          said: NOT_COPIED[language],
          shownWords: 'true',
          dismiss: 'off',
          named: 1,
        });
        // The status line keeps its words, so it says nothing new.
        await expect(page.locator('#status')).toHaveText(said!);
        await bar.evaluate((e) =>
          Promise.all(e.getAnimations().map((a) => a.finished)),
        );
        expect(await fitsWidth(page, '#snackbar .snackbar-bar')).toEqual({
          inside: true,
          whole: true,
          page: true,
        });
        // At the top, centered, below the safe area, at the place it has
        // over the planner and Settings: over the sheet or menu, it covers
        // none of its controls, and Close still works; only its × takes a
        // tap; the focus stays on Copy link; the sheet and the page keep
        // their places, sizes and scrolling.
        await expect
          .poll(() => snackbarPlace(page, '#snackbar', sheet))
          .toMatchObject({ belowSafeArea: true, centered: true });
        // No control of the sheet is under it but, at most, GPX, TCX and
        // FIT, each still taking a tap at its center.
        expect(
          (await controlsUnder(page, '#snackbar .snackbar-bar', sheet)).filter(
            (name) => !['', 'GPX', 'TCX', 'FIT'].includes(name),
          ),
        ).toEqual([]);
        expect(
          await page.evaluate(() =>
            [
              ...document.querySelectorAll(
                '#export-menu .export-file .segmented label',
              ),
            ].map((choice) => {
              const box = choice.getBoundingClientRect();
              return choice.contains(
                document.elementFromPoint(
                  box.left + box.width / 2,
                  box.top + box.height / 2,
                ),
              );
            }),
          ),
        ).toEqual([true, true, true]);
        expect(await snackbarTaps(page, '#snackbar')).toEqual({
          dismiss: true,
          through: true,
        });
        await expect(page.locator('#share')).toBeFocused();
        expect(await surfaceLayout(page, sheet)).toEqual(before);
        // Gone after its time, with everything as it was.
        await page.clock.runFor(8000);
        await expect
          .poll(() => snackbarShown(page, '#snackbar'))
          .toEqual(SNACKBAR_GONE);
        // Its leaving moves no focus.
        await expect(page.locator('#share')).toBeFocused();
        await expect(menu).toBeVisible();
        expect(await surfaceLayout(page, sheet)).toEqual(before);
        // Again, dismissed by its ×: gone at once, the sheet open as it
        // was and the focus back on Copy link.
        await page.locator('#share').click();
        await page.locator('#snackbar .snackbar-dismiss').click();
        expect(await snackbarShown(page, '#snackbar')).toEqual(SNACKBAR_GONE);
        await expect(menu).toBeVisible();
        await expect(page.locator('#share')).toBeFocused();
        expect(await surfaceLayout(page, sheet)).toEqual(before);
        // On a phone, the sheet's Close works with the snackbar showing.
        if (size.width < 760) {
          await page.locator('#share').click();
          await expect(bar).toBeVisible();
          await page.locator('#close-export').click();
          await expect(menu).toBeHidden();
          await page.locator('#snackbar .snackbar-dismiss').click();
        } else await page.keyboard.press('Escape');
      }
      await safe.set(NO_INSETS);
      // Each way out closes the sheet and leaves the snackbar where it was,
      // shown and not said again, for the rest of its time; Export then
      // reopens as it was (read at once, well within the snackbar's time).
      await page.setViewportSize({ width: 390, height: 800 });
      if (await menu.isVisible()) await page.keyboard.press('Escape');
      await page.locator('#export').click();
      const opened = await surfaceLayout(page, sheet);
      await page.keyboard.press('Escape');
      const outs = [
        () => page.locator('#close-export').click(),
        () => page.mouse.click(195, 20),
        () => page.keyboard.press('Escape'),
      ];
      for (const out of outs) {
        await exportAs(page, 'share');
        await expect(bar).toBeVisible();
        const shown = await snackbarShown(page, '#snackbar');
        await out();
        await expect(menu).toBeHidden();
        expect(await snackbarShown(page, '#snackbar')).toEqual(shown);
        await page.locator('#snackbar .snackbar-dismiss').click();
        expect(await snackbarShown(page, '#snackbar')).toEqual(SNACKBAR_GONE);
        await page.locator('#export').click();
        await expect(menu).toBeVisible();
        expect(await surfaceLayout(page, sheet)).toEqual(opened);
        await page.keyboard.press('Escape');
        await expect(menu).toBeHidden();
      }
      for (const width of widths) {
        await page.setViewportSize({ width, height: 800 });
        // Phones show the status on the sheet's handle, in two lines.
        const status = width < 760 ? '#peek-status' : '#status';
        expect(await fitsWidth(page, status)).toEqual({
          inside: true,
          whole: true,
          page: true,
        });
      }
      await page.setViewportSize({ width: 1280, height: 720 });
      for (const id of ['download', 'download-tcx', 'download-fit'] as const) {
        const download = page.waitForEvent('download');
        await exportAs(page, id);
        expect((await download).suggestedFilename()).toMatch(
          new RegExp(`\\.${id === 'download' ? 'gpx' : id.slice(9)}$`),
        );
      }
      await exportAs(page, 'share-image');
      const hint = page.locator('#share-image-link-long');
      await expect(hint).toHaveText(LINK_TOO_LONG[language]);
      await expect(page.locator('#share-image-message')).not.toHaveValue(
        /#v[12]=/,
      );
      for (const width of widths) {
        await page.setViewportSize({ width, height: 800 });
        expect(await fitsWidth(page, '#share-image-link-long')).toEqual({
          inside: true,
          whole: true,
          page: true,
        });
      }
      await page.locator('#share-image-close').click();
      await exportAs(page, 'print-route');
      await expect(page.locator('#print-download')).toBeEnabled({
        timeout: 30000,
      });
      await expect(page.locator('#print-document .print-qr')).toHaveCount(1);
      await expect(page.locator('#print-document .print-qr-code')).toHaveCount(
        0,
      );
    });

  for (const language of ['en-US', 'pt-BR'] as const)
    test(`a short route still copies its link and closes Export (${language})`, async ({
      page,
      context,
    }) => {
      test.setTimeout(90000);
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await setup(page);
      await page.goto(twoPointLink(language));
      await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
      for (const width of widths) {
        await page.setViewportSize({ width, height: 800 });
        await page.evaluate(() => navigator.clipboard.writeText('before'));
        await exportAs(page, 'share');
        await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
          language === 'pt-BR' ? 'Link copiado.' : 'Link copied.',
        );
        await expect(page.locator('#export-menu')).toBeHidden();
        await page
          .getByRole('button', { name: DISMISS[language], exact: true })
          .click();
        expect(await snackbarShown(page, '#snackbar')).toEqual(SNACKBAR_GONE);
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
          page.url(),
        );
      }
    });

  for (const language of ['en-US', 'pt-BR'] as const)
    test(`a copy that fails says so, with or without a clipboard, and one that worked never does (${language})`, async ({
      page,
      context,
    }) => {
      const failed = {
        'en-US': 'Link not copied. Copy it from your address bar.',
        'pt-BR': 'Link não copiado. Copie-o na barra de endereços.',
      }[language];
      const copied = { 'en-US': 'Link copied.', 'pt-BR': 'Link copiado.' }[
        language
      ];
      const errors: string[] = [];
      page.on('pageerror', ({ message }) => errors.push(message));
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      // What the analytics would do wrong is not the copy's.
      const swap = await replaceInApp(
        page,
        'track("route_shared")',
        'if (window.untracked) throw new Error("untracked"); track("route_shared")',
      );
      await setup(page);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(twoPointLink(language));
      await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
      expect(swap.done).toBe(true);
      await hearSnackbar(page);
      const bar = page.locator('#snackbar .snackbar-bar');
      for (const [i, clipboard] of ['refused', 'none'].entries()) {
        await page.evaluate((clipboard) => {
          Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value:
              clipboard === 'none'
                ? undefined
                : {
                    writeText: () =>
                      Promise.reject(new DOMException('No', 'NotAllowedError')),
                  },
          });
        }, clipboard);
        await exportAs(page, 'share');
        await expect(bar).toHaveAttribute('data-kind', 'error');
        await expect(bar.locator('.snackbar-message')).toHaveText(failed);
        await expect(page.locator('#export-menu')).toBeHidden();
        await expect
          .poll(async () => (await heard(page, failed)).length)
          .toBe(i + 1);
        for (const width of widths) {
          await page.setViewportSize({ width, height: 640 });
          expect(await fitsWidth(page, '#snackbar .snackbar-bar')).toEqual({
            inside: true,
            whole: true,
            page: true,
          });
        }
        await bar.getByRole('button').click();
      }
      expect(errors).toEqual([]);
      expect(await heard(page, copied)).toEqual([]);
      await page.evaluate(() => {
        delete (navigator as { clipboard?: Clipboard }).clipboard;
        Object.assign(window, { untracked: true });
      });
      await exportAs(page, 'share');
      await expect(bar.locator('.snackbar-message')).toHaveText(copied);
      await page.waitForTimeout(300);
      await expect(bar.locator('.snackbar-message')).toHaveText(copied);
      expect(errors).toEqual(['untracked']);
      expect(await heard(page, failed)).toHaveLength(2);
    });

  /**
   * The route without its name, opened with the 60,000-character limit of
   * links lowered to just above it: the editor's limits keep every route
   * within the real one, and naming the route then passes the lowered one.
   */
  async function belowLoweredLimit(page: Page, language: Language) {
    const unnamed = longNames(false);
    const limit = encodeState(unnamed).length + 60;
    expect(encodeState(route).length).toBeGreaterThan(limit);
    const swap = await replaceInApp(
      page,
      ' MAX_LINK = 6e4;',
      ` MAX_LINK = ${limit};`,
    );
    await setup(page);
    await page.goto(
      `${base}${language === 'pt-BR' ? '?lang=pt-BR' : ''}${encodeState(unnamed)}`,
    );
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    expect(swap.done).toBe(true);
  }
  /** Names the route, or takes its name away, as typed in its field. */
  async function nameRoute(page: Page, name: string) {
    await page.locator('#route-name').fill(name);
    await page.locator('#route-name').press('Enter');
  }

  for (const language of ['en-US', 'pt-BR'] as const)
    test(`past what links can hold, keeps the edit and says how (${language})`, async ({
      page,
      context,
    }) => {
      test.setTimeout(90000);
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await belowLoweredLimit(page, language);
      const notice = page.locator('#address-notice'),
        callout = page.locator('#peek-address'),
        peekStatus = page.locator('#peek-status');
      await expect(notice).toBeHidden();
      await expect(callout).toBeHidden();
      await nameRoute(page, route.name);
      const text = {
        'en-US':
          'This route is too large for the page address. Reloading the page may lose your changes',
        'pt-BR':
          'Esta rota é grande demais para o endereço da página. Recarregar a página pode perder suas alterações',
      }[language];
      const keep = {
        'en-US': ': save the route or export a file.',
        'pt-BR': ': salve a rota ou exporte um arquivo.',
      }[language];
      await expect(notice).toHaveText(text + keep);
      await expect(callout).toHaveText(
        {
          'en-US': 'Reloading may lose this route',
          'pt-BR': 'Recarregar pode perder esta rota',
        }[language],
      );
      // The edit stays on screen; the address holds no route, so none
      // seems to keep it, and no link is offered.
      await expect(page.locator('#route-name')).toHaveValue(route.name);
      expect(new URL(page.url()).hash).toBe('');
      await expect(page.locator('#nav-help')).not.toHaveAttribute('href', /#/);
      await page.evaluate(() => navigator.clipboard.writeText('before'));
      await exportAs(page, 'share');
      await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
        NOT_COPIED[language],
      );
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        'before',
      );
      await page.keyboard.press('Escape');
      await expect(page.locator('#export-menu')).toBeHidden();
      // Phones: the full notice in the open panel and, open or closed, the
      // short one on the handle, below the status (open) or the distance
      // and time (closed) it leaves in view.
      const fits = { inside: true, whole: true, page: true };
      const handle = page.locator('#panel-toggle');
      for (const width of widths) {
        await page.setViewportSize({ width, height: 800 });
        for (const open of [true, false]) {
          if ((await handle.getAttribute('aria-expanded')) !== String(open))
            await handle.click();
          await expect(handle).toHaveAttribute('aria-expanded', String(open));
          if (open) {
            await expect(notice).toBeVisible();
            expect(await fitsWidth(page, '#address-notice')).toEqual(fits);
          }
          await expect(callout).toBeVisible();
          const line = open ? peekStatus : page.locator('#peek-main');
          await expect(line).toBeVisible();
          expect(
            await fitsWidth(page, open ? '#peek-status' : '#peek-main'),
          ).toEqual(fits);
          expect(await fitsWidth(page, '#peek-address')).toEqual(fits);
          const [above, below] = await Promise.all(
            [line, callout].map((l) => l.boundingBox()),
          );
          expect(below!.y).toBeGreaterThanOrEqual(above!.y + above!.height);
        }
      }
      if ((await handle.getAttribute('aria-expanded')) !== 'true')
        await handle.click();
      await page.setViewportSize({ width: 1280, height: 720 });
      // Fitting again, the address holds the route and both notices go.
      await nameRoute(page, '');
      await expect(notice).toBeHidden();
      await expect(callout).toBeHidden();
      await expect(page).toHaveURL(/#v2=/);
      expect(decodeState(new URL(page.url()).hash).points).toHaveLength(
        MAX_POINTS,
      );
      // While the route is not ready Save route and Export are not offered.
      await nameRoute(page, route.name);
      await expect(notice).toHaveText(text + keep);
      await page.locator('#location-1').fill('Somewhere');
      await expect(page.locator('#save-route')).toBeDisabled();
      await expect(page.locator('#download')).toBeDisabled();
      await expect(notice).toHaveText(text + '.');
    });

  test('navigation resumes after a reload only with the route in the address', async ({
    page,
    context,
  }) => {
    test.setTimeout(90000);
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: -22.93, longitude: -43.24 });
    await belowLoweredLimit(page, 'en-US');
    const prompt = page.getByRole('dialog', { name: 'Continue navigation?' });
    const navigate = async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator('#navigate').click();
      await page.locator('#nav-notice-start').click();
      await expect(page.locator('#nav-screen')).toBeVisible();
    };
    // In the address: a reload offers to continue.
    await navigate();
    await page.reload();
    await expect(prompt).toBeVisible();
    await prompt.getByRole('button', { name: 'Not now' }).click();
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    // Another route opened on purpose does not offer the earlier one.
    await navigate();
    await page.goto('about:blank');
    await page.goto(twoPointLink());
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    await expect(prompt).toBeHidden();
    // Too large for the address: navigation goes on in this tab, but
    // nothing is kept to continue it after a reload.
    await page.goto(base + encodeState(longNames(false)));
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    await page.setViewportSize({ width: 1280, height: 720 });
    await nameRoute(page, route.name);
    await expect(page.locator('#address-notice')).toBeVisible();
    await navigate();
    await expect(page.locator('#nav-screen')).toBeVisible();
    expect(
      await page.evaluate(
        (key) => sessionStorage.getItem(key),
        SESSION.navigation,
      ),
    ).toBeNull();
    await page.reload();
    await expect(page.locator('#route-name')).toBeAttached();
    await expect(page.locator('#nav-screen')).toBeHidden();
    await expect(prompt).toBeHidden();
  });
});

test.describe('servers suggested by a link', () => {
  const linkWith = (osrm?: string) => {
    // OSRM first, so the link's OSRM server is the one asked.
    const state = osrmFirstState();
    state.points = [
      { name: 'Start', coord: [-22.930929, -43.238286] },
      { name: 'Destination', coord: [-23.05016, -43.53524] },
    ];
    if (osrm) state.osrm = osrm;
    return base + encodeState(state);
  };
  /** Where each OSRM route request went: the site's proxy or a server. */
  const track = (page: Page) => {
    const hosts: string[] = [];
    page.on('request', (r) => {
      const url = new URL(r.url());
      if (url.pathname.includes('/route/v1/driving/'))
        hosts.push(
          url.pathname.startsWith(`${OSRM_PATH}/`) ? 'proxy' : url.host,
        );
    });
    return hosts;
  };
  test('are never asked, and the link is rewritten without them', async ({
    page,
  }) => {
    await setup(page);
    const hosts = track(page);
    await page.goto(linkWith('https://example.org/osrm'));
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    // The default server, through the site's proxy (src/routing-proxy.ts).
    expect(hosts).toEqual(['proxy']);
    expect(decodeState(new URL(page.url()).hash).osrm).toBe(defaults().osrm);
  });
  test('servers kept by a former version of Settings are not used', async ({
    page,
  }) => {
    await setup(page);
    await page.evaluate(() => {
      localStorage.setItem('photon-url', 'https://example.org');
      localStorage.setItem('weather-server', 'https://example.org');
    });
    const asked: string[] = [];
    page.on('request', (r) => asked.push(new URL(r.url()).host));
    await page.goto(linkWith());
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    await expect.poll(() => asked).toContain('api.open-meteo.com');
    await page.locator('#location-0').fill('Copacabana');
    await expect.poll(() => asked).toContain('photon.komoot.io');
    expect(asked).not.toContain('example.org');
  });
});

test('the route name is visible and names the downloaded file, metadata and track', async ({
  page,
}) => {
  await setup(page);
  await fillPair(page);
  const name = 'Passeio <Alto> & Grumari';
  await expect(page.locator('#route-name')).toBeVisible();
  await page.locator('#route-name').fill(name);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, 'download'),
  ]);
  expect(download.suggestedFilename()).toBe('passeio-alto-grumari.gpx');
  const xml = await readFile(await download.path(), 'utf8');
  const names = await page.evaluate((xml) => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    return [
      doc.querySelector('metadata name')?.textContent,
      doc.querySelector('trk name')?.textContent,
      doc.querySelectorAll('trkpt').length,
    ];
  }, xml);
  expect(names).toEqual([name, name, 2]);
  await page.reload();
  await expect(page.locator('#route-name')).toHaveValue(name);
  await page.locator('#route-name').fill('');
  const [fallback] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, 'download'),
  ]);
  expect(fallback.suggestedFilename()).toBe('start-to-destination.gpx');
});

test('the edit lock disables and enables opening saved routes, however the list was drawn', async ({
  page,
}) => {
  await setup(page);
  await fillPair(page);
  await page.locator('#route-name').fill('Locked route');
  await saveRoute(page);
  await expectSaved(page, { routes: 1 });
  await openSavedRoutes(page);
  const open = page.locator('#saved-list .library-open');
  await expect(open).toBeEnabled();
  await openArea(page, 'plan');
  await pressMapTool(page, 'lock');
  await expect(open).toBeDisabled();
  // A language change while locked draws the list again, still disabled.
  await setLanguage(page, 'pt-BR');
  await expect(page.locator('#saved-list .library-open')).toBeDisabled();
  await page.locator('#unlock').click();
  await expect(page.locator('#saved-list .library-open')).toBeEnabled();
});

const saveTexts = {
  'en-US': {
    saved: 'Route saved on this device.',
    ready: 'Route ready.',
    delete: 'Delete saved route: Weekend route',
    deleted: 'Saved route deleted.',
    undo: 'Undo',
    restored: 'Saved route restored.',
  },
  'pt-BR': {
    saved: 'Rota salva neste dispositivo.',
    ready: 'Rota pronta.',
    delete: 'Excluir rota salva: Weekend route',
    deleted: 'Rota salva excluída.',
    undo: 'Desfazer',
    restored: 'Rota salva restaurada.',
  },
};
for (const language of ['en-US', 'pt-BR'] as const)
  test(`a deleted saved route comes back exactly with Undo, at 320 px in ${language}`, async ({
    page,
  }) => {
    const say = saveTexts[language];
    await page.setViewportSize({ width: 320, height: 640 });
    await page.clock.install();
    await setup(page);
    await setLanguage(page, language);
    await fillPair(page);
    await saveRoute(page, 'Weekend route');
    await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
      say.saved,
    );
    const saved = (await libraryEntry(page, 'routes', 'weekend route')) as {
      id: string;
    };
    expect(saved).not.toBeNull();
    await openSavedRoutes(page);
    const message = page.locator('#library-status');
    // The save is said once, at the top (#213).
    await expect(message).toBeEmpty();
    await page.getByRole('button', { name: say.delete, exact: true }).click();
    await expectSaved(page, { routes: 0 });
    expect(await libraryEntry(page, 'routes', 'weekend route')).toBeNull();
    // Only the mark of the deletion stays: no name, points or geometry.
    const [mark] = (await libraryEntry(page, 'routes')) as {
      changedAt: string;
    }[];
    expect(mark).toEqual({
      id: saved.id,
      deleted: true,
      changedAt: expect.any(String) as unknown,
    });
    // The route on screen is no longer said to be saved.
    await expect(page.locator('#status')).toHaveText(say.ready);
    await expect(message).toContainText(say.deleted);
    await message.getByRole('button', { name: say.undo }).click();
    await expect(message).toHaveText(say.restored);
    await expectSaved(page, { routes: 1 });
    // Back with its id, changed after its deletion.
    const restored = (await libraryEntry(page, 'routes', 'weekend route')) as {
      changedAt: string;
    };
    expect(restored).toEqual({ ...saved, changedAt: restored.changedAt });
    expect(restored.changedAt >= mark.changedAt).toBe(true);
    // Undo and the message go together after 8 s.
    await page.getByRole('button', { name: say.delete, exact: true }).click();
    const undo = message.getByRole('button', { name: say.undo });
    await expect(undo).toBeVisible();
    await page.clock.runFor(8100);
    await expect(undo).toBeHidden();
    await expect(message).toBeEmpty();
  });

const openTexts = {
  'en-US': {
    open: 'Open saved route: Weekend route',
    opened: 'Saved route opened.',
    dismiss: 'Dismiss notification',
  },
  'pt-BR': {
    open: 'Abrir rota salva: Weekend route',
    opened: 'Rota salva aberta.',
    dismiss: 'Dispensar aviso',
  },
};
for (const language of ['en-US', 'pt-BR'] as const)
  test(`a saved route opens with no bar, said once and leaving a notice showing, in ${language}`, async ({
    page,
  }) => {
    const say = { ...saveTexts[language], ...openTexts[language] };
    await setup(page);
    await setLanguage(page, language);
    await fillPair(page);
    await saveRoute(page, 'Weekend route');
    const bar = page.locator('#snackbar .snackbar-message');
    await expect(bar).toHaveText(say.saved);
    await openSavedRoutes(page);
    const open = page.getByRole('button', { name: say.open, exact: true });
    // Opened while the save's notice shows: that notice stays, readable,
    // and the opening is said in its place, not in the status line.
    await open.click();
    await expect(page.locator('#snackbar [role="status"]')).toHaveText(
      say.opened,
    );
    expect(await snackbarShown(page, '#snackbar')).toEqual({
      bars: 1,
      said: say.opened,
    });
    await expect(bar).toHaveText(say.saved);
    await expect(bar).not.toHaveAttribute('aria-hidden');
    await expect(page.locator('#status')).toHaveText(say.ready);
    await expect(page.locator('#status')).toHaveAttribute('aria-live', 'off');
    // With no notice showing, opening shows none.
    await page.getByRole('button', { name: say.dismiss, exact: true }).click();
    expect(await snackbarShown(page, '#snackbar')).toEqual(SNACKBAR_GONE);
    await openSavedRoutes(page);
    await page.getByRole('button', { name: say.open, exact: true }).click();
    await expect(page.locator('#snackbar [role="status"]')).toHaveText(
      say.opened,
    );
    expect(await snackbarShown(page, '#snackbar')).toEqual({
      bars: 0,
      said: say.opened,
    });
    await expect(page.locator('#status')).toHaveAttribute('aria-live', 'off');
    // The first words of a page, in a region made for them, are said too.
    await page.reload();
    await expect(page.locator('#snackbar')).toHaveCount(0);
    await openSavedRoutes(page);
    await page.getByRole('button', { name: say.open, exact: true }).click();
    await expect(page.locator('#snackbar [role="status"]')).toHaveText(
      say.opened,
    );
    expect(await snackbarShown(page, '#snackbar')).toEqual({
      bars: 0,
      said: say.opened,
    });
  });

/** Two saved routes, Weekend route open in Plan. */
async function twoSavedRoutes(
  page: Page,
  width: number,
  height: number,
  language: Language,
) {
  await page.setViewportSize({ width, height });
  await setup(page);
  await setLanguage(page, language);
  await fillPair(page);
  await saveRoute(page, 'Another route');
  await expectSaved(page, { routes: 1 });
  await page.goto(`${base}plan`);
  await setLanguage(page, language);
  await fillPair(page);
  await saveRoute(page, 'Weekend route');
  await expectSaved(page, { routes: 2 });
}

for (const width of [320, 360, 390, 430, 1280])
  for (const language of ['en-US', 'pt-BR'] as const)
    test(`opening a saved route with the keyboard goes to the title of Plan, its panel as it was, at ${width} px in ${language}`, async ({
      page,
    }) => {
      await twoSavedRoutes(page, width, 800, language);
      const position = () =>
        page.locator('#route-panel').evaluate((panel) => ({
          scroll: panel.scrollTop,
          page: [scrollX, scrollY],
          height: document.querySelector('#sheet')!.getBoundingClientRect()
            .height,
        }));
      const before = await position();
      await openSavedRoutes(page);
      await page
        .getByRole('button', { name: openTexts[language].open, exact: true })
        .focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('#route-panel > h1')).toBeFocused();
      expect(await position()).toEqual(before);
      // Said as #498 does, with no bar of its own: the save's notice stays.
      await expect(page.locator('#snackbar [role="status"]')).toHaveText(
        openTexts[language].opened,
      );
      // A save's notice may still show or have left meanwhile.
      await expect(
        page.locator('#snackbar .snackbar-message', {
          hasText: openTexts[language].opened,
        }),
      ).toHaveCount(0);
    });

// Opening fits the name field to the route's name again: the panel stays
// where it was from every position the name field and the summary pass the
// panel's top at, in a phone's sheet and on a wide screen (the field's fit
// once moved it 6 px at 57 px on a wide screen in Portuguese). The
// positions are shared among independent tests, every `SCROLL_GROUPS`th
// pixel in each, so each one ends within its time on a slow machine.
const SCROLL_GROUPS = 4;
for (const width of [390, 1280])
  for (const language of ['en-US', 'pt-BR'] as const)
    for (let group = 0; group < SCROLL_GROUPS; group++)
      test(`opening a saved route keeps the panel's scroll from every position by the summary at ${width} px in ${language}, positions ${group} mod ${SCROLL_GROUPS}`, async ({
        page,
      }) => {
        // One opening per pixel of the summary in this group.
        test.setTimeout(90000);
        // Short enough on a wide screen for the panel to scroll.
        await twoSavedRoutes(page, width, width < 760 ? 800 : 560, language);
        const panel = page.locator('#route-panel');
        const end = await panel.evaluate(
          (panel, summary) =>
            Math.min(
              panel.scrollHeight - panel.clientHeight,
              Math.ceil(
                summary.getBoundingClientRect().bottom -
                  panel.getBoundingClientRect().top +
                  panel.scrollTop,
              ),
            ),
          await page.locator('#summary').elementHandle(),
        );
        // In the page, so every position is tried within the test's time: the
        // route opened from Saved, then its list read again.
        const moved = await page.evaluate(
          async ([end, group, groups]) => {
            const panel = document.querySelector<HTMLElement>('#route-panel')!;
            const button = () =>
              [
                ...document.querySelectorAll<HTMLButtonElement>(
                  '#saved-list .library-open',
                ),
              ].find((open) => open.textContent?.startsWith('Weekend route'))!;
            const frame = () => new Promise(requestAnimationFrame);
            const moved: string[] = [];
            for (let top = group; top <= end; top += groups) {
              panel.scrollTop = top;
              document.getElementById('nav-saved')!.click();
              button().click();
              // The list keeps the row it has: a time for it to be read again.
              for (let n = 0; n < 6; n++) await frame();
              const after = panel.scrollTop;
              if (document.activeElement !== panel.querySelector(':scope > h1'))
                moved.push(`${top}: focus`);
              if (after !== top) moved.push(`${top} -> ${after}`);
            }
            return moved;
          },
          [end, group, SCROLL_GROUPS] as const,
        );
        // The summary passes 57 px, where the field's fit moved the panel.
        expect(end).toBeGreaterThanOrEqual(57);
        expect(moved).toEqual([]);
      });

test('Undo never overwrites a route saved again under the same name', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await setup(page);
  await fillPair(page);
  await saveRoute(page, 'Weekend route');
  await expectSaved(page, { routes: 1 });
  await openSavedRoutes(page);
  await page
    .getByRole('button', { name: 'Delete saved route: Weekend route' })
    .click();
  await expectSaved(page, { routes: 0 });
  await openArea(page, 'plan');
  await saveRoute(page);
  await expectSaved(page, { routes: 1 });
  const again = await libraryEntry(page, 'routes', 'weekend route');
  await openSavedRoutes(page);
  await page
    .locator('#library-status')
    .getByRole('button', { name: 'Undo' })
    .click();
  await expect(page.locator('#library-status')).toHaveText(
    'A saved route with this name already exists.',
  );
  expect(await libraryEntry(page, 'routes', 'weekend route')).toEqual(again);
});

test('only explicitly saved named routes persist, and reopening does not reroute', async ({
  page,
}) => {
  await setup(page);
  await fillPair(page);
  await expectSaved(page, { routes: 0 });
  // The save sheet asks for a name (#301): none, and nothing is saved.
  await page.locator('#save-route').click();
  await page.locator('#save-confirm').click();
  await expect(page.locator('#save-error')).toHaveText(
    'Name the route to save it.',
  );
  await page.locator('#save-cancel').click();
  await page.locator('#route-name').fill('Weekend route');
  await expectSaved(page, { routes: 0 });
  await saveRoute(page);
  await expectSaved(page, { routes: 1 });
  // The same name again replaces it, and the sheet says so.
  await page.locator('#save-route').click();
  await expect(page.locator('#save-name')).toHaveValue('Weekend route');
  await expect(page.locator('#save-confirm')).toHaveText('Update saved route');
  await page.locator('#save-confirm').click();
  await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
    'Route saved on this device.',
  );
  await expectSaved(page, { routes: 1 });
  await page.goto(`${base}plan`);
  await openSavedRoutes(page);
  await expect(page.locator('#saved-list strong')).toHaveText('Weekend route');
  let requests = 0;
  page.on('request', (r) => {
    if (r.url().includes('/route/v1/driving/')) requests++;
  });
  await page
    .getByRole('button', {
      name: 'Open saved route: Weekend route',
      exact: true,
    })
    .click();
  await expect(page.locator('#download')).toBeEnabled();
  await expect(page.locator('#route-name')).toHaveValue('Weekend route');
  await expect(page.locator('#summary')).toContainText('42 km');
  expect(requests).toBe(0);
  await openSavedRoutes(page);
  // Its row only opens and deletes it; its files come from Export.
  await expect(page.locator('#saved-list .library-row button')).toHaveCount(2);
  await expect(
    page.getByRole('button', {
      name: 'Delete saved route: Weekend route',
      exact: true,
    }),
  ).toBeVisible();
  await openArea(page, 'plan');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, 'download'),
  ]);
  const xml = await readFile(await download.path(), 'utf8');
  expect((xml.match(/<trkpt /g) || []).length).toBe(2);
  expect(download.suggestedFilename()).toBe('weekend-route.gpx');
});
test('a save shows only its own outcome: no success beside a later failure, no failure after a later success', async ({
  page,
}) => {
  await setup(page);
  await page.goto(`${base}plan`);
  await fillPair(page);
  // Writes of saved routes fail while `failWrites` is set, as full or
  // blocked storage would.
  await page.evaluate(() => {
    const flags = window as unknown as { failWrites: boolean };
    flags.failWrites = false;
    const proto = IDBDatabase.prototype;
    const transaction = Object.getOwnPropertyDescriptor(proto, 'transaction')!
      .value as IDBDatabase['transaction'];
    Object.defineProperty(proto, 'transaction', {
      configurable: true,
      value(
        this: IDBDatabase,
        names: string | string[],
        mode?: IDBTransactionMode,
        options?: IDBTransactionOptions,
      ) {
        if (
          flags.failWrites &&
          mode === 'readwrite' &&
          [names].flat().includes('routes')
        )
          throw new DOMException('Storage failed', 'UnknownError');
        return Reflect.apply(transaction, this, [names, mode, options]);
      },
    });
  });
  const failWrites = (on: boolean) =>
    page.evaluate((on) => {
      (window as unknown as { failWrites: boolean }).failWrites = on;
    }, on);
  const notice = page.locator('#snackbar .snackbar-bar');
  const line = page.locator('#status');
  const FAILED = 'Could not save locally. Download the GPX to keep it.';
  await saveRoute(page, 'Weekend route');
  await expect(notice.locator('.snackbar-message')).toHaveText(
    'Route saved on this device.',
  );
  // Saved, then failed: the failure alone, in the status line.
  await failWrites(true);
  await saveRoute(page);
  await expect(line).toHaveText(FAILED);
  await expect(line).toHaveClass(/error/);
  await expect(notice).toHaveCount(0);
  // Failed, then saved: the success alone, and the line back to Route
  // ready, unsaid.
  await failWrites(false);
  await saveRoute(page);
  await expect(notice.locator('.snackbar-message')).toHaveText(
    'Route saved on this device.',
  );
  await expect(line).toHaveText('Route ready.');
  await expect(line).not.toHaveClass(/error/);
  await expect(line).toHaveAttribute('aria-live', 'off');
});

test('Update saved route writes over the route on screen, renamed or not', async ({
  page,
}) => {
  await setup(page);
  await fillPair(page);
  const confirm = page.locator('#save-confirm'),
    name = page.locator('#save-name');
  const saved = async () =>
    ((await libraryEntry(page, 'routes')) as { name: string }[])
      .map((r) => r.name)
      .sort();
  const savedOk = () =>
    expect(page.locator('#snackbar .snackbar-message')).toHaveText(
      'Route saved on this device.',
    );
  // A route that is not saved has nothing to update; no field takes the
  // focus, so a phone's keyboard stays down.
  await page.locator('#save-route').click();
  await expect(page.locator('#save-dialog')).toBeFocused();
  await expect(confirm).toHaveText('Save');
  await name.fill('Weekend route');
  await confirm.click();
  await expectSaved(page, { routes: 1 });
  const { id, createdAt } = (await libraryEntry(
    page,
    'routes',
    'weekend route',
  )) as { id: string; createdAt: string };
  // A new name renames it: one entry, its id and creation date kept.
  await page.locator('#save-route').click();
  await name.fill('Sunday ride');
  await expect(confirm).toHaveText('Update saved route');
  await confirm.click();
  await savedOk();
  expect(await saved()).toEqual(['Sunday ride']);
  expect(await libraryEntry(page, 'routes', 'sunday ride')).toMatchObject({
    id,
    key: 'sunday ride',
    name: 'Sunday ride',
    state: { name: 'Sunday ride' },
    createdAt,
  });
  await expect(page.locator('#route-name')).toHaveValue('Sunday ride');
  // A route from a link is not the saved one that was open.
  const state = defaults();
  state.points = [
    { name: 'Start', coord: [-22.930929, -43.238286] },
    { name: 'Destination', coord: [-23.05016, -43.53524] },
  ];
  state.name = 'Shared route';
  await page.evaluate((hash) => (location.hash = hash), encodeState(state));
  await expect(page.locator('#route-name')).toHaveValue('Shared route');
  await expect(page.locator('#download')).toBeEnabled();
  await page.locator('#save-route').click();
  await expect(confirm).toHaveText('Save');
  await confirm.click();
  await expectSaved(page, { routes: 2 });
  // It never takes another saved route's name.
  await page.locator('#save-route').click();
  await name.fill('sunday ride');
  await confirm.click();
  await expect(page.locator('#save-error')).toHaveText(
    'A saved route with this name already exists.',
  );
  await page.locator('#save-cancel').click();
  expect(await saved()).toEqual(['Shared route', 'Sunday ride']);
  // After a reload, the route with the link's name is the one updated.
  await page.reload();
  await expect(page.locator('#download')).toBeEnabled();
  await page.locator('#save-route').click();
  await expect(confirm).toHaveText('Update saved route');
  await name.fill('Evening');
  await confirm.click();
  await savedOk();
  expect(await saved()).toEqual(['Evening', 'Sunday ride']);
  // Undo back past opening a saved route leaves that route alone.
  await openSavedRoutes(page);
  await page
    .getByRole('button', { name: 'Open saved route: Sunday ride', exact: true })
    .click();
  await expect(page.locator('#route-name')).toHaveValue('Sunday ride');
  await page.locator('#undo').click();
  await expect(page.locator('#route-name')).toHaveValue('Evening');
  // Redo returns to the opened route, which saving updates again.
  await page.locator('#redo').click();
  await expect(page.locator('#route-name')).toHaveValue('Sunday ride');
  await page.locator('#save-route').click();
  await expect(confirm).toHaveText('Update saved route');
  await page.locator('#save-cancel').click();
  await page.locator('#undo').click();
  await expect(page.locator('#route-name')).toHaveValue('Evening');
  await saveRoute(page, 'Night');
  await savedOk();
  expect(await saved()).toEqual(['Night', 'Sunday ride']);
});
test('the save sheet keeps each button on one line at 320 px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await setup(page);
  await setLanguage(page, 'pt-BR');
  await fillPair(page);
  await saveRoute(page, 'Volta longa pela orla e pelas montanhas da cidade');
  await expectSaved(page, { routes: 1 });
  await page.locator('#save-route').click();
  const { width } = (await page.locator('#save-name').boundingBox())!;
  let above = 0;
  for (const id of ['#save-confirm', '#save-cancel']) {
    const box = (await page.locator(id).boundingBox())!;
    // One full-width button per row, its text on one line (52 px tall).
    expect(box.width).toBeCloseTo(width, 0);
    expect(box.height).toBe(52);
    expect(box.y).toBeGreaterThan(above);
    above = box.y + box.height;
  }
  // A short sheet sits at the bottom, with only its padding below Cancel.
  const bottom = await page.locator('#save-dialog').evaluate((dialog) => ({
    edge: dialog.getBoundingClientRect().bottom,
    padding: parseFloat(getComputedStyle(dialog).paddingBottom),
  }));
  expect(bottom.edge).toBeCloseTo(640, 0);
  expect(bottom.edge - above).toBeCloseTo(bottom.padding, 0);
});
// The button is short beside Export; the sheet it opens says what is saved.
const SAVE_TITLES: Record<Language, string> = {
  'en-US': 'Save route',
  'pt-BR': 'Salvar rota',
  es: 'Guardar ruta',
  'fr-FR': "Enregistrer l'itinéraire",
  'de-DE': 'Route speichern',
  'it-IT': 'Salva percorso',
  'nl-NL': 'Route opslaan',
  'ja-JP': 'ルートを保存',
  'zh-Hans': '保存路线',
  'zh-Hant': '儲存路線',
  'th-TH': 'บันทึกเส้นทาง',
  'ru-RU': 'Сохранить маршрут',
  'ko-KR': '경로 저장',
  'id-ID': 'Simpan rute',
};
/** The sheet's title and name in `language`, and none of it past the sheet. */
async function expectSaveTitle(page: Page, language: Language) {
  const title = page.locator('#save-title');
  const name = SAVE_TITLES[language];
  await page.locator('#save-route').click();
  await expect(title, language).toHaveText(name);
  await expect(
    page.getByRole('dialog', { name, exact: true }),
    language,
  ).toBeVisible();
  expect(
    await title.evaluate((e) => {
      const words = document.createRange();
      words.selectNodeContents(e);
      const { left, right } = words.getBoundingClientRect();
      const box = e.closest('dialog')!.getBoundingClientRect();
      return left >= box.left && right <= box.right;
    }),
    language,
  ).toBe(true);
  await page.locator('#save-cancel').click();
}
/** A saved route open at `width`, in a font wider than those of phones. */
async function savedRouteAt(page: Page, width: number) {
  await page.setViewportSize({ width, height: 640 });
  await setup(page);
  await fillPair(page);
  await saveRoute(page, 'Weekend route');
  await expectSaved(page, { routes: 1 });
  await drawIn(page, 'DejaVu Sans');
}
for (const width of [320, 390])
  test(`the save sheet's title says what it saves, whole, at ${width} px`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await savedRouteAt(page, width);
    for (const language of languages) {
      await setLanguage(page, language);
      await expectSaveTitle(page, language);
    }
    await page.emulateMedia({ colorScheme: 'dark', forcedColors: 'active' });
    await setLanguage(page, 'ru-RU');
    await expectSaveTitle(page, 'ru-RU');
  });
textFrom(24)(
  "the save sheet's title is whole at 320 px with text no smaller than 24 px",
  async ({ page }) => {
    await savedRouteAt(page, 320);
    for (const language of ['ru-RU', 'fr-FR'] as const) {
      await setLanguage(page, language);
      await expectSaveTitle(page, language);
    }
  },
);

test('route backups restore deleted routes and skip existing names', async ({
  page,
}) => {
  await setup(page);
  await fillPair(page);
  await page.locator('#route-name').fill('Backup test');
  await saveRoute(page);
  await expectSaved(page, { routes: 1 });
  // The backup lives in Settings.
  await openArea(page, 'settings');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#backup-routes').click(),
  ]);
  const backup = await readFile(await download.path());
  const { routes } = JSON.parse(backup.toString()) as {
    routes: { id: string }[];
  };
  expect(routes).toHaveLength(1);
  await page.locator('#nav-plan').click();
  await openSavedRoutes(page);
  await page
    .getByRole('button', {
      name: 'Delete saved route: Backup test',
      exact: true,
    })
    .click();
  await expectSaved(page, { routes: 0 });
  await openArea(page, 'settings');
  for (let i = 0; i < 2; i++) {
    await page.locator('#restore-routes').setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: backup,
    });
    await expectSaved(page, { routes: 1 });
    await expect(page.locator('#restore-routes')).toHaveValue('');
  }
  await expect(page.locator('#backup-status')).toContainText(
    'Existing names were kept.',
  );
  await page.locator('#nav-plan').click();
  await expect(page.locator('#saved-list strong')).toHaveText('Backup test');
  // It comes back with its id, in place of the mark its deletion left.
  expect(await libraryEntry(page, 'routes')).toEqual([
    expect.objectContaining({ id: routes[0].id, name: 'Backup test' }),
  ]);
});
test('saved routes and favorites of database version 1 keep everything, each with an id', async ({
  page,
}) => {
  await mockBasemap(page);
  await mockRouting(page);
  // Version 1 as the app wrote it, its entries named by their keys, made on
  // a page of the site before the app opens it.
  const state = { ...defaults(), name: 'Old ride' };
  state.points = [
    { name: 'Start', coord: [-22.9, -43.2] },
    { name: 'End', coord: [-22.9, -43.1] },
  ];
  const route = {
    id: 'old ride',
    name: 'Old ride',
    state,
    route: {
      segments: [
        [
          [-22.9, -43.2],
          [-22.9, -43.1],
        ],
      ],
      steps: [],
      distance: 10200,
      duration: 600,
      provider: 'OSRM',
    },
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-02T00:00:00Z',
    directionsChecked: true,
  };
  const favorite = {
    id: 'home',
    name: 'Home',
    coord: [-22.93, -43.24],
    kind: 'home',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-03T00:00:00Z',
  };
  await page.goto(`${base}robots.txt`);
  await page.evaluate(
    ([database, rows]) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open(database, 1);
        request.onupgradeneeded = () => {
          for (const [name, row] of Object.entries(rows))
            request.result.createObjectStore(name, { keyPath: 'id' }).put(row);
        };
        request.onsuccess = () => {
          request.result.close();
          resolve();
        };
        request.onerror = () =>
          reject(request.error ?? new Error('IndexedDB request failed'));
      }),
    [LIBRARY_DATABASE, { routes: route, favorites: favorite }] as const,
  );
  await page.goto(`${base}plan`);
  await setLanguage(page, 'en-US');
  await expectSaved(page, { routes: 1 });
  await expectSaved(page, { places: 1 });
  const id = expect.stringMatching(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
  ) as unknown;
  // The key is the former id, and the last change the date it was saved.
  expect(await libraryEntry(page, 'routes')).toEqual([
    { ...route, id, key: 'old ride', changedAt: route.updatedAt },
  ]);
  expect(await libraryEntry(page, 'favorites')).toEqual([
    { ...favorite, id, key: 'home', changedAt: favorite.updatedAt },
  ]);
  // It opens as before.
  await openSavedRoutes(page);
  await page
    .getByRole('button', { name: 'Open saved route: Old ride', exact: true })
    .click();
  await expect(page.locator('#route-name')).toHaveValue('Old ride');
});
test('a route saved before turn directions gets them once, keeping its geometry', async ({
  page,
}) => {
  await setup(page);
  // One step-only request: the same road, now with directions.
  const routeRequests = await mockTurnDirections(page);
  await page.goto(`${base}plan`);
  const backup = {
    format: 'nautavo-library',
    version: 1,
    routes: [
      {
        name: 'Old route',
        ...routeBeforeTurns('Old route'),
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
  const open = () =>
    page
      .getByRole('button', { name: 'Open saved route: Old route', exact: true })
      .click();
  await open();
  await expect(page.locator('#download')).toBeEnabled();
  expect(routeRequests).toHaveLength(0);
  await openTab(page, 'itinerary');
  await expect(page.locator('#itinerary li')).toHaveText([
    'km 0.0 Depart R. A 5 km',
    'km 5.1 Turn left R. B 5.2 km',
  ]);
  expect(routeRequests).toHaveLength(1);
  // The saved geometry is kept: three points, not the router's two.
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, 'download'),
  ]);
  const xml = await readFile(await download.path(), 'utf8');
  expect((xml.match(/<trkpt /g) || []).length).toBe(3);
  // The saved entry now has the directions: reopening asks nothing. Wait for
  // the entry to be written before leaving the page.
  await expect
    .poll(async () =>
      JSON.stringify(await libraryEntry(page, 'routes')).includes(
        '"modifier":"left"',
      ),
    )
    .toBe(true);
  // Added by the app on its own: a change just after the backup's date, so
  // a later edit on another device still wins over it (#441).
  expect(await libraryEntry(page, 'routes')).toMatchObject([
    {
      updatedAt: '2026-01-01T00:00:00.000Z',
      changedAt: '2026-01-01T00:00:00.001Z',
    },
  ]);
  // A fresh page without the route link, which would calculate the linked
  // route itself if opening took longer than the route-change debounce.
  await page.goto(`${base}plan`);
  await openSavedRoutes(page);
  await open();
  await openTab(page, 'itinerary');
  await expect(page.locator('#itinerary li').nth(1)).toContainText('Turn left');
  expect(routeRequests).toHaveLength(1);
});
test('a saved route whose road changed keeps its steps and is not asked again', async ({
  page,
}) => {
  await setup(page);
  const routeRequests: string[] = [];
  // The router now takes another road, 2 km off the saved one.
  await page.route('**/route/v1/driving/**', (r) => {
    routeRequests.push(r.request().url());
    return r.fulfill({
      json: {
        code: 'Ok',
        waypoints: [
          { location: [-43.2, -22.9], distance: 0 },
          { location: [-43.1, -22.9], distance: 0 },
        ],
        routes: [
          {
            distance: 14000,
            duration: 900,
            geometry: {
              coordinates: [
                [-43.2, -22.9],
                [-43.15, -22.88],
                [-43.1, -22.9],
              ],
            },
            legs: [
              {
                steps: [
                  {
                    name: 'Rua X',
                    distance: 14000,
                    duration: 900,
                    maneuver: { type: 'depart', location: [-43.2, -22.9] },
                  },
                ],
              },
            ],
          },
        ],
      },
    });
  });
  await page.goto(`${base}plan`);
  const state = defaults();
  state.name = 'Changed road';
  state.points = [
    { name: 'Start', coord: [-22.9, -43.2] },
    { name: 'End', coord: [-22.9, -43.1] },
  ];
  const backup = {
    format: 'nautavo-library',
    version: 1,
    routes: [
      {
        name: 'Changed road',
        state,
        route: {
          segments: [
            [
              [-22.9, -43.2],
              [-22.9, -43.1],
            ],
          ],
          steps: [
            {
              name: 'Rua A',
              ref: '',
              distance: 5000,
              duration: 300,
              kind: 'depart',
            },
            {
              name: 'Rua B',
              ref: '',
              distance: 5200,
              duration: 300,
              kind: 'turn',
            },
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
  const open = () =>
    page
      .getByRole('button', {
        name: 'Open saved route: Changed road',
        exact: true,
      })
      .click();
  await open();
  await openTab(page, 'itinerary');
  await expect(page.locator('#directions-status')).toHaveText(
    'Directions not added: the road has changed. Calculate route to update it.',
  );
  await expect(page.locator('#itinerary li').nth(1)).toContainText('R. B');
  expect(routeRequests).toHaveLength(1);
  // Remembered in the saved entry, by the app on its own: a change just
  // after the backup's date (#441).
  await expect
    .poll(async () => libraryEntry(page, 'routes'))
    .toMatchObject([
      { directionsChecked: true, changedAt: '2026-01-01T00:00:00.001Z' },
    ]);
  // After a reload, no new request.
  await page.reload();
  await openSavedRoutes(page);
  await open();
  await openTab(page, 'itinerary');
  await expect(page.locator('#directions-status')).toContainText(
    'the road has changed',
  );
  await page.waitForTimeout(2000);
  expect(routeRequests).toHaveLength(1);
});
/** OSRM map matching: depart on Rua A (Rua B after the first request), then a right turn. `fail` aborts like a lost connection. */
async function mockMatch(page: Page, fail: () => boolean = () => false) {
  const matches: string[] = [];
  await page.route('**/match/v1/driving/**', (r) => {
    matches.push(r.request().url());
    if (fail()) return r.abort('internetdisconnected');
    const coords = new URL(r.request().url()).pathname
      .split('/driving/')[1]
      .split(';')
      .map((p) => p.split(',').map(Number));
    return r.fulfill({
      json: {
        code: 'Ok',
        matchings: [
          {
            legs: [
              {
                steps: [
                  {
                    name: matches.length === 1 ? 'Rua A' : 'Rua B',
                    distance: 900,
                    duration: 90,
                    maneuver: {
                      type: 'depart',
                      location: coords[0],
                    },
                  },
                  {
                    name: 'Rua B',
                    distance: 900,
                    duration: 90,
                    maneuver: {
                      type: 'turn',
                      modifier: 'right',
                      location: coords[5],
                    },
                  },
                  {
                    name: 'Rua B',
                    distance: 0,
                    duration: 0,
                    maneuver: { type: 'arrive', location: coords.at(-1) },
                  },
                ],
              },
            ],
          },
        ],
      },
    });
  });
  return matches;
}
/** Imports a 60-point ride heading east, about 6.5 km. */
async function importRide(page: Page) {
  const track = Array.from({ length: 60 }, (_, i) => [
    -22.9,
    -43.4 + i * 0.001,
  ]);
  const gpx = `<gpx><trk><name>Ride</name><trkseg>${track.map(([lat, lon]) => `<trkpt lat="${lat}" lon="${lon}"/>`).join('')}</trkseg></trk></gpx>`;
  await page.locator('#import').setInputFiles({
    name: 'ride.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(gpx),
  });
  await expect(page.locator('#download')).toBeEnabled();
}
test('an imported track gets directions by map matching when the itinerary opens', async ({
  page,
}) => {
  await setup(page);
  const matches = await mockMatch(page);
  await page.goto(`${base}plan`);
  await importRide(page);
  expect(matches).toHaveLength(0);
  await openTab(page, 'itinerary');
  // 6.5 km traced every 300 m: 23 points in 3 chunks of up to 10.
  await expect(page.locator('#itinerary li').first()).toContainText(
    'Depart R. A',
    { timeout: 15000 },
  );
  await expect(page.locator('#itinerary li').nth(1)).toContainText(
    'Turn right R. B',
  );
  expect(matches).toHaveLength(3);
  expect(
    matches.every(
      (u) => new URL(u).pathname.split('/driving/')[1].split(';').length <= 10,
    ),
  ).toBe(true);
  // The exact imported track is kept.
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, 'download'),
  ]);
  const xml = await readFile(await download.path(), 'utf8');
  expect((xml.match(/<trkpt /g) || []).length).toBe(60);
  // Closing and reopening asks nothing more.
  await openTab(page, 'itinerary');
  await openTab(page, 'itinerary');
  expect(matches).toHaveLength(3);
});
test('a TCX course carries the turns, asking an imported track for them once (#288)', async ({
  page,
}) => {
  // The automatic departure is the next half hour: 10:30.
  await page.clock.setFixedTime(new Date('2026-12-07T10:10:00Z'));
  await setup(page);
  const matches = await mockMatch(page);
  await page.goto(`${base}plan`);
  await importRide(page);
  // A choice of the Export menu (#301), named.
  await expect(page.locator('#download-tcx')).toHaveAttribute(
    'aria-label',
    'Download TCX with turns',
  );
  const course = async () => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      exportAs(page, 'download-tcx'),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.tcx$/);
    return readFile(await download.path(), 'utf8');
  };
  const tcx = await course();
  // The directions come the way the Itinerary gets them, on this choice.
  expect(matches).toHaveLength(3);
  expect((tcx.match(/<Trackpoint>/g) || []).length).toBe(60);
  expect(tcx).toContain('<PointType>Right</PointType>');
  expect(tcx).toContain('<Notes>Turn right · Rua B</Notes>');
  // Its times start at the departure, as the planner's do.
  expect(tcx.match(/<Time>([^<]+)<\/Time>/)![1]).toBe('2026-12-07T10:30:00Z');
  // Elevation was not opened: the status says how to include it (#290).
  await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
    'Download started, without elevation.',
  );
  // Asked once: a second course asks nothing.
  await course();
  expect(matches).toHaveLength(3);
});
test('a course waits for directions the Itinerary is already asking for (#452)', async ({
  page,
}) => {
  await setup(page);
  const matches = await mockMatch(page);
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/match/v1/driving/**', async (r) => {
    await held;
    await r.fallback();
  });
  await page.goto(`${base}plan`);
  await importRide(page);
  await openTab(page, 'itinerary');
  await expect(page.locator('#directions-status')).toContainText(
    'Finding directions',
  );
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, 'download-tcx'),
    page.waitForTimeout(300).then(release),
  ]);
  const tcx = await readFile(await download.path(), 'utf8');
  expect(tcx).toContain('<PointType>Right</PointType>');
  await expect(page.locator('#status')).not.toContainText('without turns');
  expect(matches).toHaveLength(3);
});
for (const language of ['en-US', 'pt-BR'] as const)
  test(`a course whose route changed while its directions came says that there is no file, in ${language} (#563)`, async ({
    page,
  }) => {
    await setup(page);
    await mockMatch(page);
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    let asked = 0;
    await page.route('**/match/v1/driving/**', async (r) => {
      asked++;
      await held;
      await r.fallback();
    });
    const files: string[] = [];
    page.on('download', (file) => files.push(file.suggestedFilename()));
    await page.goto(`${base}plan`);
    await importRide(page);
    if (language === 'pt-BR') await setLanguage(page, 'pt-BR');
    await exportAs(page, 'download-tcx');
    await expect.poll(() => asked).toBeGreaterThan(0);
    await page.keyboard.press('Escape');
    await hearSnackbar(page);
    await page.locator('#reverse').click();
    release();
    const words =
      language === 'pt-BR'
        ? 'Não exportada: a rota mudou enquanto isso. Exporte de novo.'
        : 'Not exported: the route changed meanwhile. Export it again.';
    const bar = page.locator('#snackbar .snackbar-bar');
    await expect(bar.locator('.snackbar-message')).toHaveText(words);
    await expect(bar).toHaveAttribute('data-kind', 'warning');
    await expect.poll(async () => (await heard(page, words)).length).toBe(1);
    expect(files).toEqual([]);
    for (const { width, height } of SNACKBAR_SIZES) {
      await page.setViewportSize({ width, height });
      expect(await fitsWidth(page, '#snackbar .snackbar-bar')).toEqual({
        inside: true,
        whole: true,
        page: true,
      });
    }
  });
test('failed directions are asked again on the next explicit use, never on their own (#452)', async ({
  page,
}) => {
  await setup(page);
  let fail = true;
  const matches = await mockMatch(page);
  await page.route('**/match/v1/driving/**', (r) =>
    fail ? r.fulfill({ status: 500, body: '' }) : r.fallback(),
  );
  await page.goto(`${base}plan`);
  await importRide(page);
  await openTab(page, 'itinerary');
  await expect(page.locator('#directions-status')).toHaveText(
    'Directions unavailable for this track.',
  );
  // A re-render asks nothing more.
  await page.waitForTimeout(1500);
  expect(matches).toHaveLength(0);
  fail = false;
  // Leaving the Itinerary and opening it again asks once more.
  await openTab(page, 'points');
  await openTab(page, 'itinerary');
  await expect(page.locator('#itinerary li').nth(1)).toContainText('R. B');
  expect(matches).toHaveLength(3);
});
test('a cancelled share of a course without turns says nothing (#452)', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', {
      value: () => Promise.reject(new DOMException('Cancelled', 'AbortError')),
    });
  });
  await setup(page);
  await page.route('**/match/v1/driving/**', (r) =>
    r.fulfill({ status: 500, body: '' }),
  );
  await page.goto(`${base}plan`);
  await importRide(page);
  // The track check settles first; its message is the one left.
  await page.waitForTimeout(1500);
  const before = await page.locator('#status').textContent();
  await page.locator('#export').click();
  await page.locator('input[name="export-format"][value="tcx"]').check();
  await exportAs(page, 'share-file');
  await page.waitForTimeout(1000);
  await expect(page.locator('#status')).toHaveText(before!);
  expect(before).not.toContain('exported');
});
test('a FIT course carries the same turns, as course points', async ({
  page,
}) => {
  await setup(page);
  const matches = await mockMatch(page);
  await page.goto(`${base}plan`);
  await importRide(page);
  await expect(page.locator('#download-fit')).toHaveAttribute(
    'aria-label',
    'Download FIT with turns',
  );
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, 'download-fit'),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.fit$/);
  const fit = readTrackFile(
    new Uint8Array(await readFile(await download.path())),
  );
  expect(matches).toHaveLength(3);
  expect(fit.format).toBe('FIT');
  expect(fit.segments.flat()).toHaveLength(60);
  expect(fit.waypoints.map((w) => w.name)).toContain('R. B');
  await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
    'Download started, without elevation.',
  );
});
test('downloads carry the elevation the page already has, never asking for it (#290)', async ({
  page,
}) => {
  await setup(page);
  await mockMatch(page);
  const asked: string[] = [];
  await page.route('**/v1/elevation?**', (r) => {
    asked.push(r.request().url());
    const n = new URL(r.request().url()).searchParams
      .get('latitude')!
      .split(',').length;
    return r.fulfill({
      json: { elevation: Array.from({ length: n }, (_, i) => 100 + i) },
    });
  });
  await page.goto(`${base}plan`);
  await importRide(page);
  const file = async (id: 'download' | 'download-tcx') => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      exportAs(page, id),
    ]);
    return readFile(await download.path(), 'utf8');
  };
  // Elevation not opened: the menu says so beforehand; no request, no
  // elevation in the files.
  await page.locator('#export').click();
  await expect(page.locator('#export-no-elevation')).toHaveText(
    'Without elevation: open Elevation to include it.',
  );
  await page.locator('#export').click();
  expect(await file('download')).not.toContain('<ele>');
  expect(await file('download-tcx')).not.toContain('<AltitudeMeters>');
  expect(asked).toEqual([]);
  // Opened by the user: every track point takes the loaded profile.
  await openTab(page, 'elevation');
  await expect(page.locator('#elevation-chart svg')).toBeVisible();
  await expect(page.locator('#export-no-elevation')).toBeHidden();
  const requests = asked.length;
  const gpx = await file('download');
  expect((gpx.match(/<ele>/g) || []).length).toBe(60);
  await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
    'GPX download started.',
  );
  const tcx = await file('download-tcx');
  expect((tcx.match(/<AltitudeMeters>/g) || []).length).toBe(60);
  // The downloads asked nothing more.
  expect(asked).toHaveLength(requests);
});
test('Export shows keyboard focus on the chosen format and returns it on Escape', async ({
  page,
}) => {
  await setup(page);
  await fillPair(page);
  const toggle = page.locator('#export');
  const menu = page.locator('#export-menu');
  await toggle.press('Enter');
  await expect(menu.getByRole('radio', { name: 'GPX' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  const tcx = menu.getByRole('radio', { name: 'TCX' });
  await expect(tcx).toBeChecked();
  await expect(tcx).toBeFocused();
  // The radio takes focus, but the visible ring belongs inside the green
  // label. Outside it a white ring would disappear against the menu.
  const label = menu.locator('label:has([value="tcx"])');
  await expect(label).toBeInViewport({ ratio: 1 });
  await expect(label).toHaveCSS('background-color', 'rgb(15, 122, 107)');
  await expect(label).toHaveCSS('outline-style', 'solid');
  await expect(label).toHaveCSS('outline-color', 'rgb(255, 255, 255)');
  await expect(label).toHaveCSS('outline-offset', /^-/);
  await expect(
    menu.getByRole('button', { name: 'Download TCX with turns' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
});
for (const lang of ['en-US', 'pt-BR'] as const)
  test(`the Export menu fits a 320 px phone and keeps the chosen format (${lang})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await setup(page);
    await page.goto(`${base}plan?lang=${lang}`);
    await importRide(page);
    await page.locator('#export').click();
    // A sheet from the bottom of the screen on a phone held upright.
    const menu = page.locator('#export-menu');
    await expect(menu.locator('.export-title')).toBeVisible();
    const sheet = (await menu.boundingBox())!;
    expect(Math.round(sheet.y + sheet.height)).toBe(640);
    /** Lines of text an element takes. */
    const lines = (selector: string) =>
      page.locator(selector).evaluate((e) => {
        const range = document.createRange();
        range.selectNodeContents(e);
        return new Set(
          [...range.getClientRects()].map((r) => Math.round(r.top)),
        ).size;
      });
    const fits = async (selector: string) => {
      const box = (await page.locator(selector).boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
      expect(box.y).toBeGreaterThanOrEqual(0);
    };
    for (const [format, action] of [
      ['gpx', '#download'],
      ['tcx', '#download-tcx'],
      ['fit', '#download-fit'],
    ]) {
      await page
        .locator(`input[name="export-format"][value="${format}"]`)
        .check();
      // One action and one note, those of the chosen format, each on one line.
      await expect(menu.locator('button[data-format]:visible')).toHaveCount(1);
      await expect(page.locator(action)).toBeVisible();
      expect(await lines(`${action} .button-label`)).toBe(1);
      expect(await lines(`p.export-note[data-format="${format}"]`)).toBe(1);
      await fits(action);
    }
    for (const id of ['#share', '#share-image', '#print-route']) {
      expect(await lines(`${id} .button-label > :first-child`)).toBe(1);
      expect(await lines(`${id} .export-note`)).toBe(1);
      await fits(id);
    }
    // Close leaves the sheet; the format chosen last is chosen again.
    await page.locator('#close-export').click();
    await expect(menu).toBeHidden();
    await page.reload();
    await importRide(page);
    await page.locator('#export').click();
    await expect(
      page.locator('input[name="export-format"][value="fit"]'),
    ).toBeChecked();
    await expect(page.locator('#download-fit')).toBeVisible();
    await expect(page.locator('#download')).toBeHidden();
  });
test('directions that fail without a connection are added once it returns', async ({
  page,
  context,
}) => {
  await setup(page);
  let offline = false;
  const matches = await mockMatch(page, () => offline);
  await page.goto(`${base}plan`);
  await importRide(page);
  offline = true;
  await context.setOffline(true);
  await openTab(page, 'itinerary');
  await expect(page.locator('#directions-status')).toHaveText(
    'No connection. Directions will be added when the connection returns.',
    { timeout: 15000 },
  );
  const asked = matches.length;
  await page.waitForTimeout(1500);
  expect(matches).toHaveLength(asked);
  offline = false;
  await context.setOffline(false);
  await expect(page.locator('#itinerary li').nth(1)).toContainText(
    'Turn right R. B',
    { timeout: 15000 },
  );
  await expect(page.locator('#directions-status')).toBeHidden();
});
test('download still works if persistent browser storage is unavailable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { value: undefined });
  });
  await setup(page);
  await fillPair(page);
  await page.locator('#route-name').fill('Temporary');
  await saveRoute(page);
  await expect(page.locator('#status')).toContainText('Could not save locally');
  await expect(page.locator('#download')).toBeEnabled();
});

test.beforeEach(async ({ page }) => {
  await mockRegion(page);
});

test.beforeEach(async ({ page }) => {
  await page.route('https://photon.komoot.io/**', (r) =>
    r.fulfill({ json: { features: [] } }),
  );
});

test('the chosen language survives the logo link, reloads and shared links', async ({
  page,
}) => {
  await setup(page);
  await fillPair(page);
  const routeStart = await page.locator('#location-0').inputValue();
  await setLanguage(page, 'pt-BR');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await page.locator('a.brand').click();
  await expect(page.locator('#location-0')).toHaveValue('');
  await expect(page.locator('#language')).toHaveValue('pt-BR');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await page.locator('#undo').click();
  await expect(page.locator('#location-0')).toHaveValue(routeStart);
  await expect(page.locator('#language')).toHaveValue('pt-BR');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await page.goto(`${base}plan`);
  await expect(page.locator('#language')).toHaveValue('pt-BR');
  await page.goto(base + encodeState({ ...defaults(), language: 'en' }));
  await expect(page.locator('#language')).toHaveValue('en-US');
  await page.goto(`${base}plan`);
  await expect(page.locator('#language')).toHaveValue('pt-BR');
  await page.goto(base + 'help');
  await expect(page.locator('#help-pt')).toBeVisible();
});

for (const language of ['en-US', 'pt-BR'] as const) {
  test(`the first notice of a page comes to a region already there, in ${language} (#563)`, async ({
    page,
  }) => {
    await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
    await mockRouting(page);
    await page.goto(twoPointLink(language));
    await routeReady(page);
    await expect(page.locator('#snackbar')).toHaveCount(0);
    await hearPage(page);
    await exportAs(page, 'download');
    const words =
      language === 'pt-BR'
        ? 'Download iniciado, sem elevação.'
        : 'Download started, without elevation.';
    await expect(page.locator('#snackbar .snackbar-message')).toHaveText(words);
    await heardOnce(page, words);
  });

  for (const width of [320, 1280])
    test(`Route ready names the points away from any road at ${width}px in ${language} (#563)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
      // The router puts the start on a road some 550 m north of it.
      let away = 0.005;
      const answer = (url: string) => {
        const json = osrmAnswer(url);
        json.waypoints[0].location = [
          json.waypoints[0].location[0],
          json.waypoints[0].location[1] + away,
        ];
        return json;
      };
      await page.route('**/route/v1/driving/**', (r) =>
        r.fulfill({ json: answer(r.request().url()) }),
      );
      const state = osrmFirstState();
      state.points = COAST_LOOP.points.slice(0, 2);
      await page.goto(
        `${base}${language === 'pt-BR' ? '?lang=pt-BR' : ''}${encodeState(state)}`,
      );
      await routeReady(page);
      await hearPage(page);
      const words =
        language === 'pt-BR'
          ? {
              off: 'Rota pronta. Fora da via: ponto 1.',
              ready: 'Rota pronta.',
              line: 'Fora da via: ponto 1 (',
            }
          : {
              off: 'Route ready. Off the road: point 1.',
              ready: 'Route ready.',
              line: 'Off the road: point 1 (',
            };
      await page.locator('#avoid-unpaved').evaluate((e: HTMLElement) => {
        e.click();
      });
      await expect(page.locator('#status')).toHaveText(words.off);
      await heardOnce(page, words.off);
      expect(await said(page)).not.toContain(words.ready);
      // The summary shows it, so the status takes no more room than before.
      await expect(page.locator('#summary-notes')).toContainText(words.line);
      await expect(page.locator('#status')).toHaveAttribute('data-quiet', '');
      await expect(page.locator('#panel-toggle')).not.toHaveClass(/saying/);
      // On the road, nothing is added.
      away = 0;
      await page.locator('#location-1').fill('-22.96, -43.21');
      await page.locator('#location-1').press('Tab');
      await expect(page.locator('#status')).toHaveText(words.ready);
      await heardOnce(page, words.ready);
    });
}
