import { expect, test, type Page } from '@playwright/test';
import {
  coveredControls,
  drawIn,
  openTab,
  overlapping,
  setLanguage,
} from './app-helpers';
import { camera, HILL_ROUTE, openBusyMap, OVER_MAP, putAt } from './busy-map';
import { mapIdle, turnMap } from './map-helpers';

// What stands over the map leaves room for itself and for what the map shows:
// its tools and credits, a popup, a climb, the trash zone.

const TOOLS = '#map-corner-top-right, .map-credits';
const elevationOpen = async (page: Page) => {
  await openTab(page, 'elevation');
  await expect(page.locator('#elevation-chart svg')).toBeVisible();
};

for (const [width, height, language, folded] of [
  [1440, 900, 'en-US', []],
  [1040, 700, 'pt-BR', ['#fullscreen', '#fit', '#lock']],
  [800, 600, 'en-US', ['#undo', '#redo', '#fullscreen', '#fit', '#lock']],
  [1040, 520, 'pt-BR', ['#undo', '#redo', '#fullscreen', '#fit', '#lock']],
] as const)
  test(`with Elevation open every map tool and the credits show whole at ${width}x${height}`, async ({
    page,
  }) => {
    await openBusyMap(page, { width, height, language });
    await drawIn(page, 'DejaVu Sans');
    await elevationOpen(page);
    await turnMap(page, 40);
    await expect(page.locator('#compass')).toBeVisible();
    const more = page.locator('#map-more');
    await expect(more).toBeVisible({ visible: folded.length > 0 });
    const free = async () => {
      expect(await coveredControls(page, TOOLS)).toEqual([]);
      expect(await overlapping(page, OVER_MAP)).toEqual([]);
      const map = (await page.locator('#map').boundingBox())!;
      for (const tool of await page
        .locator('#map-corner-top-right button:visible, .map-credits')
        .all()) {
        const box = (await tool.boundingBox())!;
        expect(box.y).toBeGreaterThanOrEqual(map.y);
        expect(box.y + box.height).toBeLessThanOrEqual(map.y + map.height);
      }
    };
    await free();
    if (folded.length) {
      for (const tool of folded) await expect(page.locator(tool)).toBeHidden();
      // By the keyboard: open, choose, back on More.
      await more.focus();
      await page.keyboard.press('Enter');
      for (const tool of folded) {
        await expect(page.locator(tool)).toBeVisible();
        await expect(page.locator(`${tool} .button-label`)).toBeVisible();
      }
      expect(await coveredControls(page, '#map-more-menu')).toEqual([]);
      const menu = (await page.locator('#map-more-menu').boundingBox())!,
        map = (await page.locator('#map').boundingBox())!;
      expect(menu.y).toBeGreaterThanOrEqual(map.y);
      expect(menu.y + menu.height).toBeLessThanOrEqual(map.y + map.height);
      await page.locator('#fit').focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('#map-more-menu')).toBeHidden();
      await expect(more).toBeFocused();
    }
    // With the room back, so is the whole column, its focus with it.
    if (height < 560) return;
    await page.locator('#elevation > summary').click();
    if (height >= 600) await expect(more).toBeHidden();
    for (const tool of ['#undo', '#redo', '#fullscreen', '#fit', '#lock'])
      await expect(page.locator(tool)).toBeVisible();
    await free();
  });

test('Undo and Redo work from More map tools in the lowest window', async ({
  page,
}) => {
  await openBusyMap(page, { width: 800, height: 600 });
  await page.locator('#reverse').click();
  await expect(page.locator('#undo')).toBeEnabled();
  await page.locator('#undo').focus();
  await elevationOpen(page);
  const more = page.locator('#map-more');
  await more.click();
  await expect(page.locator('#undo')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(more).toBeFocused();
  await expect(page.locator('#points input').first()).toHaveValue('Station');
  await more.click();
  await expect(page.locator('#undo')).toBeDisabled();
  await expect(page.locator('#redo')).toBeFocused();
  await page.locator('#redo').click();
  await expect(page.locator('#points input').first()).toHaveValue('Lighthouse');
});

test('a tool keeps the focus as the window grows and lowers', async ({
  page,
}) => {
  await openBusyMap(page, { width: 1040, height: 640 });
  await page.locator('#fit').focus();
  await page.setViewportSize({ width: 1040, height: 540 });
  await expect(page.locator('#map-more')).toBeFocused();
  await page.setViewportSize({ width: 1040, height: 640 });
  await expect(page.locator('#fullscreen')).toBeFocused();
  await page.locator('#lock').focus();
  await page.setViewportSize({ width: 1040, height: 700 });
  await expect(page.locator('#lock')).toBeFocused();
});

/** The popup's box with the place it points at, and what covers part of it. */
const popupOver = (page: Page, selector: string) =>
  page.evaluate(
    ([selector, over]) => {
      const popup = document.querySelector(selector)!,
        map = document.querySelector('#map')!.getBoundingClientRect(),
        box = popup.getBoundingClientRect(),
        tip = popup.parentElement!.getBoundingClientRect();
      const covers = [...document.querySelectorAll(over)]
        .filter((e) => e.checkVisibility({ visibilityProperty: true }))
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return (
            r.width > 0 &&
            r.left < box.right &&
            r.right > box.left &&
            r.top < tip.bottom &&
            r.bottom > box.top
          );
        })
        .map((e) => e.id || e.className);
      return {
        covers,
        inside:
          box.left >= map.left &&
          box.right <= map.right &&
          box.top >= map.top &&
          tip.bottom <= map.bottom,
      };
    },
    [selector, OVER_MAP.join(',')] as const,
  );
const whole = { covers: [], inside: true };

for (const [width, height, language] of [
  [320, 568, 'pt-BR'],
  [360, 740, 'en-US'],
  [390, 844, 'pt-BR'],
  [430, 932, 'en-US'],
  [740, 360, 'pt-BR'],
  [1040, 700, 'pt-BR'],
  [1440, 900, 'en-US'],
] as const)
  test(`a popup opens clear of what is over the map at ${width}x${height} (${language})`, async ({
    page,
  }) => {
    await openBusyMap(page, {
      width,
      height,
      language,
      names: ['Station', 'Viewpoint of the old lighthouse keeper', 'Lake'],
    });
    await drawIn(page, 'DejaVu Sans');
    const map = (await page.locator('#map').boundingBox())!;
    // In each corner: under the brand, the note and the tools.
    for (const [x, y] of [
      [30, 60],
      [map.width / 2, 40],
      [map.width - 70, 90],
    ]) {
      await putAt(page, HILL_ROUTE[1], x, y);
      await page.locator('.route-marker').nth(1).dispatchEvent('click');
      await expect(page.locator('.point-popup')).toBeVisible();
      await expect.poll(() => popupOver(page, '.point-popup')).toEqual(whole);
      expect(await coveredControls(page, '.point-popup')).toEqual([]);
      // Its point's pin shows under it. Both are read at once, with the map at
      // rest: the pan that shows the popup whole moves them between readings.
      await mapIdle(page);
      const { foot, pin } = await page.evaluate(() => {
        const box = (selector: string) =>
          document.querySelector(selector)!.getBoundingClientRect();
        return {
          foot: box('.point-popup').bottom,
          pin: box('.route-marker.active span').top,
        };
      });
      expect(foot).toBeLessThanOrEqual(pin + 4);
      await page.keyboard.press('Escape');
    }
  });

test('the elevation of a place under the note opens in view', async ({
  page,
}) => {
  await openBusyMap(page, { width: 1040, height: 700, language: 'pt-BR' });
  const map = (await page.locator('#map').boundingBox())!;
  await page.mouse.click(map.x + 260, map.y + 90, { button: 'right' });
  await page.locator('#point-menu button').first().click();
  await expect(page.locator('.elevation-point-value')).toBeVisible();
  await expect
    .poll(() => popupOver(page, '.elevation-point-popup'))
    .toEqual(whole);
});

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [740, 360],
  [1040, 700],
])
  test(`a climb is framed clear of what is over the map at ${width}x${height}`, async ({
    page,
  }) => {
    await openBusyMap(page, { width, height });
    await elevationOpen(page);
    await page.locator('.climb').first().click();
    const covered = () =>
      page.evaluate(
        ([over, ends]) => {
          const map = (
            window as unknown as {
              plannerMap: {
                container: HTMLElement;
                project(c: readonly number[]): { x: number; y: number };
              };
            }
          ).plannerMap;
          const { left, top } = map.container.getBoundingClientRect();
          const boxes = [...document.querySelectorAll(over)]
            .filter((e) => e.checkVisibility({ visibilityProperty: true }))
            .map(
              (e) =>
                ({
                  name: e.id || e.className,
                  ...e.getBoundingClientRect().toJSON(),
                }) as DOMRect & { name: string },
            );
          return ends.flatMap((end) => {
            const at = map.project(end),
              x = at.x + left,
              y = at.y + top;
            return boxes
              .filter(
                (b) =>
                  b.width &&
                  x > b.left - 8 &&
                  x < b.right + 8 &&
                  y > b.top - 8 &&
                  y < b.bottom + 8,
              )
              .map((b) => `${b.name} over ${String(end)}`);
          });
        },
        [OVER_MAP.join(','), HILL_ROUTE.slice(0, 2)] as const,
      );
    await expect.poll(covered).toEqual([]);
    await mapIdle(page);
    expect(await covered()).toEqual([]);
  });

test('held sideways, an elevation label stays beside its point', async ({
  page,
}) => {
  await openBusyMap(page, { width: 740, height: 360 });
  await elevationOpen(page);
  const highest = page.locator('.map-extreme.highest');
  await expect(highest).toBeVisible();
  // Under the empty width of the tools' corner, whose row is above.
  const map = (await page.locator('#map').boundingBox())!;
  await putAt(page, HILL_ROUTE[1], map.width - 120, 200);
  await expect
    .poll(() =>
      highest.evaluate((chip) => {
        const box = chip.getBoundingClientRect(),
          at = chip.parentElement!.getBoundingClientRect();
        return Math.hypot(
          Math.max(box.left - at.left, 0, at.left - box.right),
          Math.max(box.top - at.top, 0, at.top - box.bottom),
        );
      }),
    )
    .toBeLessThan(20);
});

for (const [width, height] of [
  [1040, 700],
  [1440, 900],
  [390, 844],
])
  test(`the trash zone shows whole above what is at the map's foot at ${width}x${height}`, async ({
    page,
  }) => {
    await openBusyMap(page, { width, height });
    await setLanguage(page, 'pt-BR');
    await camera(page, { zoom: 11 });
    const pin = (await page.locator('.route-marker').nth(1).boundingBox())!;
    await page.mouse.move(pin.x + 15, pin.y + 12);
    await page.mouse.down();
    await page.mouse.move(pin.x + 45, pin.y + 50, { steps: 5 });
    await expect(page.locator('.map-trash')).toBeVisible();
    expect(await overlapping(page, ['.map-trash', ...OVER_MAP])).toEqual([]);
    // And takes the point dropped there.
    const zone = (await page.locator('.map-trash span').boundingBox())!;
    await page.mouse.move(zone.x + 28, zone.y + 6, { steps: 8 });
    await expect(page.locator('.map-trash')).toHaveClass(/hot/);
    await page.mouse.up();
    await expect(page.locator('#points input[id^=location]')).toHaveCount(3);
  });
