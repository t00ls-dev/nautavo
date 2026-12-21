import { describe, expect, it } from 'vitest';
import { canonicalUrl, updateSeo } from '../src/seo';
import { renderPage } from '../src/site/render';
import { BUILD_INPUT } from '../vite.config';
import { readRepoFile as read } from './repo-files';

const pages = [
  ['app', 'plan.html'],
  ['help', 'help.html'],
  ['changelog', 'changelog.html'],
  ['komoot', 'komoot-alternative.html'],
  ['compare', 'compare-route-planners.html'],
  ['gpx', 'create-a-gpx-file.html'],
  ['cycling', 'plan-a-cycling-route.html'],
  ['privacy', 'privacy.html'],
  ['terms', 'terms.html'],
] as const;
/** Pages with an Article but no FAQ. */
const WITHOUT_FAQ: readonly string[] = ['privacy', 'terms'];
const languages = ['en', 'pt'] as const;
const content = (selector: string) =>
  document.querySelector(selector)?.getAttribute('content');
const canonical = () =>
  document.querySelector('link[rel=canonical]')?.getAttribute('href');
const alternates = () =>
  [...document.querySelectorAll('link[rel=alternate][hreflang]')].map(
    (link) => [link.getAttribute('hreflang'), link.getAttribute('href')],
  );

/** The page as it is built, with the body Vue renders. */
async function load(file: string) {
  document.documentElement.innerHTML = new DOMParser().parseFromString(
    await renderPage(read(file)),
    'text/html',
  ).documentElement.innerHTML;
}

describe('SEO metadata', () => {
  it('the page not found is never indexed and has no canonical or sharing metadata', async () => {
    await load('404.html');
    expect(content('meta[name="robots"]')).toBe('noindex');
    expect(canonical()).toBeUndefined();
    expect(document.querySelector('meta[property^="og:"]')).toBeNull();
    expect(read('public/sitemap.xml')).not.toContain('404');
  });

  it('every built page is covered here, and so in the sitemap and Lighthouse', () => {
    // scripts/lighthouse.mjs audits the sitemap, which the last test below
    // compares with these pages: a new Vite entry must be added to `pages`.
    const input = BUILD_INPUT;
    // The retired service worker entry (src/sw.ts) is not a page, and the
    // page not found (404.html) is never indexed nor in the sitemap.
    const htmlInputs = Object.values(input).filter(
      (file) => file.endsWith('.html') && file !== '404.html',
    );
    expect(htmlInputs.sort()).toEqual(pages.map(([, file]) => file).sort());
  });

  it.each(pages)(
    '%s initial HTML matches its runtime English metadata',
    async (page, file) => {
      await load(file);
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
      expect(initial.url).toBe(canonicalUrl('en', page));
      updateSeo('en', page);
      expect(document.title).toBe(initial.title);
      expect(content('meta[name="description"]')).toBe(initial.description);
      expect(canonical()).toBe(canonicalUrl('en', page));
    },
  );

  it.each(pages)(
    '%s titles and descriptions stay concise',
    async (page, file) => {
      await load(file);
      for (const language of languages) {
        updateSeo(language, page);
        expect(document.title.length).toBeLessThanOrEqual(60);
        expect(content('meta[name="description"]')!.length).toBeLessThanOrEqual(
          160,
        );
      }
    },
  );

  it.each(pages)(
    '%s has a canonical URL per language and matching hreflang alternates',
    async (page, file) => {
      await load(file);
      // The raw HTML must not declare the English URL canonical for Portuguese.
      expect(canonical()).toBeUndefined();
      expect(alternates()).toEqual([
        ['en', canonicalUrl('en', page)],
        ['pt-BR', canonicalUrl('pt', page)],
        ['x-default', canonicalUrl('en', page)],
      ]);
      updateSeo('pt', page);
      expect(canonical()).toBe(canonicalUrl('pt', page));
      expect(content('meta[property="og:url"]')).toBe(canonicalUrl('pt', page));
      updateSeo('en', page);
      expect(canonical()).toBe(canonicalUrl('en', page));
      expect(document.querySelectorAll('link[rel=canonical]')).toHaveLength(1);
    },
  );

  it('the areas beside Plan have their own titles and its canonical, kept as the language changes', async () => {
    await load('plan.html');
    for (const [area, en, pt] of [
      ['saved', 'Saved', 'Salvos'],
      ['account', 'My account', 'Minha conta'],
      ['settings', 'Settings', 'Ajustes'],
    ] as const) {
      updateSeo('en', area);
      expect(document.title).toBe(`Nautavo: ${en}`);
      expect(canonical()).toBe(canonicalUrl('en', 'app'));
      updateSeo('pt');
      expect(document.title).toBe(`Nautavo: ${pt}`);
      expect(canonical()).toBe(canonicalUrl('pt', 'app'));
      expect(read('public/sitemap.xml')).not.toContain(`/${area}<`);
    }
  });

  it('JSON-LD describes the app with its meta description', async () => {
    await load('plan.html');
    const schema = JSON.parse(
      document.querySelector('script[type="application/ld+json"]')!.textContent,
    ) as { description: string; url: string };
    expect(schema.description).toBe(content('meta[name="description"]'));
    expect(schema.url).toBe(canonicalUrl('en', 'app'));
  });

  it.each(
    pages.filter(([page]) => !['app', 'help', 'changelog'].includes(page)),
  )(
    '%s JSON-LD has an Article and any visible FAQ in each language',
    async (page, file) => {
      await load(file);
      const clean = (text: string | null) =>
        (text ?? '').replace(/\s+/g, ' ').trim();
      const graph = (
        JSON.parse(
          document.querySelector('script[type="application/ld+json"]')!
            .textContent,
        ) as { '@graph': Record<string, unknown>[] }
      )['@graph'];
      for (const language of languages) {
        const inLanguage = language === 'pt' ? 'pt-BR' : 'en';
        updateSeo(language, page);
        const article = graph.find(
          (node) =>
            node['@type'] === 'Article' && node.inLanguage === inLanguage,
        );
        expect(article, inLanguage).toBeDefined();
        const h1 = document.querySelector(`#${page}-${language} h1`);
        expect(h1, `#${page}-${language} h1`).not.toBeNull();
        expect(article).toMatchObject({
          headline: clean(h1!.textContent),
          description: content('meta[name="description"]'),
          url: canonicalUrl(language, page),
        });
        if (WITHOUT_FAQ.includes(page)) {
          expect(graph.some((node) => node['@type'] === 'FAQPage')).toBe(false);
          expect(
            document.querySelector(`#${page}-${language} [data-faq]`),
          ).toBeNull();
          continue;
        }
        const faq = graph.find(
          (node) =>
            node['@type'] === 'FAQPage' && node.inLanguage === inLanguage,
        ) as {
          url: string;
          mainEntity: { name: string; acceptedAnswer: { text: string } }[];
        };
        expect(faq, inLanguage).toBeDefined();
        expect(faq.url).toBe(canonicalUrl(language, page));
        const visible = [
          ...document.querySelectorAll(`#${page}-${language} [data-faq] h3`),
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

  it('sitemap lists every canonical URL with a valid lastmod and the page alternates', async () => {
    const sitemap = new DOMParser().parseFromString(
      read('public/sitemap.xml'),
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
    const expected = [];
    for (const [page, file] of pages) {
      await load(file);
      const urls = new Set(languages.map((l) => canonicalUrl(l, page)));
      expected.push(
        ...[...urls].map((loc) => ({ loc, alternates: alternates() })),
      );
    }
    expect(entries.map(({ loc, alternates }) => ({ loc, alternates }))).toEqual(
      expected,
    );
    for (const { lastmod } of entries) {
      expect(lastmod).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${lastmod}T00:00:00Z`).toISOString()).toContain(lastmod);
    }
  });
});
