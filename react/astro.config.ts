import { defineConfig } from 'astro/config';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { devIcons } from '../src/dev-mode.ts';
import { dialogs, site, siteFiles, sitePages } from './html/site-pages.ts';
import { trialStorage } from './trial-storage.ts';

// The whole site with the React app (docs/TESTING.md), built by
// scripts/build-react.mjs alone, which says where. Astro makes every page and
// the files they load: no islands and no React integration.
const outDir = process.env.REACT_ENTRY;
if (!outDir) throw new Error('Build the React app with npm run build:react.');

/** To be tried by a person behind a protection of its own (docs/TESTING.md). */
const trial = process.env.REACT_TRIAL === 'on';

/** For the browser specs, which look into the map (`plannerMap`). */
const tested = process.env.REACT_TESTED === 'on';
/** With its code as it was written, for the specs that change a line of it in
 * the page (`replaceInModule` in tests/app-helpers.ts). */
const readable = process.env.REACT_READABLE === 'on';

const source = (file: string) =>
  fileURLToPath(new URL(`../${file}`, import.meta.url));

const WHOLE_PART = source('react/app/whole-part.ts');
/**
 * Astro puts in the page's head every stylesheet its script may ever load.
 * That of the map, which comes after the first frame, is given as a file to
 * ask for as the part is imported, like those of the navigation and of the
 * printed route (react/app/whole-part.ts).
 */
const mapStyle = (): Plugin => ({
  name: 'map-style',
  enforce: 'pre',
  async resolveId(id, importer, options) {
    // All of src/styles.ts comes in one file in the current build.
    if (id === './styles') return source('src/style.css');
    if (!id.endsWith('/maplibre-gl.css')) return undefined;
    const found = await this.resolve(id, importer, {
      ...options,
      skipSelf: true,
    });
    return found && `\0style:${found.id}.js`;
  },
  load: (id) =>
    id.startsWith('\0style:')
      ? `export { default as style } from '${id.slice('\0style:'.length, -'.js'.length)}?url';`
      : undefined,
});

/** The constants of the current build: the same analytics and accounts. */
const constants = site.define!;
const accounts = constants['import.meta.env.ACCOUNTS'] === 'true';

const WORDS = source('src/i18n.ts');
/** The scripts of the site's pages: the app's, the one of the pages of text
 * and the one of the page not found. */
const ENTRIES = {
  app: source('react/app/main.tsx'),
  help: source('src/help.ts'),
  notFound: source('src/not-found.ts'),
};
/**
 * Leaves the words in Portuguese to who asks for them: the pages of text, as
 * they load, and the app (react/app/words.ts). Any other module gets what
 * src/i18n.ts has besides them.
 */
const WITH_WORDS = [
  source('react/app/words.ts'),
  ENTRIES.help,
  ENTRIES.notFound,
];
const wordsApart = (): Plugin => ({
  name: 'words-apart',
  enforce: 'pre',
  applyToEnvironment: ({ name }) => name === 'client',
  async resolveId(id, importer, options) {
    if (!id.endsWith('/i18n') || WITH_WORDS.includes(importer!))
      return undefined;
    const found = await this.resolve(id, importer, {
      ...options,
      skipSelf: true,
    });
    return found?.id === WORDS ? source('src/language.ts') : undefined;
  },
});

/**
 * Lets the build leave out what the app does not use of React Router (its
 * links, forms, data loading and routes): a name for React's developer tools
 * written on a component, the call that makes one and a class of React's each
 * keep it, with all it uses. Nothing else is changed in it.
 */
const routerUsed = (): Plugin => ({
  name: 'router-used',
  applyToEnvironment: ({ name }) => name === 'client',
  transform: {
    filter: { id: /\/node_modules\/react-router\/dist\// },
    handler: (code) => ({
      code: code
        .replace(/^\w+\.displayName = "\w+";$/gm, '')
        .replace(
          /= (?=React\$1\.(?:forwardRef|memo|createContext)\()/g,
          '= /* @__PURE__ */ ',
        )
        .replace(
          /= (class extends React\$1\.Component \{.*?^\});$/gms,
          '= /* @__PURE__ */ (() => $1)();',
        ),
      map: null,
    }),
  },
});

const PRELOADS = '\0vite/preload-helper.js';
/** What the build puts around each import() that loads a file later, with the
 * files that part needs: the app's own (react/app/whole-part.ts). */
const wholeParts = (): Plugin => ({
  name: 'whole-parts',
  enforce: 'pre',
  applyToEnvironment: ({ name }) => name === 'client',
  load: (id) =>
    id === PRELOADS
      ? `export { wholePart as __vitePreload } from '${WHOLE_PART}';`
      : undefined,
});

/**
 * The parts of the app that load after it, each in one file with all that only
 * it needs: what they share would else come in some twenty, the smallest of a
 * few hundred bytes. The first that needs a module has it.
 */
const PARTS = {
  rest: [source('react/app/parts/rest.ts')],
  navigation: [source('react/app/parts/navigation-ui.ts')],
  forecast: [source('react/session/forecast.ts')],
  map: [source('react/map/maplibre-port.ts')],
  // Of the sheets of the image and of the printed route.
  picture: [source('src/share-map.ts'), source('src/share-data.ts')],
};

/** The files that pages of text load too, not only the app. */
const SHARED = ['base', 'i18n', 'site'];
/** All that load before the script of a page runs, but React's. */
const FIRST = [...SHARED, 'core', 'start'];
interface Graph {
  getModuleInfo(id: string): { importedIds: readonly string[] } | null;
}
/**
 * The file of a module that loads before the script of a page runs, by which
 * of the scripts have it: `base` with the one of the page not found, which
 * all have, `site` with the one of the pages of text, which the app has too,
 * and with the app's alone `start`, what only React's app is, and `core`, what
 * it does with the modules of src/. The words are apart (`wordsApart`).
 */
const firstFile = (id: string, graph: Graph): string | null => {
  if (id === WORDS) return 'i18n';
  const has = (entry: string) => {
    const reached = new Set([entry]);
    for (const module of reached)
      graph
        .getModuleInfo(module)
        ?.importedIds.forEach((imported) => reached.add(imported));
    return reached.has(id);
  };
  // Else the part of the app that shares it would have it, and React with it.
  if (id === ENTRIES.help || id === ENTRIES.notFound) return null;
  if (has(ENTRIES.notFound)) return 'base';
  if (has(ENTRIES.help)) return 'site';
  if (!has(ENTRIES.app)) return null;
  return /\/react\/|\/react-router\/|\/src\/(?:activity|course-export)\.ts/.test(
    id,
  )
    ? 'start'
    : 'core';
};

/** What follows the app's own files, for react/html/first.ts to ask for while
 * they come. */
const FOLLOWING = {
  dictionary: [WORDS],
  next: PARTS.rest,
  navigation: PARTS.navigation,
  soon: [...PARTS.forecast, source('src/sync.ts')],
  map: [
    // The first, by far the largest: `later` waits for it.
    '/node_modules/maplibre-gl/dist/maplibre-gl.mjs',
    ...PARTS.map,
    '/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs?url',
    'maplibre-gl.css.js',
  ],
  later: accounts ? [source('react/app/account/AccountPanel.tsx')] : [],
};
/**
 * Tells scripts/build-react.mjs, which writes it in the pages, what the app's
 * own file imports, all of which it loads before it runs, and the files of
 * FOLLOWING: Astro names none of them there.
 */
const pageFiles = (): Plugin => ({
  name: 'page-files',
  applyToEnvironment: ({ name }) => name === 'client',
  generateBundle: {
    // Once Vite has taken away the files that only named a stylesheet.
    order: 'post',
    handler(_, bundle) {
      const chunks = Object.values(bundle).filter(
        (output) => output.type === 'chunk',
      );
      /** The files of `from` and of all they import, the stylesheets they ask
       * for too, less those of `less`. */
      const whole = (from: string[], less: ReadonlySet<string> = new Set()) => {
        const found = new Set(from);
        for (const file of found) {
          const chunk = chunks.find(({ fileName }) => fileName === file);
          const assets = chunk?.viteMetadata?.importedAssets ?? new Set();
          chunk?.imports.forEach((file) => found.add(file));
          for (const asset of assets)
            if (asset.endsWith('.css')) found.add(asset);
        }
        return found.difference(less);
      };
      /** The file of a page whose script imports `entry`, and all it imports. */
      const page = (entry: string) =>
        whole(
          chunks
            .filter(
              ({ isEntry, facadeModuleId }) =>
                isEntry &&
                this.getModuleInfo(facadeModuleId!)?.importedIds.includes(
                  entry,
                ),
            )
            .map(({ fileName }) => fileName),
        );
      const app = page(ENTRIES.app);
      const named = new Set(app);
      /** Those of `modules`, less all named before them. */
      const files = (modules: string[]) => {
        const found = whole(
          modules.map((module) => {
            const chunk = chunks.find(({ moduleIds }) =>
              moduleIds.some((id) => id.endsWith(module)),
            );
            if (!chunk) throw new Error(`No file of the app has ${module}.`);
            return chunk.fileName;
          }),
          named,
        );
        found.forEach((file) => named.add(file));
        return found;
      };
      const all = {
        help: page(ENTRIES.help),
        notFound: page(ENTRIES.notFound),
        app,
        ...Object.fromEntries(
          Object.entries(FOLLOWING).map(([name, modules]) => [
            name,
            files(modules),
          ]),
        ),
      };
      this.emitFile({
        type: 'asset',
        fileName: 'page-files.json',
        source: JSON.stringify(all, (_, value: unknown) =>
          value instanceof Set ? [...(value as Set<string>)] : value,
        ),
      });
    },
  },
});

/** The preview's icons in what React draws, as the current build has them in
 * its pages (`devPage`). */
const developmentIcons = (): Plugin => ({
  name: 'development-icons',
  enforce: 'pre',
  transform: (code, id) => (id.endsWith('.tsx') ? devIcons(code) : undefined),
});

/** Names as the current build's: the same file has the same one. */
const assetFileNames = 'assets/[name]-[hash][extname]';

export default defineConfig({
  root: './react',
  srcDir: './react',
  publicDir: './public',
  outDir,
  cacheDir: `${outDir}-cache`,
  trailingSlash: 'never',
  compressHTML: true,
  devToolbar: { enabled: false },
  // Nothing inline: the security policy allows no inline script or style.
  build: { format: 'file', assets: 'assets', inlineStylesheets: 'never' },
  vite: {
    plugins: [
      mapStyle(),
      sitePages(),
      dialogs(),
      siteFiles(),
      wordsApart(),
      routerUsed(),
      pageFiles(),
      wholeParts(),
      ...(trial ? [trialStorage()] : []),
      ...(constants['import.meta.env.PREVIEW'] === 'true'
        ? [developmentIcons()]
        : []),
    ],
    define: {
      ...constants,
      'import.meta.env.TRIAL': JSON.stringify(trial),
      'import.meta.env.TESTED': JSON.stringify(tested),
      ...(trial && { 'import.meta.env.BEHIND_ACCESS': '"on"' }),
    },
    build: {
      assetsInlineLimit: 0,
      chunkSizeWarningLimit: 1200,
      ...(readable && { minify: false }),
    },
    environments: {
      client: {
        build: {
          // What a part imports is asked for ahead by react/html/first.ts, or
          // as it is imported, without Vite's own way of it in each page.
          modulePreload: false,
          rollupOptions: {
            output: {
              // By the page each is of (react/html/, react/pages/).
              entryFileNames: ({ facadeModuleId: page }) =>
                `assets/${page!.includes('/html/Page.astro') ? 'react-app' : page!.includes('/404.astro') ? 'not-found' : 'help'}-[hash].js`,
              // Apart from what the pages of text load, whatever a part is
              // called. Rolldown tells two files of one name apart by where the
              // project is, which is left out: any checkout of a commit makes
              // the same files (scripts/build-versions.mjs).
              chunkFileNames: ({ name }) =>
                `assets/${SHARED.includes(name) ? '' : 'react-'}${name.replace(/-[0-9a-f]{8}$/, '')}-[hash].js`,
              // What the app and the pages of text both have comes in files
              // of its own, kept from one to the other (`firstFile`). Of what
              // only the app has, all that loads before it runs is in two,
              // which compress better than twenty: React and the rest.
              // React's, the smaller, stays the same from one version of the
              // app to the next, and tells when to ask for what follows.
              codeSplitting: {
                groups: [
                  {
                    name: 'library',
                    test: /\/node_modules\/(?:react|react-dom|scheduler)\//,
                    priority: 30,
                  },
                  // Those that others need before them.
                  ...FIRST.map((name, index) => ({
                    name: (id: string, graph: Graph) =>
                      firstFile(id, graph) === name ? name : null,
                    tags: ['$initial'],
                    priority: 20 - index,
                  })),
                  // Each with all it needs that the ones before have not.
                  ...Object.entries(PARTS).map(([name, part], index) => ({
                    name,
                    test: (id: string) => part.includes(id),
                    priority: 7 - index,
                  })),
                ],
              },
              assetFileNames,
            },
          },
        },
      },
      // Where the pages' HTML is made, with the images it names.
      prerender: {
        build: { rollupOptions: { output: { assetFileNames } } },
      },
    },
  },
});
