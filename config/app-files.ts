import path from 'node:path';
import type { EnvironmentOptions, Plugin } from 'vite';
import {
  KEPT_AHEAD,
  translatedLanguages,
  type TranslatedLanguage,
} from '../src/languages.ts';

// The files the site's pages load: which modules each has, their names and the
// order in which the app's page asks for them (docs/ARCHITECTURE.md, The
// app's files).

const source = (file: string) => path.resolve('src', file);

const WHOLE_PART = source('app/whole-part.ts');
/**
 * Astro puts in the page's head every stylesheet its script may ever load.
 * That of the map, which comes after the first frame, is given as a file to
 * ask for as the part is imported, like those of the navigation and of the
 * printed route (src/app/whole-part.ts).
 */
const mapStyle = (): Plugin => ({
  name: 'map-style',
  enforce: 'pre',
  async resolveId(id, importer, options) {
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

const I18N = source('i18n.ts');
/** The scripts of the site's pages: the app's, the one of the pages of text
 * and the one of the page not found. */
const ENTRIES = {
  app: source('app/main.tsx'),
  help: source('help.ts'),
  notFound: source('not-found.ts'),
};
/** The words of the app in `language`. */
const wordsOf = (language: TranslatedLanguage) =>
  source(`translations/${language}/app.ts`);
/**
 * Leaves the words of every language out of what a page loads: src/i18n.ts is
 * there all it has besides them. The app brings those of one language at a
 * time (src/app/words.ts); the other pages are written in their language.
 */
const wordsApart = (): Plugin => ({
  name: 'words-apart',
  enforce: 'pre',
  applyToEnvironment: ({ name }) => name === 'client',
  async resolveId(id, importer, options) {
    if (!id.endsWith('/i18n')) return undefined;
    const found = await this.resolve(id, importer, {
      ...options,
      skipSelf: true,
    });
    return found?.id === I18N ? source('language.ts') : undefined;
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
 * files that part needs: the app's own (src/app/whole-part.ts). */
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
  ...Object.fromEntries(
    translatedLanguages.map((language) => [
      `i18n-${language}`,
      [wordsOf(language)],
    ]),
  ),
  rest: [source('app/parts/rest.ts')],
  navigation: [source('app/parts/navigation-ui.ts')],
  forecast: [source('session/forecast.ts')],
  map: [source('map/maplibre-port.ts')],
  // Of the sheets of the image and of the printed route.
  picture: [source('share-map.ts'), source('share-data.ts')],
};

/** The files that pages of text load too, not only the app. */
const SHARED = ['base', 'site'];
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
 * it does with the modules of src/.
 */
const firstFile = (id: string, graph: Graph): string | null => {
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
  return /\/src\/(?:app|session|map)\/|\/react-router\/|\/src\/(?:activity|course-export)\.ts/.test(
    id,
  )
    ? 'start'
    : 'core';
};

/** What follows the app's own files, for src/app/first.ts to ask for while
 * they come. */
const following = (accounts: boolean) => ({
  next: [...KEPT_AHEAD.map(wordsOf), ...PARTS.rest],
  navigation: PARTS.navigation,
  soon: [...PARTS.forecast, source('sync.ts')],
  map: [
    // The first, by far the largest: `later` waits for it.
    '/node_modules/maplibre-gl/dist/maplibre-gl.mjs',
    ...PARTS.map,
    '/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs?url',
    'maplibre-gl.css.js',
  ],
  later: accounts ? [source('app/account/AccountPanel.tsx')] : [],
});
/** The files each page loads, and those that follow the app's own, by what
 * they are for: addresses less their first slash. */
export type PageFiles = Record<
  'help' | 'notFound' | 'app' | keyof ReturnType<typeof following>,
  string[]
> & {
  /** The words of the app in each language. */
  dictionaries: Record<TranslatedLanguage, string>;
};
/**
 * Tells `found` what the script of each page imports, all of which it loads
 * before it runs, and the files of `following`, for config/pages.ts to write
 * in the pages: Astro names none of them there.
 */
const pageFiles = (
  accounts: boolean,
  found: (files: PageFiles) => void,
): Plugin => ({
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
        const all = new Set(from);
        for (const file of all) {
          const chunk = chunks.find(({ fileName }) => fileName === file);
          const assets = chunk?.viteMetadata?.importedAssets ?? new Set();
          chunk?.imports.forEach((file) => all.add(file));
          for (const asset of assets)
            if (asset.endsWith('.css')) all.add(asset);
        }
        return new Set([...all].filter((file) => !less.has(file)));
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
      const fileOf = (module: string) => {
        const chunk = chunks.find(({ moduleIds }) =>
          moduleIds.some((id) => id.endsWith(module)),
        );
        if (!chunk) throw new Error(`No file of the app has ${module}.`);
        return chunk.fileName;
      };
      /** Those of `modules`, less all named before them. */
      const files = (modules: string[]) => {
        const those = whole(modules.map(fileOf), named);
        those.forEach((file) => named.add(file));
        return those;
      };
      found({
        help: [...page(ENTRIES.help)],
        notFound: [...page(ENTRIES.notFound)],
        app: [...app],
        dictionaries: Object.fromEntries(
          translatedLanguages.map((language) => [
            language,
            fileOf(wordsOf(language)),
          ]),
        ) as PageFiles['dictionaries'],
        ...(Object.fromEntries(
          Object.entries(following(accounts)).map(([name, modules]) => [
            name,
            [...files(modules)],
          ]),
        ) as Omit<PageFiles, 'help' | 'notFound' | 'app' | 'dictionaries'>),
      });
    },
  },
});

/** The plugins that make those files so. */
export const appFiles = (
  accounts: boolean,
  found: (files: PageFiles) => void,
): Plugin[] => [
  mapStyle(),
  wordsApart(),
  routerUsed(),
  pageFiles(accounts, found),
  wholeParts(),
];

/** Every file is named by a hash of its contents: any checkout of a commit
 * makes the same ones (scripts/build-versions.mjs). */
export const hashed = (name: string, extension: string): string =>
  `assets/${name}-[hash]${extension}`;
const assetFileNames = hashed('[name]', '[extname]');

/** How they are split and named, in the browser's build and in the one that
 * makes the pages' HTML, with the images it names. */
export const environments: Record<string, EnvironmentOptions> = {
  client: {
    build: {
      // What a part imports is asked for ahead by src/app/first.ts, or as it
      // is imported, without Vite's own way of it in each page.
      modulePreload: false,
      rollupOptions: {
        output: {
          // By the page each is of (src/layouts/, src/pages/).
          entryFileNames: ({ facadeModuleId: page }) =>
            hashed(
              page!.includes('/AppLayout.astro')
                ? 'app-main'
                : page!.includes('/404.astro')
                  ? 'not-found'
                  : page!.includes('/index.astro')
                    ? 'home'
                    : 'help',
              '.js',
            ),
          // Apart from what the pages of text load, whatever a part is called.
          // Rolldown tells two files of one name apart by where the project
          // is, which is left out.
          chunkFileNames: ({ name }) =>
            hashed(
              `${SHARED.includes(name) ? '' : 'app-'}${name.replace(/-[0-9a-f]{8}$/, '')}`,
              '.js',
            ),
          // What the app and the pages of text both have comes in files of its
          // own, kept from one to the other (`firstFile`). Of what only the
          // app has, all that loads before it runs is in two, which compress
          // better than twenty: React and the rest. React's, the smaller,
          // stays the same from one version of the app to the next, and tells
          // when to ask for what follows.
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
                tags: ['$initial' as const],
                priority: 20 - index,
              })),
              // Each with all it needs that the ones before have not.
              // Counted down to 1, however many languages there are: a
              // priority below zero puts its file before every other.
              ...Object.entries(PARTS).map(([name, part], index, all) => ({
                name,
                test: (id: string) => part.includes(id),
                priority: all.length - index,
              })),
            ],
          },
          assetFileNames,
        },
      },
    },
  },
  prerender: { build: { rollupOptions: { output: { assetFileNames } } } },
};
