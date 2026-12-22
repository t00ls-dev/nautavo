import { defineConfig } from '@playwright/test';
import regular from '../playwright.config';
import { workerServer } from './worker-server';

// The production build on the real Worker instead of Vite's preview server and
// at the same address, so the same specs run on both (docs/TESTING.md).
// Opt-in, with `npm run test:worker`; its build and the Worker's local state
// go into an ignored folder.
export default defineConfig({
  ...regular,
  testDir: '.',
  // The specs that open nothing but `previewBase`.
  testMatch: [
    'acceptance-links.spec.ts',
    'acceptance-routes.spec.ts',
    'not-found.spec.ts',
    'offline.spec.ts',
    'security-headers.spec.ts',
  ],
  outputDir: '../test-results',
  metadata: { worker: true },
  webServer: workerServer({
    site: '.worker-test.local/site',
    state: '.worker-test.local/state',
    port: 4175,
    build: {},
  }),
});
