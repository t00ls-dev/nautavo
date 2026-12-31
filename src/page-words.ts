import { setWords } from './dictionary';
import { byId } from './dom';
import {
  isTranslated,
  type Language,
  type TranslatedLanguage,
} from './languages';

/**
 * The few texts that the script of a page apart from the app writes, in every
 * language: the page's HTML has them (src/components/PageWords.astro), so none
 * of these pages loads the dictionary of the app, nor waits for a file.
 */
export interface PageWords {
  /** Their English source, said once. */
  sources: string[];
  /** Each, in the same order. */
  words: Record<TranslatedLanguage, string[]>;
}
export const PAGE_WORDS = 'page-words';

/** Gives `translate` what the page has for `language`. */
export function readPageWords(language: Language): void {
  if (!isTranslated(language)) return;
  const { sources, words } = JSON.parse(
    byId(PAGE_WORDS).textContent,
  ) as PageWords;
  setWords(language, {
    words: Object.fromEntries(
      sources.map((source, i) => [source, words[language][i]]),
    ),
    patterns: [],
  });
}
