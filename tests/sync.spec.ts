import { test, expect, type Browser, type Page } from '@playwright/test';
import type { LibraryRow } from '../src/saved-routes';
import { SYNC_PATH } from '../src/sync-format';
import { CookieJar, device, syncState } from './account-browser';
import {
  count,
  env,
  resetAccounts,
  signedIn,
  startAccounts,
  stopAccounts,
} from './account-harness';
import { libraryEntry, openSavedRoutes } from './app-helpers';
import { favorite, record, uuid } from './library-fixture';

// The sync of saved routes and favorites between two devices (two browser
// contexts), each talking to the real Worker on a local D1 through this test,
// which adds the account's session cookie. Here a device is signed in by
// marking its sync as active; account.spec.ts signs in through Settings.

test.beforeAll(startAccounts);
test.afterAll(stopAccounts);
test.beforeEach(resetAccounts);

/** How many requests each device made to the sync route, by device. */
const asked = new Map<Page, () => number>();

/**
 * A device whose sync requests reach the Worker with `cookie` (none: no
 * sign-in), holding `rows` and, unless `active` is false, a current sign-in.
 */
async function syncDevice(
  browser: Browser,
  cookie: string | null,
  rows: { routes?: LibraryRow[]; favorites?: LibraryRow[] } = {},
  active = true,
): Promise<Page> {
  let requests = 0;
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    rows,
    ...(active ? { sync: { active } } : {}),
    seen: (path) => {
      if (path.startsWith(SYNC_PATH)) requests++;
    },
  });
  asked.set(page, () => requests);
  return page;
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
  const first = await syncDevice(browser, cookie, {
    routes: [record()],
    favorites: [favorite()],
  });
  await expect.poll(server).toEqual({ entries: 2, deleted: 0 });

  const second = await syncDevice(browser, cookie);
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
  const first = await syncDevice(browser, cookie, {
    favorites: [favorite('Home', uuid(1))],
  });
  await expect.poll(server).toEqual({ entries: 1, deleted: 0 });
  const second = await syncDevice(browser, cookie, {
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
  const idle = await syncDevice(browser, null, { routes: [record()] }, false);
  const ended = await syncDevice(browser, null, { routes: [record()] });
  await expect.poll(() => syncState(ended)).toMatchObject({ active: false });
  const after = asked.get(ended)!();
  // Proving that no request follows takes time on purpose.
  await idle.waitForTimeout(3_000);
  expect(asked.get(idle)!()).toBe(0);
  expect(asked.get(ended)!()).toBe(after);
});
