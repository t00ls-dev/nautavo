import { isLanguage, isTranslated } from './languages.ts';

// The home page and the pages of text in the language of their address. Each
// is a whole page of its own in every language (src/pages/languages/), and the
// Worker (src/worker.ts) gives the one `?lang=` names at the page's address.
// Runtime imports keep their extension: the Worker's code loads this file.

/** The folder of those pages, which is no address: only the Worker names it. */
export const LANGUAGES_FOLDER = '/languages/';
/**
 * In the place of a language, a page whose text is there in each of them, for
 * the app of a tab opened before 2027-01, which reads `./help` without saying
 * its language. Only the pages the app shows have one.
 */
export const EVERY_LANGUAGE = 'all';

/** The file for a request to a page at `url`, or null for the page's own, in
 * the default language. */
export function languagePage(url: URL, headers: Headers): string | null {
  const asked = url.searchParams.get('lang');
  // A page this version reads from a script always names its language.
  const from =
    asked === null && headers.get('Sec-Fetch-Dest') === 'empty'
      ? EVERY_LANGUAGE
      : isLanguage(asked) && isTranslated(asked) && asked;
  // The home page is the folder's own.
  return from
    ? LANGUAGES_FOLDER + from + url.pathname.replace(/\/$/, '')
    : null;
}
