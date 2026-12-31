import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { appFiles, environments, type PageFiles } from './app-files.ts';
import { DEV_SCRIPTS, developmentServer, simulation } from './dev-server.ts';
import { finishPages, FIRST_SCRIPTS, firstScript } from './pages.ts';
import { siteProfile } from './profile.ts';
import {
  developmentIcons,
  manifest,
  publicFiles,
  retiredWorker,
} from './site-files.ts';

/**
 * How Astro makes this site: what a build is for (config/profile.ts), the
 * files it writes beside the pages (config/site-files.ts), those the pages load
 * (config/app-files.ts) and what the pages say of them (config/pages.ts).
 *
 * TESTED makes a build for the browser specs (scripts/build-tested.mjs), which
 * look into the map and the app: `on`, or `readable` with the code as it was
 * written, for the specs that change a line of it (`replaceInApp` in
 * tests/app-helpers.ts). It never writes where the site's own build goes.
 */
export function site(): AstroIntegration {
  const { TESTED: tested } = process.env;
  let files: PageFiles;
  type Script = Awaited<ReturnType<typeof firstScript>>;
  let first: Record<keyof typeof FIRST_SCRIPTS, Script> | null = null;
  return {
    name: 'nautavo-site',
    hooks: {
      'astro:config:setup': async ({ command, updateConfig }) => {
        const built = command === 'build';
        const profile = await siteProfile(built);
        const define = {
          ...profile.constants,
          'import.meta.env.TESTED': JSON.stringify(!!tested),
        };
        if (built)
          first = {
            app: await firstScript(FIRST_SCRIPTS.app, { define }),
            text: await firstScript(FIRST_SCRIPTS.text, { define }),
          };
        updateConfig({
          vite: {
            define: {
              ...define,
              'import.meta.env.FIRST_SCRIPT': JSON.stringify(
                first ? `/${first.app.file}` : DEV_SCRIPTS.app,
              ),
              'import.meta.env.TEXT_SCRIPT': JSON.stringify(
                first ? `/${first.text.file}` : DEV_SCRIPTS.text,
              ),
            },
            plugins: [
              ...(profile.development ? [developmentIcons()] : []),
              simulation(),
              ...(built
                ? [
                    ...appFiles(profile.accounts, (found) => (files = found)),
                    publicFiles(profile, !!tested),
                    manifest(profile),
                    retiredWorker(),
                  ]
                : [developmentServer(profile, define)]),
            ],
            build: {
              // Brand files keep their own hashed URLs, and the security policy
              // allows no inline script or style.
              assetsInlineLimit: 0,
              // MapLibre GL JS (about 1,105 kB minified, 300 kB gzipped) is one
              // file (src/maplibre-loader.ts), loaded after the page's first
              // painted frame; the default 500 kB limit warned about it on
              // every build. The app's own files stay far below this, so a new
              // warning still means one worth reviewing.
              chunkSizeWarningLimit: 1200,
              ...(tested === 'readable' && { minify: false as const }),
            },
            ...(built && { environments }),
          },
        });
      },
      'astro:config:done': ({ config }) => {
        const out = path.relative('.', fileURLToPath(config.outDir));
        if (tested && !out.split(path.sep)[0].endsWith('.local'))
          throw new Error(
            `A build for the browser specs goes to an ignored *.local/ folder, not to ${out}.`,
          );
      },
      'astro:build:done': async ({ dir }) => {
        const folder = fileURLToPath(dir);
        const { app, text } = first!;
        for (const { file, code } of [app, text])
          await writeFile(path.join(folder, file), code);
        await finishPages(folder, files, { app: app.file, text: text.file });
      },
    },
  };
}
