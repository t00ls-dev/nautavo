import { test, expect, type Page } from '@playwright/test';
import { closeDevices } from './account-browser';
import { resetAccounts, startAccounts, stopAccounts } from './account-harness';
import {
  closeNetwork,
  COMPUTER,
  PHONE,
  previewBase,
  separatePages,
} from './app-helpers';
import { languageControls } from './language-controls';
import { accountWalk, isPhone, WALKS, type Screen, type View } from './screens';

// The language is chosen in Settings and nowhere else: every screen of the
// site is looked over for a control of it, whatever it is called, with
// JavaScript and without. tests/languages.test.ts looks over the pages as
// they are built, what does not show included.

const IN_SETTINGS = [{ what: 'select language', inSettings: true }];

async function check(page: Page, screen: Screen) {
  expect(await page.evaluate(languageControls, true), screen).toEqual(
    screen === 'Settings' ? IN_SETTINGS : [],
  );
}

for (const view of [
  { ...PHONE, language: 'en-US' },
  { ...PHONE, language: 'pt-BR' },
  { ...PHONE, language: 'es' },
  { ...PHONE, language: 'fr-FR' },
  { ...PHONE, language: 'de-DE' },
  { ...PHONE, language: 'it-IT' },
  { ...PHONE, language: 'nl-NL' },
  { ...PHONE, language: 'ja-JP' },
  { ...PHONE, language: 'zh-Hans' },
  { ...PHONE, language: 'zh-Hant' },
  { ...PHONE, language: 'th-TH' },
  { ...PHONE, language: 'ru-RU' },
  { ...PHONE, language: 'ko-KR' },
  { ...PHONE, language: 'id-ID' },
  { ...COMPUTER, language: 'en-US' },
  { ...COMPUTER, language: 'pt-BR' },
  { ...COMPUTER, language: 'es' },
] satisfies View[]) {
  const where = `on a ${isPhone(view) ? 'phone' : 'computer'} (${view.language})`;
  for (const [what, walk] of Object.entries(WALKS))
    test(`only Settings has a control of the language in ${what}, ${where}`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      for await (const screen of walk(page, view)) await check(page, screen);
    });
  test.describe('with the account', () => {
    test.beforeAll(startAccounts);
    test.afterAll(stopAccounts);
    test.beforeEach(resetAccounts);
    test.afterEach(closeDevices);
    test(`no control of the language in My account past its sign-in, ${where}`, async ({
      browser,
    }) => {
      test.setTimeout(120_000);
      for await (const [page, screen] of accountWalk(browser, view))
        await check(page, screen);
    });
  });
}

for (const size of [PHONE, COMPUTER])
  test(`without JavaScript, no page has a control of the language, at ${size.width} px`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: size,
    });
    const page = await context.newPage();
    await closeNetwork(page);
    for (const path of [
      ...separatePages.flatMap((name) => [
        name,
        `${name}#${name}-pt`,
        `${name}#${name}-es`,
        `${name}?lang=pt-BR`,
        `${name}?lang=es`,
      ]),
      '?lang=es',
      '',
      'plan',
      'saved',
      'account',
      'nowhere',
    ]) {
      await page.goto('about:blank');
      await page.goto(previewBase + path);
      expect(await page.evaluate(languageControls, true), path).toEqual([]);
    }
    await context.close();
  });
