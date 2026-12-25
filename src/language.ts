import { updateSeo } from './seo';
import { PREFERENCE, readPreference, writePreference } from './preferences';
/**
 * The language of the page and the way to it: everything of src/i18n.ts, which
 * is what the rest of the code imports, but the words themselves. They are by
 * far the longest part of it, and only Portuguese needs them.
 */
export type Language = 'en' | 'pt';
let language: Language = 'en';
/** What `translate` reads: the words of src/i18n.ts, which says them here. */
export interface Words {
  words: Readonly<Record<string, string>>;
  patterns: readonly [RegExp, (...args: string[]) => string][];
}
let portuguese: Words = { words: {}, patterns: [] };
export function setWords(given: Words): void {
  portuguese = given;
}
export function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'pt';
}
export function getLanguage(): Language {
  return language;
}
export function detectLanguage(
  langs: readonly string[] = navigator.languages,
): Language {
  for (const lang of langs) {
    const prefix = lang.toLowerCase().split('-')[0];
    if (isLanguage(prefix)) return prefix;
  }
  return 'en';
}
export function storedLanguage(): Language | undefined {
  const value = readPreference(PREFERENCE.language);
  return isLanguage(value) ? value : undefined;
}
export function rememberLanguage(lang: Language): void {
  if (!isLanguage(lang)) return;
  writePreference(PREFERENCE.language, lang);
}
export function preferredLanguage(): Language {
  return storedLanguage() ?? detectLanguage();
}
/**
 * The query that keeps a page in `lang`: `?lang=pt` for Portuguese and, for
 * English, nothing (the canonical bare URL) unless this device would open the
 * bare URL in Portuguese.
 */
export function pageQuery(lang: Language): string {
  if (lang === 'pt') return '?lang=pt';
  return preferredLanguage() === 'en' ? '' : '?lang=en';
}
export function t(value: string): string {
  return translate(value, language);
}
/** Translates English source text into `lang` without changing the page language. */
export function translate(value: string, lang: Language): string {
  if (lang === 'en') return value;
  // Runs of spaces and line breaks become one space; the no-break space
  // between a number and its unit (`withUnit`) stays.
  const normalized = value.trim().replace(/[^\S\u00a0]+/g, ' ');
  if (portuguese.words[normalized]) return portuguese.words[normalized];
  for (const [pattern, replace] of portuguese.patterns) {
    const m = normalized.match(pattern);
    if (m) return replace(...m.slice(1));
  }
  return value;
}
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
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  updateSeo(lang);
}
export function setLanguage(lang: Language): void {
  speakLanguage(lang);
  translateDocument();
}
export function observeTranslations(): void {
  let pending = false;
  new MutationObserver(() => {
    if (pending) return;
    pending = true;
    queueMicrotask(() => {
      pending = false;
      translateDocument();
    });
  }).observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['placeholder', 'aria-label', 'title'],
  });
}
