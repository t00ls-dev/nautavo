import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build, type InlineConfig } from 'vite';
import { EVERY_LANGUAGE, LANGUAGES_FOLDER } from '../src/language-pages.ts';
import { DEFAULT_LANGUAGE, translatedLanguages } from '../src/languages.ts';
import { hashed, type PageFiles } from './app-files.ts';

// What makes a page load sooner, written in the HTML Astro made: the files it
// needs named together, not found one inside the other.

/** The first script of a page, one classic file, which runs where it stands:
 * Astro makes only modules. */
export const FIRST_SCRIPTS = {
  /** The app's page loads it twice. */
  app: { name: 'app-first', source: 'src/app/first.ts' },
  /** The home page and the pages of text. */
  text: { name: 'text-first', source: 'src/text-first.ts' },
};
export async function firstScript(
  { name, source }: (typeof FIRST_SCRIPTS)[keyof typeof FIRST_SCRIPTS],
  options: Pick<InlineConfig, 'define' | 'mode'>,
): Promise<{ file: string; code: string }> {
  const made = await build({
    ...options,
    configFile: false,
    logLevel: 'warn',
    publicDir: false,
    build: {
      write: false,
      rollupOptions: {
        input: path.resolve(source),
        output: { format: 'iife', entryFileNames: hashed(name, '.js') },
      },
    },
  });
  const [{ output }] = [made].flat() as { output: { code?: string }[] }[];
  const [{ fileName: file, code }] = output as [
    { fileName: string; code: string },
  ];
  return { file, code };
}

const HOME = 'index.html';
const PLAN = 'plan.html';
const NOT_FOUND = '404.html';
/** The pages of the app's other areas (src/pages/areas/), which only
 * `_redirects` names: at the root `/saved.html` would be an address too, and
 * the files of /assets/ are kept without being asked for again. */
const AREAS = 'areas';

/** The addresses of `files`, for a script's own data. */
const addresses = (files: string[]) =>
  files.map((file) => `/${file}`).join(' ');

/** Writes in each page of `site`, a folder, the files it loads. */
export async function finishPages(
  site: string,
  files: PageFiles,
  first: string,
): Promise<void> {
  const change = async (
    page: string,
    changed: (html: string) => string | Promise<string>,
  ) => {
    const file = path.join(site, page);
    await writeFile(file, await changed(await readFile(file, 'utf8')));
  };
  const [app, ...imported] = files.app;
  /** The app's large files, in the order they end (src/app/first.ts). */
  const own = ['start', 'core', 'library'].map((name) => {
    const file = imported.find((file) =>
      file.startsWith(`assets/app-${name}-`),
    );
    if (!file) throw new Error(`The app has no file ${name}.`);
    return file;
  });
  /** A file for each language, for a script's own data. */
  const byLanguage = (files: Record<string, string>) =>
    `'${JSON.stringify(files)}'`;
  const dictionaries = byLanguage(
    Object.fromEntries(
      Object.entries(files.dictionaries).map(([language, file]) => [
        language,
        `/${file}`,
      ]),
    ),
  );
  const follows = [
    `data-app="${addresses(own)}"`,
    ...(['next', 'navigation', 'soon', 'map', 'later'] as const).map(
      (name) => `data-${name}="${addresses(files[name])}"`,
    ),
  ].join(' ');

  /**
   * A page of the app: its files, those of what follows it, for
   * src/app/first.ts to ask for in time, and its HTML in each other language in
   * a file of its own, which is sent compressed, as the pages are not
   * (`no-transform`, public/_headers), and only to who reads them.
   */
  const appPage = (page: string) =>
    change(page, async (html) => {
      const templates = [
        ...html.matchAll(/<template id="words-([\w-]+)".*?<\/template>/gs),
      ];
      const parts = html.split(`<script src="/${first}">`);
      if (
        !templates.length ||
        !html.includes(`src="/${app}"`) ||
        parts.length !== 3
      )
        throw new Error(
          `${page} is not as src/layouts/AppLayout.astro has it.`,
        );
      const words: Record<string, string> = {};
      for (const [template, language] of templates) {
        const code = `document.head.insertAdjacentHTML('beforeend',${JSON.stringify(template)})`;
        const hash = createHash('sha256')
          .update(code)
          .digest('hex')
          .slice(0, 8);
        const file = `assets/app-words-${language}-${hash}.js`;
        await writeFile(path.join(site, file), code);
        words[language] = `/${file}`;
      }
      // A page that opens on another area shows what those have, and words of
      // another language are no part of its first screen.
      const areas = files.next.filter(
        (file) => !Object.values(files.dictionaries).includes(file),
      );
      const imports = [...imported, ...(page === PLAN ? [] : areas)]
        // After the stylesheet and the first text, which they would hold back.
        .map(
          (name) =>
            `<link rel="modulepreload" href="/${name}" fetchpriority="low">`,
        )
        .join('');
      const [head, body, end] = parts;
      return [
        head,
        `<script src="/${first}" data-words=${byLanguage(words)} data-dictionaries=${dictionaries}>`,
        templates.reduce(
          (rest, [template], i) =>
            rest.replace(template, () => (i ? '' : imports)),
          body,
        ),
        `<script src="/${first}" ${follows}>`,
        end,
      ].join('');
    });
  /** A page of text: what its script imports, beside it. */
  const textPage = (page: string) =>
    change(page, (html) => {
      const [script, ...imports] =
        page === NOT_FOUND ? files.notFound : files.help;
      const tag = `<script type="module" src="/${script}"></script>`;
      if (!html.includes(tag))
        throw new Error(`${page} does not load ${script}.`);
      const preloads = imports
        .map((name) => `<link rel="modulepreload" href="/${name}">`)
        .join('');
      return html.replace(tag, () => tag + preloads);
    });

  /** A page in another language, whose links to the others lead to them in it
   * without JavaScript too. */
  const inLanguage = (page: string, language: string, pages: string[]) =>
    change(page, (html) =>
      html.replace(
        /(<a [^>]*href="\.?\/)([\w-]+)(?=["#])/g,
        (link, start: string, name: string) =>
          pages.includes(`${name}.html`)
            ? `${start}${name}?lang=${language}`
            : link,
      ),
    );

  /** A page with its text in every language, of which the default alone shows:
   * the browser may keep it for its address, and open it there on Back. */
  const everyLanguage = (page: string) =>
    change(page, (html) =>
      html.replace(/<article lang="([\w-]+)"/g, (article, language: string) =>
        language === DEFAULT_LANGUAGE ? article : `${article} hidden`,
      ),
    );

  const pagesIn = async (folder: string) =>
    (await readdir(path.join(site, folder)))
      .filter((file) => file.endsWith('.html'))
      .map((file) => path.join(folder, file));
  const main = await pagesIn('');
  for (const page of main)
    if (page !== HOME) await (page === PLAN ? appPage(page) : textPage(page));
  const areas = await pagesIn(AREAS);
  for (const page of areas) await appPage(page);
  const pages = [...main, ...areas.map((page) => path.basename(page))];
  // The home page of each language, beside the folder of its pages of text.
  for (const page of await pagesIn(LANGUAGES_FOLDER))
    await inLanguage(page, path.basename(page, '.html'), pages);
  for (const language of [...translatedLanguages, EVERY_LANGUAGE])
    for (const page of await pagesIn(path.join(LANGUAGES_FOLDER, language))) {
      await textPage(page);
      await (language === EVERY_LANGUAGE
        ? everyLanguage(page)
        : inLanguage(page, language, pages));
    }
}
