import { writeFileSync } from 'node:fs';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { test, type Page } from '@playwright/test';
import { defaults, encodeState } from '../src/core';
import { contentPages, mockRegion, mockRouting } from './app-helpers';
import { mockBasemap } from './map-helpers';

/**
 * The measurement of `scripts/measure-pages.mjs` (`docs/TESTING.md`): run by
 * `playwright.measure.config.ts` against a production build served by
 * `vite preview` at MEASURE_URL, never in the browser suite. Every external
 * service is mocked as the tests do, and anything else outside the site is
 * refused and counted, so two builds compare on the same footing.
 */
const BASE = process.env.MEASURE_URL ?? 'http://127.0.0.1:4177/';
const OUT = process.env.MEASURE_OUT ?? '.measure.local/report.json';
const RUNS = Math.max(1, Number(process.env.MEASURE_RUNS ?? '5') || 5);
/** Chrome's CPU slowdown for the timings, as a mid-range phone. */
const CPU = 4;
const PHONE = { width: 390, height: 844 };

const routeLink = () => {
  const state = defaults();
  state.points = [
    { name: 'Start', coord: [-22.93, -43.24] },
    { name: 'Destination', coord: [-22.97, -43.19] },
  ];
  return `plan${encodeState(state)}`;
};

/** The pages measured, each by the path a visitor opens. */
const PAGES: [string, string][] = [
  ['plan', 'plan'],
  ['plan with a route', routeLink()],
  ['saved', 'saved'],
  ['settings', 'settings'],
  ['account', 'account'],
  ['help', 'help'],
  ['help pt', 'help?lang=pt'],
  ['changelog', 'changelog'],
  ...contentPages.map((path): [string, string] => [path, path]),
  ['not found', 'no-such-page'],
];

type Kind = 'html' | 'css' | 'js' | 'image' | 'font' | 'json' | 'other';
interface Resource {
  path: string;
  kind: Kind;
  status: number;
  raw: number;
  gzip: number;
  brotli: number;
  /** Asked for before the page's load event. */
  beforeLoad: boolean;
}

const kindOf = (type: string, path: string): Kind =>
  /html/.test(type)
    ? 'html'
    : /css/.test(type)
      ? 'css'
      : /javascript/.test(type) || /\.m?js$/.test(path)
        ? 'js'
        : /^image\//.test(type)
          ? 'image'
          : /font/.test(type)
            ? 'font'
            : /json/.test(type)
              ? 'json'
              : 'other';

/** Mocks the services and counts what reaches outside the site. */
async function isolate(page: Page): Promise<string[]> {
  const refused: string[] = [];
  const origin = new URL(BASE).origin;
  await page.route(
    (url) => url.origin !== origin,
    (route) => {
      refused.push(new URL(route.request().url()).host);
      return route.abort();
    },
  );
  await mockBasemap(page);
  await mockRouting(page);
  await mockRegion(page);
  return refused;
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : NaN;
};

/** Waits for what each page shows once ready. */
async function settled(page: Page, path: string) {
  if (/^(plan|saved|settings|account)(#|$)/.test(path)) {
    await page.locator('body[data-area]').waitFor({ state: 'attached' });
    await page.locator('#map canvas.maplibregl-canvas').waitFor();
  }
  await page.waitForLoadState('networkidle');
  // The work the page leaves for when it is idle (src/dom.ts, whenIdle).
  await page.waitForTimeout(1500);
  await page.waitForLoadState('networkidle');
}

const report: {
  base: string;
  runs: number;
  cpuSlowdown: number;
  pages: {
    name: string;
    path: string;
    status: number;
    resources: Resource[];
    refused: string[];
  }[];
  timings: Record<string, number>;
  samples: Record<string, number[]>;
} = {
  base: BASE,
  runs: RUNS,
  cpuSlowdown: CPU,
  pages: [],
  timings: {},
  samples: {},
};

const sample = (name: string, value: number) =>
  (report.samples[name] ??= []).push(Math.round(value));

test.describe.configure({ mode: 'serial' });
test.use({ viewport: PHONE, timezoneId: 'UTC', locale: 'en-150' });

test('bytes downloaded per page, from a cold cache', async ({ browser }) => {
  test.setTimeout(10 * 60_000);
  for (const [name, path] of PAGES) {
    const context = await browser.newContext({ viewport: PHONE });
    const page = await context.newPage();
    const refused = await isolate(page);
    const pending: Promise<Resource | null>[] = [];
    let loaded = false;
    page.on('load', () => (loaded = true));
    page.on('response', (response) => {
      const url = new URL(response.url());
      if (url.origin !== new URL(BASE).origin) return;
      const beforeLoad = !loaded;
      pending.push(
        response
          .body()
          .then((body): Resource => {
            const type = response.headers()['content-type'] ?? '';
            return {
              path: url.pathname,
              kind: kindOf(type, url.pathname),
              status: response.status(),
              raw: body.length,
              gzip: gzipSync(body).length,
              brotli: brotliCompressSync(body).length,
              beforeLoad,
            };
          })
          .catch(() => null),
      );
    });
    const response = await page.goto(BASE + path);
    await settled(page, path);
    const resources = (await Promise.all(pending)).filter(
      (resource): resource is Resource => resource !== null,
    );
    report.pages.push({
      name,
      path: path.replace(/#.*/, '#route'),
      status: response?.status() ?? 0,
      resources,
      refused: [...new Set(refused)],
    });
    await context.close();
  }
});

/** Clicks `selector` and resolves with the milliseconds until `shown` is
 * visible and one more frame is painted. */
const timeShown = (page: Page, selector: string, shown: string) =>
  page.evaluate(
    ([selector, shown]) =>
      new Promise<number>((resolve, reject) => {
        const start = performance.now();
        const control = document.querySelector<HTMLElement>(selector);
        if (!control) return reject(new Error(`No ${selector}`));
        control.click();
        const check = () => {
          const target = document.querySelector<HTMLElement>(shown);
          if (
            target &&
            target.getClientRects().length &&
            !target.closest('[hidden]')
          )
            requestAnimationFrame(() => resolve(performance.now() - start));
          else if (performance.now() - start > 20_000)
            reject(new Error(`${shown} never showed`));
          else requestAnimationFrame(check);
        };
        check();
      }),
    [selector, shown] as const,
  );

/** A page opened fresh with the CPU slowed down. */
async function slowPage(
  browser: import('@playwright/test').Browser,
  network?: { latency: number; download: number; upload: number },
) {
  const context = await browser.newContext({ viewport: PHONE });
  const page = await context.newPage();
  await isolate(page);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  if (network)
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: network.latency,
      downloadThroughput: network.download,
      uploadThroughput: network.upload,
    });
  return { context, page };
}

/** The page's first contentful paint, which may come after its load event,
 * and its navigation timings. */
const paint = (page: Page) =>
  page.evaluate(async () => {
    const fcp = await new Promise<number>((resolve) => {
      new PerformanceObserver((list, observer) => {
        const entry = list
          .getEntries()
          .find(({ name }) => name === 'first-contentful-paint');
        if (!entry) return;
        observer.disconnect();
        resolve(entry.startTime);
      }).observe({ type: 'paint', buffered: true });
      setTimeout(() => resolve(NaN), 5000);
    });
    const [navigation] = performance.getEntriesByType(
      'navigation',
    ) as PerformanceNavigationTiming[];
    return {
      fcp,
      domContentLoaded: navigation.domContentLoadedEventEnd,
      load: navigation.loadEventEnd,
    };
  });

/** Fast 3G, as Chrome's preset: 562.5 ms, 1.6 Mbit/s down, 750 kbit/s up. */
const FAST_3G = { latency: 562.5, download: 180_000, upload: 84_375 };

test('opening and switching screens', async ({ browser }) => {
  test.setTimeout(30 * 60_000);
  for (let run = 0; run < RUNS; run++) {
    // The planner, empty: first paint, ready, map created.
    {
      const { context, page } = await slowPage(browser);
      await page.goto(BASE + 'plan');
      await page.locator('body[data-area]').waitFor({ state: 'attached' });
      const ready = await page.evaluate(() => performance.now());
      await page.locator('#map canvas.maplibregl-canvas').waitFor();
      const map = await page.evaluate(() => performance.now());
      const times = await paint(page);
      sample('plan: first contentful paint', times.fcp);
      sample('plan: DOMContentLoaded', times.domContentLoaded);
      sample('plan: load', times.load);
      sample('plan: areas ready', ready);
      sample('plan: map canvas', map);
      await page.waitForLoadState('networkidle');
      // Each area from Plan and back, through the bar or More.
      for (const [area, shown] of [
        ['saved', '#saved-title'],
        ['account', '#account-title'],
        ['settings', '#settings-title'],
        ['help', '#help-area article'],
        ['changelog', '#changelog-area article'],
      ] as const) {
        const inBar = await page.locator(`#nav-${area}`).isVisible();
        if (!inBar) await page.locator('#nav-more').click();
        sample(
          `switch to ${area}`,
          await timeShown(
            page,
            inBar ? `#nav-${area}` : `#more-${area}`,
            shown,
          ),
        );
        sample(
          `back to plan from ${area}`,
          await timeShown(page, '#nav-plan', '#route-panel'),
        );
      }
      await context.close();
    }
    // A route link: the route's summary, then Save route's dialog.
    {
      const { context, page } = await slowPage(browser);
      await page.goto(BASE + routeLink());
      await page.locator('#summary').waitFor();
      sample(
        'route link: summary shown',
        await page.evaluate(() => performance.now()),
      );
      await page.locator('#save-route:enabled').waitFor();
      sample(
        'open Save route',
        await timeShown(page, '#save-route', '#save-dialog'),
      );
      await context.close();
    }
    // Help in the app over a slow network: its text after the tap.
    {
      const { context, page } = await slowPage(browser, FAST_3G);
      await page.goto(BASE + 'plan');
      await page.locator('body[data-area]').waitFor({ state: 'attached' });
      await page.waitForLoadState('networkidle');
      const inBar = await page.locator('#nav-help').isVisible();
      if (!inBar) await page.locator('#nav-more').click();
      sample(
        'help in the app, Fast 3G',
        await timeShown(
          page,
          inBar ? '#nav-help' : '#more-help',
          '#help-area article',
        ),
      );
      await context.close();
    }
    // The pages on their own.
    for (const path of ['help', 'changelog', 'privacy', 'no-such-page']) {
      const { context, page } = await slowPage(browser);
      await page.goto(BASE + path);
      await page.waitForLoadState('load');
      const times = await paint(page);
      sample(`${path}: first contentful paint`, times.fcp);
      sample(`${path}: load`, times.load);
      await context.close();
    }
  }
  for (const [name, values] of Object.entries(report.samples))
    report.timings[name] = median(values);
});

test.afterAll(() => {
  writeFileSync(OUT, JSON.stringify(report, null, 2));
});
