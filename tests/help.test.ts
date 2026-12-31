import { describe, expect, it } from 'vitest';
import { partId } from '../src/languages';
import { builtPages, readPage } from './repo-files';

const LANGUAGES = ['en-US', 'pt-BR'] as const;

describe('help page', () => {
  const page = new DOMParser().parseFromString(
    readPage('help.html'),
    'text/html',
  );
  const articles = LANGUAGES.map((language) => ({
    language,
    article: page.getElementById(partId('help', language))!,
  }));
  /** Without its language, as `?section=` names it. */
  const nameOf = (id: string) => id.replace(/-(en|pt)$/, '');

  it('has the same groups, sections, paragraphs, lists and links in both languages', () => {
    const [en, pt] = articles.map(({ article }) =>
      [...article.querySelectorAll('h2, h3, p, li, a, img')].map((part) => {
        const link = part.getAttribute('href');
        // The privacy policy and other sites are the same address in both.
        // A link to another page may name its Portuguese text.
        const to = link?.replace(/^(\.\/[^#]+)#.*/, '$1') ?? '';
        return `${part.localName} ${nameOf(part.id)} ${nameOf(to)}`;
      }),
    );
    expect(en.length).toBeGreaterThan(100);
    expect(pt).toEqual(en);
  });

  it('lists each group with its own sections in the index, in the order of the page', () => {
    for (const { language, article } of articles) {
      const headings = [...article.querySelectorAll('h2, h3')].map(
        ({ localName, id, textContent }) => [localName, id, textContent.trim()],
      );
      const listed = [...article.querySelectorAll('.help-index a')].map(
        (link) => [
          link.closest('ul ul') ? 'h3' : 'h2',
          // An address of this page, so it works without JavaScript.
          link.getAttribute('href')!.replace(/^#/, ''),
          link.textContent.trim(),
        ],
      );
      expect(listed, language).toEqual(headings);
      expect(listed[0][0], language).toBe('h2');
    }
  });

  it('names in every link to a section one that exists in its language', () => {
    for (const { language, article } of articles)
      for (const link of article.querySelectorAll('a[data-section]')) {
        const id = partId(link.getAttribute('data-section')!, language);
        expect(link.getAttribute('href')).toBe(`#${id}`);
        expect(article.querySelector(`#${id}`), id).not.toBeNull();
      }
  });

  it('keeps the earlier address of the credits', () => {
    for (const { language, article } of articles)
      expect(
        article
          .querySelector(`#${partId('open-source', language)}`)
          ?.closest('h3')?.id,
      ).toBe(partId('credits', language));
  });

  it('leads from the old section of files to what moved out of it', () => {
    for (const { language, article } of articles) {
      const links: string[] = [];
      for (
        let part = article.querySelector(
          `#${partId('gpx', language)}`,
        )!.nextElementSibling;
        part && !part.matches('h2, h3');
        part = part.nextElementSibling
      )
        for (const link of part.querySelectorAll('[data-section]'))
          links.push(link.getAttribute('data-section')!);
      expect(links, language).toEqual(
        expect.arrayContaining(['import', 'create']),
      );
    }
  });
});

describe("Help, What's new and its months without JavaScript", () => {
  const names = builtPages()
    .map((file) => file.replace(/\.html$/, ''))
    .filter((name) => /^(help|changelog.*)$/.test(name));

  it('link from the Portuguese text to the Portuguese of the others', () => {
    expect(names.length).toBeGreaterThan(2);
    for (const name of names) {
      const page = new DOMParser().parseFromString(
        readPage(`${name}.html`),
        'text/html',
      );
      const links = (selector: string) =>
        [...page.querySelectorAll(selector)].map((link) =>
          link.getAttribute('href')!,
        );
      for (const language of LANGUAGES) {
        const between = links(
          `#${partId(name, language)} a[data-page-link]`,
        ).filter((href) => names.includes(href.replace(/^\.\/|#.*$/g, '')));
        expect(between.length, `${name} ${language}`).toBeGreaterThan(0);
        for (const href of between) {
          const to = href.replace(/^\.\/|#.*$/g, '');
          expect(href, name).toBe(
            language === 'pt-BR' ? `./${to}#${to}-pt` : `./${to}`,
          );
        }
      }
    }
  });
});
