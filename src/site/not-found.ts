import { byId as $ } from '../dom';
import {
  isLanguage,
  pageQuery,
  preferredLanguage,
  rememberLanguage,
} from '../i18n';
import '../style.css';

/**
 * The page not found (NotFoundPage.vue, rendered at build) in the language
 * the address or the device asks for: the language menu switches it without
 * leaving the address that was not found, and Plan a route and the logo then
 * open the planner in that language.
 */
const TITLES = {
  en: 'Nautavo: Page not found',
  pt: 'Nautavo: Página não encontrada',
} as const;

const select = $<HTMLSelectElement>('language');
function apply() {
  const lang = select.value === 'pt' ? 'pt' : 'en';
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  document.title = TITLES[lang];
  $('not-found-en').hidden = lang !== 'en';
  $('not-found-pt').hidden = lang !== 'pt';
  // The hash may hold a route, which the planner then opens.
  const planner = `/plan${pageQuery(lang)}${location.hash}`;
  document
    .querySelectorAll<HTMLAnchorElement>('.brand, .not-found-back')
    .forEach((link) => (link.href = planner));
  history.replaceState(
    null,
    '',
    location.pathname + pageQuery(lang) + location.hash,
  );
}
const linked = new URLSearchParams(location.search).get('lang');
select.value = isLanguage(linked) ? linked : preferredLanguage();
select.onchange = () => {
  if (isLanguage(select.value)) rememberLanguage(select.value);
  apply();
};
apply();
