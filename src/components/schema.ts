import card from '../brand/social-card.png?url';
import { DEFAULT_LANGUAGE, languages, type Language } from '../i18n';
import { canonicalUrl, pageTexts, type SeoPage } from '../seo';

// What the pages tell search engines of themselves (JSON-LD).

type InEach<T> = Record<Language, T>;

/** The questions of a page, which it shows too (Faq.astro). */
export type Faq = InEach<{ question: string; answer: string }[]>;
/** A page of text that is an article: its title and dates, and its questions
 * if it has any. */
export interface ArticlePage {
  headline: InEach<string>;
  /** Dates as `2026-12-05`. */
  datePublished: string;
  dateModified: string;
  faq?: Faq;
}

const SITE = import.meta.env.SITE_URL;
const PUBLISHER = { '@type': 'Organization', name: 'Nautavo', url: SITE };
/** The sharing image, at its whole address. */
export const socialCard = new URL(card, SITE).href;

/** The app itself, on Plan's page and those of its other areas. */
export const appSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Nautavo',
  url: canonicalUrl(DEFAULT_LANGUAGE),
  description: pageTexts('app')[1],
  applicationCategory: 'TravelApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires JavaScript and an internet connection.',
  featureList: [
    'Route planning with addresses, coordinates and map points',
    'GPX, FIT and TCX import',
    'GPX 1.1 export with the complete track and named waypoints',
    'Itinerary with turn directions',
    'Weather along the route for a departure time',
    'Elevation profile and climbs',
    'Road surface along the route',
    'Sunrise, sunset and daylight along the route',
    'Recorded activity replay at its own pace with heart rate, cadence and power',
    'Route links, saved routes and backups',
  ],
  image: socialCard,
  softwareHelp: {
    '@type': 'WebPage',
    url: canonicalUrl(DEFAULT_LANGUAGE, 'help'),
  },
});

/** The article of `page` in each language, and its questions. */
export const articleSchema = (
  page: SeoPage,
  { headline, datePublished, dateModified, faq }: ArticlePage,
) => {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...languages.map((language) => ({
        '@type': 'Article',
        inLanguage: language,
        headline: headline[language],
        description: pageTexts(page, language)[1],
        url: canonicalUrl(language, page),
        datePublished,
        dateModified,
        author: PUBLISHER,
        publisher: PUBLISHER,
        image: socialCard,
      })),
      ...(faq
        ? languages.map((language) => ({
            '@type': 'FAQPage',
            inLanguage: language,
            url: canonicalUrl(language, page),
            mainEntity: faq[language].map(({ question, answer }) => ({
              '@type': 'Question',
              name: question,
              acceptedAnswer: { '@type': 'Answer', text: answer },
            })),
          }))
        : []),
    ],
  };
};
