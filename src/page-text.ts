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

/** Asks for the file `src`, which puts its template in the page's head. */
export function askText(src: string): HTMLScriptElement {
  const script = document.createElement('script');
  script.src = src;
  // One that failed is not there to be waited for.
  script.addEventListener('error', () => script.remove());
  document.head.append(script);
  return script;
}

/** The template of `page` in `language` in `root`, taken out of it. */
export function takeText(
  page: SeoPage,
  language: TranslatedLanguage,
  root: Document = document,
): HTMLTemplateElement | null {
  const template = root.getElementById(textId(page, language));
  template?.remove();
  return template as HTMLTemplateElement | null;
}

/** Resolves once `script` ran, or failed. */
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
