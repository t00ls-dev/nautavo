import { defineConfig } from '@playwright/test';
import { workerServer } from './worker-server';

// The site as each deployment of a publication changes it, and back
// (publish.ts, CONTRIBUTING.md): the version live, the same pages with the
// files of the next one too, and the next one with the files of both, as
// scripts/build-versions.mjs makes them, with accounts. In CI and with
// `npm run test:publish`.
const versions = {
  live: { site: '.publish.local/live', port: 4220 },
  bridge: { site: '.publish.local/previous/dist', port: 4224 },
  next: { site: 'dist', port: 4228 },
};
export type Published = keyof typeof versions;
export type PublishedSites = Record<Published, { site: string; port: number }>;

export default defineConfig({
  testDir: '.',
  testMatch: 'publish.ts',
  outputDir: '../test-results',
  // Every test has the same address, whose version it changes.
  workers: 1,
  timeout: 240_000,
  expect: { timeout: 15_000 },
  reporter: 'list',
  metadata: { versions },
  webServer: Object.values(versions).map(({ site, port }) =>
    workerServer({ site, state: `.publish-test.local/state-${port}`, port }),
  ),
});
