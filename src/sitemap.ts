import { DEFAULT_LANGUAGE, languageQuery, languages } from './languages.ts';

/**
 * public/sitemap.xml, which has each page once by its bare address and date, as
 * it is published: an entry for each language, all naming the same alternates
 * as the page's own HTML (src/components/Head.astro).
 */
export const inEveryLanguage = (sitemap: string): string =>
  sitemap
    .replace('<urlset ', '$&xmlns:xhtml="http://www.w3.org/1999/xhtml" ')
    .replace(
      / *<url>\s*<loc>([^<]+)<\/loc>\s*(<lastmod>[^<]+<\/lastmod>)\s*<\/url>\n/g,
      (_, page: string, changed: string) => {
        const alternates = [
          ...languages.map((language) => [language, language] as const),
          ['x-default', DEFAULT_LANGUAGE] as const,
        ].map(
          ([hreflang, language]) =>
            `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${page}${languageQuery(language)}" />\n`,
        );
        return languages
          .map(
            (language) =>
              `  <url>\n    <loc>${page}${languageQuery(language)}</loc>\n    ${changed}\n${alternates.join('')}  </url>\n`,
          )
          .join('');
      },
    );
