import { defineConfig } from '@playwright/test';
import process from 'node:process';
import { workerServer } from './worker-server';

// What a person keeps, and a page left open, as the site goes from the current
// app to the app of react/ and back (switch.ts, docs/TESTING.md). Opt-in, with
// `npm run test:switch`, on two finished builds with accounts:
//   CURRENT  the folder of the current app's (default: .switch-test.local/current)
//   REACT    the folder of the app of react/ (default: .switch-test.local/react)
const { CURRENT, REACT } = process.env;
const versions = {
  current: { site: CURRENT ?? '.switch-test.local/current', port: 4200 },
  react: { site: REACT ?? '.switch-test.local/react', port: 4204 },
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
