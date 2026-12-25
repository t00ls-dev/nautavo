import { readFile } from 'node:fs/promises';
import {
  test,
  expect,
  type Browser,
  type Page,
  type Request,
} from '@playwright/test';
import {
  libraryKey,
  portable,
  UNDATED,
  type LibraryRow,
  type SavedRoute,
} from '../src/saved-routes';
import {
  PAGE_BYTES,
  SYNC_PATH,
  type SyncEntry,
  type SyncKind,
  type SyncResult,
} from '../src/sync-format';
import {
  anotherTab,
  CookieJar,
  closeDevices,
  device,
  openAccount,
  patchSyncState,
  putRows,
  syncState,
} from './account-browser';
import {
  ask,
  count,
  env,
  resetAccounts,
  signedIn,
  startAccounts,
  stopAccounts,
  userId,
} from './account-harness';
import {
  libraryEntry,
  libraryOf,
  mockTurnDirections,
  openSavedRoutes,
  openTab,
  replaceInApp,
  routeBeforeTurns,
  openArea,
} from './app-helpers';
import { bodyOf, favorite, record, uuid } from './library-fixture';

// The sync of saved routes and favorites between two devices (two browser
// contexts), each talking to the real Worker on a local D1 through this test,
// which adds the account's session cookie. Here a device is signed in by
// marking its sync as active; account.spec.ts signs in through Settings.

test.beforeAll(startAccounts);
test.afterAll(stopAccounts);
test.beforeEach(resetAccounts);
// Before the local D1 stops: no device syncs with it once a test ends.
test.afterEach(closeDevices);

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

// Entries this version cannot read (#444): a later version's format, which
// a test reads by swapping the app's reader, and a body nothing reads.
const T0 = '2026-12-01T00:00:00.000Z';
const T1 = '2026-12-05T00:00:00.000Z';
const T2 = '2026-12-06T00:00:00.000Z';
const T3 = '2026-12-10T00:00:00.000Z';
const NOTHING_READS = 'bm90IGRlZmxhdGU';

/** A route as a later version might send it: its state at version 9. */
function laterRoute(id: string, name: string, changedAt: string): SyncEntry {
  const route = record();
  const later = {
    ...route,
    id,
    name,
    key: libraryKey(name),
    updatedAt: changedAt,
    changedAt,
    state: { ...route.state, name, version: 9 },
  };
  return {
    id,
    kind: 'route',
    changedAt,
    deleted: false,
    body: bodyOf(JSON.stringify(later)),
  };
}
/** `row` as a device sends it to the account. */
const sent = (kind: SyncKind, row: LibraryRow & { id: string }): SyncEntry => ({
  id: row.id,
  kind,
  changedAt: row.changedAt,
  deleted: false,
  body: bodyOf(JSON.stringify(row)),
});
/** An entry whose body no version reads. */
const unreadable = (id: string, kind: SyncKind, changedAt = T1): SyncEntry => ({
  id,
  kind,
  changedAt,
  deleted: false,
  body: NOTHING_READS,
});
/** A copy of the route `id` on the device, from before. */
const localCopy = (id: string, name: string, changedAt = T0): SavedRoute => {
  const route = record();
  return {
    ...route,
    id,
    name,
    key: libraryKey(name),
    state: { ...route.state, name },
    changedAt,
    updatedAt: changedAt,
  };
};

/** Writes `changes` to the account as another device would. */
async function fromAnotherDevice(cookie: string, changes: SyncEntry[]) {
  const answer = await ask(SYNC_PATH, { cookie, body: { changes } });
  const { results } = (await answer.json()) as { results: SyncResult[] };
  expect(results.map((result) => result.status)).toEqual(
    changes.map(() => 'accepted'),
  );
}

/** What D1 holds of the account's entries, parts included. */
const stored = async () =>
  (
    await env.DB.prepare(
      `SELECT e."id", e."changedAt", e."deleted", e."size", e."revision",
         p."part", p."data"
       FROM "sync_entry" e LEFT JOIN "sync_part" p USING ("userId", "id")
       ORDER BY e."id", p."part"`,
    ).all()
  ).results;

/**
 * A device signed in to the account last signed in (`cookie`), already
 * bound to it, holding `rows`; `requests` lists its sync requests, a send
 * as `POST`; `sends.fail` makes each send fail while true, and `reads` answers
 * a read after a cursor with the status it maps that cursor to.
 */
async function boundDevice(
  browser: Browser,
  cookie: string,
  rows: { routes?: LibraryRow[]; favorites?: LibraryRow[] } = {},
) {
  const requests: string[] = [];
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    rows,
    sync: { active: true, account: await userId(), email: 'ana@example.com' },
    seen: (path) => {
      if (path.startsWith(SYNC_PATH))
        requests.push(path === SYNC_PATH ? 'POST' : path);
    },
  });
  const sends = { fail: false };
  await page.route(`**${SYNC_PATH}`, (route) => {
    if (!sends.fail || route.request().method() !== 'POST')
      return route.fallback();
    requests.push('POST');
    return route.fulfill({ status: 503 });
  });
  const reads = new Map<string, number>();
  await page.route(
    (url) =>
      url.pathname === SYNC_PATH &&
      url.searchParams.has('after') &&
      reads.has(url.searchParams.get('after')!),
    (route) => {
      const from = new URL(route.request().url()).searchParams.get('after')!;
      requests.push(after(from));
      return route.fulfill({ status: reads.get(from)! });
    },
  );
  return { page, requests, sends, reads };
}

/** A sync request that reads the account's changes after `cursor`. */
const after = (cursor: string) =>
  `${SYNC_PATH}?after=${encodeURIComponent(cursor)}`;

/**
 * From now on, the page loads the app with a reader that also reads the
 * later version's format, as after an update; says whether it did.
 */
const readLaterVersion = (page: Page) =>
  replaceInApp(
    page,
    'x.version !== 1 ||',
    '(x.version !== 1 && x.version !== 9) ||',
  );

/** The unread entries the device keeps, as kind and id. */
const unreadIds = async (page: Page) =>
  ((await syncState(page))?.unread ?? []).map(
    (entry) => `${entry.kind} ${entry.id}`,
  );

/** The device's copy of the route `id`, if any. */
const routeHere = async (page: Page, id: string) =>
  (
    (await libraryEntry(page, 'routes')) as (Partial<SavedRoute> & {
      id: string;
    })[]
  ).find((row) => row.id === id);

/** Waits for this page's sync to end with something left unread, as
 * `line` says it: a sync whose sends failed only had its last time. */
async function settledUnread(page: Page, line = 'Not everything synced') {
  await openAccount(page);
  await expect(page.locator('#account-unread')).toBeVisible();
  await expect(page.locator('#account-synced')).toHaveText(line);
  await page.locator('#nav-plan').click();
}

test('an entry this version cannot read stays unread and said so, until it reads', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await fromAnotherDevice(cookie, [
    sent('route', { ...record(), changedAt: T1 }),
    laterRoute(uuid(3), 'Coast ride', T1),
    unreadable(uuid(4), 'favorite'),
  ]);
  // A copy here from before, never sent: older than the account's, so it
  // stays, and is not sent only to be refused.
  const { page, requests } = await boundDevice(browser, cookie, {
    routes: [localCopy(uuid(3), 'Local copy')],
  });
  await expect
    .poll(() => unreadIds(page))
    .toEqual([`route ${uuid(3)}`, `favorite ${uuid(4)}`]);
  const state = (await syncState(page))!;
  expect(state.cursor).toBe(`1:${uuid(4)}`);
  expect(state.unread).toEqual([
    { kind: 'route', id: uuid(3), changedAt: T1, from: '' },
    { kind: 'favorite', id: uuid(4), changedAt: T1, from: '' },
  ]);
  expect((await routeHere(page, uuid(1)))?.name).toBe('Weekend');
  expect(await routeHere(page, uuid(3))).toMatchObject({
    name: 'Local copy',
    changedAt: T0,
  });
  expect(await libraryEntry(page, 'favorites')).toEqual([]);
  await openAccount(page);
  await expect(page.locator('#account-synced')).toHaveText(
    'Not everything synced',
  );
  await expect(page.locator('#account-unread')).toHaveText(
    '2 items on the account could not be read' +
      "We'll try again when you reopen the app.",
  );
  expect(state.lastSync).toBeUndefined();
  const before = await stored();

  // Opened again with the same version: its page is read again, the
  // cursor stays, and nothing is sent.
  requests.length = 0;
  await page.reload();
  await settledUnread(page);
  expect(requests).toEqual([after(state.cursor), after('')]);
  expect((await syncState(page))?.cursor).toBe(state.cursor);

  // After an update that reads the later format: Coast ride arrives; the
  // place nothing reads stays unread, and so does the notice.
  const swap = await readLaterVersion(page);
  await page.reload();
  await expect
    .poll(async () => (await routeHere(page, uuid(3)))?.name)
    .toBe('Coast ride');
  expect(swap.done).toBe(true);
  expect(await unreadIds(page)).toEqual([`favorite ${uuid(4)}`]);
  expect((await syncState(page))?.cursor).toBe(state.cursor);
  await openAccount(page);
  await expect(page.locator('#account-unread-count')).toHaveText(
    '1 place on the account could not be read',
  );
  await expect(page.locator('#account-synced')).toHaveText(
    'Not everything synced',
  );
  expect(await stored()).toEqual(before);

  // A later version of the place that reads settles it.
  await fromAnotherDevice(cookie, [
    sent('favorite', { ...favorite('Office', uuid(4)), changedAt: T2 }),
  ]);
  await page.reload();
  await expect.poll(() => names(page, 'favorites')).toEqual(['Office']);
  expect((await syncState(page))?.unread).toBeUndefined();
  await openAccount(page);
  await expect(page.locator('#account-unread')).toBeHidden();
  await expect(page.locator('#account-synced')).toHaveText(/^Synced at /);
  await page.context().close();
});

test('every page of unread entries has its turn, three a page load', async ({
  browser,
}) => {
  const cookie = await signedIn();
  // Four entries, each read in its own page: the first three, of a page's
  // bytes each, no version reads; the fourth is a later version's.
  const { page, requests } = await boundDevice(browser, cookie);
  const full = (id: string): SyncEntry => ({
    ...unreadable(id, 'route'),
    body: 'A'.repeat(Math.ceil((PAGE_BYTES * 4) / 3)),
  });
  const entries = [
    full(uuid(11)),
    full(uuid(12)),
    full(uuid(13)),
    laterRoute(uuid(14), 'Fourth page', T1),
  ];
  for (const [index, entry] of entries.entries()) {
    await fromAnotherDevice(cookie, [entry]);
    await page.reload();
    await expect
      .poll(async () => (await syncState(page))?.unread?.length)
      .toBe(index + 1);
    await settledUnread(page);
  }
  const state = (await syncState(page))!;
  const pages = state.unread!.map((entry) => entry.from);
  expect(new Set(pages).size).toBe(4);
  expect(state.unread![3]).toMatchObject({ id: uuid(14), from: pages[3] });
  // The last page read again was the fourth: the turn starts from the
  // first.
  await patchSyncState(page, { recheckAfter: pages[3] });
  const before = await stored();

  const swap = await readLaterVersion(page);
  requests.length = 0;
  await page.reload();
  await expect
    .poll(async () => (await syncState(page))?.recheckAfter)
    .toBe(pages[2]);
  await settledUnread(page);
  expect(swap.done).toBe(true);
  expect(requests).toEqual([
    after(state.cursor),
    ...pages.slice(0, 3).map(after),
  ]);
  expect(await routeHere(page, uuid(14))).toBeUndefined();

  // The next page load goes on from the fourth page, then round.
  requests.length = 0;
  await page.reload();
  await expect
    .poll(async () => (await routeHere(page, uuid(14)))?.name)
    .toBe('Fourth page');
  await settledUnread(page);
  expect(requests).toEqual([
    after(state.cursor),
    after(pages[3]),
    after(pages[0]),
    after(pages[1]),
  ]);
  expect(await unreadIds(page)).toEqual(
    [11, 12, 13].map((n) => `route ${uuid(n)}`),
  );
  expect((await syncState(page))?.cursor).toBe(state.cursor);
  expect(await stored()).toEqual(before);
  await page.context().close();
});

test('an edit made here later is kept, and settles its entry only once the account takes it', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await fromAnotherDevice(cookie, [
    laterRoute(uuid(3), 'Coast ride', T1),
    unreadable(uuid(4), 'favorite'),
  ]);
  const confirmed = { ...localCopy(uuid(3), 'Local copy'), syncedAt: T0 };
  const { page, requests, sends } = await boundDevice(browser, cookie, {
    routes: [confirmed],
  });
  await expect.poll(() => unreadIds(page)).toHaveLength(2);
  // Edited here after the account's version, while sends fail.
  const edited = localCopy(uuid(3), 'Edited here', T3);
  await putRows(page, { routes: [edited] });
  sends.fail = true;
  await readLaterVersion(page);
  requests.length = 0;
  await page.reload();
  await settledUnread(page, 'Not synced yet');
  expect(requests).toContain('POST');
  expect(requests).toContain(after(''));
  expect(await routeHere(page, uuid(3))).toEqual(edited);
  expect(await unreadIds(page)).toEqual([
    `route ${uuid(3)}`,
    `favorite ${uuid(4)}`,
  ]);
  await openAccount(page);
  await expect(page.locator('#account-unread-count')).toHaveText(
    '2 items on the account could not be read',
  );

  // The account takes the edit: only its entry is settled.
  sends.fail = false;
  await page.reload();
  await expect.poll(() => unreadIds(page)).toEqual([`favorite ${uuid(4)}`]);
  expect(await routeHere(page, uuid(3))).toMatchObject({
    name: 'Edited here',
    changedAt: T3,
    syncedAt: T3,
  });
  await openAccount(page);
  await expect(page.locator('#account-unread-count')).toHaveText(
    '1 place on the account could not be read',
  );
  await page.context().close();
});

test('a deletion made here later is never undone, sent or not, and settles only its entry', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await fromAnotherDevice(cookie, [
    laterRoute(uuid(3), 'Coast ride', T1),
    unreadable(uuid(4), 'favorite'),
  ]);
  const { page, requests, sends } = await boundDevice(browser, cookie, {
    routes: [{ ...localCopy(uuid(3), 'Local copy'), syncedAt: T0 }],
  });
  await expect.poll(() => unreadIds(page)).toHaveLength(2);
  const mark = { id: uuid(3), deleted: true as const, changedAt: T3 };
  await putRows(page, { routes: [mark] });
  sends.fail = true;
  await readLaterVersion(page);
  requests.length = 0;
  await page.reload();
  await settledUnread(page, 'Not synced yet');
  expect(requests).toContain('POST');
  expect(requests).toContain(after(''));
  expect(await routeHere(page, uuid(3))).toEqual(mark);
  expect(await unreadIds(page)).toHaveLength(2);

  // The account takes the deletion: the mark goes, and only its entry is
  // settled; read again later, nothing comes back.
  sends.fail = false;
  await page.reload();
  await expect.poll(() => unreadIds(page)).toEqual([`favorite ${uuid(4)}`]);
  expect(await routeHere(page, uuid(3))).toBeUndefined();
  requests.length = 0;
  await page.reload();
  await settledUnread(page);
  expect(requests).toContain(after(''));
  expect(await routeHere(page, uuid(3))).toBeUndefined();
  expect(await unreadIds(page)).toEqual([`favorite ${uuid(4)}`]);
  await page.context().close();
});

test('a deletion the account already has is never undone, with nothing here to compare', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await fromAnotherDevice(cookie, [laterRoute(uuid(3), 'Coast ride', T1)]);
  const { page } = await boundDevice(browser, cookie);
  await expect.poll(() => unreadIds(page)).toEqual([`route ${uuid(3)}`]);
  const unread = (await syncState(page))!.unread!;
  // Deleted on another device, then this one opens with a reader that
  // reads the later format: the deletion comes, and nothing else.
  await fromAnotherDevice(cookie, [
    { id: uuid(3), kind: 'route', changedAt: T2, deleted: true },
  ]);
  await readLaterVersion(page);
  await page.reload();
  await expect
    .poll(async () => (await syncState(page))?.unread)
    .toBeUndefined();
  expect(await routeHere(page, uuid(3))).toBeUndefined();
  // Even with the entry still kept as unread, reading its page again finds
  // the deletion and never the route.
  await patchSyncState(page, { unread });
  await page.reload();
  await expect
    .poll(async () => (await syncState(page))?.unread)
    .toBeUndefined();
  expect(await routeHere(page, uuid(3))).toBeUndefined();
  await openAccount(page);
  await expect(page.locator('#account-unread')).toBeHidden();
  await page.context().close();
});

test('unread entries belong to their account', async ({ browser }) => {
  const cookie = await signedIn();
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: {
      active: true,
      account: 'another-account',
      cursor: `4:${uuid(9)}`,
      unread: [{ kind: 'route', id: uuid(9), changedAt: T1, from: '' }],
      recheckAfter: '',
    },
  });
  await expect
    .poll(async () => (await syncState(page))?.account)
    .toBe(await userId());
  const state = (await syncState(page))!;
  expect(state.unread).toBeUndefined();
  expect(state.recheckAfter).toBeUndefined();
  await openAccount(page);
  await expect(page.locator('#account-unread')).toBeHidden();
  await page.context().close();
});

test('a read again that fails leaves its entry unread and lets the sends go on', async ({
  browser,
}) => {
  const cookie = await signedIn();
  const other = { ...localCopy(uuid(5), 'Other route', T1), syncedAt: T1 };
  await fromAnotherDevice(cookie, [
    laterRoute(uuid(3), 'Coast ride', T1),
    sent('route', other),
  ]);
  const { page, requests, reads } = await boundDevice(browser, cookie, {
    routes: [{ ...other }],
  });
  await expect.poll(() => unreadIds(page)).toEqual([`route ${uuid(3)}`]);
  await settledUnread(page);
  const { cursor, unread } = (await syncState(page))!;
  // Another route edited here; the page of the unread one fails for now.
  const edited = localCopy(uuid(5), 'Other route edited', T3);
  await putRows(page, { routes: [edited] });
  reads.set('', 503);
  await readLaterVersion(page);
  requests.length = 0;
  await page.reload();
  await expect
    .poll(async () => (await routeHere(page, uuid(5)))?.syncedAt)
    .toBe(T3);
  await settledUnread(page);
  expect(requests).toEqual([after(cursor), after(''), 'POST']);
  const state = (await syncState(page))!;
  expect(state.unread).toEqual(unread);
  expect(state.recheckAfter).toBe('');
  expect(state.cursor).toBe(cursor);
  expect(state.lastSync).toBeUndefined();
  expect(await routeHere(page, uuid(3))).toBeUndefined();
  await openAccount(page);
  await expect(page.locator('#account-unread-count')).toHaveText(
    '1 route on the account could not be read',
  );
  await expect(page.locator('#account-synced')).toHaveText(
    'Not everything synced',
  );
  await page.context().close();
});

test('a page that keeps failing does not take the turn of the others', async ({
  browser,
}) => {
  const cookie = await signedIn();
  const { page, reads } = await boundDevice(browser, cookie);
  // Two entries a later version wrote, each read in its own page.
  for (const [index, entry] of [
    laterRoute(uuid(3), 'First page', T1),
    laterRoute(uuid(4), 'Second page', T1),
  ].entries()) {
    await fromAnotherDevice(cookie, [entry]);
    await page.reload();
    await expect
      .poll(async () => (await syncState(page))?.unread?.length)
      .toBe(index + 1);
    await settledUnread(page);
  }
  const pages = (await syncState(page))!.unread!.map((entry) => entry.from);
  // The first page fails at every page load, and has the turn first.
  reads.set(pages[0], 503);
  await patchSyncState(page, { recheckAfter: pages[1] });
  await readLaterVersion(page);
  await page.reload();
  await expect
    .poll(async () => (await syncState(page))?.recheckAfter)
    .toBe(pages[0]);
  await settledUnread(page);
  expect(await unreadIds(page)).toHaveLength(2);
  // The next page load starts with the second page, which reads.
  await page.reload();
  await expect
    .poll(async () => (await routeHere(page, uuid(4)))?.name)
    .toBe('Second page');
  await settledUnread(page);
  expect(await unreadIds(page)).toEqual([`route ${uuid(3)}`]);
  await page.context().close();
});

test('an ended session while reading again sends nothing', async ({
  browser,
}) => {
  const cookie = await signedIn();
  const other = { ...localCopy(uuid(5), 'Other route', T1), syncedAt: T1 };
  await fromAnotherDevice(cookie, [
    laterRoute(uuid(3), 'Coast ride', T1),
    sent('route', other),
  ]);
  const { page, requests, reads } = await boundDevice(browser, cookie, {
    routes: [{ ...other }],
  });
  await expect.poll(() => unreadIds(page)).toEqual([`route ${uuid(3)}`]);
  await settledUnread(page);
  const { cursor, unread } = (await syncState(page))!;
  const edited = localCopy(uuid(5), 'Other route edited', T3);
  await putRows(page, { routes: [edited] });
  reads.set('', 401);
  requests.length = 0;
  await page.reload();
  await expect.poll(async () => (await syncState(page))?.active).toBe(false);
  // Proving that no send follows takes time on purpose.
  await page.waitForTimeout(3_000);
  expect(requests).toEqual([after(cursor), after('')]);
  expect(await routeHere(page, uuid(5))).toEqual(edited);
  expect((await syncState(page))?.unread).toEqual(unread);
  const server = await env.DB.prepare(
    'SELECT "changedAt" FROM "sync_entry" WHERE "id" = ?1',
  )
    .bind(uuid(5))
    .first<{ changedAt: string }>();
  expect(server?.changedAt).toBe(T1);
  await page.context().close();
});

// A backup restored on a device that syncs, or will (#441): each entry keeps
// the backup's date, and the account's later changes of it win.

const X = uuid(41);
const IMPORTED = 'Imported 1 route. Existing names were kept.';
const IMPORTED_SYNCED = `${IMPORTED} Newer changes on your account, deletions included, prevail.`;

/** A backup file of `routes`, as plain data: a date may be changed or left out. */
const backupFile = (routes: Record<string, unknown>[]) =>
  Buffer.from(
    JSON.stringify({
      format: 'nautavo-library',
      version: 1,
      exportedAt: T3,
      routes,
      favorites: [],
    }),
  );
/** The route `X` named `name` as a backup keeps it, with `updatedAt` (none: no date). */
const inBackup = (name: string, updatedAt?: string) => {
  const entry: Record<string, unknown> = portable(localCopy(X, name, T1));
  if (updatedAt === undefined) delete entry.updatedAt;
  else entry.updatedAt = updatedAt;
  return entry;
};
/** Restores `file` in Settings and waits for `message`. */
async function restore(page: Page, file: Buffer, message: string) {
  await openArea(page, 'settings');
  await page.locator('#restore-routes').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: file,
  });
  await expect(page.locator('#backup-status')).toHaveText(message);
  await page.locator('#nav-plan').click();
}
/** The account's index row of the entry `id`. */
const onAccountOf = (id: string) =>
  env.DB.prepare(
    'SELECT "changedAt", "deleted" FROM "sync_entry" WHERE "id" = ?1',
  )
    .bind(id)
    .first<{ changedAt: string; deleted: number }>();
const onAccount = () => onAccountOf(X);
/** Every change `page` sends to the account, as sent. */
function sends(page: Page) {
  const changes: SyncEntry[] = [];
  page.on('request', (request) => {
    if (
      request.method() === 'POST' &&
      new URL(request.url()).pathname === SYNC_PATH
    )
      changes.push(
        ...(JSON.parse(request.postData()!) as { changes: SyncEntry[] })
          .changes,
      );
  });
  return changes;
}
/** The account's X, as another device edited it at T2. */
const editedElsewhere = (cookie: string) =>
  fromAnotherDevice(cookie, [
    sent('route', localCopy(X, 'Coast ride edited', T2)),
  ]);
/** The account's X, saved at T1 and deleted on another device at T2. */
const deletedElsewhere = async (cookie: string) => {
  await fromAnotherDevice(cookie, [
    sent('route', localCopy(X, 'Coast ride', T1)),
  ]);
  await fromAnotherDevice(cookie, [
    { id: X, kind: 'route', changedAt: T2, deleted: true },
  ]);
};
/** Signs in a device with no record of an account yet, and waits for its sync. */
async function signInLater(page: Page) {
  await putRows(page, {}, { active: true });
  await page.reload();
  await expect.poll(async () => (await syncState(page))?.lastSync).toBeTruthy();
}
/**
 * Holds the first sync request of `page` that `match` picks until
 * `release`; `reached` resolves once it is held.
 */
async function hold(page: Page, match: (request: Request) => boolean) {
  let release = () => undefined as void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  let reach = () => undefined as void;
  const reached = new Promise<void>((resolve) => (reach = resolve));
  let held = false;
  await page.route(
    (url) => url.pathname === SYNC_PATH,
    async (route) => {
      if (held || !match(route.request())) return route.fallback();
      held = true;
      reach();
      await gate;
      return route.fallback();
    },
  );
  return { reached, release: () => release() };
}
/** Waits for a sync of `page` that ends after `since` (its last time). */
const syncedAfter = (page: Page, since: string | undefined) =>
  expect
    .poll(async () => (await syncState(page))?.lastSync ?? '')
    .not.toBe(since ?? '');

test('a restored backup keeps its date: a later edit on the account wins, and a device with no account still gets it', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await editedElsewhere(cookie);
  const page = await device(browser, { jar: new CookieJar(cookie) });
  await restore(page, backupFile([inBackup('Coast ride', T1)]), IMPORTED);
  // With no account, the backup's copy is here, with its own date.
  expect(await routeHere(page, X)).toMatchObject({
    name: 'Coast ride',
    changedAt: T1,
  });
  await signInLater(page);
  await expect
    .poll(async () => (await routeHere(page, X))?.name)
    .toBe('Coast ride edited');
  expect(await onAccount()).toEqual({ changedAt: T2, deleted: 0 });
  await page.context().close();
});

for (const [label, updatedAt, kept] of [
  ['newer', T3, T3],
  // 02:00 UTC on December 6: later than T2, though its text sorts before it.
  [
    'newer in another zone',
    '2026-12-05T23:00:00-03:00',
    '2026-12-06T02:00:00.000Z',
  ],
] as const)
  test(`a backup's copy ${label} than the account's wins`, async ({
    browser,
  }) => {
    const cookie = await signedIn();
    await editedElsewhere(cookie);
    const page = await device(browser, { jar: new CookieJar(cookie) });
    await restore(
      page,
      backupFile([inBackup('Coast ride', updatedAt)]),
      IMPORTED,
    );
    await signInLater(page);
    await expect.poll(async () => (await onAccount())?.changedAt).toBe(kept);
    expect(await routeHere(page, X)).toMatchObject({
      name: 'Coast ride',
      syncedAt: kept,
    });
    await page.context().close();
  });

for (const [label, account] of [
  ['a later edit', editedElsewhere],
  ['a deletion', deletedElsewhere],
] as const)
  test(`an entry with no date, backed up again and restored on another profile, never wins over ${label} on the account`, async ({
    browser,
  }) => {
    const cookie = await signedIn();
    await account(cookie);
    const before = await onAccount();
    // Imported with no date, then backed up from this profile.
    const first = await device(browser);
    await restore(first, backupFile([inBackup('Coast ride')]), IMPORTED);
    expect(await routeHere(first, X)).toMatchObject({ changedAt: UNDATED });
    await openArea(first, 'settings');
    const [download] = await Promise.all([
      first.waitForEvent('download'),
      first.locator('#backup-routes').click(),
    ]);
    const file = await readFile(await download.path());
    const backup = JSON.parse(file.toString()) as {
      routes: Record<string, unknown>[];
    };
    // The time it was imported, shown here, is no date of an edit.
    expect(backup.routes[0]).toMatchObject({ id: X });
    expect(backup.routes[0]).not.toHaveProperty('updatedAt');
    await first.context().close();
    // Another profile restores that backup, and signs in only then.
    const page = await device(browser, { jar: new CookieJar(cookie) });
    await restore(page, file, IMPORTED);
    await signInLater(page);
    if (label === 'a deletion')
      await expect.poll(() => routeHere(page, X)).toBeUndefined();
    else
      await expect
        .poll(async () => (await routeHere(page, X))?.name)
        .toBe('Coast ride edited');
    expect(await onAccount()).toEqual(before);
    await page.context().close();
  });

test('an entry with no date and no copy on the account imports and syncs as any other', async ({
  browser,
}) => {
  const cookie = await signedIn();
  const page = await device(browser, { jar: new CookieJar(cookie) });
  await restore(page, backupFile([inBackup('Coast ride')]), IMPORTED);
  await signInLater(page);
  await expect
    .poll(async () => (await routeHere(page, X))?.syncedAt)
    .toBe(UNDATED);
  expect(await onAccount()).toEqual({ changedAt: UNDATED, deleted: 0 });
  const other = await syncDevice(browser, cookie);
  await expect.poll(() => names(other, 'routes')).toEqual(['Coast ride']);
  await page.context().close();
  await other.context().close();
});

test('a restore while the account is read never moves the cursor past it, nor brings back what the account deleted', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await deletedElsewhere(cookie);
  const mine = localCopy(uuid(42), 'Hill loop', T3);
  const { page, requests } = await boundDevice(browser, cookie, {
    routes: [mine],
  });
  await expect
    .poll(async () => (await onAccountOf(uuid(42)))?.changedAt)
    .toBe(T3);
  const { cursor, lastSync } = (await syncState(page))!;
  expect(cursor).not.toBe('');
  const changes = sends(page);
  // The read at the next page load waits while the backup is restored.
  const read = await hold(page, (request) => request.method() === 'GET');
  requests.length = 0;
  await page.reload();
  await read.reached;
  await restore(
    page,
    backupFile([inBackup('Coast ride', T1)]),
    IMPORTED_SYNCED,
  );
  expect((await syncState(page))?.cursor).toBe('');
  read.release();
  await expect.poll(() => routeHere(page, X)).toBeUndefined();
  await syncedAfter(page, lastSync);
  // The page read before the restore was not kept: the account was read
  // again from the start, and the deletion stays.
  expect(requests.slice(0, 2)).toEqual([after(cursor), after('')]);
  expect(await onAccount()).toEqual({ changedAt: T2, deleted: 1 });
  expect(changes.filter((change) => change.id === X)).toEqual([]);
  // What was saved here stays as it was.
  expect(await routeHere(page, uuid(42))).toMatchObject({
    name: 'Hill loop',
    changedAt: T3,
    syncedAt: T3,
  });
  await page.context().close();
});

test('a restore between a read and a send sends nothing before the account is read again', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await deletedElsewhere(cookie);
  // An entry no version reads: each page load reads its page again between
  // the read and the sends.
  await fromAnotherDevice(cookie, [unreadable(uuid(43), 'route')]);
  const { page, requests } = await boundDevice(browser, cookie);
  await expect.poll(() => unreadIds(page)).toEqual([`route ${uuid(43)}`]);
  // The initial pull can record the unread entry before its recheck runs.
  // Let this page's sync finish before starting the next page's recorder.
  await settledUnread(page);
  const { cursor, unread } = (await syncState(page))!;
  const changes = sends(page);
  let reads = 0;
  const recheck = await hold(
    page,
    (request) => request.method() === 'GET' && ++reads === 2,
  );
  requests.length = 0;
  await page.reload();
  await recheck.reached;
  await restore(
    page,
    backupFile([inBackup('Coast ride', T1)]),
    IMPORTED_SYNCED,
  );
  recheck.release();
  await expect.poll(() => routeHere(page, X)).toBeUndefined();
  // With an entry unread, no sync says "Synced at": its reads tell.
  await expect
    .poll(() => requests.slice(0, 3))
    .toEqual([after(cursor), after(unread![0].from), after('')]);
  expect(changes.filter((change) => change.id === X)).toEqual([]);
  expect(await onAccount()).toEqual({ changedAt: T2, deleted: 1 });
  await page.context().close();
});

test('a restore while a send is under way leaves its entries out of it, and reads the account again first', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await deletedElsewhere(cookie);
  const { page, requests } = await boundDevice(browser, cookie);
  await expect.poll(async () => (await syncState(page))?.lastSync).toBeTruthy();
  const { cursor } = (await syncState(page))!;
  // An entry saved here waits to be sent; its send waits while the backup
  // is restored.
  await putRows(page, { routes: [localCopy(uuid(44), 'Hill loop', T3)] });
  const changes = sends(page);
  const send = await hold(page, (request) => request.method() === 'POST');
  requests.length = 0;
  await page.reload();
  await send.reached;
  await restore(
    page,
    backupFile([inBackup('Coast ride', T1)]),
    IMPORTED_SYNCED,
  );
  send.release();
  await expect.poll(() => routeHere(page, X)).toBeUndefined();
  await expect
    .poll(async () => (await onAccountOf(uuid(44)))?.changedAt)
    .toBe(T3);
  expect(changes.map((change) => change.id)).toEqual([uuid(44)]);
  expect(requests.slice(0, 3)).toEqual([after(cursor), 'POST', after('')]);
  expect(await onAccount()).toEqual({ changedAt: T2, deleted: 1 });
  await page.context().close();
});

for (const [label, mark, kept] of [
  ['after', T2, true],
  ['before', T0, false],
] as const)
  test(`a deletion made here ${label} the backup's copy ${kept ? 'stays' : 'gives way to it'} on a device with an account`, async ({
    browser,
  }) => {
    const cookie = await signedIn();
    // Signed out, with the deletion still to reach the account.
    const page = await device(browser, {
      jar: new CookieJar(cookie),
      rows: { routes: [{ id: X, deleted: true, changedAt: mark }] },
      sync: { active: false, account: await userId(), cursor: '1:x' },
    });
    await restore(
      page,
      backupFile([inBackup('Coast ride', T1)]),
      kept ? 'Imported 0 routes. Existing names were kept.' : IMPORTED,
    );
    expect(await routeHere(page, X)).toEqual(
      kept
        ? { id: X, deleted: true, changedAt: mark }
        : expect.objectContaining({ name: 'Coast ride', changedAt: T1 }),
    );
    // Read again from the start only when something was added.
    expect((await syncState(page))?.cursor).toBe(kept ? '1:x' : '');
    await page.context().close();
  });

test('a deletion made here comes back with a backup on a device with no account', async ({
  browser,
}) => {
  const page = await device(browser, {
    rows: { routes: [{ id: X, deleted: true, changedAt: T2 }] },
  });
  await restore(page, backupFile([inBackup('Coast ride', T1)]), IMPORTED);
  expect(await routeHere(page, X)).toMatchObject({
    name: 'Coast ride',
    changedAt: T1,
  });
  await page.context().close();
});

for (const [width, language, message] of [
  [
    320,
    'pt',
    '1 rota importada. Os nomes existentes foram mantidos. Alterações mais recentes da conta, inclusive exclusões, prevalecem.',
  ],
  [1280, 'en', IMPORTED_SYNCED],
] as const)
  test(`the import says that the account's newer changes prevail, and it fits at ${width}px in ${language}`, async ({
    browser,
  }) => {
    const cookie = await signedIn();
    const page = await device(browser, {
      jar: new CookieJar(cookie),
      language,
      viewport: { width, height: 800 },
      sync: { active: true, account: await userId(), email: 'ana@example.com' },
    });
    await openArea(page, 'settings');
    await page.locator('#restore-routes').setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: backupFile([inBackup('Coast ride', T1)]),
    });
    const status = page.locator('#backup-status');
    await expect(status).toHaveText(message);
    // Wrapped inside the sheet, never wider than the page.
    const box = (await status.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(await status.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(
      true,
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.context().close();
  });

// Directions the app adds to a saved route on its own (#441).

/** The route `X` named `name` as kept before turn directions, changed at `changedAt`. */
const beforeTurns = (name: string, changedAt: string): SavedRoute => ({
  ...localCopy(X, name, changedAt),
  ...routeBeforeTurns(name),
});
/** Whether the device's copy of `X` has the directions OSRM adds. */
const hasTurns = async (page: Page) =>
  JSON.stringify(await routeHere(page, X)).includes('"modifier":"left"');
/** Opens the saved route `name` and its Itinerary, which adds its directions. */
async function addDirections(page: Page, name: string) {
  await openSavedRoutes(page);
  await page
    .getByRole('button', { name: `Open saved route: ${name}`, exact: true })
    .click();
  await openTab(page, 'itinerary');
  await expect(page.locator('#itinerary li').nth(1)).toContainText('Turn left');
  await expect.poll(() => hasTurns(page)).toBe(true);
}

for (const [label, account] of [
  ['a later edit', editedElsewhere],
  ['a deletion', deletedElsewhere],
] as const)
  test(`directions added on their own to a route restored with no date never win over ${label} on the account`, async ({
    browser,
  }) => {
    const cookie = await signedIn();
    await account(cookie);
    const before = await stored();
    const page = await device(browser, { jar: new CookieJar(cookie) });
    await mockTurnDirections(page);
    const entry: Record<string, unknown> = portable(
      beforeTurns('Coast ride', T1),
    );
    delete entry.updatedAt;
    await restore(page, backupFile([entry]), IMPORTED);
    await addDirections(page, 'Coast ride');
    // Saved here on their own, just after the entry's own time: still no date.
    expect(await routeHere(page, X)).toMatchObject({
      changedAt: '1970-01-01T00:00:00.001Z',
    });
    await signInLater(page);
    if (label === 'a deletion')
      await expect.poll(() => routeHere(page, X)).toBeUndefined();
    else {
      await expect
        .poll(async () => (await routeHere(page, X))?.name)
        .toBe('Coast ride edited');
      expect(await routeHere(page, X)).toMatchObject({
        changedAt: T2,
        syncedAt: T2,
      });
    }
    // The account holds what it held, row and body.
    expect(await stored()).toEqual(before);
    await page.context().close();
  });

test('directions added on their own to a synced route reach the account and the other device', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await fromAnotherDevice(cookie, [
    sent('route', beforeTurns('Coast ride', T1)),
  ]);
  const first = await syncDevice(browser, cookie);
  const second = await syncDevice(browser, cookie);
  for (const page of [first, second])
    await expect
      .poll(async () => (await routeHere(page, X))?.syncedAt)
      .toBe(T1);
  expect(await hasTurns(second)).toBe(false);
  await mockTurnDirections(first);
  await addDirections(first, 'Coast ride');
  // Sent and kept, just after the time the route had.
  await expect
    .poll(async () => (await onAccount())?.changedAt)
    .toBe('2026-12-05T00:00:00.001Z');
  await expect
    .poll(async () => (await routeHere(first, X))?.syncedAt)
    .toBe('2026-12-05T00:00:00.001Z');
  // The other device gets them when it opens again, with no edit.
  await second.reload();
  await expect.poll(() => hasTurns(second)).toBe(true);
  expect(await routeHere(second, X)).toMatchObject({
    name: 'Coast ride',
    changedAt: '2026-12-05T00:00:00.001Z',
    syncedAt: '2026-12-05T00:00:00.001Z',
  });
  await first.context().close();
  await second.context().close();
});

test('directions added on their own never overwrite a later edit made on another device', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await fromAnotherDevice(cookie, [
    sent('route', beforeTurns('Coast ride', T1)),
  ]);
  const page = await syncDevice(browser, cookie);
  await expect.poll(async () => (await routeHere(page, X))?.syncedAt).toBe(T1);
  // Edited on another device after this one last read the account.
  await fromAnotherDevice(cookie, [
    sent('route', beforeTurns('Coast ride edited', T3)),
  ]);
  const before = await stored();
  await mockTurnDirections(page);
  await addDirections(page, 'Coast ride');
  // The next sync takes the edit, and the account keeps it.
  await expect
    .poll(async () => (await routeHere(page, X))?.name)
    .toBe('Coast ride edited');
  expect(await routeHere(page, X)).toMatchObject({
    changedAt: T3,
    syncedAt: T3,
  });
  expect(await stored()).toEqual(before);
  await page.context().close();
});

// "Synced at" is a promise that all of this device is on the account (#543).

/** Saves a favorite `name` as the app does, at a place of its own. */
async function saveHere(page: Page, name: string) {
  const library = await libraryOf(page);
  await library.evaluate(
    (library, name) => library.saveFavorite(name, [-22.93, -43.24]),
    name,
  );
}
/** The names of what waits here to be sent, a deletion as `deleted`. */
const waiting = async (page: Page) =>
  (await libraryOf(page)).evaluate(async (library) =>
    (await library.pendingEntries()).pending.map(({ row }) =>
      'name' in row ? row.name : 'deleted',
    ),
  );
/** The names of the account's favorites, as this device's copies say. */
const accountHas = async (page: Page) => {
  const ids = (
    await env.DB.prepare(
      'SELECT "id" FROM "sync_entry" WHERE "deleted" = 0 AND "kind" = ?1',
    )
      .bind('favorite')
      .all<{ id: string }>()
  ).results.map(({ id }) => id);
  const rows = (await libraryEntry(page, 'favorites')) as {
    id: string;
    name?: string;
  }[];
  return rows
    .flatMap(({ id, name }) => (name && ids.includes(id) ? [name] : []))
    .sort();
};
const syncLine = (page: Page) => page.locator('#account-synced');
/** Shows My account once this page's sync took everything; the time kept. */
async function openSynced(page: Page) {
  await openAccount(page);
  await expect(syncLine(page)).toHaveText(/^Synced at /);
  return (await syncState(page))!.lastSync!;
}
/** Longer than a change waits to be sent, for what must not follow. */
const PAST_TIMERS = 3_000;
/** A read or a send, as `requests` of `boundDevice` lists it. */
const kinds = (requests: string[]) =>
  requests.map((path) => (path === 'POST' ? 'send' : 'read'));

/** The page is shown again, as after another tab or app. */
const shownAgain = (page: Page) =>
  page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

test('the automatic sync asks once when the page opens, after a change or several, and back online', async ({
  browser,
}) => {
  const { page, requests } = await boundDevice(browser, await signedIn());
  await openSynced(page);
  const asked = async (what: () => Promise<unknown>) => {
    requests.length = 0;
    await what();
    // Proving that no request follows takes time on purpose.
    await page.waitForTimeout(PAST_TIMERS);
    return kinds(requests);
  };
  expect(await asked(() => page.reload()), 'opened').toEqual(['read']);
  expect(await asked(() => saveHere(page, 'One')), 'a change').toEqual([
    'read',
    'send',
  ]);
  const several = async () => {
    await saveHere(page, 'Two');
    await saveHere(page, 'Three');
  };
  expect(await asked(several), 'two changes').toEqual(['read', 'send']);
  const offline = async () => {
    await page.context().setOffline(true);
    await saveHere(page, 'Four');
  };
  expect(await asked(offline), 'offline').toEqual([]);
  const online = () => page.context().setOffline(false);
  expect(await asked(online), 'online').toEqual(['read', 'send']);
  expect(await accountHas(page)).toEqual(['Four', 'One', 'Three', 'Two']);
});

test('a page shown again asks only after ten minutes', async ({ browser }) => {
  const { page, requests } = await boundDevice(browser, await signedIn());
  await openSynced(page);
  requests.length = 0;
  const now = Date.now();
  for (const [minutes, reads] of [
    [9, []],
    [11, ['read']],
    [12, ['read']],
  ] as const) {
    await page.clock.setFixedTime(now + minutes * 60_000);
    await shownAgain(page);
    // Proving that no request follows takes time on purpose.
    await page.waitForTimeout(1_000);
    expect(kinds(requests), `after ${minutes} minutes`).toEqual(reads);
  }
});

test('a change made while a send is on its way is not said to be synced until its own sync', async ({
  browser,
}) => {
  const { page, requests } = await boundDevice(browser, await signedIn());
  const lastSync = await openSynced(page);
  const send = await hold(page, (request) => request.method() === 'POST');
  requests.length = 0;
  await saveHere(page, 'One');
  await send.reached;
  await saveHere(page, 'Two');
  // The change's own sync, held as it begins: the first one is over.
  const next = await hold(page, (request) => request.method() === 'GET');
  send.release();
  await next.reached;
  expect(await waiting(page)).toEqual(['Two']);
  expect((await syncState(page))?.lastSync).toBe(lastSync);
  await expect(syncLine(page)).not.toHaveText(/^Synced at /);
  next.release();
  await syncedAfter(page, lastSync);
  await expect(syncLine(page)).toHaveText(/^Synced at /);
  expect(await waiting(page)).toEqual([]);
  expect(await accountHas(page)).toEqual(['One', 'Two']);
  expect(kinds(requests)).toEqual(['read', 'send', 'read', 'send']);
});

test("an edit dated before the account's copy is never said to be synced", async ({
  browser,
}) => {
  const cookie = await signedIn();
  const theirs = { ...favorite('Home', X), changedAt: T3 };
  await fromAnotherDevice(cookie, [sent('favorite', theirs)]);
  const { page, requests } = await boundDevice(browser, cookie);
  const lastSync = await openSynced(page);
  // As a device whose clock is behind writes it, the account's copy read.
  await putRows(page, {
    favorites: [{ ...theirs, name: 'Home edited', changedAt: T1 }],
  });
  requests.length = 0;
  await page.reload();
  await openAccount(page);
  await expect.poll(() => kinds(requests)).toEqual(['read', 'send', 'read']);
  // Proving that no request follows takes time on purpose.
  await page.waitForTimeout(PAST_TIMERS);
  expect(kinds(requests)).toEqual(['read', 'send', 'read']);
  expect(await waiting(page)).toEqual(['Home edited']);
  expect((await syncState(page))?.lastSync).toBe(lastSync);
  await expect(syncLine(page)).toHaveText(/^Last synced /);
  // Nor when the page is shown again before its ten minutes.
  requests.length = 0;
  await shownAgain(page);
  await page.waitForTimeout(500);
  expect(requests).toEqual([]);
});

test('a refused deletion leaves the sync complete only when the account holds no copy', async ({
  browser,
}) => {
  const cookie = await signedIn();
  for (const [held, complete] of [
    [false, true],
    [true, false],
    [undefined, false],
  ] as const) {
    const { page, requests } = await boundDevice(browser, cookie);
    await openSynced(page);
    await patchSyncState(page, { lastSync: T0 });
    await putRows(page, {
      favorites: [{ id: X, deleted: true, changedAt: T1 }],
    });
    await page.route(`**${SYNC_PATH}`, (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({
            json: { results: [{ id: X, status: 'limit', held }] },
          })
        : route.fallback(),
    );
    requests.length = 0;
    await page.reload();
    await openAccount(page);
    await page.waitForTimeout(PAST_TIMERS);
    const now = (await syncState(page))?.lastSync;
    expect(now === T0, `held ${held}`).toBe(!complete);
    await expect(syncLine(page), `held ${held}`).toHaveText(
      complete ? /^Synced at / : /^Last synced /,
    );
    // Read again, by the same rule.
    await openArea(page, 'plan');
    await openAccount(page);
    await page.waitForTimeout(300);
    await expect(syncLine(page), `held ${held}`).toHaveText(
      complete ? /^Synced at / : /^Last synced /,
    );
    // The mark stays, to be sent again.
    expect(await waiting(page)).toEqual(['deleted']);
    await page.context().close();
  }
});

test('an entry renamed by what a stale answer brought is not said to be synced until it is sent', async ({
  browser,
}) => {
  const cookie = await signedIn();
  const { page, requests } = await boundDevice(browser, cookie);
  await openSynced(page);
  const mine = { ...favorite('Home', X), changedAt: T1 };
  await putRows(page, {
    favorites: [
      mine,
      { ...favorite('Office', uuid(5)), changedAt: T1, syncedAt: T1 },
    ],
  });
  await patchSyncState(page, { lastSync: T0 });
  const send = await hold(page, (request) => request.method() === 'POST');
  requests.length = 0;
  await page.reload();
  await send.reached;
  // Meanwhile another device gives it the name of the other place here.
  await fromAnotherDevice(cookie, [
    sent('favorite', { ...mine, name: 'Office', changedAt: T3 }),
  ]);
  send.release();
  await expect.poll(() => waiting(page)).toEqual(['Office (2)']);
  await openAccount(page);
  await page.waitForTimeout(PAST_TIMERS);
  expect(kinds(requests)).toEqual(['read', 'send', 'read']);
  expect((await syncState(page))?.lastSync).toBe(T0);
  await expect(syncLine(page)).toHaveText(/^Last synced /);
  await page.reload();
  await openSynced(page);
  expect(await waiting(page)).toEqual([]);
});

test('the time is kept only for the sign-in the sync began with', async ({
  browser,
}) => {
  const cookie = await signedIn();
  const { page } = await boundDevice(browser, cookie);
  await openSynced(page);
  // Another sign-in while the account is read.
  await patchSyncState(page, { signedInAt: T1, lastSync: T0 });
  const read = await hold(page, (request) => request.method() === 'GET');
  await page.reload();
  await read.reached;
  await patchSyncState(page, { signedInAt: T2 });
  read.release();
  await openAccount(page);
  await page.waitForTimeout(1_000);
  expect((await syncState(page))?.lastSync).toBe(T0);
  await expect(syncLine(page)).not.toHaveText(/^Synced /);
});

test("another tab's sync is the last one, never said to be this page's", async ({
  browser,
}) => {
  const cookie = await signedIn();
  const { page } = await boundDevice(browser, cookie);
  await openSynced(page);
  // Each tab with a sync of its own; then one more in the first.
  const tab = await anotherTab(page, new CookieJar(cookie));
  const since = await openSynced(tab);
  await saveHere(page, 'One');
  await syncedAfter(page, since);
  await openArea(tab, 'plan');
  await openAccount(tab);
  await expect(syncLine(tab)).toHaveText(/^Last synced at /);
  await expect(syncLine(page)).toHaveText(/^Synced at /);
});

for (const [what, unsent] of [
  ['closed before its sync', 'closed'],
  ['whose sync failed', 'failed'],
] as const)
  test(`a change of another tab ${what} is not said to be synced`, async ({
    browser,
  }) => {
    const cookie = await signedIn();
    const { page, requests } = await boundDevice(browser, cookie);
    // Only one tab syncs at a time: the first one's ends before the next.
    await openSynced(page);
    const tab = await anotherTab(page, new CookieJar(cookie));
    const since = await openSynced(tab);
    await saveHere(page, 'One');
    await syncedAfter(page, since);
    await expect(syncLine(page)).toHaveText(/^Synced at /);
    const { lastSync } = (await syncState(page))!;

    let failures = 0;
    await tab.route(`**${SYNC_PATH}**`, (route) => {
      failures++;
      return route.fulfill({ status: 503 });
    });
    await saveHere(tab, 'Two');
    if (unsent === 'closed') await tab.close();
    else {
      await expect.poll(() => failures).toBe(1);
      await expect(syncLine(tab)).toHaveText(/^Last synced at /);
    }
    requests.length = 0;
    // Left and come back to.
    await openArea(page, 'plan');
    await openAccount(page);
    await expect(syncLine(page)).toHaveText(/^Last synced at /);
    // Proving that nothing is asked takes time on purpose.
    await page.waitForTimeout(PAST_TIMERS);
    expect(requests).toEqual([]);
    expect(await waiting(page)).toEqual(['Two']);
    expect((await syncState(page))!.lastSync).toBe(lastSync);
  });

test('the time of a sync is refused while anything here is missing from the account', async ({
  browser,
}) => {
  const { page } = await boundDevice(browser, await signedIn());
  await openSynced(page);
  const mark = { kind: 'favorite' as const, id: X, changedAt: T1 };
  const marked = async (
    rows: { favorites?: LibraryRow[] },
    state: Parameters<typeof patchSyncState>[1] = {},
    absent: (typeof mark)[] = [],
  ) => {
    await patchSyncState(page, {
      active: true,
      signedInAt: T1,
      lastSync: T0,
      unread: [],
      ...state,
    });
    await putRows(page, rows);
    const kept = await (
      await libraryOf(page)
    ).evaluate(
      (library, [at, signedInAt, absent]) =>
        library.markSynced(at, signedInAt, absent),
      [T3, T1, absent] as const,
    );
    expect((await syncState(page))?.lastSync).toBe(kept ? T3 : T0);
    return kept;
  };
  expect(await marked({})).toBe(true);
  expect(await marked({}, { signedInAt: T2 })).toBe(false);
  expect(await marked({}, { active: false })).toBe(false);
  expect(await marked({}, { unread: [{ ...mark, from: '' }] })).toBe(false);
  const deleted = { id: X, deleted: true as const, changedAt: T1 };
  expect(await marked({ favorites: [deleted] })).toBe(false);
  expect(await marked({}, {}, [mark])).toBe(true);
  // A later deletion of it is another one.
  expect(
    await marked({ favorites: [{ ...deleted, changedAt: T2 }] }, {}, [mark]),
  ).toBe(false);
  // An entry the account does not have is never settled by its refusal.
  expect(
    await marked(
      { favorites: [{ ...favorite('Home', X), changedAt: T1 }] },
      {},
      [mark],
    ),
  ).toBe(false);
});

/** Holds the next whole read of the favorites of `page` after the database
 * answered it, as a large library takes long to be read. */
async function holdLibrary(page: Page) {
  await page.evaluate(() => {
    const store = IDBObjectStore.prototype;
    const own = Object.getOwnPropertyDescriptor(store, 'getAll')!;
    const getAll = own.value as (this: IDBObjectStore) => IDBRequest<unknown[]>;
    store.getAll = function (this: IDBObjectStore) {
      const request = getAll.call(this);
      if (this.name !== 'favorites') return request;
      Object.defineProperty(store, 'getAll', own);
      const late = {
        result: [] as unknown[],
        onsuccess: () => undefined as void,
      };
      request.onsuccess = () => {
        late.result = request.result;
        Object.assign(window, { releaseLibrary: () => late.onsuccess() });
      };
      return late as unknown as typeof request;
    };
  });
  return {
    reached: page.waitForFunction(() => 'releaseLibrary' in window),
    release: () =>
      page.evaluate(() =>
        (window as unknown as { releaseLibrary: () => void }).releaseLibrary(),
      ),
  };
}

test('a read of the account that ends late never undoes what a newer one found', async ({
  browser,
}) => {
  const { page } = await boundDevice(browser, await signedIn());
  await openSynced(page);
  const library = await holdLibrary(page);
  // Each time it is come back to, My account reads again.
  await openArea(page, 'plan');
  await openAccount(page);
  await library.reached;
  // Another tab signs out meanwhile.
  await patchSyncState(page, { active: false });
  await openArea(page, 'plan');
  await openArea(page, 'account');
  await expect(page.locator('#account-in')).toBeHidden();
  await library.release();
  // Proving that nothing changes takes time on purpose.
  await page.waitForTimeout(300);
  await expect(page.locator('#account-in')).toBeHidden();
});
