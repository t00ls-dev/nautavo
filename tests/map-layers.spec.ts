import {
  test,
  expect,
  type Locator,
  type Page,
  type Route,
} from '@playwright/test';
import {
  BASEMAP_STYLE,
  TERRAIN_S3,
  TERRAIN_TILES,
  mapIdle,
  mockBasemap,
  mapCanvas,
} from './map-helpers';
import { readFile } from 'node:fs/promises';
import {
  base,
  boxSettled,
  devBase,
  mockRegion,
  mockRouting,
  overlapping,
  exportAs,
  saveRoute,
  setLanguage,
  twoPointLink,
  openArea,
  expectSaved,
  taken,
} from './app-helpers';
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (route) => route.fulfill({ status: 204 }));
  await mockBasemap(page);
  await mockRegion(page);
});
/** Requests of the base map, by kind. */
function watchBasemap(page: Page) {
  const requests: string[] = [];
  page.on('request', (r) => {
    if (/openfreemap|maps\.eox|elevation-tiles|\/api\/terrain\//.test(r.url()))
      requests.push(r.url());
  });
  return {
    requests,
    has: (pattern: string) => requests.some((url) => url.includes(pattern)),
  };
}
const canvas = (page: Page) => page.locator('#map canvas.maplibregl-canvas');

test('draws one vector map, loads only the selected layer, updates credits and keeps layer preferences out of route state', async ({
  page,
}) => {
  const watch = watchBasemap(page);
  await page.goto(`${base}plan`);
  await expect(canvas(page)).toBeVisible();
  await expect.poll(() => watch.has('/planet/')).toBe(true);
  expect(
    watch.has('eox.at') ||
      watch.has('elevation-tiles') ||
      watch.has('/api/terrain/'),
  ).toBe(false);
  await expect(page.locator('#map-no-style')).toBeHidden();
  await expect(page.locator('.map-credits-dialog')).toContainText(
    'OpenFreeMap',
  );
  const hash = new URL(page.url()).hash;
  watch.requests.length = 0;
  await page.locator('#layers-toggle').click();
  await page
    .getByRole('menuitemradio', { name: 'Topographic', exact: true })
    .click();
  await expect(page.locator('.map-credits-dialog')).toContainText(
    'Terrain Tiles',
  );
  // Through the site's proxy, which answers: S3 is never asked.
  await expect.poll(() => watch.has('/api/terrain/')).toBe(true);
  expect(watch.has('eox.at') || watch.has('elevation-tiles')).toBe(false);
  // Terrain may still be loading here on a busy machine (it is still the
  // layer shown); that terrain stops after a switch is checked
  // deterministically by the "leaving Topographic" tests below.
  watch.requests.length = 0;
  await page.locator('#layers-toggle').click();
  await page
    .getByRole('menuitemradio', { name: 'Satellite', exact: true })
    .click();
  // The 2025 edition is the default; its license is in the credits.
  await expect(page.locator('.map-credits-dialog')).toContainText(
    'EOxCloudless',
  );
  await expect(page.locator('.map-credits-dialog')).toContainText(
    'Copernicus Sentinel data 2025',
  );
  await expect.poll(() => watch.has('s2cloudless-2025_3857')).toBe(true);
  expect(watch.has('overlay_bright')).toBe(false);
  expect(new URL(page.url()).hash).toBe(hash);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute(
    'data-map-layer',
    'satellite',
  );
  await expect(page.locator('.map-credits-dialog')).toContainText(
    'OpenFreeMap',
  );
  await expect(page.locator('.map-credits-dialog')).toContainText(
    'OpenStreetMap',
  );
  await expect(page.locator('.map-credits-dialog')).toContainText(
    'Copernicus Sentinel data 2025',
  );
  // The edition is the app's choice: one kept from Settings is not read.
  await page.evaluate(() => localStorage.setItem('satellite-vintage', '2016'));
  await page.reload();
  await expect(page.locator('.map-credits-dialog')).toContainText(
    'Copernicus Sentinel data 2025',
  );
  expect(watch.has('s2cloudless_3857')).toBe(false);
});

for (const [layer, attribute] of [
  ['Standard', 'standard'],
  ['Satellite', 'satellite'],
] as const)
  test(`leaving Topographic for ${layer} stops its terrain requests`, async ({
    page,
  }) => {
    // The first terrain tiles load, so neighbors are asked for too; the rest
    // are held until after the switch.
    let started = 0,
      finished = 0;
    const held: Route[] = [];
    await page.route(TERRAIN_TILES, async (r) => {
      if (++started <= 6) return r.fallback();
      held.push(r);
    });
    page.on('requestfinished', (r) => {
      if (r.url().includes('/api/terrain/')) finished++;
    });
    await page.goto(`${base}plan`);
    await expect(canvas(page)).toBeVisible();
    await page.locator('#layers-toggle').click();
    await page
      .getByRole('menuitemradio', { name: 'Topographic', exact: true })
      .click();
    await expect.poll(() => held.length).toBeGreaterThan(4);
    await expect.poll(() => finished).toBe(6);
    await page.locator('#layers-toggle').click();
    await page.getByRole('menuitemradio', { name: layer, exact: true }).click();
    await expect(page.locator('body')).toHaveAttribute(
      'data-map-layer',
      attribute,
    );
    // Requests the browser sent before the switch can reach the test a
    // little later on a busy machine; count from after them.
    await page.waitForTimeout(1000);
    const asked = started;
    // Answers that come late for a layer no longer shown are not used, and
    // start no new terrain request.
    for (const r of held)
      await r.fallback().catch(() => {
        /* Aborted with the layer. */
      });
    await page.waitForTimeout(1500);
    expect(started).toBe(asked);
    expect(finished).toBe(6);
  });
/** The tile a terrain address names, `z/x/y`. */
const terrainTile = (url: string) => /(\d+\/\d+\/\d+)\.png/.exec(url)?.[1];

/** Opens Topographic and waits for its tiles to settle. */
async function showTopographic(page: Page, site = base) {
  await page.goto(`${site}plan`);
  await expect(canvas(page)).toBeVisible();
  await page.locator('#layers-toggle').click();
  await page
    .getByRole('menuitemradio', { name: 'Topographic', exact: true })
    .click();
}

for (const [failure, answer] of [
  ['is not set up', { status: 503, json: { message: 'Unavailable.' } }],
  // The proxy's own daily ceiling for terrain tiles.
  [
    'reached its daily ceiling',
    {
      status: 503,
      json: {
        message: "Today's terrain tiles are spent here.",
        limit: 'daily',
      },
      headers: { 'Retry-After': '3600' },
    },
  ],
  // Cloudflare's page for error 1027: the plan's daily requests spent.
  [
    "spent the plan's daily requests",
    { status: 429, contentType: 'text/html', body: '<h1>Error 1027</h1>' },
  ],
  ['does not answer', null],
] as const)
  test(`when the terrain proxy ${failure}, the tiles come from S3 for the rest of the visit`, async ({
    page,
  }) => {
    let viaProxy = 0;
    const direct: string[] = [];
    await page.route(TERRAIN_TILES, (r) => {
      viaProxy++;
      return answer ? r.fulfill(answer) : r.abort('connectionrefused');
    });
    page.on('request', (r) => {
      if (r.url().includes('elevation-tiles-prod/terrarium/'))
        direct.push(terrainTile(r.url())!);
    });
    await showTopographic(page);
    await expect.poll(() => direct.length).toBeGreaterThan(3);
    await mapIdle(page);
    // The visit's first tile alone went to the proxy; each tile once from
    // S3, and the map keeps drawing.
    expect(viaProxy).toBe(1);
    expect(new Set(direct).size).toBe(direct.length);
    await expect(page.locator('#map-no-style')).toBeHidden();
    // A new area asks S3 only: the proxy is not asked again.
    const asked = viaProxy,
      before = direct.length;
    await page.evaluate(() =>
      (
        window as unknown as {
          plannerMap: {
            gl(): { panBy(by: [number, number], o: object): void };
          };
        }
      ).plannerMap
        .gl()
        .panBy([1200, 0], { animate: false }),
    );
    await expect.poll(() => direct.length).toBeGreaterThan(before);
    await mapIdle(page);
    expect(viaProxy).toBe(asked);
  });

test('Services in Settings count the terrain requests of the contour worker, proxy and S3', async ({
  page,
}) => {
  let sent = 0;
  page.on('request', (r) => {
    if (/\/api\/terrain\/|elevation-tiles-prod\/terrarium\//.test(r.url()))
      sent++;
  });
  // The proxy fails for the first tile, then S3 answers every one.
  await page.route(TERRAIN_TILES, (r) => r.fulfill({ status: 503 }));
  // Only a development build shows them (dev-mode.spec.ts).
  await showTopographic(page, devBase);
  await expect.poll(() => sent).toBeGreaterThan(3);
  await mapIdle(page);
  await page.waitForTimeout(500);
  await openArea(page, 'settings');
  const map = page.locator('.service-group').nth(3);
  await map.locator('summary').click();
  const terrain = map.locator('.service').filter({ hasText: 'Terrain Tiles' });
  await expect(terrain.locator('.service-usage')).toContainText(
    `${sent} requests`,
  );
  await expect(terrain.locator('.service-detail').first()).toContainText(
    's3.amazonaws.com',
  );
  await expect(terrain.locator('.service-status')).not.toHaveText('Not used');
});

test('a tile the terrain proxy lacks or S3 failed is not asked of S3', async ({
  page,
}) => {
  let asked = 0;
  const direct: string[] = [];
  await page.route(TERRAIN_TILES, (r) =>
    r.fulfill({
      status: ++asked % 2 ? 404 : 502,
      json: { message: 'No such tile.' },
    }),
  );
  await page.route(TERRAIN_S3, (r) => {
    direct.push(r.request().url());
    return r.fulfill({ status: 404 });
  });
  await page.goto(`${base}plan`);
  await expect(canvas(page)).toBeVisible();
  await page.locator('#layers-toggle').click();
  await page
    .getByRole('menuitemradio', { name: 'Topographic', exact: true })
    .click();
  await expect.poll(() => asked).toBeGreaterThan(3);
  await page.waitForTimeout(1500);
  expect(direct).toEqual([]);
});

for (const [renderer, final] of [
  // A GPU's name, as browsers report it: the screen's resolution.
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M1)', 2],
  // The test browser's own CPU renderer (SwiftShader): one pixel per CSS
  // pixel, since every frame there blocks the page (#151).
  [null, 1],
] as const)
  test(`the first load draws at half resolution, then at ${final}× with ${renderer ? 'a GPU' : 'WebGL on the CPU'}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ deviceScaleFactor: 2 });
    if (renderer)
      await context.addInitScript((name) => {
        // UNMASKED_RENDERER_WEBGL of WEBGL_debug_renderer_info.
        const UNMASKED_RENDERER = 0x9246;
        // eslint-disable-next-line @typescript-eslint/unbound-method -- called with this
        const get = WebGLRenderingContext.prototype.getParameter;
        WebGLRenderingContext.prototype.getParameter = function (
          this: WebGLRenderingContext,
          parameter: number,
        ) {
          return parameter === UNMASKED_RENDERER
            ? name
            : (get.call(this, parameter) as unknown);
        };
      }, renderer);
    await context.route('https://**/*', (r) => r.fulfill({ status: 204 }));
    await mockBasemap(context);
    // Tiles held back keep the first load from finishing.
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await context.route(
      'https://tiles.openfreemap.org/planet/**',
      async (r) => {
        await held;
        await r.fulfill({ status: 204 });
      },
    );
    const page = await context.newPage();
    const ratio = () =>
      canvas(page).evaluate(
        (el: HTMLCanvasElement) =>
          Math.round((el.width / el.clientWidth) * 100) / 100,
      );
    await page.goto(`${base}plan`);
    await expect(canvas(page)).toBeVisible();
    expect(await ratio()).toBe(0.5);
    release();
    await expect.poll(ratio).toBe(final);
    await context.close();
  });
test('without the style or WebGL the route still draws with a notice', async ({
  page,
}) => {
  await page.route('https://tiles.openfreemap.org/**', (r) => r.abort());
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(`${base}plan`);
  await expect(page.locator('#map-no-style')).toBeVisible();
  await page.locator('#import').setInputFiles('docs/example.gpx');
  // Its ends are one place, so they share a pin.
  await expect(
    page.locator('.route-marker:not(.grouped), .route-group').first(),
  ).toBeVisible();
  // The longer Portuguese notice stays clear of the hint and the map tools.
  await setLanguage(page, 'pt-BR');
  const notice = (await page.locator('#map-no-style').boundingBox())!;
  // The hint itself hides once every point is set (#295).
  await expect(page.locator('#map-note')).toBeHidden();
  for (const selector of ['#locate', '#layers-toggle']) {
    const other = (await page.locator(selector).boundingBox())!;
    expect(
      notice.x + notice.width <= other.x ||
        notice.y >= other.y + other.height ||
        notice.y + notice.height <= other.y,
    ).toBe(true);
  }
  await setLanguage(page, 'en-US');
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.reload();
  await expect(page.locator('#map-no-gl')).toBeVisible();
  await expect(page.locator('#map-no-style')).toBeHidden();
  // The tools of a map that cannot be drawn are hidden; Undo stays (#216),
  // shown on a phone once there is a change to take back.
  for (const tool of [
    '#layers-toggle',
    '#locate',
    '#fullscreen',
    '#lock',
    '#fit',
    '#map-note',
  ])
    await expect(page.locator(tool)).toBeHidden();
  await expect(page.locator('#undo')).toBeHidden();
  await page.locator('#reverse').click();
  await expect(page.locator('#undo')).toBeVisible();
  await setLanguage(page, 'pt-BR');
  await expect(page.locator('#map-no-gl')).toContainText(
    'Este navegador não consegue desenhar o mapa',
  );
});
test('without WebGL nothing asks for a press on the map', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto(`${base}plan`);
  await expect(page.locator('#map-no-gl')).toBeVisible();
  // The start is still to be set, which the hint would ask for on the map.
  const hint = page.locator('#map-note');
  await expect(hint).toHaveText('Set the start on the map');
  await expect(hint).not.toHaveAttribute('hidden');
  await expect(hint).toBeHidden();
});
test('a style that failed loads once more when the connection returns', async ({
  page,
}) => {
  let styles = 0;
  await page.route('https://tiles.openfreemap.org/styles/**', (r) => {
    styles++;
    return r.abort();
  });
  await page.goto(`${base}plan`);
  await expect(page.locator('#map-no-style')).toBeVisible();
  expect(styles).toBe(1);
  await page.unroute('https://tiles.openfreemap.org/styles/**');
  await page.route('https://tiles.openfreemap.org/styles/**', (r) => {
    styles++;
    return r.fulfill({ json: BASEMAP_STYLE });
  });
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.locator('#map-no-style')).toBeHidden();
  await expect(canvas(page)).toBeVisible();
  expect(styles).toBe(2);
  // Once loaded, another online event asks for nothing.
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await page.waitForTimeout(300);
  expect(styles).toBe(2);
});
test('menu works by keyboard, closes outside and translates both ways', async ({
  page,
}) => {
  await page.goto(`${base}plan`);
  await taken(page);
  await page.locator('#layers-toggle').focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('menuitemradio', { name: 'Standard', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('body')).toHaveAttribute(
    'data-map-layer',
    'topographic',
  );
  await expect(page.locator('#layers-menu')).toBeHidden();
  await page.locator('#layers-toggle').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#layers-toggle')).toBeFocused();
  await page.locator('#layers-toggle').click();
  await page.locator('#route-panel').click({ position: { x: 5, y: 5 } });
  await expect(page.locator('#layers-menu')).toBeHidden();
  await setLanguage(page, 'pt-BR');
  await expect(page.locator('#layers-toggle')).toContainText(
    'Camadas e análises',
  );
  await setLanguage(page, 'en-US');
  await expect(page.locator('#layers-toggle')).toContainText(
    'Layers and analyses',
  );
});
test('blocked localStorage does not prevent layer switching', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    }),
  );
  await page.goto(`${base}plan`);
  await taken(page);
  await page.locator('#layers-toggle').click();
  await page
    .getByRole('menuitemradio', { name: 'Satellite', exact: true })
    .click();
  await expect(page.locator('body')).toHaveAttribute(
    'data-map-layer',
    'satellite',
  );
  await expect(canvas(page)).toBeVisible();
});
test('mobile layers stay accessible without overlapping other map controls or the sheet', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(`${base}plan`);
  await taken(page);
  await page
    .locator('#add')
    .evaluate((button) => (button as HTMLElement).click());
  await expect(page.locator('#undo')).toBeVisible();
  const box = (await page.locator('#layers-toggle').boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
  for (const selector of ['#locate', '#undo', '#panel-toggle', '#map-more']) {
    const other = (await page.locator(selector).boundingBox())!;
    expect(
      box.x + box.width <= other.x ||
        box.x >= other.x + other.width ||
        box.y + box.height <= other.y ||
        box.y >= other.y + other.height,
    ).toBe(true);
  }
  await page.locator('#layers-toggle').click();
  // As the map comes, when that is after the press.
  await expect(page.locator('#layers-menu')).toBeVisible();
  // A sheet from the bottom of the screen, over the route panel (#308).
  const menu = (await page.locator('#layers-menu').boundingBox())!;
  expect(menu.x).toBe(0);
  expect(menu.width).toBe(390);
  expect(Math.round(menu.y + menu.height)).toBe(844);
  expect(
    await page.locator('#layers-menu').evaluate((m) => {
      const r = m.getBoundingClientRect();
      return m.contains(
        document.elementFromPoint(r.left + r.width / 2, r.bottom - 20),
      );
    }),
  ).toBe(true);
  await page
    .getByRole('menuitemradio', { name: 'Satellite', exact: true })
    .click();
  // Satellite always shows the map's labels: no switch and no notice.
  await page.locator('#layers-toggle').click();
  await expect(page.locator('#map-labels')).toHaveCount(0);
  await expect(page.locator('#layers-menu')).not.toContainText('2025 imagery');
});
test.describe('phones in landscape (#252)', () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const [width, height] of [
    [568, 320],
    [844, 390],
  ] as const)
    for (const language of ['en-US', 'pt-BR'] as const)
      for (const panel of ['open', 'closed'] as const)
        test(`Layers and analyses opens whole beside the ${panel} panel at ${width}x${height} in ${language}`, async ({
          page,
        }) => {
          await page.setViewportSize({ width, height });
          await mockRouting(page);
          await page.goto(twoPointLink(language));
          await expect(page.locator('.route-marker').first()).toBeVisible();
          if (panel === 'closed') {
            await page.locator('#panel-toggle').tap();
            await expect(page.locator('#route-panel')).toBeHidden();
            await boxSettled(page, '#sheet');
          }
          await page.locator('#layers-toggle').tap();
          const menu = page.locator('#layers-menu');
          await expect(menu).toBeVisible();
          // Inside the screen and clear of the panel, open or closed.
          expect(
            await menu.evaluate((m) => {
              const r = m.getBoundingClientRect();
              return (
                r.left >= 0 &&
                r.top >= 0 &&
                r.right <= innerWidth &&
                r.bottom <= innerHeight
              );
            }),
          ).toBe(true);
          expect(await overlapping(page, ['#layers-menu', '#sheet'])).toEqual(
            [],
          );
          // Every option, scrolled into the menu's view when it is short,
          // is the element a touch at its center reaches, its name whole.
          const options = menu.locator(
            '[role=menuitemradio]:visible, [role=menuitemcheckbox]:visible',
          );
          const problem = async (option: Locator) => {
            await option.scrollIntoViewIfNeeded();
            return option.evaluate((o) => {
              const r = o.getBoundingClientRect(),
                name =
                  o.textContent.trim() ||
                  (o as HTMLInputElement).labels?.[0]?.textContent!.trim();
              if (
                !o.contains(
                  document.elementFromPoint(
                    r.left + r.width / 2,
                    r.top + r.height / 2,
                  ),
                )
              )
                return `${name} covered`;
              const range = document.createRange();
              range.selectNodeContents(o);
              const text = range.getBoundingClientRect();
              if (text.width && (text.left < r.left || text.right > r.right))
                return `${name} cut`;
              return null;
            });
          };
          const count = await options.count();
          expect(count).toBeGreaterThan(10);
          const problems: string[] = [];
          for (let i = 0; i < count; i++) {
            const found = await problem(options.nth(i));
            if (found) problems.push(found);
          }
          expect(problems).toEqual([]);
          // The last option, a route mark's switch, turns with a touch.
          const last = options.last();
          const checked = await last.isChecked();
          await last.scrollIntoViewIfNeeded();
          await last.tap();
          await expect(last).toBeChecked({ checked: !checked });
          // The first, the Standard base map, is chosen and closes the menu.
          const first = options.first();
          await first.scrollIntoViewIfNeeded();
          await first.tap();
          await expect(menu).toBeHidden();
          await expect(menu.locator('[data-layer=standard]')).toHaveAttribute(
            'aria-checked',
            'true',
          );
        });
});
for (const width of [320, 430])
  for (const language of ['en-US', 'pt-BR'] as const)
    test(`the route colorings fill two columns with no empty slot, names whole, at ${width}px in ${language} (#50, #43)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(
        language === 'pt-BR' ? `${base}plan?lang=pt-BR` : `${base}plan`,
      );
      await taken(page);
      await page.locator('#layers-toggle').click();
      await expect(page.locator('#layers-menu')).toBeVisible();
      const boxes = await page
        .locator('.coloring-group [data-coloring]:visible')
        .evaluateAll((buttons) =>
          buttons.map((b) => {
            const r = b.getBoundingClientRect(),
              name = b.querySelector('span')!;
            return {
              left: Math.round(r.left),
              top: Math.round(r.top),
              width: Math.round(r.width),
              oneLine:
                name.getBoundingClientRect().height <
                parseFloat(getComputedStyle(name).lineHeight) * 1.5,
            };
          }),
        );
      // None across the whole row, then Grade, Surface, Daylight,
      // Crossings, Shoulder and Attention (#43) in 2 × 3.
      expect(boxes).toHaveLength(7);
      const [none, ...rest] = boxes;
      expect(none.width).toBeGreaterThan(rest[0].width * 2);
      expect(new Set(rest.map((b) => b.width)).size).toBe(1);
      expect(new Set(rest.map((b) => b.left)).size).toBe(2);
      expect(new Set(rest.map((b) => b.top)).size).toBe(3);
      expect(boxes.every((b) => b.oneLine)).toBe(true);
    });
test('GPX bytes remain identical across map layers and saved state contains no layer choice', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-03T00:00:00Z'));
  await page.goto(`${base}plan`);
  await page.locator('#import').setInputFiles('docs/example.gpx');
  await expect(page.locator('#download')).toBeEnabled();
  let original: string | undefined;
  for (const name of ['Standard', 'Topographic', 'Satellite']) {
    await page.locator('#layers-toggle').click();
    await page.getByRole('menuitemradio', { name, exact: true }).click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      exportAs(page, 'download'),
    ]);
    const xml = await readFile(await download.path(), 'utf8');
    if (!original) original = xml;
    else expect(xml).toBe(original);
  }
  await page.locator('#route-name').fill('Layer-independent');
  await saveRoute(page);
  await expectSaved(page, { routes: 1 });
  const [backup] = await Promise.all([
    page.waitForEvent('download'),
    openArea(page, 'settings').then(() =>
      page.locator('#backup-routes').click(),
    ),
  ]);
  const data: unknown = JSON.parse(await readFile(await backup.path(), 'utf8'));
  expect(JSON.stringify(data)).not.toContain('map-layer');
  expect(JSON.stringify(data)).not.toContain('satellite-vintage');
});

test('satellite overzoom enlarges native level 14 imagery instead of requesting missing levels', async ({
  page,
}) => {
  const zooms: number[] = [];
  page.on('request', (request) => {
    const match = request.url().match(/GoogleMapsCompatible\/(\d+)\//);
    if (match) zooms.push(Number(match[1]));
  });
  await page.goto(`${base}plan`);
  await taken(page);
  await page.locator('#import').setInputFiles({
    name: 'near.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(
      '<gpx><trk><trkseg><trkpt lat="38.72" lon="-9.14"/><trkpt lat="38.72001" lon="-9.14001"/></trkseg></trk></gpx>',
    ),
  });
  await page.locator('#layers-toggle').click();
  await page
    .getByRole('menuitemradio', { name: 'Satellite', exact: true })
    .click();
  await expect.poll(() => zooms.includes(14)).toBe(true);
  await page.locator('.map-zoom-in').click();
  await page.waitForTimeout(500);
  expect(Math.max(...zooms)).toBe(14);
});

test('switching layers immediately after a nearby GPX import keeps its route framed', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { value: ['pt-BR'] });
  });
  await page.goto(`${base}plan`);
  await page.locator('#import').setInputFiles('docs/example.gpx');
  await expect(page.locator('#download')).toBeEnabled();
  await page.locator('#layers-toggle').click();
  await page.locator('[data-layer=satellite]').click();
  const bounds = (await page.locator('#map').boundingBox())!;
  const sheet = (await page.locator('#route-panel').boundingBox())!;
  await expect
    .poll(async () =>
      page.locator('.route-marker').evaluateAll(
        (markers, limit) =>
          markers.length === 7 &&
          markers.every((marker) => {
            const box = marker.getBoundingClientRect();
            return (
              box.left >= limit.left &&
              box.right <= limit.right &&
              box.top >= 44 &&
              box.bottom <= limit.bottom
            );
          }),
        {
          left: bounds.x,
          right: bounds.x + bounds.width - 55,
          bottom: sheet.y,
        },
      ),
    )
    .toBe(true);
});
test('GPX import during a running zoom takes precedence over that view', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}plan`);
  // Phones have no zoom buttons; the map keyboard shortcut starts the same zoom.
  await mapCanvas(page).press('+');
  await page.locator('#import').setInputFiles('docs/example.gpx');
  await expect(page.locator('#download')).toBeEnabled();
  const bounds = (await page.locator('#map').boundingBox())!;
  await expect
    .poll(async () => {
      const marker = await page.locator('.route-marker').first().boundingBox();
      return (
        marker !== null &&
        marker.x >= bounds.x &&
        marker.x + marker.width <= bounds.x + bounds.width
      );
    })
    .toBe(true);
});
