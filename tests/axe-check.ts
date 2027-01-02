import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import {
  FOR_A_PERSON,
  sorted,
  type Finding,
  type KnownProblem,
} from './accessibility-problems';
import type { Screen } from './screens';

// The rules of WCAG 2.2, levels A and AA, that axe-core checks on one screen
// (page-accessibility.spec.ts, first-screen.spec.ts).
const LEVELS = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
  'wcag22a',
  'wcag22aa',
];

type Results = Awaited<ReturnType<AxeBuilder['analyze']>>['violations'];
const findings = (results: Results): Finding[] =>
  results.flatMap(({ id, nodes }) =>
    nodes.map(({ target, failureSummary }) => ({
      rule: id,
      target: target.join(' '),
      why: (failureSummary ?? '').replace(/\s+/g, ' '),
    })),
  );

/**
 * Takes each panel in view to its top, or one view on; false once all are at
 * their end. The text of a page scrolls with the page, which axe-core reads
 * whole.
 */
const scrollPanels = (page: Page, to: 'top' | 'next') =>
  page.evaluate((to) => {
    const top =
      [...document.querySelectorAll('dialog:modal')].at(-1) ?? document.body;
    const moved = [top, ...top.querySelectorAll(':not(textarea)')].filter(
      (e) => {
        if (!/auto|scroll/.test(getComputedStyle(e).overflowY)) return false;
        if (!e.checkVisibility() || e.closest('[inert]')) return false;
        const from = e.scrollTop;
        e.scrollTop = to === 'top' ? 0 : from + e.clientHeight * 0.9;
        return e.scrollTop > from;
      },
    );
    return moved.length > 0;
  }, to);
/**
 * The views of a screen checked, from its top: axe-core takes what a panel has
 * scrolled away for hidden. Trip options, open on a phone, takes the most, 4;
 * the texts of Help and What's new take more, and are checked whole as pages.
 */
const VIEWS = 4;

/**
 * What axe-core finds of `screen`, as it shows in `page`, from its top to its
 * end: what it is `expected` to have, and anything else.
 */
export async function axeFindings(
  page: Page,
  screen: Screen,
  expected: readonly KnownProblem[],
) {
  const known: string[] = [];
  const others: string[] = [];
  const forAPerson = FOR_A_PERSON.filter(
    ({ screens }) => screens?.includes(screen) ?? true,
  );
  // A notice that fades has colors of its own only while it does.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await scrollPanels(page, 'top');
  for (let seen = 0; seen < VIEWS; seen++) {
    // Legacy mode: the other one opens a page of its own, which leaves the
    // one under test in the background.
    const { violations, incomplete } = await new AxeBuilder({ page })
      .setLegacyMode(true)
      .withTags(LEVELS)
      .analyze();
    const problems = await sorted(page, findings(violations), expected);
    const undecided = await sorted(page, findings(incomplete), forAPerson);
    known.push(...problems.known);
    others.push(...problems.others, ...undecided.others);
    if (!(await scrollPanels(page, 'next'))) break;
  }
  return { known, others };
}
