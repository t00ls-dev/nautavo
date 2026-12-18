import {
  test,
  expect,
  type Page,
  type Request,
  type Response,
} from '@playwright/test';
import { readFile } from 'node:fs/promises';
import {
  CookieJar,
  closeDevices,
  device,
  mockTurnstile,
  openAccount,
  patchSyncState,
  syncState,
} from './account-browser';
import type { Coord } from '../src/core';
import {
  libraryKey,
  type SavedRoute,
  type SyncAnswer,
} from '../src/saved-routes';
import {
  ACCOUNT_BYTES,
  SYNC_PATH,
  type AccountSpace,
  type SyncResult,
} from '../src/sync-format';
import {
  ask,
  count,
  env,
  resetAccounts,
  sent,
  signedIn,
  userId,
  startAccounts,
  stopAccounts,
} from './account-harness';
import { libraryEntry, openSavedRoutes } from './app-helpers';
import { bodyOf, favorite, record, uuid } from './library-fixture';

// The optional account in Settings, on the real Worker with a local D1:
// signing in with a code by email, the sync it turns on, the export, the
// sign-out and the deletion, and what each refusal says.

test.beforeAll(startAccounts);
test.afterAll(stopAccounts);
test.beforeEach(resetAccounts);
// Before the local D1 stops: no device syncs with it once a test ends.
test.afterEach(closeDevices);

const ADDRESS = 'ana@example.com';
const LONG_ADDRESS = 'maria.fernanda.albuquerque@example.com';

/** The code of the last email sent. */
const lastCode = () => /\b(\d{6})\b/.exec(sent.at(-1)!.text)![1];

/** Opens the sign-in sheet from the account's icon, signed out: no field
 * takes the focus, so no keyboard comes up by itself. */
async function openSignIn(page: Page) {
  await page.locator('#open-account').click();
  await expect(page.locator('#account-sign-in-dialog')).toBeVisible();
  await expect(page.locator('#account-email')).not.toBeFocused();
}

/** Takes the deletion's sheet past its first step and types the word. */
async function confirmDeletion(page: Page, word = 'DELETE') {
  await page.locator('#account-delete').click();
  await expect(page.locator('#account-delete-intro')).toBeVisible();
  await expect(page.locator('#account-delete-confirm')).toBeHidden();
  await page.locator('#account-delete-next').click();
  await expect(page.locator('#account-delete-confirm')).toBeDisabled();
  await page.locator('#account-delete-word').fill(word);
}

/** Counts the account's requests by path, as the Worker gets them. */
function requests() {
  const paths: string[] = [];
  return {
    seen: (path: string) => paths.push(path),
    count: (end: string) => paths.filter((path) => path.endsWith(end)).length,
  };
}

/** Makes the Worker count this sign-in as older than 15 minutes. */
const ageSession = () =>
  env.DB.prepare('UPDATE session SET createdAt = ?1')
    .bind(new Date(Date.now() - 16 * 60_000).toISOString())
    .run();

/** Signs in through Settings with a code sent to `address`. */
async function signIn(page: Page, address = ADDRESS) {
  await openSignIn(page);
  await page.locator('#account-email').fill(address);
  await page.locator('#account-send').click();
  await expect(page.locator('#account-code-step')).toBeVisible();
  await page.locator('#account-otp').fill(lastCode());
  await page.locator('#account-sign-in').click();
  await expect(page.locator('#account-in')).toBeVisible();
}

test('sign in with a code, sync the routes here, then sign out keeping them', async ({
  browser,
}) => {
  const page = await device(browser, {
    rows: { routes: [record()] },
    language: 'pt',
  });
  const turnstile = await mockTurnstile(page);
  await page.reload();
  // Turnstile loads with the sheet, never with the page, and its widget
  // shows and checks at once.
  expect(await page.evaluate(() => 'turnstile' in window)).toBe(false);
  await openSignIn(page);
  await expect(
    page.locator('#account-out-check .turnstile-stub'),
  ).toBeVisible();
  await expect.poll(() => turnstile.asked).toBe(1);
  await page.locator('#account-email').fill(ADDRESS);
  await page.locator('#account-send').click();
  await expect(page.locator('#account-sheet-title')).toHaveText(
    'Digite o código',
  );
  await expect(page.locator('#account-code-email')).toHaveText(ADDRESS);
  await expect(page.locator('#account-otp')).toBeFocused();
  // The pass ready on opening sent the code; the widget gets a fresh one.
  await expect.poll(() => turnstile.asked).toBe(2);
  // The email speaks the page's language.
  expect(sent[0].subject).toMatch(/código/i);
  await page.locator('#account-otp').fill(lastCode());
  await page.locator('#account-sign-in').click();
  await expect(page.locator('#account-sign-in-dialog')).toBeHidden();
  // Signed in, My account opens with the address and the first sync.
  await expect(page.locator('#account-dialog')).toBeVisible();
  await expect(page.locator('#account-title')).toHaveText('Minha conta');
  await expect(page.locator('#account-in-email')).toHaveText(ADDRESS);
  // The profile icon of the header's Account button, never an initial,
  // in the column of the icons of Sign out and the Privacy rows: the same
  // size, color and stroke, centered on the same line.
  await expect(page.locator('.account-who > svg.icon-person')).toBeVisible();
  const icons = await page
    .locator(
      '.account-who > svg, .account-space > svg, #account-sign-out > svg, #account-export > svg, #account-delete > svg',
    )
    .evaluateAll((svgs) =>
      svgs.map((svg) => {
        const box = svg.getBoundingClientRect();
        const style = getComputedStyle(svg);
        return {
          center: Math.round(box.left + box.width / 2),
          size: [box.width, box.height],
          look: [style.color, style.strokeWidth],
        };
      }),
    );
  expect(icons).toHaveLength(5);
  for (const each of icons.slice(1)) expect(each).toEqual(icons[0]);
  await expect(page.locator('#account-synced')).toContainText(
    'Sincronizado às',
  );
  expect(await count('sync_entry')).toBe(1);
  expect(await syncState(page)).toMatchObject({
    active: true,
    email: ADDRESS,
  });

  await page.locator('#account-sign-out').click();
  await expect(page.locator('#account-status')).toHaveText(
    'Você saiu. As rotas continuam neste aparelho.',
  );
  await expect(page.locator('#account-status')).toBeFocused();
  await expect(page.locator('#account-in')).toBeHidden();
  // Closed, the focus is back on the icon, which now opens the sign-in.
  await page.locator('#close-account').click();
  await expect(page.locator('#open-account')).toBeFocused();
  await openSignIn(page);
  await expect(page.locator('#account-sheet-title')).toHaveText('Entrar');
  await expect(page.locator('#account-email')).toHaveValue(ADDRESS);
  await expect.poll(() => count('session')).toBe(0);
  const state = await syncState(page);
  expect(state?.active).toBe(false);
  expect(state?.signedInAt).toBeUndefined();
  expect(await libraryEntry(page, 'routes')).toHaveLength(1);
});

test('a notice that shows as Sign in opens stays reachable by tap and keyboard, in the sheet alone', async ({
  browser,
}) => {
  const page = await device(browser, {
    viewport: { width: 1280, height: 800 },
  });
  // Location is refused, so Use my location shows a notice.
  await page.addInitScript(() =>
    Object.defineProperty(navigator.geolocation, 'watchPosition', {
      value: (_ok: unknown, fail: PositionErrorCallback) => {
        fail({ code: 1 } as GeolocationPositionError);
        return 1;
      },
    }),
  );
  await mockTurnstile(page);
  await page.reload();
  await page.locator('#locate').click();
  const bar = page.locator('#snackbar .snackbar-bar');
  await expect(bar).toBeVisible();
  await openSignIn(page);
  // In the sheet, whose outside is inert: shown over it, its × takes a tap.
  const sheet = page.locator('#account-sign-in-dialog');
  await expect(sheet.locator('#snackbar .snackbar-bar')).toBeVisible();
  const dismiss = page.locator('#snackbar .snackbar-dismiss');
  expect(
    await dismiss.evaluate((button) => {
      const r = button.getBoundingClientRect();
      return button.contains(
        document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2),
      );
    }),
  ).toBe(true);
  // Tab reaches it, and never a control of the page under the sheet.
  const outside: string[] = [];
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    const where = await page.evaluate(() => {
      const focused = document.activeElement!;
      return {
        dismiss: focused.matches('.snackbar-dismiss'),
        inSheet: !!focused.closest('#account-sign-in-dialog'),
        id: focused.id || focused.tagName,
      };
    });
    if (!where.inSheet) outside.push(where.id);
    if (where.dismiss) break;
  }
  await expect(dismiss).toBeFocused();
  expect(outside).toEqual([]);
  // Enter dismisses it; the focus stays in the sheet.
  await page.keyboard.press('Enter');
  await expect(bar).toHaveCount(0);
  expect(
    await page.evaluate(
      () => !!document.activeElement?.closest('#account-sign-in-dialog'),
    ),
  ).toBe(true);
  await expect(sheet).toBeVisible();
  await page.context().close();
});

for (const language of ['en', 'pt'])
  test(`the account has its own icon beside Settings, opened only by a tap (${language})`, async ({
    browser,
  }) => {
    const page = await device(browser, {
      language,
      viewport: { width: 320, height: 640 },
    });
    await mockTurnstile(page);
    await page.reload();
    const icon = page.locator('#open-account');
    await expect(icon).toHaveAccessibleName(
      language === 'pt' ? 'Conta' : 'Account',
    );
    // Nothing opens by itself on a first visit.
    await page.waitForTimeout(1500);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    for (const width of [320, 360, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 640 });
      const problems = await page.evaluate(() => {
        const out: string[] = [];
        const rect = (selector: string) =>
          document.querySelector(selector)!.getBoundingClientRect();
        const account = rect('#open-account'),
          settings = rect('#open-settings'),
          brand = rect('.brand-icon'),
          header = rect('header');
        const apart = (a: DOMRect, b: DOMRect) =>
          a.right <= b.left + 0.5 ||
          b.right <= a.left + 0.5 ||
          a.bottom <= b.top + 0.5 ||
          b.bottom <= a.top + 0.5;
        for (const [name, target] of [
          ['account', account],
          ['settings', settings],
        ] as const) {
          if (target.width < 44 || target.height < 44)
            out.push(`${name} under 44 px`);
          if (target.right > header.right + 0.5) out.push(`${name} outside`);
        }
        if (!apart(account, settings)) out.push('icons overlap');
        if (!apart(brand, account)) out.push('brand under the icon');
        for (const control of document.querySelectorAll('.map-control'))
          if (
            control.getClientRects().length &&
            !apart(control.getBoundingClientRect(), header)
          )
            out.push(`header over ${control.className}`);
        return out;
      });
      expect(problems, `${width}px`).toEqual([]);
    }
    // Signed out, the icon opens the sign-in; closed, the focus is back on it.
    await page.setViewportSize({ width: 390, height: 800 });
    await openSignIn(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('#account-sign-in-dialog')).toBeHidden();
    await expect(icon).toBeFocused();
    // Settings hold no account: preferences, the backup and services.
    await page.locator('#open-settings').click();
    await expect(
      page.locator('#settings-dialog .settings-section h3'),
    ).toHaveText(
      language === 'pt'
        ? ['Geral', 'Mapa e pontos', 'Navegação', 'Backup', 'Serviços']
        : ['General', 'Map and points', 'Navigation', 'Backup', 'Services'],
    );
    await expect(page.locator('#settings-dialog #account-in')).toHaveCount(0);
    // Signed in, it opens My account, and closing it returns there too.
    await page.locator('#close-settings').click();
    await signIn(page);
    await page.locator('#close-account').click();
    await expect(icon).toBeFocused();
    await openAccount(page);
    await expect(page.locator('#account-in-email')).toHaveText(ADDRESS);
  });

test('say why a code or a sign-in was refused', async ({ browser }) => {
  const page = await device(browser);
  await mockTurnstile(page, 'forged');
  await page.reload();
  await openSignIn(page);
  await page.locator('#account-email').fill('not an address');
  await page.locator('#account-send').click();
  await expect(page.locator('#account-sheet-error')).toHaveText(
    'Enter a valid email address.',
  );
  await page.locator('#account-email').fill(ADDRESS);
  await page.locator('#account-send').click();
  await expect(page.locator('#account-sheet-error')).toHaveText(
    'The check did not pass. Try again.',
  );
  expect(sent).toHaveLength(0);

  const passing = await device(browser);
  await mockTurnstile(passing);
  await passing.reload();
  await openSignIn(passing);
  await passing.locator('#account-email').fill(ADDRESS);
  await passing.locator('#account-send').click();
  await passing.locator('#account-otp').fill('000000');
  await passing.locator('#account-sign-in').click();
  await expect(passing.locator('#account-sheet-error')).toHaveText(
    'Wrong code. Check it and try again.',
  );
  // Three codes an address in 15 minutes: the fourth waits.
  for (let i = 0; i < 2; i++) {
    await passing.locator('#account-resend').click();
    await expect(passing.locator('#account-sheet-status')).toHaveText(
      'We sent a new code.',
    );
    await expect(passing.locator('#account-sheet-error')).toBeHidden();
  }
  await passing.locator('#account-resend').click();
  await expect(passing.locator('#account-sheet-status')).toBeHidden();
  await expect(passing.locator('#account-sheet-error')).toHaveText(
    /^Too many attempts\. Try again in 1[45] min\.$/,
  );
});

test('export the account as a readable backup', async ({ browser }) => {
  const page = await device(browser, { rows: { routes: [record()] } });
  await mockTurnstile(page);
  await page.reload();
  await signIn(page);
  await expect(page.locator('#account-synced')).toContainText('Synced at');
  // One button, under Privacy in the account with Delete account, while
  // signed in only; Sign out stays in the first card.
  await expect(page.locator('#account-export')).toHaveCount(1);
  await expect(page.locator('#account-privacy-title')).toHaveText('Privacy');
  await expect(
    page.locator(
      '.account-section [aria-labelledby="account-privacy-title"] > button',
    ),
  ).toHaveText(['Download my account data', 'Delete account']);
  await expect(
    page.locator('.account-section .settings-card:has(.account-who) button'),
  ).toHaveText([/^Sign out/]);
  // Settings keeps no account action, only this browser's backup.
  await expect(page.locator('#settings-dialog #account-export')).toHaveCount(0);
  const download = page.waitForEvent('download');
  await page.locator('#account-export').click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(
    /^nautavo-account-\d{4}-\d{2}-\d{2}\.json$/,
  );
  const data = JSON.parse(await readFile(await file.path(), 'utf8')) as {
    format: string;
    account: { email: string };
    routes: { name: string; route: unknown }[];
    favorites: unknown[];
  };
  expect(data.format).toBe('nautavo-library');
  expect(data.account.email).toBe(ADDRESS);
  expect(data.routes.map((route) => route.name)).toEqual(['Weekend']);
  expect(data.routes[0].route).toBeTruthy();
  expect(data.favorites).toEqual([]);
});

/** A saved route `name` whose track has `points` scattered points, so its
 * compressed body holds about 17 bytes a point. */
function trackRoute(name: string, id: string, points: number): SavedRoute {
  let seed = 1;
  const next = () =>
    (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const base = record();
  const track = Array.from({ length: points }, (): Coord => [
    -23 + next(),
    -43 + next(),
  ]);
  return {
    ...base,
    id,
    key: libraryKey(name),
    name,
    route: { ...base.route, segments: [track] },
  };
}

/** Writes `change` to the account as another device would. */
async function sendToAccount(cookie: string, change: object) {
  const answer = await ask(SYNC_PATH, { cookie, body: { changes: [change] } });
  expect(answer.status).toBe(200);
  return ((await answer.json()) as { results: { status: string }[] }).results[0]
    .status;
}

test('the account data download keeps an entry it cannot read, and says so', async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  // An entry this version cannot read, as another device sent it.
  const garbled = {
    id: uuid(7),
    kind: 'route',
    changedAt: '2026-12-08T09:00:00.000Z',
    deleted: false,
    body: 'bm90IGRlZmxhdGU',
  };
  expect(await sendToAccount(cookie, garbled)).toBe('accepted');
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, email: ADDRESS },
    rows: { routes: [record()] },
  });
  await openAccount(page);
  // Unread here, and said so (sync.spec.ts reads it again).
  await expect(page.locator('#account-synced')).toHaveText(
    'Not everything synced',
  );
  await expect(page.locator('#account-unread-count')).toHaveText(
    '1 route on the account could not be read',
  );
  const said = '1 item could not be read here and is in the file as stored.';
  const read = async (button: string) => {
    const download = page.waitForEvent('download');
    await page.locator(button).click();
    return JSON.parse(
      await readFile(await (await download).path(), 'utf8'),
    ) as { routes: { name: string }[]; unreadable: unknown };
  };
  const data = await read('#account-export');
  expect(data.routes.map((route) => route.name)).toEqual(['Weekend']);
  expect(data.unreadable).toEqual({
    encoding: 'nautavo-library entry as JSON, raw DEFLATE, base64url',
    entries: [garbled],
  });
  await expect(page.locator('#account-status')).toHaveText(said);
  // Before Next, the deletion's download says it too.
  await page.locator('#account-delete').click();
  expect((await read('#account-delete-download')).unreadable).toEqual(
    data.unreadable,
  );
  await expect(page.locator('#account-delete-intro-error')).toHaveText(said);
  await expect(page.locator('#account-delete-next')).toBeVisible();
  await page.context().close();
});

/** The notice of entries only on this device: its count, control and,
 * once opened, each name over why. */
const onlyHere = (page: Page) => ({
  count: page.locator('#account-only-count'),
  toggle: page.locator('#account-only-toggle'),
  list: page.locator('#account-only-list > li'),
});

test('say which entries stay only on this device and why, not that all synced', async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  // Another device already filled 1.3 MB of the account's 2 MB, with a
  // route this device reads: only the refusals leave the sync incomplete.
  const filler = {
    id: uuid(50),
    kind: 'route',
    changedAt: '2026-12-01T00:00:00.000Z',
    deleted: false,
    body: bodyOf(JSON.stringify(trackRoute('Filler', uuid(50), 77_600))),
  };
  expect(await sendToAccount(cookie, filler)).toBe('accepted');
  // Weekend fits; Coast ride (about 0.9 MB) is over the account's room;
  // Long tour (about 1.7 MB) is over the 1.5 MB entry limit and never sent.
  const weekend = record();
  const coast = trackRoute('Coast ride', uuid(3), 54_000);
  const uploads: Response[] = [];
  let bothUploads!: Promise<unknown>;
  const isUpload = (request: Request) =>
    request.method() === 'POST' &&
    new URL(request.url()).pathname === SYNC_PATH;
  const page = await device(browser, {
    beforeReload(page) {
      // Watch before the signed-in page can sync. These are its only two
      // uploads before we delete the filler. The test timeout bounds the wait.
      bothUploads = Promise.race([
        page.waitForResponse(
          (response) => {
            if (!isUpload(response.request())) return false;
            expect(response.status(), 'Sync upload HTTP status').toBe(200);
            uploads.push(response);
            return uploads.length === 2;
          },
          { timeout: 0 },
        ),
        page
          .waitForEvent('requestfailed', { predicate: isUpload, timeout: 0 })
          .then(() => {
            throw new Error('Sync upload failed at the network layer.');
          }),
      ]);
      // A fast failure can arrive while device() is still reloading.
      void bothUploads.catch(() => undefined);
    },
    jar: new CookieJar(cookie),
    sync: { active: true, email: ADDRESS },
    rows: {
      routes: [weekend, coast, trackRoute('Long tour', uuid(4), 100_000)],
    },
  });
  await openAccount(page);
  const synced = page.locator('#account-synced');
  const notice = onlyHere(page);
  await bothUploads;
  const results = await Promise.all(
    uploads.map(async (response) => {
      const { results } = (await response.json()) as { results: SyncResult[] };
      return results.map(({ id, status }) => ({ id, status }));
    }),
  );
  expect(results).toEqual([
    [{ id: weekend.id, status: 'accepted' }],
    [{ id: coast.id, status: 'quota' }],
  ]);
  await expect(synced).toHaveText('Not everything synced');
  await expect(notice.count).toHaveText('2 routes only on this device');
  await expect(notice.toggle).toHaveText('See routes');
  // Apart from the account's card and Sign out.
  await expect(
    page
      .locator('.account-who')
      .locator('xpath=..')
      .locator('#account-only-here'),
  ).toHaveCount(0);
  await expect(notice.list.first()).toBeHidden();
  await notice.toggle.click();
  await expect(notice.toggle).toHaveText('Hide');
  await expect(notice.list).toHaveText([
    'Coast rideNo room on the account',
    'Long tourOver the size limit for a route',
  ]);
  await expect(page.locator('.account-only-backup')).toHaveText(
    'To keep a copy, go to Settings and tap Save backup.',
  );
  expect((await syncState(page))?.lastSync).toBeUndefined();
  // On the account: the filler and Weekend only.
  expect(await count('sync_entry')).toBe(2);

  // Room on the account again: the next sync takes Coast ride, and only
  // Long tour stays here.
  expect(
    await sendToAccount(cookie, {
      id: filler.id,
      kind: filler.kind,
      changedAt: '2026-12-02T00:00:00.000Z',
      deleted: true,
    }),
  ).toBe('accepted');
  await page.reload();
  await openAccount(page);
  await expect(notice.count).toHaveText('1 route only on this device');
  await notice.toggle.click();
  await expect(notice.list).toHaveText([
    'Long tourOver the size limit for a route',
  ]);
  expect(await count('sync_entry')).toBe(3);
  await page.context().close();
});

/** Saved routes' rows, each warning's button and the detail it shows. */
const savedRows = (page: Page) => page.locator('#saved-list .library-row');
const warningOf = (page: Page, name: string) =>
  savedRows(page).filter({ hasText: name }).locator('.library-sync');
const detailOf = async (page: Page, name: string) =>
  page.locator(
    `#${(await warningOf(page, name).getAttribute('aria-controls'))!}`,
  );
/** Every card of Saved routes has the same height. */
const cardHeights = (page: Page) =>
  savedRows(page).evaluateAll((rows) =>
    rows.map((row) => Math.round(row.getBoundingClientRect().height)),
  );
/** A route the account took on another device, as this device's sends. */
const routeChange = (route: SavedRoute) => ({
  id: route.id,
  kind: 'route',
  changedAt: route.changedAt,
  deleted: false,
  body: bodyOf(JSON.stringify(route)),
});
/** Keeps in `page`, through the app's own module as the development
 * server gives it, what `account` answered for entries sent from there. */
async function recordAnswers(
  page: Page,
  account: string,
  answers: SyncAnswer[],
) {
  await page.evaluate(
    async ([account, answers]) => {
      const path: string = '/src/saved-routes.ts';
      const library = (await import(
        /* @vite-ignore */ path
      )) as typeof import('../src/saved-routes');
      await library.recordAnswers(account, answers, new Date().toISOString());
    },
    [account, answers] as const,
  );
}
/** Leaves `page`'s sync requests without an answer, as with no
 * connection, until the function it gives is called. */
async function unreachable(page: Page) {
  const isSync = (url: URL) => url.pathname === SYNC_PATH;
  await page.route(isSync, (route) => route.abort('internetdisconnected'));
  return () => page.unroute(isSync);
}

test('mark in Saved routes a refused edit of a synced route and a route only here, kept across a reload with no connection, until each is accepted', async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  // Another device filled 1.3 MB of the account's 2 MB.
  const filler = trackRoute('Filler', uuid(50), 77_600);
  filler.changedAt = '2026-12-01T00:00:00.000Z';
  expect(await sendToAccount(cookie, routeChange(filler))).toBe('accepted');
  // Serra dos Órgãos synced before; this device made it about 0.9 MB since.
  const serraBefore = trackRoute('Serra dos Órgãos', uuid(3), 10);
  serraBefore.changedAt = '2026-12-02T00:00:00.000Z';
  expect(await sendToAccount(cookie, routeChange(serraBefore))).toBe(
    'accepted',
  );
  const serra = {
    ...trackRoute('Serra dos Órgãos', uuid(3), 54_000),
    changedAt: '2026-12-03T00:00:00.000Z',
    syncedAt: serraBefore.changedAt,
  };
  // A long name never synced, also about 0.9 MB; Weekend fits.
  const long =
    'Travessia completa de Petrópolis a Teresópolis pela estrada velha';
  const travessia = trackRoute(long, uuid(4), 54_000);
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, email: ADDRESS },
    rows: { routes: [record(), serra, travessia] },
    viewport: { width: 320, height: 800 },
  });
  await openSavedRoutes(page);
  // The account's answers to both sends, kept for the revisions sent; the
  // sync itself is bounded only by the test's own time.
  await expect
    .poll(
      async () =>
        (await syncState(page))?.refused?.map(({ id, changedAt }) => ({
          id,
          changedAt,
        })),
      { timeout: 0 },
    )
    .toEqual([
      { id: serra.id, changedAt: serra.changedAt },
      { id: travessia.id, changedAt: travessia.changedAt },
    ]);
  await expect(page.locator('#saved-list .library-sync')).toHaveCount(2);
  await expect(warningOf(page, 'Weekend')).toHaveCount(0);
  await expect(warningOf(page, 'Serra')).toHaveAccessibleName(
    'Sync warning: Serra dos Órgãos',
  );
  await expect(warningOf(page, 'Travessia')).toHaveAccessibleName(
    `Sync warning: ${long}`,
  );
  // One height for every card, warning or not, short name or long.
  const heights = await cardHeights(page);
  expect(new Set(heights).size).toBe(1);

  // The triangle shows its route's detail only, below the card, and never
  // opens the route.
  const address = page.url();
  const serraDetail = await detailOf(page, 'Serra');
  const travessiaDetail = await detailOf(page, 'Travessia');
  await expect(serraDetail).toBeHidden();
  await warningOf(page, 'Serra').click();
  await expect(serraDetail).toHaveText(
    'The account has an earlier version. No room to sync the changes.',
  );
  await expect(warningOf(page, 'Serra')).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(travessiaDetail).toBeHidden();
  expect(page.url()).toBe(address);
  expect(await cardHeights(page)).toEqual(heights);
  expect(
    await serraDetail.evaluate((detail) => !!detail.closest('.library-row')),
  ).toBe(false);
  await warningOf(page, 'Travessia').click();
  await expect(travessiaDetail).toHaveText(
    'This route is only on this device. No room on the account.',
  );
  const refused = (await syncState(page))?.refused;
  expect(
    refused?.map(({ id, changedAt, reason, held }) => ({
      id,
      changedAt,
      reason,
      held,
    })),
  ).toEqual([
    { id: serra.id, changedAt: serra.changedAt, reason: 'quota', held: true },
    {
      id: travessia.id,
      changedAt: travessia.changedAt,
      reason: 'quota',
      held: false,
    },
  ]);

  // A page opened again while the account cannot be reached shows what it
  // last answered, as the last check.
  const reachable = await unreachable(page);
  await page.reload();
  await openSavedRoutes(page);
  await expect(page.locator('#saved-list .library-sync')).toHaveCount(2);
  await warningOf(page, 'Travessia').click();
  await expect(await detailOf(page, 'Travessia')).toHaveText(
    /^Last checked at \d\d:\d\d( [AP]M)?This route is only on this device\. No room on the account\.$/,
  );
  await reachable();

  // Room for one: the account takes the edit of Serra dos Órgãos, and only
  // Travessia keeps its warning, answered again.
  filler.changedAt = '2026-12-04T00:00:00.000Z';
  filler.route = trackRoute('Filler', uuid(50), 35_000).route;
  expect(await sendToAccount(cookie, routeChange(filler))).toBe('accepted');
  await page.reload();
  await openSavedRoutes(page);
  await expect(warningOf(page, 'Serra')).toHaveCount(0);
  await expect(warningOf(page, 'Travessia')).toHaveCount(1);
  await warningOf(page, 'Travessia').click();
  await expect(await detailOf(page, 'Travessia')).toHaveText(
    'This route is only on this device. No room on the account.',
  );
  expect(await cardHeights(page)).toEqual(heights);

  // An answer for another route, an earlier version or another account
  // leaves Travessia's warning as it is.
  const account = (await syncState(page))!.account!;
  const older = '2025-12-31T00:00:00.000Z';
  await recordAnswers(page, account, [
    { kind: 'route', id: record().id, changedAt: older },
  ]);
  await recordAnswers(page, account, [
    { kind: 'route', id: travessia.id, changedAt: older },
  ]);
  await recordAnswers(page, 'another-account', [
    { kind: 'route', id: travessia.id, changedAt: '2099-01-01T00:00:00.000Z' },
  ]);
  const kept = (await syncState(page))?.refused?.map((entry) => entry.id);
  expect(kept).toEqual([travessia.id]);
});

test('drop on a sign-in to another account the warnings the first one answered, even before this device sends anything to it', async ({
  browser,
}) => {
  // This device's record of Ana's account, with her answers to two routes:
  // an edit of a route she has, and a route she has not.
  await signedIn(ADDRESS);
  const ana = await userId();
  const serra = trackRoute('Serra dos Órgãos', uuid(3), 2);
  const travessia = trackRoute('Travessia', uuid(4), 2);
  const at = new Date().toISOString();
  const refusal = (route: SavedRoute, held: boolean) => ({
    kind: 'route' as const,
    id: route.id,
    changedAt: route.changedAt,
    reason: 'quota' as const,
    held,
    at,
  });
  const other = await signedIn('bob@example.com');
  const bob = await device(browser, {
    jar: new CookieJar(other),
    sync: {
      active: true,
      account: ana,
      email: ADDRESS,
      refused: [refusal(serra, true), refusal(travessia, false)],
    },
    rows: { routes: [record(), serra, travessia] },
    beforeReload: (page) =>
      void page.route(
        (url) => url.pathname === SYNC_PATH,
        (route) =>
          route.request().method() === 'POST'
            ? route.abort('internetdisconnected')
            : route.fallback(),
      ),
  });
  await openSavedRoutes(bob);
  await expect.poll(async () => (await syncState(bob))?.account).not.toBe(ana);
  await expect(bob.locator('#saved-list .library-row')).toHaveCount(3);
  await expect(bob.locator('#saved-list .library-sync')).toHaveCount(0);
  expect((await syncState(bob))?.refused).toBeUndefined();
});

for (const { language, width } of [
  { language: 'en', width: 320 },
  { language: 'en', width: 390 },
  { language: 'pt', width: 320 },
  { language: 'pt', width: 390 },
]) {
  test(`keep every Saved routes card one height with its warnings, ${language} at ${width} px`, async ({
    browser,
  }) => {
    const short = trackRoute('Volta da Lagoa', uuid(1), 2);
    const edited = trackRoute('Serra dos Órgãos', uuid(3), 2);
    const longName =
      'Contorno da Lagoa Rodrigo de Freitas pela ciclovia, sentido Ipanema';
    const long = trackRoute(longName, uuid(4), 2);
    const onlyHereName =
      'Travessia completa de Petrópolis a Teresópolis pela estrada velha';
    const onlyHere = trackRoute(onlyHereName, uuid(5), 2);
    const unknown = trackRoute('Circuito de Itaipava', uuid(6), 2);
    const at = new Date().toISOString();
    const refusal = (route: SavedRoute, held?: boolean) => ({
      kind: 'route' as const,
      id: route.id,
      changedAt: route.changedAt,
      reason: 'quota' as const,
      ...(held === undefined ? {} : { held }),
      at,
    });
    const page = await device(browser, {
      language,
      viewport: { width, height: 900 },
      touch: true,
      rows: { routes: [short, edited, long, onlyHere, unknown] },
      sync: {
        active: true,
        account: 'account',
        email: ADDRESS,
        refused: [
          refusal(edited, true),
          refusal(onlyHere, false),
          refusal(unknown),
        ],
      },
      // No answer from the account: the warnings stay as kept.
      beforeReload: (page) => void unreachable(page),
    });
    await openSavedRoutes(page);
    await expect(page.locator('#saved-list .library-sync')).toHaveCount(3);
    const label = language === 'pt' ? 'Aviso de sincronização' : 'Sync warning';
    await expect(warningOf(page, 'Travessia')).toHaveAccessibleName(
      `${label}: ${onlyHereName}`,
    );
    await expect(
      savedRows(page).filter({ hasText: 'Contorno' }).locator('.library-open'),
    ).toHaveAccessibleName(
      `${language === 'pt' ? 'Abrir rota salva' : 'Open saved route'}: ${longName}`,
    );
    const layout = () =>
      savedRows(page).evaluateAll((rows) =>
        rows.map((row) => {
          const box = (element: Element) => element.getBoundingClientRect();
          const open = row.querySelector('.library-open')!;
          const name = open.querySelector('strong')!;
          const distance = open.querySelector('small')!;
          const lines = Math.round(
            box(name).height / parseFloat(getComputedStyle(name).lineHeight),
          );
          const warning = row.querySelector('.library-sync');
          const remove = row.lastElementChild!;
          return {
            height: Math.round(box(row).height),
            lines,
            distanceWhole: distance.scrollWidth <= distance.clientWidth,
            // Name and distance centered in the card, to a pixel.
            centered:
              Math.abs(
                (box(name).top + box(distance).bottom) / 2 -
                  (box(row).top + box(row).bottom) / 2,
              ) <= 1,
            targets: [warning, remove].flatMap((target) =>
              target
                ? [[box(target).width, box(target).height].map(Math.round)]
                : [],
            ),
            apart: !warning || box(warning).right <= box(remove).left,
            inside: box(row).right <= innerWidth,
          };
        }),
      );
    const closed = await layout();
    expect(new Set(closed.map((row) => row.height)).size).toBe(1);
    for (const row of closed) {
      expect(row.lines).toBeLessThanOrEqual(2);
      expect(row).toMatchObject({
        distanceWhole: true,
        centered: true,
        apart: true,
        inside: true,
      });
      for (const target of row.targets) expect(target).toEqual([44, 44]);
    }
    expect(closed.map((row) => row.lines)).toContain(1);
    expect(closed.map((row) => row.lines)).toContain(2);

    // Each detail below its own card, which keeps its height.
    const words =
      language === 'pt'
        ? [
            'A conta tem uma versão anterior. Sem espaço para sincronizar as alterações.',
            'Esta rota está só neste aparelho. Sem espaço na conta.',
            'Não foi possível confirmar se a conta tem uma cópia desta rota. Sem espaço na conta.',
          ]
        : [
            'The account has an earlier version. No room to sync the changes.',
            'This route is only on this device. No room on the account.',
            'Could not confirm whether the account has a copy of this route. No room on the account.',
          ];
    for (const [name, said] of [
      ['Serra', words[0]],
      ['Travessia', words[1]],
      ['Itaipava', words[2]],
    ] as const) {
      await warningOf(page, name).click();
      const detail = await detailOf(page, name);
      // Kept from before this page opened, so it says when it was checked.
      await expect(detail).toHaveText(
        new RegExp(
          `^(Last checked at|Última verificação às) \\d\\d:\\d\\d( [AP]M)?${said.replace(/[.]/g, '\\.')}$`,
        ),
      );
      const card = savedRows(page).filter({ hasText: name });
      const [cardBox, detailBox] = [
        (await card.boundingBox())!,
        (await detail.boundingBox())!,
      ];
      expect(detailBox.y).toBeGreaterThanOrEqual(cardBox.y + cardBox.height);
      expect(detailBox.x + detailBox.width).toBeLessThanOrEqual(width);
    }
    expect((await layout()).map((row) => row.height)).toEqual(
      closed.map((row) => row.height),
    );
  });
}

test('say neither that the account has a copy nor that it has none when its answer does not say, as an older server', async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  // Another device filled 1.3 MB of the account's 2 MB.
  const filler = trackRoute('Filler', uuid(50), 77_600);
  filler.changedAt = '2026-12-01T00:00:00.000Z';
  expect(await sendToAccount(cookie, routeChange(filler))).toBe('accepted');
  const travessia = trackRoute('Travessia', uuid(4), 54_000);
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, email: ADDRESS },
    rows: { routes: [travessia] },
    // The account's answers, without what a server before #464 left out.
    answer: async (path, response) => {
      if (path !== SYNC_PATH || !response.ok) return response;
      const answer = (await response.clone().json()) as {
        results?: { held?: boolean }[];
      };
      if (!answer.results) return response;
      for (const result of answer.results) delete result.held;
      return new Response(JSON.stringify(answer), response);
    },
  });
  await openSavedRoutes(page);
  await warningOf(page, 'Travessia').click();
  await expect(await detailOf(page, 'Travessia')).toHaveText(
    'Could not confirm whether the account has a copy of this route. No room on the account.',
  );
  const [refusal] = (await syncState(page))!.refused!;
  expect(refusal).toMatchObject({ id: travessia.id, reason: 'quota' });
  expect(refusal).not.toHaveProperty('held');
  await page.context().close();
});

/** The bytes the account `user` holds as its quota counts them. */
const usedOnAccount = async (user: string) =>
  (await env.DB.prepare(
    `SELECT COALESCE(SUM(CASE WHEN "deleted" = 0 THEN "size" END), 0) AS "used"
     FROM "sync_entry" WHERE "userId" = ?1`,
  )
    .bind(user)
    .first<{ used: number }>())!.used;
/** My account's space as the page shows it: its words, the meter's
 * attributes, the bar's fill and track, and its accessible text. */
const shownSpace = (page: Page) =>
  page.locator('.account-space').evaluate((row) => {
    const meter = row.querySelector('#account-space')!;
    const bar = row.querySelector<HTMLElement>('#account-space-bar')!;
    const fill = bar.firstElementChild!;
    const attribute = (name: string) => meter.getAttribute(name);
    return {
      value: row.querySelector('#account-space-value')!.textContent,
      role: attribute('role'),
      valuetext: attribute('aria-valuetext'),
      valuenow: attribute('aria-valuenow'),
      valuemax: attribute('aria-valuemax'),
      bar: !bar.hidden,
      fill: getComputedStyle(fill).backgroundColor,
      short:
        bar.getBoundingClientRect().width - fill.getBoundingClientRect().width,
      unknown: !row.querySelector<HTMLElement>('#account-space-unknown')!
        .hidden,
    };
  });
/** `bytes` as My account writes them in English: whole kilobytes, cut
 * down, of the account's 2,000, and "< 1 KB" under one. */
const inKilobytes = (bytes: number) =>
  `${bytes > 0 && bytes < 1_000 ? '< 1' : Math.floor(bytes / 1_000).toLocaleString('en')} KB of 2,000 KB`;
/** The fills of the space's bar: green, orange from 70%, red from 90%. */
const FILL = {
  normal: 'rgb(15, 122, 107)',
  high: 'rgb(180, 83, 9)',
  critical: 'rgb(163, 38, 43)',
};
/** Changes the account's answers to give `space()` as its space. */
const withSpace =
  (space: () => AccountSpace | undefined) =>
  async (path: string, response: globalThis.Response) => {
    if (path !== SYNC_PATH || !response.ok) return response;
    const answer = (await response.clone().json()) as { space?: unknown };
    const given = space();
    if (given) answer.space = given;
    else delete answer.space;
    return new Response(JSON.stringify(answer), response);
  };

for (const { language, width } of [
  { language: 'en', width: 320 },
  { language: 'en', width: 390 },
  { language: 'pt', width: 320 },
  { language: 'pt', width: 390 },
]) {
  test(`show the account's space as a meter, green, orange from 70% and red from 90%, full only at the limit, ${language} at ${width} px`, async ({
    browser,
  }) => {
    const cookie = await signedIn(ADDRESS);
    const account = await userId();
    let used = 0;
    const page = await device(browser, {
      jar: new CookieJar(cookie),
      language,
      viewport: { width, height: 800 },
      sync: { active: true, account, email: LONG_ADDRESS },
      answer: withSpace(() => ({ used, limit: ACCOUNT_BYTES })),
    });
    const pt = language === 'pt';
    const of = pt ? 'de 2.000 KB' : 'of 2,000 KB';
    const under = pt ? `menos de 1 KB ${of}` : `less than 1 KB ${of}`;
    for (const [bytes, words, spoken, level] of [
      [0, `0 KB ${of}`, `0 KB ${of}`, 'normal'],
      [1, `< 1 KB ${of}`, under, 'normal'],
      [999, `< 1 KB ${of}`, under, 'normal'],
      [1_000, `1 KB ${of}`, `1 KB ${of}`, 'normal'],
      [1_399_999, pt ? `1.399 KB ${of}` : `1,399 KB ${of}`, '', 'normal'],
      [1_400_000, pt ? `1.400 KB ${of}` : `1,400 KB ${of}`, '', 'high'],
      [1_800_000, pt ? `1.800 KB ${of}` : `1,800 KB ${of}`, '', 'critical'],
      [1_999_999, pt ? `1.999 KB ${of}` : `1,999 KB ${of}`, '', 'critical'],
      [ACCOUNT_BYTES, pt ? `2.000 KB ${of}` : `2,000 KB ${of}`, '', 'critical'],
    ] as const) {
      used = bytes;
      await page.reload();
      await openAccount(page);
      await expect(page.locator('#account-synced')).toHaveText(
        /^(Synced at|Sincronizado às) /,
      );
      await expect(page.locator('#account-space-value')).toHaveText(words);
      const shown = await shownSpace(page);
      expect(shown, `${bytes} bytes`).toMatchObject({
        role: 'meter',
        valuetext: spoken || words,
        valuenow: String(bytes),
        valuemax: String(ACCOUNT_BYTES),
        bar: true,
        unknown: false,
      });
      if (bytes) expect(shown.fill, `${bytes} bytes`).toBe(FILL[level]);
      // Full only at the limit; short of the end below it.
      if (bytes === ACCOUNT_BYTES) expect(shown.short).toBeLessThan(0.5);
      else expect(shown.short, `${bytes} bytes`).toBeGreaterThanOrEqual(3.5);
      expect(await layoutProblems(page), `${bytes} bytes`).toEqual([]);
      // Read once, as a meter named for the account's space: its words are
      // its value, not a text of their own.
      await expect(page.locator('.account-space')).toMatchAriaSnapshot(
        `- meter "${pt ? 'Espaço na conta' : 'Account space'}"`,
      );
      const tree = await page.locator('#account-dialog').ariaSnapshot();
      expect(tree.split(of).length - 1, `${bytes} bytes`).toBeLessThanOrEqual(
        1,
      );
      expect(tree, `${bytes} bytes`).not.toContain('< 1 KB');
    }
    // One line each, under the address, the bar as wide as its words' room.
    const box = await page.locator('.account-space').evaluate((row) => {
      const line = (id: string) =>
        row.querySelector(id)!.getClientRects().length;
      const text = row.querySelector('#account-space')!.getBoundingClientRect();
      const bar = row
        .querySelector('#account-space-bar')!
        .getBoundingClientRect();
      return {
        lines: [line('#account-space-label'), line('#account-space-value')],
        bar: Math.round(text.width - bar.width),
      };
    });
    expect(box).toEqual({ lines: [1, 1], bar: 0 });
  });
}

test("count the account's space on the server: what it took, not what it refused or what waits here, and less once a route is deleted", async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  const account = await userId();
  // Another device filled about 1.3 MB of the account's 2 MB.
  const filler = trackRoute('Filler', uuid(50), 77_600);
  filler.changedAt = '2026-12-01T00:00:00.000Z';
  expect(await sendToAccount(cookie, routeChange(filler))).toBe('accepted');
  // This device has a small route the account takes and a large one it
  // refuses for its quota.
  const small = trackRoute('Serra dos Órgãos', uuid(3), 10);
  const large = trackRoute('Travessia', uuid(4), 54_000);
  // While `sends` is off, this device reads the account and sends nothing.
  let sends = true;
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, account, email: ADDRESS },
    rows: { routes: [small, large] },
    beforeReload: (page) =>
      void page.route(
        (url) => url.pathname === SYNC_PATH,
        (route) =>
          !sends && route.request().method() === 'POST'
            ? route.abort('internetdisconnected')
            : route.fallback(),
      ),
  });
  await openAccount(page);
  await expect(page.locator('#account-only-here')).toBeVisible();
  const taken = await usedOnAccount(account);
  expect(await count('sync_entry')).toBe(2);
  await expect
    .poll(async () => (await syncState(page))?.space)
    .toEqual({ used: taken, limit: ACCOUNT_BYTES });
  await expect(page.locator('#account-space-value')).toHaveText(
    inKilobytes(taken),
  );
  expect((await shownSpace(page)).valuenow).toBe(String(taken));
  // The other device deletes its route: this device's next read gives
  // the space without it, the refused route, still waiting here, not
  // counted.
  expect(
    await sendToAccount(cookie, {
      id: filler.id,
      kind: 'route',
      changedAt: '2026-12-02T00:00:00.000Z',
      deleted: true,
    }),
  ).toBe('accepted');
  sends = false;
  await page.reload();
  await openAccount(page);
  const left = await usedOnAccount(account);
  expect(left).toBeLessThan(1_000);
  await expect
    .poll(async () => (await syncState(page))?.space?.used)
    .toBe(left);
  await expect(page.locator('#account-space-value')).toHaveText(
    inKilobytes(left),
  );
  // With room again, the large route goes and counts once the account
  // took it.
  sends = true;
  await page.reload();
  await openAccount(page);
  await expect(page.locator('#account-synced')).toHaveText(/^Synced at /);
  const all = await usedOnAccount(account);
  expect(all).toBeGreaterThan(left + 800_000);
  await expect.poll(async () => (await syncState(page))?.space?.used).toBe(all);
  await expect(page.locator('#account-space-value')).toHaveText(
    inKilobytes(all),
  );
});

test("keep the account's last space while a sync runs and offline, with a dash and no bar or meter when none is known, and no error from a server that does not say", async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  const account = await userId();
  // A sync under way: the answers do not come, the space kept shows.
  let offline = false;
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    language: 'pt',
    sync: {
      active: true,
      account,
      email: ADDRESS,
      space: { used: 1_500_000, limit: ACCOUNT_BYTES },
    },
    beforeReload: (page) =>
      void page.route(
        (url) => url.pathname === SYNC_PATH,
        (route) =>
          offline
            ? route.abort('internetdisconnected')
            : new Promise<void>(() => {}),
      ),
  });
  await openAccount(page);
  await expect(page.locator('#account-synced')).toHaveText('Sincronizando…');
  await expect(page.locator('#account-space-value')).toHaveText(
    '1.500 KB de 2.000 KB',
  );
  expect(await shownSpace(page)).toMatchObject({
    role: 'meter',
    bar: true,
    fill: FILL.high,
  });
  // Offline after a reload: the same, from this device's record.
  offline = true;
  await page.reload();
  await openAccount(page);
  await expect(page.locator('#account-synced')).not.toHaveText(
    'Sincronizando…',
  );
  await expect(page.locator('#account-space-value')).toHaveText(
    '1.500 KB de 2.000 KB',
  );
  await page.context().close();
  // None known, offline: a dash, no bar, no meter, and words for screen
  // readers.
  const none = await device(browser, {
    jar: new CookieJar(cookie),
    language: 'pt',
    sync: { active: true, account, email: ADDRESS },
    beforeReload: (page) =>
      void page.route(
        (url) => url.pathname === SYNC_PATH,
        (route) => route.abort('internetdisconnected'),
      ),
  });
  await openAccount(none);
  await expect(none.locator('#account-space-value')).toHaveText('–');
  expect(await shownSpace(none)).toMatchObject({
    role: null,
    valuetext: null,
    bar: false,
    unknown: true,
  });
  await expect(none.locator('.account-space')).toMatchAriaSnapshot(
    `- text: Espaço na conta Ainda não disponível`,
  );
  await none.context().close();

  // A server that gives no space: the sync ends as usual, the last space
  // kept stays, and none known stays a dash.
  for (const space of [{ used: 1_500_000, limit: ACCOUNT_BYTES }, undefined]) {
    const older = await device(browser, {
      jar: new CookieJar(cookie),
      sync: {
        active: true,
        account,
        email: ADDRESS,
        ...(space ? { space } : {}),
      },
      rows: { routes: [record()] },
      answer: withSpace(() => undefined),
    });
    await openAccount(older);
    await expect(older.locator('#account-synced')).toHaveText(/^Synced at /);
    expect(await count('sync_entry')).toBe(1);
    await expect(older.locator('#account-space-value')).toHaveText(
      space ? '1,500 KB of 2,000 KB' : '–',
    );
    expect((await syncState(older))?.space).toEqual(space);
    await older.context().close();
  }
});

test("drop the account's space on a sign-in to another account, and never keep a late answer of the first one", async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  const ana = await userId();
  let held = false;
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: {
      active: true,
      account: ana,
      email: ADDRESS,
      space: { used: 1_900_000, limit: ACCOUNT_BYTES },
    },
    beforeReload: (page) =>
      void page.route(
        (url) => url.pathname === SYNC_PATH,
        (route) => (held ? new Promise<void>(() => {}) : route.fallback()),
      ),
  });
  await mockTurnstile(page);
  await page.reload();
  await openAccount(page);
  await expect(page.locator('#account-space-value')).toHaveText(
    '0 KB of 2,000 KB',
  );
  // Ana signs out, Bob signs in; his first answers do not come yet.
  await page.locator('#account-sign-out').click();
  await page.locator('#close-account').click();
  held = true;
  await signIn(page, 'bob@example.com');
  const bob = await userId();
  expect(bob).not.toBe(ana);
  await expect(page.locator('#account-in-email')).toHaveText('bob@example.com');
  await expect(page.locator('#account-space-value')).toHaveText('–');
  expect((await syncState(page))?.space).toBeUndefined();
  // A late answer of Ana's account is not kept for Bob's.
  await page.evaluate(async (ana) => {
    const path: string = '/src/saved-routes.ts';
    const library = (await import(
      /* @vite-ignore */ path
    )) as typeof import('../src/saved-routes');
    await library.recordSpace(ana, { used: 1_900_000, limit: 2_000_000 });
  }, ana);
  expect((await syncState(page))?.space).toBeUndefined();
  await expect(page.locator('#account-space-value')).toHaveText('–');
  // Bob's own answer comes: his account is empty.
  held = false;
  await page.reload();
  await openAccount(page);
  await expect(page.locator('#account-space-value')).toHaveText(
    '0 KB of 2,000 KB',
  );
  expect((await syncState(page))?.space).toEqual({
    used: 0,
    limit: ACCOUNT_BYTES,
  });
});

test("show the account's space on a device already up to date that kept none, without reading the account again or sending anything", async ({
  browser,
}) => {
  // An account in use, and a device that synced it before this version:
  // its cursor at the account's last change, its route confirmed, and no
  // space kept.
  const cookie = await signedIn(ADDRESS);
  const account = await userId();
  const route = trackRoute('Serra dos Órgãos', uuid(3), 20_000);
  route.changedAt = '2026-12-01T00:00:00.000Z';
  expect(await sendToAccount(cookie, routeChange(route))).toBe('accepted');
  const last = (await env.DB.prepare(
    `SELECT "revision", "id" FROM "sync_entry" WHERE "userId" = ?1`,
  )
    .bind(account)
    .first<{ revision: number; id: string }>())!;
  const cursor = `${last.revision}:${last.id}`;
  // The device's sync requests, and how many changes each read gave.
  const asked: string[] = [];
  const read: number[] = [];
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, account, email: ADDRESS, cursor },
    rows: { routes: [{ ...route, syncedAt: route.changedAt }] },
    answer: async (path, response) => {
      if (path === SYNC_PATH && response.ok) {
        const answer = (await response.clone().json()) as {
          entries?: unknown[];
        };
        if (answer.entries) read.push(answer.entries.length);
      }
      return response;
    },
    beforeReload: (page) =>
      void page.on('request', (request) => {
        const url = new URL(request.url());
        if (url.pathname === SYNC_PATH)
          asked.push(`${request.method()} ${url.search}`);
      }),
  });
  await openAccount(page);
  await expect(page.locator('#account-synced')).toHaveText(/^Synced at /);
  const used = await usedOnAccount(account);
  expect(used).toBeGreaterThan(300_000);
  await expect(page.locator('#account-space-value')).toHaveText(
    inKilobytes(used),
  );
  // One read from the device's own cursor, with no change in it, and no
  // send; the cursor stays.
  expect(asked).toEqual([`GET ?after=${encodeURIComponent(cursor)}`]);
  expect(read).toEqual([0]);
  expect(await syncState(page)).toMatchObject({
    cursor,
    space: { used, limit: ACCOUNT_BYTES },
  });
});

test('keep the space the account confirmed for a request taken when the next one fails, without the one that failed', async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  const account = await userId();
  // Two routes of about 180 KB each: more than one request takes.
  const serra = trackRoute('Serra dos Órgãos', uuid(3), 10_600);
  const travessia = trackRoute('Travessia', uuid(4), 10_600);
  let posts = 0;
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, account, email: ADDRESS },
    rows: { routes: [serra, travessia] },
    beforeReload: (page) =>
      void page.route(
        (url) => url.pathname === SYNC_PATH,
        (route) =>
          route.request().method() === 'POST' && ++posts === 2
            ? route.abort('internetdisconnected')
            : route.fallback(),
      ),
  });
  await openAccount(page);
  await expect(page.locator('#account-synced')).not.toHaveText('Syncing…');
  expect(posts).toBe(2);
  // The account took the first request's route alone.
  expect(await count('sync_entry')).toBe(1);
  const used = await usedOnAccount(account);
  expect(used).toBeGreaterThan(150_000);
  expect(used).toBeLessThan(250_000);
  await expect
    .poll(async () => (await syncState(page))?.space)
    .toEqual({ used, limit: ACCOUNT_BYTES });
  await expect(page.locator('#account-space-value')).toHaveText(
    inKilobytes(used),
  );
});

test('keep the focus in its saved route as its sync warning comes and goes: Delete stays Delete, a warning gone gives way to its route', async ({
  browser,
}) => {
  const serra = trackRoute('Serra dos Órgãos', uuid(3), 2);
  const weekend = trackRoute('Volta da Lagoa', uuid(1), 2);
  const page = await device(browser, {
    rows: { routes: [weekend, serra] },
    sync: { active: true, account: 'account', email: ADDRESS },
    beforeReload: (page) => void unreachable(page),
  });
  await openSavedRoutes(page);
  const row = () => savedRows(page).filter({ hasText: 'Serra' });
  const remove = () =>
    page.getByRole('button', {
      name: `Delete saved route: ${serra.name}`,
      exact: true,
    });
  const open = () =>
    page.getByRole('button', {
      name: `Open saved route: ${serra.name}`,
      exact: true,
    });
  await remove().focus();
  const refused = {
    kind: 'route' as const,
    id: serra.id,
    changedAt: serra.changedAt,
  };
  await recordAnswers(page, 'account', [
    { ...refused, refusal: { reason: 'quota', held: true } },
  ]);
  await expect(warningOf(page, 'Serra')).toBeVisible();
  await expect(remove()).toBeFocused();
  await expect(row().locator('button').last()).toBeFocused();

  // The warning focused goes: the focus moves to its route's name, never
  // to Delete beside it.
  await warningOf(page, 'Serra').focus();
  await recordAnswers(page, 'account', [refused]);
  await expect(warningOf(page, 'Serra')).toHaveCount(0);
  await expect(open()).toBeFocused();
  await expect(remove()).not.toBeFocused();
  await page.context().close();
});

test('name routes and places together as items, each limit as its own', async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  // A place whose address holds 2.4 MB of text that hardly compresses.
  let seed = 7;
  const letters =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const place = Array.from({ length: 2_400_000 }, () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return letters[(seed >>> 0) % 62];
  }).join('');
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, email: ADDRESS },
    rows: {
      routes: [trackRoute('Long tour', uuid(4), 100_000)],
      favorites: [{ ...favorite('Cabin', uuid(5)), place }],
    },
  });
  await openAccount(page);
  const notice = onlyHere(page);
  await expect(notice.count).toHaveText('2 items only on this device');
  await expect(notice.toggle).toHaveText('See items');
  await notice.toggle.click();
  await expect(notice.list).toHaveText([
    'CabinOver the size limit for a place',
    'Long tourOver the size limit for a route',
  ]);
  await page.context().close();
});

// An hour before a fixed time (UTC, as the tests run): the same day at
// noon, the day before just past midnight.
for (const { day, now, shown } of [
  {
    day: 'the same day',
    now: '2026-12-16T12:30:00.000Z',
    shown: 'Last synced at 11:30 AM',
  },
  {
    day: 'the day before',
    now: '2026-12-17T00:30:00.000Z',
    shown: 'Last synced on Dec 16 at 11:30 PM',
  },
])
  test(`a time kept from before is the last sync, never this one (${day})`, async ({
    browser,
  }) => {
    const cookie = await signedIn(ADDRESS);
    const lastSync = new Date(Date.parse(now) - 60 * 60_000).toISOString();
    const page = await device(browser, {
      jar: new CookieJar(cookie),
      sync: { active: true, email: ADDRESS, lastSync },
      rows: { routes: [record()] },
      now: new Date(now),
    });
    // The page opens again and its sync does not get through: the time kept
    // stays, neither cleared nor moved to now.
    await page.route(`**${SYNC_PATH}**`, (route) => route.abort());
    await page.reload();
    await openAccount(page);
    await expect(page.locator('#account-synced')).toHaveText(shown);
    expect((await syncState(page))?.lastSync).toBe(lastSync);
    await expect(page.locator('#account-only-here')).toBeHidden();
    await page.context().close();
  });

test('delete the account in two steps, from its final button only', async ({
  browser,
}) => {
  const asked = requests();
  const page = await device(browser, {
    rows: { routes: [record()] },
    seen: asked.seen,
  });
  await mockTurnstile(page);
  await page.reload();
  await signIn(page);
  // What leaves and what stays, with the download first; Cancel sends
  // nothing.
  await page.locator('#account-delete').click();
  await expect(page.locator('#account-delete-intro')).toContainText(
    'Removed from the account',
  );
  await expect(page.locator('#account-delete-intro')).toContainText(
    'Kept on your devices',
  );
  await expect(page.locator('#account-delete-intro')).toContainText(
    'within 7 days',
  );
  await expect(page.locator('#account-delete-download')).toBeVisible();
  await page.locator('#account-delete-keep').click();
  await expect(page.locator('#account-delete-dialog')).toBeHidden();
  // Back returns to the first step; a wrong word keeps the button off.
  await confirmDeletion(page, 'delet');
  await page.locator('#account-delete-back').click();
  await expect(page.locator('#account-delete-intro')).toBeVisible();
  await page.locator('#account-delete-next').click();
  await expect(page.locator('#account-delete-confirm')).toBeDisabled();
  await page.locator('#account-delete-word').fill('delete');
  await expect(page.locator('#account-delete-code')).toBeHidden();
  // Enter (Done on a phone) only ends the typing.
  await page.locator('#account-delete-word').press('Enter');
  await page.waitForTimeout(500);
  await expect(page.locator('#account-delete-dialog')).toBeVisible();
  expect(asked.count('/delete-user')).toBe(0);
  expect(await count('user')).toBe(1);
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-dialog')).toBeHidden();
  const status = page.locator('#account-status');
  await expect(status).toHaveText(
    'Account deleted. Your routes stay on this device.',
  );
  await expect(status).toBeFocused();
  expect(asked.count('/delete-user')).toBe(1);
  expect(await count('user')).toBe(0);
  expect(await libraryEntry(page, 'routes')).toHaveLength(1);
  expect((await syncState(page))?.email).toBeUndefined();
});

test('an older sign-in asks for a code only on Send code, used once', async ({
  browser,
}) => {
  const asked = requests();
  const page = await device(browser, { seen: asked.seen });
  await mockTurnstile(page);
  await page.reload();
  await signIn(page);
  // The Worker asks for a recent sign-in the device did not expect: the
  // sheet says why and sends nothing by itself.
  await ageSession();
  const codes = sent.length;
  await confirmDeletion(page);
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-code')).toContainText(
    'needs a sign-in from the last 15 minutes',
  );
  await expect(page.locator('#account-delete-entry')).toBeHidden();
  await expect(page.locator('#account-delete-confirm')).toBeDisabled();
  await page.waitForTimeout(500);
  expect(sent.length).toBe(codes);
  // A code that could not be sent is never said to be sent.
  await page.route('**/send-verification-otp', (route) =>
    route.fulfill({ status: 503, json: {} }),
  );
  await page.locator('#account-delete-send').click();
  await expect(page.locator('#account-delete-error')).toHaveText(
    'The code could not be sent. Try again later.',
  );
  await expect(page.locator('#account-delete-entry')).toBeHidden();
  await page.unroute('**/send-verification-otp');
  await page.locator('#account-delete-send').click();
  await expect(page.locator('#account-delete-email')).toHaveText(ADDRESS);
  await expect(page.locator('#account-delete-otp')).toBeFocused();
  await expect(page.locator('#account-delete-send')).toHaveText('New code');
  expect(sent.length).toBe(codes + 1);
  await page.locator('#account-delete-otp').fill(lastCode());
  await page.locator('#account-delete-otp').press('Enter');
  await page.waitForTimeout(500);
  expect(asked.count('/sign-in/email-otp')).toBe(1);
  // The code is accepted, then the deletion fails: the code, spent, is
  // never asked again.
  await page.route('**/delete-user', (route) =>
    route.fulfill({ status: 500, json: {} }),
  );
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-error')).toHaveText(
    'Something went wrong. Try again.',
  );
  await expect(page.locator('#account-delete-code')).toBeHidden();
  await expect(page.locator('#account-delete-confirm')).toBeEnabled();
  await page.unroute('**/delete-user');
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-dialog')).toBeHidden();
  expect(asked.count('/sign-in/email-otp')).toBe(2);
  expect(await count('user')).toBe(0);
});

test('a sign-in the device knows is old shows the code at once, unsent', async ({
  browser,
}) => {
  const page = await device(browser);
  await mockTurnstile(page);
  await page.reload();
  await signIn(page);
  await patchSyncState(page, { signedInAt: '2026-01-01T00:00:00.000Z' });
  const codes = sent.length;
  await confirmDeletion(page);
  await expect(page.locator('#account-delete-code')).toBeVisible();
  await expect(page.locator('#account-delete-entry')).toBeHidden();
  await page.waitForTimeout(500);
  expect(sent.length).toBe(codes);
});

test('a slow deletion offers no way back, and a lost answer says it is not known', async ({
  browser,
}) => {
  const asked = requests();
  const page = await device(browser, { seen: asked.seen });
  await mockTurnstile(page);
  await page.reload();
  await signIn(page);
  // The answer lost: neither deleted nor kept is said, nothing is asked
  // again, and the sheet can be closed.
  await page.route('**/delete-user', (route) => route.abort());
  await confirmDeletion(page);
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-error')).toHaveText(
    'Could not confirm whether the account was deleted.',
  );
  await expect(page.locator('#account-delete-actions')).toBeHidden();
  await expect(page.locator('#account-delete-done')).toBeFocused();
  await page.waitForTimeout(500);
  expect(asked.count('/sign-in/email-otp')).toBe(1);
  await page.locator('#account-delete-done').click();
  await expect(page.locator('#account-delete-dialog')).toBeHidden();
  await expect(page.locator('#account-status')).toHaveText('');
  await page.unroute('**/delete-user');

  // Slow: the button says so, and neither Back, the close button nor
  // Escape is offered meanwhile.
  await page.route('**/delete-user', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.fallback();
  });
  await confirmDeletion(page);
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-confirm')).toHaveText(
    'Deleting the account…',
  );
  await expect(page.locator('#account-delete-back')).toBeHidden();
  await expect(
    page.locator('#account-delete-dialog .account-sheet-close'),
  ).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('#account-delete-dialog')).toBeVisible();
  await expect(page.locator('#account-delete-dialog')).toBeHidden();
  await expect(page.locator('#account-status')).toBeFocused();
  expect(await count('user')).toBe(0);
});

test('an ended session says so and stops syncing', async ({ browser }) => {
  const page = await device(browser, {
    jar: new CookieJar(),
    sync: {
      active: true,
      account: 'gone',
      email: ADDRESS,
      signedInAt: new Date().toISOString(),
    },
  });
  await expect.poll(async () => (await syncState(page))?.active).toBe(false);
  await openSignIn(page);
  await expect(page.locator('#account-sheet-title')).toHaveText(
    'Session ended',
  );
  await expect(page.locator('#account-email')).toHaveValue(ADDRESS);
});

/**
 * Layout problems in My account and the account's open sheet: anything past an edge or below the screen,
 * text meant for one line that wraps, and an address shown cut that does
 * not keep the whole as its title.
 */
const layoutProblems = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    const sheet = document.querySelector<HTMLElement>('.account-dialog[open]');
    const roots = sheet
      ? [sheet]
      : [document.querySelector<HTMLElement>('#account-dialog[open]')!];
    const shown = (element: Element) =>
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== 'hidden';
    for (const root of roots) {
      const box = root.getBoundingClientRect();
      for (const element of root.querySelectorAll<HTMLElement>('*'))
        if (
          shown(element) &&
          element.getBoundingClientRect().right > box.right + 1
        )
          out.push(`${element.id || element.className} overflows`);
      if (sheet && box.bottom > innerHeight + 1)
        out.push('sheet below the screen');
    }
    const inRoots = (element: Element | null) =>
      Boolean(element) && roots.some((root) => root.contains(element));
    // In a sheet, the blocks of each step keep a gap between them and share
    // one width, Turnstile's widget included.
    for (const group of sheet?.querySelectorAll<HTMLElement>(
      'form, :scope > div:not(.account-sheet-head)',
    ) ?? []) {
      if (!shown(group)) continue;
      const blocks = [...group.children].filter(
        (child) => shown(child) && child.getBoundingClientRect().height > 0,
      );
      const first = blocks[0]?.getBoundingClientRect();
      const inLine = (edge: DOMRect) =>
        Math.abs(edge.left - first.left) <= 1 &&
        Math.abs(edge.right - first.right) <= 1;
      for (const [i, block] of blocks.entries()) {
        const here = block.getBoundingClientRect();
        const name = block.id || block.className;
        if (i > 0) {
          const gap = here.top - blocks[i - 1].getBoundingClientRect().bottom;
          if (gap < 7.5)
            out.push(`${name} ${Math.round(gap)}px under the last`);
        }
        if (block.tagName !== 'P' && !inLine(here))
          out.push(`${name} out of line`);
      }
      const widget = group.querySelector('.turnstile-stub');
      if (widget && shown(widget) && !inLine(widget.getBoundingClientRect()))
        out.push('Turnstile out of line');
    }
    const lines = (element: Element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return new Set(
        [...range.getClientRects()].map((rect) => Math.round(rect.top)),
      ).size;
    };
    for (const id of [
      'account-title',
      'account-send',
      'account-sign-in',
      'account-resend',
      'account-change',
      'account-export',
      'account-delete',
      'account-sheet-title',
      'account-delete-title',
      'account-delete-keep',
      'account-delete-next',
      'account-delete-download',
      'account-delete-back',
      'account-delete-confirm',
      'account-delete-send',
      'account-delete-done',
      'account-privacy-title',
      'account-only-toggle',
    ]) {
      const element = document.getElementById(id)!;
      // A row's name, apart from its icon.
      const text = element.querySelector('.button-label') ?? element;
      if (inRoots(element) && shown(element) && lines(text) > 1)
        out.push(`${id} wraps`);
    }
    for (const element of roots.flatMap((root) => [
      ...root.querySelectorAll<HTMLElement>('.account-address'),
    ]))
      if (shown(element) && element.textContent) {
        if (lines(element) > 1) out.push(`${element.id} wraps`);
        if (
          element.scrollWidth > element.clientWidth &&
          element.title !== element.textContent
        )
          out.push(`${element.id} cut without its title`);
      }
    // A name only on this device takes two lines at most, as in Saved
    // routes; one cut there keeps the whole as its title.
    for (const element of roots.flatMap((root) => [
      ...root.querySelectorAll<HTMLElement>('.account-only-name'),
    ]))
      if (shown(element)) {
        const line = parseFloat(getComputedStyle(element).lineHeight);
        if (element.getBoundingClientRect().height > line * 2 + 1)
          out.push(`${element.textContent} over two lines`);
        if (
          (element.scrollHeight > element.clientHeight + 1 ||
            element.scrollWidth > element.clientWidth) &&
          element.title !== element.textContent
        )
          out.push(`${element.textContent} cut without its title`);
      }
    return out;
  });

test('Sign in acts as a modal: the page inert, the focus kept, Escape and Close give it back', async ({
  browser,
}) => {
  const page = await device(browser, {
    viewport: { width: 1024, height: 700 },
  });
  await mockTurnstile(page);
  await page.reload();
  const sheet = page.locator('#account-sign-in-dialog');
  const icon = page.locator('#open-account');
  /** Whether everything but the sheet is inert. */
  const pageInert = () =>
    page.evaluate(() =>
      [...document.body.children]
        .filter((element) => element.id !== 'account-sign-in-dialog')
        .every((element) => (element as HTMLElement).inert),
    );
  for (const close of ['Escape', 'Close'] as const) {
    await openSignIn(page);
    await expect(sheet).toHaveAttribute('aria-modal', 'true');
    expect(await pageInert()).toBe(true);
    // Tab and Shift+Tab never leave the sheet.
    for (const key of ['Tab', 'Shift+Tab']) {
      await page.locator('#account-email').focus();
      for (let step = 0; step < 8; step++) {
        await page.keyboard.press(key);
        const inside = await page.evaluate(() => {
          const focused = document.activeElement;
          return (
            focused === document.body ||
            focused?.closest('#account-sign-in-dialog') !== null
          );
        });
        expect(inside, `${key} ${step}`).toBe(true);
      }
    }
    if (close === 'Escape') await page.keyboard.press('Escape');
    else await sheet.locator('.account-sheet-close').click();
    await expect(sheet).toBeHidden();
    await expect(icon).toBeFocused();
    expect(
      await page.evaluate(() =>
        [...document.body.children].some(
          (element) => (element as HTMLElement).inert,
        ),
      ),
    ).toBe(false);
  }
  // The page works again: Settings opens.
  await page.locator('#open-settings').click();
  await expect(page.locator('#settings-dialog')).toBeVisible();
  await page.context().close();
});

test('Sign in is a card in the middle on a computer, a sheet from the bottom on a touch screen', async ({
  browser,
}) => {
  const viewport = { width: 1024, height: 700 };
  /** Whether the sheet is the browser's modal, and whether the page behind
   * it was made inert by hand. */
  const modal = (page: Page) =>
    page.evaluate(() => ({
      modal: document
        .getElementById('account-sign-in-dialog')!
        .matches(':modal'),
      inert: [...document.body.children].some(
        (element) => (element as HTMLElement).inert,
      ),
    }));
  /** Where the sheet sits in the window, after its first paint. */
  const place = async (page: Page) => {
    await openSignIn(page);
    return page.evaluate(() => {
      const box = document
        .getElementById('account-sign-in-dialog')!
        .getBoundingClientRect();
      return {
        width: box.width,
        above: box.top,
        below: innerHeight - box.bottom,
        left: box.left,
        right: innerWidth - box.right,
      };
    });
  };
  // A mouse, which can hover: a 440 px card, as far from each edge as its
  // opposite.
  const computer = await device(browser, { viewport });
  await mockTurnstile(computer);
  await computer.reload();
  const card = await place(computer);
  // With a mouse it opens with show(), so a password manager's fill does
  // not count the page's dialogs (showAsModal).
  expect(await modal(computer)).toEqual({ modal: false, inert: true });
  expect(card.width).toBe(440);
  expect(card.above).toBeGreaterThan(0);
  expect(Math.abs(card.above - card.below)).toBeLessThanOrEqual(1);
  expect(Math.abs(card.left - card.right)).toBeLessThanOrEqual(1);
  // A narrow window with a mouse: the sheet from the bottom, still opened
  // with show().
  await computer.keyboard.press('Escape');
  await computer.setViewportSize({ width: 700, height: 700 });
  const narrow = await place(computer);
  expect(await modal(computer)).toEqual({ modal: false, inert: true });
  expect(narrow.below).toBe(0);
  expect(narrow.width).toBe(560);
  await computer.context().close();
  // A touch screen as wide, a tablet or a phone held sideways: the sheet
  // from the bottom.
  const touch = await device(browser, { viewport, touch: true });
  await mockTurnstile(touch);
  await touch.reload();
  const sheet = await place(touch);
  // A touch screen keeps the browser's modal, a phone held sideways too.
  expect(await modal(touch)).toEqual({ modal: true, inert: false });
  expect(sheet.below).toBe(0);
  expect(sheet.above).toBeGreaterThan(0);
  expect(sheet.width).toBe(560);
  await touch.context().close();
});

for (const width of [320, 360, 390, 430])
  test(`the account's section and sheets fit at ${width}px in both languages`, async ({
    browser,
  }) => {
    for (const language of ['en', 'pt']) {
      const page = await device(browser, {
        language,
        viewport: { width, height: width === 320 ? 568 : 800 },
      });
      await mockTurnstile(page);
      await page.reload();
      await openSignIn(page);
      await page.locator('#account-email').fill(LONG_ADDRESS);
      expect(await layoutProblems(page), `${language} email`).toEqual([]);
      await page.locator('#account-send').click();
      await expect(page.locator('#account-code-step')).toBeVisible();
      expect(await layoutProblems(page), `${language} code`).toEqual([]);
      await page.locator('#account-otp').fill(lastCode());
      await page.locator('#account-sign-in').click();
      await expect(page.locator('#account-in')).toBeVisible();
      expect(await layoutProblems(page), `${language} signed in`).toEqual([]);
      // Once the sign-in's sync is done, so it redraws nothing after.
      await expect(page.locator('#account-synced')).toHaveText(
        /^(Synced at|Sincronizado às) /,
      );
      // The notice of entries only on this device, open, with the longest
      // texts: a name too long for two lines, each reason, and the last
      // sync's time with its date; below it, the notice of entries that
      // did not read, with its longest count.
      await page.evaluate(
        ([synced, count, toggle, names, reasons, unread]) => {
          document.getElementById('account-unread')!.hidden = false;
          document.getElementById('account-unread-count')!.textContent = unread;
          document.getElementById('account-synced')!.textContent = synced;
          document.getElementById('account-only-count')!.textContent = count;
          document.getElementById('account-only-toggle')!.textContent = toggle;
          const notice = document.getElementById(
            'account-only-here',
          ) as HTMLDetailsElement;
          notice.hidden = false;
          notice.open = true;
          document.getElementById('account-only-list')!.innerHTML = reasons
            .map(
              (reason, i) =>
                `<li><span class="account-only-name" title="${names[i % 2]}">${names[i % 2]}</span><span class="account-only-why">${reason}</span></li>`,
            )
            .join('');
        },
        language === 'pt'
          ? ([
              'Última sincronização em 14 de dez. às 16:05',
              '2 lugares só neste aparelho',
              'Ver lugares',
              [
                'Volta completa pela serra da Mantiqueira com retorno pelo litoral passando por Visconde de Mauá, Penedo e Paraty',
                'Travessia_SerraDaMantiqueira_Itatiaia_2026_versao_final_corrigida',
              ],
              [
                'Acima do limite de tamanho por lugar',
                'O servidor está sem espaço no momento',
                'A conta atingiu o limite de itens',
                'Sem espaço na conta',
              ],
              '10000 lugares da conta não puderam ser lidos',
            ] as const)
          : ([
              'Last synced on Dec 14 at 04:05 PM',
              '2 places only on this device',
              'See places',
              [
                'Full loop through the Mantiqueira range and back along the coast by Visconde de Mauá, Penedo and Paraty',
                'Crossing_SerraDaMantiqueira_Itatiaia_2026_final_version_fixed',
              ],
              [
                'Over the size limit for a place',
                'The server has no room for now',
                'The account has reached its item limit',
                'No room on the account',
              ],
              '10000 places on the account could not be read',
            ] as const),
      );
      expect(await layoutProblems(page), `${language} only here`).toEqual([]);
      // Both notices are cards of one width, apart, the text clear of the
      // icon, and the count on as few lines as the room allows.
      const cards = await page.evaluate(() =>
        ['account-only-here', 'account-unread'].map((id) => {
          const card = document.getElementById(id)!.getBoundingClientRect();
          return {
            left: card.left,
            right: card.right,
            top: card.top,
            bottom: card.bottom,
          };
        }),
      );
      expect(cards[1].left).toBeCloseTo(cards[0].left, 0);
      expect(cards[1].right).toBeCloseTo(cards[0].right, 0);
      expect(cards[1].top - cards[0].bottom).toBeGreaterThanOrEqual(11);
      const unreadBox = await page.evaluate(() => {
        const notice = document.getElementById('account-unread')!;
        const mark = notice.querySelector('svg')!.getBoundingClientRect();
        const text = notice
          .querySelector('.account-unread-text')!
          .getBoundingClientRect();
        const card = notice.getBoundingClientRect();
        return {
          gap: text.left - mark.right,
          inside: text.right <= card.right - 11,
          above: text.top - card.top,
          below: card.bottom - text.bottom,
        };
      });
      expect(unreadBox.gap).toBeGreaterThanOrEqual(5);
      expect(unreadBox.inside).toBe(true);
      expect(unreadBox.above).toBeGreaterThanOrEqual(10);
      expect(unreadBox.below).toBeGreaterThanOrEqual(10);
      await page.locator('#account-delete').click();
      await expect(page.locator('#account-delete-dialog')).toBeVisible();
      expect(await layoutProblems(page), `${language} delete`).toEqual([]);
      await page.locator('#account-delete-next').click();
      // The code box, as for a sign-in older than 15 minutes, with a code
      // sent.
      await page.evaluate(() => {
        document.getElementById('account-delete-code')!.hidden = false;
        document.getElementById('account-delete-entry')!.hidden = false;
        document.getElementById('account-delete-email')!.textContent =
          'maria.fernanda.albuquerque@example.com';
        document.getElementById('account-delete-email')!.title =
          'maria.fernanda.albuquerque@example.com';
      });
      expect(await layoutProblems(page), `${language} confirm`).toEqual([]);
      // Under way: the final button alone, saying so.
      await page.evaluate(
        (label) => {
          document.getElementById('account-delete-back')!.hidden = true;
          document.getElementById('account-delete-confirm')!.textContent =
            label;
        },
        language === 'pt' ? 'Excluindo a conta…' : 'Deleting the account…',
      );
      expect(await layoutProblems(page), `${language} deleting`).toEqual([]);
      await page.context().close();
    }
  });
