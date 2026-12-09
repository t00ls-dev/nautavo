import { test, expect, type Browser, type Page } from '@playwright/test';
import { LIBRARY_DATABASE, type LibraryRow } from '../src/saved-routes';
import { SYNC_PATH } from '../src/sync-format';
import {
  ask,
  count,
  env,
  resetAccounts,
  signedIn,
  startAccounts,
  stopAccounts,
} from './account-harness';
import {
  base,
  libraryEntry,
  openSavedRoutes,
  setLanguage,
} from './app-helpers';
import { favorite, record, uuid } from './library-fixture';
import { mockBasemap } from './map-helpers';

// The sync of saved routes and favorites between two devices (two browser
// contexts), each talking to the real Worker on a local D1 through this test,
// which adds the account's session cookie. Phase 4 adds the sign-in; here a
// device is signed in by marking its sync as active.

test.beforeAll(startAccounts);
test.afterAll(stopAccounts);
test.beforeEach(resetAccounts);

/** Requests each device made to the sync route, by device. */
const asked = new Map<Page, number>();

/**
 * A device: a new browser context on the planner whose sync requests reach
 * the Worker with `cookie` (none: no sign-in), holding `rows` in its library
 * and, unless `active` is false, a current sign-in.
 */
async function device(
  browser: Browser,
  cookie: string | null,
  rows: { routes?: LibraryRow[]; favorites?: LibraryRow[] } = {},
  active = true,
): Promise<Page> {
  const context = await browser.newContext();
  await context.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(context);
  const page = await context.newPage();
  asked.set(page, 0);
  await page.route(`**${SYNC_PATH}*`, async (route) => {
    asked.set(page, asked.get(page)! + 1);
    const request = route.request();
    const url = new URL(request.url());
    const body = request.postData();
    const response = await ask(url.pathname + url.search, {
      method: request.method(),
      ...(cookie ? { cookie } : {}),
      ...(body !== null ? { body } : {}),
    });
    await route.fulfill({
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body: Buffer.from(await response.arrayBuffer()),
    });
  });
  await page.goto(base);
  await setLanguage(page, 'en');
  await libraryReady(page);
  await page.evaluate(
    ([database, rows, active]) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open(database);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction(
            ['routes', 'favorites', 'sync'],
            'readwrite',
          );
          for (const row of rows.routes ?? [])
            tx.objectStore('routes').put(row);
          for (const row of rows.favorites ?? [])
            tx.objectStore('favorites').put(row);
          if (active)
            tx.objectStore('sync').put({ id: 'account', active, cursor: '' });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error ?? new Error('IndexedDB failed'));
        };
      }),
    [LIBRARY_DATABASE, rows, active] as const,
  );
  await page.reload();
  return page;
}

/** Waits until the app has made its library database (version 3). */
async function libraryReady(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        async (database) =>
          (await indexedDB.databases()).find((db) => db.name === database)
            ?.version,
        LIBRARY_DATABASE,
      ),
    )
    .toBe(3);
}

/** The names a device's store holds, sorted. */
async function names(page: Page, store: 'routes' | 'favorites') {
  const rows = (await libraryEntry(page, store)) as { name?: string }[];
  return rows.flatMap((row) => (row.name ? [row.name] : [])).sort();
}

/** The account's entries on the server: how many, and how many deleted. */
const server = async () => ({
  entries: await count('sync_entry'),
  deleted: (await env.DB.prepare(
    'SELECT count(*) AS n FROM "sync_entry" WHERE "deleted" = 1',
  ).first<{ n: number }>())!.n,
});

test('saved routes and favorites reach another device, deletions too', async ({
  browser,
}) => {
  const cookie = await signedIn();
  const first = await device(browser, cookie, {
    routes: [record()],
    favorites: [favorite()],
  });
  await expect.poll(server).toEqual({ entries: 2, deleted: 0 });

  const second = await device(browser, cookie);
  await openSavedRoutes(second);
  await expect(second.locator('#saved-list')).toContainText('Weekend');
  expect(await names(second, 'favorites')).toEqual(['Home']);

  // Deleted on the second device, a moment later on the account, and gone
  // from the first one when it opens again.
  await second
    .getByRole('button', { name: 'Delete saved route: Weekend' })
    .click();
  await expect.poll(server).toEqual({ entries: 2, deleted: 1 });
  await first.reload();
  await expect.poll(() => names(first, 'routes')).toEqual([]);
  expect(await names(first, 'favorites')).toEqual(['Home']);
});

test('two entries saved under one name on two devices both stay', async ({
  browser,
}) => {
  const cookie = await signedIn();
  const first = await device(browser, cookie, {
    favorites: [favorite('Home', uuid(1))],
  });
  await expect.poll(server).toEqual({ entries: 1, deleted: 0 });
  const second = await device(browser, cookie, {
    favorites: [favorite('Home', uuid(2))],
  });
  await expect
    .poll(() => names(second, 'favorites'))
    .toEqual(['Home', 'Home (2)']);
  await expect.poll(server).toEqual({ entries: 2, deleted: 0 });
  await first.reload();
  await expect
    .poll(() => names(first, 'favorites'))
    .toEqual(['Home', 'Home (2)']);
});

test('nothing is asked without a sign-in, and an ended session stops syncing', async ({
  browser,
}) => {
  const idle = await device(browser, null, { routes: [record()] }, false);
  const ended = await device(browser, null, { routes: [record()] });
  await expect
    .poll(() =>
      ended.evaluate(
        (database) =>
          new Promise((resolve) => {
            const open = indexedDB.open(database);
            open.onsuccess = () => {
              const read = open.result
                .transaction('sync')
                .objectStore('sync')
                .get('account');
              read.onsuccess = () => resolve(read.result);
            };
          }),
        LIBRARY_DATABASE,
      ),
    )
    .toMatchObject({ active: false });
  const after = asked.get(ended);
  // Proving that no request follows takes time on purpose.
  await idle.waitForTimeout(3_000);
  expect(asked.get(idle)).toBe(0);
  expect(asked.get(ended)).toBe(after);
});
