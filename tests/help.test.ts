import { describe, expect, it } from 'vitest';
import { languages, partId, translatedLanguages } from '../src/languages';
import { PLACE } from '../src/page-text';
import { builtPages, readPage, readPageIn } from './repo-files';

describe('help page', () => {
  const articles = languages.map((language) => ({
    language,
    article: readPageIn('help.html', language).getElementById(
      partId('help', language),
    )!,
  }));
  /** Without its language, as `?section=` names it. */
  const nameOf = (id: string) => id.replace(/-(en|pt|es)$/, '');

  it('has the same groups, sections, paragraphs, lists and links in every language', () => {
    const [en, ...others] = articles.map(({ article }) =>
      [...article.querySelectorAll('h2, h3, p, li, a, img')].map((part) => {
        const link = part.getAttribute('href');
        // The privacy policy and other sites are the same address in both.
        // A link to another page may name its Portuguese text.
        const to = link?.replace(/^(\.\/[^#]+)#.*/, '$1') ?? '';
        return `${part.localName} ${nameOf(part.id)} ${nameOf(to)}`;
      }),
    );
    expect(en.length).toBeGreaterThan(100);
    for (const [i, other] of others.entries())
      expect(other, translatedLanguages[i]).toEqual(en);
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

describe('a page of text as it is built', () => {
  const names = builtPages().filter(
    (file) => !['index.html', 'plan.html', '404.html'].includes(file),
  );

  it.each(names)('%s has one article, in English', (file) => {
    const html = readPage(file);
    const page = new DOMParser().parseFromString(html, 'text/html');
    const [article, ...places] = page.querySelectorAll<HTMLElement>('article');
    expect(article.lang).toBe('en-US');
    // Of any other language, only what holds its place, at its address.
    expect(places.map(({ id, lang }) => [id, lang])).toEqual(
      translatedLanguages.map((language) => [
        partId(article.id.replace(/-en$/, ''), language),
        language,
      ]),
    );
    for (const place of places) {
      expect(place.hasAttribute(PLACE)).toBe(true);
      expect(place.hidden).toBe(true);
      expect(place.querySelectorAll('p')).toHaveLength(1);
    }
    expect(html).not.toContain('<template');
  });

  it.each(names)('%s has its whole text in every language', (file) => {
    const [en, ...others] = languages.map((language) => {
      const [article, ...more] = readPageIn(
        file,
        language,
      ).querySelectorAll<HTMLElement>(`article:not([${PLACE}])`);
      expect(more).toEqual([]);
      expect(article.lang).toBe(language);
      expect(article.id).toMatch(partId('', language));
      return [...article.querySelectorAll('h1, h2, h3, p, li, tr, img')].map(
        ({ localName }) => localName,
      );
    });
    expect(en.length).toBeGreaterThan(5);
    for (const other of others) expect(other).toEqual(en);
  });
});
