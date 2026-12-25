import { inNav, isPage, type PageArea } from './app-nav';
import { request } from './http';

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
/** The text of `page`, one article for each language, read from the page. */
export async function readPage(page: PageArea): Promise<HTMLElement[]> {
  const response = await request(`./${page}`, 15_000);
  if (!response.ok) throw new Error('Page unavailable');
  const source = new DOMParser().parseFromString(
    await response.text(),
    'text/html',
  );
  const articles = [...source.querySelectorAll<HTMLElement>('main > article')];
  if (!articles.length) throw new Error('Page unavailable');
  for (const article of articles) {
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
  }
  return articles;
}
