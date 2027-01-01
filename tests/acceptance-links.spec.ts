import { test, expect, type Page } from '@playwright/test';
import { languages, partId, translatedLanguages } from '../src/languages';
import { TEXT_TIMEOUT } from '../src/page-text';
import { decodeState } from '../src/core';
import { NOINDEX, SECURITY_HEADERS } from '../src/security-headers';
import {
  closeNetwork,
  exportAs,
  gpxPoints,
  openArea,
  previewBase,
  requestsTo,
  routeReady,
  ROUTERS,
  separatePages,
} from './app-helpers';
import { fields } from './kept-route';
import { readFile } from 'node:fs/promises';

// Acceptance (docs/TESTING.md): the addresses people already have, which
// every version keeps answering as they are here. They run on a build without
// accounts and, with `npm run test:worker`, on the site as it is published.
// What other specs prove is not repeated: .html pages and trailing
// slashes (offline.spec.ts), the page not found itself (not-found.spec.ts),
// ?lang= on each page (metadata.spec.ts) and each area opened at its address
// (areas.spec.ts).

/** A made-up route, as each version of the format first wrote its link. */
const LINKS = {
  // By the last version before #v2=, with the units and speed of the time.
  v1: '#v1=eyJ2ZXJzaW9uIjoxLCJ1bml0cyI6Im1ldHJpYyIsInBvaW50cyI6W3sibmFtZSI6Ik1pcmFudGUgZG8gRmFyb2wiLCJjb29yZCI6Wy0yMi45MywtNDMuMjRdfSx7Im5hbWUiOiJDYWbDqSBkYSBTZXJyYSIsImNvb3JkIjpbLTIyLjk0MSwtNDMuMjA1XX0seyJuYW1lIjoiUHJhaWEgQ29tcHJpZGEiLCJjb29yZCI6Wy0yMi45NywtNDMuMTldfV0sInByZWZlciI6dHJ1ZSwibmFtZSI6IlZvbHRhIGRhcyBUcsOqcyBQcmFpYXMiLCJvc3JtIjoiaHR0cHM6Ly9yb3V0ZXIucHJvamVjdC1vc3JtLm9yZyIsInZhbGhhbGxhIjoiaHR0cHM6Ly92YWxoYWxsYTEub3BlbnN0cmVldG1hcC5kZSIsIm5vbWluYXRpbSI6Imh0dHBzOi8vbm9taW5hdGltLm9wZW5zdHJlZXRtYXAub3JnIiwiYXZlcmFnZVNwZWVkS21oIjo2MH0',
  // By the first version that wrote #v2= (#10), with the same.
  v2: '#v2=NcxNCsIwEEDhqwyznpYkjUrXBXeCoLgJWQykQqA1Muml9Bq9WP_333vOObxF4c_QQkhwZUkdUmFMWVdU2Ko01pPDht_jDwLDoxXhHVi9CXVayF04MjSp_0oMB7msQtfekyZ8pW7g-ZLhKeM_w5pkJOyRFJ2VnwA',
} as const;
const ROUTE = {
  name: 'Volta das Três Praias',
  points: [
    { name: 'Mirante do Farol', coord: [-22.93, -43.24] },
    { name: 'Café da Serra', coord: [-22.941, -43.205] },
    { name: 'Praia Comprida', coord: [-22.97, -43.19] },
  ],
};

test('every page answers 200 at its address, and /404 still does', async ({
  request,
}) => {
  for (const path of [
    '',
    'plan',
    'saved',
    'account',
    'settings',
    ...separatePages,
    // The page not found at its own address: kept as it is (2026-12-22).
    '404',
  ]) {
    const response = await request.get(previewBase + path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    expect(response.headers()['content-type'], path).toMatch(/^text\/html/);
  }
});

test('the addresses beside a page lead to it with their query', async ({
  request,
}) => {
  for (const [from, status, to] of [
    ['index.html', 307, ''],
    ['index.html?lang=pt-BR', 307, '?lang=pt-BR'],
    ['plan/', 307, 'plan'],
    ['saved/?lang=pt-BR', 307, 'saved?lang=pt-BR'],
    ['account/', 307, 'account'],
    ['settings/', 307, 'settings'],
    ['help/?lang=pt-BR', 307, 'help?lang=pt-BR'],
    [
      'help.html?lang=pt-BR&section=elevation',
      307,
      'help?lang=pt-BR&section=elevation',
    ],
    ['404.html', 307, '404'],
  ] as const) {
    const response = await request.get(previewBase + from, { maxRedirects: 0 });
    expect(response.status(), from).toBe(status);
    expect(new URL(response.headers().location, previewBase).href, from).toBe(
      previewBase + to,
    );
  }
});

test('an unknown address is a real 404, never the app or a page of its own', async ({
  request,
}) => {
  for (const path of [
    'nope',
    'nope?lang=pt-BR',
    'plan/extra',
    'saved/x',
    'help/elevation',
    'Help',
    'PLAN',
    'a/b/c',
  ]) {
    const response = await request.get(previewBase + path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(404);
    expect(await response.text(), path).toContain('id="not-found-en"');
    const headers = response.headers();
    for (const [name, value] of Object.entries({
      ...SECURITY_HEADERS,
      ...NOINDEX,
      'Cache-Control': 'no-store',
    }))
      expect(headers[name.toLowerCase()], `${path} ${name}`).toBe(value);
  }
});

test('a missing file or .html page is a plain or a real 404', async ({
  request,
}) => {
  for (const path of ['saved.html', 'unknown.html']) {
    const response = await request.get(previewBase + path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(404);
    expect(await response.text(), path).toContain('id="not-found-en"');
  }
  for (const path of [
    'assets/missing.js',
    'favicon.ico',
    'plan.htm',
    'api/nope',
  ]) {
    const response = await request.get(previewBase + path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(404);
    expect(response.headers()['content-type'], path).toMatch(/^text\/plain/);
    expect(await response.text(), path).toBe('Not found');
  }
});

test('a route link at an unknown address opens no route and asks no router', async ({
  page,
}) => {
  await closeNetwork(page);
  const asked = requestsTo(page, ROUTERS);
  const address = `${previewBase}saved/x?lang=pt-BR${LINKS.v2}`;
  const response = await page.goto(address);
  expect(response!.status()).toBe(404);
  await expect(page.locator('#not-found-pt h1')).toBeVisible();
  await expect(page.locator('#map')).toHaveCount(0);
  expect(new URL(page.url()).pathname).toBe('/saved/x');
  expect(asked).toEqual([]);
});

for (const version of ['v1', 'v2'] as const)
  test(`a #${version}= link as first written opens its route at every address it may point to`, async ({
    page,
  }) => {
    // Seven openings of the app.
    test.setTimeout(90_000);
    await closeNetwork(page);
    const asked = requestsTo(page, ROUTERS);
    for (const [address, area, language] of [
      ['', 'plan', 'en-US'],
      ['?lang=pt-BR', 'plan', 'pt-BR'],
      ['index.html?lang=pt-BR', 'plan', 'pt-BR'],
      ['plan?lang=en-US', 'plan', 'en-US'],
      ['saved?lang=pt-BR', 'saved', 'pt-BR'],
      ['settings', 'settings', 'en-US'],
      // This build has no accounts, where the area is Plan.
      ['account?lang=pt-BR', 'plan', 'pt-BR'],
    ] as const) {
      asked.length = 0;
      await page.goto('about:blank');
      await page.goto(previewBase + address + LINKS[version]);
      await expect(page.locator('body')).toHaveAttribute('data-area', area);
      await expect(page.locator('html')).toHaveAttribute(
        'lang',
        language === 'pt-BR' ? 'pt-BR' : 'en-US',
      );
      await routeReady(page);
      // The address of the area, with the route in today's format.
      const { pathname, search, hash } = new URL(page.url());
      expect([pathname, search], address).toEqual([
        `/${area}`,
        language === 'pt-BR' ? '?lang=pt-BR' : '',
      ]);
      expect(hash, address).toMatch(/^#v2=/);
      expect(decodeState(hash), address).toMatchObject(ROUTE);
      // A link holds the points alone: the router gave the road, which here
      // goes straight through them, in their order.
      expect(asked.length, address).toBeGreaterThan(0);
      await openArea(page, 'plan');
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        exportAs(page, 'download'),
      ]);
      expect(download.suggestedFilename()).toBe('volta-das-tres-praias.gpx');
      const track = gpxPoints(await readFile(await download.path(), 'utf8'));
      // Each leg starts where the one before it ends.
      expect(
        track.filter((point, i) => String(point) !== String(track[i - 1])),
        address,
      ).toEqual(ROUTE.points.map((point) => point.coord));
    }
  });

/** Every section of Help a link may name (`?section=`): the 26 of 2026-12-22,
 * then the ones added since. */
const SECTIONS = [
  'create',
  'layers',
  'touch',
  'map',
  'main-roads',
  'saved',
  'account',
  'gpx',
  'image',
  'print',
  'weather',
  'elevation',
  'surface',
  'crossings',
  'shoulder',
  'attention',
  'navigate',
  'travel',
  'activities',
  'daylight',
  'time',
  'units',
  'lock',
  'settings',
  'privacy',
  'import',
  'start',
  'tasks',
  'analyses',
  'controls',
  'about',
  'credits',
];
/** Earlier names of sections, which links may still give. */
const EARLIER_SECTIONS = ['open-source'];
for (const language of ['en-US', 'pt-BR'] as const)
  test(`?section= opens Help at each of its sections and keeps the route for the planner, in ${language}`, async ({
    page,
  }) => {
    await closeNetwork(page);
    const query = language === 'pt-BR' ? '?lang=pt-BR' : '';
    /** Opens `address` and waits for `section` at the top, below the header. */
    const opens = async (address: string, section: string) => {
      await page.goto(previewBase + address + LINKS.v2);
      const heading = page.locator(`#${partId(section, language)}`);
      await expect(heading, address).toBeInViewport();
      const { pathname, search, hash } = new URL(page.url());
      expect([pathname, search, hash], address).toEqual([
        '/help',
        query,
        LINKS.v2,
      ]);
      const [top, header] = await Promise.all([
        heading.evaluate((e) => e.getBoundingClientRect().top),
        page
          .locator('header')
          .evaluate((e) => e.getBoundingClientRect().bottom),
      ]);
      expect(top, address).toBeGreaterThanOrEqual(header - 1);
    };
    for (const section of [...SECTIONS, ...EARLIER_SECTIONS])
      await opens(`help?lang=${language}&section=${section}`, section);
    // Through a redirect, which the browser follows with the route.
    await opens(`help.html?lang=${language}&section=attention`, 'attention');
    await expect(page.locator('#nav-plan')).toHaveAttribute(
      'href',
      `./plan${query}${LINKS.v2}`,
    );
    // An unknown one opens Help at its top.
    await page.goto(`${previewBase}help?lang=${language}&section=no-such`);
    await expect(
      page.locator(`#${partId('help', language)} h1`),
    ).toBeInViewport();
  });

test("without JavaScript, What's new leads to its earlier months and back, all of it readable", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await closeNetwork(page);
  await page.goto(`${previewBase}changelog`);
  await page
    .locator('#changelog-en a[href="./changelog-2026-11"]')
    .last()
    .click();
  await expect(page).toHaveURL(`${previewBase}changelog-2026-11`);
  const first = page.locator(
    '#changelog-2026-11-en [data-release="2026-11-11"] li',
  );
  await expect(first.last()).toBeVisible();
  await page.locator('#changelog-2026-11-en a[href="./changelog"]').click();
  await expect(page).toHaveURL(`${previewBase}changelog`);
  await context.close();
});

/** Holds the `files` the page asks for back until the function it gives runs. */
async function hold(page: Page, files: RegExp) {
  let release!: () => void;
  const held = new Promise<void>((done) => (release = done));
  await page.route(files, async (route) => {
    await held;
    await route.continue();
  });
  return release;
}
/** Waits for `id` to show at the top, below the header. */
async function opensBelowHeader(page: Page, id: string) {
  const part = page.locator(`#${id}`);
  await expect(part).toBeInViewport();
  const header = (await page.locator('header').boundingBox())!;
  await expect
    .poll(async () => (await part.boundingBox())!.y)
    .toBeGreaterThanOrEqual(header.y + header.height - 1);
}
for (const language of ['en-US', 'pt-BR'] as const) {
  const query = language === 'pt-BR' ? '?lang=pt-BR' : '';

  test(`an anchor of a page opens that part in the page's language and is no route, in ${language}`, async ({
    page,
  }) => {
    await closeNetwork(page);
    for (const [path, part] of [
      ['help', 'import'],
      ['help', 'tasks'],
      ['help', 'help'],
      ['privacy', 'account'],
      ['changelog-2026-11', 'changelog-2026-11'],
    ])
      for (const written of ['en', 'pt']) {
        await page.goto('about:blank');
        await page.goto(
          `${previewBase}${path}?lang=${language}#${part}-${written}`,
        );
        await expect(page).toHaveURL(`${previewBase}${path}${query}`);
        await opensBelowHeader(
          page,
          part === path
            ? `${partId(part, language)} h1`
            : partId(part, language),
        );
        await expect(page.locator('#nav-plan')).toHaveAttribute(
          'href',
          `./plan${query}`,
        );
      }
    // Typed on the page already open, too.
    await page.goto(`${previewBase}help?lang=${language}`);
    await page.evaluate(() => (location.hash = '#gpx-en'));
    await expect(page).toHaveURL(`${previewBase}help${query}`);
    await opensBelowHeader(page, partId('gpx', language));
    // The way back is Plan with no route, not a broken one.
    await page.locator('#nav-plan').click();
    await expect(page).toHaveURL(`${previewBase}plan${query}`);
    // Anything else in the hash stays as it is.
    for (const hash of [LINKS.v2, LINKS.v1, '#no-such-en']) {
      await page.goto(`${previewBase}help?lang=${language}${hash}`);
      await expect(page.locator('#nav-plan')).toHaveAttribute(
        'href',
        `./plan${query}${hash}`,
      );
      expect(new URL(page.url()).hash).toBe(hash);
    }
  });
}

/** The scripts of a page of text but the first, which its HTML waits for. */
const LATER_SCRIPTS = /\/assets\/(?!text-first-)[^/]+\.js$/;
// In any other language the text comes with the script (below).
test('the index of Help tapped before the script runs opens the section, in English', async ({
  page,
}) => {
  await closeNetwork(page);
  const run = await hold(page, LATER_SCRIPTS);
  const address = `${previewBase}help?lang=en-US`;
  await page.goto(address + LINKS.v2, { waitUntil: 'commit' });
  await page.locator('#help-en .help-index [data-section=import]').click();
  await expect(page).toHaveURL(`${address}#import-en`);
  run();
  await expect(page).toHaveURL(`${previewBase}help`);
  await opensBelowHeader(page, 'import-en');
  const plan = page.locator('#nav-plan');
  await expect(plan).toHaveAttribute('href', './plan');
  // Back returns to the page as it was opened, with its route.
  await page.goBack();
  await expect(plan).toHaveAttribute('href', `./plan${LINKS.v2}`);
  expect(new URL(page.url()).hash).toBe(LINKS.v2);
});

for (const { move, how } of [
  { move: 'stayed', how: 'who stayed at the section' },
  { move: 'scrolled', how: 'who scrolled on' },
  { move: 'tapped', how: 'who tapped another section' },
  { move: 'top', how: 'who went back to the top' },
] as const)
  test(`Help that finishes loading late, after an early tap, does not move a reader ${how}`, async ({
    page,
  }) => {
    await closeNetwork(page);
    const run = await hold(page, LATER_SCRIPTS);
    // Her wave too: once it comes in the picture's place, nothing holds the
    // end of the loading.
    const finish = await hold(page, /\/navi[\w-]*\.(webp|avif)$/);
    await page.goto(`${previewBase}help`, { waitUntil: 'commit' });
    const index = page.locator('#help-en .help-index');
    await index.locator('[data-section=import]').click();
    await expect(page).toHaveURL(`${previewBase}help#import-en`);
    run();
    await expect(page).toHaveURL(`${previewBase}help`);
    await opensBelowHeader(page, 'import-en');
    const place = () => page.evaluate(() => scrollY);
    const opened = await place();
    if (move === 'scrolled') {
      await page.mouse.move(400, 300);
      await page.mouse.wheel(0, 3000);
      await expect.poll(place).toBe(opened + 3000);
    } else if (move !== 'stayed') {
      await page.keyboard.press('Home');
      await expect.poll(place).toBe(0);
    }
    if (move === 'tapped') {
      await index.locator('[data-section=print]').click();
      await opensBelowHeader(page, 'print-en');
    }
    const before = await place();
    expect(await page.evaluate(() => document.readyState)).toBe('interactive');
    finish();
    await page.waitForLoadState('load');
    // Two frames on, whatever loading moved has moved.
    await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        ),
    );
    expect(await place()).toBe(before);
  });

test('without JavaScript, the index of Help opens each section', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await closeNetwork(page);
  await page.goto(`${previewBase}help`);
  for (const section of ['create', 'import', 'account', 'about']) {
    await page
      .locator(`#help-en .help-index [data-section=${section}]`)
      .click();
    await expect(page.locator(`#${section}-en`)).toBeInViewport();
    await page.goBack();
  }
  await context.close();
});

/** Waits for the article of `id` to be the only one shown. */
async function showsAlone(page: Page, id: string) {
  await expect(page.locator('article:visible')).toHaveCount(1);
  await expect(page.locator('article:visible')).toHaveAttribute('id', id);
}
for (const path of separatePages)
  test(`without JavaScript, ${path} reads whole in English, and the address of another language says there how to read it`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await closeNetwork(page);
    // A static page cannot read ?lang=: English.
    await page.goto(`${previewBase}${path}?lang=pt-BR`);
    const english = (await page.locator('article:visible').getAttribute('id'))!;
    const name = english.replace(/-en$/, '');
    expect(english).toBe(partId(name, 'en-US'));
    const parts = page.locator(`#${english}`).locator('h1, h2, h3, p, li');
    expect(await parts.count()).toBeGreaterThan(5);
    expect(await parts.count()).toBe(
      await parts.and(page.locator(':visible')).count(),
    );
    for (const width of [320, 360, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 700 });
      for (const language of languages) {
        const id = partId(name, language);
        await page.goto('about:blank');
        await page.goto(`${previewBase}${path}#${id}`);
        const at = `${language} at ${width} px`;
        await showsAlone(page, id);
        const title = page.locator(`#${id} h1`);
        await expect(title, at).toBeInViewport({ ratio: 1 });
        const header = (await page.locator('header').boundingBox())!;
        expect((await title.boundingBox())!.y, at).toBeGreaterThanOrEqual(
          header.y + header.height - 1,
        );
        // Nothing is wider than the screen.
        const text = (await page.locator(`#${id}`).boundingBox())!;
        expect(text.x + text.width, at).toBeLessThanOrEqual(width);
        if (language === 'en-US') continue;
        await expect(page.locator(`#${id} p`)).toContainText('JavaScript');
        await page.emulateMedia({ media: 'print' });
        await showsAlone(page, id);
        await page.emulateMedia({ media: null });
      }
    }
    await context.close();
  });

test('without JavaScript, every part of Help opens from its index and by its address, in English', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await closeNetwork(page);
  await page.goto(`${previewBase}help#help-en`);
  const links = page.locator('#help-en .help-index a');
  const hashes = await links.evaluateAll((all) =>
    all.map((link) => link.getAttribute('href')!),
  );
  expect(hashes).toHaveLength(SECTIONS.length);
  for (const [i, hash] of hashes.entries()) {
    await links.nth(i).click();
    expect(new URL(page.url()).hash).toBe(hash);
    await showsAlone(page, 'help-en');
    await opensBelowHeader(page, hash.slice(1));
    await page.goBack();
    await showsAlone(page, 'help-en');
  }
  for (const section of SECTIONS) {
    await page.goto('about:blank');
    await page.goto(`${previewBase}help#${partId(section, 'en-US')}`);
    await showsAlone(page, 'help-en');
    await opensBelowHeader(page, partId(section, 'en-US'));
  }
  await context.close();
});

/** The files of the pages' texts in the other languages. */
const TEXT_FILES = /\/assets\/text-(?!first-)/;
for (const language of translatedLanguages)
  test(`the pages of text wait for the text of the page's language, and load no other, in ${language}`, async ({
    page,
  }) => {
    await closeNetwork(page);
    const asked: string[] = [];
    page.on('request', (request) => {
      if (TEXT_FILES.test(request.url()))
        asked.push(new URL(request.url()).pathname);
    });
    for (const path of separatePages) {
      const run = await hold(page, TEXT_FILES);
      asked.length = 0;
      await page.goto(`${previewBase}${path}?lang=${language}${LINKS.v2}`, {
        waitUntil: 'commit',
      });
      // Neither the English text nor an empty page said to be read.
      await expect(page.locator('html')).toHaveAttribute('data-text', language);
      await expect(page.locator('header .brand')).toBeVisible();
      await expect(page.locator('main')).toBeHidden();
      // The one control in sight keeps the language and the route.
      await expect(page.locator('header .brand')).toHaveAttribute(
        'href',
        `./plan?lang=${language}${LINKS.v2}`,
      );
      run();
      await expect(page.locator('html')).not.toHaveAttribute('data-text');
      await expect(page.locator('article')).toHaveCount(1);
      await expect(page.locator('article')).toHaveAttribute('lang', language);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      expect(asked, path).toEqual([
        expect.stringContaining(`/text-${path}-${language}-`),
      ]);
    }
    asked.length = 0;
    for (const path of separatePages) {
      await page.goto(`${previewBase}${path}?lang=en-US`);
      await expect(page.locator('article:visible')).toHaveAttribute(
        'lang',
        'en-US',
      );
    }
    expect(asked).toEqual([]);
  });

test('a page whose text in another language does not come reads in English and says so, and keeps its links in that language', async ({
  page,
}) => {
  await closeNetwork(page);
  await page.route(TEXT_FILES, (route) => route.abort());
  for (const path of ['help', 'terms', '']) {
    await page.goto(`${previewBase}${path}?lang=pt-BR`);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
    await expect(page.locator('h1:visible')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `https://nautavo.com/${path}`,
    );
    expect(new URL(page.url()).search).toBe('?lang=pt-BR');
    await expect(
      page.locator(path ? 'header .brand' : 'header .primary'),
    ).toHaveAttribute('href', /plan\?lang=pt-BR$/);
  }
});

test('a page whose text stalls shows its English text at its limit, and stays with it', async ({
  page,
}) => {
  await closeNetwork(page);
  await page.clock.install();
  for (const path of ['help', '']) {
    const run = await hold(page, TEXT_FILES);
    await page.goto(`${previewBase}${path}?lang=es`, { waitUntil: 'commit' });
    // Its own script ran, and waits for the text, all that is missing.
    await expect(
      page.locator(path ? 'header .brand' : 'header .primary'),
    ).toHaveAttribute('href', /plan\?lang=es$/);
    await expect(page.locator('html')).toHaveAttribute('data-text', 'es');
    await expect(page.locator('main')).toBeHidden();
    // The clock goes on by itself too, so the test keeps well off the limit.
    await page.clock.runFor(TEXT_TIMEOUT / 2);
    await expect(page.locator('html')).toHaveAttribute('data-text', 'es');
    await page.clock.runFor(TEXT_TIMEOUT);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
    await expect(page.locator('h1:visible')).toHaveCount(1);
    run();
    await page.waitForLoadState('load');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
    await expect(page.locator('h1:visible')).toHaveCount(1);
  }
});

test('a page whose script does not come shows its English text once it has loaded', async ({
  page,
}) => {
  await closeNetwork(page);
  await page.route(/\/assets\/(help|home)-/, (route) => route.abort());
  for (const path of ['help', '']) {
    await page.goto(`${previewBase}${path}?lang=pt-BR`);
    await expect(page.locator('h1:visible')).toHaveCount(1);
  }
});

for (const language of translatedLanguages)
  test(`the addresses of the parts of Help and of the pages open in ${language}, and their hash gives way to the route`, async ({
    page,
  }) => {
    await closeNetwork(page);
    for (const section of SECTIONS) {
      await page.goto('about:blank');
      await page.goto(
        `${previewBase}help?lang=${language}#${partId(section, language)}`,
      );
      await showsAlone(page, partId('help', language));
      await opensBelowHeader(page, partId(section, language));
      expect(new URL(page.url()).hash).toBe('');
    }
    for (const path of ['help', 'changelog', 'changelog-2026-11']) {
      const id = partId(path, language);
      await page.goto(`${previewBase}${path}?lang=${language}#${id}`);
      await showsAlone(page, id);
      expect(new URL(page.url()).hash).toBe('');
      await page.goto('about:blank');
      await page.goto(`${previewBase}${path}?lang=${language}${LINKS.v2}`);
      await showsAlone(page, id);
      // The first stop of the keyboard is the logo.
      await page.keyboard.press('Tab');
      expect(
        await page.evaluate(() => !!document.activeElement?.closest('header')),
      ).toBe(true);
      for (const link of await page.locator(`#${id} a[data-page-link]`).all())
        await expect(link).toHaveAttribute(
          'href',
          new RegExp(`^\\./[a-z\\d-]+\\?lang=${language}${LINKS.v2}$`),
        );
    }
  });

for (const [version, hash] of Object.entries(LINKS))
  test(`the logo of a page of text opens the route of a ${version} link in its address`, async ({
    page,
  }) => {
    await closeNetwork(page);
    for (const path of separatePages) {
      await page.goto(`${previewBase}${path}?lang=pt-BR${hash}`);
      await expect(page.locator('header .brand'), path).toHaveAttribute(
        'href',
        `./plan?lang=pt-BR${hash}`,
      );
    }
    await page.locator('header .brand').click();
    await routeReady(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    expect(await fields(page)).toEqual(ROUTE.points.map(({ name }) => name));
  });

test('every public page reads without JavaScript, in English whatever its ?lang=', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await closeNetwork(page);
  for (const path of separatePages)
    for (const query of ['', '?lang=pt-BR']) {
      await page.goto(previewBase + path + query);
      const article = page.locator('article:visible');
      await expect(article, path + query).toHaveCount(1);
      await expect(article).toHaveAttribute('id', /-en$/);
      await expect(article.locator('h1')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
    }
  // The app says what it needs and links to Help.
  await page.goto(`${previewBase}plan`);
  await expect(page.locator('noscript')).toBeVisible();
  await expect(page.locator('noscript a')).toHaveAttribute('href', './help');
  await context.close();
});
