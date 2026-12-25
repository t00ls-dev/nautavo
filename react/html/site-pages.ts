import { readFileSync } from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import type { Plugin } from 'vite';
import { BRAND_PATH, brandFiles } from '../../src/brand-assets.ts';
import current, { BUILD_INPUT } from '../../vite.config.ts';
import { elementOf } from './parts-of.ts';

// The site's pages, each written once, in the .html files of the root, which
// the current build publishes as they are and Astro builds its own from: the
// ones of text with their own words, and the app's (react/html/Page.astro)
// with their metadata and what modules of src/ draw in.

/** The current build's configuration: what it says of the visit (its
 * analytics and accounts) and does to a page's source, the same here. */
export const site = current({ command: 'build', mode: 'production' });
const plugins = (site.plugins as Plugin[]).filter(
  ({ apply }) => typeof apply !== 'function',
);

/** The site's own files besides its pages, as the current build writes them:
 * those of public/ it changes, the manifest with the brand's icons, and the
 * retired service worker at its address. */
export const siteFiles = (): Plugin[] => [
  ...plugins
    .filter(({ name }) => name === 'public-rewrites' || name === 'brand-assets')
    .map((plugin) => {
      const configured = plugin.configResolved as (config: object) => void;
      return {
        ...plugin,
        applyToEnvironment: ({ name }: { name: string }) => name === 'client',
        // They read from the folder of the site, not of Astro's pages.
        configResolved: () => configured({ root: path.resolve('.') }),
      };
    }),
  {
    name: 'retired-worker',
    applyToEnvironment: ({ name }) => name === 'client',
    buildStart() {
      this.emitFile({
        type: 'chunk',
        id: path.resolve(BUILD_INPUT.sw),
        fileName: 'sw.js',
      });
    },
  },
];

/** The source of `file`, a page, as the current build changes it: its
 * navigation, the site's address and the stamp of its security headers. */
async function sourcePage(file: string): Promise<string> {
  let html = readFileSync(file, 'utf8');
  const hooks = plugins.flatMap(({ transformIndexHtml: hook }) =>
    !hook
      ? []
      : typeof hook === 'function'
        ? { order: undefined, handler: hook }
        : hook,
  );
  // As Vite runs them: those before its own work on a page, then the others.
  for (const { handler } of [
    ...hooks.filter(({ order }) => order === 'pre'),
    ...hooks.filter(({ order }) => order !== 'pre'),
  ]) {
    const made = await (handler as (html: string) => string | Promise<string>)(
      html,
    );
    if (typeof made !== 'string')
      throw new Error(`${file} takes tags from a plugin, not made here.`);
    html = made;
  }
  return html;
}

const PAGES = 'virtual:site-pages';
/** Each page of the site by its public name, as `virtual:site-pages`, with the
 * brand's images at their built addresses. */
export const sitePages = (): Plugin => ({
  name: 'site-pages',
  resolveId: (id) => (id === PAGES ? `\0${PAGES}` : undefined),
  async load(id) {
    if (id !== `\0${PAGES}`) return undefined;
    const files = Object.values(BUILD_INPUT).filter((file) =>
      file.endsWith('.html'),
    );
    files.forEach((file) => this.addWatchFile(file));
    const pages = Object.fromEntries<string>(
      await Promise.all(
        files.map(async (file): Promise<[string, string]> => [
          file.slice(0, -'.html'.length),
          await sourcePage(file),
        ]),
      ),
    );
    const brand = [...new Set(Object.values(pages).flatMap(brandFiles))];
    return [
      `import { hashedBrandUrls } from '${path.resolve('src/brand-assets.ts')}';`,
      ...brand.map(
        (file, i) =>
          `import brand${i} from '${path.resolve(BRAND_PATH.slice(1), file)}?url';`,
      ),
      `const built = new Map([${brand.map((file, i) => `['${file}', brand${i}]`).join()}]);`,
      `const pages = ${JSON.stringify(pages)};`,
      `export default Object.fromEntries(Object.entries(pages).map(([name, html]) => [name, hashedBrandUrls(html, built)]));`,
    ].join('\n');
  },
});

/**
 * What the modules of src/ draw in beside React's page (translate.ts), their
 * dialogs and the printed route, each with the part of the app that needs it:
 * nothing of them shows in the page as it opens.
 */
const DIALOGS = {
  areas: ['#nav-notice', '#nav-screen', '#favorite-dialog'],
  navigation: ['#nav-resume-notice'],
  image: ['#share-image-dialog'],
  print: ['#print-dialog', '#print-document'],
};
const DIALOGS_OF = 'virtual:dialogs/';
/** Their HTML, as `virtual:dialogs/<part>`, for react/app/dialogs.ts to put in
 * the page. */
export const dialogs = (): Plugin => ({
  name: 'dialogs',
  resolveId: (id) => (id.startsWith(DIALOGS_OF) ? `\0${id}` : undefined),
  async load(id) {
    if (!id.startsWith(`\0${DIALOGS_OF}`)) return undefined;
    const part = id.slice(DIALOGS_OF.length + 1) as keyof typeof DIALOGS;
    const { document } = new JSDOM(await sourcePage('plan.html')).window;
    const html = DIALOGS[part].map((dialog) => elementOf(document, dialog));
    return `export default ${JSON.stringify(html.join(''))};`;
  },
});
