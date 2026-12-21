import { defineConfig } from '@playwright/test';

/**
 * The measurement of `scripts/measure-pages.mjs` (`docs/TESTING.md`), apart
 * from the browser suite: one worker, so timings are not shared with other
 * pages, against the server the script starts.
 */
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.measure.ts',
  workers: 1,
  reporter: 'list',
  use: {
    browserName: 'chromium',
    launchOptions: { args: ['--no-sandbox'] },
  },
});
