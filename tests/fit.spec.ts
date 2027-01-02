import { expect, test, type Page } from '@playwright/test';
import { setWords, translate, type Words } from '../src/dictionary';
import type { TranslatedLanguage } from '../src/languages';
import { dictionary as deDE } from '../src/translations/de-DE/app';
import { dictionary as es } from '../src/translations/es/app';
import { dictionary as frFR } from '../src/translations/fr-FR/app';
import { dictionary as itIT } from '../src/translations/it-IT/app';
import { dictionary as nlNL } from '../src/translations/nl-NL/app';
import { dictionary as jaJP } from '../src/translations/ja-JP/app';
import { dictionary as zhHans } from '../src/translations/zh-Hans/app';
import { dictionary as zhHant } from '../src/translations/zh-Hant/app';
import { dictionary as th } from '../src/translations/th-TH/app';
import { dictionary as ru } from '../src/translations/ru-RU/app';
import { dictionary as ko } from '../src/translations/ko-KR/app';
import { dictionary as idID } from '../src/translations/id-ID/app';
import { closeDevices } from './account-browser';
import { resetAccounts, startAccounts, stopAccounts } from './account-harness';
import { accountWalk, WALKS, type Screen, type View } from './screens';

// Every screen of the site in the languages whose words are long, and in those
// of another script: whole at each width, in DejaVu Sans, wider than the fonts
// of phones, and without a text left in English. Spanish goes through every
// width; the others, the narrowest phone and a computer.

/** The words of each language looked over. */
const WORDS = {
  es,
  'fr-FR': frFR,
  'de-DE': deDE,
  'it-IT': itIT,
  'nl-NL': nlNL,
  'ja-JP': jaJP,
  'zh-Hans': zhHans,
  'zh-Hant': zhHant,
  'th-TH': th,
  'ru-RU': ru,
  'ko-KR': ko,
  'id-ID': idID,
} satisfies Partial<Record<TranslatedLanguage, Words>>;
type Looked = keyof typeof WORDS;
for (const language of Object.keys(WORDS) as Looked[])
  setWords(language, WORDS[language]);

/** The words that leave their box or the page, and the texts shown. */
const look = (page: Page) =>
  page.evaluate(() => {
    const shown = (e: Element) =>
      e.checkVisibility({ visibilityProperty: true, opacityProperty: true });
    const outside: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth)
      outside.push('the page scrolls sideways');
    // The heading of a sheet stays beside its button to close, on one line.
    for (const heading of document.querySelectorAll('.sheet-head h2')) {
      const line = document.createRange();
      // Without the label some have after the words.
      line.selectNodeContents(heading.firstChild!);
      if (shown(heading) && line.getClientRects().length > 1)
        outside.push(`"${heading.textContent}" wraps`);
    }
    const texts: string[] = [];
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement!;
      const text = node.nodeValue!.trim();
      if (!/\p{L}{2}/u.test(text) || parent.closest('script, style, noscript'))
        continue;
      if (!shown(parent)) continue;
      texts.push(text);
      const range = document.createRange();
      range.selectNodeContents(node);
      const { left, right, width } = range.getBoundingClientRect();
      if (!width) continue;
      for (let e: Element | null = parent; e; e = e.parentElement) {
        const { overflowX, textOverflow, position, display } =
          getComputedStyle(e);
        // Read and not seen, shortened on purpose, or scrolled in its box.
        const { width } = e.getBoundingClientRect();
        if (width <= 1 && position === 'absolute') break;
        if (textOverflow === 'ellipsis' || /auto|scroll/.test(overflowX)) break;
        const box = e.getBoundingClientRect();
        const holds =
          display !== 'inline' &&
          display !== 'contents' &&
          (overflowX !== 'visible' ||
            e.matches(
              'button, a, summary, label, h1, h2, h3, p, li, body, .print-page',
            ));
        if (holds && (left < box.left - 1 || right > box.right + 1)) {
          outside.push(`"${text.slice(0, 60)}" leaves ${e.localName}#${e.id}`);
          break;
        }
        // The sheets of the print stand in a row that turns, one in sight.
        if (e.matches('.print-page')) break;
      }
    }
    for (const e of document.querySelectorAll('[aria-label], [placeholder]'))
      if (shown(e))
        texts.push(
          e.getAttribute('aria-label') ?? e.getAttribute('placeholder')!,
        );
    return { outside, texts };
  });

async function check(page: Page, screen: Screen, language: Looked) {
  // A word of the language may be an English one too, as the French "Routes",
  // which are roads.
  const own = new Set(Object.values(WORDS[language].words));
  const { outside, texts } = await look(page);
  expect.soft(outside, screen).toEqual([]);
  expect
    .soft(
      texts.filter(
        (text) => translate(text, language) !== text && !own.has(text),
      ),
      `left in English in ${screen}`,
    )
    .toEqual([]);
}

for (const view of [
  { width: 320, height: 568, language: 'es' },
  { width: 360, height: 640, language: 'es' },
  { width: 430, height: 932, language: 'es' },
  { width: 1280, height: 800, language: 'es' },
  { width: 320, height: 568, language: 'fr-FR' },
  { width: 1280, height: 800, language: 'fr-FR' },
  { width: 320, height: 568, language: 'de-DE' },
  { width: 1280, height: 800, language: 'de-DE' },
  { width: 360, height: 640, language: 'de-DE' },
  { width: 430, height: 932, language: 'de-DE' },
  { width: 320, height: 568, language: 'it-IT' },
  { width: 1280, height: 800, language: 'it-IT' },
  { width: 320, height: 568, language: 'nl-NL' },
  { width: 1280, height: 800, language: 'nl-NL' },
  { width: 320, height: 568, language: 'ja-JP' },
  { width: 1280, height: 800, language: 'ja-JP' },
  { width: 320, height: 568, language: 'zh-Hans' },
  { width: 1280, height: 800, language: 'zh-Hans' },
  { width: 320, height: 568, language: 'zh-Hant' },
  { width: 1280, height: 800, language: 'zh-Hant' },
  { width: 320, height: 568, language: 'th-TH' },
  { width: 1280, height: 800, language: 'th-TH' },
  { width: 320, height: 568, language: 'ru-RU' },
  { width: 1280, height: 800, language: 'ru-RU' },
  { width: 320, height: 568, language: 'ko-KR' },
  { width: 1280, height: 800, language: 'ko-KR' },
  { width: 320, height: 568, language: 'id-ID' },
  { width: 1280, height: 800, language: 'id-ID' },
] satisfies View[]) {
  const where = `at ${view.width} px (${view.language})`;
  test.describe(() => {
    test.use({ reducedMotion: 'reduce' });
    for (const [what, walk] of Object.entries(WALKS))
      test(`${what} fits and is wholly translated, ${where}`, async ({
        page,
      }) => {
        test.setTimeout(120_000);
        for await (const screen of walk(page, view))
          await check(page, screen, view.language);
      });
  });
  test.describe('with the account', () => {
    test.beforeAll(startAccounts);
    test.afterAll(stopAccounts);
    test.beforeEach(resetAccounts);
    test.afterEach(closeDevices);
    test(`My account past its sign-in fits and is wholly translated, ${where}`, async ({
      browser,
    }) => {
      test.setTimeout(120_000);
      for await (const [page, screen] of accountWalk(browser, view))
        await check(page, screen, view.language);
    });
  });
}
