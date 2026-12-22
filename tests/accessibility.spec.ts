import { AxeBuilder } from '@axe-core/playwright';
import { test, type Page } from '@playwright/test';
import {
  AXE_PROBLEMS,
  expectOnly,
  FOR_A_PERSON,
  knownOn,
  sorted,
  type Finding,
} from './accessibility-problems';
import { closeDevices } from './account-browser';
import { resetAccounts, startAccounts, stopAccounts } from './account-harness';
import { COMPUTER, PHONE } from './app-helpers';
import { accountWalk, isPhone, WALKS, type Screen, type View } from './screens';

// What a machine can tell of WCAG 2.2, levels A and AA, on every screen of the
// site: the rules of axe-core, at a phone's and a computer's size, in both
// languages. What it cannot tell is not tested here: keyboard.spec.ts holds
// the keyboard and the focus, and docs/ACCESSIBILITY.md the checks that need a
// person, a screen reader or a device.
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

/** Checks `screen`, as it shows in `page`, from its top to its end. */
async function check(page: Page, screen: Screen, view: View) {
  const expected = knownOn(screen, view, AXE_PROBLEMS);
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
  expectOnly(expected, { known, others }, screen);
}

for (const view of [
  { ...PHONE, language: 'en' },
  { ...PHONE, language: 'pt' },
  { ...COMPUTER, language: 'en' },
  { ...COMPUTER, language: 'pt' },
] satisfies View[]) {
  const where = `on a ${isPhone(view) ? 'phone' : 'computer'} (${view.language})`;
  for (const [what, walk] of Object.entries(WALKS))
    test(`axe-core finds nothing but the known problems in ${what}, ${where}`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      for await (const screen of walk(page, view))
        await check(page, screen, view);
    });
  test.describe('with the account', () => {
    test.beforeAll(startAccounts);
    test.afterAll(stopAccounts);
    test.beforeEach(resetAccounts);
    test.afterEach(closeDevices);
    test(`axe-core finds nothing but the known problems in My account past its sign-in, ${where}`, async ({
      browser,
    }) => {
      test.setTimeout(120_000);
      for await (const [page, screen] of accountWalk(browser, view))
        await check(page, screen, view);
    });
  });
}
