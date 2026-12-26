import { describe, expect, it } from 'vitest';
import { readPage } from './repo-files';

const LANGUAGES = ['en', 'pt'] as const;

describe('help page', () => {
  const page = new DOMParser().parseFromString(
    readPage('help.html'),
    'text/html',
  );
  const articles = LANGUAGES.map((language) => ({
    language,
    article: page.getElementById(`help-${language}`)!,
  }));
  /** Without its language, as `?section=` names it. */
  const nameOf = (id: string) => id.replace(/-(en|pt)$/, '');

  it('has the same groups, sections, paragraphs and links in both languages', () => {
    const [en, pt] = articles.map(({ article }) =>
      [...article.querySelectorAll('h2, h3, p, a, img')].map((part) => {
        const link = part.getAttribute('href');
        // The privacy policy and other sites are the same address in both.
        return `${part.localName} ${nameOf(part.id)} ${link ? nameOf(link) : ''}`;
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
        const id = `${link.getAttribute('data-section')}-${language}`;
        expect(link.getAttribute('href')).toBe(`#${id}`);
        expect(article.querySelector(`#${id}`), id).not.toBeNull();
      }
  });

  it('leads from the old section of files to what moved out of it', () => {
    for (const { language, article } of articles) {
      const links: string[] = [];
      for (
        let part = article.querySelector(
          `#gpx-${language}`,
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
