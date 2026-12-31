import { test, type Page } from '@playwright/test';
import { AXE_PROBLEMS, expectOnly, knownOn } from './accessibility-problems';
import { closeDevices } from './account-browser';
import { resetAccounts, startAccounts, stopAccounts } from './account-harness';
import { COMPUTER, PHONE } from './app-helpers';
import { axeFindings } from './axe-check';
import { accountWalk, isPhone, WALKS, type Screen, type View } from './screens';

// What a machine can tell of WCAG 2.2, levels A and AA, on every screen of the
// site: the rules of axe-core, at a phone's and a computer's size, in both
// languages. What it cannot tell is not tested here: keyboard.spec.ts holds
// the keyboard and the focus, and docs/ACCESSIBILITY.md the checks that need a
// person, a screen reader or a device.
/** Checks `screen`, as it shows in `page`, from its top to its end. */
async function check(page: Page, screen: Screen, view: View) {
  const expected = knownOn(screen, view, AXE_PROBLEMS);
  expectOnly(expected, await axeFindings(page, screen, expected), screen);
}

for (const view of [
  { ...PHONE, language: 'en-US' },
  { ...PHONE, language: 'pt-BR' },
  { ...COMPUTER, language: 'en-US' },
  { ...COMPUTER, language: 'pt-BR' },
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
