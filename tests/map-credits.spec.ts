import { test, expect } from '@playwright/test';
import {
  chooseColoring,
  coloringKinds,
  mapReady,
  mockBasemap,
  turnMap,
} from './map-helpers';
import { base, mockRouting, setLanguage } from './app-helpers';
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
          // The half-height sheet keeps the credits on the map above it,
          // beside the tool column.
          expect(open.y + open.height).toBeLessThanOrEqual(sheet.y);
          expect(open.x + open.width).toBeLessThan(
            (await page.locator('#map-more').boundingBox())!.x,
          );
        }
        await page.locator('#panel-toggle').tap();
      }
      await page.locator('#layers-toggle').tap();
      await page.locator(`[data-layer=${layer}]`).tap();
      await expect(toggle).toHaveAccessibleName('Map credits');
      await expect(toggle).toHaveAttribute('aria-haspopup', 'dialog');
      const button = (await toggle.boundingBox())!;
      const map = (await page.locator('#map').boundingBox())!;
      // Phones hide the zoom buttons; the credits sit below the map tools
      // instead, under More map tools, last in the row or the column.
      const zoom = (await page
        .locator(phone ? '#map-more' : '.map-zoom-out')
        .boundingBox())!;
      expect(button.width).toBeGreaterThanOrEqual(44);
      expect(button.height).toBeGreaterThanOrEqual(44);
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
  const [help] = await Promise.all([
    page.waitForEvent('popup'),
    page.locator('#help').click(),
  ]);
  await help.waitForLoadState();
  // English, chosen and remembered, opens at the bare URL with the route.
  await expect(help).toHaveURL(/\/help#v2=/);
  await help.close();
  expect(page.url()).toBe(appUrl);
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
    record();
  });
}
const meets = (a: Box, b: Box) =>
  a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
type Frames = Awaited<ReturnType<typeof moveSheet>>;
/** Where the credits rest above the closed sheet: the map's corner. */
const CORNER = 320 - 10;
/**
 * On every frame the credits show with their whole target theirs to tap,
 * clear of the tool column and of a shown legend; they are in the corner, and
 * the legend shows, only over the closed sheet's final height.
 */
function expectClear(frames: Frames) {
  const end = frames.at(-1)!;
  for (const [i, frame] of frames.entries()) {
    expect(frame.shown, `frame ${i}`).toBe(true);
    expect(frame.reached, `frame ${i}`).toBe(5);
    for (const tool of frame.column)
      expect(meets(frame.credits, tool), `frame ${i}`).toBe(false);
    if (Math.round(frame.credits[2]) === CORNER)
      expect(frame.sheetTop, `frame ${i}`).toBe(end.sheetTop);
    if (frame.legendShown) {
      expect(meets(frame.credits, frame.legend), `frame ${i}`).toBe(false);
      expect(frame.sheetTop, `frame ${i}`).toBe(end.sheetTop);
    }
  }
}
// Short phones with the compass shown, where the corner above the open sheet
// is the tool column's: closing, the credits come down with the sheet before
// going back to the corner; opening, they rise with it beside the column.
for (const height of [540, 568])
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
      // At rest: 10 px above the sheet, in the corner when it is closed and
      // beside the tool column when it is open.
      expect(Math.round(end.sheetTop - end.credits[3])).toBe(10);
      expect(Math.round(end.credits[2])).toBe(
        closing ? CORNER : Math.round(end.column[4][0] - 10),
      );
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
