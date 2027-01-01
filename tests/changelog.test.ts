import { describe, expect, it } from 'vitest';
import {
  languages,
  partId,
  translatedLanguages,
  type Language,
} from '../src/languages';
import { builtPages, readPageIn, readRepoFile } from './repo-files';

const KINDS = [
  'Added',
  'Changed',
  'Deprecated',
  'Removed',
  'Fixed',
  'Security',
];

interface Day {
  date: string;
  /** Kind → number of entries. */
  kinds: Record<string, number>;
}

/** `## 2026-12-01` sections of CHANGELOG.md. */
function markdownDays(markdown: string): Day[] {
  const days: Day[] = [];
  let kind = '';
  for (const line of markdown.split('\n')) {
    const day = days.at(-1);
    if (line.startsWith('## ')) {
      expect(line).toMatch(/^## \d{4}-\d{2}-\d{2}$/);
      days.push({ date: line.slice(3), kinds: {} });
    } else if (line.startsWith('### ') && day)
      day.kinds[(kind = line.slice(4).trim())] = 0;
    else if (line.startsWith('- ') && day && kind) day.kinds[kind]++;
  }
  return days;
}

function pageDays(article: Element): Day[] {
  return [...article.querySelectorAll('section[data-release]')].map(
    (section) => {
      const kinds: Day['kinds'] = {};
      for (const heading of section.querySelectorAll('h3[data-kind]'))
        kinds[heading.getAttribute('data-kind')!] =
          heading.nextElementSibling!.querySelectorAll('li').length;
      const date = section.getAttribute('data-release')!;
      expect(section.querySelector('h2 time')?.getAttribute('datetime')).toBe(
        date,
      );
      return { date, kinds };
    },
  );
}

/** What's new tells of features and improvements alone (docs/INTERFACE.md):
 * fixes and maintenance stay in CHANGELOG.md. */
const PUBLIC_KINDS = ['Added', 'Changed', 'Removed'];
/** The longest entry, in characters: what changed for the reader, no more. */
const LONGEST = 320;

const monthOf = ({ date }: Day) => date.slice(0, 7);
const total = ({ kinds }: Day) =>
  Object.values(kinds).reduce((sum, entries) => sum + entries, 0);

describe("changelog and What's new pages", () => {
  const days = markdownDays(readRepoFile('CHANGELOG.md'));
  // What's new, with the newest month that has an entry in it, then a page for
  // each month before, newest first.
  const pages = builtPages()
    .filter((file) => /^changelog(-|\.)/.test(file))
    .map((file) => file.replace(/\.html$/, ''))
    .sort((a, b) =>
      a === 'changelog' ? -1 : b === 'changelog' ? 1 : b.localeCompare(a),
    )
    .map((name) => ({
      name,
      document: (language: Language) => readPageIn(`${name}.html`, language),
    }));
  const earlier = pages.slice(1).map(({ name }) => name);
  const daysOf = (
    { name, document }: (typeof pages)[number],
    language: Language,
  ) => pageDays(document(language).getElementById(partId(name, language))!);

  it('has one section for each date, newest first, with entries by kind', () => {
    const dates = days.map((day) => day.date);
    expect(dates).toEqual([...new Set(dates)].sort().reverse());
    for (const { date, kinds } of days) {
      expect(Object.keys(kinds).length, date).toBeGreaterThan(0);
      for (const [kind, entries] of Object.entries(kinds)) {
        expect(KINDS).toContain(kind);
        expect(entries, `${date} ${kind}`).toBeGreaterThan(0);
      }
    }
  });

  it('shows no issue or pull request on the page', () => {
    for (const { name, document } of pages)
      for (const language of languages) {
        const { body } = document(language);
        expect(body.textContent, name).not.toMatch(/#\d/);
        expect(
          body.querySelector('a[href*="/pull/"], a[href*="/issues/"]'),
          name,
        ).toBe(null);
      }
  });

  it('has the same dates, kinds and number of entries in every language', () => {
    for (const page of pages)
      for (const language of translatedLanguages)
        expect(daysOf(page, language), `${page.name} ${language}`).toEqual(
          daysOf(page, 'en-US'),
        );
  });

  it('has one month on each page, newest first, with no month left out of order', () => {
    const months = pages.map((page) => {
      const dates = daysOf(page, 'en-US').map(({ date }) => date);
      expect(dates, page.name).toEqual([...new Set(dates)].sort().reverse());
      const own = [...new Set(daysOf(page, 'en-US').map(monthOf))];
      expect(own, page.name).toHaveLength(1);
      if (page.name !== 'changelog')
        expect(page.name).toBe(`changelog-${own[0]}`);
      return own[0];
    });
    expect(months.length).toBeGreaterThan(1);
    expect(months).toEqual([...new Set(months)].sort().reverse());
  });

  it('selects from CHANGELOG.md: its dates, no more entries than it has, and only its kinds of features and improvements', () => {
    const recorded = new Map(days.map((day) => [day.date, day]));
    for (const page of pages)
      for (const day of daysOf(page, 'en-US')) {
        const source = recorded.get(day.date);
        expect(source, `${day.date} is not in CHANGELOG.md`).toBeDefined();
        expect(total(day), day.date).toBeGreaterThan(0);
        expect(total(day), day.date).toBeLessThanOrEqual(total(source!));
        for (const [kind, entries] of Object.entries(day.kinds)) {
          expect(PUBLIC_KINDS, day.date).toContain(kind);
          expect(Object.keys(source!.kinds), day.date).toContain(kind);
          expect(entries, `${day.date} ${kind}`).toBeGreaterThan(0);
        }
      }
  });

  it('keeps each entry short, in every language', () => {
    for (const { name, document } of pages)
      for (const language of languages)
        for (const entry of document(language).querySelectorAll(
          '[data-release] li',
        )) {
          const text = entry.textContent.replace(/\s+/g, ' ').trim();
          expect(text.length, `${name}: ${text}`).toBeLessThanOrEqual(LONGEST);
        }
  });

  it("links every earlier month above and below the latest changes, and What's new from each", () => {
    const months = earlier.map((name) => `./${name}`);
    const [whatsNew, ...others] = pages;
    for (const language of languages) {
      const article = whatsNew
        .document(language)
        .getElementById(partId('changelog', language))!;
      const links = (part: Element) =>
        [...part.querySelectorAll('a[href^="./changelog-"]')].map((link) =>
          link.getAttribute('href')!.replace(/[?#].*/, ''),
        );
      const parts = [...article.children];
      const releases = parts.filter((part) => part.matches('[data-release]'));
      const above = parts.slice(0, parts.indexOf(releases[0]));
      const below = parts.slice(parts.indexOf(releases.at(-1)!) + 1);
      expect(above.flatMap(links), language).toEqual(months);
      expect(below.flatMap(links), language).toEqual(months);
      for (const { name, document } of others)
        expect(
          document(language).querySelector(
            `#${partId(name, language)} > p a[href^="./changelog"]`,
          ),
          `${name} ${language}`,
        ).not.toBeNull();
    }
  });
});
