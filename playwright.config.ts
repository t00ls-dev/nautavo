import { defineConfig } from '@playwright/test';
import { availableParallelism } from 'node:os';
import process from 'node:process';
import { shardFiles } from './tests/browser-shards';
import { workerServer } from './tests/worker-server';

// The browser specs, each on the site's real Worker (docs/TESTING.md), with
// `npm run test:browser`, which makes the three builds first
// (scripts/build-tested.mjs).
/** The specs that open nothing but `previewBase` (tests/app-helpers.ts), and
 * so run on the site's own build too (tests/worker.config.ts). */
export const PRODUCTION_SPECS = [
  'acceptance-links.spec.ts',
  'acceptance-routes.spec.ts',
  'not-found.spec.ts',
  'offline.spec.ts',
  'security-headers.spec.ts',
];
/** The shard of CI to run, such as `1/8`; without it, every spec runs. */
const shard = process.env.BROWSER_SHARD;
/** `previewBase`, `base` and `devBase` of tests/app-helpers.ts. */
const sites = [
  { name: 'site', port: 4175 },
  { name: 'accounts', port: 5173 },
  { name: 'development', port: 4176 },
];

export default defineConfig({
  testDir: 'tests',
  testMatch:
    shard === undefined
      ? '**/*.spec.ts'
      : shardFiles(shard).map((file) => `**/tests/${file}`),
  fullyParallel: true,
  // One worker per CPU core, at least two: the map's software WebGL keeps
  // each worker busy, so more workers than cores gain nothing. Tests must
  // stay independent.
  workers: Math.max(2, availableParallelism()),
  // CI shards write blob reports that the merge-reports job combines, in one
  // folder: each has its shard's name, or it would take another's place.
  reporter: process.env.CI
    ? [
        [
          'blob',
          shard ? { fileName: `report-${shard.replace('/', '-')}.zip` } : {},
        ],
      ]
    : 'list',
  use: {
    browserName: 'chromium',
    launchOptions: { args: ['--no-sandbox'] },
    // Fixtures use UTC times; keep results independent of the machine's time zone.
    timezoneId: 'UTC',
    // English without a country: Automatic units resolve to km and °C (from
    // the UTC zone), while the initial map view still follows "en".
    locale: 'en-150',
  },
  webServer: sites.map(({ name, port }) =>
    workerServer({
      site: `.browser-test.local/${name}`,
      state: `.browser-test.local/state-${port}`,
      port,
    }),
  ),
});
