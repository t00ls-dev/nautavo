import { expect, test, type Page } from '@playwright/test';
import type { Coord } from '../src/core';
import {
  boxSettled,
  coveredControls,
  openArea,
  openTab,
  overlapping,
  pauseClock,
  pressMapTool,
  setLanguage,
  stepFrame,
} from './app-helpers';
import {
  camera,
  HILL_ROUTE,
  hiddenMarks,
  openBusyMap,
  OVER_MAP,
  putAt,
  watchMarks,
  type BusyMap,
} from './busy-map';
import { chooseColoring, closePanel, mapIdle } from './map-helpers';

// What marks the route on the map never hides another mark: points that share
// a pin and are chosen one by one, forecasts, heights and crossings that move
// beside their place or are counted by another (src/map-layout.ts).

const [STATION, , LAKE, LIGHTHOUSE] = HILL_ROUTE;
/** Home, the lake and home again. */
const THERE_AND_BACK = {
  points: [STATION, LAKE, STATION],
  names: ['Cabin', 'Lake', 'Cabin'],
};
/** Four stops 200 m from one another, then two more far away. */
const STOPS_TOGETHER = {
  points: [
    STATION,
    ...[1, 2, 3].map((i): Coord => [STATION[0] - 0.002 * i, STATION[1]]),
    LAKE,
    LIGHTHOUSE,
  ],
  names: ['Hotel', 'Café', 'Pharmacy', 'Market', 'Lake', 'Lighthouse'],
};
/** Fifteen stops on the way of the hill route. */
const MANY_STOPS: Coord[] = Array.from({ length: 15 }, (_, i) => {
  const at = (i / 14) * (HILL_ROUTE.length - 1),
    leg = Math.min(HILL_ROUTE.length - 2, Math.floor(at));
  const [from, to] = [HILL_ROUTE[leg], HILL_ROUTE[leg + 1]];
  return [
    from[0] + (to[0] - from[0]) * (at - leg),
    from[1] + (to[1] - from[1]) * (at - leg),
  ];
});

/** The list stands whole on the map, clear of what is over it. */
const listClear = async (page: Page) => {
  await expect
    .poll(() => overlapping(page, ['.map-list-popup', ...OVER_MAP]))
    .toEqual([]);
  expect(
    await coveredControls(
      page,
      '.map-list-popup .point-popup-header, .map-list-popup .point-popup-actions',
    ),
  ).toEqual([]);
};
const group = (page: Page) => page.locator('.route-group');
const ownPins = (page: Page) => page.locator('.route-marker:not(.grouped)');
const list = (page: Page) => page.locator('.map-list-popup');
const rows = (page: Page) => list(page).locator('.map-list-row');
const popup = (page: Page) => page.locator('.point-popup:not(.map-list-popup)');
const fields = (page: Page) => page.locator('#points input[id^=location]');
const elevation = async (page: Page) => {
  await openTab(page, 'elevation');
  await expect(page.locator('#elevation-chart svg')).toBeVisible();
  await expect(page.locator('.map-extreme')).toHaveCount(2);
};
const zoomOf = (page: Page) =>
  page.evaluate(() =>
    (
      window as unknown as { plannerMap: { getZoom(): number } }
    ).plannerMap.getZoom(),
  );
/** Every point has its number on the map, alone or in the pin it shares. */
async function pointsShown(page: Page, points: number) {
  const { alone, together } = await page.evaluate(() => ({
    alone: document.querySelectorAll('.route-marker:not(.grouped)').length,
    together: [...document.querySelectorAll('.route-group')].map((e) =>
      Number(/, (\d+) /.exec(e.getAttribute('aria-label')!)![1]),
    ),
  }));
  expect(alone + together.reduce((a, b) => a + b, 0)).toBe(points);
}
/** Every forecast shows or is in the count of one that does. */
const forecastsLost = (page: Page) =>
  page.evaluate(() => {
    const all = [...document.querySelectorAll('.weather-marker')];
    const shown = all.filter((e) => e.checkVisibility());
    return (
      all.length -
      shown.length -
      shown.reduce(
        (sum, e) =>
          sum +
          Number(
            e
              .querySelector('.weather-marker-count:not([hidden])')
              ?.textContent.slice(1) ?? 0,
          ),
        0,
      )
    );
  });

for (const [width, height, language, points] of [
  [320, 568, 'pt-BR', MANY_STOPS],
  [390, 844, 'en-US', MANY_STOPS],
  [740, 360, 'pt-BR', HILL_ROUTE],
  [1040, 700, 'en-US', MANY_STOPS],
  [1440, 900, 'pt-BR', MANY_STOPS],
] as const)
  test(`no mark hides another at any zoom or turn, with Elevation open, at ${width}x${height}`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await openBusyMap(page, { width, height, language, points: [...points] });
    await elevation(page);
    await mapIdle(page);
    const zoom = await zoomOf(page);
    for (const by of [0, -2, -1, 1, 2])
      for (const bearing of [0, 90, 200]) {
        await camera(page, { zoom: zoom + by, bearing });
        const view = `zoom ${by}, turned ${bearing}`;
        expect(await hiddenMarks(page), view).toEqual([]);
        await pointsShown(page, points.length);
        // Any other view may leave some out, and out of the counts.
        if (!by && !bearing) expect(await forecastsLost(page), view).toBe(0);
      }
  });

for (const [name, to] of [
  ['zooming out', { zoom: -2.5 }],
  ['zooming in', { zoom: 2 }],
  ['turning', { bearing: 170 }],
] as const)
  test(`${name}, no frame hides a mark and no pin comes and goes`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await openBusyMap(page, { width: 390, height: 844, points: MANY_STOPS });
    await elevation(page);
    await closePanel(page);
    await mapIdle(page);
    const seen = await watchMarks(page, {
      ...to,
      ...('zoom' in to ? { zoom: (await zoomOf(page)) + to.zoom } : {}),
    });
    // Every frame of the movement: 60 a second for a second and a half.
    expect(seen.hidden.length).toBeGreaterThan(90);
    expect(seen.hidden.flat()).toEqual([]);
    // The same pins never return once they changed.
    if ('zoom' in to) expect(new Set(seen.pins).size).toBe(seen.pins.length);
  });

test('marks that take 20 ms to place wait two frames at most, and end clear', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openBusyMap(page, { width: 390, height: 844, points: MANY_STOPS });
  await elevation(page);
  await closePanel(page);
  await mapIdle(page);
  // More than a frame; what takes longer waits longer (src/map-arranger.ts).
  await page.evaluate(() => {
    const { plannerMap } = window as unknown as {
      plannerMap: { apart(): unknown; placed: number };
    };
    const now = performance.now.bind(performance),
      apart = plannerMap.apart.bind(plannerMap);
    plannerMap.placed = 0;
    performance.now = () => now() + 20 * plannerMap.placed;
    plannerMap.apart = () => {
      plannerMap.placed++;
      return apart();
    };
  });
  const { hidden } = await watchMarks(page, {
    zoom: (await zoomOf(page)) - 2.5,
  });
  const placed = await page.evaluate(
    () =>
      (window as unknown as { plannerMap: { placed: number } }).plannerMap
        .placed,
  );
  expect(placed).toBeGreaterThanOrEqual(Math.floor(hidden.length / 3));
  expect(placed).toBeLessThan(hidden.length / 2);
  // What one frame left covered is clear by the third.
  const row = hidden.map((_, i) =>
    hidden.slice(i, i + 3).filter((marks) => marks.length),
  );
  expect(row.filter((marks) => marks.length > 2)).toEqual([]);
  expect(hidden.at(-1)).toEqual([]);
});

for (const [how, width, height] of [
  ['mouse', 1280, 800],
  ['keyboard', 1280, 800],
  ['touch', 390, 844],
  ['touch', 320, 568],
] as const)
  test(`points at one place are chosen one by one with ${how} at ${width}x${height}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ hasTouch: how === 'touch' });
    const page = await context.newPage();
    await openBusyMap(page, { width, height, ...THERE_AND_BACK });
    const press = async (target: ReturnType<Page['locator']>) => {
      if (how === 'touch') await target.tap();
      else if (how === 'mouse') await target.click();
      else {
        await target.focus();
        await page.keyboard.press('Enter');
      }
    };
    await expect(group(page)).toHaveText('1 · 3');
    await expect(group(page)).toHaveAttribute(
      'aria-label',
      '1 · 3, 2 points close together: Cabin, Cabin',
    );
    await expect(ownPins(page)).toHaveCount(1);
    await press(group(page));
    await expect(list(page)).toContainText('2 points at this place');
    await expect(rows(page)).toHaveText(['1Cabin', '3Cabin']);
    // Nothing parts them, so nothing offers it.
    await expect(list(page).locator('.point-popup-actions')).toHaveCount(0);
    await listClear(page);
    // The last one: it gets a pin of its own there, in use, and its popup.
    await press(rows(page).nth(1));
    await expect(list(page)).toHaveCount(0);
    await expect(popup(page).locator('.point-popup-number')).toHaveText('3');
    await expect(group(page)).toHaveCount(0);
    await expect(page.locator('.route-marker.active b')).toHaveText('3');
    // And back.
    await press(popup(page).getByRole('button', { name: 'See the 2 points' }));
    await expect(rows(page)).toHaveCount(2);
    await expect(rows(page).first()).toBeFocused();
    await expect(group(page)).toHaveText('1 · 3');
    await press(rows(page).nth(1));
    await press(popup(page).getByRole('button', { name: 'Remove' }));
    await expect(fields(page)).toHaveCount(2);
    await expect(fields(page).nth(1)).toHaveValue('Lake');
    await expect(group(page)).toHaveCount(0);
    await context.close();
  });

test('the point chosen among others leads back to them until another is used', async ({
  page,
}) => {
  await openBusyMap(page, { width: 1280, height: 800, ...THERE_AND_BACK });
  const back = popup(page).getByRole('button', { name: 'See the 2 points' });
  await group(page).click();
  await rows(page).nth(1).click();
  await expect(back).toBeVisible();
  // Its own pin, pressed again, says the same.
  await page.locator('.route-marker.active').dispatchEvent('click');
  await expect(popup(page).locator('.point-popup-number')).toHaveText('3');
  await expect(back).toBeVisible();
  // Another point: those two share their pin again.
  await ownPins(page).filter({ hasText: '2' }).dispatchEvent('click');
  await expect(popup(page).locator('.point-popup-number')).toHaveText('2');
  await expect(back).toHaveCount(0);
  await expect(group(page)).toHaveText('1 · 3');
  await expect(ownPins(page)).toHaveCount(1);
});

test('a locked point with nothing to offer closes the popup of another', async ({
  page,
}) => {
  await openBusyMap(page, { width: 1280, height: 800, ...THERE_AND_BACK });
  await pressMapTool(page, 'lock');
  await group(page).click();
  await rows(page).nth(1).click();
  await expect(popup(page)).toBeVisible();
  await ownPins(page).filter({ hasText: '2' }).dispatchEvent('click');
  await expect(popup(page)).toHaveCount(0);
  await expect(group(page)).toHaveText('1 · 3');
});

test('Enter on a pin with nothing to offer keeps the focus on it', async ({
  page,
}) => {
  const [first, , last] = HILL_ROUTE;
  await openBusyMap(page, { width: 1280, height: 800, points: [first, last] });
  const pin = page.locator('.route-marker[aria-label^="2, "]');
  await expect(pin).not.toHaveClass(/active/);
  await pin.focus();
  await page.keyboard.press('Enter');
  await expect(pin).toHaveClass(/active/);
  await expect(pin).toBeFocused();
});

test('two quick Tabs leave the mark in use in view', async ({ page }) => {
  await openBusyMap(page, { width: 1280, height: 800 });
  const pin = (n: number) =>
    page.locator(`.route-marker[aria-label^="${n}, "]`);
  // Every point far under the panel.
  await camera(page, { center: [-43.0, -22.95] });
  await pin(1).focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(pin(3)).toBeFocused();
  await expect
    .poll(async () => {
      const at = (await pin(3).boundingBox())!,
        map = (await page.locator('#map').boundingBox())!;
      return at.x >= map.x && at.x + at.width <= map.x + map.width;
    })
    .toBe(true);
  await mapIdle(page);
  expect(await overlapping(page, ['.route-marker:focus', ...OVER_MAP])).toEqual(
    [],
  );
});

test('the list names points without a name by their place in the route', async ({
  page,
}) => {
  await openBusyMap(page, {
    width: 1280,
    height: 800,
    points: [STATION, LAKE, STATION],
    names: ['Start', 'Destination', 'Start'],
  });
  await expect(group(page)).toHaveAttribute(
    'aria-label',
    '1 · 3, 2 points close together: Start, Destination',
  );
  await group(page).click();
  await expect(rows(page)).toHaveText(['1Start', '3Destination']);
  await setLanguage(page, 'pt-BR');
  await expect(rows(page)).toHaveText(['1Início', '3Destino']);
});

test('the heights stay clear after a change of units under an activity', async ({
  page,
}) => {
  await openBusyMap(page, { width: 1280, height: 800, points: MANY_STOPS });
  await elevation(page);
  // An activity hides them while they are drawn anew.
  await page.evaluate(() =>
    (
      window as unknown as { plannerMap: { solo(ids: string[] | null): void } }
    ).plannerMap.solo([]),
  );
  await openArea(page, 'settings');
  await page.locator('#distance-units').selectOption('imperial');
  await openArea(page, 'plan');
  await expect(page.locator('.map-extreme').first()).toContainText('ft');
  await page.evaluate(() =>
    (
      window as unknown as { plannerMap: { solo(ids: string[] | null): void } }
    ).plannerMap.solo(null),
  );
  await mapIdle(page);
  await expect(page.locator('.map-extreme:not(.away)').first()).toBeVisible();
  expect(await hiddenMarks(page)).toEqual([]);
});

test('the list of points is left with Escape, the map or its Close', async ({
  page,
}) => {
  await openBusyMap(page, { width: 1280, height: 800, ...THERE_AND_BACK });
  await group(page).focus();
  await page.keyboard.press('Space');
  await expect(rows(page).first()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(rows(page).nth(1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(list(page)).toHaveCount(0);
  await expect(group(page)).toBeFocused();
  await group(page).click({ button: 'right' });
  await expect(page.locator('#point-menu')).toBeHidden();
  await list(page).getByRole('button', { name: 'Close' }).click();
  await expect(group(page)).toBeFocused();
  await group(page).click();
  await expect(list(page)).toBeVisible();
  const map = (await page.locator('#map').boundingBox())!;
  await page.mouse.click(map.x + 30, map.y + map.height - 120);
  await expect(list(page)).toHaveCount(0);
});

test('one of the points at a place is dragged away from the others', async ({
  page,
}) => {
  await openBusyMap(page, { width: 1280, height: 800, ...THERE_AND_BACK });
  await group(page).click();
  await rows(page).nth(1).click();
  await mapIdle(page);
  const pin = (await page.locator('.route-marker.active').boundingBox())!;
  await page.mouse.move(pin.x + 15, pin.y + 14);
  await page.mouse.down();
  await page.mouse.move(pin.x + 95, pin.y + 74, { steps: 6 });
  await expect(popup(page)).toHaveCount(0);
  await page.mouse.up();
  await expect(group(page)).toHaveCount(0);
  await expect(ownPins(page)).toHaveCount(3);
  // The first stays where it was.
  await expect(fields(page).first()).toHaveValue('Cabin');
  await expect(fields(page).nth(2)).not.toHaveValue('Cabin');
});

test('a round trip of two points and a locked route give each its own pin', async ({
  page,
}) => {
  const [first, , last] = THERE_AND_BACK.points;
  await openBusyMap(page, {
    width: 1280,
    height: 800,
    points: [first, last],
    names: ['Cabin', 'Cabin'],
    road: [STATION, LAKE, STATION],
  });
  await pressMapTool(page, 'lock');
  await group(page).click();
  await rows(page).nth(1).click();
  await expect(popup(page).getByRole('button')).toHaveText([
    'Close',
    'See the 2 points',
  ]);
  await expect(page.locator('.route-marker.active b')).toHaveText('2');
  // The pin itself has nothing to offer, and leaves no other's popup.
  await page.keyboard.press('Escape');
  await expect(popup(page)).toHaveCount(0);
  await expect(group(page)).toHaveText('1 · 2');
});

for (const [width, height, language] of [
  [320, 568, 'pt-BR'],
  [390, 844, 'en-US'],
  [1040, 700, 'pt-BR'],
] as const)
  test(`stops close together share a pin that the map parts at ${width}x${height}`, async ({
    page,
  }) => {
    const pt = language === 'pt-BR';
    await openBusyMap(page, { width, height, language, ...STOPS_TOGETHER });
    const first = group(page).first();
    await expect(first).toHaveText('1–4');
    await expect(first).toHaveAttribute(
      'aria-label',
      `1–4, ${pt ? '4 pontos próximos' : '4 points close together'}: Hotel, Café, Pharmacy, Market`,
    );
    await first.click();
    await expect(rows(page)).toHaveText([
      '1Hotel',
      '2Café',
      '3Pharmacy',
      '4Market',
    ]);
    await listClear(page);
    await list(page)
      .getByRole('button', {
        name: pt ? 'Aproximar para separar' : 'Zoom in to separate them',
      })
      .click();
    await expect
      .poll(() => ownPins(page).count(), { timeout: 10_000 })
      .toBeGreaterThanOrEqual(4);
    await mapIdle(page);
    await expect(first).toHaveCount(0);
    expect(await hiddenMarks(page)).toEqual([]);
    // Each where its place is.
    const off = await page.evaluate((points) => {
      const { plannerMap } = window as unknown as {
        plannerMap: { project(c: Coord): { x: number; y: number } };
      };
      const map = document.querySelector('#map')!.getBoundingClientRect();
      return [...document.querySelectorAll('.route-marker')].map((e, i) => {
        const box = e.getBoundingClientRect(),
          at = plannerMap.project(points[i]);
        return Math.hypot(
          box.left + 15 - map.left - at.x,
          box.top + 36 - map.top - at.y,
        );
      });
    }, STOPS_TOGETHER.points);
    expect(Math.max(...off)).toBeLessThan(1);
  });

for (const [width, height, language] of [
  [320, 568, 'pt-BR'],
  [390, 844, 'en-US'],
] as const)
  test(`the list of points shows whole on a map slow to move at ${width}x${height}`, async ({
    page,
  }) => {
    await openBusyMap(page, { width, height, language, ...STOPS_TOGETHER });
    await pauseClock(page);
    await group(page).first().click();
    // The sheet leaves the map for the list, and the map starts to move.
    await stepFrame(page);
    await boxSettled(page, '#sheet');
    const moving = () =>
      page.evaluate(() =>
        (
          window as unknown as {
            plannerMap: { gl(): { isMoving(): boolean } };
          }
        ).plannerMap
          .gl()
          .isMoving(),
      );
    for (let i = 0; i < 9 && !(await moving()); i++) await stepFrame(page);
    expect(await moving()).toBe(true);
    // Its first frame takes as long as the route waits to be framed again
    // after the sheet (src/route-fit.ts).
    await page.clock.fastForward(150);
    await page.clock.resume();
    await mapIdle(page);
    await listClear(page);
  });

test('the shared pin follows the language', async ({ page }) => {
  await openBusyMap(page, { width: 1280, height: 800, ...THERE_AND_BACK });
  await setLanguage(page, 'pt-BR');
  await expect(group(page)).toHaveAttribute(
    'aria-label',
    '1 · 3, 2 pontos próximos: Cabin, Cabin',
  );
  await group(page).click();
  await expect(list(page)).toContainText('2 pontos neste lugar');
});

test('a height keeps its value beside its place, on a line where it is crowded', async ({
  page,
}) => {
  await openBusyMap(page, { width: 1040, height: 700, points: MANY_STOPS });
  await elevation(page);
  await mapIdle(page);
  const zoom = await zoomOf(page);
  const ties: { side: boolean; line: boolean }[] = [];
  for (const by of [0, -1]) {
    await camera(page, { zoom: zoom + by });
    ties.push(
      ...(await page.locator('.map-extreme:not(.away)').evaluateAll((labels) =>
        labels.map((label) => ({
          side: /\b(above|below|right|left)\b/.test(
            label.getAttribute('class')!,
          ),
          line: label
            .parentElement!.querySelector('.map-label-line')!
            .checkVisibility({ visibilityProperty: true }),
        })),
      )),
    );
  }
  // Each by its pointer or by its line, and both ways are seen.
  for (const { side, line } of ties) expect(side).toBe(!line);
  expect(new Set(ties.map(({ line }) => line)).size).toBe(2);
});

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [1040, 700],
])
  test(`crossings together are one mark with their list at ${width}x${height}`, async ({
    page,
  }) => {
    const booths: Coord[] = [0.1, 0.12, 0.5].map((f) => [
      HILL_ROUTE[0][0] + (HILL_ROUTE[1][0] - HILL_ROUTE[0][0]) * f,
      HILL_ROUTE[0][1] + (HILL_ROUTE[1][1] - HILL_ROUTE[0][1]) * f,
    ]);
    const busy: BusyMap = {
      width,
      height,
      road: [HILL_ROUTE[0], ...booths, ...HILL_ROUTE.slice(1)],
      toll: ([, lon]) => booths.some((at) => Math.abs(at[1] - lon) < 1e-4),
    };
    await openBusyMap(page, busy);
    await chooseColoring(page, 'crossings');
    if (width < 760) await closePanel(page);
    await expect(page.locator('.route-mark').first()).toBeVisible();
    await mapIdle(page);
    expect(await hiddenMarks(page)).toEqual([]);
    const several = page.locator('.route-mark[role=button]').first();
    const name = (await several.getAttribute('aria-label')) ?? '';
    const count = Number(/, (\d+) crossings here/.exec(name)?.[1]);
    await several.focus();
    await page.keyboard.press('Enter');
    await expect(list(page)).toContainText(`${count} crossings here`);
    await expect(rows(page)).toHaveCount(count);
    await expect(rows(page).first()).toHaveText(/^Toll(km|mi)\s\d/);
    await listClear(page);
    if (width >= 760) {
      // The profile draws the colorings anew, with the same crossings.
      await elevation(page);
      await expect(rows(page)).toHaveCount(count);
      await list(page).locator('.map-list').focus();
    }
    await page.keyboard.press('Escape');
    await expect(list(page)).toHaveCount(0);
    // On the mark that has them now, or on the map if it has one alone.
    await expect(
      page.locator('.route-mark:focus, .maplibregl-canvas:focus'),
    ).toHaveCount(1);
  });

test('the forecasts keep off the place of the person', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({
    latitude: LAKE[0],
    longitude: LAKE[1],
    accuracy: 20,
  });
  await openBusyMap(page, { width: 1280, height: 800 });
  await page.locator('#locate').click();
  const dot = page.locator('.location-dot');
  await expect(dot).toBeVisible();
  await putAt(page, LAKE, 300, 300);
  for (const part of ['.weather-marker-symbol', '.weather-marker-wind'])
    expect(await overlapping(page, ['.location-dot', part])).toEqual([]);
});
