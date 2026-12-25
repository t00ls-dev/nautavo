import { expect, test, type Page } from '@playwright/test';
import { encodeState } from '../src/core';
import {
  closeNetwork,
  COMPUTER,
  openArea,
  PHONE,
  pressMapTool,
  previewBase,
  reactOnly,
  requestsTo,
  routeReady,
  ROUTERS,
  serverFailure,
  taken,
} from './app-helpers';
import {
  EDITED,
  expectOnMap,
  fields,
  NAME,
  NEW_ONLY,
  putSaved,
  SAVED_ROAD,
} from './kept-route';
import { mapReady, overlayCount } from './map-helpers';

// Planning a route in the app of react/ (docs/TESTING.md), where the specs of
// the current app do not reach it: they change its language in Settings, which
// is another document here, or need what it does not have yet.

reactOnly();
test.afterEach(async ({ page }) => {
  await expect(page.locator('#app')).toHaveCount(1);
});

/** What draws on the map, a file apart (react/map/coming-map.ts). */
const MAP_FILE = /\/assets\/react-map-/;

const markers = (page: Page) => page.locator('.route-marker');

test.describe('on a phone', () => {
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

  test('a route is planned, edited, left for Saved and undone step by step', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await closeNetwork(page, { distance: 8000, duration: 600 });
    await putSaved(page);
    await page.goto('about:blank');
    await page.goto(`${previewBase}plan?lang=pt`);
    const asked = requestsTo(page, ROUTERS);
    // Start and destination by their fields, a stop with the crosshair.
    await page.locator('#location-0').fill('-22.93, -43.24');
    await page.locator('#location-1').fill('-22.97, -43.19');
    await page.locator('#location-1').press('Enter');
    await routeReady(page);
    await page.locator('#add').tap();
    await expect(page.locator('#location-2')).toHaveValue(
      '-22.970000, -43.190000',
    );
    await page.locator('#location-1').tap();
    await page
      .locator('#suggestions-1 [role="option"]', { hasText: 'mapa' })
      .tap();
    await page.locator('.placement-bar .primary').tap();
    await expect(markers(page)).toHaveCount(3);
    await routeReady(page);
    const three = await fields(page);
    await page.locator('#panel-toggle').tap();
    await page.locator('#reverse').tap();
    await routeReady(page);
    const reversed = [...three].reverse();
    expect(await fields(page)).toEqual(reversed);
    const requests = asked.length;

    // Saved and back: the same document, map, route and undo steps.
    const canvas = await page.locator('#map canvas').first().elementHandle();
    await openArea(page, 'saved');
    await openArea(page, 'plan');
    expect(await fields(page)).toEqual(reversed);
    expect(
      await page
        .locator('#map canvas')
        .first()
        .evaluate((now, before) => now === before, canvas),
    ).toBe(true);

    // Undo, one step after the other; the routes it knows are not asked again.
    await page.locator('#undo').tap();
    await expect.poll(() => fields(page)).toEqual(three);
    await routeReady(page);
    await page.locator('#undo').tap();
    await expect.poll(() => fields(page)).toEqual([three[0], '', three[2]]);
    await page.locator('#undo').tap();
    await expect.poll(() => fields(page)).toEqual([three[0], three[2]]);
    await routeReady(page);

    // A saved route over it: its own road, and nothing asked.
    await openArea(page, 'saved');
    await page.locator('.library-open').tap();
    await page.locator('#replace-confirm').tap();
    await expect(page.locator('#route-name')).toHaveValue(NAME);
    await expectOnMap(page, SAVED_ROAD, NEW_ONLY);
    await page.locator('#undo').tap();
    await expect.poll(() => fields(page)).toEqual([three[0], three[2]]);
    expect(asked).toHaveLength(requests);
  });
});

test('a failed calculation says so and Try again asks once more', async ({
  page,
}) => {
  await closeNetwork(page);
  let fail = true;
  await page.route(ROUTERS, (route) =>
    fail ? route.fulfill(serverFailure) : route.fallback(),
  );
  await page.goto(`${previewBase}plan?lang=pt${encodeState(EDITED)}`);
  const status = page.locator('#status');
  await expect(status).toHaveText(
    'Não foi possível calcular a rota agora. Confira os pontos ou tente de novo.',
    { timeout: 15000 },
  );
  await expect(status).toHaveClass('error');
  const again = page.locator('#calculate');
  await expect(again).toHaveAccessibleName('Tentar novamente');
  // Choosing a point is no edit: the button stays.
  await page.locator('#location-1').focus();
  await expect(again).toBeVisible();
  fail = false;
  await again.click();
  await routeReady(page);
  await expect(again).toBeHidden();
  await expect(status).toHaveText('Rota pronta.');
});

test('the road options are part of the route: asked of the router, in its link, undone', async ({
  page,
}) => {
  await closeNetwork(page);
  const costings: string[] = [];
  page.on('request', (request) => {
    const json = new URL(request.url()).searchParams.get('json');
    if (!json || !ROUTERS.test(request.url())) return;
    const { costing_options: of } = JSON.parse(json) as {
      costing_options: { auto: Record<string, unknown> };
    };
    costings.push(
      `${String(of.auto.use_highways)} ${String(of.auto.exclude_unpaved)}`,
    );
  });
  await page.goto(`${previewBase}plan${encodeState(EDITED)}`);
  await routeReady(page);
  const link = () => new URL(page.url()).hash;
  const before = link();
  await page.locator('#trip-options > summary').click();
  const unpaved = page.getByRole('switch', { name: 'Avoid unpaved roads' });
  await expect(unpaved).toBeChecked();
  await unpaved.uncheck();
  await expect(page.locator('#download')).toBeDisabled();
  await routeReady(page);
  expect(link()).not.toBe(before);
  expect(costings).toHaveLength(2);
  expect(costings[0]).toMatch(/ true$/);
  expect(costings[1]).toMatch(/ undefined$/);
  await page.locator('#undo').click();
  await expect(unpaved).toBeChecked();
  expect(link()).toBe(before);
  // Locked, a switch says why it stays.
  await pressMapTool(page, 'lock');
  await unpaved.click();
  await expect(unpaved).toBeChecked();
  await expect(page.locator('#status')).toHaveText(
    'Route locked. Unlock editing to change it.',
  );
});

test('Plan opened from Settings is this one, with the route and the language chosen there', async ({
  page,
}) => {
  await closeNetwork(page);
  await page.goto(`${previewBase}plan${encodeState(EDITED)}`);
  await routeReady(page);
  await openArea(page, 'settings');
  await page.locator('#language').selectOption('pt');
  await openArea(page, 'plan');
  await expect(page.locator('#plan-title')).toHaveText('Planeje uma rota');
  await routeReady(page);
  expect(await fields(page)).toEqual(EDITED.points.map(({ name }) => name));
});

test("a saved route opened from its list keeps the panel's scroll and goes to the title of Plan", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 480 });
  await closeNetwork(page);
  await putSaved(page);
  await page.goto('about:blank');
  await page.goto(`${previewBase}saved`);
  await page.locator('.library-open').click();
  await routeReady(page);
  const panel = page.locator('#route-panel');
  for (const top of [0, 40, 57, 90]) {
    await panel.evaluate((e, top) => {
      e.scrollTop = top;
    }, top);
    const before = await panel.evaluate((e) => e.scrollTop);
    await openArea(page, 'saved');
    await page.locator('.library-open').click();
    await expect(panel.locator(':scope > h1')).toBeFocused();
    expect(await panel.evaluate((e) => e.scrollTop)).toBe(before);
  }
});

for (const [width, height] of [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 932],
  [568, 320],
  [844, 390],
  [1280, 800],
  [1920, 1080],
])
  for (const language of ['en', 'pt'])
    test(`the panel, its notices and the map's tools fit at ${width}x${height} in ${language}`, async ({
      page,
      context,
    }) => {
      await page.setViewportSize({ width, height });
      await closeNetwork(page, { distance: 2_100_000 });
      const long = 'Praça Governador Doutor Rubens Figueiredo Alcântara Neto';
      const state = {
        ...EDITED,
        name: `${long}, ${long}`,
        points: EDITED.points.map((point) => ({ ...point, name: long })),
      };
      await page.goto(
        `${previewBase}plan?lang=${language}${encodeState(state)}`,
      );
      await routeReady(page);
      await mapReady(page);
      await page.locator('#undo').waitFor({ state: 'attached' });
      await page.locator('#trip-options > summary').click();
      await page.locator('#reverse').click();
      await routeReady(page);
      await pressMapTool(page, 'lock');
      await context.setOffline(true);
      for (const id of ['lock-notice', 'offline-notice'])
        await expect(page.locator(`#${id}`)).toBeVisible();
      const wrong = await page.evaluate(() => {
        const found: string[] = [];
        const page = document.scrollingElement!;
        if (page.scrollWidth > innerWidth) found.push('the page scrolls aside');
        const panel = document.querySelector('#route-panel')!;
        const { left, right } = panel.getBoundingClientRect();
        for (const element of panel.querySelectorAll<HTMLElement>(
          'button, input:not([type="checkbox"]), textarea, p, h2, dt, dd, label, summary',
        )) {
          const box = element.getBoundingClientRect();
          // Drawn for screen readers alone, or not at all.
          if (box.width <= 1) continue;
          const name = `${element.tagName} ${element.id || element.className}`;
          // The tabs of the route scroll aside in a row of their own.
          if (
            !element.closest('.route-tabs') &&
            (box.left < left - 0.5 || box.right > right + 0.5)
          )
            found.push(`${name} leaves the panel`);
          if (
            !element.matches('input, .icon-control, .point-number') &&
            element.scrollWidth > element.clientWidth + 1
          )
            found.push(`${name} is cut`);
        }
        const boxes = [
          ...document.querySelectorAll('.map-control button, #sheet'),
        ].flatMap((element) => {
          const box = element.getBoundingClientRect();
          return box.width ? [{ element, box }] : [];
        });
        for (const [i, a] of boxes.entries())
          for (const b of boxes.slice(i + 1))
            if (
              a.box.left < b.box.right - 0.5 &&
              b.box.left < a.box.right - 0.5 &&
              a.box.top < b.box.bottom - 0.5 &&
              b.box.top < a.box.bottom - 0.5
            )
              found.push(`${a.element.id} over ${b.element.id}`);
        return found;
      });
      expect(wrong).toEqual([]);
    });

// `COMPUTER` is where a map takes a press of the mouse for a point.
test('the note of the map asks for the next point and says when the route is locked', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  await closeNetwork(page);
  await page.goto(`${previewBase}plan?lang=pt`);
  await mapReady(page);
  const note = page.locator('#map-note');
  await expect(note).toHaveText('Defina o início no mapa');
  await page.locator('#map').click({ position: { x: 200, y: 300 } });
  await expect(note).toHaveText('Defina o destino no mapa');
  await page.locator('#map').click({ position: { x: 400, y: 400 } });
  await routeReady(page);
  await expect(note).toBeHidden();
  await pressMapTool(page, 'lock');
  await expect(note).toHaveText(
    'Rota bloqueada. Desbloqueie a edição para alterá-la.',
  );
  await page.locator('#unlock').click();
  await expect(page.locator('#lock')).toBeFocused();
  await expect(note).toBeHidden();
});

test('the panel plans while the map is on its way, and the map then shows what was planned', async ({
  page,
}) => {
  await closeNetwork(page, { distance: 8000, duration: 600 });
  let arrive!: () => void;
  const held = new Promise<void>((resolve) => (arrive = resolve));
  await page.route(MAP_FILE, async (route) => {
    await held;
    await route.continue();
  });
  const profiles = requestsTo(page, /\/v1\/elevation\?/);
  await page.goto(`${previewBase}plan`);
  await page.locator('#location-0').fill('-22.93, -43.24');
  await page.locator('#location-1').fill('-22.97, -43.19');
  await page.locator('#location-1').press('Enter');
  await routeReady(page);
  await page.locator('.ascent-show').click();
  await expect(markers(page)).toHaveCount(0);
  expect(profiles).toEqual([]);
  arrive();
  await mapReady(page);
  await expect(markers(page)).toHaveCount(2);
  await expect.poll(() => overlayCount(page, 'rg-route')).toBeGreaterThan(0);
  // The ascent was asked for meanwhile, and is not forgotten.
  await expect.poll(() => profiles.length).toBe(1);
});

test('a tool of the map pressed while the map is on its way does its work once it is there', async ({
  page,
}) => {
  await closeNetwork(page);
  let come = () => {};
  const wait = new Promise<void>((resolve) => (come = resolve));
  await page.route(MAP_FILE, async (route) => {
    await wait;
    await route.continue();
  });
  await page.goto(`${previewBase}plan`, { waitUntil: 'domcontentloaded' });
  await taken(page);
  await page.locator('#layers-toggle').click();
  await expect(page.locator('#layers-menu')).toBeHidden();
  come();
  await expect(page.locator('#layers-menu')).toBeVisible();
  // Once only.
  await page.keyboard.press('Escape');
  await expect(page.locator('#layers-menu')).toBeHidden();
  await mapReady(page);
  await expect(page.locator('#layers-menu')).toBeHidden();
});

test('a map that did not load without a connection says so and comes once it returns', async ({
  page,
}) => {
  await closeNetwork(page, { distance: 8000, duration: 600 });
  const asked = requestsTo(page, MAP_FILE);
  await page.route(MAP_FILE, (route) => route.abort('internetdisconnected'));
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => (window as { back?: boolean }).back === true,
    }),
  );
  await page.goto(`${previewBase}plan`);
  await expect(page.locator('#map-no-style')).toBeVisible();
  await page.locator('#location-0').fill('-22.93, -43.24');
  await page.locator('#location-0').press('Enter');
  // By the page, ahead, and by the app, which may still find that one under way.
  const { length: before } = asked;
  expect(before).toBeLessThanOrEqual(2);
  await page.unroute(MAP_FILE);
  await page.evaluate(() => {
    (window as { back?: boolean }).back = true;
    window.dispatchEvent(new Event('online'));
  });
  await mapReady(page);
  await expect(page.locator('#map-no-style')).toBeHidden();
  await expect(markers(page)).toHaveCount(1);
  expect(asked).toHaveLength(before + 1);
});
