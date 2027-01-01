import {
  chromium,
  expect,
  test,
  type BrowserContext,
  type Page,
} from '@playwright/test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { decodeState, encodeState, type Coord } from '../src/core';
import { partId, type Language } from '../src/languages';
import { PREFERENCE } from '../src/preferences';
import { LIBRARY_DATABASE, type SavedRoute } from '../src/saved-routes';
import {
  closeDevices,
  CookieJar,
  device,
  patchSyncState,
  putRows,
  routeAccount,
  syncState,
} from './account-browser';
import { ACCOUNT_PATH } from '../src/account-format';
import {
  count,
  env,
  resetAccounts,
  signedIn,
  startAccounts,
  stopAccounts,
} from './account-harness';
import {
  closeNetwork,
  COMPUTER,
  expectSaved,
  exportAs,
  gpxPoints,
  openArea,
  openFavorites,
  openSavedRoutes,
  previewBase,
  requestsTo,
  routeReady,
  ROUTERS,
  saveRoute,
  setLanguage,
  travelRoute,
} from './app-helpers';
import {
  documentMade,
  EDITED,
  fields,
  NEW_ROAD,
  reverse,
  SAVED_ROAD,
} from './kept-route';
import { record, uuid } from './library-fixture';
import type { Version, VersionPorts } from './switch.config';
import { startSite } from './switch-server';

// The site as it goes from one version to the next, and back (docs/TESTING.md):
// one address, one profile on disk that nothing clears, and two finished
// builds. What one version keeps, the other opens, changes and gives back; a
// page left open while the version changes loses nothing.

let site: Awaited<ReturnType<typeof startSite<Version>>>;
test.beforeAll(async () => {
  await startAccounts();
  const { versions } = test.info().config.metadata as {
    versions: VersionPorts;
  };
  site = await startSite<Version>(versions, 'before');
});
test.afterAll(async () => {
  await site.stop();
  await stopAccounts();
});
test.beforeEach(resetAccounts);

let profile: string;
let open: BrowserContext | undefined;
test.beforeEach(async () => {
  site.log.length = 0;
  profile = await mkdtemp(path.join(tmpdir(), 'nautavo-switch-'));
});
test.afterEach(async () => {
  await closeDevices();
  await open?.close();
  open = undefined;
  await rm(profile, { recursive: true, force: true });
});

/** What a page says went wrong, but for the answers of the closed network. */
function problemsOf(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(String(error)));
  page.on('console', (message) => {
    const text = message.text();
    if (message.type() === 'error' && !text.startsWith('Failed to load'))
      problems.push(text);
  });
  return problems;
}
interface Visit {
  page: Page;
  problems: string[];
  /** The routers' requests, from the first one on. */
  routed: string[];
}
/** What the routers answer, changed from one version to the next. */
const router = { road: SAVED_ROAD, distance: 26_000, duration: 1800 };
/**
 * Serves `version` and opens `address` in a browser that was closed since the
 * last visit, on the same profile, with the account's requests by `account`.
 */
async function visit(
  version: Version,
  address: string,
  account?: (page: Page) => Promise<void>,
): Promise<Visit> {
  await open?.close();
  site.serve(version);
  open = await chromium.launchPersistentContext(profile, {
    viewport: COMPUTER,
    locale: 'en-US',
    timezoneId: 'UTC',
    acceptDownloads: true,
  });
  await closeNetwork(open, router);
  const page = await open.newPage();
  await account?.(page);
  const problems = problemsOf(page);
  const routed = requestsTo(page, ROUTERS);
  await page.goto(previewBase + address);
  await expect(page.locator('body')).toHaveAttribute('data-area', /./);
  return { page, problems, routed };
}

/** All the site keeps in the profile, but for where the map was left and the
 * account's own record. */
const kept = (page: Page) =>
  page.evaluate(
    ([database, lastView]) =>
      new Promise<{
        version: number;
        stores: string[];
        routes: { name?: string }[];
        favorites: { name?: string }[];
        preferences: Record<string, string>;
      }>((resolve, reject) => {
        const request = indexedDB.open(database);
        request.onerror = () =>
          reject(request.error ?? new Error('IndexedDB failed'));
        request.onsuccess = () => {
          const db = request.result;
          const { version } = db;
          const stores = [...db.objectStoreNames];
          const tx = db.transaction(['routes', 'favorites']);
          const routes = tx.objectStore('routes').getAll();
          const favorites = tx.objectStore('favorites').getAll();
          tx.oncomplete = () => {
            db.close();
            resolve({
              version,
              stores,
              routes: routes.result as { name?: string }[],
              favorites: favorites.result as { name?: string }[],
              preferences: Object.fromEntries(
                Object.entries(localStorage)
                  .filter(([key]) => key !== lastView)
                  .sort(),
              ),
            });
          };
        };
      }),
    [LIBRARY_DATABASE, PREFERENCE.lastView] as const,
  );
/** How many entries the account has, less those deleted. */
const onAccount = async () =>
  (await env.DB.prepare(
    'SELECT count(*) AS n FROM "sync_entry" WHERE "deleted" = 0',
  ).first<{ n: number }>())!.n;
/** The names a list of Saved shows, in its order. */
const listed = (page: Page, list: 'saved' | 'favorite') =>
  page.locator(`#${list}-list .library-open strong`).allInnerTexts();

const gpx = (name: string, segments: readonly Coord[][]) => ({
  name: `${name}.gpx`,
  mimeType: 'application/gpx+xml',
  buffer: Buffer.from(
    `<gpx version="1.1"><trk><name>${name}</name>${segments
      .map(
        (segment) =>
          `<trkseg>${segment.map(([lat, lon]) => `<trkpt lat="${lat}" lon="${lon}"/>`).join('')}</trkseg>`,
      )
      .join('')}</trk></gpx>`,
  ),
});
/** Two halves that do not touch, and a track of a long day, a point each
 * second or so. */
const HALVES = [SAVED_ROAD.slice(0, 30), SAVED_ROAD.slice(45)];
const LONG = [
  Array.from({ length: 30_000 }, (_, i): Coord => [
    Math.round((-22.9 + 0.4 * Math.sin(i / 900)) * 1e6) / 1e6,
    Math.round((-43.3 + i / 40_000) * 1e6) / 1e6,
  ]),
];
/** The track the page exports, point by point. */
async function track(page: Page) {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, 'download'),
  ]);
  return gpxPoints(await readFile(await file.path(), 'utf8'));
}
/** Saves the route on screen and waits until it is in Saved, with it `count`:
 * until then, another route brought in would be taken for it. */
async function saveAs(page: Page, name: string, count: number) {
  await saveRoute(page, name);
  await expectSaved(page, { routes: count });
}
async function importAs(
  page: Page,
  name: string,
  segments: Coord[][],
  count: number,
) {
  await page.locator('#import').setInputFiles(gpx(name, segments));
  await expect(page.locator('#route-name')).toHaveValue(name);
  await routeReady(page);
  await saveAs(page, name, count);
}
/** Opens a saved route over what Plan has, with no router asked for it. */
async function opens(
  { page, routed }: Visit,
  name: string,
  segments: Coord[][],
) {
  await openSavedRoutes(page);
  const before = routed.length;
  await page
    .getByRole('button', { name: `Open saved route: ${name}`, exact: true })
    .click();
  const replace = page.locator('#replace-confirm');
  if (await replace.isVisible()) await replace.click();
  await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
  await expect(page.locator('#route-name')).toHaveValue(name);
  await routeReady(page);
  expect(await track(page), name).toEqual(segments.flat());
  // Past the 0.9 s an edit waits, had this been one.
  await page.waitForTimeout(1200);
  expect(routed.slice(before), name).toEqual([]);
}
async function addFavorite(page: Page, name: string, where: string) {
  await openFavorites(page);
  await page.locator('#add-favorite').click();
  await page.locator('#favorite-where').fill(where);
  await page.locator('#favorite-name').fill(name);
  await page.locator('#favorite-save').click();
  await expect(page.locator('#favorite-dialog')).toBeHidden();
}
async function backup(page: Page) {
  await openArea(page, 'settings');
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#backup-routes').click(),
  ]);
  const buffer = await readFile(await file.path());
  const { exportedAt, ...rest } = JSON.parse(buffer.toString()) as {
    exportedAt: string;
  };
  expect(exportedAt).toBeTruthy();
  return { buffer, rest };
}
const deleteAll = async (page: Page) => {
  for (const [show, list] of [
    [openSavedRoutes, 'saved'],
    [openFavorites, 'favorite'],
  ] as const) {
    await show(page);
    const row = page.locator(`#${list}-list .library-open`);
    for (let left = await row.count(); left; left--) {
      await page
        .locator(`#${list}-list button[aria-label^="Delete"]`)
        .first()
        .click();
      await expect(row).toHaveCount(left - 1);
    }
  }
};

for (const [first, second] of [
  ['before', 'after'],
  ['after', 'before'],
] satisfies [Version, Version][]) {
  const way = `${first}, ${second}, ${first}`;

  test(`what one version keeps the other opens, changes and gives back: ${way}`, async () => {
    Object.assign(router, { road: SAVED_ROAD, distance: 26_000 });
    // The first: routes, places and choices.
    let now = await visit(first, `plan${encodeState(EDITED)}`);
    let { page } = now;
    await routeReady(page);
    const coves = [(await track(page)) as Coord[]];
    await saveAs(page, 'Three coves', 1);
    await importAs(page, 'Two halves', HALVES, 2);
    await importAs(page, 'Long day', LONG, 3);
    await addFavorite(page, 'Lighthouse', '-22.95, -43.2');
    await addFavorite(page, 'Bakery', '-22.96, -43.21');
    await openArea(page, 'settings');
    await page.locator('#distance-units').selectOption('imperial');
    await page.locator('#temperature-units').selectOption('fahrenheit');
    await page.locator('#auto-reroute-setting').click();
    await expectSaved(page, { routes: 3, places: 2 });
    const orders = async (page: Page) => [
      await listed(page, 'saved'),
      await listed(page, 'favorite'),
    ];
    const order = await orders(page);
    expect(order).toEqual([
      ['Long day', 'Two halves', 'Three coves'],
      ['Bakery', 'Lighthouse'],
    ]);
    const left = await kept(page);
    expect(left.version).toBe(3);
    expect(Object.keys(left.preferences).length).toBeGreaterThan(2);
    const made = await backup(page);
    expect(now.problems).toEqual([]);

    // The second finds all as it was, and opens each route by its own road,
    // whatever the routers answer since.
    Object.assign(router, { road: NEW_ROAD, distance: 22_000 });
    now = await visit(second, 'saved');
    ({ page } = now);
    await expectSaved(page, { routes: 3, places: 2 });
    expect(await orders(page)).toEqual(order);
    expect(await kept(page)).toEqual(left);
    await opens(now, 'Three coves', coves);
    await expect(page.locator('#summary')).toContainText('mi');
    await opens(now, 'Two halves', HALVES);
    await opens(now, 'Long day', LONG);
    expect((await backup(page)).rest).toEqual(made.rest);
    expect(await kept(page)).toEqual(left);
    // It changes some: an edit saved over the route, a place renamed, a route
    // deleted for good and another with its Undo, a choice.
    await opens(now, 'Three coves', coves);
    await reverse(page);
    await saveRoute(page);
    const over = page.locator('#save-confirm');
    if (await over.isVisible()) await over.click();
    await expect(page.locator('#save-dialog')).toBeHidden();
    const edited = await track(page);
    const turned = await fields(page);
    await openFavorites(page);
    await page.getByRole('button', { name: 'Edit favorite: Bakery' }).click();
    await page.locator('#favorite-name').fill('Old bakery');
    await page.locator('#favorite-save').click();
    await openSavedRoutes(page);
    const remove = (name: string) =>
      page.getByRole('button', { name: `Delete saved route: ${name}` }).click();
    await remove('Long day');
    await expectSaved(page, { routes: 2 });
    await page
      .locator('#library-status')
      .getByRole('button', { name: 'Undo' })
      .click();
    await expectSaved(page, { routes: 3 });
    await remove('Two halves');
    await expectSaved(page, { routes: 2 });
    await openArea(page, 'settings');
    await page.locator('#distance-units').selectOption('metric');
    const changed = await kept(page);
    const changedOrder = await orders(page);
    const later = await backup(page);
    expect(now.problems).toEqual([]);

    // The first again: the changes, and what was not changed as it was.
    now = await visit(first, 'saved');
    ({ page } = now);
    await expectSaved(page, { routes: 2, places: 2 });
    expect(await orders(page)).toEqual(changedOrder);
    expect(await kept(page)).toEqual(changed);
    const long = (entries: { name?: string }[]) =>
      entries.find(({ name }) => name === 'Long day') as SavedRoute;
    // As it was when made, but for when it came back.
    expect(long(changed.routes)).toEqual({
      ...long(left.routes),
      changedAt: expect.any(String) as unknown,
    });
    await opens(now, 'Long day', LONG);
    await opens(now, 'Three coves', [edited as Coord[]]);
    await expect(page.locator('#summary')).toContainText('km');
    expect(await fields(page)).toEqual(turned);
    expect((await backup(page)).rest).toEqual(later.rest);
    // And from nothing, by the other's file.
    await deleteAll(page);
    await openArea(page, 'settings');
    await page.locator('#restore-routes').setInputFiles({
      name: 'nautavo-routes.json',
      mimeType: 'application/json',
      buffer: later.buffer,
    });
    await expectSaved(page, { routes: 2, places: 2 });
    expect(await orders(page)).toEqual(changedOrder);
    expect((await backup(page)).rest).toEqual(later.rest);
    await opens(now, 'Long day', LONG);
    expect(now.problems).toEqual([]);
  });

  test(`a tab goes back and forward over the entries both versions left: ${way}`, async () => {
    const { page, problems } = await visit(first, 'plan?lang=en');
    await page.goto(`${previewBase}plan${encodeState(EDITED)}`);
    await page.reload();
    await routeReady(page);
    await openArea(page, 'saved');
    site.serve(second);
    await page.reload();
    await expect(page.locator('#saved-title')).toBeVisible();
    await page.goBack();
    await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
    await routeReady(page);
    const names = EDITED.points.map(({ name }) => name);
    expect(await fields(page)).toEqual(names);
    await reverse(page);
    await openArea(page, 'settings');
    site.serve(first);
    await page.reload();
    await expect(page.locator('#settings-title')).toBeVisible();
    await page.goBack();
    await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
    await routeReady(page);
    expect(await fields(page)).toEqual([...names].reverse());
    expect(problems).toEqual([]);
  });

  test(`what waits to be sent to the account, and what came since, are kept: ${way}`, async ({
    browser,
  }) => {
    const jar = new CookieJar(await signedIn());
    let reached = false;
    let late: Promise<void> | null = null;
    const account = async (page: Page) => {
      await routeAccount(
        page,
        jar,
        () => undefined,
        async (_, response) => {
          await late;
          return response;
        },
      );
      await page.route(`**${ACCOUNT_PATH}/**`, (route) =>
        reached ? route.fallback() : route.abort(),
      );
    };
    // The first version, whose account does not answer, saves a long route and
    // a place, and deletes a route the account never saw.
    let { page, problems } = await visit(first, 'plan', account);
    await openArea(page, 'saved');
    await expectSaved(page, { routes: 0 });
    await putRows(
      page,
      { routes: [{ ...record(), id: uuid(7) }] },
      {
        active: true,
      },
    );
    await page.reload();
    await openArea(page, 'plan');
    await importAs(page, 'Long day', LONG, 2);
    await addFavorite(page, 'Lighthouse', '-22.95, -43.2');
    await openSavedRoutes(page);
    await page
      .getByRole('button', { name: 'Delete saved route: Weekend' })
      .click();
    await expectSaved(page, { routes: 1, places: 1 });
    const left = await kept(page);
    expect(await count('sync_entry')).toBe(0);
    expect(problems).toEqual([]);

    // The second sends it all, once the account answers.
    reached = true;
    ({ page, problems } = await visit(second, 'saved', account));
    await expect.poll(onAccount).toBe(2);
    const names = (rows: { name?: string }[]) =>
      rows.flatMap(({ name }) => name ?? []);
    expect(names((await kept(page)).routes)).toEqual(['Long day']);
    // Another device, still in the first version, has it all and adds a place.
    site.serve(first);
    const other = await device(browser, {
      site: previewBase,
      jar,
      sync: { active: true },
    });
    // With all it brings by itself.
    await other.waitForLoadState('networkidle');
    site.serve(second);
    await openSavedRoutes(other);
    await expectSaved(other, { routes: 1, places: 1 });
    await addFavorite(other, 'Bakery', '-22.96, -43.21');
    await expect.poll(onAccount).toBe(3);
    await page.reload();
    await expectSaved(page, { places: 2 });

    // A read of the account that comes late never undoes what was changed
    // here while it was on its way.
    let come = () => {};
    late = new Promise((resolve) => (come = resolve));
    await page.reload();
    await openFavorites(page);
    await page
      .getByRole('button', { name: 'Edit favorite: Lighthouse' })
      .click();
    await page.locator('#favorite-name').fill('Old lighthouse');
    await page.locator('#favorite-save').click();
    await expect(page.locator('#favorite-list')).toContainText(
      'Old lighthouse',
    );
    come();
    late = null;
    await expect(page.locator('#favorite-list')).toContainText(
      'Old lighthouse',
    );
    // Not sent yet as this version ends, for a change made a moment before.
    reached = false;
    await page
      .getByRole('button', { name: 'Delete favorite: Old lighthouse' })
      .click();
    await expectSaved(page, { places: 1 });
    expect(problems).toEqual([]);

    // The first again sends the deletion, and reads all from the beginning
    // without a thing of it coming back or being lost.
    reached = true;
    ({ page, problems } = await visit(first, 'saved', account));
    await expectSaved(page, { routes: 1, places: 1 });
    await patchSyncState(page, { cursor: '' });
    await page.reload();
    await expect.poll(async () => (await syncState(page))?.cursor).toBeTruthy();
    await expectSaved(page, { routes: 1, places: 1 });
    const long = (rows: { name?: string }[]) =>
      (rows.find(({ name }) => name === 'Long day') as SavedRoute).route;
    expect(long((await kept(page)).routes)).toEqual(long(left.routes));
    expect(problems).toEqual([]);
  });
}

for (const [from, to] of [
  ['before', 'after'],
  ['after', 'before'],
] satisfies [Version, Version][])
  test(`a page left open as the site goes from ${from} to ${to} keeps its edit, and says what it cannot load`, async () => {
    Object.assign(router, { road: SAVED_ROAD, distance: 26_000 });
    const { page, problems } = await visit(from, 'plan');
    const made = await documentMade(page);
    // A point nobody saved.
    await page.locator('#location-0').fill('-22.930929, -43.238286');
    await page.locator('#location-1').fill('-23.050160, -43.535240');
    await page.locator('#location-1').press('Tab');
    await routeReady(page);
    const point = await fields(page);
    // All it brings by itself is there.
    await page.waitForLoadState('networkidle');
    const asset = ({ path }: { path: string }) =>
      /^\/assets\/.+\.(m?js|css)$/.test(path);
    const before = new Set(site.log.filter(asset).map(({ path }) => path));
    site.log.length = 0;
    site.serve(to);

    // What it had brought works on: the areas, the other language, the
    // navigation.
    for (const area of ['saved', 'settings', 'plan'] as const)
      await openArea(page, area);
    await travelRoute(page);
    await expect(page.locator('#nav-screen')).toBeVisible();
    await page.locator('#nav-stop').click();
    await expect(page.locator('#nav-screen')).toBeHidden();
    expect(site.log.filter(asset)).toEqual([]);

    // The sheet of the printed route, which it had not.
    await exportAs(page, 'print-route');
    await expect(page.locator('#status, #snackbar').first()).toContainText(
      'needs a connection',
    );
    await expect(page.locator('#print-dialog[open]')).toHaveCount(0);
    const missing = site.log.filter(asset);
    test.info().annotations.push({
      type: 'missing',
      description: JSON.stringify(missing),
    });
    // Of those, a file with the same contents in both versions has the same
    // name in both, and comes.
    expect(missing.map(({ status }) => status)).toContain(404);
    for (const { path, status, type, version } of missing) {
      expect(before.has(path), path).toBe(false);
      expect([200, 404], path).toContain(status);
      expect(version, path).toBe(to);
      expect(type, path).not.toContain('html');
    }
    // Nothing reloaded, and the edit is there and goes on.
    expect(await documentMade(page)).toBe(made);
    expect(await fields(page)).toEqual(point);
    await reverse(page);
    const link = new URL(page.url()).hash;
    expect(link).toMatch(/^#v2=/);
    expect(problems).toEqual([]);

    // Its next page is the other version, with the same edit, and has it all.
    await page.reload();
    await routeReady(page);
    expect(await fields(page)).toEqual([...point].reverse());
    await exportAs(page, 'print-route');
    await expect(page.locator('#print-dialog[open]')).toBeVisible();
    expect(
      site.log.filter(({ version, status }) => version !== to || status >= 500),
    ).toEqual([]);
    expect(problems).toEqual([]);
  });

/** A route nobody saved, typed in the page open. */
async function typeRoute(page: Page) {
  await page.locator('#location-0').fill('-22.930929, -43.238286');
  await page.locator('#location-1').fill('-23.050160, -43.535240');
  await page.locator('#location-1').press('Tab');
  await routeReady(page);
  return fields(page);
}
/** The text of `part`, whole and alone, as the app shows it. */
async function reads(page: Page, part: 'help' | 'changelog', as: Language) {
  const shown = page.locator(`#${part}-area article:visible`);
  await expect(shown).toHaveCount(1);
  await expect(shown).toHaveAttribute('id', partId(part, as));
  expect((await shown.innerText()).length).toBeGreaterThan(300);
}

for (const [from, to] of [
  ['before', 'after'],
  ['after', 'before'],
] satisfies [Version, Version][])
  test(`a tab in Portuguese left open as the site goes from ${from} to ${to}, and back, reads Help whole in the language chosen and keeps its route`, async () => {
    Object.assign(router, { road: SAVED_ROAD, distance: 26_000 });
    const { page, problems } = await visit(from, 'plan?lang=pt-BR');
    const made = await documentMade(page);
    const points = await typeRoute(page);
    await page.waitForLoadState('networkidle');

    site.serve(to);
    site.log.length = 0;
    await openArea(page, 'help');
    await reads(page, 'help', 'pt-BR');
    // From Help, the language changes as it did, and back.
    await setLanguage(page, 'en-US');
    await reads(page, 'help', 'en-US');
    await expect(page.locator('#nav-plan')).toHaveText('Plan');
    await setLanguage(page, 'pt-BR');
    await reads(page, 'help', 'pt-BR');
    const pages = site.log.filter(({ path }) => /^\/help/.test(path));
    expect(pages.length).toBeGreaterThan(0);
    for (const { status, version } of pages)
      expect([status, version]).toEqual([200, to]);

    // The version it is of, again: what it had not read yet comes too.
    site.serve(from);
    await openArea(page, 'changelog');
    await reads(page, 'changelog', 'pt-BR');
    await openArea(page, 'plan');
    await routeReady(page);
    expect(await fields(page)).toEqual(points);
    expect(await documentMade(page)).toBe(made);
    await reverse(page);
    await openArea(page, 'help');

    // Loaded again there, the page is the one of the other version, whole, in
    // the same language, and leads back to the route.
    site.serve(to);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await expect(page.locator('article:visible')).toHaveAttribute(
      'id',
      'help-pt',
    );
    await page.locator('#nav-plan').click();
    await routeReady(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    expect(await fields(page)).toEqual([...points].reverse());
    expect(problems).toEqual([]);
  });

for (const part of ['help', 'changelog'] as const)
  test(`${part}, read in the app by a tab of the version before, opens on Back in one language`, async () => {
    // Requests answered by the test would turn off the browser's cache, where
    // Back finds the page: here no other address resolves instead.
    open = await chromium.launchPersistentContext(profile, {
      viewport: COMPUTER,
      locale: 'en-US',
      args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
    });
    const page = await open.newPage();
    site.serve('before');
    await page.goto(`${previewBase}plan`);
    await page.waitForLoadState('networkidle');
    site.serve('after');
    await openArea(page, part);
    await reads(page, part, 'en-US');
    await page.goto('about:blank');
    await page.goBack();
    await expect(page).toHaveURL(({ pathname }) => pathname === `/${part}`);
    await expect(page.locator('#nav-plan svg')).toHaveCount(1);
    const shown = page.locator('article:visible');
    await expect(shown).toHaveCount(1);
    await expect(shown).toHaveAttribute('id', partId(part, 'en-US'));
  });

test('a tab in Spanish left open as the site returns to the version before it keeps its language and its route, and reads Help in English', async () => {
  Object.assign(router, { road: SAVED_ROAD, distance: 26_000 });
  const { page, problems } = await visit('after', 'plan?lang=es');
  const points = await typeRoute(page);
  await page.waitForLoadState('networkidle');
  site.serve('before');
  await openArea(page, 'help');
  await reads(page, 'help', 'en-US');
  await expect(page.locator('#nav-plan')).toHaveText('Planificar');
  await setLanguage(page, 'pt-BR');
  await reads(page, 'help', 'pt-BR');
  await setLanguage(page, 'es');
  await openArea(page, 'plan');
  expect(await fields(page)).toEqual(points);
  await reverse(page);
  // The next version again has what is missing.
  site.serve('after');
  await openArea(page, 'changelog');
  await reads(page, 'changelog', 'es');
  await openArea(page, 'plan');
  expect(await fields(page)).toEqual([...points].reverse());
  expect(problems).toEqual([]);
});

test('a route shared in Spanish opens in the version before it, which has no Spanish, and goes on in Spanish in the next', async () => {
  Object.assign(router, { road: SAVED_ROAD, distance: 26_000 });
  let { page, problems } = await visit('after', 'plan?lang=es');
  const points = await typeRoute(page);
  const shared = new URL(page.url());
  // The address alone names it: the route's own link is as it always was.
  expect(shared.search).toBe('?lang=es');
  expect(shared.hash).toMatch(/^#v2=/);
  expect(decodeState(shared.hash).language).toBeUndefined();
  await openArea(page, 'settings');
  await page.locator('#language').selectOption('es');
  expect(problems).toEqual([]);

  // Also on a device whose choice that version does not know.
  const address = `plan${shared.search}${shared.hash}`;
  ({ page, problems } = await visit('before', address));
  await routeReady(page);
  expect(await fields(page)).toEqual(points);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
  await reverse(page);
  const edited = new URL(page.url()).hash;
  expect(problems).toEqual([]);

  ({ page, problems } = await visit('after', `plan?lang=es${edited}`));
  await routeReady(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  expect(await fields(page)).toEqual([...points].reverse());
  expect(problems).toEqual([]);
});
