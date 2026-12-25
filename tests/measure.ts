import {
  chromium,
  expect,
  test,
  type BrowserContext,
  type Page,
} from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { cpus, tmpdir, totalmem } from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { encodeState } from '../src/core';
import { putRows } from './account-browser';
import {
  COAST_LOOP,
  COMPUTER,
  expectSaved,
  PHONE,
  separatePages,
} from './app-helpers';
import { favorite, record, uuid } from './library-fixture';
import type { MeasuredSite } from './measure.config';
import { FOUND_PLACE, hostOf, startNetwork } from './measure-network';
import { recorder, seenIn, type Deed, type Moments } from './measure-recorder';
import { reportOf, type Result } from './measure-report';

// What a visit to the site downloads and how long a person waits for it, to
// compare two versions under the same conditions (docs/TESTING.md). Each visit
// is a browser of its own on a copy of the same profile; the site's Worker
// answers as on Cloudflare and every service is made up (measure-network.ts).

const ROUTE_LINK = `plan${encodeState(COAST_LOOP)}`;

interface Visit {
  name: string;
  /** The address opened, from the site's root. */
  path: string;
  /** Pressed once that page is still: the visit starts with the press. */
  press?: string;
  /** What a person does as soon as the page lets them, once (`recorder`). */
  does?: Deed;
  moments: Moments;
}
// The React app has the field before it answers, with `data-first`.
const PLAN: Moments = {
  usable: 'html:not([data-first]) [data-area="plan"] #location-0:enabled',
};
/** The visits measured with nothing kept and with everything kept. */
const VISITS: Visit[] = [
  { name: 'Plan', path: 'plan', moments: PLAN },
  {
    name: 'Plan in Portuguese',
    path: 'plan?lang=pt',
    // Its title in Portuguese, where the first text may be in English.
    moments: { ...PLAN, words: 'html[lang^="pt"] #plan-title' },
  },
  {
    name: 'Plan with a route link',
    path: ROUTE_LINK,
    moments: { ...PLAN, route: '#download:enabled' },
  },
  {
    name: 'Saved, 3 routes',
    path: 'saved',
    moments: { list: '[data-area="saved"] #saved-list .library-open' },
  },
  { name: 'Help', path: 'help', moments: {} },
  { name: 'Help to Plan', path: 'help', press: '#nav-plan', moments: PLAN },
];
/** The same pages used at once: the search answered, the area or the map there. */
const DEEDS: Visit[] = [
  {
    name: 'Plan, typed in',
    path: 'plan',
    does: 'types',
    moments: {
      ...PLAN,
      found: `#suggestions-0 [role="option"][aria-label^="${FOUND_PLACE}"]`,
    },
  },
  {
    name: 'Plan, left for Saved',
    path: 'plan',
    does: 'opens Saved',
    moments: { ...PLAN, list: '[data-area="saved"] #saved-list .library-open' },
  },
  {
    name: 'Plan with a route link, map dragged',
    path: ROUTE_LINK,
    does: 'drags the map',
    moments: { ...PLAN, moved: 'html[data-moved]' },
  },
];
/** The other pages of text, measured with nothing kept. */
const PAGES: Visit[] = [
  ...separatePages.filter((page) => page !== 'help'),
  'nowhere',
].map((page) => ({ name: `/${page}`, path: page, moments: {} }));
/** The areas gone through in one visit, each by what shows it. */
const AREAS = [
  ['Plan to Saved', 'saved', '#saved-list .library-open'],
  ['Saved to Plan', 'plan', '#download:enabled'],
  ['Plan to Help, in the app', 'help', '#help-en h2'],
  ['Help to Plan, in the app', 'plan', '#download:enabled'],
] as const;

/** Bytes a second, and milliseconds before each answer. */
const NO_LIMIT = { downloadThroughput: -1, uploadThroughput: -1, latency: 0 };
const SLOW_4G = {
  downloadThroughput: 1_600_000 / 8,
  uploadThroughput: 750_000 / 8,
  latency: 150,
};
const DEVICES = {
  phone: {
    screen: { viewport: PHONE, isMobile: true, hasTouch: true },
    /** How many times slower than this machine. */
    slower: 4,
    network: SLOW_4G,
  },
  computer: {
    screen: { viewport: COMPUTER },
    slower: 1,
    network: NO_LIMIT,
  },
};
type Device = keyof typeof DEVICES;

/** The milliseconds from the next press until `selector` is on the screen. */
const shownIn = (selector: string) =>
  new Promise<number>((done) =>
    addEventListener(
      'click',
      ({ timeStamp }) => {
        const look = () => {
          if (!document.querySelector(selector)) requestAnimationFrame(look);
          else
            // Once the frame that shows it is painted.
            requestAnimationFrame(() => {
              const { port1, port2 } = new MessageChannel();
              port1.onmessage = () => done(performance.now() - timeStamp);
              port2.postMessage(0);
            });
        };
        look();
      },
      { capture: true, once: true },
    ),
  );

type Network = Awaited<ReturnType<typeof startNetwork>>;
/**
 * Slows `page` down as its device. Returns a wait until nothing comes any
 * more, what the page asks for once idle included.
 */
async function follow(page: Page, device: Device, network: Network) {
  const session = await page.context().newCDPSession(page);
  const coming = new Set<string>();
  let last = Date.now();
  const ended = ({ requestId }: { requestId: string }) => {
    last = Date.now();
    coming.delete(requestId);
  };
  // From its first byte on: a worker's script says no more to its page.
  session.on('Network.requestWillBeSent', () => (last = Date.now()));
  session.on('Network.responseReceived', ({ requestId }) =>
    coming.add(requestId),
  );
  session.on('Network.loadingFinished', ended);
  session.on('Network.loadingFailed', ended);
  await session.send('Network.enable');
  const { slower: rate, network: limits } = DEVICES[device];
  await session.send('Emulation.setCPUThrottlingRate', { rate });
  await session.send('Network.emulateNetworkConditions', {
    offline: false,
    ...limits,
  });
  const quiet = async () => {
    while (coming.size || Date.now() - last < 2000 || network.still() < 2000)
      await sleep(100);
  };
  return async () => {
    await quiet();
    // Its turn comes after the page's own (whenIdle in src/dom.ts), as late as
    // their limit of 10 s where nothing moves any more.
    await page.evaluate(
      () =>
        new Promise<void>((idle) => {
          requestIdleCallback(() => idle(), { timeout: 10_000 });
        }),
    );
    await sleep(200);
    await quiet();
  };
}

/** `list` from its `by`th on, and then what came before. */
const turned = <T>(list: readonly T[], by: number): T[] => {
  const from = by % list.length;
  return [...list.slice(from), ...list.slice(0, from)];
};

/** The files of a build under one name, as the documentation reads it. */
async function fingerprint(folder: string) {
  const files = await readdir(folder, { recursive: true, withFileTypes: true });
  const names = files
    .filter((file) => file.isFile())
    .map((file) =>
      path.relative(folder, path.join(file.parentPath, file.name)),
    );
  const sha256 = (data: string | Buffer) =>
    createHash('sha256').update(data).digest('hex');
  const lines = await Promise.all(
    names.sort().map(async (name) => {
      const hash = sha256(await readFile(path.join(folder, name)));
      return `${hash}  ./${name}\n`;
    }),
  );
  return sha256(lines.join(''));
}
/** The browser that runs and the one this Playwright was made for. */
async function browsers() {
  const browser = await chromium.launch();
  const version = browser.version();
  await browser.close();
  const { browsers } = JSON.parse(
    await readFile('node_modules/playwright-core/browsers.json', 'utf8'),
  ) as { browsers: { name: string; browserVersion: string }[] };
  const pinned = browsers.find(({ name }) => name === 'chromium')!;
  return pinned.browserVersion === version
    ? `Chromium ${version}, the one of this Playwright`
    : `Chromium ${version}, not the ${pinned.browserVersion} of this Playwright, which CI uses: compare these numbers only with others of this browser`;
}

test('measures what a visit downloads and how long it takes', async () => {
  const { sites, runs, appOnly, only } = test.info().config.metadata as {
    sites: MeasuredSite[];
    runs: number;
    appOnly: boolean;
    only: string;
  };
  const pages = appOnly ? [] : PAGES;
  const network = await startNetwork(sites);
  const folder = await mkdtemp(path.join(tmpdir(), 'nautavo-profiles-'));
  /** Runs `use` in a browser on `profile`, as `device`. */
  const browsing = async (
    profile: string,
    device: Device,
    watched: Partial<Pick<Visit, 'moments' | 'does'>>,
    use: (context: BrowserContext) => Promise<void>,
  ) => {
    const context = await chromium.launchPersistentContext(profile, {
      ...DEVICES[device].screen,
      locale: 'en-150',
      timezoneId: 'UTC',
      args: ['--no-sandbox', ...network.args],
    });
    try {
      await context.addInitScript(recorder, { moments: {}, ...watched });
      await use(context);
    } finally {
      await context.close();
    }
  };
  /** Opens `visit` and waits for all it brings; returns its times. */
  const take = async (
    page: Page,
    root: string,
    device: Device,
    { path: address, press, does, moments }: Visit,
  ) => {
    const still = await follow(page, device, network);
    network.taken();
    await page.goto(root + address);
    if (press) {
      await still();
      network.taken();
      await page.locator(press).click();
      await page.waitForURL(`${root}plan`);
    }
    if (does)
      // What a version never does is reported as such (measure-report.ts).
      await expect
        .poll(async () => Object.keys(await seenIn(page)), { timeout: 60_000 })
        .toEqual(expect.arrayContaining(['usable', 'map']));
    else
      for (const selector of Object.values(moments))
        await expect(page.locator(selector).first()).toBeAttached({
          timeout: 60_000,
        });
    await still();
    return seenIn(page);
  };
  /**
   * The profiles the visits start from: `first` has routes and places saved
   * and none of the site's files, and `third` has visited each page twice, as
   * a browser keeps a script compiled from its second visit on. That one only
   * if a visit chosen starts from it (`later`).
   */
  const profiles = async (site: string, later: boolean) => {
    const root = `https://${hostOf(site)}/`;
    const first = path.join(folder, `${site}-first`);
    const third = path.join(folder, `${site}-third`);
    await browsing(first, 'computer', {}, async (context) => {
      const page = await context.newPage();
      await page.goto(`${root}saved`);
      // The library is open. The React app has no list of places.
      await expectSaved(page, { routes: 0, ...(!appOnly && { places: 0 }) });
      await putRows(page, {
        routes: ['Coast loop', 'Hills', 'Ferry and back'].map((name, i) => ({
          ...record(),
          id: uuid(10 + i),
          key: name.toLowerCase(),
          name,
        })),
        favorites: [favorite('Home', uuid(20)), favorite('Work', uuid(21))],
      });
      const session = await context.newCDPSession(page);
      await session.send('Network.clearBrowserCache');
    });
    if (!later) return { first, third };
    await cp(first, third, { recursive: true });
    for (let time = 0; time < 2; time++)
      await browsing(third, 'computer', {}, async (context) => {
        for (const visit of VISITS) {
          const page = await context.newPage();
          await take(page, root, 'computer', visit);
          await page.close();
        }
      });
    return { first, third };
  };

  const tasks = (Object.keys(DEVICES) as Device[]).flatMap((device) => [
    ...[...VISITS, ...DEEDS, ...pages].map((visit) => ({
      device,
      cache: 'first' as const,
      visit,
    })),
    ...[...VISITS, ...DEEDS].map((visit) => ({
      device,
      cache: 'third' as const,
      visit,
    })),
    { device, cache: 'third' as const, visit: undefined },
  ]);
  const chosen = tasks.filter(({ device, cache, visit }) =>
    new RegExp(only).test(`${device}, ${cache}: ${visit?.name ?? 'areas'}`),
  );

  const results: Result[] = [];
  try {
    const kept = new Map<string, Awaited<ReturnType<typeof profiles>>>();
    for (const { name } of sites) {
      const later = chosen.some(({ cache }) => cache === 'third');
      kept.set(name, await profiles(name, later));
    }
    for (let round = 0; round < runs; round++) {
      // From another place each round; each version comes first, last and
      // between the others as often, and after each of them.
      const order = turned(chosen, round * 7);
      const versions = turned(sites, round >> 1);
      if (round % 2) versions.reverse();
      for (const { device, cache, visit } of order)
        for (const { name: site } of versions) {
          const root = `https://${hostOf(site)}/`;
          const profile = path.join(folder, 'profile');
          await cp(kept.get(site)![cache], profile, { recursive: true });
          const add = (name: string, times: Record<string, number>) => {
            const files = network.taken().filter((sent) => sent.site === site);
            const conditions = `${device === 'phone' ? 'Phone' : 'Computer'}, ${cache} visit`;
            results.push({
              site,
              conditions,
              visit: name,
              round,
              times,
              files,
            });
          };
          await browsing(profile, device, visit ?? {}, async (context) => {
            const page = await context.newPage();
            if (visit)
              return add(visit.name, await take(page, root, device, visit));
            const still = await follow(page, device, network);
            await page.goto(root + ROUTE_LINK);
            await expect(page.locator('#download')).toBeEnabled({
              timeout: 60_000,
            });
            await still();
            for (const [name, area, selector] of AREAS) {
              network.taken();
              let button = page.locator(`#nav-${area}`);
              if (!(await button.isVisible())) {
                await page.locator('#nav-more').click();
                button = page.locator(`#more-${area}`);
              }
              const shown = page.evaluate(
                shownIn,
                `[data-area="${area}"] ${selector}`,
              );
              await button.click();
              const times = { shown: await shown };
              await still();
              add(name, times);
            }
          });
          await rm(profile, { recursive: true });
        }
      console.log(`Round ${round + 1} of ${runs}`);
    }
  } finally {
    network.stop();
    await rm(folder, { recursive: true, force: true });
  }

  const checkout = execFileSync('git', ['describe', '--always', '--dirty'], {
    encoding: 'utf8',
  }).trim();
  const { slower, network: limits } = DEVICES.phone;
  const megabits = (bytes: number) => (bytes * 8) / 1e6;
  const about = [
    ...(await Promise.all(
      sites.map(
        async ({ name, folder }) =>
          `Site ${name}: the build in ${folder}, sha256 ${await fingerprint(folder)}`,
      ),
    )),
    `Measured by the tests of ${checkout}, ${runs} rounds, each visit in a browser of its own`,
    `Browser: ${await browsers()}`,
    `Machine: ${cpus().length} cores (${cpus()[0].model}), ${Math.round(totalmem() / 2 ** 30)} GB, with the map drawn in software`,
    `Phone: ${PHONE.width} by ${PHONE.height} px, ${slower} times slower than the machine, ${megabits(limits.downloadThroughput)} Mbit/s down, ${megabits(limits.uploadThroughput)} up and ${limits.latency} ms before each answer`,
    `Computer: ${COMPUTER.width} by ${COMPUTER.height} px, with no limit`,
    "First visit: none of the site's files kept. Third visit: after two others, with the browser closed in between. In both, 3 routes and 2 places are saved",
    "Not in the bytes: the headers, some 0.1 kB an answer, and what the services answer, through the site's proxies too, all made up on this machine",
  ];
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const out = path.join('.measure.local', stamp);
  await mkdir(out, { recursive: true });
  const report = reportOf(results, about);
  await writeFile(`${out}/report.md`, report);
  await writeFile(`${out}/results.json`, JSON.stringify({ about, results }));
  console.log(`${report}\nWritten to ${out}`);
});
