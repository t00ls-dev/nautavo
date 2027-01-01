import { inNav, isPage, type PageArea } from './app-nav';
import { DEFAULT_LANGUAGE, partId, type Language } from './i18n';
import { PLACE, readText } from './page-text';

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
/** The pages read, each once in each language; one that failed is read
 * again. */
const pages = new Map<string, Promise<Document>>();
function pageSource(page: PageArea, language: Language): Promise<Document> {
  const name = partId(page, language);
  let source = pages.get(name);
  if (!source) {
    source = readText(`./${page}`, language);
    source.catch(() => pages.delete(name));
    pages.set(name, source);
  }
  return source;
}
/** Whether `page` is here in `language`, or on its way. */
export const hasPage = (page: PageArea, language: Language): boolean =>
  pages.has(partId(page, language));
/**
 * The text of `page` in `language`, read from the page itself in it. A version
 * of the site without that one gives the default, as its `lang` says.
 */
export async function readPage(
  page: PageArea,
  language: Language,
): Promise<HTMLElement> {
  const source = await pageSource(page, language);
  for (const own of new Set<Language>([language, DEFAULT_LANGUAGE])) {
    const found = source.querySelector<HTMLElement>(
      `main > #${partId(page, own)}:not([${PLACE}])`,
    );
    if (!found) continue;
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
  throw new Error('Page unavailable');
}
