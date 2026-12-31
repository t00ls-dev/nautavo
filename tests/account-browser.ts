// The browser's side of the account tests: a page whose account requests
// reach the site's Worker on the local D1 (tests/account-harness.ts), with
// its session cookie kept here as the browser would keep it, and Turnstile's
// script answered with a stub that passes. Shared by the specs of the sync
// and of My account, the account's area, with a device to test them on.
import {
  expect,
  type Browser,
  type BrowserContext,
  type Page,
} from '@playwright/test';
import {
  ACCOUNT_PATH,
  AUTH_PATH,
  TURNSTILE_SCRIPT,
} from '../src/account-format';
import {
  LIBRARY_DATABASE,
  type LibraryRow,
  type SyncAccount,
} from '../src/saved-routes';
import { ask, PASS } from './account-harness';
import { base, setLanguage, taken } from './app-helpers';
import { mockBasemap } from './map-helpers';

/** A device's session cookies, set and cleared by the Worker's answers. */
export class CookieJar {
  private readonly cookies = new Map<string, string>();
  /** A jar holding `cookie` ("name=value"), such as `signedIn()` gives. */
  constructor(cookie?: string | null) {
    if (cookie) this.set(cookie);
  }
  private set(pair: string) {
    const at = pair.indexOf('=');
    this.cookies.set(pair.slice(0, at), pair.slice(at + 1));
  }
  header(): string | undefined {
    return this.cookies.size
      ? [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; ')
      : undefined;
  }
  take(response: Response) {
    for (const line of response.headers.getSetCookie()) {
      const [pair, ...attributes] = line.split(';').map((s) => s.trim());
      const expired = attributes.some((a) => /^max-age=0$/i.test(a));
      if (expired) this.cookies.delete(pair.slice(0, pair.indexOf('=')));
      else this.set(pair);
    }
  }
}

/** What the Worker answered a request to `path`, as a test changes it. */
type Answer = (
  path: string,
  response: Response,
) => Response | Promise<Response>;

/**
 * Sends `page`'s account requests to the Worker with the cookies of `jar`;
 * `seen` hears each one's path and query, and `change` may change what the
 * Worker answers.
 */
export async function routeAccount(
  page: Page,
  jar: CookieJar,
  seen: (path: string) => void = () => undefined,
  change: Answer = (_, response) => response,
): Promise<void> {
  for (const prefix of [AUTH_PATH, ACCOUNT_PATH])
    await page.route(`**${prefix}/**`, async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      seen(url.pathname + url.search);
      const body = request.postData();
      const headers = await request.allHeaders();
      const cookie = jar.header();
      const asked = await ask(url.pathname + url.search, {
        method: request.method(),
        headers: Object.fromEntries(
          ['x-captcha-response', 'accept-language'].flatMap((name) =>
            headers[name] ? [[name, headers[name]]] : [],
          ),
        ),
        ...(cookie ? { cookie } : {}),
        ...(body !== null ? { body } : {}),
      });
      const response = await change(url.pathname, asked);
      jar.take(response);
      const answer = new Headers(response.headers);
      answer.delete('Set-Cookie');
      await route.fulfill({
        status: response.status,
        headers: Object.fromEntries(answer),
        body: Buffer.from(await response.arrayBuffer()),
      });
    });
}

/**
 * Turnstile's script as a stub: each widget draws a box of the real one's
 * size (`flexible` as wide as its room, 300 px at least) and passes at once
 * with `token` (the harness accepts only `PASS`) when rendered in view,
 * executed or reset; `asked` counts the passes given. With `challenge` it
 * asks something instead, as Cloudflare does when it doubts: it passes once
 * its button, Verify, is pressed. With `hold` a check that asks nothing waits
 * for `releaseCheck`, so it can be seen at work. Each box says in `data-state` what the real
 * widget shows, `verifying` or `success`, and in `data-checks` how many times
 * it checked.
 */
export async function mockTurnstile(
  page: Page,
  token = PASS,
  { challenge = false, hold = false } = {},
): Promise<{ asked: number }> {
  const passes = { asked: 0 };
  await page.exposeFunction('turnstilePassGiven', () => void passes.asked++);
  await page.route(`${TURNSTILE_SCRIPT.split('?')[0]}*`, (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.turnstile = {
        widgets: {},
        count: 0,
        rendered: [],
        render(container, options) {
          const id = 'w' + this.count++;
          this.rendered.push([options.execution, options.appearance]);
          const box = document.createElement('div');
          box.className = 'turnstile-stub';
          const compact = options.size === 'compact';
          const width = compact ? '150px'
            : options.size === 'flexible' ? '100%' : '300px';
          box.style.cssText = 'width:' + width + ';min-width:' +
            (compact ? 150 : 300) + 'px;height:' + (compact ? 140 : 65) +
            'px;box-sizing:border-box';
          if (options.appearance !== 'always') box.style.display = 'none';
          container.append(box);
          box.dataset.checks = '0';
          this.widgets[id] = { options, box };
          if (options.execution === 'render') this.execute(id);
          return id;
        },
        execute(id) {
          const { box } = this.widgets[id];
          box.dataset.state = 'verifying';
          box.dataset.checks = String(Number(box.dataset.checks) + 1);
          const pass = () => {
            const widget = this.widgets[id];
            if (!widget) return;
            box.dataset.state = 'success';
            window.turnstilePassGiven();
            widget.options.callback(${JSON.stringify(token)});
          };
          if (${hold}) return void (this.release = pass);
          if (!${challenge}) return void setTimeout(pass);
          const verify = document.createElement('button');
          verify.type = 'button';
          verify.textContent = 'Verify';
          verify.onclick = () => {
            // As the real one, still there, with the focus, as it passes.
            pass();
            verify.remove();
          };
          box.style.display = '';
          box.replaceChildren(verify);
        },
        reset(id) { this.execute(id); },
        remove(id) {
          this.widgets[id]?.box.remove();
          delete this.widgets[id];
        },
      };`,
    }),
  );
  return passes;
}

/** Turnstile's stub in the page, as `mockTurnstile` serves it. */
type TurnstileStub = { rendered: [string, string][]; release(): void };
const turnstileStub = <T>(page: Page, read: (stub: TurnstileStub) => T) =>
  page.evaluate<T>(`(${read.toString()})(window.turnstile)`);
/** Passes the check `hold` keeps waiting (`mockTurnstile`). */
export const releaseCheck = (page: Page) =>
  turnstileStub(page, (stub) => stub.release());
/** The `execution` and `appearance` of each widget rendered, in order. */
export const renderedChecks = (page: Page) =>
  turnstileStub(page, (stub) => stub.rendered);

/** Shows My account from the main navigation, signed in. */
export async function openAccount(page: Page) {
  await page.locator('#nav-account').click();
  await expect(page.locator('#account-in')).toBeVisible();
}

/** The deletion's sheet, its step `n` in view with the focus on its title. */
export async function deletionStep(page: Page, n: number) {
  await expect(page.locator(`#account-delete-title-${n}`)).toBeFocused();
  await deletionStepIs(page, n);
  await expect(page.locator('#account-delete-dialog')).toHaveAttribute(
    'aria-labelledby',
    `account-delete-title-${n}`,
  );
}

/** The deletion's step `n` is the one in view, wherever the focus is. */
export const deletionStepIs = (page: Page, n: number) =>
  expect(
    page.locator('#account-delete-dialog > :is(section, form):visible'),
  ).toHaveId(`account-delete-${n}`);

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

/** What the device knows of the account (the `sync` store). */
export const syncState = (page: Page) =>
  page.evaluate(
    (database) =>
      new Promise<SyncAccount | undefined>((resolve) => {
        const open = indexedDB.open(database);
        open.onsuccess = () => {
          const read = open.result
            .transaction('sync')
            .objectStore('sync')
            .get('account');
          read.onsuccess = () => resolve(read.result as SyncAccount);
        };
      }),
    LIBRARY_DATABASE,
  );

/** Changes what the device knows of the account (the `sync` store). */
export const patchSyncState = (
  page: Page,
  patch: { [K in keyof SyncAccount]?: SyncAccount[K] | undefined },
) =>
  page.evaluate(
    ([database, change]) =>
      new Promise<void>((resolve) => {
        const open = indexedDB.open(database);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction('sync', 'readwrite');
          const store = tx.objectStore('sync');
          const read = store.get('account');
          read.onsuccess = () =>
            store.put({ ...(read.result as SyncAccount), ...change });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
        };
      }),
    [LIBRARY_DATABASE, patch] as const,
  );

/**
 * Writes `rows` into the device's library as they are and, with `sync`,
 * that record of the account (`{ active: true }` is a current sign-in),
 * past the app: the page sees them when it opens again.
 */
export const putRows = (
  page: Page,
  rows: { routes?: LibraryRow[]; favorites?: LibraryRow[] },
  sync?: Partial<SyncAccount>,
) =>
  page.evaluate(
    ([database, text, sync]) =>
      new Promise<void>((resolve, reject) => {
        const rows = JSON.parse(text) as {
          routes?: LibraryRow[];
          favorites?: LibraryRow[];
        };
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
          if (sync)
            tx.objectStore('sync').put({
              id: 'account',
              active: false,
              cursor: '',
              ...sync,
            });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error ?? new Error('IndexedDB failed'));
        };
      }),
    // As one string: far less to send than the same rows as values.
    [LIBRARY_DATABASE, JSON.stringify(rows), sync] as const,
  );

/** The devices of the test running, closed after it (`closeDevices`). */
const devices = new Set<BrowserContext>();
/**
 * Closes every device the test opened, whether it passed or failed, so none
 * keeps syncing once the test is over: run it after each test (before the
 * Worker's local D1 stops, in the account's specs).
 */
export async function closeDevices(): Promise<void> {
  const open = [...devices];
  devices.clear();
  await Promise.all(open.map((context) => context.close()));
}

/**
 * A device: a new browser context on the planner, in `language`, whose
 * account requests reach the Worker with the cookies of `jar` (none: no
 * sign-in), holding `rows` in its library and, with `sync`, that record of
 * the account (`{ active: true }` is a current sign-in).
 */
export async function device(
  browser: Browser,
  options: {
    /** Where the planner is served: the development server unless given. */
    site?: string;
    jar?: CookieJar;
    rows?: { routes?: LibraryRow[]; favorites?: LibraryRow[] };
    sync?: Partial<SyncAccount>;
    seen?: (path: string) => void;
    /** What the device gets instead of the Worker's answer. */
    answer?: Answer;
    beforeReload?: (page: Page) => void | Promise<void>;
    language?: string;
    viewport?: { width: number; height: number };
    /** A touch screen: a coarse pointer with no hover. */
    touch?: boolean;
    /** The page's clock, fixed at this time (timers keep running). */
    now?: Date;
  } = {},
): Promise<Page> {
  const context = await browser.newContext({
    ...(options.viewport ? { viewport: options.viewport } : {}),
    hasTouch: options.touch ?? false,
  });
  devices.add(context);
  await context.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(context);
  const page = await context.newPage();
  if (options.now) await page.clock.setFixedTime(options.now);
  await routeAccount(
    page,
    options.jar ?? new CookieJar(),
    options.seen,
    options.answer,
  );
  await page.goto(`${options.site ?? base}plan`);
  await setLanguage(page, options.language ?? 'en-US');
  await libraryReady(page);
  // This page never syncs what is written past it: its own sync may start
  // only now, and what it leaves would pass for the next page's.
  await page.evaluate(() => {
    navigator.locks.request = () => new Promise<never>(() => {});
  });
  await putRows(page, options.rows ?? {}, options.sync);
  await options.beforeReload?.(page);
  await page.reload();
  await taken(page);
  return page;
}

/**
 * Another tab of `page`'s device, on the planner: the same library and
 * account, its requests heard by `seen`.
 */
export async function anotherTab(
  page: Page,
  jar: CookieJar,
  seen?: (path: string) => void,
): Promise<Page> {
  const tab = await page.context().newPage();
  await routeAccount(tab, jar, seen);
  await tab.goto(`${base}plan`);
  await taken(tab);
  return tab;
}
