import { test, expect, type Page } from '@playwright/test';
import {
  base,
  drawIn,
  mockRouting,
  openArea,
  reachedControls,
  routed,
  type AppArea,
} from './app-helpers';
import { mapIdle, mockBasemap, turnMap } from './map-helpers';

// The map stays in view beside the areas other than Plan, as a picture: every
// control on it is there, disabled and gray (MapControls, MapSection.tsx).

const GRAY = 'rgb(232, 237, 241)';
const GRAY_TEXT = 'rgb(88, 102, 115)';

test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(page);
  await mockRouting(page);
});

/** Every control drawn on the map: where it is, how it looks, what it says. */
const controls = (page: Page) =>
  page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        '.map-container :is(button, summary, input)',
      ),
    ]
      .filter((control) => control.getClientRects().length > 0)
      .map((control) => {
        const { x, y, width, height } = control.getBoundingClientRect();
        const style = getComputedStyle(control);
        // The credits' button is larger than the mark it draws.
        const drawn = control.matches('.map-credits-toggle')
          ? getComputedStyle(control, '::before')
          : style;
        return {
          name: control.id || control.className || control.textContent,
          at: [x, y, width, height],
          own: control.hasAttribute('disabled'),
          off:
            control.matches(':disabled') ||
            (control.matches('summary') &&
              !!control.closest('fieldset:disabled')),
          reached: !control.closest('[inert]'),
          background: drawn.backgroundColor,
          color: style.color,
          ring: style.boxShadow.includes('inset'),
        };
      }),
  );
/** The area on screen and whether the map's controls answer, at every frame. */
const watchFrames = (page: Page) =>
  page.evaluate(() => {
    const frames: string[] = [];
    (window as unknown as { frames: string[] }).frames = frames;
    const look = () => {
      const off = document.querySelector('#undo')!.matches(':disabled');
      const layers = document.querySelector('#layers-toggle')!;
      frames.push(
        `${document.body.dataset.area === 'plan'} ${!layers.matches(':disabled')} ${off}`,
      );
      requestAnimationFrame(look);
    };
    look();
  });

for (const [width, height, language] of [
  [320, 568, 'pt-BR'],
  [360, 740, 'en-US'],
  [390, 844, 'pt-BR'],
  [430, 932, 'en-US'],
  [568, 320, 'pt-BR'],
  [844, 390, 'en-US'],
  [768, 1024, 'pt-BR'],
  [1024, 768, 'en-US'],
  [1280, 800, 'pt-BR'],
  [1440, 900, 'en-US'],
] as const)
  test(`outside Plan every control of the map is disabled and gray, where it was, at ${width}x${height} in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await routed(page, language);
    await drawIn(page, 'DejaVu Sans');
    await turnMap(page, 40);
    await expect(page.locator('#compass')).toBeVisible();
    // Undo has something to take back; Redo is disabled by itself.
    if (await page.locator('#route-panel').isHidden())
      await page.locator('#panel-toggle').click();
    await page.locator('#reverse').click();
    await expect(page.locator('#undo')).toBeEnabled();
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    await mapIdle(page);
    const inPlan = await controls(page);
    expect(inPlan.length).toBeGreaterThan(4);
    expect(inPlan.some(({ own, off }) => off !== own)).toBe(false);
    const markers = () =>
      page
        .locator('.route-marker')
        .evaluateAll((all) =>
          all.map((marker) => getComputedStyle(marker).cssText),
        );
    const picture = await markers();
    const names = await reachedControls(page);
    const locate = language === 'pt-BR' ? 'Usar minha localização' : undefined;
    await watchFrames(page);

    for (const area of [
      'saved',
      'settings',
      'account',
      'help',
      'changelog',
    ] as AppArea[]) {
      await openArea(page, area);
      // As the colors settle.
      await expect
        .poll(
          async () =>
            (await controls(page)).filter(
              ({ off, reached, background, color, ring, name }) =>
                !off ||
                reached ||
                ring ||
                color !== GRAY_TEXT ||
                // Items of a legend and an open strip have no box of their own.
                (background !== GRAY && name !== ''),
            ),
          { message: area },
        )
        .toEqual([]);
      const now = await controls(page);
      expect(
        now.map(({ name, at, own }) => ({ name, at, own })),
        area,
      ).toEqual(inPlan.map(({ name, at, own }) => ({ name, at, own })));
      expect(await markers()).toEqual(picture);
      // Neither a press nor the focus gets to one.
      const [x, y, w, h] = now.find(({ name }) => name === 'layers-toggle')!.at;
      await page.mouse.click(x + w / 2, y + h / 2);
      await page.locator('#locate').evaluate((button) => button.focus());
      await expect(page.locator('#locate')).not.toBeFocused();
      await expect(page.locator('#layers-menu')).toBeHidden();
      if (locate) expect(await reachedControls(page)).not.toContain(locate);
      // The area's own controls and the navigation are as always.
      expect(
        await page
          .locator('#app-nav :is(a, button), .app-area:not([hidden]) a')
          .evaluateAll((all) =>
            all.filter((e) => e.matches(':disabled') || e.closest('[inert]')),
          ),
      ).toEqual([]);
    }

    await openArea(page, 'plan');
    await expect.poll(() => controls(page)).toEqual(inPlan);
    expect((await reachedControls(page)).sort()).toEqual(names.sort());
    // At no frame did one state show with the other's area.
    const frames = await page.evaluate(() => [
      ...new Set((window as unknown as { frames: string[] }).frames),
    ]);
    expect(frames.sort()).toEqual(['false false true', 'true true false']);
    await page.locator('#undo').click({ trial: true });
  });

for (const [width, height] of [
  [844, 390],
  [1280, 800],
])
  test(`the hint that asks for a press on the map is gray outside Plan at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`${base}plan`);
    const hint = page.locator('#map-note');
    await expect(hint).toBeVisible();
    const before = await hint.boundingBox();
    await openArea(page, 'saved');
    await expect(hint).toHaveCSS('background-color', GRAY);
    await expect(hint).toHaveCSS('color', GRAY_TEXT);
    expect(await hint.boundingBox()).toEqual(before);
    await openArea(page, 'plan');
    await expect(hint).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  });

for (const [toggle, menu, choice, sizes] of [
  ['#map-more', '#map-more-menu', '#lock', [[844, 390]]],
  [
    '#layers-toggle',
    '#layers-menu',
    '[data-layer=satellite]',
    [
      [390, 844],
      [844, 390],
      [1280, 800],
    ],
  ],
] as const)
  for (const [width, height] of sizes)
    test(`${menu} open as the area changes is disabled whole, and works again in Plan, at ${width}x${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await routed(page, 'en-US');
      await openArea(page, 'saved');
      await openArea(page, 'plan');
      await page.locator(toggle).click();
      await expect(page.locator(menu)).toBeVisible();
      const buttons = page.locator(`${menu} button`);
      const open = await buttons.count();
      expect(open).toBeGreaterThan(2);
      // By the browser, which presses nothing on the page.
      await page.goBack();
      await expect(page.locator('body')).toHaveAttribute('data-area', 'saved');
      const states = () =>
        buttons.evaluateAll((all) =>
          all.map((button) => [
            button.matches(':disabled'),
            !!button.closest('[inert]'),
          ]),
        );
      expect(await states()).toEqual(Array(open).fill([true, true]));
      await expect(buttons.first()).toHaveCSS('background-color', GRAY);
      for (const mark of await page.locator(`${menu} .check`).all()) {
        await expect(mark).toHaveCSS('color', GRAY_TEXT);
        await expect(mark.locator('input')).toBeDisabled();
        await expect(mark.locator('input')).toHaveCSS(
          'background-color',
          'rgb(135, 149, 161)',
        );
      }
      // On a phone the area covers the map, and the menu that was over it.
      const covered = await page.locator(menu).evaluate((menu) => {
        const { left, top, width, height } = menu.getBoundingClientRect();
        const over = document.elementsFromPoint(
          left + width / 2,
          top + height / 2,
        );
        return !!over[0]?.closest('.app-area, #app-nav');
      });
      expect(covered).toBe(width < 1280);
      // Its Escape is the area's.
      await page.keyboard.press('Escape');
      await expect(page.locator(menu)).not.toHaveAttribute('hidden');
      await page.goForward();
      await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
      expect(await states()).toEqual(Array(open).fill([false, false]));
      await page.locator(`${menu} ${choice}`).click();
      await expect(page.locator(menu)).toBeHidden();
      if (choice === '#lock')
        await expect(page.locator(choice)).toHaveAttribute(
          'aria-pressed',
          'true',
        );
      else await expect(page.locator(toggle)).toBeFocused();
    });

test('the focus comes back to the tool it was on', async ({ page }) => {
  await routed(page, 'en-US');
  await openArea(page, 'saved');
  await openArea(page, 'plan');
  await page.locator('#fit').focus();
  await page.goBack();
  await expect(page.locator('#saved-title')).toBeFocused();
  await page.goForward();
  await expect(page.locator('#fit')).toBeFocused();
  await expect(page.locator('#fit')).toBeEnabled();
});

for (const [width, height] of [
  [390, 844],
  [844, 390],
  [1280, 800],
])
  test(`the map credits close as the area changes, at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`${base}plan`);
    await openArea(page, 'saved');
    await openArea(page, 'plan');
    const toggle = page.locator('.map-credits-toggle');
    const credits = page.locator('#map-credits-dialog');
    await toggle.click();
    await expect(credits).toBeVisible();
    await page.goBack();
    await expect(page.locator('body')).toHaveAttribute('data-area', 'saved');
    await expect(credits).toBeHidden();
    // Set by the dialog's own close event, the last to move the focus.
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#saved-title')).toBeFocused();
    await page.locator('#saved-tab-places').click();
    await page.goForward();
    await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
    await expect(credits).toBeHidden();
    await toggle.click();
    await credits.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(credits).toBeHidden();
    await expect(toggle).toBeFocused();
  });
