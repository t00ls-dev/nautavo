import { test, expect } from '@playwright/test';
import {
  base,
  overlapping,
  previewBase,
  setLanguage,
  watchPolicy,
  watchVue,
} from './app-helpers';

// The page not found, as the published site serves it: the preview server
// answers a page address no file matches with the Worker's own 404.

test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
});

test('a missing page answers 404 at its own address, and Plan a route opens the planner in the chosen language', async ({
  page,
}) => {
  const response = await page.goto(`${previewBase}no-such/page`);
  expect(response!.status()).toBe(404);
  expect(new URL(page.url()).pathname).toBe('/no-such/page');
  await expect(page).toHaveTitle('Nautavo: Page not found');
  await expect(page.locator('#not-found-en h1')).toHaveText('Page not found');
  await expect(page.locator('#not-found-pt')).toBeHidden();
  // The language stays on the same address, and Plan a route follows it.
  await setLanguage(page, 'pt');
  await expect(page).toHaveTitle('Nautavo: Página não encontrada');
  expect(new URL(page.url()).pathname).toBe('/no-such/page');
  expect(new URL(page.url()).search).toBe('?lang=pt');
  await expect(page.locator('#not-found-en')).toBeHidden();
  const back = page.getByRole('link', { name: 'Planejar uma rota' });
  await expect(back).toHaveAttribute('href', '/plan?lang=pt');
  await expect(page.locator('.brand')).toHaveAttribute('href', '/plan?lang=pt');
  await back.click();
  await expect(page).toHaveURL(`${previewBase}plan?lang=pt`);
  await expect(page.locator('#nav-settings')).toHaveAttribute(
    'aria-label',
    'Ajustes',
  );
});

test('a reload in Portuguese stays on the page not found, in Portuguese', async ({
  page,
}) => {
  const response = await page.goto(`${previewBase}old-guide?lang=pt`);
  expect(response!.status()).toBe(404);
  await expect(page.locator('#not-found-pt h1')).toHaveText(
    'Página não encontrada',
  );
  expect((await page.reload())!.status()).toBe(404);
  await expect(page.locator('#not-found-pt h1')).toBeVisible();
  await setLanguage(page, 'en');
  await expect(
    page.getByRole('link', { name: 'Plan a route', exact: true }),
  ).toHaveAttribute('href', '/plan');
});

test('the page not found reads and leads back without script', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const response = await page.goto(`${previewBase}missing`);
  expect(response!.status()).toBe(404);
  await expect(page.locator('#not-found-en h1')).toBeVisible();
  await expect(page.locator('.not-found-art img')).toHaveAttribute('alt', '');
  await expect(page.locator('.not-found-art img')).toHaveJSProperty(
    'complete',
    true,
  );
  const back = page.getByRole('link', { name: 'Plan a route', exact: true });
  await expect(back).toHaveAttribute('href', '/plan');
  await back.click();
  await expect(page).toHaveURL(`${previewBase}plan`);
  await context.close();
});

// The page is prerendered from its component (src/site/NotFoundPage.vue)
// and hydrated in English, then shows the language asked for.
test('the page not found hydrates in either language with no warning or policy problem', async ({
  page,
}) => {
  const vue = watchVue(page);
  const policy = watchPolicy(page);
  for (const address of [
    `${base}404.html`,
    `${base}404.html?lang=pt#v2=route`,
    `${previewBase}missing?lang=pt`,
    `${previewBase}missing`,
  ]) {
    await page.goto(address);
    const pt = address.includes('lang=pt');
    await expect(
      page.locator(pt ? '#not-found-pt' : '#not-found-en'),
    ).toBeVisible();
    await expect(
      page.locator(pt ? '#not-found-en' : '#not-found-pt'),
    ).toBeHidden();
    await expect(page.locator('#language')).toHaveValue(pt ? 'pt' : 'en');
    const hash = new URL(address).hash;
    await expect(page.locator('.brand')).toHaveAttribute(
      'href',
      `/plan${pt ? '?lang=pt' : ''}${hash}`,
    );
  }
  expect(vue).toEqual([]);
  expect(policy).toEqual([]);
});

// Missing files and the API keep the Worker's plain 404 (tests/not-found.test.ts);
// the preview server has no such answer of its own to compare.
test('valid pages keep their answers beside the page not found', async ({
  page,
}) => {
  for (const path of ['', 'help', 'privacy?lang=pt'])
    expect((await page.request.get(previewBase + path)).status(), path).toBe(
      200,
    );
  // A page address with .html still redirects to its public URL first.
  const old = await page.request.get(`${previewBase}help.html`, {
    maxRedirects: 0,
  });
  expect(old.status()).toBe(307);
});

for (const language of ['en', 'pt'] as const)
  test(`the page not found fits from 200% text on a phone to desktop, in ${language}`, async ({
    page,
  }) => {
    // 160 and 195 px: phones of 320 and 390 px with the page zoomed to 200%.
    for (const width of [160, 195, 320, 360, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`${previewBase}missing?lang=${language}`);
      const text = page.locator(`#not-found-${language}`);
      await expect(text).toBeVisible();
      expect(
        await overlapping(page, [
          '.not-found-code',
          '.not-found-navi',
          `#not-found-${language} h1`,
          `#not-found-${language} p`,
          `#not-found-${language} .not-found-back`,
          'header .brand',
          'header .language-control',
        ]),
        `${width} px`,
      ).toEqual([]);
      const problems = await page.evaluate(() => {
        const out: string[] = [];
        if (document.documentElement.scrollWidth > innerWidth)
          out.push('page scrolls sideways');
        for (const e of document.querySelectorAll<HTMLElement>(
          'main h1, main p, .not-found-back, .not-found-code',
        )) {
          if (e.offsetParent === null) continue;
          if (e.scrollWidth > e.clientWidth + 1)
            out.push(`${e.className || e.tagName} is clipped`);
        }
        // The map stays in Navi's picture, below her pendant.
        const navi = document
          .querySelector('.not-found-navi img')!
          .getBoundingClientRect();
        const map = document
          .querySelector('.not-found-map')!
          .getBoundingClientRect();
        if (
          map.left < navi.left ||
          map.right > navi.right ||
          map.bottom > navi.bottom
        )
          out.push('the map leaves Navi');
        return out;
      });
      expect(problems, `${width} px`).toEqual([]);
    }
  });
