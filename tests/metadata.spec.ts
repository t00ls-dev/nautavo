import { test, expect } from '@playwright/test';
import { mockBasemap } from './map-helpers';
import { defaults, encodeState } from '../src/core';
import {
  base,
  previewBase,
  mockRegion,
  setLanguage,
  overlapping,
  pagePaths,
  separatePages,
  contentPages,
} from './app-helpers';
test('SEO metadata stays localized and excludes private route state', async ({
  page,
}) => {
  await mockBasemap(page);
  await page.goto(base);
  const canonical = 'https://nautavo.com/';
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    canonical,
  );
  await setLanguage(page, 'pt');
  await expect(page).toHaveTitle(/Planejador de rotas/);
  await expect(page.locator('meta[name=description]')).toHaveAttribute(
    'content',
    /Crie rotas pelas ruas/,
  );
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
    'content',
    'pt_BR',
  );
  await page.locator('#location-0').fill('-22.930929, -43.238286');
  await page.locator('#location-0').press('Tab');
  // Portuguese has its own URL and canonical, never with the route hash.
  await expect(page).toHaveURL(/\/\?lang=pt#v2=/);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    canonical + '?lang=pt',
  );
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    'content',
    canonical + '?lang=pt',
  );
  await setLanguage(page, 'en');
  await expect(page).toHaveTitle(/Route Planner/);
  expect(new URL(page.url()).search).toBe('');
  expect(new URL(page.url()).hash).toMatch(/^#v2=/);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    canonical,
  );
  const schema = JSON.parse(
    await page.locator('script[type="application/ld+json"]').innerText(),
  ) as { name: string; url: string };
  expect(schema.name).toBe('Nautavo');
  expect(schema.url).toBe(canonical);
});
test('?lang=pt opens the app in Portuguese over the saved preference and keeps the route', async ({
  page,
}) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await page.addInitScript(() => localStorage.setItem('language', 'en'));
  const hash = encodeState({ ...defaults(), language: 'en' });
  await page.goto(base + '?lang=pt' + hash);
  await expect(page.locator('#language')).toHaveValue('pt');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://nautavo.com/?lang=pt',
  );
  expect(new URL(page.url()).search).toBe('?lang=pt');
  expect(new URL(page.url()).hash).toMatch(/^#v2=/);
});
test('manifest and icon files resolve at the custom-domain root', async ({
  page,
  request,
}) => {
  await mockBasemap(page);
  await page.goto(base);
  const href = await page.locator('link[rel=manifest]').getAttribute('href');
  const manifestUrl = new URL(href!, base);
  const response = await request.get(manifestUrl.href);
  expect(response.ok()).toBeTruthy();
  const manifest = (await response.json()) as {
    id: string;
    display: string;
    start_url: string;
    scope: string;
    icons: { src: string; sizes: string }[];
  };
  expect(manifest.id).toBe('/');
  expect(manifest.display).toBe('browser');
  expect(manifest.start_url).toBe('/');
  expect(manifest.scope).toBe('/');
  for (const icon of manifest.icons) {
    const response = await request.get(new URL(icon.src, manifestUrl).href);
    expect(response.ok()).toBeTruthy();
    const dimensions = await page.evaluate(async (url: string) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      return `${img.naturalWidth}x${img.naturalHeight}`;
    }, new URL(icon.src, manifestUrl).href);
    expect(dimensions).toBe(icon.sizes);
  }
  const apple = await page
    .locator('link[rel=apple-touch-icon]')
    .getAttribute('href');
  expect((await request.get(new URL(apple!, base).href)).ok()).toBeTruthy();
  expect(
    (await request.get(new URL('sitemap.xml', base).href)).ok(),
  ).toBeTruthy();
  // The production build serves llms.txt as text, listing the comparisons and guides.
  const llms = await request.get(`${previewBase}llms.txt`);
  expect(llms.status()).toBe(200);
  expect(llms.headers()['content-type']).toMatch(/^text\/plain/);
  const listed = await llms.text();
  for (const path of contentPages)
    for (const url of [
      `https://nautavo.com/${path}`,
      `https://nautavo.com/${path}?lang=pt`,
    ])
      expect(listed).toContain(`(${url})`);
});

test('the production build names brand files by their contents', async ({
  request,
}) => {
  // Icons, wordmark and social card get a new URL whenever they change, so
  // no browser or home-screen icon cache keeps an old one.
  const hashed =
    /^\/assets\/(icon|icon-\d+|maskable-512|wordmark|social-card)-[\w-]{8}\.(png|svg)$/;
  const urls = new Set<string>();
  for (const path of pagePaths) {
    const html = await (await request.get(previewBase + path)).text();
    expect(html, path).not.toContain('/src/brand/');
    for (const [, url] of html.matchAll(
      /(?:href|src|content)="(?:https:\/\/nautavo\.com)?(\/assets\/(?:icon|maskable|wordmark|social-card)[^"]*)"/g,
    ))
      urls.add(url);
  }
  const manifest = (await (
    await request.get(`${previewBase}manifest.webmanifest`)
  ).json()) as { icons: { src: string }[] };
  for (const icon of manifest.icons) urls.add(icon.src);
  expect(
    [...urls].map((url) => url.replace(/-[\w-]{8}\./, '.')).sort(),
  ).toEqual([
    '/assets/icon-180.png',
    '/assets/icon-192.png',
    '/assets/icon-32.png',
    '/assets/icon-512.png',
    '/assets/icon.svg',
    '/assets/maskable-512.png',
    '/assets/social-card.png',
    '/assets/wordmark.svg',
  ]);
  for (const url of urls) {
    expect(url).toMatch(hashed);
    expect((await request.get(previewBase + url.slice(1))).ok(), url).toBe(
      true,
    );
  }
});

test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (route) => route.fulfill({ status: 204 }));

  await mockRegion(page);
});

test('help switches language and metadata while preserving the route in its return link', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-08T10:00:00Z'));
  const hash = encodeState({
    ...defaults(),
    departure: '2026-11-09T10:00:00.000Z',
  });
  await page.goto(base + 'help?lang=pt' + hash);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('#help-pt')).toBeVisible();
  await expect(page.locator('#help-en')).toBeHidden();
  await expect(page).toHaveTitle(/Ajuda/);
  await expect(page.locator('#back')).toHaveAttribute('href', './' + hash);
  await setLanguage(page, 'en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#help-en')).toBeVisible();
  await expect(page.locator('#help-pt')).toBeHidden();
  await expect(page).toHaveTitle(/Route Planning/);
  await expect(page.locator('#back')).toHaveAttribute('href', './' + hash);
  expect(new URL(page.url()).hash).toBe(hash);
  // English chosen and remembered is the canonical bare URL.
  expect(new URL(page.url()).search).toBe('');
  await setLanguage(page, 'pt');
  await expect(page.locator('#help-pt')).toBeVisible();
  await expect(page.locator('#back')).toHaveText('Voltar ao mapa');
});

test('English pages keep ?lang=en only where the device would open the bare URL in Portuguese', async ({
  page,
}) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(page);
  // A route shared in English, opened on a device that prefers Portuguese.
  await page.addInitScript(() => localStorage.setItem('language', 'pt'));
  const hash = encodeState({ ...defaults(), language: 'en' });
  await page.goto(base + hash);
  await expect(page.locator('#language')).toHaveValue('en');
  await expect(page.locator('#help')).toHaveAttribute(
    'href',
    /^\.\/help\?lang=en#v2=/,
  );
  await expect(page.locator('#changelog')).toHaveAttribute(
    'href',
    /^\.\/changelog\?lang=en#v2=/,
  );
  await page.goto(base + 'help?lang=en#v2=abc');
  await expect(page.locator('#help-en')).toBeVisible();
  expect(new URL(page.url()).search).toBe('?lang=en');
  await expect(
    page.locator('#help-en a[data-page-link][href^="./changelog"]'),
  ).toHaveAttribute('href', './changelog?lang=en#v2=abc');
  await expect(page.locator('#back')).toHaveAttribute('href', './#v2=abc');
});

test('an old ?lang=en link opens in English at its section and drops the redundant query', async ({
  page,
}) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await page.goto(`${base}help?lang=en&section=elevation#v2=abc`);
  await expect(page.locator('#elevation-en')).toBeInViewport();
  expect(new URL(page.url()).search).toBe('');
  expect(new URL(page.url()).hash).toBe('#v2=abc');
  await expect(
    page.locator('#help-en a[data-page-link][href^="./changelog"]'),
  ).toHaveAttribute('href', './changelog#v2=abc');
  await expect(page.locator('#back')).toHaveAttribute('href', './#v2=abc');
});

test('help opens at a linked section and keeps the route hash for Back to map', async ({
  page,
}) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await page.goto(`${base}help?lang=pt&section=elevation#v2=abc`);
  await expect(page.locator('#elevation-pt')).toBeInViewport();
  await expect(page.locator('#back')).toHaveAttribute('href', './#v2=abc');
});

for (const language of ['en', 'pt'] as const)
  test(`the help's index opens each section below the header and keeps the route hash in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
    await page.goto(`${base}help?lang=${language}#v2=abc`);
    const article = page.locator(`#help-${language}`);
    const links = article.locator('.help-index a');
    // One link per section, in order.
    expect(await links.count()).toBe(await article.locator('h2').count());
    const link = links.filter({
      hasText: language === 'pt' ? 'Atenção' : 'Attention',
    });
    await expect(link).toHaveAttribute(
      'href',
      `?${language === 'pt' ? 'lang=pt&' : ''}section=attention#v2=abc`,
    );
    await link.click();
    const section = page.locator(`#attention-${language}`);
    await expect(section).toBeInViewport();
    // Below the sticky header, not under it.
    const header = (await page.locator('header').boundingBox())!;
    await expect
      .poll(async () => (await section.boundingBox())!.y)
      .toBeGreaterThanOrEqual(header.y + header.height);
    expect(new URL(page.url()).hash).toBe('#v2=abc');
  });

for (const language of ['en', 'pt'] as const)
  test(`Navi sits beside Create a route without covering its text, from 200% text on a phone to desktop, in ${language}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
    // 160 and 195 px: phones of 320 and 390 px with the page zoomed to 200%.
    for (const width of [160, 195, 320, 360, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(`${base}help?lang=${language}&section=create`);
      const card = page.locator(`#help-${language} .help-navi`);
      const art = card.locator('img');
      // Decorative: no name, no tab stop.
      await expect(art).toHaveAttribute('alt', '');
      await expect(art).not.toHaveAttribute('tabindex');
      await expect(card.locator('h2')).toHaveText(
        language === 'pt' ? 'Criar uma rota' : 'Create a route',
      );
      expect(
        await overlapping(page, [
          '.help-navi-hello',
          '.help-navi h2',
          '.help-navi-lead',
          '.help-navi-art',
        ]),
        `${width} px`,
      ).toEqual([]);
      const inside = await card.evaluate((box) => {
        const outer = box.getBoundingClientRect();
        return [...box.querySelectorAll('p, h2, img')].every((e) => {
          const r = e.getBoundingClientRect();
          return (
            r.left >= outer.left &&
            r.right <= outer.right &&
            r.top >= outer.top &&
            r.bottom <= outer.bottom &&
            e.scrollWidth <= e.clientWidth + 1
          );
        });
      });
      expect(inside, `${width} px`).toBe(true);
      const right = (await card.boundingBox())!;
      expect(right.x + right.width, `${width} px`).toBeLessThanOrEqual(width);
    }
  });

for (const reducedMotion of ['no-preference', 'reduce'] as const)
  test(`Navi waves once when seen and then keeps still, never with reduced motion (${reducedMotion})`, async ({
    page,
  }) => {
    await page.clock.install();
    await page.emulateMedia({ reducedMotion });
    await page.setViewportSize({ width: 390, height: 800 });
    await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
    await page.goto(`${base}help?lang=pt`);
    const art = page.locator('#help-pt .help-navi-art');
    const file = () => art.evaluate((e: HTMLImageElement) => e.src);
    const size = () => art.evaluate((e) => e.getBoundingClientRect().height);
    const still = await file();
    expect(still).toMatch(/navi\.webp$/);
    const height = await size();
    await art.scrollIntoViewIfNeeded();
    if (reducedMotion === 'reduce') {
      await page.clock.runFor(4000);
      expect(await file()).toBe(still);
      return;
    }
    await expect.poll(file).toMatch(/navi-wave\.avif$/);
    // The wave keeps the picture's place: nothing around it moves.
    expect(await size()).toBe(height);
    await page.clock.runFor(3000);
    await expect.poll(file).toBe(still);
    // Seen again, she stays still.
    await page.evaluate(() => scrollTo(0, 0));
    await art.scrollIntoViewIfNeeded();
    await page.clock.runFor(1000);
    expect(await file()).toBe(still);
  });

test("What's new switches language and metadata and keeps the route for Back to map", async ({
  page,
}) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await page.goto(base + 'changelog?lang=pt#v2=abc');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('#changelog-pt')).toBeVisible();
  await expect(page.locator('#changelog-en')).toBeHidden();
  await expect(page).toHaveTitle('Nautavo: Novidades');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://nautavo.com/changelog?lang=pt',
  );
  await expect(page.locator('#back')).toHaveAttribute('href', './#v2=abc');
  await setLanguage(page, 'en');
  await expect(page.locator('#changelog-en')).toBeVisible();
  await expect(page).toHaveTitle("Nautavo: What's New");
  await expect(page.locator('meta[name=description]')).toHaveAttribute(
    'content',
    /See what changed/,
  );
  // Each language has its own canonical URL, never with the route hash.
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://nautavo.com/changelog',
  );
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    'content',
    'https://nautavo.com/changelog',
  );
  // The help link keeps the language and the route, with no redundant ?lang=en.
  await expect(page.locator('#changelog-en a[data-page-link]')).toHaveAttribute(
    'href',
    './help#v2=abc',
  );
});

test("the panel footer and the help page link to What's new in the chosen language", async ({
  page,
}) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await page.goto(base);
  await setLanguage(page, 'pt');
  const link = page.locator('#changelog');
  await expect(link).toHaveText('Novidades');
  await expect(link).toHaveAttribute('href', /^\.\/changelog\?lang=pt#/);
  await page.goto(base + 'help?lang=pt#v2=abc');
  await expect(
    page.locator('#help-pt a[data-page-link][href^="./changelog"]'),
  ).toHaveAttribute('href', './changelog?lang=pt#v2=abc');
});

// One test per page, each in both languages at every width: 80 page loads in
// one test came close to its 30 s limit on the CI runners.
for (const path of separatePages)
  test(`the header of ${path} fits on one line from 320 px`, async ({
    page,
  }) => {
    await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
    const problems: string[] = [];
    for (const lang of ['en', 'pt'])
      // 380 px is where the wordmark shows again, beside Voltar ao mapa.
      for (const width of [320, 360, 380, 390, 430]) {
        await page.setViewportSize({ width, height: 700 });
        await page.goto(`${base}${path}?lang=${lang}`);
        await expect(page.locator('#back')).toBeVisible();
        const found = await page.evaluate(() => {
          const out: string[] = [];
          const header = document.querySelector('header')!;
          if (document.documentElement.scrollWidth > innerWidth)
            out.push('page scrolls sideways');
          for (const e of header.querySelectorAll<HTMLElement>(
            '.brand, .language-control, #back',
          )) {
            const box = e.getBoundingClientRect();
            if (box.right > innerWidth + 0.5)
              out.push(`${e.className || e.id} leaves the screen`);
            if (e.scrollWidth > e.clientWidth + 1)
              out.push(`${e.className || e.id} is clipped`);
          }
          const back = document.getElementById('back')!;
          if (back.getBoundingClientRect().height > 48) out.push('#back wraps');
          return out;
        });
        problems.push(...found.map((p) => `${path} ${lang} ${width}: ${p}`));
      }
    expect(problems).toEqual([]);
  });

for (const [path, id, title] of [
  ['komoot-alternative', 'komoot', 'Nautavo: Alternativa ao Komoot'],
  ['compare-route-planners', 'compare', 'Nautavo: Comparativo'],
  ['create-a-gpx-file', 'gpx', 'Nautavo: Como criar um arquivo GPX'],
  ['plan-a-cycling-route', 'cycling', 'Nautavo: Como planejar uma rota'],
  ['privacy', 'privacy', 'Nautavo: Privacidade'],
  ['terms', 'terms', 'Nautavo: Termos de uso'],
] as const)
  test(`${path} switches language, keeps the route and fits a 320 px phone`, async ({
    page,
  }) => {
    await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${base}${path}?lang=pt#v2=abc`);
    await expect(page.locator(`#${id}-pt`)).toBeVisible();
    await expect(page.locator(`#${id}-en`)).toBeHidden();
    await expect(page).toHaveTitle(new RegExp(`^${title}`));
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      `https://nautavo.com/${path}?lang=pt`,
    );
    await expect(page.locator('#back')).toHaveAttribute('href', './#v2=abc');
    for (const language of ['pt', 'en'] as const) {
      await setLanguage(page, language);
      const article = page.locator(`#${id}-${language}`);
      await expect(article).toBeVisible();
      // Links between the pages keep the language and the route; English,
      // just chosen and remembered, is the bare URL.
      const query = language === 'pt' ? '\\?lang=pt' : '';
      for (const link of await article.locator('a[data-page-link]').all())
        await expect(link).toHaveAttribute(
          'href',
          new RegExp(`^\\./[a-z-]*${query}#v2=abc$`),
        );
      // The page never scrolls sideways; a wide table scrolls in its own box.
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      for (const box of await article.locator('.compare-table').all())
        expect(
          await box.evaluate(
            (el) => el.getBoundingClientRect().right <= innerWidth,
          ),
        ).toBe(true);
      // Nautavo beside Komoot fits without scrolling; five planners scroll.
      if (id === 'komoot')
        expect(
          await article
            .locator('.compare-table')
            .evaluate((el) => el.scrollWidth <= el.clientWidth),
        ).toBe(true);
      // Headings and table headers stay inside the page width.
      const overflowing = await article.evaluate((root) =>
        [...root.querySelectorAll('h1, h2, h3, p, li')]
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.textContent),
      );
      expect(overflowing).toEqual([]);
    }
    await expect(page).toHaveTitle(/^Nautavo: /);
  });
