import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  isTranslated,
  type Language,
  type TranslatedLanguage,
} from '../src/languages';
import { TEXTS } from '../src/page-text';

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
const parsed = (html: string) =>
  new DOMParser().parseFromString(html, 'text/html');
/**
 * What `page` puts in itself in `language` (src/components/PageText.astro),
 * from the file it names for it.
 */
export function translatedPart(
  page: string,
  language: TranslatedLanguage,
): HTMLTemplateElement {
  const files = JSON.parse(
    parsed(readPage(page))
      .querySelector(`script[${TEXTS}]`)!
      .getAttribute(TEXTS)!,
  ) as Record<string, string>;
  const code = readPage(files[language].slice(1));
  const html = JSON.parse(
    /^document\.head\.insertAdjacentHTML\('beforeend',(".*")\)$/s.exec(
      code,
    )![1],
  ) as string;
  return parsed(html).querySelector('template')!;
}
/** `page` with the text it shows in `language`, a page of text, as src/help.ts
 * puts it there. */
export function readPageIn(page: string, language: Language): Document {
  const shown = parsed(readPage(page));
  if (isTranslated(language)) {
    const { content } = translatedPart(page, language);
    const schema = content.querySelector('script');
    if (schema)
      shown
        .querySelector('script[type="application/ld+json"]')!
        .replaceWith(schema);
    shown
      .querySelector('main')!
      .replaceChildren(content.querySelector('article')!);
  }
  return shown;
}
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
  /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|fit|gz|zip)$|^package-lock\.json$/;

/** Every text file the repository tracks, as paths like `src/seo.ts`. */
export const trackedTextFiles = (): string[] =>
  execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter((file) => file && !NOT_TEXT.test(file));
