import { inNav, isPage, type PageArea } from './app-nav';
import { request } from './http';
import {
  isTranslated,
  partId,
  type Language,
  type TranslatedLanguage,
} from './i18n';
import {
  askText,
  ended,
  PLACE,
  takeText,
  TEXT_TIMEOUT,
  textIn,
  TEXTS,
} from './page-text';

/** The area a link of the text of `page` goes to. Help and What's new keep
 * their place: from them, the privacy page and the terms open apart. */
export function pageOf(
  link: HTMLAnchorElement,
  page: PageArea,
): PageArea | null {
  if (!link.hasAttribute('data-page-link')) return null;
  const name = link.getAttribute('href')!.replace(/^\.\/|[?#].*$/g, '');
  return isPage(name) && (inNav(name) || !inNav(page)) ? name : null;
}
/** The pages read, each once; one that failed is read again. */
const pages = new Map<PageArea, Promise<Document>>();
function pageSource(page: PageArea): Promise<Document> {
  let source = pages.get(page);
  if (!source) {
    source = request(`./${page}`, TEXT_TIMEOUT).then(async (response) => {
      if (!response.ok) throw new Error('Page unavailable');
      return new DOMParser().parseFromString(
        await response.text(),
        'text/html',
      );
    });
    source.catch(() => pages.delete(page));
    pages.set(page, source);
  }
  return source;
}
/** Whether `page` is here or on its way, so its text in the default language
 * asks for nothing more. */
export const hasPage = (page: PageArea): boolean => pages.has(page);
/**
 * The text of `page` in `language`, read from the page itself, which has the
 * one of the default language and names the file of any other
 * (src/page-text.ts).
 */
export async function readPage(
  page: PageArea,
  language: Language,
): Promise<HTMLElement> {
  const source = await pageSource(page);
  const text = isTranslated(language)
    ? await translatedText(source, page, language)
    : source;
  const found = text.querySelector<HTMLElement>(
    `#${partId(page, language)}:not([${PLACE}])`,
  );
  if (!found) throw new Error('Page unavailable');
  const article = document.importNode(found, true);
  // The area has the title.
  article.querySelector('h1')?.remove();
  for (const other of article.querySelectorAll<HTMLAnchorElement>(
    'a[href]:not([data-section])',
  ))
    // Any other page opens apart, so the route being edited stays.
    if (!pageOf(other, page)) {
      other.target = '_blank';
      other.rel = 'noopener';
    }
  return article;
}
async function translatedText(
  source: Document,
  page: PageArea,
  language: TranslatedLanguage,
): Promise<ParentNode> {
  const files = source.querySelector(`script[${TEXTS}]`)?.getAttribute(TEXTS);
  if (files) {
    const script = askText(
      (JSON.parse(files) as Record<string, string>)[language],
    );
    await ended(script);
    script.remove();
  }
  // Without a file, the page has it still: the development server's, or one
  // published before the texts were apart.
  const text = files
    ? takeText(page, language)
    : textIn(source, page, language);
  return text?.content ?? source;
}
