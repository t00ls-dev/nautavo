import { request } from './http';
import type { Language } from './languages';

// The text of a page in a language that is not the one of the HTML here, read
// from the page itself in that language (src/language-pages.ts): by a page
// opened at its bare address, which is in the default one, and by the app.

/** On what holds the place of an article in another language. */
export const PLACE = 'data-place';
/** How long a page may take, in milliseconds. */
export const TEXT_TIMEOUT = 15_000;

declare global {
  interface Window {
    /** The page in the language it is to show, asked for by its first script
     * (src/text-first.ts); null if it could not load. */
    pageText?: Promise<Document | null>;
  }
}

/** The page at `path` in `language`, which its address always names, the
 * default one too (`languagePage`). */
export async function readText(
  path: string,
  language: Language,
): Promise<Document> {
  const response = await request(`${path}?lang=${language}`, TEXT_TIMEOUT);
  if (!response.ok) throw new Error('Page unavailable');
  return new DOMParser().parseFromString(await response.text(), 'text/html');
}

/** What a page says of itself in its head, all in its language. */
const HEAD =
  'head > :is(title, meta[name="description"], meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"], script[type="application/ld+json"])';

/**
 * Puts in this page the one its first script asked for, if it came: `parts`, a
 * selector of what it has of the text, and its head. Then shows it.
 */
export async function takeText(parts: string): Promise<void> {
  const text = window.pageText;
  delete window.pageText;
  const page = await text;
  if (page) {
    document.documentElement.lang = page.documentElement.lang;
    for (const selector of [HEAD, parts]) {
      const own = page.querySelectorAll(selector);
      document
        .querySelectorAll(selector)
        .forEach((part, index) => part.replaceWith(own[index]));
    }
  }
  showText();
}

/** Shows the page, which waited for its text since src/text-first.ts. */
export const showText = (): void =>
  document.documentElement.removeAttribute('data-text');
