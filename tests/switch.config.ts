import { defineConfig } from '@playwright/test';
import process from 'node:process';
import { workerServer } from './worker-server';

// What a person keeps, and a page left open, as the site goes from one
// version to the next and back (switch.ts, docs/TESTING.md). Opt-in, with
// `npm run test:switch`, on two finished builds with accounts:
//   BEFORE  the folder of the version live (default: .switch-test.local/before)
//   AFTER   the folder of the next one (default: .switch-test.local/after)
const { BEFORE, AFTER } = process.env;
const versions = {
  before: { site: BEFORE ?? '.switch-test.local/before', port: 4200 },
  after: { site: AFTER ?? '.switch-test.local/after', port: 4204 },
};
export type Version = keyof typeof versions;
export type VersionPorts = Record<Version, { port: number }>;

export default defineConfig({
  testDir: '.',
  testMatch: 'switch.ts',
  outputDir: '../test-results',
  // Every test has the same address, whose version it changes.
  workers: 1,
  timeout: 240_000,
  expect: { timeout: 10_000 },
  reporter: 'list',
  metadata: { versions },
  webServer: Object.values(versions).map(({ site, port }) =>
    workerServer({ site, state: `.switch-test.local/state-${port}`, port }),
  ),
});
