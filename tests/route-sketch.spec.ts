import { expect, test, type Page } from '@playwright/test';
import type { Coord } from '../src/core';
import { LIBRARY_FORMAT, LIBRARY_VERSION } from '../src/library-format';
import { libraryKey, UNDATED, type SavedRoute } from '../src/saved-routes';
import {
  anotherTab,
  closeDevices,
  CookieJar,
  device,
  putRows,
} from './account-browser';
import {
  expectSaved,
  libraryEntry,
  libraryOf,
  mockRouting,
  openArea,
  openFavorites,
  openSavedRoutes,
  PHONE,
  replaceInApp,
  saveRoute,
} from './app-helpers';
import { favorite, record, uuid } from './library-fixture';
import { apart } from './sketch-lines';

// The small drawing of each saved route's line in Saved routes (#465): the
// shape of its own geometry, only for the rows that show, with no request.
// tests/route-sketch.test.ts has the drawing itself.

test.afterEach(closeDevices);

/** The `n`th route, whose line is a wave of `n` turns, unlike any other's. */
const wave = (n: number, points = 200): Coord[] =>
  Array.from({ length: points }, (_, i) => {
    const t = i / (points - 1);
    return [
      -22.9 + 0.02 * Math.sin(2 * Math.PI * n * t),
      -43.3 + (0.05 + 0.01 * (n % 7)) * t,
    ];
  });
function saved(n: number, segments = [wave(n)], name = `Route ${n}`) {
  return {
    ...record(),
    id: uuid(n),
    key: libraryKey(name),
    name,
    route: { ...record().route, segments },
  } satisfies SavedRoute;
}
const row = (page: Page, n: number) =>
  page.locator(`#saved-list [data-entry="${uuid(n)}"]`);
const lines = (page: Page) => page.locator('#saved-list .route-sketch path');

/** The line each row shows, by its entry's id. */
const shown = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      [
        ...document.querySelectorAll<HTMLElement>('#saved-list [data-entry]'),
      ].map((row) => [
        row.dataset.entry!,
        row.querySelector('.route-sketch path')?.getAttribute('d') ?? null,
      ]),
    ),
  );
/**
 * Waits until every row in the list shows the line of its entry, as the
 * library has it now, to a pixel.
 */
const expectOwnLines = (page: Page) =>
  expect
    .poll(async () => {
      const entries = (
        (await libraryEntry(page, 'routes')) as (
          SavedRoute | { id: string; deleted: true }
        )[]
      ).filter((entry) => 'route' in entry);
      const drawn = await shown(page);
      const wrong = entries.filter(({ id, route }) => {
        const path = drawn[id];
        if (!path) return true;
        const { missing, added } = apart(path, route.segments);
        return missing >= 1 || added >= 1;
      });
      return [
        Object.keys(drawn).length - entries.length,
        ...wrong.map(({ name }) => name),
      ];
    })
    .toEqual([0]);

test('each saved route shows the shape of its own line, its segments apart, and a route with none keeps the icon', async ({
  browser,
}) => {
  const east: Coord[] = [
    [10, 179.9],
    [10.1, -179.95],
    [10, -179.8],
  ];
  const page = await device(browser, {
    viewport: { width: 1280, height: 1000 },
    rows: {
      routes: [
        saved(1),
        saved(2, [wave(2).slice(0, 80), wave(2).slice(120)]),
        // Round a block, back to its start.
        saved(3, [
          [
            [0, 0],
            [0, 0.01],
            [0.02, 0.01],
            [0.02, 0],
            [0, 0],
          ],
        ]),
        saved(4, [east]),
        saved(5, [wave(5, 20_000)]),
      ],
    },
  });
  await openSavedRoutes(page);
  await expect(lines(page)).toHaveCount(5);
  await expectOwnLines(page);
  // The two parts are two lines, with nothing over the gap.
  expect((await shown(page))[uuid(2)]!.split('M')).toHaveLength(3);

  await putRows(page, { routes: [saved(6, [])] });
  await page.reload();
  await openSavedRoutes(page);
  await expect(row(page, 6).locator('.route-sketch .icon-route')).toBeVisible();
  await expect(row(page, 6).locator('.library-open')).toBeEnabled();
});

/** How many rows are in view, and how many of them have their line. */
const rowsInView = (page: Page) =>
  page.evaluate(() => {
    const list = document
      .querySelector('#saved-list')!
      .closest('.area-body')!
      .getBoundingClientRect();
    const rows = [
      ...document.querySelectorAll<HTMLElement>('#saved-list [data-entry]'),
    ].filter((row) => {
      const box = row.querySelector('.route-sketch')!.getBoundingClientRect();
      return box.bottom > list.top && box.top < list.bottom;
    });
    return {
      rows: rows.length,
      drawn: rows.filter((row) => row.querySelector('.route-sketch path'))
        .length,
    };
  });

test('of 50 saved routes only those in view are drawn, each once, offline, asking and keeping nothing', async ({
  browser,
}) => {
  const page = await device(browser, {
    viewport: PHONE,
    rows: {
      routes: Array.from({ length: 50 }, (_, i) =>
        saved(i + 1, [wave(i + 1, i % 10 ? 200 : 20_000)]),
      ),
    },
  });
  // Notes each drawing begun, by its route.
  const swap = await replaceInApp(
    page,
    '() => sketchPath(',
    '() => (window.sketched ??= []).push(id) && sketchPath(',
  );
  await page.reload();
  await expectSaved(page, { routes: 50 });
  expect(swap.done).toBe(true);
  const sketched = () =>
    page.evaluate(
      () => (window as unknown as { sketched?: string[] }).sketched ?? [],
    );
  // Nothing is drawn for a list nobody sees.
  await page.waitForTimeout(500);
  expect(await sketched()).toEqual([]);
  const kept = await libraryEntry(page, 'routes');
  const preferences = () =>
    page.evaluate(() => [
      Object.keys(localStorage).sort(),
      Object.keys(sessionStorage).sort(),
    ]);
  const before = await preferences();

  // Each area draws the brand anew in its head, and some browsers ask for its
  // two pictures again: Saved opens on its other tab, chosen before it is
  // shown, until they are there, so whatever is asked from then on is the
  // list's or its drawings'.
  await page.locator('#saved-tab-places').dispatchEvent('click');
  await openArea(page, 'saved');
  await expect
    .poll(() =>
      page
        .locator('#saved-area .area-head img')
        .evaluateAll((all) =>
          (all as HTMLImageElement[]).map(
            (image) => image.complete && image.naturalWidth > 0,
          ),
        ),
    )
    .toEqual([true, true]);
  await page.waitForTimeout(500);
  expect(await sketched()).toEqual([]);

  await page.context().setOffline(true);
  const asked: string[] = [];
  page.on('request', (request) => asked.push(request.url()));
  await page.locator('#saved-tab-routes').click();
  const allDrawn = async () => {
    const { rows, drawn } = await rowsInView(page);
    return rows > 3 && rows === drawn;
  };
  await expect.poll(allDrawn).toBe(true);
  // The rows in view and no other.
  await page.waitForTimeout(500);
  const first = (await rowsInView(page)).rows;
  expect(first).toBeLessThan(20);
  await expect(lines(page)).toHaveCount(first);

  await row(page, 50).scrollIntoViewIfNeeded();
  await expect.poll(allDrawn).toBe(true);
  // Back at the top, what was drawn stays: nothing is made again.
  const made = await sketched();
  expect(new Set(made).size).toBe(made.length);
  await row(page, 1).scrollIntoViewIfNeeded();
  await expect.poll(allDrawn).toBe(true);
  await page.waitForTimeout(300);
  expect(await sketched()).toEqual(made);

  expect(asked).toEqual([]);
  expect(await preferences()).toEqual(before);
  expect(await libraryEntry(page, 'routes')).toEqual(kept);
});

test('a row out of view or gone before its turn takes its drawing back', async ({
  browser,
}) => {
  const page = await device(browser, {
    viewport: PHONE,
    rows: { routes: Array.from({ length: 50 }, (_, i) => saved(i + 1)) },
  });
  // The drawings wait for the test to begin.
  const swap = await replaceInApp(
    page,
    'if (!working) setTimeout(work);',
    'Object.assign(window, { waiting, drawNow: work });',
  );
  await page.reload();
  await openSavedRoutes(page);
  expect(swap.done).toBe(true);
  const asked = () =>
    page.evaluate(
      () => (window as unknown as { waiting?: Set<unknown> }).waiting?.size,
    );
  const askedInView = async () => {
    const [waiting, rows] = [await asked(), (await rowsInView(page)).rows];
    return rows > 3 && waiting === rows;
  };
  await expect.poll(askedInView).toBe(true);
  // Scrolled past: only those in view now wait.
  await row(page, 50).scrollIntoViewIfNeeded();
  await expect.poll(askedInView).toBe(true);
  // Every entry goes, and what waited goes with its row.
  const library = await libraryOf(page);
  await library.evaluate(async (library) => {
    for (const { id } of await library.listSavedRoutes())
      await library.deleteSavedRoute(id);
    library.libraryChanges.dispatchEvent(new Event('synced'));
  });
  await expectSaved(page, { routes: 0 });
  expect(await asked()).toBe(0);
});

test('a change of the list redraws only the route that changed', async ({
  browser,
}) => {
  const page = await device(browser, {
    viewport: { width: 1280, height: 1000 },
    rows: { routes: [saved(1), saved(2), saved(3)] },
  });
  await openSavedRoutes(page);
  await expect(lines(page)).toHaveCount(3);
  const mark = () =>
    lines(page).evaluateAll((all) =>
      all.forEach((path) => path.setAttribute('data-before', '')),
    );
  const old = page.locator('#saved-list path[data-before]');
  await mark();
  await row(page, 1).getByRole('button').last().click();
  await expectSaved(page, { routes: 2 });
  await expect(old).toHaveCount(2);
  await page.locator('#library-status').getByRole('button').click();
  await expectSaved(page, { routes: 3 });
  await expect(lines(page)).toHaveCount(3);
  await expect(old).toHaveCount(2);
  await expectOwnLines(page);
});

test('a route saved again, renamed, restored, imported, synced or changed in another tab shows the line it has now', async ({
  browser,
}) => {
  const page = await device(browser, {
    viewport: { width: 1280, height: 1000 },
    rows: { routes: [saved(1), saved(2), saved(3)] },
  });
  await mockRouting(page);
  await openSavedRoutes(page);
  await expectOwnLines(page);

  // Opened, turned into another route and saved under another name.
  await row(page, 1).locator('.library-open').click();
  await page.locator('#location-1').fill('-23.050160, -43.535240');
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#save-route')).toBeEnabled({ timeout: 15_000 });
  const before = (await shown(page))[uuid(1)];
  await saveRoute(page, 'Renamed');
  await expect(row(page, 1)).toContainText('Renamed');
  await openSavedRoutes(page);
  await expectOwnLines(page);
  expect((await shown(page))[uuid(1)]).not.toBe(before);

  // Deleted, and put back by Undo.
  await row(page, 2).getByRole('button').last().click();
  await expectSaved(page, { routes: 2 });
  await page.locator('#library-status').getByRole('button').click();
  await expectSaved(page, { routes: 3 });
  await expectOwnLines(page);

  // Imported with no date, deleted, and imported under its id with another
  // geometry.
  const restore = async (n: number, turns: number) => {
    const { id, name, state, route } = saved(n, [wave(turns)]);
    await openArea(page, 'settings');
    await page.locator('#restore-routes').setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          format: LIBRARY_FORMAT,
          version: LIBRARY_VERSION,
          routes: [{ id, name, state, route }],
          favorites: [],
        }),
      ),
    });
    await expectSaved(page, { routes: 4 });
    await openSavedRoutes(page);
    await expectOwnLines(page);
  };
  await restore(4, 4);
  await row(page, 4).getByRole('button').last().click();
  await expectSaved(page, { routes: 3 });
  await restore(4, 6);

  // The same done in another tab: this list sees both at once in its next
  // read, and only the date shown tells the two undated entries apart.
  const undated = (turns: number, updatedAt: string) => ({
    ...saved(5, [wave(turns)]),
    changedAt: UNDATED,
    updatedAt,
  });
  const library = await libraryOf(page);
  const readAgain = () =>
    library.evaluate(({ libraryChanges }) =>
      libraryChanges.dispatchEvent(new Event('synced')),
    );
  await putRows(page, { routes: [undated(5, '2026-12-01T00:00:00.000Z')] });
  await readAgain();
  await expectSaved(page, { routes: 5 });
  await expectOwnLines(page);
  await putRows(page, { routes: [undated(7, '2026-12-01T00:01:00.000Z')] });
  await readAgain();
  await expectOwnLines(page);

  // A version that arrives from the account.
  await putRows(page, {}, { active: true, account: 'account' });
  const arrives = {
    ...saved(3, [wave(8)]),
    changedAt: '2026-12-01T00:00:00.000Z',
  };
  await library.evaluate(
    (library, entry) =>
      library.applySynced(
        [
          {
            kind: 'route',
            id: entry.id,
            changedAt: entry.changedAt,
            entry,
            deleted: false,
          },
        ],
        '',
        'next',
        'account',
      ),
    arrives,
  );
  await expectOwnLines(page);

  // Changed in another tab: each row keeps the route it opens until the list
  // is read again, and then has the present one.
  const tab = await anotherTab(page, new CookieJar());
  await putRows(tab, {
    routes: [{ ...saved(2, [wave(9)]), changedAt: '2026-12-02T00:00:00.000Z' }],
  });
  await row(page, 4).getByRole('button').last().click();
  await expectSaved(page, { routes: 4 });
  await expectOwnLines(page);
});

const LONG =
  'Contorno da Lagoa Rodrigo de Freitas pela ciclovia, sentido Ipanema';
for (const language of ['en-US', 'pt-BR'])
  for (const [width, height] of [
    [320, 640],
    [360, 740],
    [390, 844],
    [430, 932],
    [844, 390],
    [1280, 800],
  ])
    test(`the drawing has its place before it comes, and nothing moves, at ${width}×${height} (${language})`, async ({
      browser,
    }) => {
      const long = saved(1, undefined, LONG);
      const short = saved(2, undefined, 'Orla');
      for (const { route } of [long, short]) route.distance = 1_234_567;
      const page = await device(browser, {
        viewport: { width, height },
        language,
        rows: { routes: [long, short] },
        sync: {
          active: true,
          account: 'account',
          refused: [
            {
              kind: 'route',
              id: long.id,
              changedAt: long.changedAt,
              reason: 'quota',
              held: true,
              at: new Date().toISOString(),
            },
          ],
        },
        // No answer from the account: the warning stays as kept. No row
        // comes into view until told.
        beforeReload: (page) => {
          void page.route('**/api/account/**', (route) => route.abort());
          void page.addInitScript(() => {
            const Real = window.IntersectionObserver;
            const held: (() => void)[] = [];
            Object.assign(window, {
              showRows: () => held.splice(0).forEach((observe) => observe()),
            });
            window.IntersectionObserver = class extends Real {
              override observe(target: Element) {
                if (target.matches('.route-sketch'))
                  held.push(() => super.observe(target));
                else super.observe(target);
              }
            };
          });
        },
      });
      await openSavedRoutes(page);
      await expect(page.locator('#saved-list .library-sync')).toHaveCount(1);
      const layout = () =>
        page.locator('#saved-list .library-row').evaluateAll((rows) =>
          rows.map((row) => {
            const box = (selector: string) => {
              const { left, top, width, height } = row
                .querySelector(selector)!
                .getBoundingClientRect();
              return { left, top, width, height };
            };
            const distance = row.querySelector('small')!;
            const name = row.querySelector('strong')!;
            return {
              row: row.getBoundingClientRect().toJSON() as DOMRect,
              sketch: box('.route-sketch'),
              name: box('strong'),
              lines: Math.round(
                name.getBoundingClientRect().height /
                  parseFloat(getComputedStyle(name).lineHeight),
              ),
              distanceWhole: distance.scrollWidth <= distance.clientWidth,
              targets: [...row.querySelectorAll('button')].map((button) => {
                const { left, right, width, height } =
                  button.getBoundingClientRect();
                return { left, right, width, height };
              }),
            };
          }),
        );
      const before = await layout();
      await expect(lines(page)).toHaveCount(0);
      await page.evaluate(() =>
        (window as unknown as { showRows: () => void }).showRows(),
      );
      await expect(lines(page)).toHaveCount(2);
      expect(await layout()).toEqual(before);

      expect(new Set(before.map(({ row }) => row.height)).size).toBe(1);
      // The long name takes a second line where one is not enough.
      expect(before.map(({ lines }) => lines).sort()).toEqual(
        width < 600 ? [1, 2] : [1, expect.any(Number)],
      );
      for (const { lines } of before) expect(lines).toBeLessThanOrEqual(2);
      for (const { row, sketch, name, distanceWhole, targets } of before) {
        expect(distanceWhole).toBe(true);
        expect(row.right).toBeLessThanOrEqual(width);
        expect([sketch.width, sketch.height]).toEqual([48, 48]);
        expect(sketch.left).toBeGreaterThan(row.left);
        expect(sketch.top).toBeGreaterThan(row.top);
        expect(sketch.top + sketch.height).toBeLessThan(row.bottom);
        expect(name.left).toBeGreaterThanOrEqual(sketch.left + sketch.width);
        let left = sketch.left + sketch.width;
        for (const target of targets) {
          expect(target.width).toBeGreaterThanOrEqual(44);
          expect(target.height).toBeGreaterThanOrEqual(44);
          expect(target.left).toBeGreaterThanOrEqual(left);
          left = target.right;
        }
      }
    });

test('the drawing is a decoration: no name, focus or tap of its own, and seen in forced colors', async ({
  browser,
}) => {
  const page = await device(browser, {
    rows: { routes: [saved(1)], favorites: [favorite()] },
  });
  await openSavedRoutes(page);
  await expect(lines(page)).toHaveCount(1);
  // Read as before: the button to open it, its name in it, and Delete.
  await expect(page.locator('#saved-list')).toMatchAriaSnapshot(`
    - 'button "Open saved route: Route 1"':
      - strong: Route 1
    - 'button "Delete saved route: Route 1"'
  `);
  const sketch = page.locator('#saved-list .route-sketch');
  await expect(sketch).toHaveAttribute('aria-hidden', 'true');
  expect(
    await sketch.evaluate((element) =>
      [element, ...element.querySelectorAll<SVGElement>('*')].every(
        (part) => part.tabIndex < 0,
      ),
    ),
  ).toBe(true);
  await sketch.click();
  await expect(page.locator('body')).toHaveAttribute('data-area', 'saved');

  const colors = () =>
    sketch.evaluate((element) => [
      getComputedStyle(element.querySelector('path')!).stroke,
      getComputedStyle(element).backgroundColor,
    ]);
  expect(await colors()).toEqual(['rgb(15, 122, 107)', 'rgb(231, 243, 241)']);
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ forcedColors: 'active', colorScheme });
    const [line, ground] = await colors();
    const text = await page
      .locator('#saved-list strong')
      .evaluate((name) => getComputedStyle(name).color);
    expect(line).toBe(text);
    expect(line).not.toBe(ground);
  }

  // A favorite's row keeps its icon.
  await page.emulateMedia({ forcedColors: 'none' });
  await openFavorites(page);
  const place = page.locator('#favorite-list .library-row');
  await expect(place.locator('> svg.library-icon')).toHaveCount(1);
  await expect(place.locator('.route-sketch')).toHaveCount(0);
});
