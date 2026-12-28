import { test, expect, type Locator, type Page } from '@playwright/test';
import { mapReady, mockBasemap, scriptedTouches, turnMap } from './map-helpers';
import { mockTurnstile } from './account-browser';
import {
  base,
  boxSettled,
  exportAs,
  mockRegion,
  mockRouting,
  pressMapTool,
  setLanguage,
  twoPointLink,
  openArea,
  openFavorites,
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
/** The area of a map tool that takes a press, which its `::before` widens. */
const pressed = (tool: Locator) =>
  tool.evaluate((e) => {
    const { width, height } = getComputedStyle(e, '::before');
    return [parseFloat(width), parseFloat(height)];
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
              'Camadas e análises',
              'Usar minha localização',
              'Mais ferramentas do mapa',
            ]
          : ['Layers and analyses', 'Use my location', 'More map tools'];
      const ids = ['layers-toggle', 'locate', 'map-more'];
      for (const id of ['undo', 'redo', 'compass'])
        expect(await page.locator(`#${id}`).boundingBox()).toBeNull();
      let lastBottom = 0;
      for (let i = 0; i < ids.length; i++) {
        const locator = page.locator(`#${ids[i]}`);
        await expect(locator).toHaveAccessibleName(labels[i]);
        await expect(locator).toHaveAttribute('title', labels[i]);
        const box = (await locator.boundingBox())!;
        // Drawn 42 px, and pressed over 44 px.
        expect(box.width).toBe(42);
        expect(box.height).toBe(42);
        expect(await pressed(locator)).toEqual([44, 44]);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        expect(box.y).toBe(i ? lastBottom + 8 : 71);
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
      expect((await page.locator('header').boundingBox())!).toEqual({
        x: 0,
        y: 0,
        width,
        height: 56,
      });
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
      // right edge below the tool column, or beside the column where the
      // map is too short for both.
      await expect(page.locator('.map-credits-toggle')).toBeVisible();
      const openCredit = (await page.locator('.map-credits').boundingBox())!;
      expect(openCredit.y + openCredit.height).toBeLessThanOrEqual(
        (await page.locator('#sheet').boundingBox())!.y,
      );
      if (width === 320)
        expect(openCredit.x + openCredit.width).toBe(column.x - 10);
      else {
        expect(openCredit.x + openCredit.width).toBe(width - 10);
        expect(openCredit.y).toBeGreaterThanOrEqual(
          column.y + column.height + 8,
        );
      }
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
      // The controls that move and remove a point come with a third.
      await page.locator('#add').tap();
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
      expect(input.height).toBe(55);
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
        expect(box.height).toBe(55);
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
        const list = box(document.querySelector('.point-box')!);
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

// History and rotation change the end of the toolbar in both orientations.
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
      await page.goto(
        base + (width === 320 || width === 568 ? '?lang=pt' : ''),
      );
      await mapReady(page);
      if (closed) {
        await page.locator('#panel-toggle').tap();
        await expect(page.locator('.planner')).toHaveClass(/panel-closed/);
        await boxSettled(page, '#sheet');
      }
      const locate = page.locator('#locate'),
        layers = page.locator('#layers-toggle'),
        more = page.locator('#map-more'),
        compass = page.locator('#compass');
      const start = [await locate.boundingBox(), await layers.boundingBox()];
      const north = async () => {
        await compass.tap();
        await expect(compass).toBeHidden();
      };
      const check = async (history: string[]) => {
        for (const rotated of [false, true]) {
          await turnMap(page, rotated ? 45 : 0);
          const compassShown = rotated ? ['compass'] : [];
          // Upright, the compass stands before the first tool, and on the
          // shortest phone Undo and Redo do too.
          const upright = width < height;
          const order = upright
            ? [
                ...compassShown,
                ...(width === 320 ? history : []),
                'layers-toggle',
                'locate',
                ...(width === 320 ? [] : history),
                'map-more',
              ]
            : [
                'locate',
                'layers-toggle',
                ...history,
                'map-more',
                ...compassShown,
              ];
          const positions = await page
            .locator('.map-action-control button')
            .evaluateAll((buttons) =>
              buttons
                .filter((b) => b.getClientRects().length)
                .map((b) => {
                  const { x, y, width, height } = b.getBoundingClientRect();
                  return { id: b.id, x, y, width, height };
                }),
            );
          expect(positions.map(({ id }) => id)).toEqual(order);
          expect(
            [...positions]
              .sort((a, b) => a.y - b.y || a.x - b.x)
              .map(({ id }) => id),
          ).toEqual(order);
          for (const { width, height } of positions)
            expect([width, height]).toEqual(upright ? [42, 42] : [44, 44]);
          if (upright)
            for (const id of order)
              expect(await pressed(page.locator(`#${id}`)), id).toEqual([
                44, 44,
              ]);
          expect([
            await locate.boundingBox(),
            await layers.boundingBox(),
          ]).toEqual(start);
          if (upright)
            expect(
              (await page.locator('.map-action-control').boundingBox())!.height,
            ).toBe(positions.at(-1)!.y + 42 - positions[0].y);
          await page.locator(`#${order[0]}`).focus();
          for (const id of order.slice(1)) {
            await page.keyboard.press('Tab');
            await expect(page.locator(`#${id}`)).toBeFocused();
          }
        }
      };
      const add = () =>
        page.locator('#add').evaluate((b) => (b as HTMLElement).click());
      await check([]);
      await add();
      await check(['undo']);
      await add();
      await page.locator('#undo').tap();
      await check(['undo', 'redo']);
      await page.locator('#undo').focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('#redo')).toBeFocused();
      await check(['redo']);
      await pressMapTool(page, 'lock');
      await check([]);
      await pressMapTool(page, 'lock');
      await page.locator('#redo').tap();
      await turnMap(page, 45);
      await north();
      await turnMap(page, 45);
      await compass.focus();
      await page.keyboard.press('Enter');
      await expect(compass).toBeHidden();
      await expect(more).toBeFocused();
      await turnMap(page, 45);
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
      if (width === 568) {
        // The landscape side panel stays in place during a swipe on its handle.
        const sheet = page.locator('#sheet');
        const before = await sheet.boundingBox();
        const { x, y, width, height } = (await page
          .locator('#panel-toggle')
          .boundingBox())!;
        const { session, gesture, touch } = await scriptedTouches(page);
        gesture();
        await touch('touchStart', x + width / 2, y + height / 2);
        await touch('touchMove', x + width / 2, y + height / 2 - 48);
        expect(await sheet.boundingBox()).toEqual(before);
        await expect(planner).not.toHaveClass(/sheet-dragging/);
        expect(
          await page.locator('.map-credits-toggle').evaluate((button) => {
            const { x, y, width, height } = button.getBoundingClientRect();
            return button.contains(
              document.elementFromPoint(x + width / 2, y + height / 2),
            );
          }),
        ).toBe(true);
        await touch('touchEnd', x, y);
        await session.detach();
      }
    });

/** A sheet from the bottom, how it opens, the field it focuses and its main
 * button. */
const SHEETS = [
  {
    sheet: '#favorite-dialog',
    open: async (page: Page) => {
      await openFavorites(page);
      await page.locator('#add-favorite').click();
    },
    field: '#favorite-name',
    button: '#favorite-save',
  },
  {
    sheet: '#save-dialog',
    open: async (page: Page) => {
      await openArea(page, 'plan');
      await page.locator('#save-route').click();
    },
    field: '#save-name',
    button: '#save-confirm',
  },
  {
    sheet: '#share-image-dialog',
    open: (page: Page) => exportAs(page, 'share-image'),
    field: '#share-image-message',
    button: '#share-image-share',
  },
];
for (const width of [320, 390]) {
  test(`every sheet scrolls by itself and keeps a drag at its end at ${width}px`, async ({
    page,
  }) => {
    await mockRouting(page);
    await mockTurnstile(page);
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
    await page.goto(twoPointLink());
    await setLanguage(page, 'en');
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    // The rule follows the sheet's class: the credits and the navigation
    // screen keep their own scrolling.
    for (const id of ['map-credits-dialog', 'nav-screen'])
      expect(
        await page
          .locator(`#${id}`)
          .evaluate((d) => getComputedStyle(d).overscrollBehaviorY),
        id,
      ).toBe('auto');
    for (const { sheet, open, field, button } of SHEETS) {
      await open(page);
      const dialog = page.locator(sheet);
      await expect(dialog).toBeVisible();
      if (sheet === '#share-image-dialog')
        await expect(page.locator(button)).toBeEnabled({ timeout: 20000 });
      await page.locator(field).click();
      await expect(page.locator(field)).toBeFocused();
      // The sheet's place, size and scroll without the 1 px mark, then with
      // it: the same box, and a scroll of 1 px where there was none.
      const sizes = await dialog.evaluate((d) => {
        const mark = [...document.styleSheets]
          .flatMap((sheet) => [...sheet.cssRules])
          .find(
            (rule): rule is CSSStyleRule =>
              rule instanceof CSSStyleRule &&
              rule.selectorText === 'dialog.nav-notice::after',
          )!;
        const measure = () => {
          const box = d.getBoundingClientRect();
          return {
            top: Math.round(box.top),
            height: Math.round(box.height),
            range: d.scrollHeight - d.clientHeight,
            sideways: d.scrollWidth - d.clientWidth,
          };
        };
        const content = mark.style.content;
        mark.style.content = 'none';
        const without = measure();
        mark.style.content = content;
        return {
          without,
          with: measure(),
          contain: getComputedStyle(d).overscrollBehaviorY,
        };
      });
      expect(sizes.contain, sheet).toBe('contain');
      expect([sizes.with.top, sizes.with.height], sheet).toEqual([
        sizes.without.top,
        sizes.without.height,
      ]);
      expect(sizes.with.range, sheet).toBe(
        sizes.without.range > 0 ? sizes.without.range : 1,
      );
      expect(sizes.with.sideways, sheet).toBe(0);
      // A drag in the sheet scrolls it to its end; the page stays put.
      const box = (await dialog.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.wheel(0, 3000);
      await expect
        .poll(() => dialog.evaluate((d) => d.scrollTop), { message: sheet })
        .toBe(sizes.with.range);
      expect(
        await page.evaluate(() => [
          scrollX,
          scrollY,
          document.documentElement.scrollWidth - innerWidth,
          document.documentElement.scrollHeight - innerHeight,
        ]),
        sheet,
      ).toEqual([0, 0, 0, 0]);
      // The main button is in view and nothing covers it.
      await page.locator(button).scrollIntoViewIfNeeded();
      expect(
        await page.locator(button).evaluate((b) => {
          const r = b.getBoundingClientRect();
          const at = document.elementFromPoint(
            r.x + r.width / 2,
            r.y + r.height / 2,
          );
          return (
            r.top >= 0 && r.bottom <= innerHeight && !!at && b.contains(at)
          );
        }),
        sheet,
      ).toBe(true);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    }
  });
}
