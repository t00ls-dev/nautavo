import { setWords } from './dictionary';
import {
  DEFAULT_LANGUAGE,
  isTranslated,
  type Language,
  type TranslatedLanguage,
} from './languages';
import type { SeoPage } from './seo';

// The text of a page apart from the app in a language that is not the one of
// its HTML: a <template> (src/components/PageText.astro) that the build leaves
// in a file of its own (config/pages.ts), so a page brings one language alone.
// The development server keeps them in the page.

/** The id of the template of `page` in `language`. */
export const textId = (page: SeoPage, language: TranslatedLanguage) =>
  `text-${page}-${language}`;
/** What the page's first script (src/text-first.ts) has the files in, by
 * language: `data-texts`. */
export const TEXTS = 'data-texts';
/** The id of the script that brings the page's own. */
export const TEXT_SCRIPT = 'page-text';
/** On what holds the place of an article whose text is in its file. */
export const PLACE = 'data-place';

/** How long a file may take, in milliseconds, as the page itself in the app
 * (src/app-pages.ts). */
export const TEXT_TIMEOUT = 15_000;

/** Asks for the file `src`, which puts its template in the page's head. One
 * that takes too long ends as one that failed, with an `error`. */
export function askText(src: string): HTMLScriptElement {
  const script = document.createElement('script');
  script.src = src;
  const late = setTimeout(
    () => script.dispatchEvent(new Event('error')),
    TEXT_TIMEOUT,
  );
  script.addEventListener('load', () => clearTimeout(late));
  script.addEventListener('error', () => {
    clearTimeout(late);
    // It is not there to be waited for.
    script.remove();
  });
  document.head.append(script);
  return script;
}

/** The template of `page` in `language` in `root`. */
export const textIn = (
  root: Document,
  page: SeoPage,
  language: TranslatedLanguage,
): HTMLTemplateElement | null =>
  root.querySelector<HTMLTemplateElement>(`#${textId(page, language)}`);

/** The one its file put in this document, taken out of it. */
export function takeText(
  page: SeoPage,
  language: TranslatedLanguage,
): HTMLTemplateElement | null {
  const template = textIn(document, page, language);
  template?.remove();
  return template;
}

/** Resolves once `script`, of `askText`, ran, failed or took too long. */
export const ended = (script: HTMLScriptElement): Promise<void> =>
  new Promise((resolve) => {
    for (const end of ['load', 'error'])
      script.addEventListener(end, () => resolve(), { once: true });
  });

/**
 * Brings the text of the page open, `page`, in `language` and gives
 * `translate` its words. Resolves to the language the page can show: without
 * its file, the one of its HTML.
 */
export async function pageText(
  page: SeoPage,
  language: Language,
): Promise<{ shown: Language; content?: DocumentFragment }> {
  if (!isTranslated(language)) return { shown: language };
  let template = takeText(page, language);
  const script = document.querySelector<HTMLScriptElement>(`#${TEXT_SCRIPT}`);
  if (!template && script) {
    await ended(script);
    template = takeText(page, language);
  }
  if (!template) return { shown: DEFAULT_LANGUAGE };
  setWords(language, {
    words: JSON.parse(template.dataset.words!) as Record<string, string>,
    patterns: [],
  });
  return { shown: language, content: template.content };
}

/** Shows the page, which waited for its text since src/text-first.ts. */
export const showText = (): void =>
  document.documentElement.removeAttribute('data-text');
