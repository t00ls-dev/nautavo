import { test, expect } from '@playwright/test';
import { mockBasemap } from './map-helpers';
import {
  base,
  boxSettled,
  mockRegion,
  mockRouting,
  pressMapTool,
  setLanguage,
  twoPointLink,
} from './app-helpers';
test.use({ isMobile: true, hasTouch: true });
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (route) => route.fulfill({ status: 204 }));

  await mockBasemap(page);
  await mockRegion(page);
  await page.route('https://photon.komoot.io/**', (r) =>
    r.fulfill({ json: { features: [] } }),
  );
});
for (const width of [320, 360, 390, 430]) {
  for (const language of ['en', 'pt']) {
    test(`compact controls and cards at ${width}px in ${language}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
      await page.emulateMedia({
        colorScheme: language === 'pt' ? 'dark' : 'light',
      });
      await page.goto(base);
      await setLanguage(page, language);
      const smallInputs = await page
        .locator(
          'input:not([type="checkbox"], [type="radio"], [type="range"], [type="file"]), textarea, select',
        )
        .evaluateAll((elements) =>
          elements
            .filter(
              (element) => parseFloat(getComputedStyle(element).fontSize) < 16,
            )
            .map((element) => element.id),
        );
      expect(smallInputs).toEqual([]);
      await expect(page.locator('meta[name="viewport"]')).not.toHaveAttribute(
        'content',
        /user-scalable=no|maximum-scale=1/,
      );
      const labels =
        language === 'pt'
          ? [
              'Usar minha localização',
              'Camadas e análises',
              'Mais ferramentas do mapa',
              'Desfazer',
              'Refazer',
            ]
          : [
              'Use my location',
              'Layers and analyses',
              'More map tools',
              'Undo',
              'Redo',
            ];
      // Undo and Redo, last, keep their places hidden until they can act.
      const ids = ['locate', 'layers-toggle', 'map-more', 'undo', 'redo'];
      let lastBottom = 0;
      for (let i = 0; i < ids.length; i++) {
        const locator = page.locator(`#${ids[i]}`);
        if (i < 3) await expect(locator).toHaveAccessibleName(labels[i]);
        else await expect(locator).toBeHidden();
        await expect(locator).toHaveAttribute('title', labels[i]);
        const box = (await locator.boundingBox())!;
        expect(box.width).toBe(44);
        expect(box.height).toBe(44);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        expect(box.y).toBeGreaterThanOrEqual(lastBottom);
        lastBottom = box.y + box.height;
        expect(await locator.locator('.button-label').isVisible()).toBe(false);
      }
      await expect(page.locator('.map-action-control #undo')).toHaveCount(1);
      await expect(page.locator('#example')).toHaveCount(0);
      // Average speed belongs to the route summary card, with the departure.
      await expect(page.locator('#trip-options .speed-options')).toHaveCount(1);
      // Phones zoom with pinch and double tap, so the map tools column has room.
      await expect(page.locator('.map-zoom')).toBeHidden();
      expect(lastBottom).toBeLessThanOrEqual(
        (await page.locator('#route-panel').boundingBox())!.y,
      );
      expect((await page.locator('header').boundingBox())!.height).toBe(44);
      await expect(page.locator('#help')).toHaveAccessibleName(
        language === 'pt' ? 'Ajuda' : 'Help',
      );
      await page.locator('#layers-toggle').tap();
      await page.locator('[data-layer=satellite]').tap();
      await page.locator('#layers-toggle').tap();
      await expect(page.locator('#layers-toggle')).toHaveAttribute(
        'aria-expanded',
        'true',
      );
      // Layers and analyses is a sheet from the bottom of the screen (#308), whole
      // without scrolling.
      const menu = (await page.locator('#layers-menu').boundingBox())!,
        column = (await page.locator('#map-more').boundingBox())!;
      expect(menu.x).toBe(0);
      expect(Math.round(menu.y + menu.height)).toBe(width === 320 ? 568 : 844);
      expect(
        await page
          .locator('#layers-menu')
          .evaluate((e) => e.scrollHeight <= e.clientHeight),
      ).toBe(true);
      await page.keyboard.press('Escape');
      // With the sheet open, the credits stay on the map above it, at its
      // right edge below the tool column.
      await expect(page.locator('.map-credits-toggle')).toBeVisible();
      const openCredit = (await page.locator('.map-credits').boundingBox())!;
      expect(openCredit.y + openCredit.height).toBeLessThanOrEqual(
        (await page.locator('#sheet').boundingBox())!.y,
      );
      expect(openCredit.x + openCredit.width).toBe(width - 10);
      expect(openCredit.y).toBeGreaterThanOrEqual(column.y + column.height + 8);
      await page.locator('#panel-toggle').tap();
      const credit = (await page.locator('.map-credits').boundingBox())!,
        handle = (await page.locator('#panel-toggle').boundingBox())!;
      expect(credit.y + credit.height).toBeLessThanOrEqual(handle.y);
      expect(credit.width).toBe(44);
      expect(credit.height).toBe(44);
      expect(
        Math.abs(credit.x + credit.width / 2 - (column.x + column.width / 2)),
      ).toBeLessThanOrEqual(1);
      const toggle = page.locator('.map-credits-toggle');
      await expect(toggle).toHaveAccessibleName(
        language === 'pt' ? 'Créditos do mapa' : 'Map credits',
      );
      await toggle.tap();
      await expect(page.locator('.map-credits-dialog')).toBeVisible();
      await expect(page.locator('.map-credits-dialog')).toContainText(
        'OpenFreeMap',
      );
      await expect(page.locator('.map-credits-dialog')).toContainText(
        'CC BY 4.0',
      );
      await page.keyboard.press('Escape');
      await expect(page.locator('.map-credits-dialog')).toBeHidden();
      await expect(toggle).toBeFocused();
      await page.locator('#panel-toggle').tap();
      await page.locator('#location-0').fill('38.72, -9.14');
      await page.locator('#location-0').press('Tab');
      // The field raised the sheet and Tab lowers it again (#204).
      await boxSettled(page, '#sheet');
      const input = (await page.locator('#location-0').boundingBox())!,
        form = (await page
          .locator('#points li')
          .first()
          .locator('form')
          .boundingBox())!;
      await expect(
        page.locator(
          '.point-location-form button:not(.point-grip, .point-clear)',
        ),
      ).toHaveCount(0);
      expect(input.height).toBe(48);
      expect(input.width).toBeGreaterThan(100);
      expect(Math.abs(input.width - form.width)).toBeLessThanOrEqual(1);
      // Number, field, grip (inside the field) and remove share one line.
      const row = page.locator('#points li').first();
      const grip = (await row.locator('.point-grip').boundingBox())!,
        remove = (await row.locator('.point-remove').boundingBox())!,
        number = (await row.locator('.point-number').boundingBox())!;
      expect(grip.width).toBeGreaterThanOrEqual(44);
      expect(remove.width).toBeGreaterThanOrEqual(40);
      for (const box of [grip, remove, number]) {
        expect(box.height).toBe(48);
        expect(box.y).toBeCloseTo(input.y, 0);
      }
      expect(grip.x + grip.width).toBeLessThanOrEqual(
        input.x + input.width + 1,
      );
      expect(remove.x).toBeGreaterThanOrEqual(input.x + input.width);
      // Add stop, Reverse and Round trip: equal tiles below the list, on the
      // same edges as the list and Calculate route, shown as after a failed
      // calculation (#296).
      const tiles = await page.evaluate(() => {
        document.getElementById('calculate')!.hidden = false;
        const box = (e: Element) => e.getBoundingClientRect();
        // Rounded, without negative zero.
        const px = (value: number) => Math.round(value) || 0;
        const list = box(document.querySelector('#points')!);
        const calculate = box(document.querySelector('#calculate')!);
        const buttons = [
          ...document.querySelectorAll('.inline-actions > button'),
        ].map(box);
        return {
          heights: new Set(buttons.map((b) => Math.round(b.height))).size,
          tops: new Set(buttons.map((b) => Math.round(b.top))).size,
          left: px(buttons[0].left - list.left),
          right: px(buttons[2].right - list.right),
          calculate: [
            px(calculate.left - list.left),
            px(calculate.right - list.right),
          ],
          gap: px(buttons[0].top - list.bottom),
        };
      });
      expect(tiles).toEqual({
        heights: 1,
        tops: 1,
        left: 0,
        right: 0,
        calculate: [0, 0],
        gap: 16,
      });
      for (const control of ['.point-grip', '.point-remove', '.point-number'])
        await expect(row.locator(control)).toHaveAttribute('title', /.+/);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      expect(
        await page
          .locator('aside')
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
      await setLanguage(page, language === 'pt' ? 'en' : 'pt');
      await expect(toggle).toHaveAttribute(
        'aria-label',
        language === 'pt' ? 'Map credits' : 'Créditos do mapa',
      );
      await expect(page.locator('#locate')).toHaveAccessibleName(
        language === 'pt' ? 'Use my location' : 'Usar minha localização',
      );
    });
  }
}

// Phones keep the map tools short: More map tools holds Full screen, Fit
// route and Lock editing in landscape too, and Undo and Redo show only when
// they can act, at the free end of the tools, whose slots they keep, so no
// other tool moves and the row never wraps as the history changes.
for (const [width, height] of [
  [320, 568],
  [390, 844],
  [568, 320],
  [844, 390],
] as const)
  for (const closed of [false, true])
    test(`map tools at ${width}x${height} with the panel ${closed ? 'closed' : 'open'}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await mockRouting(page);
      await page.goto(twoPointLink());
      await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
      if (closed) {
        await page.locator('#panel-toggle').tap();
        await expect(page.locator('.planner')).toHaveClass(/panel-closed/);
      }
      const sideways = width > height;
      const tools = ['locate', 'layers-toggle', 'map-more'];
      const shown = (id: string) =>
        page
          .locator(`#${id}`)
          .evaluate(
            (e) =>
              e.getClientRects().length > 0 &&
              getComputedStyle(e).visibility !== 'hidden',
          );
      const places = async () => {
        const all: Record<string, string> = {};
        for (const id of [...tools, 'undo'])
          all[id] = JSON.stringify(await page.locator(`#${id}`).boundingBox());
        all.top = String(
          (await page.locator('.map-action-control').boundingBox())!.height,
        );
        return all;
      };
      // The tools, in the page's order as they are seen: Undo and Redo
      // first in the row held to the right, last in the upright column.
      expect(
        await page
          .locator('.map-action-control button')
          .evaluateAll((buttons) =>
            buttons.filter((b) => b.getClientRects().length).map((b) => b.id),
          ),
      ).toEqual(
        sideways
          ? ['undo', 'redo', 'locate', 'layers-toggle', 'map-more']
          : ['locate', 'layers-toggle', 'map-more', 'undo', 'redo'],
      );
      const first = await places();
      // In one row in landscape, beside the open panel too.
      if (sideways) expect(first.top).toBe('44');
      const reverse = async () => {
        await page
          .locator('#reverse')
          .evaluate((b) => (b as HTMLElement).click());
        await expect(page.locator('#download')).toBeEnabled();
      };
      const states: [string, boolean, boolean][] = [];
      const check = async (name: string) => {
        states.push([name, await shown('undo'), await shown('redo')]);
        expect(await places()).toEqual(first);
      };
      await check('none');
      await reverse();
      await check('undo');
      await reverse();
      await page.locator('#undo').tap();
      await expect(page.locator('#download')).toBeEnabled();
      await check('both');
      await page.locator('#undo').tap();
      await expect(page.locator('#download')).toBeEnabled();
      await check('redo');
      await pressMapTool(page, 'lock');
      await check('locked');
      expect(states).toEqual([
        ['none', false, false],
        ['undo', true, false],
        ['both', true, true],
        ['redo', false, true],
        ['locked', false, false],
      ]);
      await pressMapTool(page, 'lock');
      // More map tools: each option whole, reached where it is tapped and
      // clear of the header and the panel, then by the keyboard.
      await page.locator('#map-more').tap();
      const menu = page.locator('#map-more-menu');
      await expect(menu).toBeVisible();
      const clear = await page.evaluate(() => {
        const box = (e: Element) => e.getBoundingClientRect();
        const over = (a: DOMRect, b: DOMRect) =>
          a.left < b.right &&
          b.left < a.right &&
          a.top < b.bottom &&
          b.top < a.bottom;
        const m = box(document.getElementById('map-more-menu')!);
        return {
          header: over(m, box(document.querySelector('header')!)),
          sheet: over(m, box(document.getElementById('sheet')!)),
          inView:
            m.top >= 0 &&
            m.left >= 0 &&
            m.bottom <= innerHeight &&
            m.right <= innerWidth,
          reached: ['fullscreen', 'fit', 'lock'].map((id) => {
            const button = document.getElementById(id)!,
              b = box(button),
              hit = document.elementFromPoint(
                b.left + b.width / 2,
                b.top + b.height / 2,
              );
            return !!hit && button.contains(hit);
          }),
        };
      });
      expect(clear).toEqual({
        header: false,
        sheet: false,
        inView: true,
        reached: [true, true, true],
      });
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
      await expect(page.locator('#map-more')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.locator('#fullscreen')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator('#fit')).toBeFocused();
      // A tool chosen with the keyboard closes the menu and hands focus
      // back to More map tools, never to the page.
      await page.keyboard.press('Enter');
      await expect(menu).toBeHidden();
      await expect(page.locator('#map-more')).toBeFocused();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await expect(page.locator('#lock')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(menu).toBeHidden();
      await expect(page.locator('#lock')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(page.locator('#map-more')).toBeFocused();
      // Full screen from the menu, then out of it from the same menu.
      const planner = page.locator('.planner');
      await page.locator('#map-more').tap();
      await page.locator('#fullscreen').tap();
      await expect(planner).toHaveClass(/map-fullscreen/);
      await page.locator('#map-more').tap();
      await page.locator('#fullscreen').tap();
      await expect(planner).not.toHaveClass(/map-fullscreen/);
    });
