import { trackPage } from './analytics';
import {
  areaChanges,
  currentArea,
  showArea,
  type AreaChange,
} from './app-areas';
import { areaAt, isPage, type Area } from './app-nav';
import { byId as $ } from './dom';
import { getLanguage, pageQuery } from './i18n';
import { linkPages } from './page-links';
import { languageQuery, updateSeo } from './seo';

/**
 * The areas' addresses (`/plan`, `/saved`...) and their entries of the
 * browser's history, in the planner, which is one page for them all: going
 * from one to another loads nothing. Each change is one step, so Back and
 * Forward go over the areas shown; the pages (Help, What's new, the privacy
 * page and the terms) take one step between them, which leaving them by the
 * navigation takes back.
 *
 * Every address has the route in its hash, as it was when that entry was left:
 * on coming back the route on screen is kept and written there again, never
 * the other way round. Only a link followed in the page replaces it. The
 * entry's state tells them apart: it has nothing but `visit`, a random number
 * the entries of the same route being edited share.
 */
let visit = entryVisit() ?? Math.random();
/** The history's last step was to an entry of another visit: a route link
 * opened in this page, or left. */
let followed = false;
/** The history moves on its own (Back, Forward), not the navigation. */
let moving = false;
/** A page's entry is being left, until the browser says it was. */
let leaving = false;

function entryVisit(): number | undefined {
  const entry = (history.state as { visit?: unknown } | null)?.visit;
  return typeof entry === 'number' ? entry : undefined;
}

/** Whether the address changed to a link's, whose route is to be opened. */
export const linkFollowed = (): boolean => followed;

/** The pages' keep the language a reload would not guess, since
 * their pages do not read it from the route. */
const addressOf = (area: Area, hash: string) => {
  const query = isPage(area) ? pageQuery : languageQuery;
  return `/${area}${query(getLanguage())}${hash}`;
};

/** The planner's address with the route of the address shown. */
export const planLink = (): string =>
  location.origin + addressOf('plan', location.hash);

/** Puts the route in the address shown, or in that of `area`. */
export function writeAddress(hash: string, area?: Area): void {
  history.replaceState(
    { visit },
    '',
    addressOf(area ?? areaAt(location.pathname) ?? 'plan', hash),
  );
  linkPages(getLanguage(), hash);
}

/** The area of the address; Plan for one this build does not offer. */
function addressedArea(): Area {
  const area = areaAt(location.pathname);
  return area && !(area === 'account' && $('nav-account').hidden)
    ? area
    : 'plan';
}

/** Shows the area of the address, whose entry is the one shown. */
function showAddressed(options?: { focus: boolean }): void {
  moving = true;
  showArea(addressedArea(), options);
  moving = false;
}

/**
 * Opens the area of the address the page was opened with and follows the
 * changes of area from then on. `route` is the route as its address holds it.
 */
export function setupAreaHistory(route: () => string): void {
  const enter = (area: Area, add: boolean) => {
    if (add) history.pushState({ visit }, '', addressOf(area, route()));
    else writeAddress(route(), area);
    if (isPage(area)) trackPage();
  };
  areaChanges.addEventListener('change', (event) => {
    const { from, to } = (event as AreaChange).detail;
    updateSeo(getLanguage(), to === 'plan' ? 'app' : to);
    // While an entry is being left, the area's own comes once it was.
    if (moving || leaving) return;
    if (isPage(from) && !isPage(to)) {
      leaving = true;
      history.back();
    } else enter(to, !isPage(from));
  });
  addEventListener('popstate', () => {
    if (leaving) {
      leaving = followed = false;
      const shown = currentArea();
      enter(shown, shown !== addressedArea());
      return;
    }
    const entry = entryVisit();
    followed = entry !== visit;
    if (followed) {
      // Its hash is read by the `hashchange` that comes next.
      visit = entry ?? Math.random();
      history.replaceState({ visit }, '');
    }
    showAddressed();
    if (!followed) writeAddress(route(), addressedArea());
  });
  showAddressed({ focus: false });
  if (areaAt(location.pathname) !== currentArea())
    writeAddress(location.hash, currentArea());
}
