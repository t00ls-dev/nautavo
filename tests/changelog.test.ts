import { describe, expect, it } from 'vitest';
import { renderPage } from '../src/site/render';
import { readRepoFile as read } from './repo-files';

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

describe("changelog and What's new page", async () => {
  const days = markdownDays(read('CHANGELOG.md'));
  const page = new DOMParser().parseFromString(
    await renderPage(read('changelog.html')),
    'text/html',
  );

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
    expect(page.body.textContent).not.toMatch(/#\d/);
    expect(page.querySelector('a[href*="/pull/"], a[href*="/issues/"]')).toBe(
      null,
    );
  });

  it('lists the same dates, kinds and entries in both page languages', () => {
    for (const id of ['changelog-en', 'changelog-pt'])
      expect(pageDays(page.getElementById(id)!), id).toEqual(days);
  });
});
