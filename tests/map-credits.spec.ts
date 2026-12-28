import { test, expect, type Page } from '@playwright/test';
import {
  chooseColoring,
  coloringKinds,
  mapReady,
  mockBasemap,
  turnMap,
} from './map-helpers';
import { base, mockRouting, openArea, setLanguage, taken } from './app-helpers';
import { defaults, encodeState } from '../src/core';
test.use({ isMobile: true, hasTouch: true });
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (route) => route.fulfill({ status: 204 }));

  await page.addInitScript(() =>
    localStorage.setItem('detect-region', 'false'),
  );
  await mockBasemap(page);
});
for (const [width, height] of [
  [360, 844],
  [390, 844],
  [430, 844],
  [844, 360],
  [844, 390],
  [844, 430],
  [1280, 800],
]) {
  for (const layer of ['standard', 'satellite']) {
    test(`${layer} credits stay anchored and accessible at ${width}×${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto(base);
      await taken(page);
      const toggle = page.locator('.map-credits-toggle');
      // Phones, upright or sideways (#252), where the panel lies on the map:
      // a bottom sheet upright, a panel on the left sideways.
      const phone = width < 760 || height <= 500,
        sideways = height <= 500;
      if (phone) {
        await expect(toggle).toBeVisible();
        const open = (await toggle.boundingBox())!,
          sheet = (await page.locator('#sheet').boundingBox())!;
        if (sideways)
          // Beside the panel, at the bottom of the map.
          expect(open.x).toBeGreaterThanOrEqual(sheet.x + sheet.width);
        else {
          // The half-height sheet keeps the credits on the map above it, at
          // its right edge, below the tool column.
          expect(open.y + open.height).toBeLessThanOrEqual(sheet.y);
          expect(width - open.x - open.width).toBe(10);
          const more = (await page.locator('#map-more').boundingBox())!;
          expect(open.y).toBeGreaterThanOrEqual(more.y + more.height + 8);
        }
        await page.locator('#panel-toggle').tap();
      }
      await page.locator('#layers-toggle').tap();
      await page.locator(`[data-layer=${layer}]`).tap();
      await expect(toggle).toHaveAccessibleName('Map credits');
      await expect(toggle).toHaveAttribute('aria-haspopup', 'dialog');
      const button = (await toggle.boundingBox())!;
      const map = (await page.locator('#map').boundingBox())!;
      // The credits sit below the tools, anchored to the map's right edge.
      const zoom = (await page
        .locator(phone ? '#map-more' : '.map-zoom-out')
        .boundingBox())!;
      expect(button.width).toBeGreaterThanOrEqual(44);
      expect(button.height).toBeGreaterThanOrEqual(44);
      if (!sideways)
        expect(
          Math.abs(button.x + button.width / 2 - zoom.x - zoom.width / 2),
        ).toBeLessThanOrEqual(1);
      expect(button.y).toBeGreaterThanOrEqual(zoom.y + zoom.height);
      expect(map.x + map.width - button.x - button.width).toBe(10);
      // Upright phones keep the credits above the closed bottom sheet.
      expect(map.y + map.height - button.y - button.height).toBe(
        phone && !sideways
          ? (await page.locator('#sheet').boundingBox())!.height + 10
          : 10,
      );
      if (phone && !sideways)
        expect(button.y + button.height).toBeLessThanOrEqual(
          (await page.locator('#panel-toggle').boundingBox())!.y - 8,
        );
      await toggle.tap();
      const dialog = page.getByRole('dialog', { name: 'Map credits' });
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute('aria-modal', 'true');
      await expect(
        dialog.getByRole('button', { name: 'Close', exact: true }),
      ).toBeFocused();
      await expect(page.locator('#map-credits-summary')).toHaveCount(0);
      await expect(
        dialog.getByRole('link', {
          name: '© OpenStreetMap contributors',
          exact: true,
        }),
      ).toHaveCount(1);
      await expect(
        dialog.getByRole('link', { name: 'MapLibre GL JS', exact: true }),
      ).toHaveCount(1);
      if (layer === 'satellite') {
        await expect(dialog).toContainText(
          'EOxCloudless by EOX IT Services GmbH',
        );
        await expect(dialog).toContainText(
          'Contains modified Copernicus Sentinel data 2025',
        );
        await expect(
          dialog.getByRole('link', { name: 'CC BY-NC-SA 4.0', exact: true }),
        ).toHaveAttribute(
          'href',
          'https://creativecommons.org/licenses/by-nc-sa/4.0/',
        );
      } else await expect(dialog).not.toContainText('EOX');
      await expect(
        dialog.getByRole('link', { name: 'OpenFreeMap', exact: true }),
      ).toHaveCount(1);
      for (const link of await dialog.getByRole('link').all()) {
        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(
          43.99,
        );
      }
      const box = (await dialog.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
      expect(box.width).toBeLessThanOrEqual(360);
      const titleBox = (await dialog.getByRole('heading').boundingBox())!;
      const closeBox = (await dialog.getByRole('button').boundingBox())!;
      expect(titleBox.y).toBeGreaterThanOrEqual(box.y + 8);
      expect(closeBox.y + closeBox.height).toBeLessThanOrEqual(
        box.y + box.height - 8,
      );
      await page.keyboard.press('Tab');
      await expect(dialog.getByRole('link').first()).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(dialog.getByRole('button')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(toggle).toBeFocused();
      await toggle.tap();
      await page.mouse.click(2, 2);
      await expect(dialog).toBeHidden();
      await expect(toggle).toBeFocused();
      if (width < 760) {
        // Reopened at half height, the sheet leaves the credits reachable.
        await page.locator('#panel-toggle').tap();
        await expect(toggle).toBeVisible();
      }
    });
  }
}
test('credit and help links preserve a route in the app; modal translates and follows layer changes', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await context.route('https://maplibre.org/**', (route) =>
    route.fulfill({ body: 'MapLibre' }),
  );
  await context.route('https://creativecommons.org/**', (route) =>
    route.fulfill({ body: 'License' }),
  );
  await page.goto(base);
  await page.locator('#import').setInputFiles('docs/example.gpx');
  await expect(page.locator('#download')).toBeEnabled();
  const appUrl = page.url();
  const toggle = page.locator('.map-credits-toggle');
  const dialog = page.getByRole('dialog');
  await page.locator('#layers-toggle').click();
  await page.locator('[data-layer=satellite]').click();
  await toggle.click();
  for (const name of ['MapLibre GL JS', 'CC BY-NC-SA 4.0']) {
    const [popup] = await Promise.all([
      page.waitForEvent('popup'),
      dialog.getByRole('link', { name, exact: true }).click(),
    ]);
    await popup.waitForLoadState();
    await popup.close();
    expect(page.url()).toBe(appUrl);
    await expect(dialog).toBeVisible();
  }
  // A device preference update can occur while the modal is open.
  await page
    .locator('[data-layer=standard]')
    .evaluate((button: HTMLButtonElement) => button.click());
  await expect(dialog).toBeHidden();
  await toggle.click();
  await expect(dialog).not.toContainText('EOX');
  await page.keyboard.press('Escape');
  await setLanguage(page, 'pt');
  await expect(toggle).toHaveAccessibleName('Créditos do mapa');
  await page.locator('#layers-toggle').click();
  await page.locator('[data-layer=satellite]').click();
  await toggle.click();
  await expect(dialog).toHaveAccessibleName('Créditos do mapa');
  await expect(dialog).toContainText(
    'Contém dados Copernicus Sentinel modificados de 2025',
  );
  await expect(dialog).toContainText('© colaboradores do OpenStreetMap');
  await dialog.getByRole('button', { name: 'Fechar', exact: true }).click();
  await expect(toggle).toBeFocused();
  await setLanguage(page, 'en');
  await expect(toggle).toHaveAccessibleName('Map credits');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toggle.click();
  await expect(dialog).toContainText(
    'Contains modified Copernicus Sentinel data 2025',
  );
  expect(
    await dialog.evaluate((el) => getComputedStyle(el).animationName),
  ).toBe('none');
  await page.keyboard.press('Escape');
  await openArea(page, 'help');
  // English, chosen and remembered, opens at the bare URL with the route.
  await expect(page).toHaveURL(/\/help#v2=/);
  await page.goBack();
  await expect(page).toHaveURL(appUrl);
  await expect(page.locator('#download')).toBeEnabled();
});

/** A box as [left, top, right, bottom]. */
type Box = [number, number, number, number];
/**
 * Taps the sheet's handle, then records the credits on every frame until the
 * sheet and the credits stop moving: their box, how many of the five points
 * of their 44 px target (corners and center) reach them, the tool column's
 * buttons, the route legend, the sheet's top and whether it is closed.
 */
function moveSheet() {
  const box = (e: Element): Box => {
    const r = e.getBoundingClientRect();
    return [r.left, r.top, r.right, r.bottom];
  };
  const credits = document.querySelector('.map-credits')!,
    sheet = document.querySelector('#sheet')!,
    legend = document.querySelector<HTMLElement>('.route-legend')!;
  const column = [
    '#locate',
    '#layers-toggle',
    '#undo',
    '#redo',
    '#map-more',
    '#compass',
  ].map((s) => document.querySelector(s)!);
  type Frame = {
    credits: Box;
    shown: boolean;
    reached: number;
    column: Box[];
    legend: Box;
    legendShown: boolean;
    sheetTop: number;
    closed: boolean;
  };
  const frames: Frame[] = [];
  return new Promise<Frame[]>((done) => {
    let still = 0;
    const record = () => {
      const [l, t, r, b] = box(credits);
      const frame = {
        credits: [l, t, r, b] as Box,
        shown: getComputedStyle(credits).visibility !== 'hidden',
        reached: [
          [l + 1, t + 1],
          [r - 1, t + 1],
          [l + 1, b - 1],
          [r - 1, b - 1],
          [(l + r) / 2, (t + b) / 2],
        ].filter(([x, y]) => credits.contains(document.elementFromPoint(x, y)))
          .length,
        column: column.map(box),
        legend: box(legend),
        legendShown:
          !legend.hidden && getComputedStyle(legend).visibility !== 'hidden',
        sheetTop: box(sheet)[1],
        closed: document.body.classList.contains('panel-closed'),
      };
      const last = frames.at(-1);
      still =
        last &&
        JSON.stringify([last.credits, last.legendShown, last.sheetTop]) ===
          JSON.stringify([frame.credits, frame.legendShown, frame.sheetTop])
          ? still + 1
          : 0;
      frames.push(frame);
      // Settled: ten frames without movement, or a bound against a loop.
      if (still < 10 && frames.length < 600) requestAnimationFrame(record);
      else done(frames);
    };
    (document.querySelector('#panel-toggle') as HTMLElement).click();
    // From the first frame painted after the tap.
    requestAnimationFrame(record);
  });
}
const meets = (a: Box, b: Box) =>
  a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
type Frames = Awaited<ReturnType<typeof moveSheet>>;
/** Where the credits rest above the closed sheet: the map's corner. */
const CORNER = 320 - 10;
/**
 * On every frame the credits show with their whole target theirs to tap,
 * clear of the tool column and of a shown legend; the legend shows only over
 * the closed sheet's final height.
 */
function expectClear(frames: Frames) {
  const end = frames.at(-1)!;
  for (const [i, frame] of frames.entries()) {
    expect(frame.shown, `frame ${i}`).toBe(true);
    expect(frame.reached, `frame ${i}`).toBe(5);
    for (const tool of frame.column)
      expect(meets(frame.credits, tool), `frame ${i}`).toBe(false);
    if (frame.legendShown) {
      expect(meets(frame.credits, frame.legend), `frame ${i}`).toBe(false);
      expect(frame.sheetTop, `frame ${i}`).toBe(end.sheetTop);
    }
  }
}
// Short phones with the compass shown: both resting heights leave credits
// below the compact tool column, even as they move with the sheet. Screens
// whose map, above the main navigation's bar, is 568 and 600 px tall;
// shorter, the credits step aside from the tools, as the test below checks.
for (const height of [632, 664])
  test(`the credits stay clear of the sheet and the tool column as the sheet closes and opens at 320×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height });
    await page.goto(base);
    await mapReady(page);
    await turnMap(page, 45);
    await expect(page.locator('#compass')).toBeVisible();
    for (const closing of [true, false]) {
      const frames = await page.evaluate(moveSheet);
      const end = frames.at(-1)!;
      expect(end.closed).toBe(closing);
      expectClear(frames);
      // At rest both sheet heights leave the corner free for the credits.
      expect(Math.round(end.sheetTop - end.credits[3])).toBe(10);
      expect(Math.round(end.credits[2])).toBe(CORNER);
    }
  });
// A route colored by grade: closed, its legend shares the row above the
// sheet with the credits, so closing it shows again only once the sheet is
// measured closed and the credits are back in the corner, never under them.
for (const language of ['en', 'pt'] as const)
  test(`the grade legend shows again clear of the credits as the sheet closes at 320×568 in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await mockRouting(page);
    await page.route('**/v1/elevation?**', (r) => {
      const lons = new URL(r.request().url()).searchParams
        .get('longitude')!
        .split(',');
      // Up and down every other point: every grade class has a stretch.
      return r.fulfill({
        json: { elevation: lons.map((_, i) => (i % 2 ? 600 : 400)) },
      });
    });
    const state = defaults();
    state.points = [
      { name: 'Start', coord: [-22.97, -43.18] },
      { name: 'End', coord: [-23.02, -43.48] },
    ];
    await page.goto(base + encodeState(state));
    await setLanguage(page, language);
    await expect(page.locator('#download')).toBeEnabled();
    await mapReady(page);
    await turnMap(page, 45);
    await expect(page.locator('#compass')).toBeVisible();
    await chooseColoring(page, 'grade');
    await expect.poll(() => coloringKinds(page)).toContain('steep-up');
    const frames = await page.evaluate(moveSheet);
    const end = frames.at(-1)!;
    expect(end.closed).toBe(true);
    expectClear(frames);
    expect(end.legendShown).toBe(true);
    expect(Math.round(end.credits[2])).toBe(CORNER);
  });

/** Room the credits keep from a map tool (TOOL_CLEARANCE, src/map-credits.ts). */
const CLEARANCE = 8;
/**
 * The credits, the sheet and the map tools shown at this moment: whether the
 * credits show and stand aside, how many of the five points of their target
 * reach them, the boxes of the tools and the route legend.
 */
function creditsFrame() {
  const box = (e: Element): Box => {
    const r = e.getBoundingClientRect();
    return [r.left, r.top, r.right, r.bottom];
  };
  const shown = (e: Element) =>
    e.getClientRects().length > 0 &&
    getComputedStyle(e).visibility !== 'hidden';
  const credits = document.querySelector('.map-credits')!,
    legend = document.querySelector('.route-legend')!;
  const [l, t, r, b] = box(credits);
  return {
    credits: [l, t, r, b] as Box,
    shown: shown(credits),
    reached: [
      [l + 1, t + 1],
      [r - 1, t + 1],
      [l + 1, b - 1],
      [r - 1, b - 1],
      [(l + r) / 2, (t + b) / 2],
    ].filter(([x, y]) => credits.contains(document.elementFromPoint(x, y)))
      .length,
    tools: [...document.querySelectorAll('#map-corner-top-right button')]
      .filter((tool) => !tool.closest('#layers-menu') && shown(tool))
      .map(box),
    groups: [...document.querySelectorAll('#map-corner-top-right > *')]
      .filter((group) => group.getClientRects().length > 0)
      .map(box),
    legend: shown(legend) ? box(legend) : null,
    sheetTop: box(document.querySelector('#sheet')!)[1],
    full: document.body.classList.contains('sheet-full'),
    header: box(document.querySelector('#sheet > header')!)[3],
    width: innerWidth,
  };
}
type CreditsFrame = ReturnType<typeof creditsFrame>;
/** Whether two boxes come within `room` pixels of each other. */
const near = (a: Box, b: Box, room = CLEARANCE) =>
  a[0] - b[2] < room &&
  b[0] - a[2] < room &&
  a[1] - b[3] < room &&
  b[1] - a[3] < room;
/**
 * Upright, at every moment of a drag or a settle: the credits ride 10 px
 * above the sheet (more only while it settles; hidden over the full sheet), whole and theirs to tap,
 * clear of every tool shown and of the legend, at the map's right edge unless
 * standing there would bring them within the clearance of a tool or onto the
 * column's box.
 */
function expectBeside(frame: CreditsFrame, at: string, settling = false) {
  // Hidden over the full sheet, and from where they would pass under the
  // header on the way there.
  if (frame.full || frame.credits[1] < frame.header) {
    expect(frame.shown, at).toBe(false);
    return;
  }
  expect(frame.shown, at).toBe(true);
  expect(frame.reached, at).toBe(5);
  // Settling, an opening sheet catches up with credits already risen to
  // their place (#414): above its edge, never behind it.
  const above = Math.round(frame.sheetTop - frame.credits[3]);
  if (settling) expect(above, at).toBeGreaterThanOrEqual(10);
  else expect(above, at).toBe(10);
  for (const tool of frame.tools)
    expect(near(frame.credits, tool), at).toBe(false);
  if (frame.legend) expect(meets(frame.credits, frame.legend), at).toBe(false);
  const edge = frame.width - 10;
  const [, top, , bottom] = frame.credits;
  const atEdge: Box = [edge - 44, top, edge, bottom];
  const crowded =
    frame.tools.some((tool) => near(atEdge, tool)) ||
    frame.groups.some((group) => near(atEdge, group, 0));
  // Aside, 10 px left of the column, the tools farthest right, and of any
  // tool still near there (on the shortest phones Compass, Undo and Redo
  // stand in a strip before the column).
  let right = crowded
    ? Math.max(...frame.tools.map(([left]) => left)) - 10
    : edge;
  for (;;) {
    const close = frame.tools.filter((tool) =>
      near(
        [right - (frame.credits[2] - frame.credits[0]), top, right, bottom],
        tool,
      ),
    );
    if (!close.length) break;
    right = Math.min(...close.map(([left]) => left)) - 10;
  }
  expect(Math.round(frame.credits[2]), at).toBe(Math.round(right));
}
/**
 * The next `count` frames, each measured as creditsFrame does and as it is
 * painted: in a resize observer, which the browser calls once the frame is
 * laid out and the app's own observer has followed the sheet. A timer after
 * the frame may run once a task (the route arriving) has changed the sheet
 * for the next one, and would measure a page that is never painted.
 */
const paintedFrames = (page: Page, count: number): Promise<CreditsFrame[]> =>
  page.evaluate(`new Promise((done) => {
    const measure = ${creditsFrame.toString()};
    const frames = [];
    const record = () => {
      const laidOut = new ResizeObserver(() => {
        laidOut.disconnect();
        frames.push(measure());
        if (frames.length < ${count}) requestAnimationFrame(record);
        else done(frames);
      });
      laidOut.observe(document.body);
    };
    requestAnimationFrame(record);
  })`);
/**
 * Drags the sheet's handle by touch to `to` in even steps, checking the
 * credits after every step and on every frame of the settle that follows.
 */
async function dragChecked(page: Page, to: number, label: string) {
  const session = await page.context().newCDPSession(page);
  const x = page.viewportSize()!.width / 2;
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: y === undefined ? [] : [{ x, y }],
    });
  const from = (await page.locator('#panel-toggle').boundingBox())!.y + 10;
  await touch('touchStart', from);
  for (let step = 1; step <= 12; step++) {
    await touch('touchMove', from + ((to - from) * step) / 12);
    expectBeside(await page.evaluate(creditsFrame), `${label} step ${step}`);
  }
  await touch('touchEnd');
  await session.detach();
  const frames = await paintedFrames(page, 30);
  for (const [i, frame] of frames.entries())
    expectBeside(frame, `${label} settling, frame ${i}`, true);
  expectBeside(frames.at(-1)!, `${label} at rest`);
  return frames.at(-1)!;
}
// The iPhone report: with no route and the sheet half open, the credits stood
// beside the tool column though the map's right edge was free. They follow
// the sheet at that edge, up and down, and step aside only where a tool
// shown would come too near, by where the tools are, not by the sheet's size.
for (const [width, height] of [
  [320, 540],
  [320, 568],
  // An iPhone in Safari with its bars shown, as in the report.
  [390, 664],
  [390, 844],
] as const)
  for (const tools of [
    'none',
    'compass',
    'undo and redo with compass',
  ] as const)
    test(`the credits follow the sheet at the right edge, aside only near a tool, at ${width}×${height} with ${tools}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      if (tools === 'undo and redo with compass') {
        await mockRouting(page);
        const state = defaults();
        state.points = [
          { name: 'Start', coord: [-22.97, -43.18] },
          { name: 'End', coord: [-23.02, -43.48] },
        ];
        await page.goto(base + encodeState(state));
        await expect(page.locator('#download')).toBeEnabled();
        for (const step of ['#reverse', '#reverse'])
          await page.locator(step).evaluate((b) => (b as HTMLElement).click());
        await page.locator('#undo').tap();
        await expect(page.locator('#redo')).toBeEnabled();
        await expect(page.locator('#undo')).toBeEnabled();
      } else await page.goto(base);
      await mapReady(page);
      if (tools !== 'none') {
        await turnMap(page, 45);
        await expect(page.locator('#compass')).toBeVisible();
      }
      const half = await page.evaluate(creditsFrame);
      expectBeside(half, 'half open');
      if (tools === 'none' && width === 390)
        expect(Math.round(half.credits[2])).toBe(width - 10);
      // Up to full height, down to closed, then up again to half.
      const full = await dragChecked(page, 40, 'up');
      expect(full.full).toBe(true);
      const closed = await dragChecked(page, height - 4, 'down');
      // Closed, at the corner; on a 320 px phone the closed sheet's corner
      // can come near the tools above the main navigation, where the credits
      // step aside (`expectBeside`).
      if (width === 390) expect(Math.round(closed.credits[2])).toBe(width - 10);
      const reopened = await dragChecked(page, height * 0.55, 'up again');
      expect(reopened.full).toBe(false);
      expect(reopened.credits).toEqual(half.credits);
    });

// The closed sheet grows by a line as its status gives way to the route's
// name, distance and time: the credits rise with it in the same frame.
test('the credits stay whole above the closed sheet as the route arrives', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await mockRouting(page);
  const state = defaults();
  state.points = [
    { name: 'Start', coord: [-22.97, -43.18] },
    { name: 'End', coord: [-23.02, -43.48] },
  ];
  await page.goto(base + encodeState(state));
  await expect(page.locator('#download')).toBeEnabled();
  await mapReady(page);
  let arrive!: () => void;
  const arrival = new Promise<void>((done) => (arrive = done));
  await page.route(/\/route(\/v1\/driving\/|\?json=)/, async (route) => {
    await arrival;
    await route.fallback();
  });
  await page.locator('#reverse').tap();
  await expect(page.locator('#peek-status')).toHaveText('Calculating…');
  await page.locator('#panel-toggle').tap();
  await expect(page.locator('body')).toHaveClass(/sheet-measured-closed/);
  const before = (await paintedFrames(page, 1))[0];
  const frames = paintedFrames(page, 60);
  arrive();
  for (const [i, frame] of (await frames).entries())
    expectBeside(frame, `arriving, frame ${i}`);
  await expect(page.locator('#peek-status')).toHaveText('Route ready.');
  const after = (await paintedFrames(page, 1))[0];
  expectBeside(after, 'arrived');
  expect(after.sheetTop).toBeLessThan(before.sheetTop - 10);
});
