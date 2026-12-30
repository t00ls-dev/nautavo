import { defineConfig } from '@playwright/test';
import process from 'node:process';

// Tabs left open over several publications and a rollback (old-tabs.ts,
// CONTRIBUTING.md). Opt-in, with `npm run test:tabs`, on four finished builds with
// accounts, each of a later commit, as `npm run build` makes them:
//   SITES=<folder of A>,<of B>,<of C>,<of D> npm run test:tabs
const sites = (process.env.SITES ?? '').split(',');

export default defineConfig({
  testDir: '.',
  testMatch: 'old-tabs.ts',
  outputDir: '../test-results',
  // Every test has the same address, whose version it changes.
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: 'list',
  metadata: { sites },
});
