import { test, expect, type Locator, type Page } from '@playwright/test';
import { mapCanvas, turnMap } from './map-helpers';
import { chooseUnits } from './unit-settings';
import { decodeState, defaults, encodeState } from '../src/core';
import {
  base,
  coveredControls,
  mockRouting,
  mockRegion,
  overlapping,
  setLanguage,
  openTripOptions,
  openTab,
  valhallaAnswer,
  pressMapTool,
  pagePaths,
  serverFailure,
  twoPointLink,
  PLANNER_OVERLAYS,
  openArea,
  taken,
  hearPage,
  heardOnce,
  said,
  routeReady,
} from './app-helpers';
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (route) => route.fulfill({ status: 204 }));
  await mockRegion(page);
  await page.route('https://photon.komoot.io/**', (r) =>
    r.fulfill({ json: { features: [] } }),
  );
});
const sheetHeight = async (page: Page) =>
  Math.round((await page.locator('#sheet').boundingBox())!.height);

test('trip options are available before a route exists', async ({ page }) => {
  await page.goto(base);
  // Not on the empty planner (#306): from the first point on, closed.
  await expect(page.locator('#trip-options')).toBeHidden();
  await page.locator('#location-0').fill('-22.97, -43.18');
  await page.locator('#location-0').press('Tab');
  await expect(page.locator('#summary')).toBeHidden();
  await openTripOptions(page);
  for (const id of ['departure', 'average-speed', 'prefer'])
    await expect(page.locator(`#trip-options #${id}`)).toBeVisible();
  // Units moved to Settings and apply at once.
  await expect(page.locator('#trip-options select')).toHaveCount(0);
  await chooseUnits(page, { distance: 'imperial' });
  await expect(page.locator('#speed-unit')).toHaveText('mph');
});

/** A route of two points with the given road options, as a link. */
function roadOptionsLink(options: { prefer: boolean; avoidUnpaved?: false }) {
  const state = { ...defaults(), ...options };
  state.points = [
    { name: 'Start', coord: [-22.93, -43.24] },
    { name: 'Destination', coord: [-22.93, -43.22] },
  ];
  return base + encodeState(state);
}
/** The Valhalla `/route` costing of each request, in order. */
function valhallaCostings(page: Page) {
  const costings: Record<string, unknown>[] = [];
  page.on('request', (request) => {
    const json = /\/route\?json=/.test(request.url())
      ? new URL(request.url()).searchParams.get('json')
      : null;
    if (json)
      costings.push(
        (JSON.parse(json) as { costing_options: { auto: object } })
          .costing_options.auto as Record<string, unknown>,
      );
  });
  return costings;
}

test('Avoid unpaved roads is on by default, asks Valhalla to exclude them, and off stays in the link (#38)', async ({
  page,
}) => {
  // Midday in Rio, so the automatic departure is in daylight and the
  // Attention row has nothing in the dark to show.
  await page.clock.setFixedTime(new Date('2026-11-07T15:00:00Z'));
  // Too short to be a detour, so nothing is compared.
  await mockRouting(page, { distance: 2100 });
  const costings = valhallaCostings(page);
  // On by default, even without Prefer main roads: Valhalla routes first.
  await page.goto(roadOptionsLink({ prefer: false }));
  await expect(page.locator('#download')).toBeEnabled();
  expect(costings).toEqual([
    { use_highways: 0.5, use_ferry: 0.9, exclude_unpaved: true },
  ]);
  await expect(page.locator('#trip-line > span').nth(1)).toHaveText(
    'Avoid unpaved',
  );
  await setLanguage(page, 'pt');
  await expect(page.locator('#trip-line > span').nth(1)).toHaveText(
    'Evitar sem asfalto',
  );
  await setLanguage(page, 'en');
  // Valhalla avoided them: the Attention row only says what it would check,
  // without amber, until a tap loads it.
  await expect(page.locator('#attention-alert')).toHaveText(
    'AttentionSteep grades, unpaved roads and the dark',
  );
  await expect(page.locator('#attention-alert')).toHaveClass(
    /route-alert-calm/,
  );
  // Off, with Prefer main roads off too, OSRM routes again and the link
  // keeps the choice.
  await openTripOptions(page);
  await expect(page.locator('#avoid-unpaved')).toBeChecked();
  await page.getByRole('switch', { name: 'Avoid unpaved roads' }).click();
  await expect
    .poll(() => decodeState(new URL(page.url()).hash).avoidUnpaved)
    .toBe(false);
  await expect(page.locator('#download')).toBeEnabled();
  expect(costings).toHaveLength(1);
  await page.locator('#trip-options > summary').click();
  await expect(page.locator('#trip-line > span')).toHaveCount(1);
  // Undo restores the route with the option.
  await page.locator('#undo').click();
  await expect(page.locator('#trip-line > span')).toHaveCount(2);
  expect(decodeState(new URL(page.url()).hash)).not.toHaveProperty(
    'avoidUnpaved',
  );
});

test('a route that could not avoid unpaved roads says so in the Attention row, which shows it on the map (#38)', async ({
  page,
}) => {
  await mockRouting(page);
  // Valhalla fails: OSRM, which cannot exclude them, answers.
  await page.route(/\/route\?json=/, (r) => r.fulfill(serverFailure));
  await page.goto(roadOptionsLink({ prefer: true }));
  const alert = page.locator('#attention-alert');
  await expect(alert).toContainText('This route may use unpaved roads.', {
    timeout: 15000,
  });
  await expect(alert).not.toHaveClass(/route-alert-calm/);
  await alert.click();
  await page.locator('#layers-toggle').click();
  await expect(page.locator('[data-coloring="attention"]')).toHaveAttribute(
    'aria-checked',
    'true',
  );
});

for (const language of ['en', 'pt'] as const)
  for (const router of ['Valhalla', 'OSRM'] as const)
    test(`a ${router} route with a ferry says so and shows the crossings at 320px in ${language}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await mockRouting(page, {
        distance: 2100,
        legs: [
          {
            steps: [
              {
                distance: 2100,
                duration: 900,
                mode: 'ferry',
                maneuver: { type: 'notification' },
              },
            ],
          },
        ],
      });
      await page.route(/\/route\?json=/, (r) => {
        if (router === 'OSRM') return r.fulfill(serverFailure);
        const answer = valhallaAnswer(r.request().url(), { distance: 2100 });
        answer.trip.legs[0].maneuvers[0].type = 28;
        return r.fulfill({ json: answer });
      });
      await page.goto(roadOptionsLink({ prefer: true }));
      await setLanguage(page, language);
      const alert = page.locator('#ferry-alert');
      await expect(alert).toHaveText(
        language === 'en' ? 'This route uses a ferry.' : 'Esta rota usa balsa.',
        { timeout: 15000 },
      );
      expect(await alert.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(
        true,
      );
      await expect(page.locator('#itinerary')).toContainText(
        language === 'en' ? 'Take the ferry' : 'Pegue a balsa',
      );
      await alert.click();
      await page.locator('#layers-toggle').click();
      await expect(page.locator('[data-coloring="crossings"]')).toHaveAttribute(
        'aria-checked',
        'true',
      );
    });

/** Valhalla answers 40 km avoiding unpaved roads and `plain` meters without. */
async function mockDetour(page: Page, plain: number) {
  await mockRouting(page);
  await page.route(/\/route\?json=/, (r) =>
    r.fulfill({
      json: valhallaAnswer(r.request().url(), {
        distance: r.request().url().includes('exclude_unpaved') ? 40000 : plain,
      }),
    }),
  );
}

test('a long detour to avoid unpaved roads says so and a tap allows them', async ({
  page,
}) => {
  await mockDetour(page, 4000);
  const costings = valhallaCostings(page);
  await page.goto(roadOptionsLink({ prefer: true }));
  const alert = page.locator('#detour-alert');
  await expect(alert.locator('.route-alert-title')).toHaveText(
    'Avoiding unpaved roads adds 36\u00a0km.',
  );
  expect(costings).toHaveLength(2);
  await alert.click();
  await expect(alert).toBeHidden();
  await expect(page.locator('#summary-content')).toContainText('4\u00a0km');
  expect(decodeState(new URL(page.url()).hash).avoidUnpaved).toBe(false);
  // The route without the option was already in the cache.
  expect(costings).toHaveLength(2);
  // Undo brings the route and its notice back without asking again.
  await page.locator('#undo').click();
  await expect(alert).toBeVisible();
  expect(costings).toHaveLength(2);
  // The map's editing lock keeps the route.
  await pressMapTool(page, 'lock');
  await alert.click();
  expect(decodeState(new URL(page.url()).hash)).not.toHaveProperty(
    'avoidUnpaved',
  );
});

test('a route avoiding unpaved roads with no real detour shows no notice', async ({
  page,
}) => {
  await mockDetour(page, 38000);
  const costings = valhallaCostings(page);
  await page.goto(roadOptionsLink({ prefer: true }));
  await expect.poll(() => costings.length).toBe(2);
  await page.waitForTimeout(500);
  await expect(page.locator('#detour-alert')).toBeHidden();
});

for (const language of ['en', 'pt'] as const)
  test(`the detour notice fits at 320px in ${language}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await mockDetour(page, 4000);
    await page.goto(roadOptionsLink({ prefer: true }));
    await setLanguage(page, language);
    const alert = page.locator('#detour-alert');
    await expect(alert).toBeVisible();
    if (language === 'pt')
      await expect(alert).toContainText(
        'Evitar vias sem asfalto acrescenta 36\u00a0km.',
      );
    expect(await alert.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(
      true,
    );
  });

for (const width of [320, 360, 390, 430])
  for (const language of ['en', 'pt'] as const)
    test(`the trip line keeps its lines whole, and its parts at any speed, at ${width}px in ${language} (#38)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.clock.setFixedTime(new Date('2026-11-07T10:00:00Z'));
      await mockRouting(page);
      const state = decodeState(
        new URL(roadOptionsLink({ prefer: true })).hash,
      );
      // A departure weeks ahead, the longest form: with the day and month.
      state.departure = '2026-11-25T23:30:00.000Z';
      state.language = language;
      const oneLine = (selector: string) =>
        page
          .locator(selector)
          .evaluateAll((elements) =>
            elements.every(
              (e) =>
                e.getBoundingClientRect().height <
                parseFloat(getComputedStyle(e).lineHeight) * 1.5,
            ),
          );
      // In miles at the default speed, each line is whole.
      await page.addInitScript(() => {
        if (!localStorage.getItem('distance-units'))
          localStorage.setItem('distance-units', 'imperial');
      });
      await page.goto(base + encodeState(state));
      await expect(page.locator('#download')).toBeEnabled();
      await expect(page.locator('#trip-line > span')).toHaveCount(2);
      expect(await oneLine('#trip-line > span')).toBe(true);
      // The clock shows beside them from 360 px; at 320 px it steps aside.
      const clock = page.locator('#trip-options > summary > .button-icon');
      if (width < 340) await expect(clock).toBeHidden();
      else await expect(clock).toBeVisible();
      // At the top speed, a line may break between its parts, never inside.
      await page.evaluate(() => {
        localStorage.setItem('distance-units', 'metric');
        localStorage.setItem('average-speed', '120');
      });
      await page.reload();
      await expect(page.locator('#download')).toBeEnabled();
      await expect(page.locator('#trip-line')).toContainText('120');
      expect(await oneLine('#trip-line > span > span')).toBe(true);
      const box = (await page.locator('#trip-options').boundingBox())!;
      const line = (await page.locator('#trip-line').boundingBox())!;
      expect(line.x + line.width).toBeLessThanOrEqual(box.x + box.width);
    });

test("a route that comes before the page is idle is written in this device's units and speed", async ({
  page,
}) => {
  await mockRouting(page);
  await page.addInitScript(() => {
    localStorage.setItem('distance-units', 'imperial');
    // The page is never idle.
    window.requestIdleCallback = () => 0;
  });
  await page.goto(roadOptionsLink({ prefer: true }));
  await expect(page.locator('#download')).toBeEnabled();
  await expect(page.locator('#trip-line')).toContainText('13\u00a0mph');
  await expect(page.locator('#summary')).toContainText('26.1\u00a0mi');
});

test('a speed chosen before the first route stays where the browser keeps nothing', async ({
  page,
}) => {
  await mockRouting(page);
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
    // The page is idle as soon as it asks, and says so.
    window.requestIdleCallback = (task) => {
      task({ didTimeout: false, timeRemaining: () => 10 });
      document.documentElement.dataset.idle = 'yes';
      return 0;
    };
  });
  await page.goto(`${base}plan`);
  await expect(page.locator('html')).toHaveAttribute('data-idle', 'yes');
  await page.locator('#location-0').fill('-22.93, -43.24');
  await page.locator('#location-0').press('Tab');
  await openTripOptions(page);
  const speed = page.locator('#average-speed');
  await speed.focus();
  for (let press = 0; press < 5; press++) await speed.press('ArrowRight');
  const chosen = (await page.locator('#average-speed-value').textContent())!;
  expect(chosen).toContain('25');
  await page.locator('#location-1').fill('-22.93, -43.22');
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#download')).toBeEnabled();
  await expect(page.locator('#average-speed-value')).toHaveText(chosen);
});

for (const width of [320, 390, 430])
  for (const language of ['en', 'pt'] as const)
    test(`the trip options' switches keep their names whole beside the switch at ${width}px in ${language}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await mockRouting(page);
      const state = decodeState(
        new URL(roadOptionsLink({ prefer: true })).hash,
      );
      state.language = language;
      await page.goto(base + encodeState(state));
      await expect(page.locator('#download')).toBeEnabled();
      await openTripOptions(page);
      const rows = page.locator('#trip-options .switch-row');
      await expect(rows).toHaveCount(3);
      await expect(page.locator('#route-options-heading')).toHaveText(
        language === 'pt' ? 'Vias' : 'Roads',
      );
      const card = (await page.locator('#trip-options').boundingBox())!;
      for (const row of await rows.all()) {
        const name = (await row.locator('span').boundingBox())!;
        const knob = (await row.getByRole('switch').boundingBox())!;
        const box = (await row.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
        // One line, left of the switch, which stays inside the card.
        expect(name.height).toBeLessThan(30);
        expect(name.x + name.width).toBeLessThanOrEqual(knob.x);
        expect(knob.x + knob.width).toBeLessThanOrEqual(card.x + card.width);
      }
      // A tap anywhere on the row switches it.
      await rows.nth(1).click({ position: { x: 60, y: 20 } });
      await expect(page.locator('#prefer')).not.toBeChecked();
    });

for (const width of [320, 390])
  for (const language of ['en', 'pt'] as const)
    test(`Services in Settings show each result and keep every row on one line at ${width}px in ${language} (#51)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await mockRouting(page);
      // Valhalla fails: OSRM, the fallback, answers.
      await page.route(/\/route\?json=/, (r) => r.fulfill(serverFailure));
      const state = decodeState(
        new URL(roadOptionsLink({ prefer: true })).hash,
      );
      state.language = language;
      await page.goto(base + encodeState(state));
      await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
      await openArea(page, 'settings');
      const groups = page.locator('.service-group');
      await expect(groups).toHaveCount(4);
      for (const summary of await groups.locator('summary').all())
        await summary.click();
      const routes = groups.first();
      await expect(routes.locator('.service-mark')).toHaveAttribute(
        'data-state',
        'error',
      );
      // The server's failure, as the site's proxy answers it.
      await expect(routes.locator('.service-problem').first()).toHaveText(
        'HTTP 502',
      );
      await expect(routes.locator('.service-note')).toHaveText(
        language === 'pt'
          ? 'A última rota veio do OSRM, a reserva.'
          : 'The last route came from OSRM, the fallback.',
      );
      // Nothing is asked for it: search was never used.
      await expect(groups.nth(1).locator('.service-mark')).toHaveAttribute(
        'data-state',
        'idle',
      );
      // Every group name and status, service name and status, request count
      // and limit stays on one line, and nothing runs past the dialog.
      const oneLine = await page
        .locator(
          '.service-group > summary > span:not(.service-mark), .service-head > span, .service-usage > span, .service-bar > span',
        )
        .evaluateAll((elements) =>
          elements
            .filter((e) => {
              const style = getComputedStyle(e);
              const line = Math.max(
                parseFloat(style.lineHeight) || 0,
                1.3 * parseFloat(style.fontSize),
              );
              return e.getBoundingClientRect().height > line * 1.5;
            })
            .map((e) => e.textContent),
        );
      expect(oneLine).toEqual([]);
      expect(
        await page.locator('#settings-area').evaluate((d) => {
          const body = d.querySelector('.services-section')!;
          return body.scrollWidth <= body.clientWidth;
        }),
      ).toBe(true);
    });

test('settings are an area of the main navigation, left only for another one', async ({
  page,
}) => {
  await page.goto(base);
  const area = page.getByRole('region', { name: 'Settings' });
  await expect(area).toBeHidden();
  await openArea(page, 'settings');
  await expect(area).toBeVisible();
  await expect(page.locator('#settings-title')).toBeFocused();
  // An area is no layer: Escape leaves it where it is.
  await page.keyboard.press('Escape');
  await expect(area).toBeVisible();
  await page.locator('#nav-plan').click();
  await expect(area).toBeHidden();
  await setLanguage(page, 'pt');
  await expect(page.locator('#nav-settings')).toHaveAccessibleName('Ajustes');
});

for (const [width, language] of [
  [320, 'pt'],
  [320, 'en'],
  [1280, 'en'],
] as const)
  test(`settings come in sections, without servers or JSON, at ${width}px in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto(base);
    await setLanguage(page, language);
    await openArea(page, 'settings');
    const dialog = page.locator('#settings-area');
    // What applies at once comes first, in sections (#211).
    await expect(dialog.locator('.settings-section > h2')).toHaveText(
      language === 'pt'
        ? ['Geral', 'Mapa e pontos', 'Navegação', 'Backup', 'Serviços']
        : ['General', 'Map and points', 'Navigation', 'Backup', 'Services'],
    );
    // The language lives here, not in the header (#304), and every
    // row's name keeps to one line.
    await expect(page.locator('header #language')).toHaveCount(0);
    await expect(page.locator('#language')).toBeVisible();
    const lines = await dialog
      .locator('.settings-row > label, .settings-row > span > span')
      .evaluateAll((spans) =>
        spans
          .filter((e) => e.getClientRects().length)
          .map((e) =>
            Math.round(
              e.getBoundingClientRect().height /
                parseFloat(getComputedStyle(e).lineHeight),
            ),
          ),
      );
    expect(lines).toEqual(Array(lines.length).fill(1));
    expect(lines.length).toBeGreaterThan(7);
    // The app chooses its servers and imagery: only the backup is a file.
    await expect(
      dialog.locator('input[type=url], textarea, .settings-advanced'),
    ).toHaveCount(0);
    await expect(
      dialog.locator('[aria-labelledby="settings-map"] #detect-region'),
    ).toBeVisible();
    // A unit change applies without Apply.
    await page.locator('#distance-units').selectOption('imperial');
    await expect(page.locator('#settings-area')).toBeVisible();
    const escaped = await dialog.evaluate((d) => {
      const box = d.getBoundingClientRect();
      return [...d.querySelectorAll('h2,summary,label,button,select,input')]
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return r.width && (r.left < box.left || r.right > box.right + 0.5);
        })
        .map((e) => e.id || e.textContent);
    });
    expect(escaped).toEqual([]);
  });

test('wide screens collapse the side panel from its header', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(base);
  await taken(page);
  const map = () => page.locator('#map').boundingBox();
  // Beside the main navigation's 96 px rail and the 400 px panel.
  expect((await map())!.width).toBe(784);
  await page.locator('#panel-toggle').click();
  await expect(page.locator('#route-panel')).toBeHidden();
  await expect.poll(async () => (await map())!.width).toBe(1184);
  await expect(page.locator('#panel-toggle')).toBeVisible();
  await page.locator('#panel-toggle').click();
  await expect(page.locator('#location-0')).toBeVisible();
});

test.describe('bottom sheet', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test('closed sheet keeps status and the route actions, Import always among them', async ({
    page,
  }) => {
    await mockRouting(page);
    await page.goto(base);
    // Of two presses before the app answers, only the last one is kept.
    await taken(page);
    // The empty planner has no route actions yet (#306), only Import with
    // its words, and its closed sheet keeps the prompt.
    await expect(page.locator('#save-route')).toBeHidden();
    await expect(page.locator('#export')).toBeHidden();
    await expect(page.locator('.import-button')).toHaveText(
      'Import GPX, FIT or TCX',
    );
    await expect(page.locator('.import-button .button-label')).toBeVisible();
    await page.locator('#panel-toggle').click();
    await expect(page.locator('#peek-status')).toHaveText(
      'Set your start and destination.',
    );
    await page.locator('#panel-toggle').click();
    await page.locator('#location-0').fill('-22.97, -43.18');
    await page.locator('#location-0').press('Tab');
    await page.locator('#location-1').fill('-23.02, -43.48');
    await page.locator('#location-1').press('Tab');
    await expect(page.locator('#summary')).toBeVisible();
    await page.locator('#panel-toggle').click();
    await expect(page.locator('#route-panel')).toBeHidden();
    // Save route and Export (#301); the name is asked when saving.
    await expect(page.locator('#save-route')).toBeVisible();
    await expect(page.locator('#export')).toBeVisible();
    await expect(page.locator('#route-name')).toBeHidden();
    // Import stays in the bar as an icon, the same place as before a route.
    const importer = page.locator('#import');
    await expect(importer).toHaveAccessibleName('Import GPX, FIT or TCX');
    await expect(page.locator('.import-button')).toBeVisible();
    await expect(page.locator('.import-button .button-label')).toBeHidden();
    const bar = await page.locator('.export-actions').boundingBox();
    const box = await page.locator('.import-button').boundingBox();
    expect(Math.abs(box!.x + box!.width - (bar!.x + bar!.width))).toBeLessThan(
      1,
    );
    await page.locator('#export').click();
    await expect(page.locator('#share')).toBeVisible();
    // A tap on the dimmed page above the sheet closes it, and reaches
    // nothing under it.
    const before = await page.evaluate(() => location.hash);
    await page.mouse.click(200, 100);
    await expect(page.locator('#export-menu')).toBeHidden();
    expect(await page.evaluate(() => location.hash)).toBe(before);
  });

  test('the open sheet shows the status once, at the top, and Calculate route spans its row', async ({
    page,
  }) => {
    await page.goto(base);
    await taken(page);
    const message =
      'Route imported. Edits recalculate only the changed sections.';
    // Calculate route as after a failed calculation, when it shows (#296).
    await page.evaluate((text) => {
      const { planner } = window as unknown as {
        planner: { say(text: string): void };
      };
      planner.say(text);
      document.getElementById('calculate')!.hidden = false;
    }, message);
    const peek = page.locator('#peek-status');
    await expect(peek).toHaveText(message);
    // Whole in up to two lines, not cut off.
    const lines = await peek.evaluate((element) => ({
      clipped: element.scrollHeight > element.clientHeight + 1,
      count: Math.round(
        element.clientHeight / parseFloat(getComputedStyle(element).lineHeight),
      ),
    }));
    expect(lines).toEqual({ clipped: false, count: 2 });
    // The panel row keeps the live region for screen readers only.
    const status = page.locator('#status');
    await expect(status).toHaveAttribute('aria-live', 'polite');
    expect((await status.boundingBox())!.width).toBeLessThanOrEqual(1);
    // The whole row, at the standard control height (#206).
    const row = (await page.locator('.status-row').boundingBox())!,
      calculate = (await page.locator('#calculate').boundingBox())!;
    expect(Math.abs(calculate.width - row.width)).toBeLessThanOrEqual(1);
    expect(calculate.height).toBe(44);
  });
  test('dragging the handle moves between closed, half and full height', async ({
    page,
    context,
  }) => {
    await page.goto(base);
    await taken(page);
    // Heights of the 780 px above the main navigation's bar: 55% half open,
    // all but the top 60 px full.
    const half = await sheetHeight(page);
    expect(half).toBe(429);
    const session = await context.newCDPSession(page);
    const drag = async (to: number) => {
      const handle = (await page.locator('#panel-toggle').boundingBox())!;
      const from = handle.y + 10;
      const touch = (
        type: 'touchStart' | 'touchMove' | 'touchEnd',
        y?: number,
      ) =>
        session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: y === undefined ? [] : [{ x: 195, y }],
        });
      await touch('touchStart', from);
      for (let step = 1; step <= 8; step++)
        await touch('touchMove', from + ((to - from) * step) / 8);
      await touch('touchEnd');
    };
    await drag(70);
    await expect(page.locator('body')).toHaveClass(/sheet-full/);
    await expect.poll(() => sheetHeight(page)).toBe(720);
    await expect(page.locator('#route-panel')).toBeVisible();
    await drag(420);
    await expect(page.locator('body')).not.toHaveClass(/sheet-full/);
    await expect.poll(() => sheetHeight(page)).toBe(half);
    await drag(830);
    await expect(page.locator('#route-panel')).toBeHidden();
    await expect(page.locator('#panel-toggle')).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    // The first tap after a drag still toggles, and reopens at the last open
    // height; browsers may drop the click of that tap.
    await page.locator('#panel-toggle').tap();
    await expect(page.locator('#route-panel')).toBeVisible();
    await expect.poll(() => sheetHeight(page)).toBe(half);
    await drag(70);
    await expect.poll(() => sheetHeight(page)).toBe(720);
    await page.locator('#panel-toggle').tap();
    await expect(page.locator('#route-panel')).toBeHidden();
  });

  for (const route of [false, true])
    test(`a drag never takes the sheet below its closed height, ${route ? 'with' : 'without'} a route`, async ({
      page,
      context,
    }) => {
      await mockRouting(page);
      await page.goto(route ? twoPointLink('pt') : `${base}plan?lang=pt`);
      await taken(page);
      if (route)
        await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
      const handle = page.locator('#panel-toggle');
      const panel = page.locator('#route-panel');
      const actions = route
        ? ['#save-route', '#export', '.import-button']
        : ['.import-button'];
      const stands = () =>
        page.evaluate(() => {
          const box = (id: string) => {
            const { top, bottom } = document
              .getElementById(id)!
              .getBoundingClientRect();
            return [top, bottom].map(Math.round);
          };
          return { sheet: box('sheet'), bar: box('action-bar') };
        });
      const session = await context.newCDPSession(page);
      const touch = (
        type: 'touchStart' | 'touchMove' | 'touchEnd',
        y?: number,
      ) =>
        session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: y === undefined ? [] : [{ x: 195, y }],
        });
      const start = async (on: string) => {
        const box = (await page.locator(on).boundingBox())!;
        const y = box.y + 10;
        await touch('touchStart', y);
        return y;
      };
      const still = () => expect.poll(() => sheetHeight(page));
      await handle.click();
      await expect(panel).toBeHidden();
      await still().toBeLessThan(150);
      const closed = await stands();
      const nav = (await page.locator('#app-nav').boundingBox())!;
      expect(closed.bar[1]).toBe(Math.round(nav.y));
      // Held and pulled down from closed, it does not move.
      const from = await start('#panel-toggle');
      for (const down of [10, 40, 90, 140]) {
        await touch('touchMove', Math.min(843, from + down));
        expect(await stands(), `${down} down`).toEqual(closed);
        for (const action of actions)
          await expect(page.locator(action)).toBeInViewport({ ratio: 1 });
      }
      await touch('touchEnd');
      await expect(panel).toBeHidden();
      expect(await stands()).toEqual(closed);
      // From open, by the handle and by the panel itself: it stops there too,
      // its actions whole all the way, and the same drag opens it again.
      for (const on of ['#panel-toggle', '#route-panel']) {
        await handle.click();
        await expect(panel).toBeVisible();
        await still().toBe(429);
        const top = await start(on);
        for (let y = top + 12; y < 843; y += 12) {
          await touch('touchMove', y);
          const { sheet, bar } = await stands();
          expect(bar[1], `${on} at ${y}`).toBeLessThanOrEqual(closed.bar[1]);
          expect(sheet[0]).toBeLessThanOrEqual(closed.sheet[0]);
        }
        expect(await stands()).toEqual(closed);
        await touch('touchMove', top);
        await touch('touchEnd');
        await expect(panel).toBeVisible();
        await still().toBe(429);
        await start(on);
        for (let y = top + 60; y < 843; y += 60) await touch('touchMove', y);
        await touch('touchEnd');
        await expect(panel).toBeHidden();
        await still().toBe(closed.sheet[1] - closed.sheet[0]);
      }
      for (const action of actions)
        await expect(page.locator(action)).toBeInViewport({ ratio: 1 });
    });

  test('a tap on the handle presses nothing that moved under the finger (#256)', async ({
    page,
  }) => {
    await page.goto(base);
    await taken(page);
    // Clicks that reach the page outside the handle: the one a touch sends
    // after its release, aimed at what is under the finger once the sheet moved.
    await page.evaluate(() => {
      const stray: string[] = [];
      (window as unknown as { stray: string[] }).stray = stray;
      addEventListener('click', (event) => {
        const target = event.target as Element;
        if (!target.closest('#panel-toggle'))
          stray.push(target.id || target.tagName);
      });
    });
    const handle = page.locator('#panel-toggle');
    const tap = async () => {
      const box = (await handle.boundingBox())!;
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    };
    // Closing moves the handle down, leaving the map under the finger;
    // opening moves it up, leaving the panel there.
    await tap();
    await expect(page.locator('#route-panel')).toBeHidden();
    await page.waitForTimeout(300);
    await tap();
    await expect(page.locator('#route-panel')).toBeVisible();
    // A click that slipped through would land right after the tap.
    await page.waitForTimeout(300);
    expect(
      await page.evaluate(
        () => (window as unknown as { stray: string[] }).stray,
      ),
    ).toEqual([]);
  });

  test('arrow keys on the handle change the sheet height', async ({ page }) => {
    await page.goto(base);
    await taken(page);
    const handle = page.locator('#panel-toggle');
    await handle.focus();
    await page.keyboard.press('ArrowUp');
    await expect(page.locator('body')).toHaveClass(/sheet-full/);
    await page.keyboard.press('ArrowUp');
    await expect(page.locator('body')).toHaveClass(/sheet-full/);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#route-panel')).toBeHidden();
    await expect(handle).toHaveAttribute('aria-expanded', 'false');
    // Enter toggles back to the last open height.
    await page.keyboard.press('Enter');
    await expect(page.locator('#route-panel')).toBeVisible();
    await expect(page.locator('body')).not.toHaveClass(/sheet-full/);
  });
});

/**
 * The map tools by row, as they stand beside the panel on short screens,
 * with the left edge and bottom of the whole; the options of Layers and
 * analyses, inside the same control, left out.
 */
async function mapToolRows(page: Page) {
  const tools = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.map-action-control button')]
      .filter((b) => !b.closest('#layers-menu') && b.checkVisibility())
      .map((b) => {
        const r = b.getBoundingClientRect();
        return {
          id: b.id,
          left: r.left,
          top: Math.round(r.top),
          bottom: r.bottom,
          width: r.width,
          height: r.height,
        };
      }),
  );
  const tops = [...new Set(tools.map((t) => t.top))].sort((a, b) => a - b);
  return {
    rows: tops.map((top) => tools.filter((t) => t.top === top)),
    left: Math.min(...tools.map((t) => t.left)),
    bottom: Math.max(...tools.map((t) => t.bottom)),
  };
}
test.describe('phones in landscape (#252)', () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const [width, height] of [
    [568, 320],
    [667, 375],
    [852, 393],
    [932, 430],
  ] as const)
    for (const language of ['en', 'pt'] as const)
      test(`the panel is beside the map, with the summary and Navigate, at ${width}x${height} in ${language}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height });
        await mockRouting(page);
        await page.goto(language === 'pt' ? `${base}?lang=pt` : base);
        await page.locator('#location-0').fill('-22.93, -43.24');
        await page.locator('#location-0').press('Tab');
        await page.locator('#location-1').fill('-22.93, -43.22');
        await page.locator('#location-1').press('Tab');
        const navigate = page.locator('#navigate');
        await expect(navigate).toBeEnabled({ timeout: 15000 });
        const layout = () =>
          page.evaluate(() => {
            const box = (selector: string) =>
              document.querySelector(selector)!.getBoundingClientRect();
            const sheet = box('#sheet'),
              peek = box('#peek-main'),
              bar = box('#action-bar'),
              tools = box('.map-top-right'),
              go = document.querySelector('#navigate')!;
            return {
              left: sheet.left,
              top: Math.round(sheet.top),
              // On the main navigation's bar, which keeps the bottom.
              bottom: Math.round(sheet.bottom - box('#app-nav').top),
              narrow: sheet.right <= innerWidth * 0.55,
              toolsBeside: tools.left >= sheet.right,
              summaryShown: peek.height > 0 && peek.bottom <= bar.top,
              navigateOneLine: go.scrollWidth <= go.clientWidth,
              barInside: bar.right <= sheet.right + 0.5,
            };
          });
        // Open: a full-height panel on the left, the map tools beside it.
        await expect.poll(layout).toEqual({
          left: 0,
          top: 0,
          bottom: 0,
          narrow: true,
          toolsBeside: true,
          summaryShown: true,
          navigateOneLine: true,
          barInside: true,
        });
        expect(await overlapping(page, PLANNER_OVERLAYS)).toEqual([]);
        expect(await coveredControls(page, '#action-bar')).toEqual([]);
        // Closed: only the summary and the actions, at the bottom left.
        await page.locator('#panel-toggle').click();
        await expect(page.locator('#route-panel')).toBeHidden();
        const closed = await layout();
        expect(closed).toMatchObject({
          left: 0,
          bottom: 0,
          narrow: true,
          summaryShown: true,
          navigateOneLine: true,
        });
        expect(closed.top).toBeGreaterThan(height / 3);
        expect(await overlapping(page, PLANNER_OVERLAYS)).toEqual([]);
        expect(await coveredControls(page, '#action-bar')).toEqual([]);
      });
  // The row of map tools beside the open panel, 8 px from it at least: with
  // More map tools holding the rest, one row on every phone, a notch's safe
  // areas too, and every tool keeps its 44 px.
  for (const [width, height, notch] of [
    [568, 320, 0],
    [844, 390, 0],
    [630, 320, 0],
    [812, 375, 50],
  ] as const)
    test(`the map tools keep 8 px from the open panel in 1 row at ${width}x${height}${notch ? ' with a notch' : ''}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      if (notch) {
        const session = await page.context().newCDPSession(page);
        await session.send('Emulation.setSafeAreaInsetsOverride', {
          insets: { left: notch, right: notch, top: 0, bottom: 21 },
        });
      }
      await mockRouting(page);
      await page.goto(twoPointLink());
      await expect(page.locator('#navigate')).toBeEnabled({ timeout: 15000 });
      const tools = async () => {
        const { rows, left } = await mapToolRows(page);
        const panel = (await page.locator('#sheet').boundingBox())!;
        return {
          gap: left >= panel.x + panel.width + 8,
          rows: rows.map((row) => row.map(({ id }) => id)),
          small: rows
            .flat()
            .filter(({ width, height }) => width < 44 || height < 44)
            .map(({ id }) => id),
        };
      };
      await expect.poll(tools).toEqual({
        gap: true,
        rows: [['locate', 'layers-toggle', 'map-more']],
        small: [],
      });
      expect(await overlapping(page, PLANNER_OVERLAYS)).toEqual([]);
    });
  test('the notices and Layers and analyses follow the map tools from one row to two and back', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 700, height: 320 });
    // Only a notch's safe areas still make the row wrap beside the panel.
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setSafeAreaInsetsOverride', {
      insets: { left: 50, right: 50, top: 0, bottom: 21 },
    });
    // The base map's style fails, so its notice shows beside the panel.
    await page.route('https://tiles.openfreemap.org/**', (r) => r.abort());
    await mockRouting(page);
    await page.goto(twoPointLink());
    await expect(page.locator('#navigate')).toBeEnabled({ timeout: 15000 });
    await expect(page.locator('#map-no-style')).toBeVisible();
    // Locked, the route's hint shows too.
    await pressMapTool(page, 'lock');
    await expect(page.locator('#map-note')).toBeVisible();
    const layout = async () => {
      const { rows, bottom } = await mapToolRows(page);
      const note = (await page.locator('#map-note').boundingBox())!,
        notice = (await page.locator('#map-no-style').boundingBox())!;
      return {
        rows: rows.length,
        noteBelow: note.y >= bottom,
        noticeBelow: notice.y >= bottom,
        noteTop: Math.round(note.y),
      };
    };
    /** Opens Layers and analyses below the tools, inside the screen and
     * clear of the panel, turns its last option with a touch and closes. */
    const layersBelowTools = async () => {
      await page.locator('#layers-toggle').tap();
      const menu = page.locator('#layers-menu');
      await expect(menu).toBeVisible();
      const box = (await menu.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual((await mapToolRows(page)).bottom);
      expect(box.y + box.height).toBeLessThanOrEqual(320);
      expect(await overlapping(page, ['#layers-menu', '#sheet'])).toEqual([]);
      const last = menu.locator('[role=menuitemcheckbox]:visible').last();
      const checked = await last.isChecked();
      await last.scrollIntoViewIfNeeded();
      await last.tap();
      await expect(last).toBeChecked({ checked: !checked });
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
    };
    const oneRow = await layout();
    expect(oneRow).toMatchObject({
      rows: 1,
      noteBelow: true,
      noticeBelow: true,
    });
    await layersBelowTools();
    // At a narrower width the compass wraps and the notices follow both rows.
    await mapCanvas(page).waitFor();
    await turnMap(page, 45);
    await page.setViewportSize({ width: 568, height: 320 });
    await expect.poll(layout).toMatchObject({
      rows: 2,
      noteBelow: true,
      noticeBelow: true,
    });
    await page.locator('#map-more').tap();
    const moreMenu = page.locator('#map-more-menu');
    await expect(moreMenu).toBeVisible();
    expect(await overlapping(page, ['#map-more-menu', '#sheet'])).toEqual([]);
    expect(await overlapping(page, ['#map-more-menu', 'header'])).toEqual([]);
    await page.keyboard.press('Escape');
    // Above the bottom bar the map is too short for the hint (three lines
    // here), the notice and the credits in one column: the credits join the
    // free end of the tools' second row, the notice stands below the hint,
    // and none of them covers another, a tool or the bar.
    expect(await overlapping(page, PLANNER_OVERLAYS)).toEqual([]);
    const credits = page.locator('.map-credits-toggle');
    await expect(page.locator('.map-top-right').locator(credits)).toBeVisible();
    expect(await overlapping(page, ['.map-top-right button'])).toEqual([]);
    const barTop = (await page.locator('#app-nav').boundingBox())!.y;
    for (const shown of ['#map-note', '#map-no-style', '.map-credits-toggle']) {
      const box = (await page.locator(shown).boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(barTop);
    }
    await layersBelowTools();
    // Closing the panel brings the tools back to one row, opening it wraps
    // them again; the notices follow both ways.
    await page.locator('#panel-toggle').tap();
    await expect.poll(async () => (await layout()).rows).toBe(1);
    await expect(page.locator('.map-top-right .map-credits')).toHaveCount(0);
    await page.locator('#panel-toggle').tap();
    await expect.poll(layout).toMatchObject({
      rows: 2,
      noteBelow: true,
      noticeBelow: true,
    });
    await layersBelowTools();
    // Wider again, one row, with the notices back up where they were.
    await page.setViewportSize({ width: 700, height: 320 });
    await expect.poll(layout).toEqual(oneRow);
    await expect(page.locator('.map-top-right .map-credits')).toHaveCount(0);
    expect(await overlapping(page, PLANNER_OVERLAYS)).toEqual([]);
    await layersBelowTools();
  });
  // Export over the panel (#301): Download whole and in view on the
  // shortest screens, the choices below it scrolling, and a tap on the
  // dimmed map beside it closes it without touching the map.
  for (const [width, height] of [
    [568, 320],
    [844, 390],
  ] as const)
    for (const language of ['en', 'pt'] as const)
      test(`Export shows Download in view beside the panel at ${width}x${height} in ${language}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height });
        await mockRouting(page);
        await page.goto(twoPointLink(language));
        const download = page.locator('#download');
        await expect(download).toBeEnabled({ timeout: 15000 });
        const link = page.url();
        await page.locator('#export').tap();
        const menu = page.locator('#export-menu');
        await expect(menu).toBeVisible();
        await expect(download).toBeInViewport({ ratio: 1 });
        const shown = await download.evaluate((button) => {
          const box = button.getBoundingClientRect(),
            menu = button.closest('#export-menu')!.getBoundingClientRect(),
            hit = document.elementFromPoint(
              box.left + box.width / 2,
              box.top + box.height / 2,
            );
          return {
            inMenu: box.top >= menu.top && box.bottom <= menu.bottom,
            reached: !!hit && button.contains(hit),
          };
        });
        expect(shown).toEqual({ inMenu: true, reached: true });
        // The last choice is reached by scrolling the menu.
        await page.locator('#print-route').scrollIntoViewIfNeeded();
        await expect(page.locator('#print-route')).toBeInViewport({
          ratio: 1,
        });
        await page.touchscreen.tap(width - 60, height / 2);
        await expect(menu).toBeHidden();
        expect(page.url()).toBe(link);
        // Close closes it too.
        await page.locator('#export').tap();
        await expect(menu).toBeVisible();
        await page.locator('#close-export').tap();
        await expect(menu).toBeHidden();
      });
  // A point field edited in the panel stays in view while what is above it
  // changes: the summary leaves once the route is out of date, at once for
  // a pasted address.
  for (const [width, height] of [
    [568, 320],
    [844, 390],
  ] as const)
    test(`a point field stays in view while it is typed in or pasted into at ${width}x${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await mockRouting(page);
      await page.goto(twoPointLink());
      await expect(page.locator('#navigate')).toBeEnabled({ timeout: 15000 });
      const field = page.locator('#location-1');
      const inView = () =>
        field.evaluate((input) => {
          const box = input.getBoundingClientRect(),
            panel = document
              .getElementById('route-panel')!
              .getBoundingClientRect();
          return box.top >= panel.top && box.bottom <= panel.bottom;
        });
      await field.tap();
      await expect.poll(inView).toBe(true);
      await page.keyboard.press('End');
      await page.keyboard.type('a');
      await expect.poll(inView).toBe(true);
      await page.reload();
      await expect(page.locator('#navigate')).toBeEnabled({ timeout: 15000 });
      await field.tap();
      await field.fill('Rua Jardim Botanico 1000');
      await expect(field).toBeFocused();
      await expect.poll(inView).toBe(true);
    });
});

test.describe('phone summary', () => {
  test.use({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    timezoneId: 'America/Sao_Paulo',
  });
  test('arrival on another day keeps the time on one line, with the date below', async ({
    page,
  }) => {
    // 23:20 local: the automatic departure is 23:30 and the arrival after midnight.
    await page.clock.setFixedTime(new Date('2026-11-11T02:20:00Z'));
    await mockRouting(page, {
      distance: 30900,
      duration: 2000,
      legs: [{ steps: [] }],
    });
    await page.addInitScript(() => localStorage.setItem('average-speed', '25'));
    await page.goto(base);
    await setLanguage(page, 'pt');
    await page.locator('#location-0').fill('-22.591897, -43.416001');
    await page.locator('#location-1').fill('-22.692000, -43.459000');
    await page.locator('#location-1').press('Tab');
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    const arrival = page.locator('#summary .stats > div').nth(2);
    await expect(arrival.locator('strong')).toHaveText('00:44');
    // The time of the trip, then the date (#302).
    await expect(arrival.locator('dd > span')).toHaveText(
      '1h 14 min · 11 de nov.',
    );
    // Each value stays on one line, and the three point actions share a row.
    for (const value of await page.locator('#summary .stats strong').all())
      expect(
        await value.evaluate((e) => {
          const range = document.createRange();
          range.selectNodeContents(e);
          return new Set([...range.getClientRects()].map((r) => r.top)).size;
        }),
      ).toBe(1);
    const tops = await page
      .locator('.inline-actions > button')
      .evaluateAll((buttons) =>
        buttons.map((b) => Math.round(b.getBoundingClientRect().top)),
      );
    expect(new Set(tops).size).toBe(1);
  });
});

test.describe('narrow phone', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });
  test('point rows keep their controls on one line, and Departure sits below its label', async ({
    page,
  }) => {
    await page.goto(base);
    const row = page.locator('#points li').first();
    await expect(row.locator('.point-number')).toHaveAttribute(
      'title',
      'Set on map',
    );
    await expect(row.locator('.point-grip')).toHaveAccessibleName(
      'Move point 1',
    );
    await expect(row.locator('.point-grip .button-label')).toBeHidden();
    const rowBox = (await row.boundingBox())!;
    expect(rowBox.height).toBe(48);
    expect(rowBox.x + rowBox.width).toBeLessThanOrEqual(320);
    // Trip options show from the first point on (#306).
    await page.locator('#location-0').fill('-22.97, -43.18');
    await page.locator('#location-0').press('Tab');
    await openTripOptions(page);
    const label = (await page.locator('label[for=departure]').boundingBox())!;
    const field = (await page.locator('#departure').boundingBox())!;
    expect(field.y).toBeGreaterThanOrEqual(label.y + label.height - 1);
    expect(Math.round(field.height)).toBe(44);
    await expect(page.locator('.departure-automatic')).toHaveText(
      'Automatic departure',
    );
  });
});

for (const width of [320, 390, 1280])
  test(`the space reserved for the first two points matches them at ${width} px`, async ({
    page,
  }) => {
    // style.css reserves this height while the list is empty, so the panel
    // below does not shift on load; it must follow the rows' real height.
    await page.setViewportSize({ width, height: 800 });
    await page.goto(base);
    for (const language of ['en', 'pt']) {
      await setLanguage(page, language);
      await expect(page.locator('#points > li')).toHaveCount(2);
      const [rendered, reserved] = await page.evaluate(() => {
        const list = document.getElementById('points')!;
        const rows = [...list.children];
        const height = () => list.getBoundingClientRect().height;
        const rendered = height();
        list.replaceChildren();
        const reserved = height();
        list.replaceChildren(...rows);
        return [rendered, reserved];
      });
      expect(Math.abs(rendered - reserved)).toBeLessThanOrEqual(1);
    }
  });

for (const mobile of [false, true])
  test(`disabled buttons keep their disabled look under hover (${mobile ? 'phone' : 'desktop'})`, async ({
    page,
  }) => {
    // A tap leaves :hover on touch screens; a disabled button (Download GPX
    // before a route exists) must not then look enabled.
    await page.setViewportSize(
      mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    );
    await page.goto(base);
    await expect(page.locator('#download')).toBeDisabled();
    const disabled = page.locator('button:disabled:visible');
    const count = await disabled.count();
    expect(count).toBeGreaterThan(0);
    const look = (i: number) =>
      disabled.nth(i).evaluate((element) => {
        const style = getComputedStyle(element);
        return [style.backgroundColor, style.color, style.borderColor];
      });
    for (let i = 0; i < count; i++) {
      await page.mouse.move(0, 0);
      const before = await look(i);
      await disabled.nth(i).hover({ force: true });
      expect(
        await look(i),
        await disabled.nth(i).evaluate((e) => e.id || e.textContent),
      ).toEqual(before);
    }
  });

test.describe('on an iPhone', () => {
  test.use({
    isMobile: true,
    hasTouch: true,
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  });
  test('only the map zooms: the planner page blocks page zoom, Help keeps pinch', async ({
    page,
  }) => {
    await page.goto(base);
    await taken(page);
    const touch = (selector: string) =>
      page.locator(selector).evaluate((e) => getComputedStyle(e).touchAction);
    expect(await touch('html')).toBe('manipulation');
    expect(await touch('body')).toBe('pan-x pan-y');
    expect(await touch('#map')).toBe('none');
    // Safari's own pinch gesture is cancelled at the normal scale.
    const gesture = () =>
      page.evaluate(() => {
        const event = new Event('gesturestart', {
          bubbles: true,
          cancelable: true,
        });
        document.body.dispatchEvent(event);
        return event.defaultPrevented;
      });
    expect(await gesture()).toBe(true);
    // A page Safari kept zoomed (as across a reload) can pinch back out.
    await page.evaluate(() => {
      Object.defineProperty(visualViewport, 'scale', { value: 1.6 });
      visualViewport!.dispatchEvent(new Event('resize'));
    });
    expect(await touch('body')).toBe('auto');
    expect(await gesture()).toBe(false);
    // The viewport stays zoomable for accessibility settings.
    expect(
      await page.locator('meta[name="viewport"]').getAttribute('content'),
    ).not.toMatch(/user-scalable|maximum-scale/);
    await page.goto(`${base}help`);
    expect(await touch('html')).toBe('manipulation');
    expect(await touch('body')).toBe('auto');
  });
});

for (const path of ['', 'help'])
  test(`a home-screen web app keeps its controls below a white status strip (${path || 'app'})`, async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    // An iOS home-screen web app with the black-translucent status bar runs
    // under it: the top safe area is 59 px and navigator.standalone is set.
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'standalone', { value: true }),
    );
    const session = await context.newCDPSession(page);
    await session.send('Emulation.setSafeAreaInsetsOverride', {
      insets: { top: 59, bottom: 34 },
    });
    await page.goto(base + path);
    await taken(page);
    expect(
      await page
        .locator('meta[name="apple-mobile-web-app-status-bar-style"]')
        .getAttribute('content'),
    ).toBe('black-translucent');
    // White over the status bar and the 16 px band iOS fades below it.
    const strip = page.locator('.top-edge').first();
    expect((await strip.boundingBox())!.height).toBe(75);
    expect(
      await strip.evaluate((e) => getComputedStyle(e).backgroundColor),
    ).toBe('rgb(255, 255, 255)');
    const header = (await page.locator('header').first().boundingBox())!;
    expect(header.y).toBeGreaterThanOrEqual(75);
    if (!path) {
      // An area starts below it and ends at the main navigation, whose
      // buttons stay above the home indicator.
      await openArea(page, 'settings');
      const head = (await page
        .locator('#settings-area .area-head')
        .boundingBox())!;
      expect(head.y).toBeGreaterThanOrEqual(75);
      const area = (await page.locator('#settings-area').boundingBox())!;
      const nav = (await page.locator('#app-nav').boundingBox())!;
      expect(area.y + area.height).toBeLessThanOrEqual(nav.y + 0.5);
      const button = (await page.locator('#nav-more').boundingBox())!;
      expect(button.y + button.height).toBeLessThanOrEqual(852 - 34);
    }
  });

for (const width of [320, 390, 430])
  for (const standalone of [false, true])
    test(`the full sheet stops below the header under a 59 px top inset at ${width} px (${standalone ? 'home-screen app' : 'web view'})`, async ({
      page,
      context,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.addInitScript((standalone) => {
        if (standalone)
          Object.defineProperty(navigator, 'standalone', { value: true });
      }, standalone);
      // A web view drawn under the status bar of a Dynamic Island iPhone.
      const session = await context.newCDPSession(page);
      await session.send('Emulation.setSafeAreaInsetsOverride', {
        insets: { top: 59, bottom: 34 },
      });
      await page.goto(base);
      await taken(page);
      const header = page.locator('header').first();
      const gap = async () => {
        const box = (await header.boundingBox())!;
        return (
          (await page.locator('#sheet').boundingBox())!.y - box.y - box.height
        );
      };
      await page.locator('#panel-toggle').focus();
      await page.keyboard.press('ArrowUp');
      await expect(page.locator('body')).toHaveClass(/sheet-full/);
      await expect.poll(gap).toBeCloseTo(8, 0);
      const full = await sheetHeight(page);
      // Dragging up past the top stops at the same height.
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('body')).not.toHaveClass(/sheet-full/);
      // Start on the handle once the sheet has settled at half height.
      await page
        .locator('#sheet')
        .evaluate((sheet) =>
          Promise.all(sheet.getAnimations().map((a) => a.finished)),
        );
      const touch = (
        type: 'touchStart' | 'touchMove' | 'touchEnd',
        y?: number,
      ) =>
        session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: y === undefined ? [] : [{ x: width / 2, y }],
        });
      const from = (await page.locator('#panel-toggle').boundingBox())!.y + 10;
      await touch('touchStart', from);
      for (let step = 1; step <= 8; step++)
        await touch('touchMove', from - (from * step) / 8);
      expect(await sheetHeight(page)).toBe(full);
      await touch('touchEnd');
      await expect(page.locator('body')).toHaveClass(/sheet-full/);
      await expect.poll(() => sheetHeight(page)).toBe(full);
    });

test.describe('a finger on a switch', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('dragging from its name leaves the sheet where it is', async ({
    page,
    context,
  }) => {
    await mockRouting(page);
    await page.goto(twoPointLink());
    await expect(page.locator('#download')).toBeEnabled();
    await openTripOptions(page);
    const name = page.locator('#trip-options .switch-row > span').first();
    await name.scrollIntoViewIfNeeded();
    const height = await sheetHeight(page);
    const box = (await name.boundingBox())!;
    const session = await context.newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: y === undefined ? [] : [{ x: box.x + 20, y }],
      });
    const from = box.y + box.height / 2;
    await touch('touchStart', from);
    for (let step = 1; step <= 8; step++)
      await touch('touchMove', from - step * 30);
    expect(await sheetHeight(page)).toBe(height);
    await touch('touchEnd');
    await expect(page.locator('body')).not.toHaveClass(/sheet-full/);
  });
});

test('switches animate, stay still with reduced motion and tell on from off in high contrast', async ({
  page,
}) => {
  await page.goto(`${base}settings`);
  const on = page.locator('#nav-notice-setting');
  const off = page.locator('#voice-setting');
  await expect(on).toBeChecked();
  await expect(off).not.toBeChecked();
  /** What the switch draws: its fill, its border and its knob. */
  const drawn = (control: Locator) =>
    control.evaluate((input) => {
      const track = getComputedStyle(input),
        knob = getComputedStyle(input, '::before');
      return {
        fill: track.backgroundColor,
        border: track.borderTopColor,
        knob: knob.backgroundColor,
        place: knob.transform,
        moves: [track.transitionDuration, knob.transitionDuration],
      };
    });
  const plain = [await drawn(on), await drawn(off)];
  for (const { moves } of plain) expect(moves).toEqual(['0.15s', '0.15s']);
  expect(plain[0].fill).not.toBe(plain[1].fill);
  expect(plain[0].place).not.toBe(plain[1].place);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect((await drawn(on)).moves).toEqual(['0s', '0s']);
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ forcedColors: 'active', colorScheme });
    const [chosen, unset] = [await drawn(on), await drawn(off)];
    const card = await page
      .locator('.settings-card')
      .first()
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    // Off: an outline and a knob on the page's own color. On: filled.
    expect(unset.fill).toBe(card);
    expect(unset.border).not.toBe(card);
    expect(unset.knob).not.toBe(card);
    expect(chosen.fill).not.toBe(card);
    expect(chosen.knob).not.toBe(chosen.fill);
    expect(chosen.place).not.toBe(unset.place);
  }
});

for (const width of [320, 390])
  test(`Save route is whole with the browser's text at 24 px at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await mockRouting(page);
    const session = await page.context().newCDPSession(page);
    await session.send('Page.setFontSizes', {
      fontSizes: { standard: 24, fixed: 20 },
    });
    await page.goto(twoPointLink('pt'));
    await expect(page.locator('#download')).toBeEnabled();
    expect(
      await page.locator('#save-route').evaluate((button) => {
        const text = document.createRange();
        text.selectNodeContents(button);
        const label = text.getBoundingClientRect(),
          box = button.getBoundingClientRect();
        return label.left >= box.left && label.right <= box.right;
      }),
    ).toBe(true);
  });

test('in the browser the status strip takes no room', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base);
  expect(
    (await page.locator('.top-edge').first().boundingBox())?.height ?? 0,
  ).toBe(0);
  const header = (await page.locator('header').first().boundingBox())!;
  expect(header.y).toBe(8);
});

for (const [width, language] of [
  [760, 'en'],
  [760, 'pt'],
  [1280, 'en'],
  [1280, 'pt'],
] as const)
  test(`sidebar actions keep their labels on one line at ${width}px in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await mockRouting(page);
    await page.goto(language === 'pt' ? `${base}?lang=pt` : base);
    // The route's actions show once there is a route (#306).
    await page.locator('#location-0').fill('-22.97, -43.18');
    await page.locator('#location-0').press('Tab');
    await page.locator('#location-1').fill('-23.02, -43.48');
    await page.locator('#location-1').press('Tab');
    await expect(page.locator('#summary')).toBeVisible();
    await openTab(page, 'points');
    const layout = await page.evaluate(() => {
      const box = (e: Element) => e.getBoundingClientRect();
      const px = (value: number) => Math.round(value) || 0;
      const list = box(document.querySelector('#points')!);
      const tiles = [
        ...document.querySelectorAll('.inline-actions > button'),
      ].map(box);
      // Save route and Export (#301), on one row.
      const footer = ['#save-route', '#export'].map((selector) =>
        box(document.querySelector(selector)!),
      );
      const oneLine = ['#save-route', '#export'].every((selector) => {
        const button = document.querySelector(selector)!;
        return button.scrollWidth <= button.clientWidth;
      });
      return {
        tileRows: new Set(tiles.map((b) => px(b.top))).size,
        tileHeights: new Set(tiles.map((b) => px(b.height))).size,
        tileEdges: [
          px(tiles[0].left - list.left),
          px(tiles[2].right - list.right),
        ],
        oneLine,
        height: px(footer[0].height),
        footerRows: new Set(footer.map((b) => px(b.top))).size,
        footerInside: footer.every((b) => b.right <= list.right + 1),
      };
    });
    expect(layout).toEqual({
      tileRows: 1,
      tileHeights: 1,
      tileEdges: [0, 0],
      oneLine: true,
      height: 44,
      footerRows: 1,
      footerInside: true,
    });
    await page.locator('#export').click();
    await expect(page.locator('#share')).toHaveAccessibleName(
      language === 'pt' ? 'Copiar link' : 'Copy link',
    );
  });

/** Whether the bottom of a locator's box is above the phone's action bar. */
async function aboveActionBar(page: Page, selector: string) {
  // The empty planner has no action bar (#306): the screen's bottom then.
  const bar = (await page.locator('#action-bar').boundingBox()) ?? {
    y: page.viewportSize()!.height,
  };
  const box = (await page.locator(selector).boundingBox())!;
  return box.y + box.height <= bar.y;
}
for (const width of [320, 390])
  for (const language of ['en', 'pt'] as const)
    test(`on the sheet the route's numbers come first, on one row, at ${width}px in ${language}`, async ({
      page,
    }) => {
      // 23:20 in the page's time zone: the arrival is after midnight, its
      // longest form ("2h 12 min · 29 de nov.").
      await page.clock.setFixedTime(new Date('2026-11-28T23:20:00'));
      await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
      await mockRouting(page, { distance: 44000, duration: 9000 });
      if (language === 'en')
        await page.addInitScript(() =>
          localStorage.setItem('distance-units', 'imperial'),
        );
      await page.goto(`${base}?lang=${language}`);
      await page.locator('#location-0').fill('-22.97, -43.18');
      await page.locator('#location-1').fill('-23.02, -43.48');
      await page.locator('#location-1').press('Tab');
      await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
      await page.locator('#location-1').blur();
      // Before the points in the page, so the focus order follows the view.
      expect(
        await page.evaluate(
          () =>
            document
              .getElementById('summary')!
              .compareDocumentPosition(
                document.querySelector('.points-section')!,
              ) & Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      ).toBeTruthy();
      const cards = page.locator('#summary .stats > div');
      await expect(cards).toHaveCount(3);
      const tops = await cards.evaluateAll((all) =>
        all.map((c) => Math.round(c.getBoundingClientRect().top)),
      );
      expect(new Set(tops).size).toBe(1);
      for (const card of await cards.all())
        expect(
          await card.evaluate(
            (c) =>
              c.querySelector('strong, button')!.getBoundingClientRect()
                .right <= c.getBoundingClientRect().right,
          ),
        ).toBe(true);
      // Whole at half height without scrolling: below the panel's top, above
      // the action bar.
      const panelTop = (await page.locator('#route-panel').boundingBox())!.y;
      const stats = (await page.locator('#summary .stats').boundingBox())!;
      expect(stats.y).toBeGreaterThanOrEqual(panelTop);
      expect(await aboveActionBar(page, '#summary .stats')).toBe(true);
    });

for (const width of [390, 1280])
  test(`the summary, Trip options and the tabs come before the points at ${width}px (#305)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(base);
    await expect(page.locator('#route-tabs')).toBeAttached();
    // In the page, so the focus order follows what is seen.
    expect(
      await page.evaluate(() =>
        [...document.querySelectorAll('#route-panel > *')]
          .map((e) => e.id)
          .filter((id) =>
            ['summary', 'trip-card', 'route-tabs', 'points-section'].includes(
              id,
            ),
          ),
      ),
    ).toEqual(['summary', 'trip-card', 'route-tabs', 'points-section']);
  });

test.describe('point fields on the sheet', () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const width of [320, 390])
    for (const language of ['en', 'pt'] as const)
      test(`a focused field raises the sheet with its menu in view at ${width}px in ${language}`, async ({
        page,
      }) => {
        await page.setViewportSize({
          width,
          height: width === 320 ? 568 : 844,
        });
        await page.goto(`${base}?lang=${language}`);
        await expect(page.locator('body')).not.toHaveClass(/sheet-full/);
        const field = page.locator('#location-1');
        await field.focus();
        await expect(page.locator('body')).toHaveClass(/sheet-full/);
        const list = page.locator(
          `#${await field.getAttribute('aria-controls')}`,
        );
        const options = list.locator('[role=option]');
        await expect(options.first()).toBeVisible();
        expect(await aboveActionBar(page, '#location-1')).toBe(true);
        for (const option of (await options.all()).slice(0, 4)) {
          const bar = (await page.locator('#action-bar').boundingBox()) ?? {
              y: page.viewportSize()!.height,
            },
            box = (await option.boundingBox())!;
          expect(box.y + box.height).toBeLessThanOrEqual(bar.y);
        }
        // Leaving the fields puts the sheet back where it was.
        await field.blur();
        await expect(page.locator('body')).not.toHaveClass(/sheet-full/);
        await expect(page.locator('#route-panel')).toBeVisible();
      });

  test('a focused field raises the sheet at once, so iOS brings it into view from there', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    await page.goto(base);
    await taken(page);
    const field = page.locator('#location-0');
    // Where the sheet is once the focus handlers have run (the next task),
    // which is where iOS finds it to bring the field into view; an animated
    // raise would still have it near half height.
    await field.evaluate((input) =>
      input.addEventListener(
        'focus',
        () =>
          setTimeout(() => {
            input.dataset.sheetTop = String(
              Math.round(
                document.querySelector('.sheet')!.getBoundingClientRect().top,
              ),
            );
          }),
        { once: true },
      ),
    );
    await field.tap();
    await expect(page.locator('body')).toHaveClass(/sheet-full/);
    const sheetTop = Math.round(
      (await page.locator('.sheet').boundingBox())!.y,
    );
    // Written once, by the task after the focus, which may still be to come.
    await expect(field).toHaveAttribute('data-sheet-top', String(sheetTop));
    await expect(page.locator('body')).not.toHaveClass(/sheet-raising/);
  });

  test('a sheet the traveler moves keeps their height', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(base);
    await page.locator('#location-1').focus();
    await expect(page.locator('body')).toHaveClass(/sheet-full/);
    // Closed from the handle while the field was raised: it stays closed.
    await page.locator('#panel-toggle').focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('body')).toHaveClass(/panel-closed/);
    // Longer than the moment the sheet waits before going back.
    await page.waitForTimeout(500);
    await expect(page.locator('body')).toHaveClass(/panel-closed/);
  });
});

test('wide screens keep the panel as it is when a field gets focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(base);
  await page.locator('#location-1').focus();
  await expect(page.locator('body')).not.toHaveClass(/sheet-full/);
});

test.describe('touch accessibility at 320 px', () => {
  test.use({
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    isMobile: true,
  });
  test('editable text is 16 px on every page, so iOS does not zoom on focus', async ({
    page,
  }) => {
    for (const path of pagePaths) {
      await page.goto(base + path);
      // The pages beside the app have no field.
      if (path) {
        await expect(page.locator('input, select, textarea')).toHaveCount(0);
        continue;
      }
      await expect(page.locator('#language')).toHaveCSS('font-size', '16px');
    }
  });
  test('a disabled Calculate route keeps 4.5:1 contrast', async ({ page }) => {
    await page.goto(base);
    // It shows disabled after a failure while a point is being edited (#296).
    await page.evaluate(
      () => (document.getElementById('calculate')!.hidden = false),
    );
    await expect(page.locator('#calculate')).toBeDisabled();
    const ratio = await page.locator('#calculate').evaluate((button) => {
      const rgb = (color: string) => color.match(/[\d.]+/g)!.map(Number);
      const luminance = (color: string) => {
        const [r, g, b] = rgb(color).map((v) => {
          const c = v / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      // The first ancestor (or itself) with an opaque background.
      let element: Element | null = button;
      let background = 'rgb(255, 255, 255)';
      while (element) {
        const color = getComputedStyle(element).backgroundColor;
        if (rgb(color)[3] !== 0) {
          background = color;
          break;
        }
        element = element.parentElement;
      }
      const [a, b] = [
        luminance(getComputedStyle(button).color),
        luminance(background),
      ];
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
  test('the point number and remove buttons answer across 44 px', async ({
    page,
  }) => {
    await page.goto(base);
    for (const selector of ['.point-number', '.point-remove']) {
      const button = page.locator(selector).first();
      const box = (await button.boundingBox())!;
      const middle = box.x + box.width / 2,
        y = box.y + box.height / 2;
      for (const x of [middle - 21, middle + 21])
        expect(
          await page.evaluate(
            ([px, py, s]) =>
              document.elementFromPoint(px, py)?.closest(s) ===
              document.querySelector(s),
            [x, y, selector] as const,
          ),
        ).toBe(true);
    }
  });
  test('Navigate is named by what it shows', async ({ page }) => {
    // In the summary of a route (#301).
    await mockRouting(page);
    await page.goto(base);
    await page.locator('#location-0').fill('-22.97, -43.18');
    await page.locator('#location-1').fill('-23.02, -43.48');
    await page.locator('#location-1').press('Tab');
    const navigate = page.getByRole('button', {
      name: 'Navigate',
      exact: true,
    });
    await expect(navigate).toBeVisible();
    await expect(navigate).toHaveAttribute('title', 'Start navigation');
  });
});

test('the Export menu stays on a phone held sideways, its choices whole (#301)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await mockRouting(page);
  await page.goto(`${base}?lang=pt`);
  // Export shows once there is a route (#306).
  await page.locator('#location-0').fill('-22.97, -43.18');
  await page.locator('#location-0').press('Tab');
  await page.locator('#location-1').fill('-23.02, -43.48');
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#export')).toBeVisible();
  await page.locator('#export').click();
  const menu = (await page.locator('#export-menu').boundingBox())!;
  expect(menu.y).toBeGreaterThanOrEqual(0);
  // Choices keep their size and the menu scrolls instead.
  expect(
    await page
      .locator('#export-menu > button:not([hidden])')
      .evaluateAll((all) =>
        all.every((b) => b.scrollHeight <= b.clientHeight + 1),
      ),
  ).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.locator('#export-menu')).toBeHidden();
  await expect(page.locator('#export')).toBeFocused();
});

for (const width of [320, 390, 1280])
  for (const language of ['en', 'pt'] as const)
    test(`the empty planner's ways to start and the route's tabs fit at ${width}px in ${language} (#305, #306)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await mockRouting(page);
      await page.goto(`${base}?lang=${language}`);
      const start = page.locator('#start-options');
      await expect(start).toBeVisible();
      await expect(page.locator('#save-route')).toBeHidden();
      await expect(page.locator('#trip-options')).toBeHidden();
      // Each way to start keeps its name and note whole inside its button.
      const whole = (selector: string) =>
        page.locator(selector).evaluateAll((buttons) =>
          buttons
            .filter((b) => b.getClientRects().length)
            .filter(
              (b) =>
                b.scrollWidth > b.clientWidth + 1 ||
                [...b.children].some(
                  (c) =>
                    c.getBoundingClientRect().right >
                    b.getBoundingClientRect().right + 0.5,
                ),
            )
            .map((b) => b.id),
        );
      expect(await whole('.start-grid button')).toEqual([]);
      await page.locator('#location-0').fill('-22.97, -43.18');
      await page.locator('#location-0').press('Tab');
      await page.locator('#location-1').fill('-23.02, -43.48');
      await page.locator('#location-1').press('Tab');
      await expect(page.locator('#route-tabs')).toBeVisible();
      await expect(start).toBeHidden();
      // The tabs keep one line each; the row scrolls sideways where it is
      // wider than the panel.
      const tabs = await page
        .locator('#route-tabs button:visible')
        .evaluateAll((buttons) =>
          buttons.map((b) => Math.round(b.getBoundingClientRect().height)),
        );
      expect(new Set(tabs)).toEqual(new Set([44]));
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      // A tab opens its section and closes the others; Points come back.
      await openTab(page, 'itinerary');
      await expect(page.locator('#itinerary details')).toHaveAttribute(
        'open',
        '',
      );
      await expect(page.locator('#points')).toBeHidden();
      await openTab(page, 'weather-section');
      await expect(page.locator('#itinerary details')).not.toHaveAttribute(
        'open',
        '',
      );
      await openTab(page, 'points');
      await expect(page.locator('#points')).toBeVisible();
      await expect(page.locator('#weather-section')).not.toHaveAttribute(
        'open',
        '',
      );
    });

for (const [width, height] of [
  [760, 501],
  [1024, 768],
  [1920, 1080],
])
  for (const language of ['en', 'pt'] as const)
    test(`Simulate route sits beside the route's name at ${width}x${height} in ${language}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await mockRouting(page, { distance: 2100 });
      const state = decodeState(
        new URL(roadOptionsLink({ prefer: true })).hash,
      );
      state.language = language;
      for (const name of [
        '',
        'A very long route name from Sao Sebastiao do Rio de Janeiro to the mountains and all the way back home',
        'Supercalifragilisticexpialidocious'.repeat(3),
      ]) {
        state.name = name;
        await page.goto('about:blank');
        await page.goto(base + encodeState(state));
        await expect(page.locator('#travel-route')).toBeAttached();
        // A font wider than the local one.
        await page.evaluate(() => {
          for (const id of ['route-name', 'travel-route'])
            document.getElementById(id)!.style.letterSpacing = '0.5px';
        });
        const travel = page.locator('.summary-head #travel-route');
        await expect(travel).toBeEnabled();
        await expect(page.locator('#travel-route')).toHaveCount(1);
        await expect(page.locator('#navigate')).toBeHidden();
        // Its icon and whole name, as before the phones' fits.
        await expect(travel).toHaveAccessibleName(
          language === 'pt' ? 'Simular percurso' : 'Simulate route',
        );
        await expect(travel.locator('.button-icon')).toBeVisible();
        await expect(travel.locator('.button-label')).toHaveText(
          language === 'pt' ? 'Simular percurso' : 'Simulate route',
        );
        await expect(travel.locator('.button-label-short')).toBeHidden();
        await expect(page.locator('.summary-head')).not.toHaveAttribute(
          'data-fit',
        );
        const fits = await page.evaluate(() => {
          const box = (s: string) =>
            document.querySelector(s)!.getBoundingClientRect();
          const button = box('.summary-head #travel-route'),
            title = box('.summary-head .gpx-name'),
            stats = box('#summary-content'),
            e = document.querySelector('#travel-route')!;
          return {
            apart: title.right <= button.left,
            edge: Math.abs(button.right - stats.right) <= 1,
            above: Math.max(button.bottom, title.bottom) <= stats.top,
            centered:
              Math.abs(
                (button.top + button.bottom) / 2 -
                  (title.top + title.bottom) / 2,
              ) <= 1,
            whole: e.scrollWidth <= e.clientWidth && button.height < 60,
            readable: title.width >= 120,
          };
        });
        expect(fits).toEqual({
          apart: true,
          edge: true,
          above: true,
          centered: true,
          whole: true,
          readable: true,
        });
      }
    });

test("the route's name is the summary's title on wide screens, edited in place", async ({
  page,
}) => {
  await mockRouting(page, { distance: 2100 });
  await page.goto(roadOptionsLink({ prefer: true }));
  const name = page.locator('.summary-head #route-name');
  await expect(name).toBeVisible();
  await expect(page.locator('#summary-title')).toBeHidden();
  // Unnamed, it shows the route's ends.
  await expect(name).toHaveValue('');
  await expect(name).toHaveAttribute('placeholder', /→/);
  // A long name wraps, at most three lines, and Enter ends it.
  await name.fill(
    'A very long route name from Sao Sebastiao do Rio de Janeiro to the mountains',
  );
  await name.press('Enter');
  await expect(name).not.toBeFocused();
  const box = await name.evaluate((e: HTMLTextAreaElement) => ({
    lines: Math.round(
      (e.clientHeight - 12) / parseFloat(getComputedStyle(e).lineHeight),
    ),
    value: e.value,
  }));
  expect(box.lines).toBeGreaterThan(1);
  expect(box.lines).toBeLessThanOrEqual(3);
  expect(decodeState(new URL(page.url()).hash).name).toBe(box.value);
});
test("an unnamed route's title shows its generated ends in the page's language", async ({
  page,
}) => {
  await mockRouting(page);
  await page.goto(twoPointLink('pt'));
  const name = page.locator('.summary-head #route-name');
  await expect(name).toHaveAttribute('placeholder', 'Início → Destino');
  await page.locator('#roundtrip').click();
  await expect(name).toHaveAttribute('placeholder', 'Início → Volta ao início');
  await setLanguage(page, 'en');
  await expect(name).toHaveAttribute('placeholder', 'Start → Return to start');
  await setLanguage(page, 'pt');
  await expect(name).toHaveAttribute('placeholder', 'Início → Volta ao início');
});
/** A route of two points with short or long names, in `language`. */
function namedRouteLink(language: 'en' | 'pt', long: boolean) {
  const state = defaults();
  state.language = language;
  state.points = [
    {
      name: long
        ? 'Rua Professora Maria de Lourdes Vasconcelos, Copacabana'
        : 'Início',
      coord: [-22.93, -43.24],
    },
    {
      name: long
        ? 'Estrada Velha da Tijuca, Alto da Boa Vista, Rio de Janeiro'
        : 'Destino',
      coord: [-22.97, -43.19],
    },
  ];
  return base + encodeState(state);
}
/**
 * The route's band on a phone as it is, as the main branch laid it out
 * (Simulate's icon and Navigate's icon and word, the fit `navigate-word`,
 * both icons below 360 px) and with both icons: the part of the title in view (the letters above the
 * bottom of its box, so the lines its three-line limit cuts away do not
 * count), the band's height, the points' top and the two buttons.
 */
function routeBand(page: Page) {
  return page.evaluate(() => {
    const band = document.querySelector<HTMLElement>('.summary-head')!,
      title = document.getElementById('summary-title')!;
    const inView = () => {
      const bottom = title.getBoundingClientRect().bottom + 0.5,
        range = document.createRange(),
        walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
      let shown = '';
      for (let node = walker.nextNode(); node; node = walker.nextNode())
        for (let i = 0; i < node.textContent!.length; i++) {
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const box = range.getClientRects()[0];
          if (box && box.width > 0 && box.bottom <= bottom)
            shown += node.textContent![i];
        }
      return shown;
    };
    const read = () => ({
      title: inView(),
      height: band.getBoundingClientRect().height,
      points: document.getElementById('points')!.getBoundingClientRect().top,
      buttons: [...band.querySelectorAll('button')].map((b) => ({
        width: b.getBoundingClientRect().width,
        height: b.getBoundingClientRect().height,
        cut: b.scrollWidth > b.clientWidth + 0.5,
      })),
    });
    const fit = band.dataset.fit!,
      now = read();
    band.dataset.fit = innerWidth < 360 ? 'icons' : 'navigate-word';
    const main = read();
    band.dataset.fit = 'icons';
    const icons = read();
    band.dataset.fit = fit;
    return { fit, now, main, icons };
  });
}
/** Opens the phone's route summary of `link` and waits for its band's fit. */
async function openRouteBand(page: Page, link: string) {
  await mockRouting(page, { distance: 23400 });
  await page.goto(link);
  const travel = page.locator('#travel-route');
  await expect(travel).toBeEnabled();
  if (await travel.isHidden()) await page.locator('#panel-toggle').click();
  await expect(travel).toBeVisible();
  await expect(page.locator('.summary-head')).toHaveAttribute('data-fit', /./);
}
const routeActionNames = (language: 'en' | 'pt') =>
  language === 'pt'
    ? { travel: 'Simular percurso', navigate: 'Navegar' }
    : { travel: 'Simulate route', navigate: 'Navigate' };

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [568, 320],
  [844, 390],
])
  for (const language of ['en', 'pt'] as const)
    for (const long of [false, true])
      test(`Simulate and Navigate leave the route's ${long ? 'long' : 'short'} name readable at ${width}x${height} in ${language}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height });
        // A font wider than the local one.
        await page.addInitScript(() =>
          document.addEventListener('DOMContentLoaded', () => {
            const style = document.createElement('style');
            style.textContent =
              '#summary-title, .summary-head button { letter-spacing: 0.5px }';
            document.head.append(style);
          }),
        );
        await openRouteBand(page, namedRouteLink(language, long));
        const names = routeActionNames(language);
        await expect(page.locator('#travel-route')).toHaveAccessibleName(
          names.travel,
        );
        await expect(page.locator('#navigate')).toHaveAccessibleName(
          names.navigate,
        );
        const { fit, now, main, icons } = await routeBand(page);
        // As much of the title as the icons alone leave in view, never less
        // than main showed, in a band no taller and with the points no lower.
        expect(now.title).toBe(icons.title);
        expect(now.title.length).toBeGreaterThanOrEqual(main.title.length);
        expect(now.height).toBeLessThanOrEqual(main.height + 0.5);
        expect(now.points).toBeLessThanOrEqual(main.points + 0.5);
        // Whole buttons at least 44 px square.
        for (const button of now.buttons) {
          expect(button.width).toBeGreaterThanOrEqual(44);
          expect(button.height).toBeGreaterThanOrEqual(44);
          expect(button.cut).toBe(false);
        }
        // The narrowest phone with long names needs both icons.
        if (width === 320 && long) expect(fit).toBe('icons');
      });

test('Simulate and Navigate get their words back when the band widens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 480, height: 950 });
  await openRouteBand(page, namedRouteLink('en', false));
  const band = page.locator('.summary-head'),
    travel = page.locator('#travel-route'),
    navigate = page.locator('#navigate');
  const words = async (language: 'en' | 'pt') => {
    await expect(band).toHaveAttribute('data-fit', 'words');
    await expect(travel.locator('.button-label-short')).toHaveText(
      language === 'pt' ? 'Simular' : 'Simulate',
    );
    await expect(navigate.locator('.button-label')).toBeVisible();
    // Never words alone: each keeps its icon.
    for (const icon of await band.locator('button .button-icon').all())
      await expect(icon).toBeVisible();
  };
  for (const language of ['en', 'pt'] as const) {
    if (language === 'pt') await setLanguage(page, 'pt');
    const names = routeActionNames(language);
    for (const [width, height] of [
      [480, 950],
      [320, 568],
      [390, 844],
      [480, 950],
    ]) {
      await page.setViewportSize({ width, height });
      if (width === 480) await words(language);
      else await expect(band).not.toHaveAttribute('data-fit', 'words');
      // Never a word without its icon.
      for (const icon of await band.locator('button .button-icon').all())
        await expect(icon).toBeVisible();
      // Named the same in every fit, and the title as readable as with the
      // icons alone.
      await expect(travel).toHaveAccessibleName(names.travel);
      await expect(navigate).toHaveAccessibleName(names.navigate);
      const { now, icons } = await routeBand(page);
      expect(now.title).toBe(icons.title);
    }
  }
  // At 390 px only Navigate keeps its word, beside Simulate's icon.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(band).toHaveAttribute('data-fit', 'navigate-word');
  await expect(navigate.locator('.button-label')).toBeVisible();
  await expect(travel.locator('.button-label-short')).toBeHidden();
});

for (const [width, height] of [
  [760, 600],
  [1024, 768],
  [1920, 1080],
])
  for (const language of ['en', 'pt'] as const)
    test(`the open Elevation leaves the whole route in view at ${width}x${height} in ${language}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await mockRouting(page, { distance: 2100 });
      await page.route('**/v1/elevation?**', (r) => {
        const count = new URL(r.request().url()).searchParams
          .get('latitude')!
          .split(',').length;
        return r.fulfill({
          json: {
            elevation: Array.from({ length: count }, (_, i) => 1000 + i),
          },
        });
      });
      const state = decodeState(
        new URL(roadOptionsLink({ prefer: true })).hash,
      );
      state.language = language;
      // A tall route, so the smaller map needs another zoom.
      state.points[0].coord = [-22.9, -43.2];
      state.points[1].coord = [-23.1, -43.2];
      await page.goto(base + encodeState(state));
      await expect(page.locator('.route-marker')).toHaveCount(2);
      const strip = page.locator('#elevation');
      const mapHeight = () =>
        page.locator('#map').evaluate((e) => e.getBoundingClientRect().height);
      await strip.locator('> summary').click();
      await expect(page.locator('#elevation-chart svg')).toBeVisible();
      const open = await mapHeight();
      expect(open).toBeLessThan(height);
      // Map above, strip below, and every route marker whole in the map.
      await expect
        .poll(() =>
          page.evaluate(() => {
            const map = document.querySelector('#map')!.getBoundingClientRect(),
              strip = document
                .querySelector('#elevation')!
                .getBoundingClientRect();
            return (
              Math.abs(map.bottom - strip.top) <= 1 &&
              strip.bottom <= innerHeight + 1 &&
              [...document.querySelectorAll('.route-marker')].every((e) => {
                const r = e.getBoundingClientRect();
                return (
                  r.top >= map.top &&
                  r.bottom <= map.bottom &&
                  r.left >= map.left &&
                  r.right <= map.right
                );
              })
            );
          }),
        )
        .toBe(true);
      // With the width, the profile fills the strip: nothing cut, none blank.
      if (width >= 1040)
        expect(
          await strip.evaluate((e) => {
            const axis = e.querySelector('.chart-axis')!;
            return {
              cut: e.scrollHeight > e.clientHeight,
              blank:
                e.getBoundingClientRect().bottom -
                  axis.getBoundingClientRect().bottom >
                20,
            };
          }),
        ).toEqual({ cut: false, blank: false });
      // Reading the profile moves nothing.
      const chart = (await page
        .locator('#elevation .chart-frame')
        .boundingBox())!;
      const stats = await page.locator('#elevation-stats').boundingBox();
      await page.mouse.move(
        chart.x + chart.width / 2,
        chart.y + chart.height / 2,
      );
      await expect(page.locator('.elevation-readout')).not.toBeEmpty();
      expect(await page.locator('#elevation-stats').boundingBox()).toEqual(
        stats,
      );
      expect(await mapHeight()).toBe(open);
      await strip.locator('> summary').click();
      await expect.poll(mapHeight).toBe(height);
    });

for (const width of [320, 359, 360, 390])
  for (const language of ['en', 'pt'] as const)
    test(`Save route and Export keep their words whole at ${width}px in ${language}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 640 });
      await mockRouting(page, { distance: 2100 });
      const state = decodeState(
        new URL(roadOptionsLink({ prefer: true })).hash,
      );
      state.language = language;
      await page.goto(base + encodeState(state));
      for (const id of ['save-route', 'export']) {
        const button = page.locator(`#${id}`);
        await expect(button).toBeEnabled();
        // The words clear of the button's edges, not only inside its box.
        expect(
          await button.evaluate((e) => {
            const range = document.createRange();
            range.selectNodeContents(e);
            const words = range.getBoundingClientRect(),
              box = e.getBoundingClientRect();
            return words.left - box.left >= 6 && box.right - words.right >= 6;
          }),
        ).toBe(true);
      }
    });

for (const [width, height] of [
  [320, 640],
  [844, 390],
  [1366, 800],
])
  test(`Route ready is there for screen readers and takes no room at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await mockRouting(page, { distance: 2100 });
    await page.goto(roadOptionsLink({ prefer: true }));
    const status = page.getByRole('status').filter({ hasText: 'Route ready.' });
    await expect(status).toHaveAttribute('data-quiet');
    // The row holds no place: the summary stays where it is without it.
    const top = () =>
      page.locator('#summary').evaluate((e) => e.getBoundingClientRect().top);
    const before = await top();
    await page.locator('.status-row').evaluate((e) => {
      e.style.display = 'none';
    });
    expect(await top()).toBe(before);
  });

for (const [width, height] of [
  [320, 640],
  [844, 390],
  [1280, 800],
])
  test(`the empty planner leaves no empty status row, and its messages still show, at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto(base);
    const row = page.locator('.status-row'),
      // Phones show the status on the sheet's handle.
      shown = page.locator(width === 1280 ? '#status' : '#peek-status');
    await expect(page.locator('#start-options')).toBeVisible();
    await expect(page.locator('#status')).toHaveAttribute(
      'aria-live',
      'polite',
    );
    await expect(row).toHaveCSS('display', 'none');
    // With a point set, the prompt for the other one.
    await page.locator('#location-0').fill('-22.97, -43.18');
    await page.locator('#location-0').press('Tab');
    await expect(row).toHaveCSS('display', 'flex');
    await expect(shown).toHaveText('Set your destination.');
    await expect(shown).toBeVisible();
    // An error with no point set.
    await page.goto('about:blank');
    await page.goto(base + '#v2=broken');
    await expect(page.locator('#start-options')).toBeVisible();
    await expect(row).toHaveCSS('display', 'flex');
    await expect(shown).toHaveText(
      'This route link is invalid. Start a new route below.',
    );
    await expect(shown).toBeVisible();
  });

for (const [width, height] of [
  [320, 568],
  [568, 320],
  [667, 375],
  [740, 360],
])
  test(`Save route and Export keep their words inside the button at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await mockRouting(page, { distance: 2100 });
    await page.goto(roadOptionsLink({ prefer: true }));
    await setLanguage(page, 'pt');
    await expect(page.locator('#save-route')).toHaveText('Salvar rota');
    for (const id of ['save-route', 'export'])
      expect(
        await page.locator(`#${id}`).evaluate((e) => {
          const range = document.createRange();
          range.selectNodeContents(e);
          const text = range.getBoundingClientRect(),
            button = e.getBoundingClientRect();
          return Math.min(text.left - button.left, button.right - text.right);
        }),
      ).toBeGreaterThanOrEqual(6);
  });

for (const language of ['en', 'pt'] as const)
  test(`the Attention row keeps each of its longest findings on one line at 320px in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await mockRouting(page);
    await page.goto(roadOptionsLink({ prefer: true }));
    await setLanguage(page, language);
    const row = page.locator('#attention-alert');
    await expect(row).toBeVisible({ timeout: 15000 });
    // Every kind found, in miles, with the longest advice: the row's own
    // markup, filled as TripCard fills it.
    const pt = language === 'pt';
    await row.evaluate((element, pt) => {
      const facts = pt
        ? [
            '12 inclinações fortes',
            '123,4 mi sem asfalto',
            '123,4 mi sem dados de pavimento',
            '123,4 mi no escuro',
          ]
        : [
            '12 steep grades',
            '123.4 mi unpaved',
            '123.4 mi without surface data',
            '123.4 mi in the dark',
          ];
      const span = (value: string, className = '') => {
        const node = document.createElement('span');
        node.className = className;
        node.textContent = value;
        return node;
      };
      const list = span('', 'route-alert-detail attention-facts');
      facts.forEach((fact, i) => list.append(...(i ? [' '] : []), span(fact)));
      element
        .querySelector('.route-alert-text')!
        .replaceChildren(
          span(pt ? 'Atenção' : 'Attention', 'route-alert-title'),
          list,
          span(
            pt
              ? 'Saia até 15 de dez., 06:45 para chegar antes do pôr do sol.'
              : 'Leave by Dec 15, 06:45 AM to arrive before sunset.',
            'route-alert-detail',
          ),
        );
    }, pt);
    expect(
      await row.evaluate((element) => [
        element.scrollWidth <= element.clientWidth,
        ...[
          ...element.querySelectorAll<HTMLElement>('.attention-facts > span'),
        ].map(
          (fact) =>
            new Set([...fact.getClientRects()].map((r) => Math.round(r.top)))
              .size === 1,
        ),
      ]),
    ).toEqual([true, true, true, true, true]);
  });

for (const language of ['en', 'pt'] as const)
  test(`the closed panel's status is heard once, and not again as it opens, in ${language} (#563)`, async ({
    page,
  }) => {
    const say =
      language === 'pt'
        ? {
            locked:
              'Rota bloqueada. Mapa, exportação e compartilhamento continuam funcionando.',
            unlocked: 'Edição desbloqueada.',
            invalid: 'Este arquivo não é um GPX, TCX ou FIT válido.',
            ready: 'Rota pronta.',
            undone: 'Alteração desfeita.',
          }
        : {
            locked: 'Route locked. Map, export and sharing still work.',
            unlocked: 'Editing unlocked.',
            invalid: 'This file is not a valid GPX, TCX or FIT file.',
            ready: 'Route ready.',
            undone: 'Change undone.',
          };
    await page.setViewportSize({ width: 390, height: 844 });
    await mockRouting(page);
    await page.goto(twoPointLink(language));
    await routeReady(page);
    const panel = page.locator('#route-panel');
    await page.locator('#panel-toggle').click();
    await expect(panel).toBeHidden();
    await hearPage(page);
    // A result, and a failure, both shown on the handle.
    await pressMapTool(page, 'lock');
    await expect(page.locator('#peek-status')).toHaveText(say.locked);
    await heardOnce(page, say.locked);
    await pressMapTool(page, 'lock');
    await heardOnce(page, say.unlocked);
    await page.locator('#import').setInputFiles({
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('not a track'),
    });
    await expect(page.locator('#peek-status')).toHaveText(say.invalid);
    await heardOnce(page, say.invalid);
    // Nor again as the panel opens over it, or closes.
    const before = await said(page);
    await page.locator('#panel-toggle').click();
    await expect(panel).toBeVisible();
    await expect(page.locator('#status')).toHaveText(say.invalid);
    await page.waitForTimeout(300);
    expect(await said(page)).toEqual(before);
    // Open, the status is heard once, as it always was.
    await page.locator('#reverse').click();
    await heardOnce(page, say.ready);
    await page.locator('#undo').click();
    await heardOnce(page, say.undone);
    // What was said with it open is not said again as it closes and opens.
    const open = await said(page);
    await page.locator('#panel-toggle').click();
    await expect(panel).toBeHidden();
    await page.locator('#panel-toggle').click();
    await expect(panel).toBeVisible();
    await page.waitForTimeout(300);
    expect(await said(page)).toEqual(open);
  });
