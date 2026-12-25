import card from '../brand/social-card.png?url';
import { canonicalUrl, texts, type SeoPage } from '../seo';

// What the pages tell search engines of themselves (JSON-LD).

const LANGUAGES = ['en', 'pt'] as const;
type InBoth<T> = Record<(typeof LANGUAGES)[number], T>;

/** The questions of a page, which it shows too (Faq.astro). */
export type Faq = InBoth<{ question: string; answer: string }[]>;
/** A page of text that is an article: its title and dates, and its questions
 * if it has any. */
export interface ArticlePage {
  headline: InBoth<string>;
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
  url: canonicalUrl('en'),
  description: texts.app.en[1],
  applicationCategory: 'TravelApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires JavaScript and an internet connection.',
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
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
  license: 'https://opensource.org/license/mit',
  image: socialCard,
  softwareHelp: { '@type': 'WebPage', url: canonicalUrl('en', 'help') },
});

/** The article of `page` in each language, and its questions. */
export const articleSchema = (
  page: SeoPage,
  { headline, datePublished, dateModified, faq }: ArticlePage,
) => {
  const inLanguage = { en: 'en', pt: 'pt-BR' };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...LANGUAGES.map((language) => ({
        '@type': 'Article',
        inLanguage: inLanguage[language],
        headline: headline[language],
        description: texts[page][language][1],
        url: canonicalUrl(language, page),
        datePublished,
        dateModified,
        author: PUBLISHER,
        publisher: PUBLISHER,
        image: socialCard,
      })),
      ...(faq
        ? LANGUAGES.map((language) => ({
            '@type': 'FAQPage',
            inLanguage: inLanguage[language],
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
