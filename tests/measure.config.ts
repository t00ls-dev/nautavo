import { defineConfig } from '@playwright/test';
import process from 'node:process';
import { workerServer } from './worker-server';

// What a visit downloads and how long it takes (measure.ts, docs/TESTING.md).
// Opt-in, with `npm run measure`; everything it writes goes into the ignored
// .measure.local/ folder.
//   RUNS   rounds of every visit; the results are their medians (default 10)
//   SITES  finished builds to compare in the same rounds, each `name=folder`,
//          with a comma between them (default: this checkout, built with
//          prod's features under made-up public keys)
//   ONLY   `app` leaves out the other pages of text
//   VISITS a pattern of the visits to measure alone, each named as
//          `phone, first: Plan` or `computer, third: areas`, for a quick look
const given = process.env.SITES?.split(',').map((site) => site.split('='));
const sites = (given ?? [['checkout', '.measure.local/site']]).map(
  ([name, folder], i) => ({ name, folder, port: 4180 + 4 * i }),
);
export type MeasuredSite = (typeof sites)[number];

export default defineConfig({
  testDir: '.',
  testMatch: 'measure.ts',
  outputDir: '../.measure.local/test-results',
  // One visit at a time: another one would share the processor with it.
  workers: 1,
  timeout: 0,
  reporter: 'list',
  metadata: {
    sites,
    runs: Number(process.env.RUNS ?? 10),
    appOnly: process.env.ONLY === 'app',
    only: process.env.VISITS ?? '',
  },
  webServer: sites.map(({ folder, port }) =>
    workerServer({
      site: folder,
      state: `.measure.local/state-${port}`,
      port,
      ...(given
        ? {}
        : {
            build: {
              VITE_PUBLIC_POSTHOG_KEY: 'phc_made_up',
              VITE_PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
            },
          }),
    }),
  ),
});
