import { translate } from './dictionary';
import {
  DEFAULT_LANGUAGE,
  languageQuery,
  socialLocale,
  type Language,
} from './languages';

/** What the app says it does, for Plan, its other areas and the home page. */
const APP =
  'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, then print, share or download GPX.';
/** The title and the description of each page, translated as any other text
 * (src/translations/). An area beside Plan has its own title and Plan's
 * description and canonical. */
const texts = {
  app: ['Nautavo: Route Planner & GPX Export', APP],
  home: ['Nautavo: Route Planner', APP],
  saved: ['Nautavo: Saved', APP],
  account: ['Nautavo: My account', APP],
  settings: ['Nautavo: Settings', APP],
  help: [
    'Nautavo: Route Planning & GPX Help',
    'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.',
  ],
  changelog: [
    "Nautavo: What's New",
    'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.',
  ],
  'changelog-2026-12': [
    "Nautavo: What's New in December 2026",
    'The main changes in Nautavo in December 2026: the new home page, the account with sync, the address search, Attention, and a clearer map and weather.',
  ],
  'changelog-2026-11': [
    "Nautavo: What's New in November 2026",
    'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.',
  ],
  komoot: [
    'Nautavo: A Komoot Alternative for Route Planning',
    'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.',
  ],
  compare: [
    'Nautavo: Route Planners Compared',
    'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.',
  ],
  gpx: [
    'Nautavo: How to Create a GPX File',
    'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.',
  ],
  cycling: [
    'Nautavo: How to Plan a Cycling Route',
    'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.',
  ],
  privacy: [
    'Nautavo: Privacy',
    'What Nautavo keeps on your device and in your account, what it sends to routing, search, weather and map services, and how visits are counted.',
  ],
  terms: [
    'Nautavo: Terms of Use',
    'The terms for using Nautavo: a route planner offered as it is, the account and its sync, map data and services, and the traffic rules on the way.',
  ],
} as const;
export type SeoPage = keyof typeof texts;
/** The two of `page` in `language`. */
export const pageTexts = (
  page: SeoPage,
  language: Language = DEFAULT_LANGUAGE,
): [title: string, description: string] => {
  const [title, description] = texts[page];
  return [translate(title, language), translate(description, language)];
};

const SITE = import.meta.env.SITE_URL;
/**
 * Every page has one indexable URL per language: the default at the bare path
 * (also x-default) and any other with its `?lang=`, matching the hreflang
 * alternates in the HTML (src/components/Head.astro) and the sitemap
 * (src/sitemap.ts). The app's is set only here, as its HTML is one for every
 * language and must not name the English URL as canonical of a translated one;
 * each of the other pages has its own. The app's areas are one page, whose URL
 * is Plan's.
 */
const PATHS = {
  app: 'plan',
  home: '',
  saved: 'plan',
  account: 'plan',
  settings: 'plan',
  help: 'help',
  changelog: 'changelog',
  'changelog-2026-12': 'changelog-2026-12',
  'changelog-2026-11': 'changelog-2026-11',
  komoot: 'komoot-alternative',
  compare: 'compare-route-planners',
  gpx: 'create-a-gpx-file',
  cycling: 'plan-a-cycling-route',
  privacy: 'privacy',
  terms: 'terms',
} as const;

/** The path of `page`, which is also the folder of its text (src/articles/). */
export const pagePath = (page: SeoPage): string => PATHS[page];

export const canonicalUrl = (
  language: Language,
  page: SeoPage = 'app',
): string => SITE + PATHS[page] + languageQuery(language);

/** The page the metadata is of, kept when only the language changes. */
let shown: SeoPage = 'app';
export function updateSeo(language: Language, page: SeoPage = shown): void {
  shown = page;
  const [title, description] = pageTexts(page, language);
  document.title = title;
  for (const selector of [
    'meta[name="description"]',
    'meta[property="og:description"]',
    'meta[name="twitter:description"]',
  ])
    document.querySelector(selector)?.setAttribute('content', description);
  for (const selector of [
    'meta[property="og:title"]',
    'meta[name="twitter:title"]',
  ])
    document.querySelector(selector)?.setAttribute('content', title);
  document
    .querySelector('meta[property="og:locale"]')
    ?.setAttribute('content', socialLocale(language));
  const url = canonicalUrl(language, page);
  let canonical = document.querySelector<HTMLLinkElement>(
    'link[rel=canonical]',
  );
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.append(canonical);
  }
  canonical.href = url;
  document
    .querySelector('meta[property="og:url"]')
    ?.setAttribute('content', url);
}
