import { writeFileSync } from 'node:fs';
import { test, type Browser, type Page } from '@playwright/test';
import { separatePages } from './app-helpers';
import {
  CPU,
  FAST_3G,
  PHONE,
  firstPaint,
  median,
  runs,
  slowDown,
} from './measure-helpers';

/**
 * The public pages opened directly, for `scripts/measure-pages.mjs --public`
 * (`docs/TESTING.md`): the JavaScript each build downloads and when its
 * controls work, from a cold cache and as the second page of a visit. The
 * builds take turns in every round, so all meet the machine in the same
 * state. Nothing is routed, which would turn the browser's cache off: the
 * browser only resolves the local servers.
 */
const BUILDS = JSON.parse(process.env.MEASURE_BUILDS ?? '[]') as {
  label: string;
  url: string;
}[];
const OUT = process.env.MEASURE_OUT ?? '.measure.local/public.json';
const RUNS = runs(5);

const NOT_FOUND = 'no-such-page';
const PATHS = [NOT_FOUND, ...separatePages];
/** The page a visit opens before each, for the warm cache. */
const before = (path: string) => (path === 'help' ? NOT_FOUND : 'help');
const LANGUAGES = ['en', 'pt'] as const;
type Language = (typeof LANGUAGES)[number];
const NETWORKS = { 'no network limit': undefined, 'Fast 3G': FAST_3G };

interface Timings {
  /** The title of the page in its language is shown. */
  language: number;
  /** Its control answers: the language menu on the 404, More on the others. */
  usable: number;
}
interface Opened extends Timings {
  /** Bytes of JavaScript that came over the network, compressed. */
  js: number;
  html: number;
  /** The scripts asked for, and those the cache held. */
  scripts: string[];
  cached: number;
  paint: number;
}

test.use({
  locale: 'en-US',
  viewport: PHONE,
  launchOptions: {
    args: [
      '--no-sandbox',
      '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1',
    ],
  },
});

/** Runs in the page before its scripts: uses its control again and again
 * until it answers. */
function probe(language: Language) {
  const times: Timings = { language: NaN, usable: NaN };
  (window as unknown as { measured: Timings }).measured = times;
  const code = (lang: string) => (lang === 'pt' ? 'pt-BR' : 'en');
  const answers = async () => {
    const more = document.getElementById('nav-more');
    if (more) {
      more.click();
      await Promise.resolve();
      return more.getAttribute('aria-expanded') === 'true';
    }
    const select = document.querySelector<HTMLSelectElement>('#language');
    if (!select) return false;
    const was = select.value;
    const other = was === 'pt' ? 'en' : 'pt';
    select.value = other;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    // Vue changes the page a few microtasks later.
    for (let i = 0; i < 5; i++) await Promise.resolve();
    if (document.documentElement.lang === code(other)) return true;
    select.value = was;
    return false;
  };
  const tick = async () => {
    // Before the page has its language, a change of it is not the menu's.
    if (
      Number.isNaN(times.language) &&
      document.documentElement?.lang === code(language) &&
      document.querySelector(`main [lang="${code(language)}"]:not([hidden]) h1`)
    )
      times.language = performance.now();
    if (!Number.isNaN(times.language) && (await answers()))
      times.usable = performance.now();
    else setTimeout(() => void tick());
  };
  void tick();
}

/** What the page shown downloaded, and when it worked. */
async function read(page: Page): Promise<Opened> {
  await page.waitForFunction(
    () =>
      !Number.isNaN(
        (window as unknown as { measured: Timings }).measured.usable,
      ),
    undefined,
    { timeout: 60_000 },
  );
  await page.waitForLoadState('networkidle');
  const paint = await firstPaint(page);
  const rest = await page.evaluate(() => {
    const [html] = performance.getEntriesByType(
      'navigation',
    ) as PerformanceNavigationTiming[];
    const scripts = (
      performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    ).filter(({ name }) => /\.js$/.test(new URL(name).pathname));
    return {
      ...(window as unknown as { measured: Timings }).measured,
      // Nothing is transferred of a file the cache held.
      js: scripts.reduce(
        (sum, r) => sum + (r.transferSize ? r.encodedBodySize : 0),
        0,
      ),
      html: html.encodedBodySize,
      scripts: scripts.map(({ name }) => new URL(name).pathname),
      cached: scripts.filter((r) => !r.transferSize).length,
    };
  });
  return { ...rest, paint };
}

/** Opens the page in a new visit, after the one before it when `warm`. */
async function visit(
  browser: Browser,
  url: string,
  path: string,
  language: Language,
  network: (typeof NETWORKS)[keyof typeof NETWORKS],
  warm: boolean,
): Promise<Opened> {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    const query = language === 'pt' ? '?lang=pt' : '';
    if (warm) {
      await page.goto(url + before(path) + query);
      await page.waitForLoadState('networkidle');
    }
    await slowDown(page, network);
    await page.addInitScript(probe, language);
    await page.goto(url + path + query);
    return await read(page);
  } finally {
    await context.close();
  }
}

test('the public pages opened directly', async ({ browser }) => {
  test.setTimeout(4 * 60 * 60_000);
  const samples: Record<string, Record<string, Opened[]>> = {};
  /** The most JavaScript each build's page downloaded from a cold cache. */
  const downloaded: Record<string, Record<string, number>> = {};
  for (let run = 0; run <= RUNS; run++)
    for (const path of PATHS)
      for (const language of LANGUAGES)
        for (const warm of [false, true])
          for (const [network, limits] of Object.entries(NETWORKS))
            // Another build first in each round.
            for (let i = 0; i < BUILDS.length; i++) {
              const { label, url } = BUILDS[(run + i) % BUILDS.length];
              const opened = await visit(
                browser,
                url,
                path,
                language,
                limits,
                warm,
              );
              // The first round only warms the servers up.
              if (!run) continue;
              if (!warm)
                (downloaded[path] ??= {})[label] = Math.max(
                  downloaded[path][label] ?? 0,
                  opened.js,
                );
              const key = `${path}, ${language.toUpperCase()}, ${warm ? 'second page, warm cache' : 'cold cache'}, ${network}`;
              ((samples[key] ??= {})[label] ??= []).push(opened);
            }
  const cases = Object.fromEntries(
    Object.entries(samples).map(([key, builds]) => [
      key,
      Object.fromEntries(
        Object.entries(builds).map(([label, all]) => {
          const of = (field: 'js' | 'html' | 'paint' | keyof Timings) =>
            Math.round(median(all.map((opened) => opened[field])));
          const usable = all.map((o) => Math.round(o.usable));
          return [
            label,
            {
              js: of('js'),
              html: of('html'),
              scripts: all[0].scripts.length,
              cached: median(all.map((opened) => opened.cached)),
              paint: of('paint'),
              language: of('language'),
              usable: of('usable'),
              usableRange: [Math.min(...usable), Math.max(...usable)],
            },
          ];
        }),
      ),
    ]),
  );
  writeFileSync(
    OUT,
    JSON.stringify(
      {
        browser: browser.version(),
        runs: RUNS,
        cpuSlowdown: CPU,
        builds: BUILDS.map(({ label }) => label),
        downloaded,
        cases,
        samples,
      },
      null,
      2,
    ),
  );
});
