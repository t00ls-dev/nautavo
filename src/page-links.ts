import { pageQuery, partId, withLanguage, type Language } from './i18n';

/** What `search`, a page's query, has besides the language and the section it
 * opened at, which is only for that visit: the site's own links keep it. */
export const otherParameters = (search: string): string =>
  withLanguage(search.replace(/([?&])section=[^&]*/, '$1'), '');

/**
 * The links between the pages (`data-page-link`) and to the help's sections
 * (`data-section`), in `lang` and keeping the other parameters of the address
 * and, for the way back to the planner, the route in `hash`.
 */
export function linkPages(lang: Language, hash: string): void {
  const query = withLanguage(otherParameters(location.search), pageQuery(lang));
  document
    .querySelectorAll<HTMLAnchorElement>('a[data-page-link]')
    .forEach((link) => {
      const path = new URL(link.href).pathname.split('/').pop();
      link.href = `./${path}${query}${hash}`;
    });
  document
    .querySelectorAll<HTMLAnchorElement>('a[data-section]')
    .forEach((link) => {
      link.href = `./help${query ? `${query}&` : '?'}section=${link.dataset.section}${hash}`;
    });
}

/**
 * The help's index: scrolls to the section a click opens, in `lang`. True
 * when the click was on one.
 */
export function openSection(event: MouseEvent, lang: Language): boolean {
  const link = (event.target as Element).closest<HTMLAnchorElement>(
    'a[data-section]',
  );
  const section =
    link && document.getElementById(partId(link.dataset.section!, lang));
  if (!section) return false;
  event.preventDefault();
  section.scrollIntoView();
  return true;
}
