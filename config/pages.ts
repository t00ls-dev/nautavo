import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build, type InlineConfig } from 'vite';
import { hashed, type PageFiles } from './app-files.ts';

// What makes a page load sooner, written in the HTML Astro made: the files it
// needs named together, not found one inside the other.

/** The script the app's page loads twice (src/app/first.ts), as one classic
 * file, which runs where it stands: Astro makes only modules. */
export async function firstScript(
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
        input: path.resolve('src/app/first.ts'),
        output: { format: 'iife', entryFileNames: hashed('app-first', '.js') },
      },
    },
  });
  const [{ output }] = [made].flat() as { output: { code?: string }[] }[];
  const [{ fileName: file, code }] = output as [
    { fileName: string; code: string },
  ];
  return { file, code };
}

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
  const dictionary = `data-dictionary="${addresses(files.dictionary)}"`;
  const follows = [
    dictionary,
    `data-app="${addresses(own)}"`,
    ...(['next', 'navigation', 'soon', 'map', 'later'] as const).map(
      (name) => `data-${name}="${addresses(files[name])}"`,
    ),
  ].join(' ');

  /**
   * A page of the app: its files, those of what follows it, for
   * src/app/first.ts to ask for in time, and the words in Portuguese in a file
   * of their own, which is sent compressed, as the pages are not
   * (`no-transform`, public/_headers), and only to who reads them.
   */
  const appPage = (page: string) =>
    change(page, async (html) => {
      const words = /<template id="words-pt".*?<\/template>/s.exec(html)?.[0];
      const parts = html.split(`<script src="/${first}">`);
      if (!words || !html.includes(`src="/${app}"`) || parts.length !== 3)
        throw new Error(
          `${page} is not as src/layouts/AppLayout.astro has it.`,
        );
      const code = `document.head.insertAdjacentHTML('beforeend',${JSON.stringify(words)})`;
      const hash = createHash('sha256').update(code).digest('hex').slice(0, 8);
      const file = `assets/app-words-${hash}.js`;
      await writeFile(path.join(site, file), code);
      // A page that opens on another area shows what those have.
      const imports = [...imported, ...(page === PLAN ? [] : files.next)]
        // After the stylesheet and the first text, which they would hold back.
        .map(
          (name) =>
            `<link rel="modulepreload" href="/${name}" fetchpriority="low">`,
        )
        .join('');
      const [head, body, end] = parts;
      return [
        head,
        `<script src="/${first}" data-words="/${file}" ${dictionary}>`,
        body.replace(words, () => imports),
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

  const pagesIn = async (folder: string) =>
    (await readdir(path.join(site, folder)))
      .filter((file) => file.endsWith('.html'))
      .map((file) => path.join(folder, file));
  for (const page of await pagesIn('')) {
    if (page === 'index.html') continue;
    await (page === PLAN ? appPage(page) : textPage(page));
  }
  for (const page of await pagesIn(AREAS)) await appPage(page);
}
