import { describe, expect, it } from 'vitest';
import {
  languages,
  partId,
  socialLocale,
  translatedLanguages,
  type Language,
} from '../src/i18n';
import { canonicalUrl, updateSeo } from '../src/seo';
import {
  builtPages,
  readPage,
  readPageIn,
  readRepoFile as read,
} from './repo-files';

const pages = [
  ['home', 'index.html'],
  ['app', 'plan.html'],
  ['help', 'help.html'],
  ['changelog', 'changelog.html'],
  ['changelog-2026-12', 'changelog-2026-12.html'],
  ['changelog-2026-11', 'changelog-2026-11.html'],
  ['komoot', 'komoot-alternative.html'],
  ['compare', 'compare-route-planners.html'],
  ['gpx', 'create-a-gpx-file.html'],
  ['cycling', 'plan-a-cycling-route.html'],
  ['privacy', 'privacy.html'],
  ['terms', 'terms.html'],
] as const;
/** Pages with an Article but no FAQ. */
const WITHOUT_FAQ: readonly string[] = ['privacy', 'terms'];
const content = (selector: string) =>
  document.querySelector(selector)?.getAttribute('content');
const canonical = () =>
  document.querySelector('link[rel=canonical]')?.getAttribute('href');
const alternates = () =>
  [...document.querySelectorAll('link[rel=alternate][hreflang]')].map(
    (link) => [link.getAttribute('hreflang'), link.getAttribute('href')],
  );

function load(file: string, language: Language = 'en-US') {
  document.documentElement.innerHTML = readPageIn(
    file,
    language,
  ).documentElement.innerHTML;
}

describe('SEO metadata', () => {
  it('the page not found is never indexed and has no canonical or sharing metadata', () => {
    load('404.html');
    expect(content('meta[name="robots"]')).toBe('noindex');
    expect(canonical()).toBeUndefined();
    expect(document.querySelector('meta[property^="og:"]')).toBeNull();
    expect(read('public/sitemap.xml')).not.toContain('404');
  });

  it('every built page is covered here, and so in the sitemap and Lighthouse', () => {
    // scripts/lighthouse.mjs audits the sitemap, which the last test below
    // compares with these pages: a new one of src/pages/ must be added to
    // `pages`, but for the page not found, never indexed nor in the sitemap.
    const built = builtPages().filter((file) => file !== '404.html');
    expect(built.sort()).toEqual(pages.map(([, file]) => file).sort());
  });

  it.each(pages)(
    '%s initial HTML matches its runtime English metadata',
    (page, file) => {
      load(file);
      const initial = {
        title: document.title,
        description: content('meta[name="description"]'),
        url: content('meta[property="og:url"]'),
      };
      expect(content('meta[property="og:title"]')).toBe(initial.title);
      expect(content('meta[name="twitter:title"]')).toBe(initial.title);
      expect(content('meta[property="og:description"]')).toBe(
        initial.description,
      );
      expect(content('meta[name="twitter:description"]')).toBe(
        initial.description,
      );
      expect(initial.url).toBe(canonicalUrl('en-US', page));
      updateSeo('en-US', page);
      expect(document.title).toBe(initial.title);
      expect(content('meta[name="description"]')).toBe(initial.description);
      expect(canonical()).toBe(canonicalUrl('en-US', page));
    },
  );

  it.each(pages.filter(([page]) => page !== 'app'))(
    '%s says in its HTML what it is in each language',
    (page, file) => {
      const said = () => ({
        title: document.title,
        canonical: canonical(),
        locale: content('meta[property="og:locale"]'),
        rest: [
          ...document.querySelectorAll(
            'meta[name="description"], meta[property^="og:"], meta[name^="twitter:"]',
          ),
        ].map((meta) => meta.getAttribute('content')),
      });
      for (const language of languages) {
        load(file, language);
        const initial = said();
        expect(initial.canonical).toBe(canonicalUrl(language, page));
        expect(initial.locale).toBe(socialLocale(language));
        updateSeo(language, page);
        expect(said()).toEqual(initial);
      }
    },
  );

  it.each(pages)('%s titles and descriptions stay concise', (page, file) => {
    load(file);
    for (const language of languages) {
      updateSeo(language, page);
      expect(document.title.length).toBeLessThanOrEqual(60);
      expect(content('meta[name="description"]')!.length).toBeLessThanOrEqual(
        160,
      );
    }
  });

  it.each(pages)(
    '%s has a canonical URL per language and matching hreflang alternates',
    (page, file) => {
      load(file);
      // The app has one HTML for every language, which must not declare the
      // English URL canonical of another's text.
      expect(canonical()).toBe(
        page === 'app' ? undefined : canonicalUrl('en-US', page),
      );
      expect(alternates()).toEqual([
        ['en-US', canonicalUrl('en-US', page)],
        ...translatedLanguages.map((l) => [l, canonicalUrl(l, page)]),
        ['x-default', canonicalUrl('en-US', page)],
      ]);
      for (const language of translatedLanguages) {
        updateSeo(language, page);
        expect(canonical()).toBe(
          `${canonicalUrl('en-US', page)}?lang=${language}`,
        );
        expect(content('meta[property="og:url"]')).toBe(canonical());
      }
      updateSeo('en-US', page);
      expect(canonical()).toBe(canonicalUrl('en-US', page));
      expect(document.querySelectorAll('link[rel=canonical]')).toHaveLength(1);
    },
  );

  it('the areas beside Plan have their own titles and its canonical, kept as the language changes', () => {
    load('plan.html');
    for (const [area, en, pt] of [
      ['saved', 'Saved', 'Salvos'],
      ['account', 'My account', 'Minha conta'],
      ['settings', 'Settings', 'Ajustes'],
    ] as const) {
      updateSeo('en-US', area);
      expect(document.title).toBe(`Nautavo: ${en}`);
      expect(canonical()).toBe(canonicalUrl('en-US', 'app'));
      updateSeo('pt-BR');
      expect(document.title).toBe(`Nautavo: ${pt}`);
      expect(canonical()).toBe(canonicalUrl('pt-BR', 'app'));
      expect(read('public/sitemap.xml')).not.toContain(`/${area}<`);
    }
  });

  it('JSON-LD describes the app with its meta description', () => {
    load('plan.html');
    const schema = JSON.parse(
      document.querySelector('script[type="application/ld+json"]')!.textContent,
    ) as { description: string; url: string };
    expect(schema.description).toBe(content('meta[name="description"]'));
    expect(schema.url).toBe(canonicalUrl('en-US', 'app'));
  });

  it.each(
    pages.filter(
      ([page]) =>
        page !== 'app' &&
        page !== 'home' &&
        page !== 'help' &&
        !page.startsWith('changelog'),
    ),
  )(
    '%s JSON-LD has an Article and any visible FAQ in each language',
    (page, file) => {
      const clean = (text: string | null) =>
        (text ?? '').replace(/[^\S\u00a0]+/g, ' ').trim();
      for (const language of languages) {
        load(file);
        updateSeo(language, page);
        const shown = readPageIn(file, language);
        const graph = (
          JSON.parse(
            shown.querySelector('script[type="application/ld+json"]')!
              .textContent,
          ) as { '@graph': Record<string, unknown>[] }
        )['@graph'];
        expect(graph.map((node) => node.inLanguage)).toEqual(
          graph.map(() => language),
        );
        const article = graph.find(
          (node) => node['@type'] === 'Article' && node.inLanguage === language,
        );
        expect(article, language).toBeDefined();
        const h1 = shown.querySelector(`#${partId(page, language)} h1`);
        expect(h1, `#${partId(page, language)} h1`).not.toBeNull();
        expect(article).toMatchObject({
          headline: clean(h1!.textContent),
          description: content('meta[name="description"]'),
          url: canonicalUrl(language, page),
        });
        if (WITHOUT_FAQ.includes(page)) {
          expect(graph.some((node) => node['@type'] === 'FAQPage')).toBe(false);
          expect(
            shown.querySelector(`#${partId(page, language)} [data-faq]`),
          ).toBeNull();
          continue;
        }
        const faq = graph.find(
          (node) => node['@type'] === 'FAQPage' && node.inLanguage === language,
        ) as {
          url: string;
          mainEntity: { name: string; acceptedAnswer: { text: string } }[];
        };
        expect(faq, language).toBeDefined();
        expect(faq.url).toBe(canonicalUrl(language, page));
        const visible = [
          ...shown.querySelectorAll(`#${partId(page, language)} [data-faq] h3`),
        ].map((question) => ({
          name: clean(question.textContent),
          text: clean(question.nextElementSibling!.textContent),
        }));
        expect(visible.length).toBeGreaterThan(0);
        expect(
          faq.mainEntity.map(({ name, acceptedAnswer }) => ({
            name,
            text: acceptedAnswer.text,
          })),
        ).toEqual(visible);
      }
    },
  );

  it('sitemap lists every canonical URL with a valid lastmod and the page alternates', () => {
    const sitemap = new DOMParser().parseFromString(
      readPage('sitemap.xml'),
      'application/xml',
    );
    expect(sitemap.getElementsByTagName('parsererror')).toHaveLength(0);
    const entries = [...sitemap.getElementsByTagName('url')].map((url) => ({
      loc: url.getElementsByTagName('loc')[0]?.textContent,
      lastmod: url.getElementsByTagName('lastmod')[0]?.textContent ?? '',
      alternates: [...url.getElementsByTagName('xhtml:link')].map((link) => [
        link.getAttribute('hreflang'),
        link.getAttribute('href'),
      ]),
    }));
    const expected = pages.flatMap(([page, file]) => {
      load(file);
      const urls = new Set(languages.map((l) => canonicalUrl(l, page)));
      return [...urls].map((loc) => ({ loc, alternates: alternates() }));
    });
    expect(entries.map(({ loc, alternates }) => ({ loc, alternates }))).toEqual(
      expected,
    );
    for (const { lastmod } of entries) {
      expect(lastmod).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${lastmod}T00:00:00Z`).toISOString()).toContain(lastmod);
    }
  });
});
