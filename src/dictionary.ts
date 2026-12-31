import {
  isTranslated,
  type Language,
  type TranslatedLanguage,
} from './languages';

// The words `translate` reads, given by who has them: the app as each language
// loads (src/app/words.ts), a page of text from the file of its text
// (src/page-text.ts), the build and the unit tests all of them (src/i18n.ts).

/** The words of a language, by their English source. */
export interface Words {
  words: Readonly<Record<string, string>>;
  patterns: readonly [RegExp, (...args: string[]) => string][];
}
const dictionaries: Partial<Record<TranslatedLanguage, Words>> = {};
export function setWords(language: TranslatedLanguage, words: Words): void {
  dictionaries[language] = words;
}
/** Whether a text can be written in `language` now. */
export const speaks = (language: Language): boolean =>
  !isTranslated(language) || language in dictionaries;

/** Translates English source text into `lang` without changing the page language. */
export function translate(value: string, lang: Language): string {
  const dictionary = isTranslated(lang) && dictionaries[lang];
  if (!dictionary) return value;
  // Runs of spaces and line breaks become one space; the no-break space
  // between a number and its unit (`withUnit`) stays.
  const normalized = value.trim().replace(/[^\S\u00a0]+/g, ' ');
  if (dictionary.words[normalized]) return dictionary.words[normalized];
  for (const [pattern, replace] of dictionary.patterns) {
    const m = normalized.match(pattern);
    if (m) return replace(...m.slice(1));
  }
  return value;
}
