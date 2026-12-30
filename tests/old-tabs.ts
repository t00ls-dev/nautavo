import { expect, test, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import process from 'node:process';
import {
  closeNetwork,
  COMPUTER,
  exportAs,
  previewBase,
  routeReady,
} from './app-helpers';
import { publication, versionOf, writeSite, type Version } from './kept-files';
import { documentMade, fields, reverse } from './kept-route';
import { startSite } from './switch-server';

// A tab left open while A, B and C are published, C is rolled back and D
// corrects it (#557): with the files Deploy carries today, of two versions,
// and with those of every version replaced in the last 24 hours. Each time is
// of a clock made up here. The sites are the real builds; what serves them is
// a plain file server with the Worker's answer for a missing file, which
// publish.ts checks on the Worker itself.

const OUT = '.tabs-test.local';
const HOUR = 3600_000;
/** What is live at each moment, as today and with the files kept. */
const DEPLOYED = [
  'A',
  'C today',
  'C kept',
  'back today',
  'back kept',
  'D today',
  'D kept',
  'D late',
] as const;
type Deployed = (typeof DEPLOYED)[number];
const folder = (name: Deployed) => path.join(OUT, name.replaceAll(' ', '-'));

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

/** The files of each version, by its letter. */
let built: Record<'A' | 'B' | 'C' | 'D', Version>;
let site: Awaited<ReturnType<typeof startSite<Deployed>>>;
const stops: (() => void)[] = [];
test.beforeAll(async () => {
  const [a, b, c, d] = (test.info().config.metadata as { sites: string[] })
    .sites;
  if (!d) throw new Error('Name four builds in SITES.');
  const [vA, vB, vC, vD] = await Promise.all(
    [a, b, c, d].map((from, i) => versionOf('ABCD'[i], from)),
  );
  built = { A: vA, B: vB, C: vC, D: vD };
  // As today: the pages of one with the files of one other (Deploy's script).
  const join = (served: string, carried: string, to: Deployed) =>
    execFileSync(process.execPath, [
      'scripts/join-versions.mjs',
      served,
      carried,
      folder(to),
    ]);
  join(a, a, 'A');
  join(c, b, 'C today');
  join(b, c, 'back today');
  join(d, b, 'D today');
  // With those kept: B at 1 h and C at 2 h; C is taken out at 3 h, by the ID
  // of the deployment before it; D comes at 4 h or, in another run of the
  // same story, a day later.
  const from = (live: Deployed) => (name: string) =>
    readFile(path.join(folder(live), 'assets', name));
  const first = publication([vA], vB, { now: HOUR });
  const second = publication(first.after, vC, { now: 2 * HOUR });
  // What the site had with B live: its own files and A's.
  await writeSite(
    b,
    second.bridge,
    async (name) =>
      name in vC.files
        ? readFile(path.join(c, 'assets', name))
        : from('A')(name),
    folder('back kept'),
  );
  await writeSite(c, second.after, from('back kept'), folder('C kept'));
  for (const [to, now] of [
    ['D kept', 4],
    ['D late', 28],
  ] satisfies [Deployed, number][])
    await writeSite(
      d,
      publication(second.bridge, vD, { now: now * HOUR }).after,
      from('back kept'),
      folder(to),
    );

  const servers = await Promise.all(
    DEPLOYED.map(async (name) => {
      const { server, port } = await serveFiles(folder(name));
      stops.push(() => {
        server.close();
        server.closeAllConnections();
      });
      return [name, { port }] as const;
    }),
  );
  site = await startSite<Deployed>(
    Object.fromEntries(servers) as Record<Deployed, { port: number }>,
    'A',
  );
});
test.afterAll(async () => {
  await site.stop();
  for (const stop of stops) stop();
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
/** The files of `version` the site has not now, asked of it one by one. */
async function missing(page: Page, version: Version) {
  const answers = await Promise.all(
    Object.keys(version.files).map(async (name) => {
      const answer = await page.request.get(`${previewBase}assets/${name}`);
      return answer.ok() ? [] : [name];
    }),
  );
  return answers.flat();
}

const LOST = 'This needs a connection. Try again when you are back online.';
for (const { tab, live, story, works } of [
  {
    tab: 'A',
    live: 'C today',
    story: 'two publications, as today',
    works: false,
  },
  {
    tab: 'A',
    live: 'C kept',
    story: 'two publications, with the files kept',
    works: true,
  },
  { tab: 'C today', live: 'back today', story: 'a rollback', works: true },
  {
    tab: 'C today',
    live: 'D today',
    story: 'a rollback and its correction, as today',
    works: false,
  },
  {
    tab: 'C kept',
    live: 'D kept',
    story: 'a rollback and its correction, with the files kept',
    works: true,
  },
  {
    tab: 'A',
    live: 'D kept',
    story: 'all of it within its 24 hours, with the files kept',
    works: true,
  },
  {
    tab: 'A',
    live: 'D late',
    story: 'a publication after its 24 hours',
    works: false,
  },
] satisfies {
  tab: Deployed;
  live: Deployed;
  story: string;
  works: boolean;
}[])
  test(`a tab of ${tab[0]} ${works ? 'opens' : 'cannot open'} what it had not loaded after ${story}`, async ({
    page,
  }) => {
    const { made, edit } = await leaveOpen(page, tab);
    site.log.length = 0;
    site.serve(live);
    const version = built[tab[0] as keyof typeof built];
    const gone = await missing(page, version);
    test.info().annotations.push({
      type: 'files gone',
      description: `${gone.length} of ${Object.keys(version.files).length}`,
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

test('one request of the page tells a tab of an earlier version from one of the version live', async ({
  page,
}) => {
  /** The app's own script, which the page asked for as it opened. */
  const entry = (html: string) =>
    /\/assets\/app-main-[\w-]+\.js/.exec(html)?.[0];
  await leaveOpen(page, 'A');
  const own = entry(await page.content());
  const live = async (name: Deployed) => {
    site.serve(name);
    return entry(
      await page.evaluate(async () =>
        (await fetch('/plan', { cache: 'no-cache' })).text(),
      ),
    );
  };
  expect(own).toBeDefined();
  expect(await live('A')).toBe(own);
  for (const later of ['C today', 'C kept', 'D late'] as const) {
    const now = await live(later);
    expect(now).toBeDefined();
    expect(now).not.toBe(own);
  }
});
