import {
  askedLanguage,
  type Language,
  languages,
  pageQuery,
  partId,
  preferredLanguage,
} from './i18n';
import { byId as $ } from './dom';
import './style.css';

/**
 * The page the Worker serves with status 404 for page addresses no file
 * matches (404.html). It reads whole without script, in English, and Plan a
 * route opens the planner; with script it shows the language the address asks
 * for, else the one chosen in Settings, else the device's. Plan a route and
 * the logo then open the planner in that language. The address stays as it
 * was asked for, so coming back after a new choice in Settings follows it.
 */
const TITLES: Record<Language, string> = {
  'en-US': 'Nautavo: Page not found',
  'pt-BR': 'Nautavo: Página não encontrada',
};

function apply() {
  const lang = askedLanguage() ?? preferredLanguage();
  document.documentElement.lang = lang;
  document.title = TITLES[lang];
  for (const other of languages)
    $(partId('not-found', other)).hidden = other !== lang;
  // The hash may hold a route, which the planner then opens.
  const planner = `/plan${pageQuery(lang)}${location.hash}`;
  document
    .querySelectorAll<HTMLAnchorElement>('.brand, .not-found-back')
    .forEach((link) => (link.href = planner));
}
apply();
// Back may show the page as it was left, before another choice in Settings.
addEventListener('pageshow', apply);
