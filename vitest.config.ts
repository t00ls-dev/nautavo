import { defineConfig } from 'vitest/config';
import { siteProfile } from './config/profile.ts';

/** The unit tests that read the site's pages as Astro makes them, built
 * before they run (tests/built-pages.ts). */
const PAGES = [
  'analytics',
  'changelog',
  'dev-mode',
  'help',
  'i18n',
  'language-pages',
  'languages',
  'public-text',
  'security-headers',
  'seo',
].map((name) => `tests/${name}.test.ts`);
const ALL = 'tests/**/*.test.ts';

export default defineConfig(async () => ({
  define: (await siteProfile(false)).constants,
  test: {
    environment: 'jsdom',
    projects: [
      {
        extends: true as const,
        test: { name: 'modules', include: [ALL], exclude: PAGES },
      },
      {
        extends: true as const,
        test: {
          name: 'pages',
          include: PAGES,
          globalSetup: 'tests/built-pages.ts',
        },
      },
    ],
  },
}));
