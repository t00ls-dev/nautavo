import { describe, expect, it } from 'vitest';
import { builtPages, readPage, readRepoFile } from './repo-files';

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

const monthOf = ({ date }: Day) => date.slice(0, 7);
const parse = (file: string) =>
  new DOMParser().parseFromString(readPage(file), 'text/html');

describe("changelog and What's new pages", () => {
  const days = markdownDays(readRepoFile('CHANGELOG.md'));
  // By CHANGELOG.md, never by today's date: What's new has the newest month
  // with an entry, and each one before it a page of its own.
  const [latest, ...earlier] = [...new Set(days.map(monthOf))];
  const pages = [
    { name: 'changelog', month: latest },
    ...earlier.map((month) => ({ name: `changelog-${month}`, month })),
  ]
    // A missing one fails the test of the pages there are, not all of them.
    .filter(({ name }) => builtPages().includes(`${name}.html`))
    .map((page) => ({ ...page, document: parse(`${page.name}.html`) }));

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
    for (const { name, document } of pages) {
      expect(document.body.textContent, name).not.toMatch(/#\d/);
      expect(
        document.querySelector('a[href*="/pull/"], a[href*="/issues/"]'),
        name,
      ).toBe(null);
    }
  });

  it('lists the dates, kinds and entries of its month alone in both languages of each page', () => {
    for (const { name, month, document } of pages)
      for (const language of ['en', 'pt'])
        expect(
          pageDays(document.getElementById(`${name}-${language}`)!),
          `${name} ${language}`,
        ).toEqual(days.filter((day) => monthOf(day) === month));
  });

  it('has a page for each earlier month and no other', () => {
    expect(
      builtPages()
        .filter((file) => file.startsWith('changelog-'))
        .sort()
        .reverse(),
    ).toEqual(earlier.map((month) => `changelog-${month}.html`));
  });

  it("links every earlier month above and below the latest changes, and What's new from each", () => {
    const months = earlier.map((month) => `./changelog-${month}`);
    const [whatsNew, ...others] = pages;
    for (const language of ['en', 'pt']) {
      const article = whatsNew.document.getElementById(
        `changelog-${language}`,
      )!;
      const links = (part: Element) =>
        [...part.querySelectorAll('a[href^="./changelog-"]')].map((link) =>
          link.getAttribute('href')!.replace(/#.*/, ''),
        );
      const parts = [...article.children];
      const releases = parts.filter((part) => part.matches('[data-release]'));
      const above = parts.slice(0, parts.indexOf(releases[0]));
      const below = parts.slice(parts.indexOf(releases.at(-1)!) + 1);
      expect(above.flatMap(links), language).toEqual(months);
      expect(below.flatMap(links), language).toEqual(months);
      for (const { name, document } of others)
        expect(
          document.querySelector(
            `#${name}-${language} > p a[href^="./changelog"]`,
          ),
          `${name} ${language}`,
        ).not.toBeNull();
    }
  });
});
