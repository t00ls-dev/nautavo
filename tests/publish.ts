import { expect, test, type Page, type Request } from '@playwright/test';
import { execFile, spawn } from 'node:child_process';
import {
  appendFile,
  cp,
  mkdtemp,
  readFile,
  rename,
  rm,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import {
  closeNetwork,
  COMPUTER,
  exportAs,
  openArea,
  previewBase,
  routeReady,
  travelRoute,
} from './app-helpers';
import { documentMade, fields, reverse } from './kept-route';
import { AFTER, publication, recordOf } from './publication';
import type { Published, PublishedSites } from './publish.config';
import { startSite } from './switch-server';
import { workerServer } from './worker-server';

// Every step of a publication, and the way back (CONTRIBUTING.md): a page left
// open over it, with an edit nobody saved and files still to come, and pages
// whose requests the two versions share, as while a deployment reaches every
// place.

let site: Awaited<ReturnType<typeof startSite<Published>>>;
let sites: PublishedSites;
test.beforeAll(async () => {
  sites = (test.info().config.metadata as { versions: PublishedSites })
    .versions;
  site = await startSite<Published>(sites, 'live');
});
test.afterAll(() => site.stop());
test.beforeEach(() => void (site.log.length = 0));
test.use({ viewport: COMPUTER, locale: 'en-US', timezoneId: 'UTC' });

const file = (version: Published, name: string) =>
  readFile(path.join(sites[version].site, name));
const isAsset = ({ path }: { path: string }) => path.startsWith('/assets/');
/** What went wrong with a file: not there, or a page in its place. */
const lost = () =>
  site.log.filter(
    (answer) =>
      isAsset(answer) &&
      (answer.status !== 200 || answer.type.includes('html')),
  );
function problemsOf(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(String(error)));
  page.on('console', (message) => {
    const text = message.text();
    // The answers of the closed network.
    if (message.type() === 'error' && !text.startsWith('Failed to load'))
      problems.push(text);
  });
  return problems;
}
/**
 * Keeps from the page every file its HTML does not name, those of what comes
 * after the first screen, until the function it returns is called; it says
 * which were waited for.
 */
async function holdParts(page: Page, version: Published) {
  const html = String(await file(version, 'plan.html'));
  const named = new Set(html.match(/\/assets\/[\w.-]+(?=")/g));
  const waited: string[] = [];
  let come = () => {};
  const wait = new Promise<void>((resolve) => (come = resolve));
  await page.route(/\/assets\/[^/]+\.(m?js|css)$/, async (route) => {
    const { pathname } = new URL(route.request().url());
    if (!named.has(pathname)) {
      waited.push(pathname);
      await wait;
    }
    await route.fallback();
  });
  return () => {
    come();
    return [...new Set(waited)];
  };
}

for (const [from, to] of [
  ['live', 'bridge'],
  ['bridge', 'next'],
  ['next', 'bridge'],
] satisfies [Published, Published][])
  test(`a page left open from ${from} to ${to} keeps its edit and gets every file it still needs`, async ({
    page,
  }) => {
    site.serve(from);
    const problems = problemsOf(page);
    await closeNetwork(page);
    const release = await holdParts(page, from);
    await page.goto(`${previewBase}plan`);
    await expect(page.locator('html')).not.toHaveAttribute('data-first');
    const made = await documentMade(page);
    await page.locator('#location-0').fill('-22.930929, -43.238286');
    await page.locator('#location-1').fill('-23.050160, -43.535240');
    await page.locator('#location-1').press('Tab');
    await routeReady(page);
    await page.locator('#route-name').fill('Nobody saved this');
    await page.locator('#route-name').press('Tab');
    await reverse(page);
    const edit = await fields(page);
    // Some are on their way as the version changes, and the others not yet.
    site.log.length = 0;
    site.serve(to);
    const waited = release();
    expect(waited.length).toBeGreaterThan(3);

    for (const area of ['saved', 'settings', 'account'] as const)
      await openArea(page, area);
    await expect(page.locator('#account-out')).toBeVisible();
    await openArea(page, 'settings');
    // By its name: a version from before the variants has another code for it.
    await page.locator('#language').selectOption({ label: 'Português' });
    await expect(page.locator('#settings-title')).toHaveText('Ajustes');
    await page.locator('#language').selectOption({ label: 'English' });
    await openArea(page, 'plan');
    await expect(page.locator('#map canvas.maplibregl-canvas')).toBeVisible();
    await travelRoute(page);
    await expect(page.locator('#nav-screen')).toBeVisible();
    await page.locator('#nav-stop').click();
    await exportAs(page, 'print-route');
    await expect(page.locator('#print-dialog[open]')).toBeVisible();
    await page.keyboard.press('Escape');
    await exportAs(page, 'share-image');
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.keyboard.press('Escape');

    // Nothing loaded again, and the edit is there.
    expect(await documentMade(page)).toBe(made);
    expect(await fields(page)).toEqual(edit);
    await expect(page.locator('#route-name')).toHaveValue('Nobody saved this');
    const files = site.log.filter(isAsset);
    expect(new Set(files.map(({ version }) => version))).toEqual(new Set([to]));
    for (const name of waited)
      expect(files.map(({ path }) => path)).toContain(name);
    expect(lost()).toEqual([]);
    expect(problems).toEqual([]);

    // Its next page is the other version's, with the same edit.
    await page.reload();
    await routeReady(page);
    expect(await fields(page)).toEqual(edit);
    await expect(page.locator('#route-name')).toHaveValue('Nobody saved this');
    expect(lost()).toEqual([]);
    expect(problems).toEqual([]);
  });

/**
 * Waits until `page` has had nothing on its way for half a second, as
 * Playwright's `networkidle` does, but an error has come once it is answered:
 * Chromium does not always tell the end of a missing file asked for more than
 * once, and that wait then lasts for good.
 */
function quietNetwork(page: Page) {
  const coming = new Set<Request>();
  let changed = Date.now();
  const ended = (request: Request) => {
    coming.delete(request);
    changed = Date.now();
  };
  page.on('request', (request) => {
    coming.add(request);
    changed = Date.now();
  });
  page.on('requestfinished', ended);
  page.on('requestfailed', ended);
  page.on('response', (answer) => {
    if (answer.status() >= 400) ended(answer.request());
  });
  return () =>
    expect
      .poll(() =>
        Date.now() - changed < 500
          ? ['something just now']
          : Array.from(coming, (request) => request.url()),
      )
      .toEqual([]);
}

/** Opens every area some times, each request answered by either version. */
async function between(page: Page, versions: [Published, Published]) {
  let seed = 7;
  site.serve(() => {
    seed = (seed * 48271) % 2147483647;
    return versions[seed % 2];
  });
  await closeNetwork(page);
  const quiet = quietNetwork(page);
  for (let round = 0; round < 4; round++)
    for (const area of ['plan', 'saved', 'settings', 'account', 'help']) {
      await page.goto(
        `${previewBase}${area}?lang=${round % 2 ? 'pt-BR' : 'en-US'}`,
      );
      await quiet();
      // Nothing of the round before is kept.
      await page.context().clearCookies();
      const session = await page.context().newCDPSession(page);
      await session.send('Network.clearBrowserCache');
      await session.detach();
    }
}
for (const pair of [
  ['live', 'bridge'],
  ['bridge', 'next'],
] satisfies [Published, Published][])
  test(`pages opened while ${pair.join(' and ')} share their requests miss nothing`, async ({
    page,
  }) => {
    const problems = problemsOf(page);
    await between(page, pair);
    const by = site.log.filter(isAsset).map(({ version }) => version);
    for (const version of pair) expect(by).toContain(version);
    expect(lost()).toEqual([]);
    expect(problems).toEqual([]);
    // Each page is whole, of the version that answered.
    expect(
      site.log.filter(({ status }) => status >= 500 && status !== 503),
    ).toEqual([]);
  });

test('without the version between them, pages miss files, and never get a page for one', async ({
  page,
}) => {
  const app = (version: Published) => file(version, 'plan.html').then(String);
  test.skip(
    (await app('live')) === (await app('next')),
    'the two versions have the same app',
  );
  // The next one alone, as it would be with none of the other's files.
  const own = new Set(
    String(await file('next', 'plan.html')).match(/\/assets\/[\w.-]+/g),
  );
  await between(page, ['live', 'next']);
  const missing = lost();
  expect(missing.length).toBeGreaterThan(0);
  expect(missing.some(({ path }) => own.has(path))).toBe(true);
  for (const { status, type, cache, version } of missing)
    expect({ status, type, cache, version }).toEqual({
      status: 404,
      type: expect.stringContaining('text/plain') as unknown,
      cache: 'no-store',
      version: 'live',
    });
});

const check = ({ site }: { site: string }, origin = previewBase) =>
  promisify(execFile)(
    process.execPath,
    // Once: it is so already.
    ['scripts/check-site.mjs', origin, site, '1'],
    { cwd: fileURLToPath(new URL('..', import.meta.url)) },
  );

test('each version serves its own pages, and every file of both as it was built', async ({
  request,
}) => {
  const changed = !(await file('live', 'plan.html')).equals(
    await file('next', 'plan.html'),
  );
  for (const version of ['live', 'bridge', 'next'] as const) {
    site.serve(version);
    const home = await file(version, 'index.html').catch((error: unknown) => {
      if (
        !(error instanceof Error) ||
        !('code' in error) ||
        error.code !== 'ENOENT'
      )
        throw error;
    });
    const root = await request.get(previewBase);
    expect(new URL(root.url()).pathname).toBe(home ? '/' : '/plan');
    expect(await root.body()).toEqual(
      home ?? (await file(version, 'plan.html')),
    );
    for (const area of ['saved', 'settings', 'account']) {
      const page = await request.get(`${previewBase}${area}`);
      expect(page.status()).toBe(200);
      expect(await page.body()).toEqual(
        await file(version, `areas/${area}.html`),
      );
      expect(page.headers()['cache-control']).toContain('max-age=0');
      const slash = await request.get(`${previewBase}${area}/`, {
        maxRedirects: 0,
      });
      expect(slash.status()).toBe(307);
    }
    for (const name of ['sw.js', 'manifest.webmanifest', 'robots.txt']) {
      const answer = await request.get(previewBase + name);
      expect(await answer.body(), name).toEqual(await file(version, name));
      expect(answer.headers()['cache-control'], name).toContain('max-age=0');
    }
    await check(sites[version]);
    // The version live is the one between them too, which Deploy may find.
    if (version === 'bridge') await check(sites.live);
    else if (changed)
      await expect(
        check(sites[version === 'live' ? 'next' : 'live']),
      ).rejects.toThrow('does not serve');
  }
  // The retired worker goes on being the same file, whichever is live.
  expect(await file('next', 'sw.js')).toEqual(await file('live', 'sw.js'));
});

/** Serves `site` on the real Worker, as the versions above, until stopped. */
async function serveSite(site: string, state: string, port: number) {
  const { command, cwd, env, url } = workerServer({ site, state, port });
  const worker = spawn(command, {
    cwd,
    env: { ...process.env, ...env },
    shell: true,
    // With a group of its own, to stop what it starts too.
    detached: true,
    stdio: 'ignore',
  });
  const stop = () =>
    new Promise((done) => {
      worker.on('exit', done);
      process.kill(-worker.pid!);
    });
  await expect
    .poll(() => fetch(url).then(({ status }) => status, String), {
      timeout: 60_000,
    })
    .toBe(200);
  return { origin: new URL(url).origin, stop };
}

test('the files of a version replaced are taken from the site itself, two publications on', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'publish-'));
  const [live, next, third] = ['1', '2', '3'].map((digit) => digit.repeat(40));
  const builds = {
    live: {
      commit: live,
      site: path.resolve(sites.live.site),
      unrecorded: true,
    },
    // As it was built, without the files of the other.
    next: { commit: next, site: path.resolve('.publish.local/next') },
    third: { commit: third, site: path.join(dir, 'third') },
  };
  // The site live has no record yet, which the Worker must say as it does.
  site.serve('live');
  await publication(dir, previewBase, builds.live, builds.next);
  const first = path.join(dir, 'first');
  await rename(path.join(dir, AFTER), first);
  const worker = await serveSite(first, path.join(dir, 'state'), 4232);
  try {
    await check({ site: first }, worker.origin);
    // One more version, whose page and one file are others.
    await cp(builds.next.site, builds.third.site, { recursive: true });
    await appendFile(path.join(builds.third.site, 'plan.html'), '<!-- 3 -->');
    const [name] = (await recordOf(first)).versions[0].files;
    await rename(
      path.join(builds.third.site, 'assets', name),
      path.join(
        builds.third.site,
        'assets',
        `third-00000000${path.extname(name)}`,
      ),
    );
    const { stdout: said } = await publication(
      ...([dir, worker.origin, builds.next, builds.third] as const),
    );
    expect(said).toContain('1 replaced in the last 24 hours');
    const { versions } = await recordOf(path.join(dir, AFTER));
    expect(versions.map(({ commit }) => commit)).toEqual([third, next, live]);
    // What the first one had is there, byte by byte, with the third's pages.
    for (const name of versions[2].files)
      expect(
        await readFile(path.join(dir, AFTER, 'assets', name)),
        name,
      ).toEqual(await file('live', path.join('assets', name)));
  } finally {
    await worker.stop();
    await rm(dir, { recursive: true });
  }
});
