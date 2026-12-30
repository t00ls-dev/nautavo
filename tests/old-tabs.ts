import { expect, test, type Page } from '@playwright/test';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  closeNetwork,
  COMPUTER,
  exportAs,
  previewBase,
  routeReady,
} from './app-helpers';
import { documentMade, fields, reverse } from './kept-route';
import {
  AFTER,
  BRIDGE,
  pass,
  publication,
  recordOf,
  type Build,
} from './publication';
import { startSite } from './switch-server';

// A tab left open while A, B and C are published, C is rolled back and D
// corrects it (CONTRIBUTING.md, Publication), with the files each deployment
// has as Deploy's own scripts take them from the site live. The sites are the
// real builds; what serves them is a plain file server with the Worker's
// answer for a missing file, which publish.ts checks on the Worker itself.
// Time passes by making the record of a site older.

/** What is live at each moment. */
const DEPLOYED = ['A', 'B', 'back', 'C', 'D', 'D late'] as const;
type Deployed = (typeof DEPLOYED)[number];

const TYPES: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  mjs: 'text/javascript',
  css: 'text/css',
  svg: 'image/svg+xml',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
};
/** Serves the site in `root` on a port of its own. */
async function serveFiles(root: string) {
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url!, previewBase);
    const name = /^\/(saved|settings|account)$/.test(pathname)
      ? `areas${pathname}.html`
      : /\.\w+$/.test(pathname)
        ? pathname
        : `${pathname}.html`;
    readFile(path.join(root, name)).then(
      (body) =>
        response
          .writeHead(200, {
            'Content-Type':
              TYPES[name.split('.').at(-1)!] ?? 'application/octet-stream',
            'Cache-Control': name.startsWith('/assets/')
              ? 'public, max-age=31536000, immutable'
              : 'public, max-age=0, must-revalidate',
          })
          .end(body),
      () =>
        response
          .writeHead(404, {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
          })
          .end('Not found'),
    );
  });
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  return { server, port: (server.address() as AddressInfo).port };
}

/** Where all this is written. */
let dir: string;
const folder = (name: Deployed) => path.join(dir, name.replace(' ', '-'));
/** The files of each version, by its letter. */
let built: Record<'A' | 'B' | 'C' | 'D', string[]>;
let site: Awaited<ReturnType<typeof startSite<Deployed>>>;
const stops: (() => void)[] = [];
test.beforeAll(async () => {
  const { sites } = test.info().config.metadata as { sites: string[] };
  if (sites.length !== 4) throw new Error('Name four builds in SITES.');
  dir = await mkdtemp(path.join(tmpdir(), 'old-tabs-'));
  const [a, b, c, d] = sites.map((site, i): Build => ({
    commit: String(i).repeat(40),
    site: path.resolve(site),
    // A is of before Deploy kept a record.
    unrecorded: !i,
  }));
  await cp(a.site, folder('A'), { recursive: true });
  const ports = {} as Record<Deployed, { port: number }>;
  for (const name of DEPLOYED) {
    const { server, port } = await serveFiles(folder(name));
    stops.push(() => {
      server.close();
      server.closeAllConnections();
    });
    ports[name] = { port };
  }
  /** Publishes `next` over the site of `at`, which serves `live`. */
  const publish = async (
    at: Deployed,
    live: Build,
    next: Build,
    to: Partial<Record<typeof BRIDGE | typeof AFTER, Deployed>>,
  ) => {
    await publication(dir, `http://127.0.0.1:${ports[at].port}`, live, next);
    for (const [from, name] of Object.entries(to))
      await cp(path.join(dir, from), folder(name), { recursive: true });
  };
  await publish('A', a, b, { [AFTER]: 'B' });
  // C is taken out by the ID of the deployment before it; D comes at once or,
  // in another run of the same story, a day later.
  await publish('B', b, c, { [BRIDGE]: 'back', [AFTER]: 'C' });
  await publish('back', b, d, { [AFTER]: 'D' });
  const { versions } = await recordOf(folder('D'));
  const filesOf = ({ commit }: Build) =>
    versions.find((version) => version.commit === commit)!.files;
  built = { A: filesOf(a), B: filesOf(b), C: filesOf(c), D: filesOf(d) };
  const record = await recordOf(folder('back'));
  pass(record, 25);
  await writeFile(
    path.join(folder('back'), 'versions.json'),
    JSON.stringify(record),
  );
  await publish('back', b, d, { [AFTER]: 'D late' });

  site = await startSite<Deployed>(ports, 'A');
});
test.afterAll(async () => {
  await site.stop();
  for (const stop of stops) stop();
  await rm(dir, { recursive: true });
});
test.use({ viewport: COMPUTER, locale: 'en-US', timezoneId: 'UTC' });

/** Opens Plan as `from` serves it and leaves an edit nobody saved in it. */
async function leaveOpen(page: Page, from: Deployed) {
  site.serve(from);
  await closeNetwork(page);
  await page.goto(`${previewBase}plan`);
  await expect(page.locator('html')).not.toHaveAttribute('data-first');
  await page.locator('#location-0').fill('-22.930929, -43.238286');
  await page.locator('#location-1').fill('-23.050160, -43.535240');
  await page.locator('#location-1').press('Tab');
  await routeReady(page);
  await page.locator('#route-name').fill('Nobody saved this');
  await page.locator('#route-name').press('Tab');
  await reverse(page);
  await expect(page.locator('#map canvas.maplibregl-canvas')).toBeVisible();
  // All that loads by itself has come.
  await page.waitForLoadState('networkidle');
  return { made: await documentMade(page), edit: await fields(page) };
}
/** Those of `files` the site has not now, asked of it one by one. */
async function missing(page: Page, files: string[]) {
  const answers = await Promise.all(
    files.map(async (name) => {
      const answer = await page.request.get(`${previewBase}assets/${name}`);
      return answer.ok() ? [] : [name];
    }),
  );
  return answers.flat();
}

const LOST = 'This needs a connection. Try again when you are back online.';
for (const { tab, live, story, works } of [
  { tab: 'A', live: 'C', story: 'two publications', works: true },
  { tab: 'C', live: 'back', story: 'a rollback', works: true },
  { tab: 'C', live: 'D', story: 'a rollback and its correction', works: true },
  { tab: 'A', live: 'D', story: 'all of it within a day', works: true },
  {
    tab: 'A',
    live: 'D late',
    story: 'a publication a day later',
    works: false,
  },
] satisfies {
  tab: 'A' | 'C';
  live: Deployed;
  story: string;
  works: boolean;
}[])
  test(`a tab of ${tab} ${works ? 'opens' : 'cannot open'} what it had not loaded after ${story}`, async ({
    page,
  }) => {
    const { made, edit } = await leaveOpen(page, tab);
    site.log.length = 0;
    site.serve(live);
    const gone = await missing(page, built[tab]);
    test.info().annotations.push({
      type: 'files gone',
      description: `${gone.length} of ${built[tab].length}`,
    });
    if (works) expect(gone).toEqual([]);
    else expect(gone.length).toBeGreaterThan(0);

    await exportAs(page, 'print-route');
    const sheet = page.locator('#print-dialog[open]');
    if (works) {
      await expect(sheet).toBeVisible();
      await page.keyboard.press('Escape');
      await exportAs(page, 'share-image');
      await expect(page.locator('dialog[open]')).toBeVisible();
      await page.keyboard.press('Escape');
    } else {
      // What it says is not so: it is online, and trying again does nothing.
      await expect(page.locator('#status')).toHaveText(LOST);
      await exportAs(page, 'print-route');
      await expect(page.locator('#status')).toHaveText(LOST);
      await expect(sheet).toHaveCount(0);
    }
    // Either way nothing loaded again and the edit is there.
    expect(await documentMade(page)).toBe(made);
    expect(await fields(page)).toEqual(edit);
    await expect(page.locator('#route-name')).toHaveValue('Nobody saved this');

    // A reload takes the edit to the version live, where all works.
    await page.reload();
    await routeReady(page);
    expect(await fields(page)).toEqual(edit);
    await expect(page.locator('#route-name')).toHaveValue('Nobody saved this');
    await exportAs(page, 'print-route');
    await expect(sheet).toBeVisible();
  });
