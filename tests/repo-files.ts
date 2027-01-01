import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LANGUAGES_FOLDER } from '../src/language-pages';
import { isTranslated, type Language } from '../src/languages';

// Repository files read by unit tests, by their path from the repository root.

const ROOT = resolve(__dirname, '..');

/** The absolute path of a repository file or folder, such as `docs`. */
export const repoPath = (path: string): string => resolve(ROOT, path);

/** The text of a repository file, such as `src/seo.ts`. */
export const readRepoFile = (path: string): string =>
  readFileSync(resolve(ROOT, path), 'utf8');

/** The builds the unit tests read pages of (tests/built-pages.ts). */
export type Built = 'site' | 'preview';
/** Their folder. */
export const BUILT = '.unit-test.local';
/** A page as the build has it, such as `plan.html`. */
export const readPage = (page: string, built: Built = 'site'): string =>
  readRepoFile(`${BUILT}/${built}/${page}`);
/** The file of `page` in `language` (src/language-pages.ts). */
export const pageFile = (page: string, language: Language): string =>
  isTranslated(language)
    ? `${LANGUAGES_FOLDER.slice(1)}${language}/${page}`.replace(
        '/index.html',
        '.html',
      )
    : page;
/** `page`, the home page or one of text, as it is in `language`. */
export const readPageIn = (page: string, language: Language): Document =>
  new DOMParser().parseFromString(
    readPage(pageFile(page, language)),
    'text/html',
  );
/** Every page of the site, but those of the app's areas beside Plan, which
 * have no address of their own name (public/_redirects). */
export const builtPages = (): string[] =>
  readdirSync(resolve(ROOT, BUILT, 'site')).filter((file) =>
    file.endsWith('.html'),
  );

/** The application's TypeScript sources, as paths like `src/seo.ts`. */
export const sourceFiles = (): string[] =>
  readdirSync(resolve(ROOT, 'src'), { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => `src/${file}`)
    .sort();

/** Binary and generated files, never read as text. */
const NOT_TEXT =
  /\.(png|jpe?g|gif|webp|avif|ico|woff2?|ttf|fit|gz|zip)$|^package-lock\.json$/;

/** Every text file the repository tracks, as paths like `src/seo.ts`. */
export const trackedTextFiles = (): string[] =>
  execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter((file) => file && !NOT_TEXT.test(file));
