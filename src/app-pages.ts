import { trackPage } from './analytics';
import {
  areaChanges,
  currentArea,
  holdPlace,
  rememberArea,
  showArea,
  type AreaChange,
} from './app-areas';
import { isPage, opensElsewhere, type Area, type PageArea } from './app-nav';
import { byId as $ } from './dom';
import { request } from './http';
import { getLanguage, t } from './i18n';
import { waveOnce } from './navi-wave';
import { linkPages, openSection } from './page-links';
import { updateSeo } from './seo';

/**
 * Help and What's new as areas of the planner, which stays loaded beneath
 * them with the route being edited. Each shows the text of its own page
 * (help.html, changelog.html), read from it when first shown, under that
 * page's address, so a reload, a copied address or a new tab opens the page
 * itself (src/help.ts). They take one entry of the browser's history between
 * them: Back, or another area in the navigation, leaves it, and the planner
 * goes on exactly as it was.
 */
export function setupPages(options: {
  /** The route as its address holds it. */
  hash: () => string;
  /** Writes the planner's own address again, the route as it is now. */
  restoreAddress: () => void;
  /** What an area that could not load says. */
  offline: string;
}): void {
  /** The area Help or What's new was opened from. */
  let before: Area = 'plan';
  /** The history moves on its own (Back, Forward), not the navigation. */
  let moving = false;
  /** Their entry is being left, until the browser says it was. */
  let leaving = false;

  const link = () => linkPages(getLanguage(), options.hash());
  const enter = (page: PageArea, add: boolean) => {
    const state = { page };
    const address = $<HTMLAnchorElement>(`nav-${page}`).href;
    if (add) history.pushState(state, '', address);
    else history.replaceState(state, '', address);
    trackPage();
  };
  areaChanges.addEventListener('change', (event) => {
    const { from, to } = (event as AreaChange).detail;
    if (isPage(to)) {
      if (!isPage(from)) before = from;
      link();
      // While the entry is being left, it is taken again once it was.
      if (!moving && !leaving) enter(to, !isPage(from));
      updateSeo(getLanguage(), to);
      void read(to);
    } else if (isPage(from)) {
      updateSeo(getLanguage());
      if (!moving && !leaving) {
        leaving = true;
        history.back();
      }
    }
  });
  addEventListener('popstate', (event) => {
    const page = (event.state as { page?: unknown } | null)?.page;
    const shown = currentArea();
    if (leaving) {
      leaving = false;
      rememberArea(isPage(shown) ? before : shown);
      options.restoreAddress();
      if (isPage(shown)) enter(shown, true);
      return;
    }
    if (!isPage(page) && !isPage(shown)) return;
    moving = true;
    showArea(isPage(page) ? page : before);
    moving = false;
    options.restoreAddress();
  });

  const reading = new Map<PageArea, Promise<void>>();
  /** Puts the page's text in its area, once; a failed read is tried again
   * when the area is next shown. */
  function read(page: PageArea): Promise<void> {
    const ready = reading.get(page);
    if (ready) return ready.then(() => showLanguage(page));
    holdPlace(page, true);
    const started = request(`./${page}`, 15_000)
      .then(async (response) => {
        if (!response.ok) throw new Error('Page unavailable');
        const source = new DOMParser().parseFromString(
          await response.text(),
          'text/html',
        );
        const articles = source.querySelectorAll<HTMLElement>('main > article');
        if (!articles.length) throw new Error('Page unavailable');
        for (const article of articles) {
          // The area has the title.
          article.querySelector('h1')?.remove();
          for (const other of article.querySelectorAll<HTMLAnchorElement>(
            'a[href]:not([data-section])',
          ))
            // Any other page opens apart, so the route being edited stays.
            if (!pageOf(other)) {
              other.target = '_blank';
              other.rel = 'noopener';
            }
        }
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
  /** The area a link of the text goes to: Help or What's new. */
  function pageOf(link: HTMLAnchorElement): PageArea | null {
    if (!link.hasAttribute('data-page-link')) return null;
    const name = link.getAttribute('href')!.replace(/^\.\/|[?#].*$/g, '');
    return isPage(name) ? name : null;
  }
  for (const page of ['help', 'changelog'] as const)
    $(`${page}-content`).addEventListener('click', (event) => {
      if (opensElsewhere(event) || openSection(event, getLanguage())) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>('a');
      const to = link && pageOf(link);
      if (!to) return;
      event.preventDefault();
      showArea(to);
    });
}
