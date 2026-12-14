import {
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
const select = $<HTMLSelectElement>('language');
function apply() {
  const lang = select.value === 'pt' ? 'pt' : 'en';
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  $(`${page}-en`).hidden = lang !== 'en';
  $(`${page}-pt`).hidden = lang !== 'pt';
  $('back').textContent = translate('Back to map', lang);
  updateSeo(lang, page);
  $<HTMLAnchorElement>('back').href = './' + location.hash;
  // Links between the pages keep the language and the route for Back to map.
  document
    .querySelectorAll<HTMLAnchorElement>('a[data-page-link]')
    .forEach((link) => {
      const path = new URL(link.href).pathname.split('/').pop();
      link.href = `./${path}${pageQuery(lang)}` + location.hash;
    });
  history.replaceState(
    null,
    '',
    location.pathname + pageQuery(lang) + location.hash,
  );
  // The help's index: each link opens its section in this language, keeping
  // the language and the route the hash holds; a click scrolls to it.
  document
    .querySelectorAll<HTMLAnchorElement>('a[data-section]')
    .forEach((link) => {
      const query = pageQuery(lang);
      link.href = `${query ? `${query}&` : '?'}section=${link.dataset.section}${location.hash}`;
    });
}
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>(
    'a[data-section]',
  );
  const target =
    link &&
    optionalById(
      `${link.dataset.section}-${select.value === 'pt' ? 'pt' : 'en'}`,
    );
  if (!target) return;
  event.preventDefault();
  target.scrollIntoView();
});
const linked = new URLSearchParams(location.search).get('lang');
select.value = isLanguage(linked) ? linked : preferredLanguage();
select.onchange = () => {
  if (isLanguage(select.value)) rememberLanguage(select.value);
  trackLanguage(select.value);
  apply();
};
// `?section=elevation` opens the help at that section in the chosen language;
// the hash is reserved for the route state used by Back to map.
const section = new URLSearchParams(location.search).get('section');
apply();
markHomeScreenApp();
removeServiceWorker();
startAnalytics();
document.querySelectorAll<HTMLImageElement>('img[data-wave]').forEach(waveOnce);
if (section && /^[a-z-]{1,40}$/.test(section))
  optionalById(
    `${section}-${select.value === 'pt' ? 'pt' : 'en'}`,
  )?.scrollIntoView();
