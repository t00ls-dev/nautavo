import { execFileSync } from 'node:child_process';
import process from 'node:process';
import { BUILT, repoPath, type Built } from './repo-files';

/**
 * Builds the site, and the preview's own version of it (src/dev-mode.ts), for
 * the unit tests that read its pages (`readPage`), once before all of them
 * (vitest.config.ts), whatever the environment they run in.
 */
export default function buildPages(): void {
  const profiles: Record<Built, Record<string, string>> = {
    site: {},
    preview: { CLOUDFLARE_ENV: 'preview' },
  };
  for (const [name, profile] of Object.entries(profiles))
    execFileSync('npx', ['astro', 'build', '--outDir', `${BUILT}/${name}`], {
      cwd: repoPath('.'),
      stdio: ['ignore', 'ignore', 'inherit'],
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        ASTRO_TELEMETRY_DISABLED: '1',
        ...profile,
      },
    });
}
