import { test, expect, type Locator, type Page } from '@playwright/test';
import {
  base,
  coveredControls,
  mockRouting,
  openArea,
  separatePages,
  setLanguage,
  twoPointLink,
} from './app-helpers';
import { mockTurnstile } from './account-browser';
import { mapIdle, mockBasemap } from './map-helpers';

// Help and What's new as areas of the planner (src/app-pages.ts), which keep
// the route being edited, and opened on their own, with the planner's bar
// (src/area-return.ts).

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
test.beforeEach(async ({ context, page }) => {
  await context.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(page);
  await mockRouting(page);
  await mockTurnstile(page);
});

/** A route with a destination typed and not yet searched: what only the
 * loaded page holds. */
async function draft(page: Page) {
  // The automatic departure's weather, asked once the route is ready.
  const weather = page.waitForRequest(/api\.open-meteo\.com/);
  await page.goto(twoPointLink('pt'));
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await weather;
  await mapIdle(page);
  await page.locator('#add').click();
  const field = page.locator('#points input[id^="location-"]').last();
  await field.fill('Pada');
  // Out of the field, whose focus raises the sheet on phones: the map as it
  // stands when the area changes.
  await field.blur();
  const text = () =>
    page
      .locator('#points input[id^="location-"]')
      .evaluateAll((all) => all.map((e) => (e as HTMLInputElement).value));
  const view = () =>
    page.evaluate(() => {
      const map = (
        window as unknown as {
          plannerMap: { getCenter(): number[]; getZoom(): number };
        }
      ).plannerMap;
      return [String(map.getCenter()), map.getZoom()];
    });
  const asked: string[] = [];
  await page.waitForTimeout(1500);
  page.on('request', (r) => {
    if (/route\/v1|route\?json|trace_route|geocode/.test(r.url()))
      asked.push(r.url());
  });
  let loads = 0;
  page.on('load', () => loads++);
  return {
    text,
    view,
    before: await text(),
    map: await view(),
    hash: page.url(),
    asked,
    loads: () => loads,
  };
}

/** The planner as `kept` has it, with nothing loaded or asked again. */
async function unchanged(page: Page, kept: Awaited<ReturnType<typeof draft>>) {
  await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
  await expect(page).toHaveURL(kept.hash);
  expect(await kept.text()).toEqual(kept.before);
  expect(await kept.view()).toEqual(kept.map);
  expect(kept.asked).toEqual([]);
  expect(kept.loads()).toBe(0);
}

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [640, 900],
  [568, 320],
  [1280, 800],
])
  for (const id of ['help', 'changelog'] as const)
    test(`${id} opens over the planner, and the navigation or Back returns to it as it was, at ${width}×${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const kept = await draft(page);
      expect(kept.before).toContain('Pada');
      const length = await page.evaluate(() => history.length);
      for (const way of ['bar', 'back', 'bar'] as const) {
        await openArea(page, id);
        await expect(page.locator(`#${id}-title`)).toBeFocused();
        await expect(page.locator(`#${id}-pt`)).toBeVisible();
        await expect(page.locator(`#${id}-en`)).toBeHidden();
        await expect(page.locator(`#${id}-loading`)).toBeHidden();
        // Its own public address, with the route.
        const at = new URL(page.url());
        expect([at.pathname, at.search, at.hash]).toEqual([
          `/${id}`,
          '?lang=pt',
          new URL(kept.hash).hash,
        ]);
        await expect(page).toHaveTitle(
          id === 'help' ? /Ajuda/ : 'Nautavo: Novidades',
        );
        expect(
          await page
            .locator(`#${id}-area .area-body`)
            .evaluate((e) => e.scrollWidth <= e.clientWidth),
        ).toBe(true);
        if (way === 'bar') await page.locator('#nav-plan').click();
        else await page.goBack();
        await unchanged(page, kept);
        await expect(page).toHaveTitle(/Planejador/);
      }
      // One entry of the history, left each time.
      expect(await page.evaluate(() => history.length)).toBe(length + 1);
      // The editing history goes on: the typed text is undone, then the added
      // stop, which is redone.
      const points = page.locator('#points input[id^="location-"]');
      await page.locator('#undo').click();
      await expect(points.last()).toHaveValue(/-22\.97/);
      await expect(points).toHaveCount(3);
      await page.locator('#undo').click();
      await expect(points).toHaveCount(2);
      await page.locator('#redo').click();
      await expect(points).toHaveCount(3);
    });

test("Help to What's new is one step of the history, and Back returns to the area it was opened from", async ({
  page,
}) => {
  const kept = await draft(page);
  await openArea(page, 'saved');
  await openArea(page, 'help');
  await openArea(page, 'changelog');
  await expect(page).toHaveURL(/\/changelog\?lang=pt#/);
  await page.goBack();
  await expect(page.locator('#saved-area')).toBeVisible();
  await page.goForward();
  await expect(page.locator('#changelog-pt')).toBeVisible();
  await expect(page).toHaveURL(/\/changelog\?lang=pt#/);
  // Every other place of the navigation leaves it too.
  for (const area of ['settings', 'account', 'saved', 'plan'] as const) {
    await openArea(page, 'help');
    await openArea(page, area);
    await expect(page).toHaveURL(kept.hash);
  }
  await unchanged(page, kept);
});

test('places changed faster than the browser steps back end at the last one, under its address', async ({
  page,
}) => {
  const kept = await draft(page);
  const choose = (...ids: string[]) =>
    page.evaluate((ids) => {
      for (const id of ids) document.getElementById(id)!.click();
    }, ids);
  await choose('nav-help', 'nav-plan', 'nav-changelog');
  await expect(page.locator('#changelog-pt')).toBeVisible();
  await expect(page).toHaveURL(/\/changelog\?lang=pt#/);
  await page.goBack();
  await unchanged(page, kept);
  await choose('nav-help', 'nav-plan', 'nav-help', 'nav-plan');
  await unchanged(page, kept);
  await page.waitForTimeout(300);
  await unchanged(page, kept);
});

test('a route that ends while Help shows is in the address on the way back, and is not routed twice', async ({
  page,
}) => {
  await page.goto(twoPointLink('pt'));
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  const before = page.url();
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  let routes = 0;
  await page.route(/route\/v1|valhalla\/route/, async (route) => {
    routes++;
    await held;
    await route.fallback();
  });
  await page.locator('#location-1').fill('-22.92, -43.20');
  await page.locator('#location-1').press('Tab');
  await expect.poll(() => routes).toBeGreaterThan(0);
  await openArea(page, 'help');
  release();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await expect(page).toHaveURL(/\/help\?lang=pt#/);
  const asked = routes;
  await page.goBack();
  await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
  await expect(page.locator('#location-1')).toHaveValue(/-22\.92/);
  await page.waitForTimeout(500);
  expect(page.url()).not.toBe(before);
  expect(new URL(page.url()).pathname).toBe(new URL(before).pathname);
  expect(routes).toBe(asked);
  await expect(page.locator('#download')).toBeEnabled();
});

test("Help's own links keep the planner: sections scroll, What's new shows in place and the rest opens apart", async ({
  page,
  context,
}) => {
  const kept = await draft(page);
  await openArea(page, 'help');
  const help = page.locator('#help-pt');
  await help.locator('.help-index a[data-section="elevation"]').click();
  await expect(page.locator('#elevation-pt')).toBeInViewport();
  await help.locator('a[data-page-link][href^="./changelog"]').first().click();
  await expect(page.locator('#changelog-area')).toBeVisible();
  await page.locator('#changelog-pt a[data-page-link]').first().click();
  await expect(help).toBeVisible();
  // Any link that would load another page over the planner opens apart.
  expect(
    await page
      .locator('#help-content, #changelog-content')
      .evaluateAll((all) =>
        all.flatMap((e) =>
          [...e.querySelectorAll('a')]
            .filter(
              (a) =>
                a.target !== '_blank' &&
                !a.matches('[data-section]') &&
                !/^\.\/(help|changelog)\b/.test(a.getAttribute('href')!),
            )
            .map((a) => a.getAttribute('href')),
        ),
      ),
  ).toEqual([]);
  // A new tab, when asked for one, has the page on its own.
  await openArea(page, 'plan');
  await page.setViewportSize({ width: 1280, height: 800 });
  const [apart] = await Promise.all([
    context.waitForEvent('page'),
    page.locator('#nav-help').click({ modifiers: ['ControlOrMeta'] }),
  ]);
  await expect(apart.locator('#help-pt')).toBeVisible();
  await expect(apart.locator('body')).toHaveClass(/help-page/);
  await apart.close();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await kept.text()).toEqual(kept.before);
  expect(kept.loads()).toBe(0);
});

test('Help shows its title while its text loads, says when it cannot and reads it when entered again', async ({
  page,
}) => {
  await page.goto(twoPointLink('pt'));
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await page.route(/\/help(\?|$)/, (route) => route.abort());
  await openArea(page, 'help');
  await expect(page.locator('#help-title')).toHaveText('Ajuda');
  await expect(page.locator('#help-offline')).not.toBeEmpty();
  await expect(page.locator('#help-loading')).toBeHidden();
  await openArea(page, 'plan');
  await page.unroute(/\/help(\?|$)/);
  await openArea(page, 'help');
  await expect(page.locator('#help-pt')).toBeVisible();
  await expect(page.locator('#help-offline')).toBeEmpty();
});

test('the public pages and the planner link to no GitHub page', async ({
  request,
}) => {
  for (const path of ['', ...separatePages]) {
    const html = await (await request.get(base + path)).text();
    expect(html, path).not.toMatch(/github\.com/);
  }
});

test('Help opened on its own goes to each area, the route of its address kept', async ({
  page,
}) => {
  const link = twoPointLink('pt');
  const hash = link.slice(link.indexOf('#'));
  for (const [tap, area] of [
    ['#nav-plan', 'plan'],
    ['#nav-saved', 'saved'],
    ['#nav-account', 'account'],
    ['#more-settings', 'settings'],
  ] as const) {
    await page.goto('about:blank');
    await page.goto(`${base}help?lang=pt${hash}`);
    if (tap === '#more-settings') await page.locator('#nav-more').tap();
    await page.locator(tap).tap();
    await expect(page.locator('body')).toHaveAttribute('data-area', area);
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    await expect(page.locator('body')).toBeFocused();
    // Handed over once, and not in the address.
    expect(page.url()).not.toContain('area');
    expect(await page.evaluate(() => window.name)).toBe('');
  }
});

/** Where each piece of `content`'s text stands, with its size: the same in
 * the planner's area as on the page itself. */
const textLayout = (content: Locator) =>
  content.evaluate((article) => {
    const title = document.querySelector<HTMLElement>(
      '.page-area:not([hidden]) .area-title, .help-page article:not([hidden]) h1',
    )!;
    const top = title.getBoundingClientRect().top;
    return [title, ...article.querySelectorAll<HTMLElement>(':not(h1)')]
      .filter((e) => e.getClientRects().length)
      .map((e) => {
        const box = e.getBoundingClientRect();
        const style = getComputedStyle(e);
        return [
          e.tagName,
          ...[box.left, box.top - top, box.width, box.height].map(Math.round),
          style.fontSize,
          style.lineHeight,
          style.fontFamily,
          style.getPropertyValue('text-size-adjust'),
        ].join(' ');
      });
  });

for (const id of ['help', 'changelog'] as const)
  test(`${id} reads the same from More, reloaded and by its address`, async ({
    page,
  }) => {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [402, 874],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto('about:blank');
      await page.goto(`${base}?lang=pt`);
      await openArea(page, id);
      const text = page.locator(`#${id}-pt`);
      await expect(text).toBeVisible();
      const shown = await textLayout(text);
      expect(shown.length).toBeGreaterThan(100);
      const head = page.locator(`#${id}-area .area-head`);
      const bar = (await head.boundingBox())!;
      for (const open of [
        () => page.reload(),
        () => page.goto(`${base}${id}?lang=pt`),
      ]) {
        await open();
        await expect(page.locator('body')).toHaveClass(/help-page/);
        await expect(text).toBeVisible();
        expect(await textLayout(text), `${width} px`).toEqual(shown);
        expect(await page.locator('header').boundingBox()).toEqual(bar);
        await expect(page.locator('body')).toBeFocused();
      }
    }
  });

test('Help reloaded over the planner opens on its own, and Back and Forward still lead to the planner and to it', async ({
  page,
}) => {
  await page.goto(twoPointLink('pt'));
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  const address = page.url();
  await openArea(page, 'saved');
  await openArea(page, 'help');
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/help-page/);
  await expect(page.locator('#help-pt')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#saved-area')).toBeVisible();
  expect(page.url()).toBe(address);
  await page.goForward();
  await expect(page).toHaveURL(/\/help\?lang=pt#/);
  await expect(page.locator('#help-pt')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#saved-area')).toBeVisible();
});

test('a name the tab has from elsewhere is kept, and Help then opens Plan', async ({
  page,
}) => {
  const name = () => page.evaluate(() => window.name);
  const setName = (value: string) =>
    page.evaluate((value) => {
      window.name = value;
    }, value);
  const body = page.locator('body');
  for (const path of ['help', 'changelog'])
    // The second looks like the mark, but names no area.
    for (const foreign of ['another-site', 'nautavo-area:other'])
      for (const tap of ['#nav-saved', '#nav-account', '#more-settings']) {
        await page.goto(`${base}${path}`);
        await setName(foreign);
        if (tap === '#more-settings') await page.locator('#nav-more').tap();
        await page.locator(tap).tap();
        await expect(body).toHaveAttribute('data-area', 'plan');
        expect(await name()).toBe(foreign);
        await page.waitForTimeout(200);
        await expect(body).toHaveAttribute('data-area', 'plan');
      }
  // A mark left unread gives way to the place chosen now.
  for (const [tap, area] of [
    ['#nav-account', 'account'],
    ['#nav-plan', 'plan'],
  ] as const) {
    await page.goto(`${base}help`);
    await setName('nautavo-area:saved');
    await page.locator(tap).tap();
    await expect(body).toHaveAttribute('data-area', area);
    expect(await name()).toBe('');
  }
});

for (const path of ['help', 'changelog'])
  for (const language of ['en', 'pt'] as const)
    test(`${path} has no Back to map and no language menu, opened directly and reloaded (${language})`, async ({
      page,
    }) => {
      for (const [width, height] of [
        [320, 568],
        [844, 390],
        [1280, 800],
      ]) {
        await page.setViewportSize({ width, height });
        await page.goto(`${base}${path}?lang=${language}`);
        for (const reloaded of [false, true]) {
          if (reloaded) await page.reload();
          await expect(page.locator(`#${path}-${language}`)).toBeVisible();
          await expect(page.locator('article:visible')).toHaveCount(1);
          await expect(page.locator('#back, #language')).toHaveCount(0);
          await expect(page.locator('header')).not.toContainText(
            /Back to map|Voltar ao mapa|EN|PT/,
          );
          await expect(page.locator('.brand-name')).toBeVisible();
          await expect(page.locator('#nav-plan')).toBeVisible();
        }
        await page.locator('#nav-plan').click();
        await expect(page.locator('#route-panel')).toBeVisible();
      }
    });

test('with no language in the address, Help opens in the one chosen in Settings', async ({
  page,
}) => {
  await page.goto(base);
  await setLanguage(page, 'pt');
  await page.goto(`${base}help`);
  await expect(page.locator('#help-pt')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
});

for (const path of ['help', 'changelog'])
  for (const language of ['en', 'pt'] as const)
    test(`the bar of ${path} marks More and the page, whole on phones, and the rail has every place on wide screens (${language})`, async ({
      page,
    }) => {
      await page.goto(`${base}${path}?lang=${language}`);
      const nav = page.locator('#app-nav');
      const pt = language === 'pt';
      for (const [width, height] of [
        [320, 568],
        [360, 640],
        [390, 844],
        [430, 932],
        [568, 320],
        [640, 900],
      ]) {
        await page.setViewportSize({ width, height });
        const room = width >= 600;
        await expect(nav.locator(':is(a, button):visible')).toHaveText(
          pt
            ? [
                'Planejar',
                'Salvos',
                'Minha conta',
                ...(room ? ['Ajustes'] : []),
                'Mais',
              ]
            : [
                'Plan',
                'Saved',
                'My account',
                ...(room ? ['Settings'] : []),
                'More',
              ],
        );
        await expect(page.locator('#nav-more')).toHaveAttribute(
          'aria-current',
          'true',
        );
        const box = (await nav.boundingBox())!;
        expect(box.y + box.height).toBeCloseTo(height, 0);
        expect(await coveredControls(page, '#app-nav')).toEqual([]);
        expect(
          await nav.locator('.button-label').evaluateAll((all) =>
            all
              .filter((e) => e.checkVisibility())
              .filter((e) => {
                const word = e.getBoundingClientRect();
                const place = e.parentElement!.getBoundingClientRect();
                return (
                  place.height < 44 ||
                  word.height > 24 ||
                  word.left < place.left - 0.5 ||
                  word.right > place.right + 0.5
                );
              })
              .map((e) => e.textContent),
          ),
          `${width}`,
        ).toEqual([]);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await page.locator('#nav-more').click();
        const menu = page.locator('#more-menu');
        await expect(menu.locator(':is(a, button):visible')).toHaveText(
          (pt
            ? ['Ajustes', 'Ajuda', 'Novidades']
            : ['Settings', 'Help', "What's new"]
          ).slice(room ? 1 : 0),
        );
        await expect(menu.locator('[aria-current="page"]')).toHaveAttribute(
          'id',
          `more-${path}`,
        );
        const at = (await menu.boundingBox())!;
        expect(at.y).toBeGreaterThanOrEqual(0);
        expect(at.y + at.height).toBeLessThanOrEqual(box.y);
        await page.keyboard.press('Escape');
      }
      // The end of the page is read above the bar.
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      const main = (await page.locator('main').boundingBox())!;
      const bar = (await nav.boundingBox())!;
      expect(main.y + main.height).toBeLessThanOrEqual(bar.y + 0.5);
      await page.setViewportSize({ width: 1280, height: 800 });
      await expect(nav.locator(':is(a, button):visible')).toHaveText(
        pt
          ? [
              'Planejar',
              'Salvos',
              'Minha conta',
              'Ajustes',
              'Ajuda',
              'Novidades',
            ]
          : ['Plan', 'Saved', 'My account', 'Settings', 'Help', "What's new"],
      );
      await expect(page.locator(`#nav-${path}`)).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(await coveredControls(page, '#app-nav')).toEqual([]);
      const rail = (await nav.boundingBox())!;
      expect(rail).toMatchObject({ x: 0, y: 0, height: 800 });
      expect(
        (await page.locator('main').boundingBox())!.x,
      ).toBeGreaterThanOrEqual(rail.width);
    });
