import { translate } from './dictionary';
import {
  DEFAULT_LANGUAGE,
  detectLanguage,
  isLanguage,
  isTranslated,
  languageQuery,
  ofShortCode,
  type Language,
} from './languages';
import { PREFERENCE, readPreference, writePreference } from './preferences';
import { updateSeo } from './seo';

export * from './dictionary';
export * from './languages';

// The language of the page and the way to it: everything of src/i18n.ts but
// the words themselves, by far the longest part of it.

let language: Language = DEFAULT_LANGUAGE;
export function getLanguage(): Language {
  return language;
}
/** The page's language as `Intl` takes it, for numbers and dates. */
export const locale = (): string =>
  language === 'th-TH' ? 'th-TH-u-ca-gregory' : language;

/** The language chosen in Settings. One kept by its short code, from before
 * the variants, is kept by its new one from now on. */
export function storedLanguage(): Language | undefined {
  const value = readPreference(PREFERENCE.language);
  if (value === null || isLanguage(value)) return value ?? undefined;
  const chosen = ofShortCode(value);
  if (chosen) rememberLanguage(chosen);
  return chosen;
}
export function rememberLanguage(lang: Language): void {
  writePreference(PREFERENCE.language, lang);
}
export function preferredLanguage(): Language {
  return storedLanguage() ?? detectLanguage(navigator.languages);
}
/** The language an address asks for, `?lang=` in `search`. */
export function askedLanguage(search = location.search): Language | undefined {
  const asked = new URLSearchParams(search).get('lang');
  return isLanguage(asked) ? asked : undefined;
}
/**
 * The query that keeps a page in `lang`: its own (`languageQuery`), and for
 * the default language, whose address is the bare one, its code only where
 * this device would open that in another.
 */
export function pageQuery(lang: Language): string {
  return isTranslated(lang) || preferredLanguage() === lang
    ? languageQuery(lang)
    : `?lang=${lang}`;
}
export function t(value: string): string {
  return translate(value, language);
}
/** A text whose English serves another use too, such as a title that says
 * more than the button in other languages: its key names the use, and a
 * language without it shows the text's own words. */
export function tAs(value: string, use: string): string {
  const key = `${value} (${use})`;
  const words = t(key);
  return words === key ? t(value) : words;
}
/**
 * What each language writes between a label and its value, between the items
 * of a list, at the end of a sentence and between words the code joins.
 */
const MARKS: Record<
  Language,
  { colon: string; comma: string; stop: string; space: string }
> = {
  'en-US': { colon: ': ', comma: ', ', stop: '.', space: ' ' },
  'pt-BR': { colon: ': ', comma: ', ', stop: '.', space: ' ' },
  es: { colon: ': ', comma: ', ', stop: '.', space: ' ' },
  'fr-FR': { colon: '\u00a0: ', comma: ', ', stop: '.', space: ' ' },
  'de-DE': { colon: ': ', comma: ', ', stop: '.', space: ' ' },
  'it-IT': { colon: ': ', comma: ', ', stop: '.', space: ' ' },
  'nl-NL': { colon: ': ', comma: ', ', stop: '.', space: ' ' },
  'ja-JP': { colon: '：', comma: '、', stop: '。', space: '' },
  'zh-Hans': { colon: '：', comma: '，', stop: '。', space: '' },
  'zh-Hant': { colon: '：', comma: '，', stop: '。', space: '' },
  'th-TH': { colon: ': ', comma: ', ', stop: '', space: ' ' },
  'ru-RU': { colon: ': ', comma: ', ', stop: '.', space: ' ' },
  'ko-KR': { colon: ': ', comma: ', ', stop: '.', space: ' ' },
  'id-ID': { colon: ': ', comma: ', ', stop: '.', space: ' ' },
};
/** A label and its value, both already translated, as one text. */
export const labelled = (label: string, value: string): string =>
  label + MARKS[language].colon + value;
/** A list of texts already translated. */
export const listed = (items: (string | null | undefined)[]): string =>
  items.join(MARKS[language].comma);
/** A sentence already translated, with its end. */
export const ended = (sentence: string): string =>
  sentence + MARKS[language].stop;
/** What stands between two words already translated. */
export const space = (): string => MARKS[language].space;
/**
 * A text's English source and the translation written for it: a value the
 * code sets later differs from that translation, so it becomes the new source
 * instead of being turned back into the old one.
 */
export interface Translated {
  source: string;
  words: string;
}
export function retranslate(value: string, seen?: Translated): Translated {
  const source = value === seen?.words ? seen.source : value;
  return { source, words: t(source) };
}
const texts = new WeakMap<Node, Translated>();
const attributes = new WeakMap<
  Element,
  Record<string, Translated | undefined>
>();
const OWN_LANGUAGE = 'article[lang]';
export function translateDocument(root: Document | Element = document): void {
  // An article in a language of its own (Help, What's new) is no source text.
  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    (node) =>
      node instanceof Element
        ? node.matches(OWN_LANGUAGE)
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_SKIP
        : NodeFilter.FILTER_ACCEPT,
  );
  let node: Node | null;
  while ((node = walker.nextNode())) {
    if (node.parentElement?.closest('script,style,textarea,option')) continue;
    const value = node.nodeValue!;
    const now = retranslate(value, texts.get(node));
    texts.set(node, now);
    if (value !== now.words) node.nodeValue = now.words;
  }
  root.querySelectorAll('[placeholder],[aria-label],[title]').forEach((e) => {
    if (e.closest(OWN_LANGUAGE)) return;
    const seen = attributes.get(e) ?? {};
    attributes.set(e, seen);
    for (const attr of ['placeholder', 'aria-label', 'title']) {
      const value = e.getAttribute(attr);
      if (value === null) continue;
      const now = retranslate(value, seen[attr]);
      seen[attr] = now;
      if (value !== now.words) e.setAttribute(attr, now.words);
    }
  });
}
/** The language of `t` and of the page, whose text whoever wrote it changes. */
export function speakLanguage(lang: Language): void {
  language = lang;
  document.documentElement.lang = lang;
  updateSeo(lang);
}
export function setLanguage(lang: Language): void {
  speakLanguage(lang);
  translateDocument();
}
