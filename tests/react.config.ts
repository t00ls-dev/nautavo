import { defineConfig } from '@playwright/test';
import worker from './worker.config';
import { workerServer } from './worker-server';

// The app of react/ (docs/TESTING.md) on the real Worker, by the specs of the
// current app, at the addresses they open. Opt-in, with
// `npm run test:react`, which builds it first.

/** The three builds, as the current app's own: without accounts at the address
 * of its production build, with them at that of its development server, and in
 * the preview's mode. */
const sites = [
  { site: '.react-test.local/site', port: 4175 },
  { site: '.react-test.local/accounts', port: 5173 },
  { site: '.react-test.local/development', port: 4176 },
];

export default defineConfig({
  ...worker,
  metadata: { ...worker.metadata, react: true },
  projects: [
    {
      // What a person keeps from one frontend to the next, and the first HTML.
      name: 'acceptance',
      testMatch: [
        ...(worker.testMatch as string[]),
        'react-areas.spec.ts',
        'react-first.spec.ts',
        'react-import.spec.ts',
        'react-plan.spec.ts',
      ],
    },
    {
      // Every other spec of the current app, as it is.
      name: 'app',
      testMatch: '*.spec.ts',
      testIgnore: [...(worker.testMatch as string[]), 'react-*.spec.ts'],
    },
  ],
  webServer: sites.map(({ site, port }) =>
    workerServer({ site, state: `.react-test.local/state-${port}`, port }),
  ),
});
