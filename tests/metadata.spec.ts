import { test, expect } from '@playwright/test';
import {
  isTranslated,
  languageQuery,
  languages,
  partId,
  translatedLanguages,
  type Language,
} from '../src/languages';
import { EDITED, fields } from './kept-route';
import { mockBasemap } from './map-helpers';
import { defaults, encodeState } from '../src/core';
import {
  base,
  previewBase,
  mockRegion,
  setLanguage,
  taken,
  overlapping,
  pagePaths,
  separatePages,
  routeReady,
  contentPages,
  openArea,
  closeNetwork,
  COMPUTER,
  PHONE,
} from './app-helpers';
test('SEO metadata stays localized and excludes private route state', async ({
  page,
}) => {
  await mockBasemap(page);
  await page.goto(`${base}plan`);
  const canonical = 'https://nautavo.com/plan';
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    canonical,
  );
  await setLanguage(page, 'pt-BR');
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
  await expect(page).toHaveURL(/\/plan\?lang=pt-BR#v2=/);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    canonical + '?lang=pt-BR',
  );
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    'content',
    canonical + '?lang=pt-BR',
  );
  await setLanguage(page, 'en-US');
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
for (const language of translatedLanguages)
  test(`?lang=${language} opens the app in it over the saved preference and keeps the route`, async ({
    page,
  }) => {
    await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
    await page.addInitScript(() => localStorage.setItem('language', 'en-US'));
    const hash = encodeState({ ...defaults(), language: 'en' });
    await page.goto(`${base}?lang=${language}${hash}`);
    await expect(page.locator('#language')).toHaveValue(language);
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      `https://nautavo.com/plan?lang=${language}`,
    );
    expect(new URL(page.url()).search).toBe(`?lang=${language}`);
    expect(new URL(page.url()).hash).toMatch(/^#v2=/);
  });
// The addresses from before the variants (`?lang=pt`, `?lang=en`) name no
// language now; the route and the page they open are the same.
for (const [link, language, search] of [
  // The route's own link says its language, in the same code as ever.
  [
    `plan?lang=pt&ref=a${encodeState({ ...EDITED, language: 'pt' })}`,
    'pt-BR',
    '?lang=pt-BR&ref=a',
  ],
  [`plan?lang=pt&ref=a${encodeState(EDITED)}`, 'en-US', '?ref=a'],
  [`saved?lang=en${encodeState(EDITED)}`, 'en-US', ''],
] as const)
  test(`the old link ${link.split('#')[0]} opens its route in ${language}`, async ({
    page,
  }) => {
    await closeNetwork(page);
    const [path] = link.split('?');
    await page.goto(previewBase + link);
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.locator('body')).toHaveAttribute('data-area', path);
    await expect(page).toHaveURL(
      (url) => url.search === search && url.hash.startsWith('#v2='),
    );
    if (path !== 'plan') await openArea(page, 'plan');
    expect(await fields(page)).toEqual(EDITED.points.map(({ name }) => name));
  });
test('an old link to a page of text opens it at its section, in the language of the device', async ({
  page,
}) => {
  await closeNetwork(page);
  await page.goto(`${previewBase}help?lang=pt&section=elevation&ref=a#v2=abc`);
  await expect(page.locator('#elevation-en')).toBeInViewport();
  await expect(page.locator('#nav-plan')).toHaveAttribute(
    'href',
    './plan?ref=a#v2=abc',
  );
  await page.goto('about:blank');
  await page.goto(`${previewBase}help?lang=pt#elevation-pt`);
  await expect(page.locator('#elevation-en')).toBeInViewport();
});
// The logo of every page of text opened on its own leads to the planner as its
// navigation does: in the language shown, with the rest of the address.
for (const size of [PHONE, COMPUTER])
  for (const { device, kept, lang, shows, query } of [
    { device: 'pt-BR', lang: 'en-US', shows: 'en-US', query: '?lang=en-US&' },
    { device: 'en-US', lang: 'pt-BR', shows: 'pt-BR', query: '?lang=pt-BR&' },
    { device: 'en-US', lang: 'es', shows: 'es', query: '?lang=es&' },
    // The choice in Settings is the device's own, whatever its browser has.
    {
      device: 'en-US',
      kept: 'pt-BR',
      lang: 'en-US',
      shows: 'en-US',
      query: '?lang=en-US&',
    },
    // The codes from before the variants name no language.
    { device: 'pt-BR', lang: 'en', shows: 'pt-BR', query: '?lang=pt-BR&' },
    { device: 'en-US', lang: 'pt', shows: 'en-US', query: '?' },
  ] satisfies {
    device: Language;
    kept?: Language;
    lang: string;
    shows: Language;
    query: string;
  }[])
    test(`the logo of the pages of text keeps ?lang=${lang}, the other parameters and the route, with ${kept ?? 'nothing'} chosen on a device in ${device}, at ${size.width} px`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        locale: device,
        viewport: size,
      });
      if (kept)
        await context.addInitScript(
          (language) => localStorage.setItem('language', language),
          kept,
        );
      const page = await context.newPage();
      await closeNetwork(page);
      const route = encodeState(EDITED);
      const logo = page.locator('header .brand');
      const search = `${query}ref=a%20b&x`;
      for (const path of separatePages) {
        await page.goto('about:blank');
        await page.goto(
          `${previewBase}${path}?ref=a%20b&lang=${lang}&section=gpx&x${route}`,
        );
        await expect(page.locator('html'), path).toHaveAttribute('lang', shows);
        await expect(logo, path).toHaveAttribute(
          'href',
          `./plan${search}${route}`,
        );
      }
      await logo.click();
      await routeReady(page);
      await expect(page.locator('html')).toHaveAttribute('lang', shows);
      await expect(page).toHaveURL(
        (url) =>
          url.pathname === '/plan' &&
          url.search === search &&
          url.hash.startsWith('#v2='),
      );
      expect(await fields(page)).toEqual(EDITED.points.map(({ name }) => name));
      // A section's address is of the page alone, and goes nowhere with it.
      await page.goto(`${previewBase}help?lang=${lang}#elevation-pt`);
      await expect(logo).toHaveAttribute('href', `./plan${query.slice(0, -1)}`);
      await context.close();
    });
// The address says what the device would not: English where Portuguese is
// kept. Without a route no hash says it either, so each step and each reload
// must find it in the address, with whatever else that has.
for (const [size, how] of [
  [PHONE, 'a phone'],
  [COMPUTER, 'a computer'],
] as const)
  test(`English asked for by the address stays through the areas, Back and a reload, with the other parameters, on ${how}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await closeNetwork(page);
    await page.addInitScript(() => localStorage.setItem('language', 'pt-BR'));
    const at = async (area: string, step: string) => {
      await expect(page.locator('html'), step).toHaveAttribute('lang', 'en-US');
      await expect(page, step).toHaveURL(
        ({ pathname, search }) =>
          pathname + search === `/${area}?lang=en-US&ref=locale-test`,
      );
    };
    await page.goto(`${previewBase}plan?lang=en-US&ref=locale-test`);
    await expect(page.locator('html')).not.toHaveAttribute('data-first');
    await at('plan', 'opened');
    await page.reload();
    await expect(page.locator('html')).not.toHaveAttribute('data-first');
    await at('plan', 'reloaded');
    expect(new URL(page.url()).hash).toBe('');
    for (const area of ['settings', 'saved', 'help'] as const) {
      await openArea(page, area);
      await at(area, `to ${area}`);
      // The link of each, for a new tab, says the same.
      await expect(page.locator('#nav-plan')).toHaveAttribute(
        'href',
        /^\/plan\?lang=en-US&ref=locale-test(#|$)/,
      );
      await page.goBack();
      await at(area === 'settings' ? 'plan' : 'settings', `back from ${area}`);
      await page.goForward();
      await at(area, `forward to ${area}`);
      await page.reload();
      await at(area, `reloaded in ${area}`);
      if (area === 'saved') await page.goBack();
    }
    // Help, reloaded, is a page of its own: its links lead back the same way.
    await page.locator('#nav-plan').click();
    await at('plan', 'from Help on its own');
    expect(await page.evaluate(() => localStorage.getItem('language'))).toBe(
      'pt-BR',
    );
  });
test('a route and the other parameters go through the areas and a reload in the language of the address', async ({
  page,
}) => {
  await closeNetwork(page);
  await page.addInitScript(() => localStorage.setItem('language', 'pt-BR'));
  const link = encodeState(EDITED);
  await page.goto(`${previewBase}plan?lang=en-US&ref=locale-test${link}`);
  await taken(page);
  const { hash } = new URL(page.url());
  for (const area of ['saved', 'help', 'plan'] as const) {
    await openArea(page, area);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
    await expect(page).toHaveURL(
      `${previewBase}${area}?lang=en-US&ref=locale-test${hash}`,
    );
    if (area === 'help') await page.goBack();
  }
  // The address and the language are the page's HTML's too; the names are not.
  await taken(page);
  expect(await fields(page)).toEqual(EDITED.points.map(({ name }) => name));
});
test('?lang=en is no other name of en-US: the language kept shows, with the other parameters', async ({
  page,
}) => {
  await closeNetwork(page);
  await page.addInitScript(() => localStorage.setItem('language', 'pt-BR'));
  await page.goto(`${previewBase}plan?lang=en&ref=locale-test`);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page).toHaveURL(
    ({ search }) => search === '?lang=pt-BR&ref=locale-test',
  );
});
test('a language chosen in Settings takes the place of the one the address asked for', async ({
  page,
}) => {
  await closeNetwork(page);
  await page.goto(`${previewBase}settings?ref=locale-test`);
  await page.evaluate(() => localStorage.setItem('language', 'pt-BR'));
  await page.goto(`${previewBase}settings?lang=en-US&ref=locale-test`);
  await setLanguage(page, 'pt-BR');
  await expect(page).toHaveURL(
    ({ search }) => search === '?lang=pt-BR&ref=locale-test',
  );
  await setLanguage(page, 'en-US');
  // The device opens the bare address in it now.
  await expect(page).toHaveURL(({ search }) => search === '?ref=locale-test');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
});
for (const [path, title] of [
  ['', 'h1'],
  ['plan', '#plan-title'],
  ['settings', '#settings-title'],
  ['help', '#help-pt h1'],
])
  test(`the language chosen before the variants is kept and moved to its code at /${path}`, async ({
    page,
  }) => {
    await closeNetwork(page);
    await page.addInitScript(() => {
      if (sessionStorage.getItem('kept')) return;
      sessionStorage.setItem('kept', 'yes');
      localStorage.setItem('language', 'pt');
      localStorage.setItem('distance-units', 'imperial');
    });
    await page.goto(previewBase + path);
    const kept = () =>
      page.evaluate(() =>
        ['language', 'distance-units'].map((key) => localStorage.getItem(key)),
      );
    for (const visit of ['first', 'second']) {
      await expect(page.locator('html'), visit).toHaveAttribute(
        'lang',
        'pt-BR',
      );
      await expect(page.locator(title), visit).toBeVisible();
      // The language never changes the units.
      await expect.poll(kept, visit).toEqual(['pt-BR', 'imperial']);
      await page.reload();
    }
  });
test('a language not there yet opens in English and is not offered', async ({
  page,
}) => {
  await closeNetwork(page);
  const words: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('i18n')) words.push(request.url());
  });
  for (const path of ['help', 'plan']) {
    await page.goto(`${previewBase}${path}?lang=sv-SE`);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
    // A page of text has its own words: it brings none of the app's.
    if (path === 'help') expect(words).toEqual([]);
  }
  await page.goto(`${previewBase}settings`);
  await expect(page.locator('#language option')).toHaveText([
    'English (US)',
    'Português (Brasil)',
    'Español',
    'Français',
    'Deutsch',
    'Italiano',
    'Nederlands',
    '日本語',
    '简体中文',
    '繁體中文',
    'ไทย',
    'Русский',
    '한국어',
    'Bahasa Indonesia',
  ]);
});
test('manifest and icon files resolve at the custom-domain root', async ({
  page,
  request,
}) => {
  await mockBasemap(page);
  await page.goto(`${base}plan`);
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
  expect(manifest.start_url).toBe('/plan');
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
      ...languages.map(
        (language) => `https://nautavo.com/${path}${languageQuery(language)}`,
      ),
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
  await page.goto(base + 'help?lang=pt-BR' + hash);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('#help-pt')).toBeVisible();
  await expect(page.locator('#help-en')).toBeHidden();
  await expect(page).toHaveTitle(/Ajuda/);
  await expect(page.locator('#nav-plan')).toHaveAttribute(
    'href',
    './plan?lang=pt-BR' + hash,
  );
  await expect(page.locator('#nav-plan')).toHaveText('Planejar');
  await page.goto(base + 'help?lang=en-US' + hash);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
  await expect(page.locator('#help-en')).toBeVisible();
  await expect(page.locator('#help-pt')).toBeHidden();
  await expect(page).toHaveTitle(/Route Planning/);
  await expect(page.locator('#nav-plan')).toHaveAttribute(
    'href',
    './plan' + hash,
  );
  expect(new URL(page.url()).hash).toBe(hash);
  // English, the device's language, is the canonical bare URL.
  expect(new URL(page.url()).search).toBe('');
});

test('English pages keep ?lang=en-US only where the device would open the bare URL in Portuguese', async ({
  page,
}) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(page);
  // A route shared in English, opened on a device that prefers Portuguese.
  await page.addInitScript(() => localStorage.setItem('language', 'pt-BR'));
  const hash = encodeState({ ...defaults(), language: 'en' });
  await page.goto(base + hash);
  await expect(page.locator('#language')).toHaveValue('en-US');
  await expect(page.locator('#nav-help')).toHaveAttribute(
    'href',
    /^\.?\/help\?lang=en-US#v2=/,
  );
  await expect(page.locator('#nav-changelog')).toHaveAttribute(
    'href',
    /^\.?\/changelog\?lang=en-US#v2=/,
  );
  // Opened over the planner, so a reload there stays in English.
  await openArea(page, 'help');
  await expect(page).toHaveURL(/\/help\?lang=en-US#v2=/);
  // On its own, not a step within the planner's page.
  await page.goto('about:blank');
  await page.goto(base + 'help?lang=en-US#v2=abc');
  await expect(page.locator('#help-en')).toBeVisible();
  expect(new URL(page.url()).search).toBe('?lang=en-US');
  await expect(
    page.locator('#help-en a[data-page-link][href^="./changelog"]'),
  ).toHaveAttribute('href', './changelog?lang=en-US#v2=abc');
  await expect(page.locator('#nav-plan')).toHaveAttribute(
    'href',
    './plan?lang=en-US#v2=abc',
  );
});

test('a link with a redundant ?lang=en-US opens in English at its section and drops the redundant query', async ({
  page,
}) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await page.goto(`${base}help?lang=en-US&section=elevation#v2=abc`);
  await expect(page.locator('#elevation-en')).toBeInViewport();
  expect(new URL(page.url()).search).toBe('');
  expect(new URL(page.url()).hash).toBe('#v2=abc');
  await expect(
    page.locator('#help-en a[data-page-link][href^="./changelog"]'),
  ).toHaveAttribute('href', './changelog#v2=abc');
  await expect(page.locator('#nav-plan')).toHaveAttribute(
    'href',
    './plan#v2=abc',
  );
});

test('help opens at a linked section and keeps the route hash for the planner', async ({
  page,
}) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await page.goto(`${base}help?lang=pt-BR&section=elevation#v2=abc`);
  await expect(page.locator('#elevation-pt')).toBeInViewport();
  await expect(page.locator('#nav-plan')).toHaveAttribute(
    'href',
    './plan?lang=pt-BR#v2=abc',
  );
});

for (const language of languages)
  test(`the help's index opens each section below the header and keeps the route hash in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
    await page.goto(`${base}help?lang=${language}#v2=abc`);
    const article = page.locator(`#${partId('help', language)}`);
    const links = article.locator('.help-index a');
    const link = links.filter({
      hasText: {
        'en-US': 'Attention',
        'pt-BR': 'Atenção',
        es: 'Atención',
        'fr-FR': 'Vigilance',
        'de-DE': 'Achtung',
        'it-IT': 'Attenzione',
        'nl-NL': 'Let op',
        'ja-JP': '注意',
        'zh-Hans': '注意事项',
        'zh-Hant': '注意事項',
        'th-TH': 'ข้อควรระวัง',
        'ru-RU': 'Внимание',
        'ko-KR': '주의',
        'id-ID': 'Perhatian',
      }[language],
    });
    await expect(link).toHaveAttribute(
      'href',
      `./help${languageQuery(language) || '?'}${isTranslated(language) ? '&' : ''}section=attention#v2=abc`,
    );
    await link.click();
    const section = page.locator(`#${partId('attention', language)}`);
    await expect(section).toBeInViewport();
    // Below the sticky header, not under it.
    const header = (await page.locator('header').boundingBox())!;
    await expect
      .poll(async () => (await section.boundingBox())!.y)
      .toBeGreaterThanOrEqual(header.y + header.height);
    expect(new URL(page.url()).hash).toBe('#v2=abc');
  });

for (const language of languages)
  test(`the help and What's new fit from 320 px to desktop, with a wide font too, in ${language}`, async ({
    page,
  }) => {
    await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
    for (const path of ['help', 'changelog', 'changelog-2026-11']) {
      await page.goto(`${base}${path}?lang=${language}`);
      const article = page.locator(`#${partId(path, language)}`);
      await expect(article).toBeVisible();
      for (const font of ['', 'DejaVu Sans']) {
        await article.evaluate((root, name) => {
          root.style.fontFamily = name;
        }, font);
        for (const width of [320, 360, 390, 430, 1280]) {
          await page.setViewportSize({ width, height: 700 });
          const outside = await article.evaluate((root) =>
            [...root.querySelectorAll('h1, h2, h3, p, li, a')]
              .filter((part) => {
                const { left, right } = part.getBoundingClientRect();
                return (
                  left < 0 ||
                  right > document.documentElement.clientWidth ||
                  (part.localName !== 'a' &&
                    part.scrollWidth > part.clientWidth + 1)
                );
              })
              .map((part) => part.textContent),
          );
          expect(outside, `${path} at ${width} px ${font}`).toEqual([]);
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
            `${path} at ${width} px ${font}`,
          ).toBe(true);
        }
      }
    }
  });

for (const language of languages)
  test(`Navi sits beside Create a route without covering its text, from 200% text on a phone to desktop, in ${language}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
    // 160 and 195 px: phones of 320 and 390 px with the page zoomed to 200%.
    for (const width of [160, 195, 320, 360, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(`${base}help?lang=${language}&section=create`);
      const card = page.locator(`#${partId('help', language)} .help-navi`);
      const art = card.locator('img');
      // Decorative: no name, no tab stop.
      await expect(art).toHaveAttribute('alt', '');
      await expect(art).not.toHaveAttribute('tabindex');
      await expect(card.locator('h3')).toHaveText(
        {
          'en-US': 'Create a route',
          'pt-BR': 'Criar uma rota',
          es: 'Crear una ruta',
          'fr-FR': 'Créer un itinéraire',
          'de-DE': 'Route erstellen',
          'it-IT': 'Creare un percorso',
          'nl-NL': 'Een route maken',
          'ja-JP': 'ルートを作る',
          'zh-Hans': '创建路线',
          'zh-Hant': '建立路線',
          'th-TH': 'สร้างเส้นทาง',
          'ru-RU': 'Создать маршрут',
          'ko-KR': '경로 만들기',
          'id-ID': 'Membuat rute',
        }[language],
      );
      expect(
        await overlapping(page, [
          '.help-navi-hello',
          '.help-navi h3',
          '.help-navi-lead',
          '.help-navi-art',
        ]),
        `${width} px`,
      ).toEqual([]);
      const inside = await card.evaluate((box) => {
        const outer = box.getBoundingClientRect();
        return [...box.querySelectorAll('p, h3, img')].every((e) => {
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
    await page.goto(`${base}help?lang=pt-BR`);
    const art = page.locator('#help-pt .help-navi-art');
    const file = () => art.evaluate((e: HTMLImageElement) => e.src);
    const size = () => art.evaluate((e) => e.getBoundingClientRect().height);
    const still = await file();
    // A production build adds a hash to the names.
    expect(still).toMatch(/navi(-[\w-]{8})?\.webp$/);
    const height = await size();
    await art.scrollIntoViewIfNeeded();
    if (reducedMotion === 'reduce') {
      await page.clock.runFor(4000);
      expect(await file()).toBe(still);
      return;
    }
    await expect.poll(file).toMatch(/navi-wave(-[\w-]{8})?\.avif$/);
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

test("What's new has each language and its metadata and keeps the route for the planner", async ({
  page,
}) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await page.goto(base + 'changelog?lang=pt-BR#v2=abc');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('#changelog-pt')).toBeVisible();
  await expect(page.locator('#changelog-en')).toBeHidden();
  await expect(page).toHaveTitle('Nautavo: Novidades');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://nautavo.com/changelog?lang=pt-BR',
  );
  await expect(page.locator('#nav-plan')).toHaveAttribute(
    'href',
    './plan?lang=pt-BR#v2=abc',
  );
  await page.goto(base + 'changelog?lang=en-US#v2=abc');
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
  // The help link keeps the language and the route, with no redundant ?lang=en-US.
  await expect(
    page.locator('#changelog-en a[data-page-link][href^="./help"]'),
  ).toHaveAttribute('href', './help#v2=abc');
});

test("What's new keeps the language and the route on the way to an earlier month and back", async ({
  page,
}) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await page.goto(base + 'changelog?lang=pt-BR#v2=abc');
  await page
    .locator('#changelog-pt a[href*="changelog-2026-11"]')
    .first()
    .click();
  await expect(page).toHaveURL(base + 'changelog-2026-11?lang=pt-BR#v2=abc');
  await expect(page.locator('#changelog-2026-11-pt')).toBeVisible();
  await expect(page.locator('#changelog-2026-11-en')).toBeHidden();
  await expect(page).toHaveTitle('Nautavo: Novidades de novembro de 2026');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://nautavo.com/changelog-2026-11?lang=pt-BR',
  );
  await page.locator('#changelog-2026-11-pt a[href^="./changelog?"]').click();
  await expect(page).toHaveURL(base + 'changelog?lang=pt-BR#v2=abc');
  await expect(page.locator('#changelog-pt')).toBeVisible();
});

test("the main navigation's More and the help page link to What's new in the chosen language", async ({
  page,
}) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await page.goto(`${base}plan`);
  await setLanguage(page, 'pt-BR');
  const link = page.locator('#more-changelog');
  await expect(link).toHaveText('Novidades');
  await expect(link).toHaveAttribute('href', /^\.?\/changelog\?lang=pt-BR#/);
  await page.goto(base + 'help?lang=pt-BR#v2=abc');
  await expect(
    page.locator('#help-pt a[data-page-link][href^="./changelog"]'),
  ).toHaveAttribute('href', './changelog?lang=pt-BR#v2=abc');
});

for (const [path, id, title] of [
  ['komoot-alternative', 'komoot', 'Nautavo: Alternativa ao Komoot'],
  ['compare-route-planners', 'compare', 'Nautavo: Comparativo'],
  ['create-a-gpx-file', 'gpx', 'Nautavo: Como criar um arquivo GPX'],
  ['plan-a-cycling-route', 'cycling', 'Nautavo: Como planejar uma rota'],
  ['privacy', 'privacy', 'Nautavo: Privacidade'],
  ['terms', 'terms', 'Nautavo: Termos de uso'],
] as const)
  test(`${path} has every language, keeps the route and fits a 320 px phone`, async ({
    page,
  }) => {
    await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${base}${path}?lang=pt-BR#v2=abc`);
    await expect(page.locator(`#${id}-pt`)).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(`^${title}`));
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      `https://nautavo.com/${path}?lang=pt-BR`,
    );
    for (const language of languages) {
      await page.goto('about:blank');
      await page.goto(`${base}${path}?lang=${language}#v2=abc`);
      const article = page.locator(`#${partId(id, language)}`);
      await expect(article).toBeVisible();
      await expect(page.locator('article:visible')).toHaveCount(1);
      // Links between the pages keep the language and the route; English,
      // the device's language, is the bare URL.
      const query = languageQuery(language).replace('?', '\\?');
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
