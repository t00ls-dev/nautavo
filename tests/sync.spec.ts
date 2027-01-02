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
  type SeenFavorite,
  type SyncAccount,
} from '../src/saved-routes';
import {
  PUSH_CHANGES,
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
  deletionStep,
  device,
  mockTurnstile,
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
  heard,
  hearSnackbar,
  libraryEntry,
  libraryOf,
  mockTurnDirections,
  openFavorites,
  setHidden,
  openSavedRoutes,
  openTab,
  pauseClock,
  replaceInApp,
  routeBeforeTurns,
  routeReady,
  saveRoute,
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
  cookie: string | CookieJar,
  rows: { routes?: LibraryRow[]; favorites?: LibraryRow[] } = {},
  language = 'en-US',
) {
  const requests: string[] = [];
  const page = await device(browser, {
    jar: typeof cookie === 'string' ? new CookieJar(cookie) : cookie,
    rows,
    language,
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
  // The line reads the same before the sync starts: its requests first.
  await expect
    .poll(() => requests)
    .toEqual(expect.arrayContaining(['POST', after('')]));
  await settledUnread(page, 'Not synced yet');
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
  // The line reads the same before the sync starts: its requests first.
  await expect
    .poll(() => requests)
    .toEqual(expect.arrayContaining(['POST', after('')]));
  await settledUnread(page, 'Not synced yet');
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
    'pt-BR',
    '1 rota importada. Os nomes existentes foram mantidos. Alterações mais recentes da conta, inclusive exclusões, prevalecem.',
  ],
  [1280, 'en-US', IMPORTED_SYNCED],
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
  await openRoute(page, name);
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

// The version of the account each waiting change was made on (#559): its
// `syncedAt`, there only when that is certain.

const PLACE = [-22.93, -43.24] as const;
/** What the device keeps of `X` in `store`, a deletion as `deleted`. */
async function keptOf(page: Page, store: 'routes' | 'favorites', id = X) {
  const row = ((await libraryEntry(page, store)) as LibraryRow[]).find(
    (row) => row.id === id,
  )!;
  return {
    name: 'deleted' in row ? 'deleted' : row.name,
    syncedAt: row.syncedAt,
    changedAt: row.changedAt,
    waits: row.syncedAt !== row.changedAt,
  };
}
/** The route and the favorite `X` as the account and a device have them. */
const COAST = { ...localCopy(X, 'Coast ride', T1), syncedAt: T1 };
const HOME = {
  ...favorite('Home', X),
  changedAt: T1,
  updatedAt: T1,
  syncedAt: T1,
};
/** A device that has `rows`, all from the account; its sends fail, so what
 * is changed stays waiting. */
async function notSending(
  browser: Browser,
  cookie: string,
  rows: { routes?: LibraryRow[]; favorites?: LibraryRow[] },
) {
  const bound = await boundDevice(browser, cookie, rows);
  bound.sends.fail = true;
  return bound;
}
/** Opens the saved route `name` from the list. */
async function openRoute(page: Page, name: string) {
  await openSavedRoutes(page);
  await page
    .getByRole('button', { name: `Open saved route: ${name}`, exact: true })
    .click();
  await routeReady(page);
}
/** Saves the route on screen over its entry, and waits for it. */
async function saveOver(page: Page, name: string) {
  const before = (await keptOf(page, 'routes')).changedAt;
  await saveRoute(page, name);
  await expect
    .poll(async () => (await keptOf(page, 'routes')).changedAt)
    .not.toBe(before);
}
const undo = (page: Page) =>
  page.locator('#library-status').getByRole('button', { name: 'Undo' }).click();

test('a route saved from the one opened names the version it was opened at, and none after another arrived or a reload', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await fromAnotherDevice(cookie, [sent('route', COAST)]);
  const { page } = await notSending(browser, cookie, { routes: [COAST] });
  await openRoute(page, 'Coast ride');
  // Each save is made on the one before it, and all on the account's.
  for (const name of ['Coast ride one', 'Coast ride two']) {
    await saveOver(page, name);
    expect(await keptOf(page, 'routes')).toMatchObject({
      name,
      syncedAt: T1,
      waits: true,
    });
  }
  // The page opened again only knows the name, and asks for its route.
  await mockTurnDirections(page);
  await page.reload();
  await routeReady(page);
  await saveOver(page, 'Coast ride two');
  expect(await keptOf(page, 'routes')).toMatchObject({
    name: 'Coast ride two',
    syncedAt: undefined,
    waits: true,
  });
  await page.context().close();

  // Another device's edit arrives with the route open: saved over, as ever,
  // with no claim that it was known.
  const { page: other } = await notSending(browser, cookie, {
    routes: [COAST],
  });
  await openRoute(other, 'Coast ride');
  await editedElsewhere(cookie);
  await saveHere(other, 'Anything');
  await expect
    .poll(async () => (await keptOf(other, 'routes')).syncedAt)
    .toBe(T2);
  await saveOver(other, 'Coast ride mine');
  expect(await keptOf(other, 'routes')).toMatchObject({
    name: 'Coast ride mine',
    syncedAt: undefined,
    waits: true,
  });
});

test('a favorite edited names the version its sheet opened at, and none when another arrived meanwhile or it was saved by name', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await fromAnotherDevice(cookie, [sent('favorite', HOME)]);
  const { page } = await notSending(browser, cookie, { favorites: [HOME] });
  const openSheet = async (name: string) => {
    await openFavorites(page);
    await page.getByRole('button', { name: `Edit favorite: ${name}` }).click();
  };
  const save = async (name: string) => {
    await page.locator('#favorite-name').fill(name);
    await page.locator('#favorite-save').click();
    await expect(page.locator('#favorite-dialog')).toBeHidden();
  };
  await openSheet('Home');
  await save('My home');
  expect(await keptOf(page, 'favorites')).toMatchObject({
    name: 'My home',
    syncedAt: T1,
    waits: true,
  });
  // As the account has it again, then a later one under the open sheet.
  await putRows(page, { favorites: [HOME] });
  await page.reload();
  await openSheet('Home');
  await fromAnotherDevice(cookie, [
    sent('favorite', { ...HOME, name: 'Home there', changedAt: T2 }),
  ]);
  await saveHere(page, 'Anything');
  await expect
    .poll(async () => (await keptOf(page, 'favorites')).syncedAt)
    .toBe(T2);
  await save('Home here');
  expect(await keptOf(page, 'favorites')).toMatchObject({
    name: 'Home here',
    syncedAt: undefined,
    waits: true,
  });
  // Added under a name the list has, and chosen to be written over.
  await putRows(page, { favorites: [HOME] });
  await saveHere(page, 'Home', HOME);
  expect(await keptOf(page, 'favorites')).toMatchObject({
    name: 'Home',
    syncedAt: undefined,
    waits: true,
  });
});

test('a deletion and its Undo name the version they were made on, also with a sync between them', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await fromAnotherDevice(cookie, [sent('route', COAST)]);
  const { page, sends } = await notSending(browser, cookie, {
    routes: [COAST],
  });
  const remove = async () => {
    await openSavedRoutes(page);
    await page
      .getByRole('button', { name: 'Delete saved route: Coast ride' })
      .click();
    await expect
      .poll(async () => (await keptOf(page, 'routes')).name)
      .toBe('deleted');
  };
  const back = { name: 'Coast ride', syncedAt: T1, waits: true };
  await remove();
  expect(await keptOf(page, 'routes')).toMatchObject({
    name: 'deleted',
    syncedAt: T1,
    waits: true,
  });
  await undo(page);
  await expect.poll(() => keptOf(page, 'routes')).toMatchObject(back);
  // The account takes the deletion before the Undo: nothing here says any
  // more which version it was made on, and it is sent all the same.
  await remove();
  sends.fail = false;
  await saveHere(page, 'Anything');
  await expect.poll(async () => (await onAccount())?.deleted).toBe(1);
  await expect.poll(() => routeHere(page, X)).toBeUndefined();
  sends.fail = true;
  await undo(page);
  await expect.poll(() => routeHere(page, X)).toBeTruthy();
  expect(await keptOf(page, 'routes')).toMatchObject({
    ...back,
    syncedAt: undefined,
  });
  sends.fail = false;
  await expect.poll(async () => (await onAccount())?.deleted).toBe(0);
  await expect
    .poll(async () => (await keptOf(page, 'routes')).waits)
    .toBe(false);
});

test('a deletion of a version other than the one shown names none', async ({
  browser,
}) => {
  const page = await device(browser, { rows: { favorites: [HOME] } });
  await (
    await libraryOf(page)
  ).evaluate((library, [id, seen]) => library.deleteFavorite(id, seen), [
    X,
    T0,
  ] as const);
  expect(await libraryEntry(page, 'favorites')).toEqual([
    { id: X, deleted: true, changedAt: expect.any(String) as unknown },
  ]);
});

test('directions the app adds to a route since it was opened keep its version, and an edit of another tab does not', async ({
  browser,
}) => {
  const page = await device(browser, { rows: { routes: [COAST] } });
  const saveOpened = async (name: string) => {
    await (
      await libraryOf(page)
    ).evaluate(
      (library, [route, seen, name]) =>
        library.saveNamedRoute(
          { ...route.state, name },
          route.route,
          route.id,
          seen,
        ),
      [COAST, T1, name] as const,
    );
    return keptOf(page, 'routes');
  };
  const directions = async (tab: Page) =>
    (await libraryOf(tab)).evaluate(
      (library, id) => library.markDirectionsChecked(id),
      X,
    );
  await directions(page);
  expect(await saveOpened('Mine')).toMatchObject({
    name: 'Mine',
    syncedAt: T1,
  });
  // Another tab's writes are not known here, whatever they were.
  await putRows(page, { routes: [COAST] });
  await page.reload();
  await directions(await anotherTab(page, new CookieJar()));
  expect(await saveOpened('Over it')).toMatchObject({
    name: 'Over it',
    syncedAt: undefined,
  });
});

for (const change of ['an edit', 'a deletion', 'an Undo'] as const)
  test(`${change} made while a send is on its way names the version that send left on the account`, async ({
    browser,
  }) => {
    const cookie = await signedIn();
    await fromAnotherDevice(cookie, [sent('favorite', HOME)]);
    const { page } = await boundDevice(browser, cookie, { favorites: [HOME] });
    await openSynced(page);
    const library = await libraryOf(page);
    const edit = (name: string, seen: string) =>
      library.evaluate(
        (library, [id, name, seen, [lat, lon]]) =>
          library.editFavorite(id, name, 'home', [lat, lon], undefined, seen),
        [X, name, seen, PLACE] as const,
      );
    const remove = (seen: string) =>
      library.evaluateHandle(
        (library, [id, seen]) => library.deleteFavorite(id, seen),
        [X, seen] as const,
      );
    const send = await hold(page, (request) => request.method() === 'POST');
    const taken = change === 'an Undo' ? await remove(T1) : undefined;
    if (!taken) await edit('Sent', T1);
    await send.reached;
    const { changedAt: sentAt } = await keptOf(page, 'favorites');
    if (taken)
      await page.evaluate(
        ([library, taken]) => library.restoreFavorite(taken!),
        [library, taken] as const,
      );
    else if (change === 'an edit') await edit('Later', sentAt);
    else await remove(sentAt);
    const made = await keptOf(page, 'favorites');
    expect(made.syncedAt).toBe(T1);
    // The change's own sync, held as it begins: the first one is over.
    const next = await hold(page, (request) => request.method() === 'GET');
    send.release();
    await next.reached;
    expect(await keptOf(page, 'favorites')).toEqual({
      ...made,
      syncedAt: sentAt,
      waits: true,
    });
    next.release();
    await expect
      .poll(async () => (await onAccount())?.changedAt)
      .toBe(made.changedAt);
    await expect.poll(() => waiting(page)).toEqual([]);
  });

/** This page's sync is over once it leaves the lock the tabs share. */
const syncOver = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(async () => (await navigator.locks.query()).held!.length),
    )
    .toBe(0);

test("another tab's change made while a send is on its way keeps the version it had, as this page cannot tell", async ({
  browser,
}) => {
  const cookie = await signedIn();
  const { page } = await boundDevice(browser, cookie);
  await openSynced(page);
  const tab = await anotherTab(page, new CookieJar(cookie));
  await openSynced(tab);
  const send = await hold(page, (request) => request.method() === 'POST');
  await saveHere(page, 'Home');
  await send.reached;
  const [first] = (await libraryEntry(page, 'favorites')) as LibraryRow[];
  await saveHere(tab, 'Home', first);
  const [made] = (await libraryEntry(page, 'favorites')) as LibraryRow[];
  send.release();
  await syncOver(page);
  expect((await onAccountOf(made.id))?.changedAt).toBeTruthy();
  expect(await libraryEntry(page, 'favorites')).toEqual([made]);
  expect(made).not.toHaveProperty('syncedAt');
  await saveHere(page, 'Anything');
  await expect.poll(() => waiting(page)).toEqual([]);
});

test('every change waits to be sent, whatever the clock says', async ({
  browser,
}) => {
  const LATE = '2026-12-05T00:00:00.001Z';
  // The clock stands at the very time the account confirmed, and the
  // directions' own time falls on it.
  const page = await device(browser, {
    rows: {
      routes: [COAST, { ...localCopy(uuid(6), 'Hills', T1), syncedAt: LATE }],
      favorites: [HOME],
    },
    now: new Date(T1),
  });
  const library = await libraryOf(page);
  const all = async () => [
    await keptOf(page, 'routes'),
    await keptOf(page, 'favorites'),
  ];
  const at = (name: string, ms: number) => ({
    name,
    syncedAt: T1,
    changedAt: new Date(Date.parse(T1) + ms).toISOString(),
    waits: true,
  });
  await library.evaluate(
    async (library, [id, route, seen, [lat, lon]]) => {
      await library.saveNamedRoute(
        { ...route.state, name: 'Coast ride edited' },
        route.route,
        id,
        seen,
      );
      await library.editFavorite(
        id,
        'My home',
        'home',
        [lat, lon],
        undefined,
        seen,
      );
    },
    [X, COAST, T1, PLACE] as const,
  );
  expect(await all()).toEqual([at('Coast ride edited', 1), at('My home', 1)]);
  const deleted = await library.evaluateHandle(
    async (library, [id, seen]) =>
      [
        (await library.deleteSavedRoute(id, seen))!,
        (await library.deleteFavorite(id, seen))!,
      ] as const,
    [X, LATE] as const,
  );
  expect(await all()).toEqual([at('deleted', 1), at('deleted', 1)]);
  await page.evaluate(
    async ([library, [route, place]]) => {
      await library.restoreSavedRoute(route);
      await library.restoreFavorite(place);
    },
    [library, deleted] as const,
  );
  expect(await all()).toEqual([at('Coast ride edited', 1), at('My home', 1)]);
  await library.evaluate(
    (library, id) => library.markDirectionsChecked(id),
    uuid(6),
  );
  expect(await keptOf(page, 'routes', uuid(6))).toEqual({
    name: 'Hills',
    syncedAt: LATE,
    changedAt: '2026-12-05T00:00:00.002Z',
    waits: true,
  });
});

test('a version of the account that loses to a waiting change is not taken for the one it was made on', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await fromAnotherDevice(cookie, [
    sent('favorite', { ...HOME, name: 'Home there', changedAt: T2 }),
  ]);
  const mine = { ...HOME, name: 'Home here', changedAt: T3 };
  const { page } = await boundDevice(browser, cookie);
  await openSynced(page);
  const send = await hold(page, (request) => request.method() === 'POST');
  await putRows(page, { favorites: [mine] });
  await patchSyncState(page, { cursor: '' });
  await page.reload();
  await send.reached;
  expect((await syncState(page))?.cursor).toBeTruthy();
  expect(await libraryEntry(page, 'favorites')).toEqual([mine]);
  send.release();
  await expect.poll(async () => (await onAccount())?.changedAt).toBe(T3);
});

test('an entry renamed as it arrives names the version that arrived, and waits whatever the clock says', async ({
  browser,
}) => {
  const page = await device(browser, {
    rows: { favorites: [{ ...favorite('Home', uuid(5)), changedAt: T0 }] },
    sync: { active: true, account: 'one' },
    now: new Date(T1),
  });
  await (
    await libraryOf(page)
  ).evaluate(
    (library, entry) =>
      library.applySynced(
        [
          {
            kind: 'favorite',
            id: entry.id,
            changedAt: entry.changedAt,
            entry,
            deleted: false,
          },
        ],
        '',
        'next',
        'one',
      ),
    { ...favorite('Home', X), changedAt: T1 },
  );
  expect(await keptOf(page, 'favorites')).toEqual({
    name: 'Home (2)',
    syncedAt: T1,
    changedAt: '2026-12-05T00:00:00.001Z',
    waits: true,
  });
});

test('another account clears the version of every change, deletions and a late answer included', async ({
  browser,
}) => {
  const page = await device(browser, {
    rows: { routes: [COAST], favorites: [HOME] },
    sync: { account: 'one' },
  });
  const library = await libraryOf(page);
  const deleted = await library.evaluateHandle(
    async (library, [id, seen]) => (await library.deleteSavedRoute(id, seen))!,
    [X, T1] as const,
  );
  await library.evaluate(
    async (library, [id, seen, [lat, lon]]) => {
      await library.editFavorite(
        id,
        'Home',
        'home',
        [lat, lon],
        undefined,
        seen,
      );
    },
    [X, T1, PLACE] as const,
  );
  expect((await keptOf(page, 'routes')).syncedAt).toBe(T1);
  expect((await keptOf(page, 'favorites')).syncedAt).toBe(T1);
  await library.evaluate(
    async (library, [id, sent, changedAt]) => {
      await library.bindSyncAccount('two');
      await library.confirmSent(
        [{ kind: 'favorite', id, sent, changedAt }],
        'one',
      );
    },
    [X, T1, T1] as const,
  );
  for (const store of ['routes', 'favorites'] as const)
    expect(
      ((await libraryEntry(page, store)) as LibraryRow[])[0],
    ).not.toHaveProperty('syncedAt');
  // Nor does the Undo bring the first account's back.
  await page.evaluate(([library, route]) => library.restoreSavedRoute(route), [
    library,
    deleted,
  ] as const);
  expect(await keptOf(page, 'routes')).toMatchObject({
    name: 'Coast ride',
    syncedAt: undefined,
  });
});

// A device that changes account: nothing of the first one's reaches or
// describes what the second one has (#559).

/** Ana's account, a device signed in to it with `rows`, and Bob's account,
 * to change to. */
async function twoAccounts(
  browser: Browser,
  rows: { favorites?: LibraryRow[] } = {},
) {
  const ana = await signedIn();
  const jar = new CookieJar(ana);
  const bound = await boundDevice(browser, jar, rows);
  const anaId = await userId();
  const cookie = await signedIn('bob@example.com');
  const bobId = await userId();
  expect(bobId).not.toBe(anaId);
  return {
    ...bound,
    ana: { cookie: ana, id: anaId },
    bob: { cookie, id: bobId },
    /** The browser's session becomes `cookie`'s, as a sign-in leaves it. */
    session: (cookie: string) =>
      jar.take(new Response(null, { headers: { 'Set-Cookie': cookie } })),
    jar,
  };
}
const bind = async (
  page: Page,
  account: string,
  fields: Partial<SyncAccount> = {},
) =>
  (await libraryOf(page)).evaluate(
    (library, [account, fields]) =>
      library.bindSyncAccount(account, { active: true, ...fields }),
    [account, fields] as const,
  );
/** What a sign-in to `account` does on the device, without its sync. */
const signInHere = (page: Page, account: string) =>
  bind(page, account, { signedInAt: new Date().toISOString() });
/** Whether `account` has the entry `id`, and not as a deletion. */
const hasEntry = async (account: string, id = X) =>
  !!(await env.DB.prepare(
    'SELECT 1 FROM "sync_entry" WHERE "userId" = ?1 AND "id" = ?2 AND "deleted" = 0',
  )
    .bind(account, id)
    .first());
/** The first request of `page` that `method` names is answered at once, for
 * `cookie`, and its answer held until `release`. */
async function holdAnswer(page: Page, cookie: string, method: 'GET' | 'POST') {
  let release = () => undefined as void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  let reach = () => undefined as void;
  const reached = new Promise<void>((resolve) => (reach = resolve));
  let held = false;
  await page.route(
    (url) => url.pathname === SYNC_PATH,
    async (route) => {
      const request = route.request();
      if (held || request.method() !== method) return route.fallback();
      held = true;
      const { pathname, search } = new URL(request.url());
      const body = request.postData();
      const answer = await ask(pathname + search, {
        cookie,
        ...(body !== null ? { body } : {}),
      });
      const text = await answer.text();
      reach();
      await gate;
      return route.fulfill({
        status: answer.status,
        contentType: 'application/json',
        body: text,
      });
    },
  );
  return { reached, release: () => release() };
}

// A sign-out, or a sign-in to another account, that lands while a sync is
// under way stays as it is.

/** What a sign-out leaves of the account's record (`stopSync`). */
const SIGNED_OUT = {
  active: false,
  signedInAt: undefined,
  lastSync: undefined,
};
/**
 * Writes `patch` over the account's record in a transaction made just before
 * the next one that binds the device (the first to write the entries and the
 * record together), so it lands after all that the sync read and before what
 * it writes, as a write of another tab may. `<html data-written>` says it did.
 */
const beforeBind = (page: Page, patch: object) =>
  page.evaluate((patch) => {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with this
    const original = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (names, mode, options) {
      if (mode === 'readwrite' && Array.isArray(names) && names.length === 3) {
        IDBDatabase.prototype.transaction = original;
        const store = original
          .call(this, 'sync', 'readwrite')
          .objectStore('sync');
        const read = store.get('account');
        read.onsuccess = () => {
          store.put({ ...(read.result as object), ...patch });
          document.documentElement.dataset.written = '';
        };
      }
      return original.call(this, names, mode, options);
    };
  }, patch);
const written = (page: Page) =>
  expect(page.locator('html[data-written]')).toHaveCount(1);
/** The next sign-in: to `account`, and the sync of the page that follows. */
async function nextSignIn(page: Page, account: string) {
  await signInHere(page, account);
  await page.reload();
  await expect.poll(async () => (await syncState(page))?.lastSync).toBeTruthy();
}
/** Waits for the sync of the page opening to end. */
async function firstSync(page: Page) {
  await expect.poll(async () => (await syncState(page))?.lastSync).toBeTruthy();
  await syncOver(page);
}
const AWAY = favorite('Away', uuid(7));
const HERE = favorite('Here', uuid(8));

test('a sign-out between the read and the bind of a device with no account stays', async ({
  browser,
}) => {
  const cookie = await signedIn();
  const account = await userId();
  await fromAnotherDevice(cookie, [sent('favorite', AWAY)]);
  const requests: string[] = [];
  let read!: Awaited<ReturnType<typeof hold>>;
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    rows: { routes: [record()], favorites: [HERE] },
    sync: { active: true },
    seen: (path) => {
      if (path.startsWith(SYNC_PATH)) requests.push(path);
    },
    beforeReload: async (page) => {
      read = await hold(page, (request) => request.method() === 'GET');
    },
  });
  await read.reached;
  await beforeBind(page, SIGNED_OUT);
  read.release();
  await written(page);
  await syncOver(page);
  const state = await syncState(page);
  expect(state).toMatchObject({ active: false });
  expect(state).not.toHaveProperty('account');
  expect(requests).toHaveLength(1);
  expect(await names(page, 'favorites')).toEqual(['Here']);
  expect(await names(page, 'routes')).toEqual(['Weekend']);
  expect(await server()).toEqual({ entries: 1, deleted: 0 });

  await nextSignIn(page, account);
  await expect.poll(server).toEqual({ entries: 3, deleted: 0 });
  expect(await names(page, 'favorites')).toEqual(['Away', 'Here']);
});

test('a sign-out between the read and the bind of a page of another account stays', async ({
  browser,
}) => {
  const { page, requests, ana, bob, session } = await twoAccounts(browser);
  await firstSync(page);
  await putRows(page, { favorites: [HERE] });
  session(bob.cookie);
  const read = await hold(page, (request) => request.method() === 'GET');
  await page.reload();
  await read.reached;
  const before = requests.length;
  await beforeBind(page, SIGNED_OUT);
  read.release();
  await written(page);
  await syncOver(page);
  expect(await syncState(page)).toMatchObject({
    active: false,
    account: ana.id,
  });
  expect(requests).toHaveLength(before + 1);
  expect(await names(page, 'favorites')).toEqual(['Here']);
  expect(await server()).toEqual({ entries: 0, deleted: 0 });

  session(ana.cookie);
  await nextSignIn(page, ana.id);
  await expect.poll(() => hasEntry(ana.id, HERE.id)).toBe(true);
  expect(await hasEntry(bob.id, HERE.id)).toBe(false);
});

test('a sign-in to another account between the read and the bind stays, and reads that account whole', async ({
  browser,
}) => {
  const ana = await signedIn();
  const anaId = await userId();
  await fromAnotherDevice(ana, [sent('favorite', AWAY)]);
  const bob = await signedIn('bob@example.com');
  const bobId = await userId();
  const bobs = favorite('Bobs', uuid(9));
  await fromAnotherDevice(bob, [sent('favorite', bobs)]);
  const jar = new CookieJar(ana);
  const requests: string[] = [];
  let read!: Awaited<ReturnType<typeof holdAnswer>>;
  const page = await device(browser, {
    jar,
    rows: { routes: [record()], favorites: [HERE] },
    sync: { active: true },
    seen: (path) => {
      if (path.startsWith(SYNC_PATH))
        requests.push(path === SYNC_PATH ? 'POST' : path);
    },
    beforeReload: async (page) => {
      read = await holdAnswer(page, ana, 'GET');
    },
  });
  await read.reached;
  jar.take(new Response(null, { headers: { 'Set-Cookie': bob } }));
  // Signed out, then in to Bob: a record of its own, from the start.
  await beforeBind(page, {
    active: true,
    account: bobId,
    cursor: '',
    email: 'bob@example.com',
    signedInAt: T1,
  });
  read.release();
  await written(page);
  // The exchange began before this sign-in, so it keeps no time for it.
  await expect.poll(() => requests).toEqual([after(''), 'POST']);
  await syncOver(page);
  expect(await syncState(page)).toMatchObject({
    active: true,
    account: bobId,
  });
  expect(await names(page, 'favorites')).toEqual(['Bobs', 'Here']);
  expect(await names(page, 'routes')).toEqual(['Weekend']);
  expect(await hasEntry(bobId, HERE.id)).toBe(true);
  expect(await hasEntry(bobId, record().id)).toBe(true);
  expect(await hasEntry(anaId, HERE.id)).toBe(false);
});

test('a page that arrives after the sign-out applies nothing and asks nothing more', async ({
  browser,
}) => {
  const { page, requests, ana } = await twoAccounts(browser);
  await firstSync(page);
  await fromAnotherDevice(ana.cookie, [sent('favorite', AWAY)]);
  await putRows(page, { favorites: [HERE] });
  const read = await hold(page, (request) => request.method() === 'GET');
  await page.reload();
  await read.reached;
  await (await libraryOf(page)).evaluate((library) => library.stopSync());
  const before = requests.length;
  const cursor = (await syncState(page))!.cursor;
  read.release();
  await expect.poll(() => requests.length).toBe(before + 1);
  await syncOver(page);
  expect(await names(page, 'favorites')).toEqual(['Here']);
  expect(await syncState(page)).toMatchObject({ active: false, cursor });
  expect(requests).toHaveLength(before + 1);
  expect(await hasEntry(ana.id, HERE.id)).toBe(false);

  await nextSignIn(page, ana.id);
  expect(await names(page, 'favorites')).toEqual(['Away', 'Here']);
  await expect.poll(() => hasEntry(ana.id, HERE.id)).toBe(true);
});

/** One more favorite than a request of a send takes. */
const TWO_SENDS = Array.from({ length: PUSH_CHANGES + 1 }, (_, n) =>
  favorite(`Place ${n}`, uuid(100 + n)),
);
/** How many entries `account` has. */
const entriesOf = async (account: string) =>
  (
    await env.DB.prepare('SELECT "id" FROM "sync_entry" WHERE "userId" = ?1')
      .bind(account)
      .all<{ id: string }>()
  ).results.length;

test('a sign-out between two requests of a send ends it, and nothing more is sent', async ({
  browser,
}) => {
  const { page, requests, ana } = await twoAccounts(browser);
  await firstSync(page);
  await putRows(page, { favorites: TWO_SENDS });
  const send = await holdAnswer(page, ana.cookie, 'POST');
  await page.reload();
  await send.reached;
  const before = requests.length;
  await (await libraryOf(page)).evaluate((library) => library.stopSync());
  send.release();
  await syncOver(page);
  expect(requests).toHaveLength(before);
  expect(await entriesOf(ana.id)).toBe(PUSH_CHANGES);
  expect(await syncState(page)).toMatchObject({ active: false });
  expect(await names(page, 'favorites')).toHaveLength(TWO_SENDS.length);

  await nextSignIn(page, ana.id);
  expect(await entriesOf(ana.id)).toBe(TWO_SENDS.length);
});

test('a sign-in to another account between two requests of a send reads that account before sending it anything', async ({
  browser,
}) => {
  const { page, requests, ana, bob, session } = await twoAccounts(browser);
  await firstSync(page);
  await putRows(page, { favorites: TWO_SENDS });
  const send = await holdAnswer(page, ana.cookie, 'POST');
  await page.reload();
  await send.reached;
  const before = requests.length;
  session(bob.cookie);
  await signInHere(page, bob.id);
  send.release();
  await syncOver(page);
  expect(requests.slice(before)).toEqual([after(''), 'POST', 'POST']);
  expect(await entriesOf(ana.id)).toBe(PUSH_CHANGES);
  expect(await entriesOf(bob.id)).toBe(TWO_SENDS.length);
  expect(await syncState(page)).toMatchObject({
    active: true,
    account: bob.id,
  });
});

for (const next of [
  'another account',
  'another account, signed in to in another tab',
  'the same account again',
] as const)
  test(`a late 401 of the former session leaves the device syncing with ${next}`, async ({
    browser,
  }) => {
    const { page, ana, bob, session, jar } = await twoAccounts(browser);
    await firstSync(page);
    await putRows(page, { favorites: [HERE] });
    // A session the Worker refuses.
    const read = await holdAnswer(page, 'better-auth.session_token=old', 'GET');
    await page.reload();
    await read.reached;
    const to = next === 'the same account again' ? ana : bob;
    session(to.cookie);
    const here = next.endsWith('tab') ? await anotherTab(page, jar) : page;
    await (await libraryOf(here)).evaluate((library) => library.stopSync());
    await signInHere(here, to.id);
    const refused = page.waitForResponse((answer) => answer.status() === 401);
    read.release();
    await (await refused).finished();
    // The new sign-in is synced by this page, with no reload.
    await expect.poll(() => hasEntry(to.id, HERE.id)).toBe(true);
    await firstSync(page);
    expect(await syncState(page)).toMatchObject({
      active: true,
      account: to.id,
    });
  });

test('a sign-in in another tab during the last request of a send is synced when it ends', async ({
  browser,
}) => {
  const { page, requests, ana, bob, session, jar } = await twoAccounts(browser);
  await firstSync(page);
  await putRows(page, { favorites: [HERE] });
  const send = await holdAnswer(page, ana.cookie, 'POST');
  await page.reload();
  await send.reached;
  const before = requests.length;
  const tab = await anotherTab(page, jar);
  session(bob.cookie);
  await signInHere(tab, bob.id);
  send.release();
  await expect.poll(() => hasEntry(bob.id, HERE.id)).toBe(true);
  await firstSync(page);
  expect(requests.slice(before)).toEqual([after(''), 'POST']);
  expect(await syncState(page)).toMatchObject({
    active: true,
    account: bob.id,
  });
});

test('a sign-out while unread entries are read again asks for no more of them', async ({
  browser,
}) => {
  const { page, requests, ana } = await twoAccounts(browser);
  await fromAnotherDevice(ana.cookie, [sent('favorite', AWAY)]);
  await page.reload();
  await expect.poll(() => names(page, 'favorites')).toEqual(['Away']);
  await firstSync(page);
  const unread = ['', '0:x'].map((from, n) => ({
    kind: 'favorite' as const,
    id: uuid(20 + n),
    changedAt: T1,
    from,
  }));
  const { cursor } = (await syncState(page))!;
  await putRows(page, {}, { ...(await syncState(page))!, unread });
  const read = await hold(page, (request) => request.url().endsWith('after='));
  await page.reload();
  await read.reached;
  await (await libraryOf(page)).evaluate((library) => library.stopSync());
  const before = requests.length;
  read.release();
  await expect.poll(() => requests.length).toBe(before + 1);
  await syncOver(page);
  expect(requests).toHaveLength(before + 1);
  expect(await syncState(page)).toMatchObject({ active: false, cursor });
});

for (const change of [
  'a sign-in in this tab',
  'a sign-in in another tab',
  "a sync's answer before it",
  "a sync's answer after it",
  'the same account signed out and in again',
] as const)
  test(`an Undo once the account took the deletion names no version of it, with ${change}`, async ({
    browser,
  }) => {
    const { page, sends, ana, bob, session, jar } = await twoAccounts(browser, {
      favorites: [HOME],
    });
    await fromAnotherDevice(ana.cookie, [sent('favorite', HOME)]);
    await openSynced(page);
    const library = await libraryOf(page);
    const deleted = await library.evaluateHandle(
      async (library, [id, seen]) => (await library.deleteFavorite(id, seen))!,
      [X, T1] as const,
    );
    await expect.poll(() => libraryEntry(page, 'favorites')).toEqual([]);
    await syncOver(page);
    sends.fail = true;
    const same = change.startsWith('the same');
    if (same) {
      await library.evaluate((library) => library.stopSync());
      await bind(page, ana.id);
    } else session(bob.cookie);
    if (change === 'a sign-in in this tab') await bind(page, bob.id);
    else if (change === 'a sign-in in another tab') {
      const tab = await anotherTab(page, jar);
      await bind(tab, bob.id);
      await tab.close();
    }
    const answered = () =>
      expect.poll(async () => (await syncState(page))?.account).toBe(bob.id);
    if (change === "a sync's answer before it") {
      await saveHere(page, 'Anything');
      await answered();
    }
    await page.evaluate(([library, place]) => library.restoreFavorite(place), [
      library,
      deleted,
    ] as const);
    const back = { name: 'Home', syncedAt: undefined, waits: true };
    expect(await keptOf(page, 'favorites')).toMatchObject(back);
    if (!same) {
      await answered();
      await syncOver(page);
      expect(await keptOf(page, 'favorites')).toMatchObject(back);
    }
    sends.fail = false;
    const taken = page.waitForResponse(
      (answer) =>
        answer.ok() &&
        answer.request().method() === 'POST' &&
        new URL(answer.url()).pathname === SYNC_PATH,
    );
    await saveHere(page, 'Something');
    await taken;
    expect(await hasEntry((same ? ana : bob).id)).toBe(true);
  });

test('an Undo of a deletion made from an outdated list names no version, nor one of an earlier account', async ({
  browser,
}) => {
  const page = await device(browser, {
    rows: { favorites: [HOME] },
    sync: { account: 'one' },
  });
  const library = await libraryOf(page);
  const deleted = await library.evaluateHandle(
    async (library, [id, seen]) => (await library.deleteFavorite(id, seen))!,
    [X, T0] as const,
  );
  await library.evaluate((library) => library.bindSyncAccount('two'));
  await page.evaluate(([library, place]) => library.restoreFavorite(place), [
    library,
    deleted,
  ] as const);
  expect(await keptOf(page, 'favorites')).toMatchObject({
    name: 'Home',
    syncedAt: undefined,
    waits: true,
  });
});

for (const edited of [false, true])
  test(`a late answer to a send of an earlier account settles nothing${edited ? ', nor an edit made after it' : ''}, and the account signed in to gets the entry`, async ({
    browser,
  }) => {
    const { page, ana, bob, session } = await twoAccounts(browser);
    await openSynced(page);
    const send = await holdAnswer(page, ana.cookie, 'POST');
    await putRows(page, {
      favorites: [{ ...favorite('Home', X), changedAt: T1 }],
    });
    await saveHere(page, 'Anything');
    await send.reached;
    expect(await hasEntry(ana.id)).toBe(true);
    session(bob.cookie);
    await bind(page, bob.id);
    send.release();
    await syncOver(page);
    const left = { name: 'Home', syncedAt: undefined, waits: true };
    expect(await keptOf(page, 'favorites')).toMatchObject(left);
    if (edited) {
      await (
        await libraryOf(page)
      ).evaluate(
        (library, [id, seen, [lat, lon]]) =>
          library.editFavorite(id, 'Mine', 'home', [lat, lon], undefined, seen),
        [X, T1, PLACE] as const,
      );
      expect(await keptOf(page, 'favorites')).toMatchObject({
        ...left,
        name: 'Mine',
      });
    }
    await saveHere(page, 'Something');
    await expect.poll(() => hasEntry(bob.id)).toBe(true);
    await expect.poll(() => waiting(page)).toEqual([]);
  });

for (const [what, had, known] of [
  ['of an earlier account', true, true],
  ['of an earlier account that is empty', false, true],
  ['of the first account of a device', true, false],
] as const)
  test(`a late read ${what} changes nothing, and the account signed in to is read whole, once`, async ({
    browser,
  }) => {
    const { page, requests, ana, bob, session } = await twoAccounts(browser);
    await openSynced(page);
    if (had)
      await fromAnotherDevice(ana.cookie, [
        sent('favorite', { ...favorite('Of Ana', uuid(8)), changedAt: T1 }),
      ]);
    await fromAnotherDevice(bob.cookie, [sent('favorite', HOME)]);
    await patchSyncState(page, {
      cursor: '',
      ...(known ? {} : { account: undefined }),
    });
    const read = await holdAnswer(page, ana.cookie, 'GET');
    await page.reload();
    await read.reached;
    session(bob.cookie);
    await bind(page, bob.id);
    requests.length = 0;
    read.release();
    await syncOver(page);
    expect(await names(page, 'favorites')).toEqual(['Home']);
    expect(await keptOf(page, 'favorites')).toMatchObject({ syncedAt: T1 });
    expect((await syncState(page))?.account).toBe(bob.id);
    expect(requests).toEqual([after('')]);
    await page.waitForTimeout(PAST_TIMERS);
    expect(requests).toEqual([after('')]);
    expect(await hasEntry(bob.id, uuid(8))).toBe(false);
  });

// "Synced at" is a promise that all of this device is on the account (#543).

/** Saves a favorite `name` as the app does, at a place of its own, over
 * `replaces` where the person chose to. */
async function saveHere(page: Page, name: string, replaces?: SeenFavorite) {
  const library = await libraryOf(page);
  await library.evaluate(
    (library, [name, replaces]) =>
      library.saveFavorite(name, [-22.93, -43.24], 'place', '', replaces),
    [name, replaces] as const,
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
const syncButton = (page: Page) => page.locator('#account-sync');
const syncNote = (page: Page) => page.locator('#account-sync-note');
/** Longer than a press counts as the last one repeated. */
const NOT_REPEATED = 1_100;
/** Counts from now on the exchanges `page` begins with the account, each
 * with the lock its tabs share, whatever requests each one takes. */
async function exchangesOf(page: Page) {
  await page.evaluate(() => {
    const { locks } = navigator;
    const request = locks.request.bind(locks) as (
      name: string,
      options: LockOptions,
      run: LockGrantedCallback<unknown>,
    ) => Promise<unknown>;
    Object.assign(window, { exchanges: 0 });
    locks.request = ((
      name: string,
      options: LockOptions,
      run: LockGrantedCallback<unknown>,
    ) =>
      request(name, options, (lock) => {
        if (lock) (window as unknown as { exchanges: number }).exchanges++;
        return run(lock);
      })) as typeof locks.request;
  });
  return () =>
    page.evaluate(() => (window as unknown as { exchanges: number }).exchanges);
}
/** What a screen reader hears from now on of the sync and in the snackbar,
 * each text as many times as it is said. */
async function hears(page: Page) {
  await page.evaluate(() => {
    const heard: string[] = [];
    Object.assign(window, { heard });
    new MutationObserver((changes) => {
      const regions = new Set(
        changes.map(({ target }) =>
          (target instanceof Element ? target : target.parentElement)?.closest(
            '#account-sync-said, #snackbar [role="status"]',
          ),
        ),
      );
      for (const region of regions)
        if (region?.textContent) heard.push(region.textContent);
    }).observe(document.body, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
  return () =>
    page.evaluate(() => (window as unknown as { heard: string[] }).heard);
}
/** The person comes back to the window of `page`. */
const lookedAt = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new Event('focus')));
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
  await expect(syncNote(page)).toHaveText('Some changes not synced');
  // One press sends it.
  requests.length = 0;
  await syncButton(page).click();
  await expect(syncLine(page)).toHaveText(/^Synced at /);
  await expect(syncNote(page)).toBeHidden();
  expect(kinds(requests)).toEqual(['read', 'send']);
  expect(await waiting(page)).toEqual([]);
  expect(await accountHas(page)).toContain('Office (2)');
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
    const heard = await hears(page);
    // Looked at again, then left and come back to.
    await lookedAt(page);
    await expect(syncLine(page)).toHaveText(/^Last synced at /);
    await expect(syncNote(page)).toHaveText('Some changes not synced');
    await openArea(page, 'plan');
    await openAccount(page);
    await expect(syncLine(page)).toHaveText(/^Last synced at /);
    await expect(syncNote(page)).toHaveText('Some changes not synced');
    // Proving that nothing is asked or said takes time on purpose.
    await page.waitForTimeout(PAST_TIMERS);
    expect(requests).toEqual([]);
    expect(await heard()).toEqual([]);
    expect(await waiting(page)).toEqual(['Two']);
    expect((await syncState(page))!.lastSync).toBe(lastSync);
    // One press sends it.
    await syncButton(page).click();
    await expect(syncLine(page)).toHaveText(/^Synced at /);
    await expect(syncNote(page)).toBeHidden();
    expect(kinds(requests)).toEqual(['read', 'send']);
    expect(await accountHas(page)).toEqual(['One', 'Two']);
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

test('Sync now makes one sync a press, and none while one runs or as the same press again', async ({
  browser,
}) => {
  test.slow();
  const { page, requests } = await boundDevice(browser, await signedIn());
  const since = await openSynced(page);
  const exchanges = await exchangesOf(page);
  const button = syncButton(page);
  /** What `act` asked for, once nothing more can follow. */
  const asked = async (act: () => Promise<unknown>) => {
    requests.length = 0;
    const before = await exchanges();
    await act();
    // Proving that no request follows takes time on purpose.
    await page.waitForTimeout(PAST_TIMERS);
    await expect(button).not.toHaveAttribute('aria-disabled');
    return [(await exchanges()) - before, ...kinds(requests)];
  };
  await expect(button).toHaveAccessibleName(/.+@.+: Sync now$/);
  await expect(button).toHaveAccessibleDescription(/^Synced at /);
  expect(
    await asked(() => syncLine(page).click({ force: true })),
    'idle',
  ).toEqual([1, 'read']);
  expect((await syncState(page))!.lastSync! > since).toBe(true);
  await expect(syncLine(page)).toHaveText(/^Synced at /);

  // An entry waits with no sync of its own on the way.
  await putRows(page, {
    favorites: [{ ...favorite('Home', X), changedAt: T1 }],
  });
  expect(await asked(() => button.click()), 'waiting').toEqual([
    1,
    'read',
    'send',
  ]);

  const pressedThroughout = async (begin: () => Promise<unknown>) => {
    const read = await hold(page, (request) => request.method() === 'GET');
    const icon = page.locator('.account-synced > svg');
    await button.focus();
    await begin();
    await read.reached;
    for (let i = 0; i < 3; i++) {
      await page.waitForTimeout(NOT_REPEATED);
      await expect(button).toHaveAttribute('aria-disabled', 'true');
      await expect(syncLine(page)).toHaveText('Syncing…');
      await expect(icon).toHaveClass(/icon-refresh-cw/);
      await expect(icon).toHaveCSS('animation-name', 'account-work');
      await expect(button).toBeFocused();
      await page.keyboard.press('Enter');
    }
    read.release();
  };
  expect(
    await asked(() => pressedThroughout(() => button.click())),
    'during its own',
  ).toEqual([1, 'read']);
  expect(
    await asked(() => pressedThroughout(() => saveHere(page, 'One'))),
    'during an automatic one',
  ).toEqual([1, 'read', 'send']);
  await expect(button).toBeFocused();

  // A double tap or Enter held down, each sync ended before the next press.
  const now = Date.now();
  const pressAt = async (ms: number) => {
    await page.clock.setFixedTime(now + ms);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    await expect(button).not.toHaveAttribute('aria-disabled');
  };
  expect(
    await asked(async () => {
      for (const ms of [0, 30, 500, 1_400, 2_300]) await pressAt(ms);
    }),
    'repeated',
  ).toEqual([1, 'read']);
  expect(await asked(() => pressAt(2_300 + NOT_REPEATED)), 'later').toEqual([
    1,
    'read',
  ]);
});

test('Sync now takes the place of the sync a change waits for, and a later change keeps its own', async ({
  browser,
}) => {
  const { page, requests, sends } = await boundDevice(
    browser,
    await signedIn(),
  );
  await openSynced(page);
  const exchanges = await exchangesOf(page);
  requests.length = 0;
  await saveHere(page, 'One');
  await syncButton(page).click();
  await page.waitForTimeout(PAST_TIMERS);
  expect(kinds(requests)).toEqual(['read', 'send']);
  expect(await exchanges()).toBe(1);
  expect(await accountHas(page)).toEqual(['One']);

  // One that fails: nothing is sent by itself after it.
  sends.fail = true;
  requests.length = 0;
  await saveHere(page, 'Two');
  await syncButton(page).click();
  await expect(syncNote(page)).toHaveText('Did not finish. Try again.');
  await expect(syncLine(page)).toHaveText(/^Last synced at /);
  await page.waitForTimeout(PAST_TIMERS);
  expect(kinds(requests)).toEqual(['read', 'send']);
  expect(await exchanges()).toBe(2);
  expect(await waiting(page)).toEqual(['Two']);
  // It goes with the next one.
  sends.fail = false;
  await syncButton(page).click();
  await expect(syncLine(page)).toHaveText(/^Synced at /);
  await expect(syncNote(page)).toBeHidden();
  expect(await waiting(page)).toEqual([]);

  // A change made while it runs is said once with it, by its own sync.
  await page.waitForTimeout(NOT_REPEATED);
  const heard = await hears(page);
  requests.length = 0;
  const send = await hold(page, (request) => request.method() === 'POST');
  await saveHere(page, 'Three');
  await syncButton(page).click();
  await send.reached;
  await saveHere(page, 'Four');
  await page.waitForTimeout(PAST_TIMERS);
  send.release();
  await expect(syncLine(page)).toHaveText(/^Synced at /);
  expect(await waiting(page)).toEqual([]);
  expect(kinds(requests)).toEqual(['read', 'send', 'read', 'send']);
  await expect
    .poll(heard)
    .toEqual(['Syncing…', expect.stringMatching(/^Synced at /)]);
});

test('offline, Sync now is held and says why, leaves nothing for later, and follows the connection', async ({
  browser,
}) => {
  const { page, requests } = await boundDevice(browser, await signedIn());
  await openSynced(page);
  const exchanges = await exchangesOf(page);
  const heard = await hears(page);
  const button = syncButton(page);
  const online = (on: boolean) => page.context().setOffline(!on);
  requests.length = 0;
  await online(false);
  await expect(button).toHaveAttribute('aria-disabled', 'true');
  await expect(button).toHaveAccessibleDescription(
    /^Synced at .+ Needs a connection$/,
  );
  expect(await heard()).toEqual([]);
  // Said at each press, the same words too.
  await button.focus();
  for (const times of [1, 2]) {
    await page.keyboard.press('Enter');
    await expect
      .poll(heard)
      .toEqual(Array<string>(times).fill('Needs a connection'));
    await page.waitForTimeout(NOT_REPEATED);
  }
  await expect(button).toBeFocused();
  await online(true);
  await expect(button).not.toHaveAttribute('aria-disabled');
  await expect(syncNote(page)).toBeHidden();
  await page.waitForTimeout(PAST_TIMERS);
  expect(requests).toEqual([]);

  // A change made offline keeps its one attempt, presses or not.
  await online(false);
  await saveHere(page, 'One');
  await page.waitForTimeout(PAST_TIMERS);
  await button.press('Enter');
  await online(true);
  await page.waitForTimeout(PAST_TIMERS);
  expect(kinds(requests)).toEqual(['read', 'send']);
  expect(await exchanges()).toBe(1);
  await expect(button).not.toHaveAttribute('aria-disabled');
  await expect(syncLine(page)).toHaveText(/^Synced at /);
});

test('a change made during a press keeps its one attempt for when the connection returns', async ({
  browser,
}) => {
  const { page, requests } = await boundDevice(browser, await signedIn());
  await openSynced(page);
  const exchanges = await exchangesOf(page);
  requests.length = 0;
  const send = await hold(page, (request) => request.method() === 'POST');
  await saveHere(page, 'One');
  await syncButton(page).click();
  await send.reached;
  // Its own sync comes due while the one asked for still runs.
  await saveHere(page, 'Late');
  await page.waitForTimeout(PAST_TIMERS);
  await page.context().setOffline(true);
  send.release();
  await expect(syncLine(page)).toHaveText(/^Last synced at /);
  await expect(syncNote(page)).toHaveText('Needs a connection');
  expect(await waiting(page)).toEqual(['Late']);
  expect(kinds(requests)).toEqual(['read', 'send']);
  requests.length = 0;
  const before = await exchanges();
  await page.context().setOffline(false);
  await expect(syncLine(page)).toHaveText(/^Synced at /);
  // Proving that no more follows takes time on purpose.
  await page.waitForTimeout(PAST_TIMERS);
  expect(kinds(requests)).toEqual(['read', 'send']);
  expect((await exchanges()) - before).toBe(1);
  expect(await accountHas(page)).toEqual(['Late', 'One']);
});

test('a press before the sync of the page opening takes its place only once it got to the account', async ({
  browser,
}) => {
  test.slow();
  const { page, requests } = await boundDevice(browser, await signedIn());
  await openSynced(page);
  // The page's own sync waits here for the test to begin it.
  const swap = await replaceInApp(
    page,
    '({ setupSync }) => setupSync()',
    '({ setupSync }) => Object.assign(window, { setupSync })',
  );
  const opened = async () => {
    await page.reload();
    await openAccount(page);
    await page.waitForFunction(() => 'setupSync' in window);
    requests.length = 0;
  };
  const begin = () =>
    page.evaluate(() =>
      (window as unknown as { setupSync: () => void }).setupSync(),
    );
  await opened();
  expect(swap.done).toBe(true);
  await syncButton(page).click();
  await expect(syncLine(page)).toHaveText(/^Synced at /);
  await begin();
  await page.waitForTimeout(PAST_TIMERS);
  expect(kinds(requests), 'synced').toEqual(['read']);
  // The changes made after it still sync.
  await saveHere(page, 'One');
  await page.waitForTimeout(PAST_TIMERS);
  expect(kinds(requests), 'a change').toEqual(['read', 'read', 'send']);

  await opened();
  await page.context().setOffline(true);
  await syncButton(page).press('Enter');
  await begin();
  await page.context().setOffline(false);
  await page.waitForTimeout(PAST_TIMERS);
  expect(kinds(requests), 'offline').toEqual(['read']);

  await opened();
  await page.evaluate(
    () =>
      new Promise<void>((taken) => {
        void navigator.locks.request(
          'nautavo-sync',
          () =>
            new Promise<void>((free) => {
              Object.assign(window, { free });
              taken();
            }),
        );
      }),
  );
  await syncButton(page).click();
  await expect(syncLine(page)).toHaveText('Sync active in another tab');
  await page.evaluate(() => (window as unknown as { free: () => void }).free());
  await begin();
  await page.waitForTimeout(PAST_TIMERS);
  expect(kinds(requests), 'another tab').toEqual(['read']);
});

for (const reading of ['fails', 'never ends'] as const)
  test(`the other tab's notice goes once it lets go, though the reread ${reading}`, async ({
    browser,
  }) => {
    const { page } = await boundDevice(browser, await signedIn());
    await openAccount(page);
    await expect(syncLine(page)).toHaveText(/^Synced at /);
    await page.evaluate(
      () =>
        new Promise<void>((taken) => {
          void navigator.locks.request(
            'nautavo-sync',
            () =>
              new Promise<void>((free) => {
                Object.assign(window, { free });
                taken();
              }),
          );
        }),
    );
    await expect(syncLine(page)).toHaveText('Sync active in another tab');
    await page.evaluate((reading) => {
      const opened = { count: 0 };
      Object.assign(window, { opened });
      IDBDatabase.prototype.transaction = () => {
        opened.count++;
        if (reading === 'fails') throw new DOMException('Broken');
        const silent = {} as IDBRequest;
        const store = new Proxy({}, { get: () => () => silent });
        return { objectStore: () => store } as unknown as IDBTransaction;
      };
      (window as unknown as { free: () => void }).free();
    }, reading);
    await expect(syncLine(page)).toHaveText(/^(Last synced|Synced) at /);
    const count = () =>
      page.evaluate(
        () => (window as unknown as { opened: { count: number } }).opened.count,
      );
    const read = await count();
    await page.waitForTimeout(2000);
    expect(await count()).toBe(read);
  });

for (const [language, words] of [
  [
    'en-US',
    {
      syncing: 'Syncing…',
      last: /^Last synced at /,
      synced: /^Synced at /,
      failed: 'Did not finish. Try again.',
      limited: 'Too many requests. Try later.',
    },
  ],
  [
    'pt-BR',
    {
      syncing: 'Sincronizando…',
      last: /^Última sincronização às /,
      synced: /^Sincronizado às /,
      failed: 'Não terminou. Tente de novo.',
      limited: 'Muitos pedidos. Tente depois.',
    },
  ],
] as const)
  test(`a sync that fails says how once if asked for, only shows it if not, and keeps the last time (${language})`, async ({
    browser,
  }) => {
    test.slow();
    const { page, requests } = await boundDevice(
      browser,
      await signedIn(),
      {},
      language,
    );
    const swap = await replaceInApp(
      page,
      'var DEADLINE_MS = 3e4',
      'var DEADLINE_MS = { valueOf: () => window.deadline ?? 3e4 }',
    );
    // The last time is told without its date, on its own day: it does not end
    // during the test.
    await page.clock.install({ time: '2026-12-10T12:00:00Z' });
    // Short only while nothing answers: a slow answer is still one in time.
    const deadline = (ms?: number) =>
      page.evaluate((deadline) => void Object.assign(window, { deadline }), ms);
    await page.reload();
    await openAccount(page);
    expect(swap.done).toBe(true);
    await expect(syncLine(page)).toHaveText(words.synced);
    let answer: 'none' | 'abort' | number | undefined;
    let tried = 0;
    await page.route(
      (url) => url.pathname === SYNC_PATH,
      (route) => {
        if (answer === undefined) return route.fallback();
        tried++;
        if (answer === 'abort') return route.abort();
        if (answer === 'none') return new Promise<void>(() => {});
        return route.fulfill({ status: answer });
      },
    );
    const button = syncButton(page);
    await button.focus();
    const heard = await hears(page);
    let said = 0;
    for (const [failure, note] of [
      [503, words.failed],
      ['abort', words.failed],
      ['none', words.failed],
      [429, words.limited],
    ] as const) {
      await deadline(failure === 'none' ? 500 : undefined);
      const { lastSync } = (await syncState(page))!;
      for (const requested of [true, false]) {
        const what = `${failure} ${requested ? 'requested' : 'automatic'}`;
        answer = failure;
        tried = 0;
        if (requested) await page.keyboard.press('Enter');
        else await saveHere(page, `Place ${failure}`);
        await page.waitForTimeout(PAST_TIMERS);
        expect(tried, what).toBe(1);
        await expect(syncNote(page), what).toHaveText(note);
        await expect(syncLine(page), what).toHaveText(words.last);
        expect((await syncState(page))!.lastSync, what).toBe(lastSync);
        await expect(button, what).toBeFocused();
        await expect(button, what).not.toHaveAttribute('aria-disabled');
        const now = await heard();
        expect(now.slice(said), what).toEqual(
          requested ? [words.syncing, note] : [],
        );
        said = now.length;
      }
      // Nothing was lost, and the next press sends it.
      expect(await waiting(page)).toEqual([`Place ${failure}`]);
      answer = undefined;
      await deadline();
      requests.length = 0;
      await page.keyboard.press('Enter');
      await expect(syncLine(page)).toHaveText(words.synced);
      await expect(syncNote(page)).not.toHaveText(note);
      expect(kinds(requests)).toEqual(['read', 'send']);
      expect(await waiting(page)).toEqual([]);
      await expect.poll(async () => (await heard()).length).toBe(said + 2);
      expect((await heard()).slice(said)).toEqual([
        words.syncing,
        expect.stringMatching(words.synced),
      ]);
      said += 2;
      await page.waitForTimeout(NOT_REPEATED);
    }
  });

test('Sync now says when the account did not take everything, and when its time could not be kept', async ({
  browser,
}) => {
  const { page } = await boundDevice(browser, await signedIn());
  const lastSync = await openSynced(page);
  const heard = await hears(page);
  // The last write of a sync fails.
  await page.evaluate(() => {
    const store = IDBObjectStore.prototype;
    Object.assign(window, { put: Reflect.get(store, 'put') });
    store.put = function (this: IDBObjectStore, value: unknown) {
      const { lastSync } = value as { lastSync?: string };
      if (lastSync && lastSync > new Date(Date.now() - 1_000).toISOString())
        throw new Error('No room');
      return (window as unknown as { put: IDBObjectStore['put'] }).put.call(
        this,
        value,
      );
    };
  });
  await page.waitForTimeout(NOT_REPEATED);
  await syncButton(page).click();
  await expect(syncNote(page)).toHaveText('Did not finish. Try again.');
  await expect(syncLine(page)).toHaveText(/^Last synced at /);
  expect((await syncState(page))?.lastSync).toBe(lastSync);
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = (
      window as unknown as { put: IDBObjectStore['put'] }
    ).put;
  });

  // An entry refused, then one of the account that does not read: each is
  // listed apart, and the sync is not said to be whole.
  await page.route(`**${SYNC_PATH}`, (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({
          json: { results: [{ id: X, status: 'limit', held: false }] },
        })
      : route.fallback(),
  );
  await putRows(page, {
    favorites: [{ ...favorite('Home', X), changedAt: T1 }],
  });
  await page.waitForTimeout(NOT_REPEATED);
  await syncButton(page).click();
  await expect(syncLine(page)).toHaveText('Not everything synced');
  await expect(syncNote(page)).toBeHidden();
  await expect(page.locator('#account-only-here')).toBeVisible();
  await expect
    .poll(heard)
    .toEqual([
      'Syncing…',
      'Did not finish. Try again.',
      'Syncing…',
      'Not everything synced',
    ]);
  expect((await syncState(page))?.lastSync).toBe(lastSync);

  // Another sign-in whose first sync fails lists nothing of the last one.
  await patchSyncState(page, { signedInAt: T2 });
  await page.route(`**${SYNC_PATH}?**`, (route) =>
    route.fulfill({ status: 503 }),
  );
  await page.waitForTimeout(NOT_REPEATED);
  await syncButton(page).click();
  await expect(syncNote(page)).toHaveText('Did not finish. Try again.');
  await expect(page.locator('#account-only-here')).toBeHidden();
});

test('Sync now after the session ended asks to sign in again, saying so once, with the focus on a control or title that shows', async ({
  browser,
}) => {
  test.slow();
  const ENDED = 'Your session ended. Sign in again.';
  const cookie = await signedIn();
  for (const what of [
    'the answer',
    'another tab ended it',
    'another tab signed out',
    'the answer, on Plan',
    'the answer to an automatic one',
    'signed out meanwhile',
  ] as const) {
    const { page, requests } = await boundDevice(browser, cookie, {
      favorites: [{ ...favorite('Home', X), changedAt: T1 }],
    });
    await mockTurnstile(page);
    await patchSyncState(page, { signedInAt: T1 });
    await page.reload();
    await openSynced(page);
    const heard = await hears(page);
    const button = syncButton(page);
    const title = page.locator('#account-title');
    let over = false;
    await page.route(
      (url) => url.pathname === SYNC_PATH,
      (route) => (over ? route.fulfill({ status: 401 }) : route.fallback()),
    );
    requests.length = 0;
    await button.focus();
    const read = await hold(page, (request) => request.method() === 'GET');
    if (what === 'another tab ended it')
      await patchSyncState(page, { active: false });
    else if (what === 'another tab signed out')
      await patchSyncState(page, { active: false, signedInAt: undefined });
    else over = what !== 'signed out meanwhile';
    if (what === 'the answer to an automatic one') await saveHere(page, 'One');
    else await page.keyboard.press('Enter');
    if (!what.startsWith('another tab')) {
      await read.reached;
      await expect(button).toBeFocused();
      if (what === 'the answer, on Plan') {
        await openArea(page, 'plan');
        await page.locator('#nav-plan').focus();
      } else if (what === 'signed out meanwhile')
        await page.locator('#account-sign-out').click();
      read.release();
    }
    await expect
      .poll(async () => (await syncState(page))?.active, { message: what })
      .toBe(false);
    if (what === 'the answer, on Plan') {
      await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
        ENDED,
      );
      await expect(page.locator('#nav-plan')).toBeFocused();
    } else {
      await expect(page.locator('#account-out'), what).toBeVisible();
      await expect(button, what).toBeHidden();
      await expect(title, what).toBeFocused();
      await expect(page.locator('#account-email')).toHaveValue(
        'ana@example.com',
      );
    }
    const said = {
      'the answer': ['Syncing…', ENDED],
      'another tab ended it': [ENDED],
      'another tab signed out': [],
      'the answer, on Plan': ['Syncing…', ENDED],
      'the answer to an automatic one': [],
      'signed out meanwhile': [
        'Syncing…',
        'Signed out. Your routes stay on this device.',
      ],
    }[what];
    // The words come after what shows: the end is told once the device's copy
    // is read again, then a moment after its live region is made.
    await expect.poll(heard, { message: what }).toEqual(said);
    // Proving that nothing more is said or asked takes time on purpose.
    await page.waitForTimeout(500);
    expect(await heard(), what).toEqual(said);
    expect(requests.filter((path) => path === 'POST')).toEqual([]);
    expect(await names(page, 'favorites')).toContain('Home');
    await page.context().close();
  }
});

test("Sync now beside another tab's sync asks nothing, claims nothing, and learns of it once looked at", async ({
  browser,
}) => {
  test.slow();
  const cookie = await signedIn();
  const { page: first, requests } = await boundDevice(browser, cookie);
  await openSynced(first);
  const asked: string[] = [];
  const second = await anotherTab(first, new CookieJar(cookie), (path) => {
    if (path.startsWith(SYNC_PATH))
      asked.push(path === SYNC_PATH ? 'POST' : path);
  });
  // The second with a whole sync of its own before.
  await openSynced(second);
  const isGet = (request: Request) => request.method() === 'GET';

  asked.length = 0;
  let read = await hold(first, isGet);
  await syncButton(first).click();
  await read.reached;
  const heard = await hears(second);
  await syncButton(second).click();
  await expect(syncLine(second)).toHaveText('Sync active in another tab');
  await expect(syncNote(second)).toBeHidden();
  await expect(syncButton(second)).not.toHaveAttribute('aria-disabled');
  await expect.poll(heard).toEqual(['Another tab was syncing']);
  read.release();
  await expect(syncLine(first)).toHaveText(/^Synced at /);
  await expect(syncNote(second)).toBeHidden();
  await expect(syncLine(second)).toHaveText(/^Last synced at /);
  // Proving that no request follows takes time on purpose.
  await second.waitForTimeout(PAST_TIMERS);
  expect(asked).toEqual([]);
  expect(await heard()).toEqual(['Another tab was syncing']);

  // A press refused leaves a change's own sync as it was. The clock of every
  // tab is stopped, so that sync comes due only once the first one is gone.
  await second.clock.install();
  await pauseClock(second);
  read = await hold(first, isGet);
  await syncButton(first).click();
  await read.reached;
  await saveHere(second, 'One');
  await syncButton(second).click();
  await second.clock.runFor(500);
  await expect(syncLine(second)).toHaveText('Sync active in another tab');
  // The first tab closes in the middle of its sync.
  await first.close();
  expect(asked).toEqual([]);
  await second.clock.resume();
  await expect(syncLine(second)).toHaveText(/^Synced at /);
  expect(kinds(asked)).toEqual(['read', 'send']);
  await second.waitForTimeout(NOT_REPEATED);
  let { lastSync } = (await syncState(second))!;
  await syncButton(second).click();
  await syncedAfter(second, lastSync);
  expect(kinds(asked)).toEqual(['read', 'send', 'read']);
  expect(requests).not.toContain('POST');

  // An edit in the second during the third's send is never the third's. With
  // every tab's clock stopped, its own sync comes due only once that ended.
  const third = await anotherTab(second, new CookieJar(cookie));
  await openSynced(third);
  const send = await hold(third, (request) => request.method() === 'POST');
  await saveHere(third, 'Two');
  await syncButton(third).click();
  await send.reached;
  asked.length = 0;
  await pauseClock(second);
  await saveHere(second, 'Three');
  send.release();
  await expect(syncNote(third)).toHaveText('Some changes not synced');
  await expect(syncLine(third)).toHaveText(/^Last synced at /);
  ({ lastSync } = (await syncState(second))!);
  await second.clock.resume();
  await syncedAfter(second, lastSync);
  await expect(syncLine(second)).toHaveText(/^Synced at /);
  expect(kinds(asked)).toEqual(['read', 'send']);
  await lookedAt(third);
  await expect(syncNote(third)).toBeHidden();
  await expect(syncLine(third)).toHaveText(/^Last synced at /);
  expect(await waiting(third)).toEqual([]);
});

test('the account row follows another tab holding the sync lock and clears when it closes', async ({
  browser,
}) => {
  const cookie = await signedIn();
  const { page: first } = await boundDevice(browser, cookie);
  const last = await openSynced(first);
  const read = await hold(first, (request) => request.method() === 'GET');
  await syncButton(first).click();
  await read.reached;
  await expect(syncLine(first)).toHaveText('Syncing…');
  const asked: string[] = [];
  const observer = await anotherTab(first, new CookieJar(cookie), (path) => {
    if (path.startsWith(SYNC_PATH)) asked.push(path);
  });
  await openAccount(observer);
  for (const width of [320, 360, 390, 430, 1280]) {
    await observer.setViewportSize({ width, height: 800 });
    await expect(syncLine(observer)).toHaveText('Sync active in another tab');
    await expect(syncNote(observer)).toBeHidden();
    await expect(
      observer.locator('.account-synced > .icon-alert'),
    ).toBeVisible();
    expect(
      await syncLine(observer).evaluate((line) => {
        const card = line.closest('.account-who')!.getBoundingClientRect();
        return (
          line.getBoundingClientRect().right < card.right &&
          line.scrollWidth <= line.clientWidth
        );
      }),
    ).toBe(true);
  }
  await first.close();
  await expect(syncLine(observer)).toHaveText(/^Last synced at /);
  await expect(observer.locator('.account-synced > .icon-clock')).toBeVisible();
  expect((await syncState(observer))!.lastSync).toBe(last);
  expect(asked).toEqual([]);

  const reopened = await anotherTab(observer, new CookieJar(cookie));
  await openSynced(reopened);
  await expect(syncNote(reopened)).toBeHidden();
  await expect(reopened.locator('.account-synced > .icon-alert')).toBeHidden();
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
  await lookedAt(page);
  await library.reached;
  // Another tab signs out meanwhile.
  await patchSyncState(page, { active: false });
  await lookedAt(page);
  await expect(page.locator('#account-in')).toBeHidden();
  await library.release();
  // Proving that nothing changes takes time on purpose.
  await page.waitForTimeout(300);
  await expect(page.locator('#account-in')).toBeHidden();
});

test("Sync now leaves a notice, an Undo and what an import said as they are, and only the session's end takes the notice's place", async ({
  browser,
}) => {
  const ENDED = 'Your session ended. Sign in again.';
  const { page } = await boundDevice(browser, await signedIn(), {
    favorites: [{ ...favorite('Home', uuid(5)), changedAt: T1 }],
  });
  await mockTurnstile(page);
  await openSynced(page);
  await patchSyncState(page, { signedInAt: T1 });
  // Stopped, so nothing leaves because its time is up.
  await page.clock.install();
  await pauseClock(page);
  const notice = page.locator('#snackbar .snackbar-message');
  await restore(
    page,
    backupFile([inBackup('Coast ride', T1)]),
    IMPORTED_SYNCED,
  );
  await openArea(page, 'settings');
  await page.locator('#backup-routes').click();
  await expect(notice).toHaveText('Backup download started.');
  // The first notice of the page is said a moment after it shows.
  await page.clock.runFor(100);
  await openFavorites(page);
  await page.locator('#favorite-list .library-row button').last().click();
  const deleted = page.locator('#favorite-status');
  await expect(deleted).toContainText('Favorite deleted.');

  await hearSnackbar(page);
  await openAccount(page);
  await syncButton(page).click();
  await page.clock.runFor(500);
  await expect(page.locator('#account-sync-said')).toHaveText(/^Synced at /);
  expect(await waiting(page)).toEqual([]);
  await expect(notice).toHaveText('Backup download started.');
  expect(await heard(page)).toEqual([]);
  await openFavorites(page);
  await expect(deleted).toContainText('Favorite deleted.');
  await deleted.getByRole('button', { name: 'Undo' }).click();
  await expect(deleted).toHaveText('Favorite restored.');
  await openArea(page, 'settings');
  await expect(page.locator('#backup-status')).toHaveText(IMPORTED_SYNCED);

  // Pressed right after a dialog closed, the session over.
  await page.route(
    (url) => url.pathname === SYNC_PATH,
    (route) => route.fulfill({ status: 401 }),
  );
  await openAccount(page);
  await page.clock.runFor(NOT_REPEATED);
  await page.locator('#account-delete').click();
  await deletionStep(page, 1);
  await page.keyboard.press('Escape');
  await expect(page.locator('#account-delete-dialog')).toBeHidden();
  await syncButton(page).click();
  await page.clock.runFor(500);
  await expect(notice).toHaveText(ENDED);
  await page.clock.runFor(500);
  expect(await heard(page)).toEqual([
    { text: ENDED, where: 'page', settled: expect.any(Number) },
  ]);
  expect((await heard(page))[0].settled).toBeGreaterThanOrEqual(99);
});

// A favorite saved under a name in use, and an Undo that waited while the page
// was hidden (#563).

/** Asks to save a favorite `name` at `place` in the sheet of Add favorite. */
async function askToAdd(page: Page, name: string, place: string) {
  await openFavorites(page);
  await page.locator('#add-favorite').click();
  await page.locator('#favorite-where').fill(place);
  await page.locator('#favorite-name').fill(name);
  await page.locator('#favorite-save').click();
  await expect(page.locator('#favorite-replace')).toBeVisible();
}
const placeOf = async (page: Page, id = X) =>
  (
    (await libraryEntry(page, 'favorites')) as {
      id: string;
      coord?: readonly number[];
    }[]
  ).find((row) => row.id === id)?.coord;

test('a favorite not replaced sends nothing, one replaced reaches the other device under its id, and one the account changed meanwhile is asked about again', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await fromAnotherDevice(cookie, [sent('favorite', HOME)]);
  const { page, requests } = await boundDevice(browser, cookie, {
    favorites: [HOME],
  });
  await openSynced(page);
  const before = await stored();
  requests.length = 0;
  await askToAdd(page, 'home', '10, 20');
  await page.locator('#favorite-cancel').click();
  // Longer than a change waits to be sent, for what must not follow.
  await page.waitForTimeout(PAST_TIMERS);
  expect(requests).toEqual([]);
  expect(await stored()).toEqual(before);
  expect(await libraryEntry(page, 'favorites')).toEqual([HOME]);

  // The account's later version arrives between the question and the answer.
  await askToAdd(page, 'home', '10, 20');
  await fromAnotherDevice(cookie, [
    sent('favorite', { ...HOME, coord: [1, 2], changedAt: T2 }),
  ]);
  await (
    await libraryOf(page)
  ).evaluate((library) =>
    library.libraryChanges.dispatchEvent(new Event('local')),
  );
  await expect.poll(() => placeOf(page)).toEqual([1, 2]);
  const replace = page.locator('#favorite-replace');
  // Longer than a press counts as the one that asked, repeated.
  await page.waitForTimeout(NOT_REPEATED);
  await replace.click();
  await expect(page.locator('#favorite-rename')).toBeFocused();
  await expect(replace).toBeVisible();
  expect(await placeOf(page)).toEqual([1, 2]);
  await page.waitForTimeout(NOT_REPEATED);
  await replace.click();
  await expect(page.locator('#favorite-dialog')).toBeHidden();
  await expect.poll(() => waiting(page)).toEqual([]);

  const second = await syncDevice(browser, cookie);
  await expect.poll(() => placeOf(second)).toEqual([10, 20]);
  expect(await names(second, 'favorites')).toEqual(['home']);
  expect(await server()).toEqual({ entries: 1, deleted: 0 });
});

test('a favorite replaced after a change of account goes to the account signed in to, and stays as it was in the other', async ({
  browser,
}) => {
  const { page, ana, bob, session } = await twoAccounts(browser, {
    favorites: [HOME],
  });
  await fromAnotherDevice(ana.cookie, [sent('favorite', HOME)]);
  await openSynced(page);
  const ofAna = await stored();
  await askToAdd(page, 'Home', '10, 20');
  session(bob.cookie);
  await bind(page, bob.id);
  await page.waitForTimeout(NOT_REPEATED);
  await page.locator('#favorite-replace').click();
  await expect(page.locator('#favorite-dialog')).toBeHidden();
  expect(await placeOf(page)).toEqual([10, 20]);
  await expect.poll(() => waiting(page)).toEqual([]);
  expect(await hasEntry(bob.id)).toBe(true);
  expect(await stored()).toEqual(expect.arrayContaining(ofAna));
  expect(await server()).toEqual({ entries: 2, deleted: 0 });
});

test('an Undo that waited while the page was hidden brings back a favorite whose deletion the account took meanwhile', async ({
  browser,
}) => {
  const cookie = await signedIn();
  await fromAnotherDevice(cookie, [sent('favorite', HOME)]);
  const { page } = await boundDevice(browser, cookie, { favorites: [HOME] });
  await openSynced(page);
  await openFavorites(page);
  await page.clock.install();
  await page.locator('#favorite-list .library-row button').last().click();
  const line = page.locator('#favorite-status');
  await expect(line).toContainText('Favorite deleted.');
  await setHidden(page, true);
  // The page's clock also runs a request's deadline: the minute the Undo waits
  // passes only once the sync is over.
  await page.clock.runFor(PAST_TIMERS);
  await expect.poll(server).toEqual({ entries: 1, deleted: 1 });
  await expect.poll(() => libraryEntry(page, 'favorites')).toEqual([]);
  await page.clock.runFor(60_000);
  await setHidden(page, false);
  await line.getByRole('button', { name: 'Undo' }).click();
  await expect(line).toHaveText('Favorite restored.');
  await page.clock.runFor(PAST_TIMERS);
  await expect.poll(server).toEqual({ entries: 1, deleted: 0 });
  // The device notes what the account took a moment after it did.
  await expect
    .poll(() => keptOf(page, 'favorites'))
    .toMatchObject({ name: 'Home', waits: false });
});

/** Deletes the favorite `name` from its list. */
async function deleteFavoriteHere(page: Page, name: string) {
  await page
    .getByRole('button', { name: `Delete favorite: ${name}`, exact: true })
    .click();
  await expect(page.locator('#favorite-list')).not.toContainText(name);
}
/** Three favorites as the account and a device have them. */
const THREE = ['Bakery', 'Gym', 'Park'].map((name, i) => ({
  ...HOME,
  id: uuid(31 + i),
  name,
  key: libraryKey(name),
}));
/** What the device keeps, each with its id. */
const idsHere = async (page: Page) =>
  ((await libraryEntry(page, 'favorites')) as { id: string; name?: string }[])
    .map(({ id, name }) => `${id} ${name ?? 'deleted'}`)
    .sort();

test('favorites deleted in a row, with syncs before, between and after them, all come back here and on another device', async ({
  browser,
}) => {
  const cookie = await signedIn();
  const { page } = await boundDevice(browser, cookie);
  await fromAnotherDevice(
    cookie,
    THREE.map((row) => sent('favorite', row)),
  );
  await page.reload();
  await openSynced(page);
  const before = await idsHere(page);
  expect(before).toHaveLength(3);
  await openFavorites(page);
  await page.clock.install();
  await deleteFavoriteHere(page, 'Bakery');
  await page.clock.runFor(PAST_TIMERS);
  // The account took the first, whose mark goes, before the others.
  await expect.poll(server).toEqual({ entries: 3, deleted: 1 });
  await expect.poll(() => waiting(page)).toEqual([]);
  await deleteFavoriteHere(page, 'Gym');
  await deleteFavoriteHere(page, 'Park');
  await setHidden(page, true);
  await page.clock.runFor(PAST_TIMERS);
  await expect.poll(server).toEqual({ entries: 3, deleted: 3 });
  await expect.poll(() => waiting(page)).toEqual([]);
  await setHidden(page, false);
  const line = page.locator('#favorite-status');
  await expect(line).toContainText('3 favorites deleted.');
  await line.getByRole('button', { name: 'Undo' }).click();
  await expect(line).toHaveText('3 favorites restored.');
  expect(await idsHere(page)).toEqual(before);
  await page.clock.runFor(PAST_TIMERS);
  await expect.poll(server).toEqual({ entries: 3, deleted: 0 });
  await expect.poll(() => waiting(page)).toEqual([]);
  const second = await syncDevice(browser, cookie);
  await expect.poll(() => idsHere(second)).toEqual(before);
});

test('an Undo of several favorites before the account hears of them leaves each on the version it was made on, and after a change of account sends them to the one signed in to', async ({
  browser,
}) => {
  const { page, sends, ana, bob, session } = await twoAccounts(browser, {
    favorites: THREE,
  });
  await fromAnotherDevice(
    ana.cookie,
    THREE.map((row) => sent('favorite', row)),
  );
  await openSynced(page);
  sends.fail = true;
  await openFavorites(page);
  const undoThem = async () => {
    const line = page.locator('#favorite-status');
    await expect(line).toContainText('2 favorites deleted.');
    await line.getByRole('button', { name: 'Undo' }).click();
    await expect(line).toHaveText('2 favorites restored.');
  };
  await deleteFavoriteHere(page, 'Bakery');
  await deleteFavoriteHere(page, 'Gym');
  await undoThem();
  for (const { id, name } of THREE.slice(0, 2))
    expect(await keptOf(page, 'favorites', id)).toMatchObject({
      name,
      syncedAt: T1,
      waits: true,
    });
  const ofAna = await stored();
  await deleteFavoriteHere(page, 'Bakery');
  await deleteFavoriteHere(page, 'Gym');
  session(bob.cookie);
  await bind(page, bob.id);
  await undoThem();
  sends.fail = false;
  await saveHere(page, 'Something');
  for (const { id } of THREE)
    await expect.poll(() => hasEntry(bob.id, id)).toBe(true);
  expect(await stored()).toEqual(expect.arrayContaining(ofAna));
});
