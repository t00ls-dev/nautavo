import {
  type Language,
  isLanguage,
  pageQuery,
  preferredLanguage,
  rememberLanguage,
  translate,
} from './i18n';
import { updateSeo } from './seo';
import { markHomeScreenApp, removeServiceWorker } from './offline';
import { byId as $, optionalById } from './dom';
import { startAnalytics, trackLanguage } from './analytics';
import { waveOnce } from './navi-wave';
import {
  AREA_LOOKS,
  navControl,
  opensElsewhere,
  setupMore,
  type Area,
} from './app-nav';
import { linkPages, openSection } from './page-links';
import { returnLink } from './area-return';
import './style.css';
// Shared by the separate pages: help, What's new, the comparisons, the guides,
// privacy and terms, each named by its body's data-page.
const PAGES = [
  'help',
  'changelog',
  'komoot',
  'compare',
  'gpx',
  'cycling',
  'privacy',
  'terms',
] as const;
const page =
  PAGES.find((name) => name === document.body.dataset.page) ?? 'help';
/** Help and What's new have the main navigation in place of the header's
 * language menu and Back to map: their language is the address's or the one
 * chosen in Settings. */
const select = optionalById<HTMLSelectElement>('language');
const back = optionalById<HTMLAnchorElement>('back');
const linked = new URLSearchParams(location.search).get('lang');
let language: Language = isLanguage(linked) ? linked : preferredLanguage();
/** The words of the main navigation, in English, with where each shows. */
const navWords: [HTMLElement, string][] = [];
/**
 * Help and What's new, opened on their own, carry the planner's main navigation
 * (src/app-nav.ts), its areas as links to the planner (src/area-return.ts).
 */
function setupNav() {
  const nav = optionalById('app-nav');
  if (!nav) return;
  for (const [area, look] of Object.entries(AREA_LOOKS))
    navControl($(`nav-${area}`), look.icon, look.label);
  $('nav-account').hidden = !import.meta.env.ACCOUNTS;
  setupMore();
  const links: [string, Area][] = [
    ['nav-plan', 'plan'],
    ['nav-saved', 'saved'],
    ['nav-account', 'account'],
    ['nav-settings', 'settings'],
    ['more-settings', 'settings'],
  ];
  for (const [id, area] of links) returnLink($<HTMLAnchorElement>(id), area);
  for (const part of [nav, $('more-menu')])
    part
      .querySelectorAll<HTMLElement>('.button-label')
      .forEach((label) => navWords.push([label, label.textContent]));
}
function apply() {
  const lang = language;
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  $(`${page}-en`).hidden = lang !== 'en';
  $(`${page}-pt`).hidden = lang !== 'pt';
  if (back) back.textContent = translate('Back to map', lang);
  updateSeo(lang, page);
  document
    .querySelectorAll<HTMLAnchorElement>('#back, a[data-area-link]')
    .forEach((link) => (link.href = './' + location.hash));
  for (const [label, word] of navWords) {
    label.textContent = translate(word, lang);
    label
      .closest('[aria-label].icon-control')
      ?.setAttribute('aria-label', label.textContent);
  }
  linkPages(lang, location.hash);
  history.replaceState(
    history.state,
    '',
    location.pathname + pageQuery(lang) + location.hash,
  );
}
document.addEventListener('click', (event) => {
  if (!opensElsewhere(event)) openSection(event, language);
});
if (select) {
  select.value = language;
  select.onchange = () => {
    if (!isLanguage(select.value)) return;
    language = select.value;
    rememberLanguage(language);
    trackLanguage(language);
    apply();
  };
}
// `?section=elevation` opens the help at that section in the chosen language;
// the hash is reserved for the route the way back to the planner keeps.
const section = new URLSearchParams(location.search).get('section');
if (back) returnLink(back, 'plan');
// Reloaded where the planner had shown it (src/app-pages.ts), this page has the
// planner's entries of the history as its own: going to one loads it.
const address = location.pathname;
addEventListener('popstate', () => {
  if (location.pathname !== address) location.reload();
});
setupNav();
apply();
markHomeScreenApp();
removeServiceWorker();
startAnalytics();
document.querySelectorAll<HTMLImageElement>('img[data-wave]').forEach(waveOnce);
if (section && /^[a-z-]{1,40}$/.test(section))
  optionalById(`${section}-${language}`)?.scrollIntoView();
