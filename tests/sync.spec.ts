import { test, expect, type Browser, type Page } from '@playwright/test';
import {
  libraryKey,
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
  CookieJar,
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
import { libraryEntry, openSavedRoutes } from './app-helpers';
import { bodyOf, favorite, record, uuid } from './library-fixture';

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
async function readLaterVersion(page: Page) {
  const swap = { done: false };
  await page.route(
    (url) => url.pathname === '/src/core.ts',
    async (route) => {
      const response = await route.fetch();
      const code = await response.text();
      const later = code.replace(
        'x.version !== 1 ||',
        '(x.version !== 1 && x.version !== 9) ||',
      );
      swap.done ||= later !== code;
      await route.fulfill({ response, body: later });
    },
  );
  return swap;
}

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
  await page.locator('#close-account').click();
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
