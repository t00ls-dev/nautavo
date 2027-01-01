import {
  askedLanguage,
  DEFAULT_LANGUAGE,
  isTranslated,
  type Language,
  otherParameters,
  pageQuery,
  partId,
  partOf,
  preferredLanguage,
  translate,
  withLanguage,
} from './i18n';
import { updateSeo } from './seo';
import { markHomeScreenApp, removeServiceWorker } from './offline';
import { byId as $, optionalById } from './dom';
import { startAnalytics } from './analytics';
import { waveOnce } from './navi-wave';
import { AREA_LOOKS, navControl, opensElsewhere, setupMore } from './app-nav';
import { watchInput } from './focus-ring';
import { linkPages, openSection } from './page-links';
import { pageText, showText } from './page-text';
import './style.css';
// Shared by the separate pages: help, What's new, the comparisons, the guides,
// privacy and terms, each named by its body's data-page.
const PAGES = [
  'help',
  'changelog',
  'changelog-2026-12',
  'changelog-2026-11',
  'komoot',
  'compare',
  'gpx',
  'cycling',
  'privacy',
  'terms',
] as const;
const page =
  PAGES.find((name) => name === document.body.dataset.page) ?? 'help';
/** The address's language, or the one chosen in Settings. */
const language: Language = askedLanguage() ?? preferredLanguage();
/** The one the page shows: English until the text in `language` came, and
 * still if it could not. The address and the links keep `language`. */
let shown: Language = DEFAULT_LANGUAGE;
/** The words of the main navigation, in English, with where each shows. */
const navWords: [HTMLElement, string][] = [];
/**
 * The pages opened on their own carry the planner's main navigation
 * (src/components/PageNav.astro, src/app-nav.ts), its areas as links to their
 * addresses.
 */
function setupNav() {
  for (const [area, look] of Object.entries(AREA_LOOKS))
    navControl($(`nav-${area}`), look.icon, look.label);
  $('nav-account').hidden = !import.meta.env.ACCOUNTS;
  setupMore();
  watchInput();
  for (const part of [$('app-nav'), $('more-menu')])
    part
      .querySelectorAll<HTMLElement>('.button-label')
      .forEach((label) => navWords.push([label, label.textContent]));
}
/**
 * The section, group or article of this page the hash names (`#import-en`, an
 * address of the index before this script runs), without its language. Any
 * other hash is the route's.
 */
function namedPart(): string | undefined {
  const name = partOf(location.hash);
  return name && optionalById(partId(name, shown))?.closest('article')
    ? name
    : undefined;
}
/** Puts in the page its article in `shown` and what it tells search engines,
 * in place of those of its HTML. */
function putText(content: DocumentFragment) {
  const schema = content.querySelector('script');
  if (schema)
    document
      .querySelector('script[type="application/ld+json"]')!
      .replaceWith(schema);
  document
    .querySelector('main')!
    .replaceChildren(content.querySelector('article')!);
}
/** Shows the page in its language, with the route in `hash` in its address
 * and its links. */
function apply(hash: string) {
  document.documentElement.lang = shown;
  updateSeo(shown, page);
  for (const [label, word] of navWords) {
    label.textContent = translate(word, shown);
    label.closest('a, button')?.setAttribute('aria-label', label.textContent);
  }
  $('app-nav').ariaLabel = translate('Main', shown);
  $('more-menu').ariaLabel = translate('More', shown);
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
  if (!opensElsewhere(event)) openSection(event, shown);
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
    if (part) $(partId(part, shown)).scrollIntoView();
  }
});
/** Shows the page once its text is here. */
function start() {
  started = true;
  const named = namedPart();
  apply(named ? '' : location.hash);
  showText();
  startAnalytics();
  document
    .querySelectorAll<HTMLImageElement>('img[data-wave]')
    .forEach(waveOnce);
  const opened =
    named ?? (section && /^[a-z-]{1,40}$/.test(section) ? section : undefined);
  const showOpened = () =>
    opened && optionalById(partId(opened, shown))?.scrollIntoView();
  if (opened) showOpened();
  // After a tap before this script ran, the browser goes back to the top at the
  // end of the document, before its next frame. It is put right in that frame,
  // not once the page has loaded, when the reader may be elsewhere.
  if (named)
    requestAnimationFrame(() => {
      if (scrollY === 0) showOpened();
    });
}
setupNav();
markHomeScreenApp();
removeServiceWorker();
// In the language of its HTML the page waits for nothing.
if (isTranslated(language)) {
  // The logo shows meanwhile, and keeps the language and the route.
  linkPages(language, namedPart() ? '' : location.hash);
  void pageText(page, language).then((text) => {
    ({ shown } = text);
    if (text.content) putText(text.content);
    start();
  });
} else start();
