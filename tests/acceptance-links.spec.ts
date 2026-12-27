import { test, expect, type Page } from '@playwright/test';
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

test('the root and the addresses beside a page lead to it with their query', async ({
  request,
}) => {
  for (const [from, status, to] of [
    ['', 302, 'plan'],
    ['?lang=pt', 302, 'plan?lang=pt'],
    ['index.html', 302, 'plan'],
    ['index.html?lang=pt', 302, 'plan?lang=pt'],
    ['plan/', 307, 'plan'],
    ['saved/?lang=pt', 307, 'saved?lang=pt'],
    ['account/', 307, 'account'],
    ['settings/', 307, 'settings'],
    ['help/?lang=pt', 307, 'help?lang=pt'],
    [
      'help.html?lang=pt&section=elevation',
      307,
      'help?lang=pt&section=elevation',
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
    'nope?lang=pt',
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
  const address = `${previewBase}saved/x?lang=pt${LINKS.v2}`;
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
      ['', 'plan', 'en'],
      ['?lang=pt', 'plan', 'pt'],
      ['index.html?lang=pt', 'plan', 'pt'],
      ['plan?lang=en', 'plan', 'en'],
      ['saved?lang=pt', 'saved', 'pt'],
      ['settings', 'settings', 'en'],
      // This build has no accounts, where the area is Plan.
      ['account?lang=pt', 'plan', 'pt'],
    ] as const) {
      asked.length = 0;
      await page.goto('about:blank');
      await page.goto(previewBase + address + LINKS[version]);
      await expect(page.locator('body')).toHaveAttribute('data-area', area);
      await expect(page.locator('html')).toHaveAttribute(
        'lang',
        language === 'pt' ? 'pt-BR' : 'en',
      );
      await routeReady(page);
      // The address of the area, with the route in today's format.
      const { pathname, search, hash } = new URL(page.url());
      expect([pathname, search], address).toEqual([
        `/${area}`,
        language === 'pt' ? '?lang=pt' : '',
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
  'open-source',
  'import',
  'start',
  'tasks',
  'analyses',
  'controls',
  'about',
];
for (const language of ['en', 'pt'] as const)
  test(`?section= opens Help at each of its sections and keeps the route for the planner, in ${language}`, async ({
    page,
  }) => {
    await closeNetwork(page);
    const query = language === 'pt' ? '?lang=pt' : '';
    /** Opens `address` and waits for `section` at the top, below the header. */
    const opens = async (address: string, section: string) => {
      await page.goto(previewBase + address + LINKS.v2);
      const heading = page.locator(`#${section}-${language}`);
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
    for (const section of SECTIONS)
      await opens(`help?lang=${language}&section=${section}`, section);
    // Through a redirect, which the browser follows with the route.
    await opens(`help.html?lang=${language}&section=attention`, 'attention');
    await expect(page.locator('#nav-plan')).toHaveAttribute(
      'href',
      `./plan${query}${LINKS.v2}`,
    );
    // An unknown one opens Help at its top.
    await page.goto(`${previewBase}help?lang=${language}&section=no-such`);
    await expect(page.locator(`#help-${language} h1`)).toBeInViewport();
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
for (const language of ['en', 'pt'] as const) {
  const query = language === 'pt' ? '?lang=pt' : '';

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
          part === path ? `${part}-${language} h1` : `${part}-${language}`,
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
    await opensBelowHeader(page, `gpx-${language}`);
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

  test(`the index of Help tapped before the script runs opens the section in the page's language, in ${language}`, async ({
    page,
  }) => {
    await closeNetwork(page);
    const run = await hold(page, /\.js(\?|$)/);
    const address = `${previewBase}help?lang=${language}`;
    await page.goto(address + LINKS.v2, { waitUntil: 'commit' });
    await page.locator('#help-en .help-index [data-section=import]').click();
    await expect(page).toHaveURL(`${address}#import-en`);
    run();
    await expect(page).toHaveURL(`${previewBase}help${query}`);
    await opensBelowHeader(page, `import-${language}`);
    const plan = page.locator('#nav-plan');
    await expect(plan).toHaveAttribute('href', `./plan${query}`);
    // Back returns to the page as it was opened, with its route.
    await page.goBack();
    await expect(plan).toHaveAttribute('href', `./plan${query}${LINKS.v2}`);
    expect(new URL(page.url()).hash).toBe(LINKS.v2);
  });
}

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
    const run = await hold(page, /\.js(\?|$)/);
    const finish = await hold(page, /\/navi[\w-]*\.webp$/);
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

/** The pages that read in both languages without JavaScript. */
const BOTH = separatePages.filter((path) => /^(help|changelog.*)$/.test(path));
const linkTo = { en: 'English', pt: 'Português' };
/** Waits for the article of `id` to be the only one shown. */
async function showsAlone(page: Page, id: string) {
  await expect(page.locator('article:visible')).toHaveCount(1);
  await expect(page.locator('article:visible')).toHaveAttribute('id', id);
}
for (const path of BOTH)
  test(`without JavaScript, ${path} reads whole in Portuguese and in English, one at a time`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await closeNetwork(page);
    // A static page cannot read ?lang=: English, with the way to Portuguese.
    await page.goto(`${previewBase}${path}?lang=pt`);
    await showsAlone(page, `${path}-en`);
    const links = page.locator('.language-links a:visible');
    for (const [language, other] of [
      ['pt', 'en'],
      ['en', 'pt'],
    ] as const) {
      await expect(links).toHaveText([linkTo[language]]);
      await links.click();
      await showsAlone(page, `${path}-${language}`);
      const article = page.locator(`#${path}-${language}`);
      await expect(article.locator('h1')).toBeInViewport();
      await expect(links).toHaveText([linkTo[other]]);
      await expect(links).toBeInViewport();
      // On paper, only the text: the link would be its first line.
      await page.emulateMedia({ media: 'print' });
      await showsAlone(page, `${path}-${language}`);
      await expect(links).toHaveCount(0);
      await page.emulateMedia({ media: null });
      const parts = article.locator('h1, h2, h3, p, li');
      expect(await parts.count()).toBe(
        await parts.and(page.locator(':visible')).count(),
      );
    }
    await page.goBack();
    await showsAlone(page, `${path}-pt`);
    await page.goBack();
    await showsAlone(page, `${path}-en`);
    for (const width of [320, 360, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 700 });
      for (const language of ['en', 'pt'] as const) {
        await page.goto('about:blank');
        await page.goto(`${previewBase}${path}#${path}-${language}`);
        await showsAlone(page, `${path}-${language}`);
        const box = (await links.boundingBox())!;
        const header = (await page.locator('header').boundingBox())!;
        const at = `${language} at ${width} px`;
        expect(Math.min(box.width, box.height), at).toBeGreaterThanOrEqual(44);
        expect(box.x + box.width, at).toBeLessThanOrEqual(width);
        expect(box.y, at).toBeGreaterThanOrEqual(header.y + header.height - 1);
        // Nothing is wider than the screen.
        const text = (await page
          .locator(`#${path}-${language}`)
          .boundingBox())!;
        expect(text.x + text.width, at).toBeLessThanOrEqual(width);
      }
    }
    await context.close();
  });

for (const language of ['en', 'pt'] as const)
  test(`without JavaScript, every part of Help opens from its index and by its address, in ${language}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await closeNetwork(page);
    await page.goto(`${previewBase}help#help-${language}`);
    const links = page.locator(`#help-${language} .help-index a`);
    const hashes = await links.evaluateAll((all) =>
      all.map((link) => link.getAttribute('href')!),
    );
    expect(hashes).toHaveLength(SECTIONS.length);
    for (const [i, hash] of hashes.entries()) {
      await links.nth(i).click();
      expect(new URL(page.url()).hash).toBe(hash);
      await showsAlone(page, `help-${language}`);
      await opensBelowHeader(page, hash.slice(1));
      await page.goBack();
      await showsAlone(page, `help-${language}`);
    }
    for (const section of SECTIONS) {
      await page.goto('about:blank');
      await page.goto(`${previewBase}help#${section}-${language}`);
      await showsAlone(page, `help-${language}`);
      await opensBelowHeader(page, `${section}-${language}`);
    }
    await context.close();
  });

test("without JavaScript, What's new, its months and Help lead to one another in Portuguese", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await closeNetwork(page);
  const follow = async (from: string, to: string, nth = 0) => {
    await page.locator(`#${from}-pt a[href^="./${to}#"]`).nth(nth).click();
    await expect(page).toHaveURL(`${previewBase}${to}#${to}-pt`);
    await showsAlone(page, `${to}-pt`);
  };
  await page.goto(`${previewBase}help#help-pt`);
  await follow('help', 'changelog');
  for (const nth of [0, 1]) {
    await follow('changelog', 'changelog-2026-11', nth);
    await follow('changelog-2026-11', 'changelog');
  }
  await follow('changelog', 'help');
  await page.goBack();
  await showsAlone(page, 'changelog-pt');
  await context.close();
});

test('with JavaScript, the links for who has it off are nowhere, before the script runs too', async ({
  page,
}) => {
  await closeNetwork(page);
  const run = await hold(page, /\.js(\?|$)/);
  const nowhere = async (path: string) => {
    const links = page.locator('.language-links a');
    await expect(links, path).toHaveCount(2);
    await expect(links.and(page.locator(':visible')), path).toHaveCount(0);
    for (const name of Object.values(linkTo))
      await expect(
        page.getByRole('main').getByRole('link', { name, exact: true }),
        path,
      ).toHaveCount(0);
  };
  for (const path of BOTH) {
    await page.goto(`${previewBase}${path}?lang=pt#${path}-pt`, {
      waitUntil: 'commit',
    });
    await expect(page.locator(`#${path}-en h1`)).toBeVisible();
    await nowhere(path);
  }
  run();
  for (const path of BOTH) {
    await page.goto(`${previewBase}${path}?lang=pt${LINKS.v2}`);
    await showsAlone(page, `${path}-pt`);
    await nowhere(path);
    // The first stop of the keyboard is as before, the logo.
    await page.keyboard.press('Tab');
    expect(
      await page.evaluate(() => !!document.activeElement?.closest('header')),
    ).toBe(true);
    // The hash a link of the Portuguese text has gives way to the route.
    for (const link of await page
      .locator(`#${path}-pt a[data-page-link]`)
      .all())
      await expect(link).toHaveAttribute(
        'href',
        new RegExp(`^\\./[a-z\\d-]+\\?lang=pt${LINKS.v2}$`),
      );
  }
});

test('every public page reads without JavaScript, in English whatever its ?lang=', async ({
  browser,
}) => {
  // Help and What's new also have a link to Portuguese (2026-12-26); the other
  // pages stay in English alone (2026-12-22).
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await closeNetwork(page);
  for (const path of separatePages)
    for (const query of ['', '?lang=pt']) {
      await page.goto(previewBase + path + query);
      const article = page.locator('article:visible');
      await expect(article, path + query).toHaveCount(1);
      await expect(article).toHaveAttribute('id', /-en$/);
      await expect(article.locator('h1')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    }
  // The app says what it needs and links to Help.
  await page.goto(`${previewBase}plan`);
  await expect(page.locator('noscript')).toBeVisible();
  await expect(page.locator('noscript a')).toHaveAttribute('href', './help');
  await context.close();
});
