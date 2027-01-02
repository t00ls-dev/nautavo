import { test, expect, type Locator, type Page } from '@playwright/test';
import {
  answerLate,
  base,
  closeNetwork,
  geocodeRoute,
  holdRequests,
  openFavorites,
} from './app-helpers';

/** What a search of each short text finds. */
const CITIES: Record<string, string> = {
  北京: '北京市',
  서울: '서울특별시',
  東京: '東京都',
  上海: '上海市',
};
/** Past the debounce and the suggestions' spacing. */
const RESTED = 1500;
const PHOTON = 'photon.komoot.io';

const photonJson = (name: string) => ({
  features: [
    {
      geometry: { type: 'Point', coordinates: [116.4, 39.9] },
      properties: { name, type: 'city' },
    },
  ],
});
const found = (text: string) => CITIES[text] ?? `${text} found`;

/** Plan in `language`, and the texts each search service was asked for. */
async function plan(page: Page, language = 'pt-BR') {
  const photon: string[] = [];
  const nominatim: string[] = [];
  const asked = (url: string) => new URL(url).searchParams.get('q')!;
  await closeNetwork(page);
  await page.route(`https://${PHOTON}/**`, (r) => {
    const q = asked(r.request().url());
    photon.push(q);
    return r.fulfill({ json: photonJson(found(q)) });
  });
  await page.route(geocodeRoute('search'), (r) => {
    const q = asked(r.request().url());
    nominatim.push(q);
    return r.fulfill({
      json: [{ display_name: `${found(q)}, 1`, lat: '39.9', lon: '116.4' }],
    });
  });
  await page.goto(`${base}plan?lang=${language}`);
  await expect(page.locator('#location-0')).toBeEditable();
  return { photon, nominatim };
}
const field = (page: Page) => page.locator('#location-0');
const option = (page: Page, name: string) =>
  page.locator('#suggestions-0').getByRole('option', { name });

/** The favorite sheet's place field, and the list under it. */
async function favoriteField(page: Page) {
  await openFavorites(page);
  await page.locator('#add-favorite').click();
  const sheet = page.locator('#favorite-dialog');
  return { sheet, where: sheet.locator('#favorite-where') };
}

/** An input method over the focused field, as Chromium hears one. */
async function keyboardOf(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  return {
    /** The field's text in composition, after what is already committed. */
    compose: (text: string) =>
      cdp.send('Input.imeSetComposition', {
        text,
        selectionStart: text.length,
        selectionEnd: text.length,
      }),
    commit: (text: string) => cdp.send('Input.insertText', { text }),
    /** The Enter that confirms a composition: the input method's key. */
    async confirm() {
      for (const type of ['rawKeyDown', 'keyUp'] as const)
        await cdp.send('Input.dispatchKeyEvent', {
          type,
          key: 'Enter',
          code: 'Enter',
          windowsVirtualKeyCode: 229,
        });
    },
  };
}
/** Types each stage of a composition at a pace, in milliseconds. */
async function composeAll(
  page: Page,
  compose: (text: string) => Promise<unknown>,
  stages: string[],
  pace = 80,
) {
  for (const stage of stages) {
    await compose(stage);
    await page.waitForTimeout(pace);
  }
}

for (const text of ['北京', '서울', '東京'])
  test(`${text} is suggested and searched by Enter, in a point's field`, async ({
    page,
  }) => {
    const { photon, nominatim } = await plan(page);
    await field(page).fill(text);
    await expect(option(page, CITIES[text])).toBeVisible();
    expect(photon).toEqual([text]);
    expect(nominatim).toEqual([]);
    await field(page).press('Enter');
    await expect(option(page, `${CITIES[text]}, 1`)).toBeVisible();
    expect(nominatim).toEqual([text]);
    await expect(field(page)).not.toHaveAttribute('aria-invalid', 'true');
  });

test("the favorite's field suggests and searches two characters", async ({
  page,
}) => {
  const { photon, nominatim } = await plan(page);
  const { sheet, where } = await favoriteField(page);
  for (const text of ['北京', '서울', '東京']) {
    await where.fill(text);
    await expect(
      sheet.getByRole('option', { name: CITIES[text] }),
    ).toBeVisible();
    await where.press('Enter');
    await expect(
      sheet.getByRole('button', { name: `${CITIES[text]}, 1` }),
    ).toBeVisible();
  }
  expect(photon).toEqual(['北京', '서울', '東京']);
  expect(nominatim).toEqual(['北京', '서울', '東京']);
});

test('other texts need three characters still, in both fields', async ({
  page,
}) => {
  const { photon, nominatim } = await plan(page);
  const texts = ['Li', 'Уф', 'ตา', 'とう', '京', '𠮷', 'ㅅㅇ', '12', '京A'];
  const enterEach = async (input: Locator, refused: () => Promise<void>) => {
    for (const text of texts) {
      await input.fill(text);
      await page.waitForTimeout(500);
      await input.press('Enter');
      await refused();
    }
  };
  await enterEach(field(page), () =>
    expect(field(page)).toHaveAttribute('aria-invalid', 'true'),
  );
  const { sheet, where } = await favoriteField(page);
  await enterEach(where, () =>
    expect(sheet.locator('#favorite-error')).not.toBeEmpty(),
  );
  expect(photon).toEqual([]);
  expect(nominatim).toEqual([]);
});

test('pinyin is asked once, when the characters are committed', async ({
  page,
}) => {
  const { photon } = await plan(page);
  await field(page).focus();
  const keyboard = await keyboardOf(page);
  await composeAll(page, keyboard.compose, ['b', 'bj']);
  // The characters offered while still composing are not asked for.
  await keyboard.compose('北京');
  await page.waitForTimeout(RESTED);
  expect(photon).toEqual([]);
  await keyboard.commit('北京');
  await expect(option(page, '北京市')).toBeVisible();
  await field(page).press('Space');
  await page.waitForTimeout(RESTED);
  expect(photon).toEqual(['北京']);
});

test('a Japanese conversion asks for none of its candidates', async ({
  page,
}) => {
  const { photon } = await plan(page);
  await field(page).focus();
  const keyboard = await keyboardOf(page);
  await composeAll(page, keyboard.compose, ['と', 'とう']);
  for (const candidate of ['党', '凍京', '東京']) {
    await keyboard.compose(candidate);
    await page.waitForTimeout(600);
  }
  expect(photon).toEqual([]);
  await keyboard.commit('東京');
  await expect(option(page, '東京都')).toBeVisible();
  expect(photon).toEqual(['東京']);
});

test('Hangul is asked while its last syllable is still composed, and once', async ({
  page,
}) => {
  const { photon } = await plan(page);
  await field(page).focus();
  const keyboard = await keyboardOf(page);
  await composeAll(page, keyboard.compose, ['ㅅ', '서']);
  await keyboard.commit('서');
  await composeAll(page, keyboard.compose, ['ㅇ', '우', '울']);
  await expect(option(page, '서울특별시')).toBeVisible();
  await keyboard.commit('울');
  await field(page).press('Space');
  await page.waitForTimeout(RESTED);
  await expect(option(page, '서울특별시')).toBeVisible();
  expect(photon).toEqual(['서울']);
});

// Only the sheet's own handler decides here: in a point's field the browser
// submits the form, or not.
test("the Enter that confirms a composition searches nothing in the favorite's field", async ({
  page,
}) => {
  const { nominatim } = await plan(page);
  const { where } = await favoriteField(page);
  const keyboard = await keyboardOf(page);
  await where.focus();
  // Listening before the key, which comes by another session.
  await where.evaluate((element) =>
    element.addEventListener(
      'keydown',
      (event) =>
        (element.dataset.composing = String(
          (event as KeyboardEvent).isComposing,
        )),
    ),
  );
  await keyboard.compose('東京');
  await keyboard.confirm();
  await expect(where).toHaveAttribute('data-composing', 'true');
  await keyboard.commit('東京');
  // As Safari sends it, the composition already over.
  await where.evaluate((element) =>
    element.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        keyCode: 229,
        bubbles: true,
        cancelable: true,
      }),
    ),
  );
  await page.waitForTimeout(RESTED);
  expect(nominatim).toEqual([]);
  await where.press('Enter');
  await expect.poll(() => nominatim).toEqual(['東京']);
});

test('a text left behind is cancelled and its late answer never shows, and one answered is not asked again', async ({
  page,
}) => {
  const { photon } = await plan(page);
  const held = await holdRequests(
    page,
    (url) => url.includes(PHOTON),
    (r) => {
      const q = new URL(r.request().url()).searchParams.get('q')!;
      photon.push(q);
      return r.fulfill({ json: photonJson(found(q)) });
    },
  );
  await field(page).fill('北京');
  await expect.poll(() => held.held.length).toBe(1);
  held.hold = false;
  await field(page).fill('上海');
  await expect.poll(() => held.cancelled).toBe(1);
  await answerLate(held.held[0], photonJson('北京市'));
  await expect(option(page, '上海市')).toBeVisible();
  await expect(option(page, '北京市')).toHaveCount(0);
  await field(page).fill('');
  await field(page).fill('上海');
  await expect(option(page, '上海市')).toBeVisible();
  expect(photon).toEqual(['上海']);
});
