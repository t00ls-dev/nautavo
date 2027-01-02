import { test, expect } from '@playwright/test';
import { languages, partId, type Language } from '../src/languages';
import { overlapping, previewBase, setLanguage } from './app-helpers';

// The page not found, as the published site serves it: the preview server
// answers a page address no file matches with the Worker's own 404.

test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
});

test('a missing page answers 404 at its own address, in the language chosen in Settings, and Plan a route opens the planner in it', async ({
  page,
}) => {
  const address = `${previewBase}no-such/page`;
  const response = await page.goto(address);
  expect(response!.status()).toBe(404);
  await expect(page).toHaveURL(address);
  await expect(page).toHaveTitle('Nautavo: Page not found');
  await expect(page.locator('#not-found-en h1')).toHaveText('Page not found');
  await expect(page.locator('#not-found-pt')).toBeHidden();
  // Chosen in Settings, the only place for it.
  await page.getByRole('link', { name: 'Plan a route', exact: true }).click();
  await setLanguage(page, 'pt-BR');
  await page.goto(address);
  await expect(page).toHaveTitle('Nautavo: Página não encontrada');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('#not-found-en')).toBeHidden();
  await expect(page).toHaveURL(address);
  const back = page.getByRole('link', { name: 'Planejar uma rota' });
  await expect(back).toHaveAttribute('href', '/plan?lang=pt-BR');
  await expect(page.locator('.brand')).toHaveAttribute(
    'href',
    '/plan?lang=pt-BR',
  );
  const visited = await page.evaluate(() => history.length);
  await back.click();
  await expect(page).toHaveURL(`${previewBase}plan?lang=pt-BR`);
  await expect(page.locator('#nav-settings')).toHaveAttribute(
    'aria-label',
    'Ajustes',
  );
  // Another choice there, then Back to the same address, follows it.
  await setLanguage(page, 'en-US');
  await page.evaluate((then) => history.go(then - history.length), visited);
  await expect(page).toHaveURL(address);
  await expect(page.locator('#not-found-en h1')).toBeVisible();
  await expect(page.locator('#not-found-pt')).toBeHidden();
});

test('kept by the browser as it was left, the page not found takes the language chosen since', async ({
  page,
}) => {
  await page.goto(`${previewBase}missing`);
  await expect(page.locator('#not-found-en h1')).toBeVisible();
  await page.evaluate(() => {
    localStorage.setItem('language', 'pt-BR');
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await expect(page.locator('#not-found-pt h1')).toBeVisible();
  await expect(page.locator('#not-found-en')).toBeHidden();
  await expect(page.locator('.brand')).toHaveAttribute(
    'href',
    '/plan?lang=pt-BR',
  );
});

for (const { kept, device, query, shows, plan } of [
  // The device's language, until one is chosen.
  { device: 'pt-BR', query: '', shows: 'pt-BR', plan: '/plan?lang=pt-BR' },
  { device: 'en-US', query: '', shows: 'en-US', plan: '/plan' },
  { device: 'es-MX', query: '', shows: 'es', plan: '/plan?lang=es' },
  { device: 'fr-FR', query: '', shows: 'fr-FR', plan: '/plan?lang=fr-FR' },
  { device: 'de-DE', query: '', shows: 'de-DE', plan: '/plan?lang=de-DE' },
  { device: 'it-IT', query: '', shows: 'it-IT', plan: '/plan?lang=it-IT' },
  { device: 'nl-NL', query: '', shows: 'nl-NL', plan: '/plan?lang=nl-NL' },
  { device: 'ja-JP', query: '', shows: 'ja-JP', plan: '/plan?lang=ja-JP' },
  {
    device: 'zh-Hans',
    query: '',
    shows: 'zh-Hans',
    plan: '/plan?lang=zh-Hans',
  },
  {
    device: 'zh-Hant',
    query: '',
    shows: 'zh-Hant',
    plan: '/plan?lang=zh-Hant',
  },
  { device: 'th-TH', query: '', shows: 'th-TH', plan: '/plan?lang=th-TH' },
  { device: 'ru-RU', query: '', shows: 'ru-RU', plan: '/plan?lang=ru-RU' },
  { device: 'ko-KR', query: '', shows: 'ko-KR', plan: '/plan?lang=ko-KR' },
  { device: 'id-ID', query: '', shows: 'id-ID', plan: '/plan?lang=id-ID' },
  { device: 'sv-SE', query: '', shows: 'en-US', plan: '/plan' },
  // The one chosen, over the device's.
  { kept: 'en-US', device: 'pt-BR', query: '', shows: 'en-US', plan: '/plan' },
  {
    kept: 'pt-BR',
    device: 'en-US',
    query: '',
    shows: 'pt-BR',
    plan: '/plan?lang=pt-BR',
  },
  // The address's, over both, and it is not kept.
  {
    kept: 'en-US',
    device: 'en-US',
    query: '?lang=pt-BR',
    shows: 'pt-BR',
    plan: '/plan?lang=pt-BR',
  },
  {
    kept: 'pt-BR',
    device: 'pt-BR',
    query: '?lang=en-US',
    shows: 'en-US',
    plan: '/plan?lang=en-US',
  },
  {
    kept: 'pt-BR',
    device: 'en-US',
    query: '?lang=es',
    shows: 'es',
    plan: '/plan?lang=es',
  },
  { device: 'en-US', query: '?lang=xx', shows: 'en-US', plan: '/plan' },
  {
    kept: 'pt-BR',
    device: 'en-US',
    query: '?ref=a%20b&lang=en-US&section=gpx',
    shows: 'en-US',
    plan: '/plan?lang=en-US&ref=a%20b',
  },
  // A code from before the variants is no language of an address.
  { device: 'en-US', query: '?lang=pt', shows: 'en-US', plan: '/plan' },
] satisfies {
  kept?: Language;
  device: string;
  query: string;
  shows: Language;
  plan: string;
}[])
  test(`the page not found shows ${shows} with ${kept ?? 'nothing'} chosen on a device in ${device} at "${query}", and keeps the route`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ locale: device });
    await context.route('https://**/*', (r) => r.fulfill({ status: 204 }));
    if (kept)
      await context.addInitScript(
        (language) => localStorage.setItem('language', language),
        kept,
      );
    const page = await context.newPage();
    const address = `${previewBase}missing${query}#v2=abc`;
    expect((await page.goto(address))!.status()).toBe(404);
    for (const visit of ['first', 'reloaded']) {
      await expect(
        page.locator(`#${partId('not-found', shows)} h1`),
        visit,
      ).toBeVisible();
      await expect(page.locator('main h1:visible'), visit).toHaveCount(1);
      await expect(page).toHaveURL(address);
      for (const link of await page
        .locator('.brand, .not-found-back:visible')
        .all())
        await expect(link).toHaveAttribute('href', `${plan}#v2=abc`);
      expect(
        await page.evaluate(() => localStorage.getItem('language')),
        visit,
      ).toBe(kept ?? null);
      if (visit === 'first') await page.reload();
    }
    await context.close();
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
  await expect(page.locator('#not-found-pt .not-found-back')).toHaveAttribute(
    'href',
    '/plan?lang=pt-BR',
  );
  await back.click();
  await expect(page).toHaveURL(`${previewBase}plan`);
  await context.close();
});

// Missing files and the API keep the Worker's plain 404 (tests/not-found.test.ts);
// the preview server has no such answer of its own to compare.
test('valid pages keep their answers beside the page not found', async ({
  page,
}) => {
  for (const path of ['', 'plan', 'help', 'privacy?lang=pt-BR'])
    expect((await page.request.get(previewBase + path)).status(), path).toBe(
      200,
    );
  // A page address with .html still redirects to its public URL first.
  const old = await page.request.get(`${previewBase}help.html`, {
    maxRedirects: 0,
  });
  expect(old.status()).toBe(307);
});

for (const language of languages)
  test(`the page not found fits from 200% text on a phone to desktop, in ${language}`, async ({
    page,
  }) => {
    // 160 and 195 px: phones of 320 and 390 px with the page zoomed to 200%.
    for (const width of [160, 190, 195, 320, 360, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`${previewBase}missing?lang=${language}`);
      const text = page.locator(`#${partId('not-found', language)}`);
      await expect(text).toBeVisible();
      await expect(page.locator('header .brand-name')).toBeVisible({
        visible: width >= 190,
      });
      expect(
        await overlapping(page, [
          '.not-found-code',
          '.not-found-navi',
          `#${partId('not-found', language)} h1`,
          `#${partId('not-found', language)} p`,
          `#${partId('not-found', language)} .not-found-back`,
          'header .brand',
        ]),
        `${width} px`,
      ).toEqual([]);
      const problems = await page.evaluate(() => {
        const out: string[] = [];
        if (document.documentElement.scrollWidth > innerWidth)
          out.push('page scrolls sideways');
        for (const e of document.querySelectorAll<HTMLElement>(
          'main h1, main p, .not-found-back, .not-found-code, header, .brand',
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
