// The three builds the browser specs run on (playwright.config.ts), each the
// site as Astro makes it, in a folder of .browser-test.local/:
//   node scripts/build-tested.mjs
// They let the specs look into the map and the app (TESTED, config/site.ts),
// so they never write dist/ and name no Wrangler profile to be published for.
import { execFileSync } from 'node:child_process';
import process from 'node:process';

// What each is for is below, not taken from Deploy's environment.
if (process.env.CLOUDFLARE_ENV)
  throw new Error('These builds are not for a profile: unset CLOUDFLARE_ENV.');

/** Cloudflare's test widget, which always passes, so My account is there. */
const ACCOUNTS = { VITE_PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA' };
const builds = {
  // Without accounts, as a copy of the project is.
  site: {},
  // Its code as it was written, for the specs that change a line of it.
  accounts: { ...ACCOUNTS, TESTED: 'readable' },
  // In the preview's own mode (src/dev-mode.ts), given an analytics key to
  // show that it leaves it out (dev-mode.spec.ts).
  development: {
    ...ACCOUNTS,
    CLOUDFLARE_ENV: 'preview',
    VITE_PUBLIC_POSTHOG_KEY: 'phc_never_in_development',
  },
};
for (const [name, env] of Object.entries(builds))
  execFileSync(
    'npx',
    ['astro', 'build', '--outDir', `.browser-test.local/${name}`],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        TESTED: 'on',
        ASTRO_TELEMETRY_DISABLED: '1',
        ...env,
      },
    },
  );
