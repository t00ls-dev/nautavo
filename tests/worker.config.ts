import { defineConfig } from '@playwright/test';
import regular, { PRODUCTION_SPECS } from '../playwright.config';
import { workerServer } from './worker-server';

// The site's own build, as it is published and with nothing for the specs in
// it, on the real Worker, at the address of the regular run's (docs/TESTING.md).
// Opt-in, with `npm run test:worker`; its build and the Worker's local state
// go into an ignored folder.
export default defineConfig({
  ...regular,
  testDir: '.',
  testMatch: PRODUCTION_SPECS,
  outputDir: '../test-results',
  webServer: workerServer({
    site: '.worker-test.local/site',
    state: '.worker-test.local/state',
    port: 4175,
    build: {},
  }),
});
