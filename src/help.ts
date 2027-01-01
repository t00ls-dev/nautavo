import {
  askedLanguage,
  type Language,
  otherParameters,
  pageQuery,
  partId,
  partOf,
  preferredLanguage,
  withLanguage,
} from './i18n';
import { markHomeScreenApp, removeServiceWorker } from './offline';
import { byId as $, optionalById } from './dom';
import { startAnalytics } from './analytics';
import { waveOnce } from './navi-wave';
import { AREA_LOOKS, navControl, opensElsewhere, setupMore } from './app-nav';
import { watchInput } from './focus-ring';
import { linkPages, openSection } from './page-links';
import { takeText } from './page-text';
import './style.css';
// Shared by the separate pages: help, What's new, the comparisons, the guides,
// privacy and terms.

/** The address's language, or the one chosen in Settings. */
const language: Language = askedLanguage() ?? preferredLanguage();
/** The one the page is in: another if its text in `language` did not come
 * (src/text-first.ts). The address and the links keep `language`. */
const shown = () => document.documentElement.lang as Language;
/**
 * The pages opened on their own carry the planner's main navigation
 * (src/components/PageNav.astro, src/app-nav.ts), its areas as links to their
 * addresses.
 */
function setupNav() {
  for (const [area, look] of Object.entries(AREA_LOOKS))
    navControl($(`nav-${area}`), look.icon);
  $('nav-account').hidden = !import.meta.env.ACCOUNTS;
  setupMore();
  watchInput();
}
/**
 * The section, group or article of this page the hash names (`#import-en`, an
 * address of the index before this script runs), without its language. Any
 * other hash is the route's.
 */
function namedPart(): string | undefined {
  const name = partOf(location.hash);
  return name && optionalById(partId(name, shown()))?.closest('article')
    ? name
    : undefined;
}
/** Keeps the language and the route in `hash` in the page's address and its
 * links. */
function apply(hash: string) {
  linkPages(language, hash);
  history.replaceState(
    history.state,
    '',
    location.pathname +
      withLanguage(otherParameters(location.search), pageQuery(language)) +
      hash,
  );
}
document.addEventListener('click', (event) => {
  if (!opensElsewhere(event)) openSection(event, shown());
});
// `?section=elevation` opens the help at that section in the chosen language;
// the hash is reserved for the route the way back to the planner keeps.
const section = new URLSearchParams(location.search).get('section');
// Reloaded where the planner had shown it (src/app-pages.ts), this page has the
// planner's entries of the history as its own: going to one loads it.
const address = location.pathname;
let started = false;
// A hash typed in the address, or Back from a section opened before this
// script ran, keeps the page: its links take the hash the address has now.
addEventListener('popstate', () => {
  if (location.pathname !== address) location.reload();
  // Before its text is here, the page starts with the address it has then.
  else if (started) {
    const part = namedPart();
    apply(part ? '' : location.hash);
    if (part) $(partId(part, shown())).scrollIntoView();
  }
});
/** Shows the page once its text is here. */
function start() {
  started = true;
  const named = namedPart();
  setupNav();
  apply(named ? '' : location.hash);
  startAnalytics();
  document
    .querySelectorAll<HTMLImageElement>('img[data-wave]')
    .forEach(waveOnce);
  const opened =
    named ?? (section && /^[a-z-]{1,40}$/.test(section) ? section : undefined);
  const showOpened = () =>
    opened && optionalById(partId(opened, shown()))?.scrollIntoView();
  if (opened) showOpened();
  // After a tap before this script ran, the browser goes back to the top at the
  // end of the document, before its next frame. It is put right in that frame,
  // not once the page has loaded, when the reader may be elsewhere.
  if (named)
    requestAnimationFrame(() => {
      if (scrollY === 0) showOpened();
    });
}
markHomeScreenApp();
removeServiceWorker();
// In the language of its HTML the page waits for nothing.
if (window.pageText) {
  // The logo shows meanwhile, and keeps the language and the route.
  linkPages(language, namedPart() ? '' : location.hash);
  void takeText('main, #app-nav, #more-menu').then(start);
} else start();
