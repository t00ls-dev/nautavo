import { areaChanges, holdPlace, showFrom, type AreaChange } from './app-areas';
import {
  PAGE_AREAS,
  inNav,
  isPage,
  opensElsewhere,
  type PageArea,
} from './app-nav';
import { byId as $ } from './dom';
import { request } from './http';
import { getLanguage, t } from './i18n';
import { waveOnce } from './navi-wave';
import { linkPages, openSection } from './page-links';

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

/**
 * Help, What's new, the privacy page and the terms as areas of the planner,
 * which stays loaded beneath them with the route being edited. Each shows the
 * text of its own page (help.html, terms.html...), read from it when first
 * shown, under that
 * page's address, so a reload, a copied address or a new tab opens the page
 * itself (src/help.ts).
 */
export function setupPages(options: {
  /** The route as its address holds it. */
  hash: () => string;
  /** What an area that could not load says. */
  offline: string;
}): void {
  const link = () => linkPages(getLanguage(), options.hash());
  areaChanges.addEventListener('change', (event) => {
    const { to } = (event as AreaChange).detail;
    if (isPage(to)) void read(to);
  });

  const reading = new Map<PageArea, Promise<void>>();
  /** Puts the page's text in its area, once; a failed read is tried again
   * when the area is next shown. */
  function read(page: PageArea): Promise<void> {
    const ready = reading.get(page);
    if (ready) return ready.then(() => showLanguage(page));
    holdPlace(page, true);
    const started = readPage(page)
      .then((articles) => {
        $(`${page}-content`).replaceChildren(...articles);
        $(`${page}-content`)
          .querySelectorAll<HTMLImageElement>('img[data-wave]')
          .forEach(waveOnce);
        holdPlace(page, false);
        showLanguage(page);
      })
      .catch(() => {
        reading.delete(page);
        holdPlace(page, false, t(options.offline));
      });
    reading.set(page, started);
    return started;
  }
  function showLanguage(page: PageArea) {
    link();
    for (const article of $(`${page}-content`).querySelectorAll<HTMLElement>(
      ':scope > article',
    ))
      article.hidden = article.id !== `${page}-${getLanguage()}`;
  }
  for (const page of PAGE_AREAS)
    $(`${page}-content`).addEventListener('click', (event) => {
      if (opensElsewhere(event) || openSection(event, getLanguage())) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>('a');
      const to = link && pageOf(link, page);
      if (!to) return;
      event.preventDefault();
      showFrom(link, to);
    });
}
