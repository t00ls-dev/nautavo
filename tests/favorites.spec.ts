import { readFile } from 'node:fs/promises';
import {
  test,
  expect,
  type Browser,
  type Locator,
  type Page,
} from '@playwright/test';
import {
  base,
  libraryEntry,
  mockRouting,
  saveRoute,
  setLanguage,
  openSavedRoutes,
  shareMock,
  sharedFiles,
  surfaceLayout,
  controlsUnder,
  snackbarTaps,
  snackbarPlace,
  safeArea,
  SNACKBAR_SIZES,
  NO_INSETS,
  snackbarShown,
  snackbarSpeech,
  SNACKBAR_GONE,
  hearSnackbar,
  heard,
  openArea,
  expectSaved,
  openFavorites,
  exportAs,
  geocodeRoute,
  pauseClock,
  PHONE,
  hearPage,
  heardOnce,
  said,
  setHidden,
  libraryOf,
  twoPointLink,
} from './app-helpers';
import { REPEAT_MS } from '../src/dom';
import { anotherTab, closeDevices, CookieJar, device } from './account-browser';
import { failReads, type Failing, type Store } from './failing-reads';
import { favorite, record, uuid } from './library-fixture';
import { mapReady, mockBasemap } from './map-helpers';

const start = '-22.930929, -43.238286',
  end = '-23.050160, -43.535240';

test.afterEach(closeDevices);
/** Every external service of `page` answered by mocks. */
async function mockServices(page: Page) {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(page);
  await mockRouting(page);
}
test.beforeEach(({ page }) => mockServices(page));

/** A routed pair of points, then the point menu of field `i` opened. */
async function routed(page: Page) {
  await page.goto(`${base}plan`);
  await setLanguage(page, 'en-US');
  await page.locator('#location-0').fill(start);
  await page.locator('#location-0').press('Enter');
  await page.locator('#location-1').fill(end);
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
}
const menu = (page: Page, i: number) =>
  page.locator(`#suggestions-${i}`).getByRole('option');
/**
 * Saves the place of field `i` as a favorite with Add favorite, in Saved,
 * then goes back to Plan.
 */
async function saveFavorite(
  page: Page,
  i: number,
  name: string,
  save = 'Save',
  kind?: string,
) {
  const where = await page.locator(`#location-${i}`).inputValue();
  await openFavorites(page);
  await page.locator('#add-favorite').click();
  const sheet = page.locator('#favorite-dialog');
  await expect(sheet).toBeVisible();
  await sheet.locator('#favorite-where').fill(where);
  if (kind) await sheet.getByText(kind, { exact: true }).click();
  await sheet.locator('#favorite-name').fill(name);
  await sheet.getByRole('button', { name: save, exact: true }).click();
  await expect(sheet).toBeHidden();
  await openArea(page, 'plan');
}

/** A favorite left for the map, to set the spot of a street found without its
 * number. */
async function adjustFavorite(page: Page) {
  await page.route(geocodeRoute('search'), (route) =>
    route.fulfill({
      json: [
        {
          lat: '-22.9',
          lon: '-43.1',
          category: 'highway',
          name: 'Rua das Acácias',
          display_name: 'Rua das Acácias, Rio de Janeiro, Brasil',
          address: {
            road: 'Rua das Acácias',
            city: 'Rio de Janeiro',
            country: 'Brasil',
          },
        },
      ],
    }),
  );
  await page.goto(`${base}plan`);
  await mapReady(page);
  const initial = await page.locator('#location-0').inputValue();
  await openFavorites(page);
  await page.locator('#add-favorite').click();
  const sheet = page.locator('#favorite-dialog');
  const where = sheet.locator('#favorite-where');
  await sheet.locator('#favorite-name').fill('Test place');
  await where.fill('134 Rua das Acácias');
  await where.press('Enter');
  await sheet.getByRole('button', { name: /Number not found/ }).click();
  const picker = page.locator('.placement-bar');
  await expect(picker).toBeVisible();
  return { sheet, where, picker, initial };
}

for (const exit of ['Confirm', 'Cancel', 'Saved navigation'] as const)
  test(`an approximate favorite returns to its editor after ${exit}`, async ({
    page,
  }) => {
    const { sheet, where, picker, initial } = await adjustFavorite(page);
    if (exit === 'Saved navigation') await openArea(page, 'saved');
    else await picker.getByRole('button', { name: exit, exact: true }).click();
    await expect(picker).toBeHidden();
    await expect(sheet).toBeVisible();
    await expect(where).toHaveValue(
      exit === 'Confirm'
        ? 'Rua das Acácias, Rio de Janeiro, Brasil'
        : '134 Rua das Acácias',
    );
    await expect(sheet.locator('#favorite-name')).toHaveValue('Test place');
    await expect(page.locator('#location-0')).toHaveValue(initial);
    if (exit === 'Confirm') {
      await sheet.locator('#favorite-save').click();
      await expect(page.locator('#favorite-list')).toContainText('Test place');
    }
    await page.goBack();
    await expect(page).toHaveURL(/\/plan(?:[?#]|$)/);
    await expect(sheet).toBeHidden();
    await expect(picker).toBeHidden();
  });

test('a favorite left for the map comes back by way of another area, its draft kept', async ({
  page,
}) => {
  const { sheet, where, picker } = await adjustFavorite(page);
  await openArea(page, 'help');
  await expect(picker).toBeHidden();
  await openArea(page, 'saved');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('#favorite-name')).toHaveValue('Test place');
  await expect(where).toHaveValue('134 Rua das Acácias');
});

test('a link opened while a favorite is on the map is kept', async ({
  page,
}) => {
  const { sheet, picker } = await adjustFavorite(page);
  await page.evaluate(
    (hash) => (location.hash = hash),
    new URL(twoPointLink()).hash,
  );
  await expect(picker).toBeHidden();
  await expect(page.locator('#location-1')).not.toHaveValue('');
  await expect(page).toHaveURL(/\/plan/);
  await expect(sheet).toBeHidden();
  await openArea(page, 'saved');
  await expect(sheet).toBeVisible();
});

test('Choose on map during the adjustment of a favorite leaves nothing inert', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  const { sheet } = await adjustFavorite(page);
  await page.locator('#panel-toggle').click();
  await page.locator('#location-0').click();
  await menu(page, 0).filter({ hasText: 'Choose on map' }).click();
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  await expect(sheet).toBeHidden();
  await expect(page.locator('.app-nav')).toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/placing-point/);
  await openArea(page, 'plan');
  await expect(page.locator('.placement-bar')).toBeHidden();
});

test('a favorite is reused, renamed and deleted, never in the link', async ({
  page,
}) => {
  await routed(page);
  const link = page.url();
  // A point's menu offers no way to save it: favorites are added in
  // Favorite places.
  await page.locator('#location-0').focus();
  await expect(menu(page, 0)).toHaveCount(2);
  await expect(menu(page, 0).filter({ hasText: /favorite/i })).toHaveCount(0);
  await saveFavorite(page, 0, 'Home', 'Save', 'Home');
  await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
    'Favorite saved on this device.',
  );
  // The point keeps its own text; its menu shows the favorite at its place.
  await expect(page.locator('#location-0')).toHaveValue(start);
  await page.locator('#location-1').focus();
  await page.locator('#location-0').focus();
  await expect(menu(page, 0).filter({ hasText: 'Home' })).toContainText(
    'This point',
  );
  await expectSaved(page, { places: 1 });
  // Used for the destination: its place and name, with no search.
  let searches = 0;
  page.on('request', (r) => {
    if (/photon|nominatim|\/api\/geocode\//.test(r.url())) searches++;
  });
  await page.locator('#location-1').focus();
  await menu(page, 1).filter({ hasText: 'Home' }).click();
  await expect(page.locator('#location-1')).toHaveValue('Home');
  expect(searches).toBe(0);
  // The link carries points, never the favorites list.
  expect(page.url()).not.toBe(link);
  expect(decodeURIComponent(page.url())).not.toContain('favorite');
  // Rename and delete in the library; a rename keeps the favorite's id.
  const { id } = (await libraryEntry(page, 'favorites', 'home')) as {
    id: string;
  };
  await openFavorites(page);
  await page.getByRole('button', { name: 'Edit favorite: Home' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit favorite' });
  await edit.locator('#favorite-name').fill('My home');
  await edit.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.locator('#favorite-list .library-open strong')).toHaveText(
    'My home',
  );
  expect(await libraryEntry(page, 'favorites', 'my home')).toMatchObject({
    id,
    name: 'My home',
  });
  await page.getByRole('button', { name: 'Delete favorite: My home' }).click();
  await expectSaved(page, { places: 0 });
  // Said in Favorite places, not in Saved routes (#205).
  await expect(page.locator('#favorite-status')).toContainText(
    'Favorite deleted.',
  );
  await expect(page.locator('#library-status')).toBeEmpty();
});

test('editing a favorite moves it by search or coordinates, and typing filters the menu', async ({
  page,
}) => {
  await page.route('https://photon.komoot.io/**', (r) =>
    r.fulfill({
      json: {
        features: [
          {
            properties: { name: 'Padaria Real', city: 'Rio de Janeiro' },
            geometry: { type: 'Point', coordinates: [-43.2, -22.95] },
          },
        ],
      },
    }),
  );
  await routed(page);
  await saveFavorite(page, 0, 'Home');
  await saveFavorite(page, 1, 'Work');
  // Typing filters the favorites in a point's menu.
  await page.locator('#location-1').fill('wor');
  await expect(menu(page, 1).filter({ hasText: 'Work' })).toHaveCount(1);
  await expect(menu(page, 1).filter({ hasText: 'Home' })).toHaveCount(0);
  await page.locator('#location-1').press('Escape');
  await openFavorites(page);
  await page.getByRole('button', { name: 'Edit favorite: Home' }).click();
  const sheet = page.getByRole('dialog', { name: 'Edit favorite' });
  const where = sheet.locator('#favorite-where');
  await expect(where).toHaveValue(/^-22\.93093, -43\.23829$/);
  // A suggestion moves it and keeps the address.
  await where.fill('Padaria');
  await sheet.getByRole('option', { name: /Padaria Real/ }).click();
  await expect(where).toHaveValue(/Padaria Real/);
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet).toBeHidden();
  const home = page
    .locator('#favorite-list .library-row')
    .filter({ hasText: 'Home' });
  await expect(home.locator('small')).toContainText('Padaria Real');
  // Text typed but not chosen is refused; pasted coordinates are taken.
  await page.getByRole('button', { name: 'Edit favorite: Home' }).click();
  await where.fill('somewhere else');
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet.locator('#favorite-error')).toHaveText(
    'Choose the place from the search, or paste coordinates.',
  );
  await where.fill('-22.9, -43.1');
  await where.press('Enter');
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet).toBeHidden();
  await expect(home.locator('small')).toHaveText('-22.90000, -43.10000');
});

/**
 * Saves Home in tab A, opens its edit there and types a new name; tab B, of
 * the same browser, opens Favorite places too and deletes Home when `remove`
 * is set. Returns the sheet in tab A, still open, and the favorite's id.
 */
async function editBesideTab(page: Page, language: string, remove: boolean) {
  await routed(page);
  await saveFavorite(page, 0, 'Home');
  const { id } = (await libraryEntry(page, 'favorites', 'home')) as {
    id: string;
  };
  // Its notice leaves first, so any notice after the edit is the edit's.
  await page.locator('#snackbar .snackbar-dismiss').click();
  await expect
    .poll(() => snackbarShown(page, '#snackbar'))
    .toEqual(SNACKBAR_GONE);
  await setLanguage(page, language);
  const pt = language === 'pt-BR';
  const edit = pt ? 'Editar favorito' : 'Edit favorite';
  await openFavorites(page);
  await page.getByRole('button', { name: `${edit}: Home` }).click();
  const sheet = page.getByRole('dialog', { name: edit });
  await sheet.locator('#favorite-name').fill('My home');
  const other = await page.context().newPage();
  await mockServices(other);
  await other.goto(`${base}plan`);
  await setLanguage(other, language);
  await openFavorites(other);
  await expectSaved(other, { places: 1 });
  if (remove) {
    const label = pt ? 'Excluir favorito' : 'Delete favorite';
    await other.getByRole('button', { name: `${label}: Home` }).click();
    await expectSaved(other, { places: 0 });
  }
  await other.close();
  return { sheet, id, edit, save: pt ? 'Salvar' : 'Save' };
}

for (const [language, said, width] of [
  ['en-US', 'This favorite was deleted in another tab.', 1280],
  ['pt-BR', 'Este favorito foi excluído em outra aba.', 320],
] as const)
  test(`saving the edit of a favorite another tab deleted says so and writes nothing (${language}, ${width} px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 640 });
    const { sheet, id, edit, save } = await editBesideTab(page, language, true);
    // Tab A saves: the sheet stays open with the reason, and no success.
    await hearSnackbar(page);
    await sheet.getByRole('button', { name: save, exact: true }).click();
    const error = sheet.locator('#favorite-error');
    await expect(error).toHaveText(said);
    await expect(sheet).toBeVisible();
    // The reason wraps inside the sheet, never past it.
    const [box, within] = await Promise.all([
      error.boundingBox(),
      sheet.boundingBox(),
    ]);
    expect(box!.x).toBeGreaterThanOrEqual(within!.x);
    expect(box!.x + box!.width).toBeLessThanOrEqual(within!.x + within!.width);
    expect(await error.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(
      true,
    );
    expect(await snackbarShown(page, '#snackbar')).toEqual(SNACKBAR_GONE);
    expect(await heard(page)).toEqual([]);
    // The list is read again: the deleted row leaves it.
    await expectSaved(page, { places: 0 });
    await expect(
      page.getByRole('button', { name: `${edit}: Home` }),
    ).toHaveCount(0);
    // Nothing was written: only the mark of the deletion stays, and the
    // favorite does not come back on reload.
    const onlyMark = async () =>
      expect(await libraryEntry(page, 'favorites')).toEqual([
        { id, deleted: true, changedAt: expect.any(String) as unknown },
      ]);
    await onlyMark();
    await page.reload();
    await openFavorites(page);
    await expectSaved(page, { places: 0 });
    await onlyMark();
  });

test('saving the edit of a favorite another tab left alone saves it under its id', async ({
  page,
}) => {
  const { sheet, id, save } = await editBesideTab(page, 'en-US', false);
  await sheet.getByRole('button', { name: save, exact: true }).click();
  await expect(sheet).toBeHidden();
  // Its row shows it: said, with no bar.
  await expect
    .poll(() => snackbarShown(page, '#snackbar'))
    .toEqual({ bars: 0, said: 'Favorite saved on this device.' });
  await expect(page.locator('#favorite-list .library-open strong')).toHaveText(
    'My home',
  );
  expect(await libraryEntry(page, 'favorites', 'my home')).toMatchObject({
    id,
    name: 'My home',
  });
  expect(await libraryEntry(page, 'favorites', 'home')).toBeNull();
});

test('Add favorite in Favorite places starts an empty sheet, and the menu lists favorites in their own section', async ({
  page,
}) => {
  await routed(page);
  await openFavorites(page);
  await expect(page.locator('#favorite-list .hint')).toHaveText(
    'No favorites. Add one here.',
  );
  await page.getByRole('button', { name: 'Add favorite' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add favorite' });
  const where = sheet.locator('#favorite-where');
  await expect(where).toHaveValue('');
  // Nothing is focused on opening, so the phone keyboard stays down; the
  // icon choices need no visible label.
  await expect(sheet).toBeFocused();
  expect(
    (await sheet.locator('legend').boundingBox())!.height,
  ).toBeLessThanOrEqual(1);
  await expect(sheet.getByRole('group', { name: 'Icon' })).toBeAttached();
  // No place yet: the sheet asks for one.
  await sheet.locator('#favorite-name').fill('Bakery');
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet.locator('#favorite-error')).toHaveText(
    'Choose the place from the search, or paste coordinates.',
  );
  await where.fill('-22.95, -43.2');
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet).toBeHidden();
  await expectSaved(page, { places: 1 });
  await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
    'Favorite saved on this device.',
  );
  // The route is unchanged, and the point menu shows the favorite under
  // its heading, below the commands, with its place on a second line.
  await expect(page.locator('#location-0')).toHaveValue(start);
  await openArea(page, 'plan');
  await page.locator('#location-1').focus();
  const list = page.locator('#suggestions-1');
  await expect(list.locator('.suggestion-heading')).toHaveText('Favorites');
  const favorite = menu(page, 1).filter({ hasText: 'Bakery' });
  await expect(favorite.locator('small')).toHaveText('-22.95000, -43.20000');
  await expect(
    list.locator('.suggestion-heading ~ .suggestion-action'),
  ).toHaveCount(0);
});

test('favorites travel in the backup and import on another device', async ({
  page,
  browser,
}) => {
  await routed(page);
  await saveFavorite(page, 0, 'Home');
  await expectSaved(page, { places: 1 });
  // The backup lives in Settings.
  await openArea(page, 'settings');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#backup-routes').click(),
  ]);
  const backup = await readFile(await download.path());
  const json = JSON.parse(backup.toString()) as {
    format: string;
    version: number;
    favorites: { name: string }[];
  };
  expect([json.format, json.version]).toEqual(['nautavo-library', 1]);
  expect(json.favorites.map((f) => f.name)).toEqual(['Home']);
  // A fresh browser profile, as another device.
  const other = await browser.newPage();
  await other.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(other);
  await other.goto(`${base}plan`);
  await setLanguage(other, 'en-US');
  await openArea(other, 'settings');
  await other.locator('#restore-routes').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: backup,
  });
  await expect(other.locator('#backup-status')).toHaveText(
    'Imported 0 routes and 1 favorite. Existing names were kept.',
  );
  await expectSaved(other, { places: 1 });
  await other.close();
});

for (const [width, language] of [
  [320, 'pt-BR'],
  [1280, 'en-US'],
] as const)
  test(`a long favorite name fits the menu and the library at ${width}px in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await routed(page);
    if (language === 'pt-BR') await setLanguage(page, 'pt-BR');
    const long = 'Casa da avó na Estrada das Paineiras, depois do mirante';
    await saveFavorite(page, 0, long, language === 'pt-BR' ? 'Salvar' : 'Save');
    await expectSaved(page, { places: 1 });
    await page.locator('#location-1').focus();
    const option = menu(page, 1).filter({ hasText: 'Casa da avó' });
    await expect(option).toBeVisible();
    const fits = (selector: string) =>
      page.locator(selector).evaluateAll((items) =>
        items.flatMap((e) => {
          const box = e.getBoundingClientRect();
          return box.width && box.right > innerWidth + 0.5
            ? [e.textContent]
            : [];
        }),
      );
    expect(await fits('#suggestions-1 [role=option]')).toEqual([]);
    await page.keyboard.press('Escape');
    await openSavedRoutes(page);
    await openFavorites(page);
    expect(await fits('.library-row, .library-row button')).toEqual([]);
    // The sheet fits too, with its three icon choices on one row.
    // Edit: the first action after the name, in either language.
    await page
      .locator('#favorite-list .library-row button:not(.library-open)')
      .first()
      .click();
    expect(
      await fits('#favorite-dialog, #favorite-dialog .favorite-kind'),
    ).toEqual([]);
    const tops = await page
      .locator('.favorite-kind')
      .evaluateAll((e) =>
        e.map((k) => Math.round(k.getBoundingClientRect().top)),
      );
    expect(new Set(tops).size).toBe(1);
    // The place field's placeholder is read whole, not cut (#212).
    const where = page.locator('#favorite-where');
    await where.fill('');
    const room = await where.evaluate((input: HTMLInputElement) => {
      const style = getComputedStyle(input);
      const context = document.createElement('canvas').getContext('2d')!;
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      return (
        input.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight) -
        context.measureText(input.placeholder).width
      );
    });
    expect(room).toBeGreaterThan(0);
    // The name takes at most two lines (then shortened), beside its buttons.
    const lines = await page
      .locator('#favorite-list .library-open strong')
      .evaluate(
        (e) =>
          e.getBoundingClientRect().height /
          parseFloat(getComputedStyle(e).lineHeight),
      );
    expect(lines).toBeLessThan(2.5);
  });

for (const [width, height, language] of [
  [320, 640, 'pt-BR'],
  [360, 740, 'en-US'],
  [390, 844, 'en-US'],
  [844, 390, 'pt-BR'],
  [430, 932, 'pt-BR'],
  [1280, 800, 'en-US'],
  [1280, 800, 'pt-BR'],
] as const)
  test(`Saved routes with none saved show Navi and one line, then the list once one is saved, at ${width}px in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await routed(page);
    if (language === 'pt-BR') await setLanguage(page, 'pt-BR');
    await openSavedRoutes(page);
    const empty = page.locator('#saved-list .library-empty');
    await expect(empty).toBeVisible();
    // Navi is decorative: an empty alt, and her picture loaded.
    const art = empty.locator('img');
    await expect(art).toHaveAttribute('alt', '');
    await expect
      .poll(() => art.evaluate((e: HTMLImageElement) => e.naturalWidth))
      .toBeGreaterThan(0);
    await expect(empty.locator('.library-empty-title')).toHaveText(
      language === 'pt-BR' ? 'Nenhuma rota salva' : 'No saved routes',
    );
    // Everything fits the panel, centered, with nothing over anything.
    const outside = await page
      .locator('.library-empty, .library-empty > *')
      .evaluateAll((items: Element[]) => {
        const panel = document
          .querySelector('#saved-area')!
          .getBoundingClientRect();
        return items.flatMap((e): string[] => {
          const box = e.getBoundingClientRect();
          return box.width &&
            (box.left < panel.left - 0.5 || box.right > panel.right + 0.5)
            ? [e.className]
            : [];
        });
      });
    expect(outside).toEqual([]);
    const centers = await empty.locator('> *:visible').evaluateAll((items) =>
      items.map((e) => {
        const box = e.getBoundingClientRect();
        return Math.round(box.left + box.width / 2);
      }),
    );
    expect(Math.max(...centers) - Math.min(...centers)).toBeLessThanOrEqual(1);
    const tops = await empty.locator('> *:visible').evaluateAll((items) =>
      items.map((e) => {
        const box = e.getBoundingClientRect();
        return [box.top, box.bottom];
      }),
    );
    for (let i = 1; i < tops.length; i++)
      expect(tops[i][0]).toBeGreaterThanOrEqual(tops[i - 1][1] - 0.5);
    // A saved route replaces it with the list, and deleting it brings it back.
    await openArea(page, 'plan');
    await saveRoute(page, 'Weekend route');
    await expectSaved(page, { routes: 1 });
    await expect(empty).toHaveCount(0);
    await expect(page.locator('#saved-list .library-row')).toHaveCount(1);
    await openSavedRoutes(page);
    await page
      .locator('#saved-list .library-row button:not(.library-open)')
      .click();
    await expect(empty).toBeVisible();
  });

test('Saved routes say storage failed instead of showing none saved', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { value: undefined });
  });
  await page.goto(`${base}plan`);
  await setLanguage(page, 'en-US');
  await openSavedRoutes(page);
  await expect(page.locator('#library-status')).toHaveText(
    'Local route storage is unavailable in this browser.',
  );
  await expect(page.locator('#saved-list .library-empty')).toHaveCount(0);
});

test('a deleted favorite comes back exactly with Undo, said in Favorite places', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await routed(page);
  await saveFavorite(page, 1, 'Grumari beach');
  const saved = (await libraryEntry(page, 'favorites', 'grumari beach')) as {
    id: string;
  };
  expect(saved).toMatchObject({ name: 'Grumari beach', kind: 'place' });
  await openFavorites(page);
  // Each row: the name as its main button, and 44 px icon actions.
  const row = page.locator('#favorite-list .library-row');
  await expect(row.locator('.library-open')).toHaveAccessibleName(
    'Show on map: Grumari beach',
  );
  for (const button of await row.getByRole('button').all()) {
    const box = (await button.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
  }
  await page
    .getByRole('button', { name: 'Delete favorite: Grumari beach' })
    .click();
  await expectSaved(page, { places: 0 });
  expect(await libraryEntry(page, 'favorites', 'grumari beach')).toBeNull();
  // Only the mark of the deletion stays: no name or place.
  const [mark] = (await libraryEntry(page, 'favorites')) as {
    changedAt: string;
  }[];
  expect(mark).toEqual({
    id: saved.id,
    deleted: true,
    changedAt: expect.any(String) as unknown,
  });
  const message = page.locator('#favorite-status');
  await expect(message).toContainText('Favorite deleted.');
  await message.getByRole('button', { name: 'Undo' }).click();
  await expect(message).toHaveText('Favorite restored.');
  await expectSaved(page, { places: 1 });
  // Back with its id, changed after its deletion.
  const restored = (await libraryEntry(page, 'favorites', 'grumari beach')) as {
    changedAt: string;
  };
  expect(restored).toEqual({ ...saved, changedAt: restored.changedAt });
  expect(restored.changedAt >= mark.changedAt).toBe(true);
});

// A list of the library that could not be read (#453): the last list read
// stays, and no backup is made from what shows.

const READ_FAILED = 'Could not read all data. No backup was saved.';
const READ_AGAIN = 'All data was read. Tap Save backup again.';
/**
 * From the next page load, every read of `stores` fails, as blocked or
 * broken storage, until `readsWork` lets them through again.
 */
const failReadsFrom = (page: Page, stores: Store[]) =>
  page.addInitScript(failReads, stores);
/** Reads fail no more (`failReadsFrom`). */
const readsWork = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { failing: Failing }).failing.clear(),
  );
/** A device holding one saved route and one favorite, whose reads of `stores` fail. */
async function failing(
  browser: Browser,
  stores: Store[],
  options: Parameters<typeof device>[1] = {},
) {
  const page = await device(browser, {
    rows: { routes: [record()], favorites: [favorite()] },
    ...options,
  });
  await failReadsFrom(page, stores);
  await page.reload();
  return page;
}
/** Counts the downloads of `page` from now on. */
function downloads(page: Page) {
  const seen: string[] = [];
  page.on('download', (download) => seen.push(download.suggestedFilename()));
  return seen;
}
/**
 * Taps Save backup with a list unread: nothing is saved, Settings stays open
 * with the focus on Save backup, and the snackbar says so.
 */
async function notSaved(page: Page, message = 'Backup not saved') {
  await page.locator('#backup-routes').click();
  const bar = page.locator('#snackbar .snackbar-bar');
  await expect(bar).toHaveAttribute('data-kind', 'error');
  await expect(bar.locator('.snackbar-message')).toHaveText(message);
  await expect(page.locator('#settings-area')).toBeVisible();
  await expect(page.locator('#backup-routes')).toBeFocused();
  // In place once it has slid in.
  await bar.evaluate((element) =>
    Promise.all(element.getAnimations().map((a) => a.finished)),
  );
  return bar;
}
/** The backup Save backup gives, as the names it holds. */
async function savedBackup(page: Page) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#backup-routes').click(),
  ]);
  const json = JSON.parse(await readFile(await download.path(), 'utf8')) as {
    routes: { name: string }[];
    favorites: { name: string }[];
  };
  return {
    routes: json.routes.map((r) => r.name),
    favorites: json.favorites.map((f) => f.name),
  };
}

for (const language of ['en-US', 'pt-BR'] as const)
  test(`Import backup draws a page an arrow enters, apart from Save backup and Import in Plan (${language})`, async ({
    browser,
  }) => {
    const page = await failing(browser, [], { language });
    const upload = page.locator('label:has(#import) svg');
    await expect(upload).toHaveClass(/icon-upload/);
    const uploadDrawing = await upload.innerHTML();
    await openArea(page, 'settings');
    const save = page.locator('#backup-routes'),
      restore = page.locator('label:has(#restore-routes)');
    const download = save.locator('svg');
    await expect(download).toHaveClass(/icon-download/);
    const icon = restore.locator('svg');
    await expect(icon).toHaveClass(/icon-import/);
    await expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(
      new Set([
        uploadDrawing,
        await download.innerHTML(),
        await icon.innerHTML(),
      ]).size,
    ).toBe(3);
    await expect(page.locator('#restore-routes')).toHaveAccessibleName(
      language === 'pt-BR' ? 'Importar backup' : 'Import backup',
    );
    // Each on one line, their icons of one size in one column.
    for (const width of [320, 360, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const [own, other] = await Promise.all(
        [icon, download].map((svg) => svg.boundingBox()),
      );
      expect(own).toMatchObject({ x: other!.x, width: 20, height: 20 });
      const rows = await Promise.all(
        [save, restore].map(async (row) => (await row.boundingBox())!.height),
      );
      expect(rows[1]).toBe(rows[0]);
    }
  });

for (const stores of [
  ['favorites'],
  ['routes'],
  ['routes', 'favorites'],
] as Store[][])
  test(`a failed read of ${stores.join(' and ')} saves no backup, says so at once, and the next one after reading again holds everything`, async ({
    browser,
  }) => {
    const page = await failing(browser, stores);
    const seen = downloads(page);
    await openArea(page, 'saved');
    if (stores.includes('favorites')) {
      // Never read: no "No favorites", but the error.
      await expect(page.locator('#favorite-status')).toHaveText(
        'Could not access favorites.',
      );
      await expect(page.locator('#favorite-list')).toBeEmpty();
    } else {
      await expectSaved(page, { places: 1 });
      await expect(page.locator('#favorite-status')).toBeEmpty();
    }
    if (stores.includes('routes')) {
      await expect(page.locator('#library-status')).toHaveText(
        'Local route storage is unavailable in this browser.',
      );
      await expect(page.locator('#saved-list .library-empty')).toHaveCount(0);
    } else {
      await expectSaved(page, { routes: 1 });
      await expect(page.locator('#library-status')).toBeEmpty();
    }
    // Settings says it before any tap, and a tap saves nothing.
    await openArea(page, 'settings');
    await expect(page.locator('#backup-status')).toHaveText(READ_FAILED);
    await notSaved(page);
    await page.waitForTimeout(1000);
    expect(seen).toEqual([]);
    await expect(page.locator('#backup-status')).toHaveText(READ_FAILED);
    // Storage works again: a tap reads the lists again, and saves nothing
    // yet; Save backup tapped again saves both.
    await readsWork(page);
    await notSaved(page);
    await expect(page.locator('#backup-status')).toHaveText(READ_AGAIN);
    await expectSaved(page, { places: 1 });
    await expectSaved(page, { routes: 1 });
    expect(seen).toEqual([]);
    expect(await savedBackup(page)).toEqual({
      routes: ['Weekend'],
      favorites: ['Home'],
    });
    await expect(page.locator('#backup-status')).toBeEmpty();
    await expect(page.locator('#favorite-status')).toBeEmpty();
    await expect(page.locator('#library-status')).toBeEmpty();
    await page.context().close();
  });

test('a read that fails after one that worked keeps the last lists on screen and saves no backup', async ({
  browser,
}) => {
  const page = await failing(browser, []);
  const seen = downloads(page);
  await openArea(page, 'saved');
  await expectSaved(page, { routes: 1 });
  await expectSaved(page, { places: 1 });
  // Storage breaks; a backup restored then is written, but the lists
  // cannot be read again.
  await page.evaluate(() =>
    ['routes', 'favorites'].forEach((store) =>
      (window as unknown as { failing: Failing }).failing.add(store),
    ),
  );
  await openArea(page, 'settings');
  await page.locator('#restore-routes').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        format: 'nautavo-library',
        version: 1,
        routes: [{ ...record(), id: undefined, name: 'Coast ride' }],
        favorites: [],
      }),
    ),
  });
  // The import tells its own result, and Save backup what it cannot do.
  await expect(page.locator('#backup-status')).toHaveText(
    'Imported 1 route. Existing names were kept.',
  );
  await notSaved(page);
  await expect(page.locator('#backup-status')).toHaveText(READ_FAILED);
  await page.waitForTimeout(1000);
  expect(seen).toEqual([]);
  // Settings closed, the notice stays on the planner until its ×.
  await page.keyboard.press('Escape');
  await page.locator('#snackbar .snackbar-dismiss').click();
  expect(await snackbarShown(page, '#snackbar')).toEqual(SNACKBAR_GONE);
  await expectSaved(page, { routes: 1 });
  await expect(page.locator('#saved-list')).toContainText('Weekend');
  await expectSaved(page, { places: 1 });
  await expect(page.locator('#favorite-list')).toContainText('Home');
  await expect(page.locator('#favorite-status')).toHaveText(
    'Could not access favorites.',
  );
  await page.context().close();
});

test('a tap that cannot read again saves nothing, and the words beside Save backup stay after the snackbar leaves', async ({
  browser,
}) => {
  const page = await failing(browser, ['routes']);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const seen = downloads(page);
  await page.clock.install();
  await openArea(page, 'settings');
  // A screen reader hears the snackbar only: the words beside Save backup,
  // already there, are left as they are.
  await page.evaluate(() => {
    const seen = { changes: 0 };
    Object.assign(window, { statusChanges: seen });
    new MutationObserver((records) => (seen.changes += records.length)).observe(
      document.getElementById('backup-status')!,
      { childList: true, characterData: true, subtree: true },
    );
  });
  const bar = await notSaved(page);
  // With reduced motion it neither slides nor fades.
  expect(await bar.evaluate((element) => element.getAnimations().length)).toBe(
    0,
  );
  await page.clock.runFor(8000);
  await expect
    .poll(() => snackbarShown(page, '#snackbar'))
    .toEqual(SNACKBAR_GONE);
  await expect(page.locator('#backup-status')).toHaveText(READ_FAILED);
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { statusChanges: { changes: number } })
          .statusChanges.changes,
    ),
  ).toBe(0);
  expect(seen).toEqual([]);
  await page.context().close();
});

test('a library with nothing in it says so, with no error, and has nothing to back up', async ({
  browser,
}) => {
  const page = await device(browser);
  await openArea(page, 'saved');
  await expect(page.locator('#favorite-list')).toHaveText(
    'No favorites. Add one here.',
  );
  await expect(page.locator('#saved-list .library-empty')).toHaveCount(1);
  await expectSaved(page, { routes: 0 });
  await expectSaved(page, { places: 0 });
  for (const status of ['#library-status', '#favorite-status'])
    await expect(page.locator(status)).toBeEmpty();
  await openArea(page, 'settings');
  await expect(page.locator('#backup-routes')).toBeDisabled();
  await expect(page.locator('#backup-status')).toBeEmpty();
  await page.context().close();
});

for (const [width, language, message] of [
  [
    320,
    'pt-BR',
    'Não foi possível ler todos os dados. Nenhum backup foi salvo.',
  ],
  [390, 'en-US', READ_FAILED],
] as const)
  test(`on a device that shares files, a failed read shares nothing, and it says so at ${width}px in ${language}`, async ({
    browser,
  }) => {
    const page = await failing(browser, ['favorites'], {
      touch: true,
      language,
      viewport: { width, height: 640 },
    });
    await page.addInitScript(shareMock);
    await page.reload();
    const seen = downloads(page);
    await openArea(page, 'settings');
    const status = page.locator('#backup-status');
    await expect(status).toHaveText(message);
    // Wrapped inside the sheet, never wider than the page.
    const box = (await status.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await notSaved(
      page,
      language === 'pt-BR' ? 'Backup não salvo' : 'Backup not saved',
    );
    await page.waitForTimeout(1000);
    expect(await sharedFiles(page)).toBeUndefined();
    expect(seen).toEqual([]);
    // A tap reads again, then the next one shares the backup, at once.
    await readsWork(page);
    await notSaved(
      page,
      language === 'pt-BR' ? 'Backup não salvo' : 'Backup not saved',
    );
    await expect(status).toHaveText(
      language === 'pt-BR'
        ? 'Todos os dados foram lidos. Toque em Salvar backup novamente.'
        : READ_AGAIN,
    );
    await page.locator('#backup-routes').click();
    await expect
      .poll(() => sharedFiles(page))
      .toEqual([
        expect.stringMatching(
          /^nautavo-backup-\d{4}-\d\d-\d\d\.json application\/json$/,
        ),
      ]);
    expect(seen).toEqual([]);
    await page.context().close();
  });

/**
 * Save backup refused with Backup at the `scroll` edge of Settings: the
 * snackbar floats at the top of Settings, below the safe area, whole and
 * clear of its title and Close, leaves Save backup a tap, takes a tap on its
 * × only, then
 * leaves on its own, and again by its ×; Settings keeps
 * its places, sizes and scrolling all along. The page clock
 * (`page.clock.install`) moves it on to the snackbar's leaving.
 */
async function floatsOverSettings(
  page: Page,
  message: string,
  scroll: 'start' | 'end',
) {
  await page
    .locator('.settings-backup')
    .evaluate((element, block) => element.scrollIntoView({ block }), scroll);
  const before = await surfaceLayout(page, '#settings-area');
  const bar = await notSaved(page, message);
  // At the top of the window, below the safe area, over the dialog's
  // header for its time.
  await expect
    .poll(() => snackbarPlace(page, '#snackbar', '#settings-area .area-head'))
    .toMatchObject({ belowSafeArea: true, centered: true });
  expect((await bar.boundingBox())!.y).toBeCloseTo(
    8 + (page.viewportSize()!.height === 844 ? 47 : 0),
    0,
  );
  // Said once, its words alone; its × is a named button out of it.
  const pt = message === 'Backup não salvo';
  expect(
    await snackbarSpeech(
      page,
      '#snackbar',
      pt ? 'Dispensar aviso' : 'Dismiss notification',
    ),
  ).toEqual({
    words: 'polite',
    said: message,
    shownWords: 'true',
    dismiss: 'off',
    named: 1,
  });
  // Only its × takes a tap.
  expect(await snackbarTaps(page, '#snackbar')).toEqual({
    dismiss: true,
    through: true,
  });
  const snack = (await bar.boundingBox())!;
  expect(
    await bar.evaluate(
      (e) =>
        e.scrollWidth <= e.clientWidth + 1 &&
        e.scrollHeight <= e.clientHeight + 1,
    ),
  ).toBe(true);
  // Its words on two lines at most.
  expect(snack.height).toBeLessThanOrEqual(72);
  expect(await surfaceLayout(page, '#settings-area')).toEqual(before);
  // What else it floats over for its time; Save backup still takes a tap.
  const under = await controlsUnder(
    page,
    '#snackbar .snackbar-bar',
    '#settings-area',
  );
  expect(
    await page.locator('#backup-routes').evaluate((button) => {
      const box = button.getBoundingClientRect();
      return button.contains(
        document.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2,
        ),
      );
    }),
  ).toBe(true);
  await page.clock.runFor(8000);
  await expect
    .poll(() => snackbarShown(page, '#snackbar'))
    .toEqual(SNACKBAR_GONE);
  expect(await surfaceLayout(page, '#settings-area')).toEqual(before);
  // Its leaving moves no focus.
  await expect(page.locator('#backup-routes')).toBeFocused();
  // Again, dismissed by its ×: gone at once, with the focus back on Save
  // backup and Settings as it was.
  await notSaved(page, message);
  await page.locator('#snackbar .snackbar-dismiss').click();
  expect(await snackbarShown(page, '#snackbar')).toEqual(SNACKBAR_GONE);
  await expect(page.locator('#settings-area')).toBeVisible();
  await expect(page.locator('#backup-routes')).toBeFocused();
  expect(await surfaceLayout(page, '#settings-area')).toEqual(before);
  return { snack, under };
}

test('at 320 px, the notice of Settings leaves no jump in its scrolling, and the focus only where it was on it', async ({
  browser,
}) => {
  const page = await failing(browser, ['favorites'], {
    viewport: { width: 320, height: 568 },
  });
  await page.clock.install();
  await openArea(page, 'settings');
  const dialog = page.locator('#settings-area');
  const bar = page.locator('#snackbar .snackbar-bar');
  const dismiss = page.locator('#snackbar .snackbar-dismiss');
  /** Where the page is scrolled to, and each element of Settings that is
   * scrolled: one added while the test runs (a service's time) is not. */
  const scrolled = () =>
    page.evaluate(() => [
      scrollY,
      ...[
        document.getElementById('settings-area')!,
        ...document.querySelectorAll('#settings-area *:not(#snackbar *)'),
      ]
        .filter((element) => element.scrollTop)
        .map(
          (element) =>
            `${element.id || element.className} ${element.scrollTop}`,
        ),
    ]);
  /** Save backup refused, then Settings scrolled back to its top. */
  const refusedAtTop = async () => {
    await page.locator('#backup-routes').scrollIntoViewIfNeeded();
    await page.locator('#backup-routes').click();
    await expect(bar).toBeVisible();
    await page.evaluate(() =>
      [
        document.getElementById('settings-area')!,
        ...document.querySelectorAll('#settings-area *'),
      ].forEach((element) => (element.scrollTop = 0)),
    );
    // Save backup out of view, below.
    expect(
      (await page.locator('#backup-routes').boundingBox())!.y,
    ).toBeGreaterThan(568);
    return scrolled();
  };
  // Dismissed by its ×: the focus back on Save backup, the scrolling kept.
  let top = await refusedAtTop();
  await dismiss.click();
  await expect(bar).toHaveCount(0);
  await expect(page.locator('#backup-routes')).toBeFocused();
  expect(await scrolled()).toEqual(top);
  // Gone with the focus on its ×: back on Save backup, the scrolling kept.
  top = await refusedAtTop();
  await dismiss.focus();
  await page.clock.runFor(8000);
  await expect(bar).toHaveCount(0);
  await expect(page.locator('#backup-routes')).toBeFocused();
  expect(await scrolled()).toEqual(top);
  // Gone with the focus elsewhere: it stays there.
  top = await refusedAtTop();
  await page.locator('#language').focus({ preventScroll: true } as never);
  await page.clock.runFor(8000);
  await expect(bar).toHaveCount(0);
  await expect(page.locator('#language')).toBeFocused();
  expect(await scrolled()).toEqual(top);
  // Left for Plan and shown again while it shows: readable on the bar, not
  // said again; and once it has gone, Plan shows again.
  await page.locator('#backup-routes').click();
  await expect(bar).toBeVisible();
  await page.clock.runFor(1000);
  await page.locator('#nav-plan').click();
  await expect(dialog).toBeHidden();
  await openArea(page, 'settings');
  await expect(page.locator('#snackbar .snackbar-bar')).toBeVisible();
  await page.clock.runFor(1000);
  // The region stays on the page, its words untouched, so nothing says them
  // again.
  expect(await snackbarShown(page, '#snackbar')).toEqual({
    bars: 1,
    said: 'Backup not saved',
  });
  // Read once: from the status region, the bar's own words hidden beside it.
  await expect(page.locator('#snackbar .snackbar-message')).toHaveAttribute(
    'aria-hidden',
    'true',
  );
  await page.clock.runFor(8000);
  await expect(bar).toHaveCount(0);
  await page.locator('#nav-plan').click();
  await expect(dialog).toBeHidden();
  await page.context().close();
});

for (const language of ['en-US', 'pt-BR'] as const)
  test(`the snackbar floats over Settings and leaves it as it was, on phones and a desktop (${language})`, async ({
    browser,
  }) => {
    test.setTimeout(120000);
    const message =
      language === 'pt-BR' ? 'Backup não salvo' : 'Backup not saved';
    const page = await failing(browser, ['favorites'], {
      touch: true,
      language,
      viewport: { width: 320, height: 568 },
    });
    // Time moves on when the test says (`floatsOverSettings`).
    await page.clock.install();
    const safe = await safeArea(page);
    await openArea(page, 'settings');
    for (const size of SNACKBAR_SIZES)
      for (const scroll of ['start', 'end'] as const) {
        await page.setViewportSize(size);
        await safe.set(size.insets);
        const { snack, under } = await floatsOverSettings(
          page,
          message,
          scroll,
        );
        if (size.width < 760) {
          // The width of the screen less 8 px a side.
          expect(Math.round(snack.width)).toBe(size.width - 16);
        } else {
          // As wide as its words, within the desktop's limits.
          expect(snack.width).toBeGreaterThanOrEqual(344);
          expect(snack.width).toBeLessThanOrEqual(560);
        }
        expect(under).not.toContainEqual(
          expect.stringMatching(/restore|restaurar|backup/i),
        );
      }
    await safe.set(NO_INSETS);
    // Over Close for its time: Close takes a tap again once it has gone,
    // by its × or after its time.
    for (const leave of ['dismiss', 'time'] as const) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator('#backup-routes').click();
      await expect(page.locator('#snackbar .snackbar-bar')).toBeVisible();
      if (leave === 'dismiss')
        await page.locator('#snackbar .snackbar-dismiss').click();
      else await page.clock.runFor(8000);
      await expect(page.locator('#snackbar .snackbar-bar')).toHaveCount(0);
      await page.locator('#nav-plan').click();
      await expect(page.locator('#settings-area')).toBeHidden();
      await openArea(page, 'settings');
    }
    // Closed while it shows, Settings hands it to the planner, and takes it
    // back when it reopens, as it was: shown, not said again.
    const opened = await surfaceLayout(page, '#settings-area');
    await page.locator('#backup-routes').click();
    await expect(page.locator('#snackbar .snackbar-bar')).toBeVisible();
    await page.clock.runFor(1000);
    expect(await snackbarShown(page, '#snackbar')).toEqual({
      bars: 1,
      said: message,
    });
    await page.locator('#nav-plan').click();
    await expect(page.locator('#settings-area')).toBeHidden();
    await expect(page.locator('body > #snackbar .snackbar-bar')).toBeVisible();
    await openArea(page, 'settings');
    await expect(page.locator('#snackbar .snackbar-bar')).toBeVisible();
    await page.clock.runFor(1000);
    // The region stays on the page, its words untouched, so nothing says
    // them again.
    expect(await snackbarShown(page, '#snackbar')).toEqual({
      bars: 1,
      said: message,
    });
    expect(await surfaceLayout(page, '#settings-area')).toEqual(opened);
    await page.context().close();
  });

// What an action says of itself (#501): what shows, what a screen reader is
// told, once, and never a success that was not confirmed.

/** The texts and names these tests read, in both languages. */
const SAID = {
  'en-US': {
    saved: 'Favorite saved on this device.',
    copied: 'Link copied.',
    edit: 'Edit favorite',
    taken: 'A favorite with this name already exists.',
    question:
      'A favorite with this name already exists. Replace it or use another name?',
    rename: 'Use another name',
    replace: 'Replace favorite',
    notStored: 'Could not save the favorite on this device.',
    backup: 'Backup download started.',
    notSaved: 'Backup not saved',
    deletedPlace: 'Favorite deleted.',
    deletedRoute: 'Saved route deleted.',
    undo: 'Undo',
  },
  'pt-BR': {
    saved: 'Favorito salvo neste dispositivo.',
    copied: 'Link copiado.',
    edit: 'Editar favorito',
    taken: 'Já existe um favorito com este nome.',
    question:
      'Já existe um favorito com este nome. Quer substituí-lo ou usar outro nome?',
    rename: 'Usar outro nome',
    replace: 'Substituir favorito',
    notStored: 'Não foi possível salvar o favorito neste dispositivo.',
    backup: 'Download do backup iniciado.',
    notSaved: 'Backup não salvo',
    deletedPlace: 'Favorito excluído.',
    deletedRoute: 'Rota salva excluída.',
    undo: 'Desfazer',
  },
};
const LANGUAGES = ['en-US', 'pt-BR'] as const;
type Said = keyof typeof SAID;
/** A device with a saved route, and Home and Work as favorites. */
const keeping = (
  browser: Browser,
  options: Parameters<typeof device>[1] = {},
) =>
  device(browser, {
    rows: {
      routes: [record()],
      favorites: [favorite(), favorite('Work', uuid(3))],
    },
    ...options,
  });
/** The Edit button of the favorite `name`. */
const editOf = (page: Page, name: string, language: Said = 'en-US') =>
  page.getByRole('button', {
    name: `${SAID[language].edit}: ${name}`,
    exact: true,
  });
/** Copies the saved route's link, whose notice is left showing. */
async function copyLink(page: Page, language: Said) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await openArea(page, 'saved');
  await page.locator('#saved-list .library-open').click();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await exportAs(page, 'share');
  await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
    SAID[language].copied,
  );
}

for (const language of LANGUAGES)
  for (const before of ['no', 'a gone', 'a showing'] as const)
    for (const act of ['edited', 'added'] as const)
      test(`a favorite ${act} after ${before} notice is said once, on the page, after its sheet closed (${language})`, async ({
        browser,
      }) => {
        const say = SAID[language];
        const page = await keeping(browser, { language });
        const bar = page.locator('#snackbar .snackbar-message');
        if (before !== 'no') await copyLink(page, language);
        if (before === 'a gone')
          await page.locator('#snackbar .snackbar-dismiss').click();
        await openFavorites(page);
        const sheet = page.locator('#favorite-dialog');
        if (act === 'added') await page.locator('#add-favorite').click();
        else await editOf(page, 'Home', language).click();
        await expect(sheet).toBeVisible();
        if (act === 'added')
          await sheet.locator('#favorite-where').fill('-22.9, -43.1');
        // The new name puts an edited one after Work.
        const name = act === 'added' ? 'Bakery' : 'Zoo';
        await sheet.locator('#favorite-name').fill(name);
        // Longer in the sheet than a region moved there waits for its words.
        await page.waitForTimeout(150);
        await hearSnackbar(page);
        await sheet.locator('#favorite-save').click();
        await expect(sheet).toBeHidden();
        await expect
          .poll(async () => (await heard(page, say.saved)).length)
          .toBeGreaterThan(0);
        // Nothing else comes, and nothing takes the words away.
        await page.waitForTimeout(300);
        const words = await heard(page, say.saved);
        expect(words).toEqual([
          { text: say.saved, where: 'page', settled: expect.any(Number) },
        ]);
        expect(words[0].settled).toBeGreaterThanOrEqual(99);
        await expect(page.locator('body > #snackbar [role=status]')).toHaveText(
          say.saved,
        );
        // An edit shows in its row alone: a notice showing stays, readable.
        if (act === 'added') await expect(bar).toHaveText(say.saved);
        else if (before === 'a showing') {
          await expect(bar).toHaveText(say.copied);
          await expect(bar).not.toHaveAttribute('aria-hidden');
        } else await expect(bar).toHaveCount(0);
        await expect(page.locator('#favorite-list strong')).toHaveText(
          act === 'added' ? ['Bakery', 'Home', 'Work'] : ['Work', 'Zoo'],
        );
        await expect(
          act === 'added'
            ? page.locator('#add-favorite')
            : editOf(page, 'Zoo', language),
        ).toBeFocused();
      });

test('the words of an edit are still said when the notice showing leaves just before them', async ({
  browser,
}) => {
  const page = await keeping(browser);
  await page.clock.install();
  await pauseClock(page);
  await copyLink(page, 'en-US');
  await openFavorites(page);
  await editOf(page, 'Home').click();
  const sheet = page.locator('#favorite-dialog');
  await sheet.locator('#favorite-name').fill('Zoo');
  await hearSnackbar(page);
  await page.clock.runFor(7950);
  await sheet.locator('#favorite-save').click();
  await expect(sheet).toBeHidden();
  await page.clock.runFor(60);
  expect(await heard(page, SAID['en-US'].saved)).toEqual([]);
  await page.clock.runFor(1000);
  await expect(page.locator('#snackbar .snackbar-bar')).toHaveCount(0);
  expect(await heard(page, SAID['en-US'].saved)).toHaveLength(1);
});

for (const language of LANGUAGES)
  test(`the edit of a favorite to a name in use says why and never that it was saved (${language})`, async ({
    browser,
  }) => {
    const say = SAID[language];
    const page = await keeping(browser, { language });
    await copyLink(page, language);
    await openFavorites(page);
    await editOf(page, 'Home', language).click();
    const sheet = page.locator('#favorite-dialog');
    await sheet.locator('#favorite-name').fill('Work');
    await hearSnackbar(page);
    await sheet.locator('#favorite-save').click();
    await expect(sheet.locator('#favorite-error')).toHaveText(say.taken);
    await expect(sheet.locator('#favorite-name')).toBeFocused();
    await expect(sheet.locator('#favorite-replace')).toBeHidden();
    await page.waitForTimeout(300);
    await expect(sheet).toBeVisible();
    expect(await heard(page)).toEqual([]);
    await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
      say.copied,
    );
  });

/** A backup holding one route more than `keeping` and `failing` have. */
const coastBackup = {
  name: 'backup.json',
  mimeType: 'application/json',
  buffer: Buffer.from(
    JSON.stringify({
      format: 'nautavo-library',
      version: 1,
      routes: [{ ...record(), id: undefined, name: 'Coast ride' }],
      favorites: [],
    }),
  ),
};
for (const stores of [
  ['favorites'],
  ['routes'],
  ['routes', 'favorites'],
] as Store[][])
  test(`what was imported stays said as ${stores.join(' and ')} can be read again`, async ({
    browser,
  }) => {
    const page = await failing(browser, stores);
    await openArea(page, 'settings');
    const status = page.locator('#backup-status');
    await expect(status).toHaveText(READ_FAILED);
    await readsWork(page);
    await page.locator('#restore-routes').setInputFiles(coastBackup);
    await expectSaved(page, { routes: 2, places: 1 });
    await page.waitForTimeout(1000);
    await expect(status).toHaveText(
      'Imported 1 route. Existing names were kept.',
    );
    await expect(status).not.toHaveClass(/error/);
    for (const list of ['#library-status', '#favorite-status'])
      await expect(page.locator(list)).toBeEmpty();
  });

for (const ends of ['well', 'refused'] as const)
  test(`a read that starts to fail after an import ended ${ends} is told in Settings (#563)`, async ({
    browser,
  }) => {
    const page = await failing(browser, []);
    await openArea(page, 'settings');
    const status = page.locator('#backup-status');
    await page
      .locator('#restore-routes')
      .setInputFiles(
        ends === 'well'
          ? coastBackup
          : { ...coastBackup, buffer: Buffer.from('{}') },
      );
    await expect(status).toHaveText(
      ends === 'well'
        ? 'Imported 1 route. Existing names were kept.'
        : 'Could not import this route backup.',
    );
    await expectSaved(page, { routes: ends === 'well' ? 2 : 1, places: 1 });
    // An edit is written, and the list cannot be read after it.
    await page.evaluate(() =>
      (window as unknown as { failing: Failing }).failing.add('favorites'),
    );
    await openFavorites(page);
    await editOf(page, 'Home').click();
    const sheet = page.locator('#favorite-dialog');
    await sheet.locator('#favorite-name').fill('Zoo');
    await sheet.locator('#favorite-save').click();
    await expect(page.locator('#favorite-status')).toHaveText(
      'Could not access favorites.',
    );
    await openArea(page, 'settings');
    await expect(status).toHaveText(READ_FAILED);
  });

test('an import keeps its result though another one chosen meanwhile ended first (#563)', async ({
  browser,
}) => {
  const page = await failing(browser, []);
  await openArea(page, 'settings');
  const status = page.locator('#backup-status');
  // The backup chosen first takes long to be read.
  await page.evaluate(() => {
    const proto = Blob.prototype;
    const text = Object.getOwnPropertyDescriptor(proto, 'text')!
      .value as Blob['text'];
    proto.text = async function () {
      if (this instanceof File && this.name === 'slow.json')
        await new Promise<void>((release) =>
          Object.assign(window, { release }),
        );
      return Reflect.apply(text, this, []);
    };
  });
  const restore = page.locator('#restore-routes');
  await restore.setInputFiles({ ...coastBackup, name: 'slow.json' });
  await expect.poll(() => page.evaluate(() => 'release' in window)).toBe(true);
  await restore.setInputFiles({
    ...coastBackup,
    buffer: Buffer.from('{}'),
  });
  await expect(status).toHaveText('Could not import this route backup.');
  await page.evaluate(() => {
    const { failing, release } = window as unknown as {
      failing: Failing;
      release: () => void;
    };
    failing.add('favorites');
    release();
  });
  const result = 'Imported 1 route. Existing names were kept.';
  await expect(status).toHaveText(result);
  await expect(page.locator('#favorite-status')).toHaveText(
    'Could not access favorites.',
  );
  await page.waitForTimeout(300);
  await expect(status).toHaveText(result);
});

/** The two lists of Saved, as the tests of what a deletion says go over them. */
const LISTS = [
  {
    list: 'routes',
    store: 'routes',
    open: openSavedRoutes,
    rows: '#saved-list .library-row',
    message: '#library-status',
    tab: '#saved-tab-routes',
    deleted: 'deletedRoute',
    unreadable: 'Local route storage is unavailable in this browser.',
  },
  {
    list: 'favorite places',
    store: 'favorites',
    open: openFavorites,
    rows: '#favorite-list .library-row',
    message: '#favorite-status',
    tab: '#saved-tab-places',
    deleted: 'deletedPlace',
    unreadable: 'Could not access favorites.',
  },
] as const;
/** `count` saved routes and as many favorites, in the order of their lists. */
const many = (count: number) => {
  const numbers = Array.from({ length: count }, (_, i) =>
    String(i + 1).padStart(2, '0'),
  );
  return {
    routes: numbers.map((n) => ({
      ...record(),
      id: uuid(100 + Number(n)),
      key: `route ${n}`,
      name: `Route ${n}`,
    })),
    favorites: numbers.map((n) =>
      favorite(`Place ${n}`, uuid(200 + Number(n))),
    ),
  };
};
/** The delete button of the last row of a list. */
const lastDelete = (page: Page, rows: string) =>
  page.locator(rows).last().getByRole('button').last();

for (const { list, store, open, rows, message, deleted, unreadable } of LISTS)
  test(`Undo of a deletion in ${list} outlives a list that cannot be read, and one read again`, async ({
    browser,
  }) => {
    const page = await failing(browser, [], { rows: many(2) });
    await page.clock.install();
    await open(page);
    const line = page.locator(message);
    const undo = line.getByRole('button', { name: 'Undo' });
    await expect(page.locator(rows)).toHaveCount(2);
    await page.evaluate(
      (store) => (window as unknown as { failing: Failing }).failing.add(store),
      store,
    );
    // Deleted, though the list cannot be read after: Undo first, then why.
    await lastDelete(page, rows).click();
    await expect(line).toContainText(SAID['en-US'][deleted]);
    await page.waitForTimeout(500);
    await expect(undo).toBeVisible();
    await expect(line).not.toHaveClass(/error/);
    await page.clock.runFor(8100);
    await expect(undo).toHaveCount(0);
    await expect(line).toHaveText(unreadable);
    await expect(line).toHaveClass(/error/);
    // Read again with the next deletion: its Undo stays, and works.
    await readsWork(page);
    await page.locator(rows).first().getByRole('button').last().click();
    await expect(page.locator(rows)).toHaveCount(0);
    await page.waitForTimeout(500);
    await expect(line).toContainText(SAID['en-US'][deleted]);
    await undo.click();
    await expect(page.locator(rows)).toHaveCount(1);
    await expect(line).toHaveText(/restored\.$/);
  });

for (const language of LANGUAGES)
  test(`Save backup says that its download started, and nothing of a share (${language})`, async ({
    browser,
  }) => {
    const say = SAID[language];
    const page = await keeping(browser, { language });
    const seen = downloads(page);
    const bar = page.locator('#snackbar .snackbar-message');
    const save = page.locator('#backup-routes');
    await openArea(page, 'settings');
    await hearSnackbar(page);
    expect(await savedBackup(page)).toEqual({
      routes: ['Weekend'],
      favorites: ['Home', 'Work'],
    });
    await expect(bar).toHaveText(say.backup);
    await expect
      .poll(async () => (await heard(page, say.backup)).length)
      .toBe(1);
    await expect(save).toBeFocused();
    await page.locator('#snackbar .snackbar-dismiss').click();
    // Through the share sheet: sent, left, and one that failed, which is a
    // download after all.
    const share = (error: string | null) =>
      page.evaluate((error) => {
        const match = window.matchMedia.bind(window);
        window.matchMedia = (query) =>
          query === '(pointer: coarse)'
            ? ({ matches: true } as MediaQueryList)
            : match(query);
        Object.assign(window, { shares: 0 });
        Object.defineProperties(navigator, {
          canShare: { configurable: true, value: () => true },
          share: {
            configurable: true,
            value: () => {
              (window as unknown as { shares: number }).shares++;
              return error
                ? Promise.reject(new DOMException('No', error))
                : Promise.resolve();
            },
          },
        });
      }, error);
    const shares = () =>
      page.evaluate(() => (window as unknown as { shares: number }).shares);
    for (const error of [null, 'AbortError']) {
      await share(error);
      await save.click();
      await expect.poll(shares).toBe(1);
      await page.waitForTimeout(300);
      expect(await snackbarShown(page, '#snackbar')).toEqual(SNACKBAR_GONE);
    }
    expect(seen).toHaveLength(1);
    await share('NotAllowedError');
    await save.click();
    await expect(bar).toHaveText(say.backup);
    // The words come as the page asks for the download, which then starts.
    await expect.poll(() => seen).toHaveLength(2);
    expect(await heard(page, say.backup)).toHaveLength(2);
  });

for (const language of LANGUAGES)
  test(`a refused backup never says that its download started, until one does (${language})`, async ({
    browser,
  }) => {
    const say = SAID[language];
    const page = await failing(browser, ['favorites'], { language });
    await openArea(page, 'settings');
    await hearSnackbar(page);
    await notSaved(page, say.notSaved);
    await readsWork(page);
    await notSaved(page, say.notSaved);
    await expectSaved(page, { routes: 1, places: 1 });
    expect(await heard(page, say.backup)).toEqual([]);
    await savedBackup(page);
    await expect(page.locator('#snackbar .snackbar-message')).toHaveText([
      say.backup,
    ]);
  });

/** Writes of favorites fail in the page as `how` says. */
const failWrites = (page: Page, how: 'at once' | 'full') =>
  page.evaluate((how) => {
    if (how === 'at once') {
      const proto = IDBDatabase.prototype;
      const transaction = Object.getOwnPropertyDescriptor(proto, 'transaction')!
        .value as IDBDatabase['transaction'];
      proto.transaction = function (this: IDBDatabase, names, mode, options) {
        if (mode === 'readwrite')
          throw new DOMException('Internal error', 'UnknownError');
        return Reflect.apply(transaction, this, [names, mode, options]);
      };
      return;
    }
    IDBObjectStore.prototype.put = function (this: IDBObjectStore) {
      const { transaction } = this;
      Object.defineProperty(transaction, 'error', {
        value: new DOMException('Quota exceeded', 'QuotaExceededError'),
      });
      transaction.abort();
      return undefined as never;
    };
  }, how);
for (const language of LANGUAGES)
  for (const how of ['at once', 'full'] as const)
    test(`a favorite that storage refuses (${how}) says so in the language of the page (${language})`, async ({
      browser,
    }) => {
      const say = SAID[language];
      const page = await keeping(browser, { language });
      await page.setViewportSize({ width: 320, height: 640 });
      await openFavorites(page);
      await failWrites(page, how);
      await hearSnackbar(page);
      const before = await libraryEntry(page, 'favorites');
      const sheet = page.locator('#favorite-dialog');
      const [name, where, error] = ['name', 'where', 'error'].map((field) =>
        sheet.locator(`#favorite-${field}`),
      );
      for (const act of ['add', 'edit'] as const) {
        if (act === 'add') await page.locator('#add-favorite').click();
        else await editOf(page, 'Home', language).click();
        await where.fill('-22.9, -43.1');
        await name.fill('Bakery');
        await sheet.locator('#favorite-save').click();
        await expect(error).toHaveText(say.notStored);
        await expect(sheet).toBeVisible();
        await expect(name).toBeFocused();
        await expect(name).toHaveValue('Bakery');
        await expect(where).toHaveValue('-22.90000, -43.10000');
        expect(
          await error.evaluate((e) => e.scrollWidth <= e.clientWidth),
        ).toBe(true);
        // A name in use keeps its own words.
        if (act === 'edit' && how === 'full') {
          await name.fill('Work');
          await sheet.locator('#favorite-save').click();
          await expect(error).toHaveText(say.taken);
        }
        await sheet.locator('#favorite-cancel').click();
      }
      expect(await libraryEntry(page, 'favorites')).toEqual(before);
      expect(await heard(page)).toEqual([]);
    });

/** The most pixels of `part` cut at one of its edges, by the screen or by what
 * scrolls it. */
const cut = (part: Locator) =>
  part.evaluate(
    (element) =>
      new Promise<number>((done) => {
        const seen = new IntersectionObserver(([entry]) => {
          seen.disconnect();
          const { boundingClientRect: whole, intersectionRect: shown } = entry;
          done(
            Math.max(
              shown.top - whole.top,
              whole.bottom - shown.bottom,
              shown.left - whole.left,
              whole.right - shown.right,
            ),
          );
        });
        seen.observe(element);
      }),
  );
/**
 * The most that `cut` may be with no pixel of the screen lost. The message is
 * at half a pixel in its list, under a title 27.5 px tall, and a browser may
 * round where it stays: Chromium 161 cut 0.5 px of it. That changes nothing
 * drawn; 1 px does.
 */
const ROUNDING = 0.75;

/** Whether the focus is on a row, and that control clear of `message`. */
const focusUnder = (page: Page, message: string) =>
  page.evaluate((message) => {
    const box = document.activeElement!.getBoundingClientRect();
    const over = document.querySelector(message)!.getBoundingClientRect();
    return {
      row: !!document.activeElement!.closest('.library-row'),
      clear: box.top >= over.bottom && box.bottom <= innerHeight,
    };
  }, message);

for (const { list, open, rows, message, deleted } of LISTS)
  for (const language of LANGUAGES)
    test(`the last of many ${list} deleted leaves Undo in view, over no focused row (${language})`, async ({
      browser,
    }) => {
      test.setTimeout(90000);
      const page = await device(browser, { rows: many(30), language });
      // Undo stays for as long as the checks take.
      await page.clock.install();
      await pauseClock(page);
      const line = page.locator(message);
      const undo = line.getByRole('button');
      for (const [i, [width, height]] of [
        [320, 568],
        [390, 844],
        [1280, 800],
      ].entries()) {
        await page.setViewportSize({ width, height });
        await open(page);
        const last = lastDelete(page, rows);
        await last.scrollIntoViewIfNeeded();
        await last.click();
        await expect(page.locator(rows)).toHaveCount(29 - i);
        await expect(line).toContainText(SAID[language][deleted]);
        await expect(undo).toHaveText(SAID[language].undo);
        for (const part of [line, undo])
          await expect.poll(() => cut(part)).toBeLessThan(ROUNDING);
        // Half a pixel in all, as Chromium 161 cuts, in a browser that does not.
        const rest = 0.5 - (await cut(line));
        await line.evaluate((element, rest) => {
          element.style.translate = `0 ${-rest}px`;
        }, rest);
        await expect.poll(() => cut(line)).toBeLessThan(ROUNDING);
        await line.evaluate((element) => {
          element.style.translate = '';
        });
        // The list is still at its end, and Undo takes a tap.
        await expect(page.locator(rows).last()).toBeInViewport({ ratio: 1 });
        await undo.click({ trial: true });
        // Up the list by keyboard, no control stops under the message.
        await page.locator(rows).last().getByRole('button').last().focus();
        for (let step = 0; step < 24; step++) {
          await page.keyboard.press('Shift+Tab');
          expect(await focusUnder(page, message)).toEqual({
            row: true,
            clear: true,
          });
        }
        // Back, the message stays at the top of its list.
        await undo.click();
        await expect(page.locator(rows)).toHaveCount(30 - i);
        await expect(undo).toHaveCount(0);
        await page.locator(rows).last().scrollIntoViewIfNeeded();
        await expect(line).not.toBeInViewport();
        await page.locator(rows).first().getByRole('button').last().click();
        await expect(page.locator(rows)).toHaveCount(29 - i);
        await page.clock.runFor(8100);
        await expect(line).toBeEmpty();
      }
    });

for (const { list, open, rows, message, tab } of LISTS)
  test(`the focus goes from the Undo that leaves to the tab of ${list}, and from nowhere else`, async ({
    browser,
  }) => {
    const page = await device(browser, { rows: many(30) });
    await page.clock.install();
    await page.setViewportSize({ width: 390, height: 600 });
    await open(page);
    const undo = page.locator(message).getByRole('button');
    /** Where the row above the deleted one is: the list does not move. */
    const place = async () =>
      Math.round((await page.locator(rows).nth(19).boundingBox())!.y);
    // Pressed.
    await page.locator(rows).nth(20).getByRole('button').last().click();
    await undo.focus();
    const at = await place();
    await page.keyboard.press('Enter');
    await expect(undo).toHaveCount(0);
    await expect(page.locator(tab)).toBeFocused();
    await expect(page.locator(rows)).toHaveCount(30);
    await expect(page.locator(tab)).toBeFocused();
    expect(await place()).toBe(at);
    // Another deletion while it has the focus: it is the new one's Undo.
    await page.locator(rows).nth(20).getByRole('button').last().click();
    await undo.focus();
    await page
      .locator(rows)
      .nth(18)
      .getByRole('button')
      .last()
      .evaluate((button: HTMLElement) => button.click());
    await expect(page.locator(rows)).toHaveCount(28);
    await expect(undo).toBeFocused();
    // Its time up.
    await page.clock.runFor(8100);
    await expect(undo).toHaveCount(0);
    await expect(page.locator(tab)).toBeFocused();
    // The focus elsewhere stays there.
    await page.locator(rows).nth(20).getByRole('button').last().click();
    await expect(undo).toBeVisible();
    const row = page.locator(rows).nth(17).getByRole('button').first();
    await row.focus();
    await page.clock.runFor(8100);
    await expect(undo).toHaveCount(0);
    await expect(row).toBeFocused();
  });

/** Keeps My location waiting until `answerLocation`. */
const holdLocation = (page: Page) =>
  page.addInitScript(() => {
    const asked: { found: PositionCallback; failed: PositionErrorCallback }[] =
      [];
    Object.assign(window, { asked });
    Object.defineProperty(navigator.geolocation, 'getCurrentPosition', {
      value: (found: PositionCallback, failed: PositionErrorCallback) =>
        asked.push({ found, failed }),
    });
  });
/** Answers every My location waiting: at `coord`, or refused. */
const answerLocation = (page: Page, coord: [number, number] | null) =>
  page.evaluate((coord) => {
    const { asked } = window as unknown as {
      asked: { found: PositionCallback; failed: PositionErrorCallback }[];
    };
    for (const { found, failed } of asked.splice(0))
      if (coord)
        found({
          coords: { latitude: coord[0], longitude: coord[1], accuracy: 5 },
        } as GeolocationPosition);
      else failed({ code: 1 } as GeolocationPositionError);
  }, coord);
/** Opens Home's edit and asks for My location in it. */
async function locateHome(page: Page) {
  await editOf(page, 'Home').click();
  const sheet = page.locator('#favorite-dialog');
  await sheet.locator('#favorite-where').focus();
  await sheet.getByRole('option', { name: 'My location' }).click();
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { asked: unknown[] }).asked.length,
      ),
    )
    .toBe(1);
  return sheet;
}
/** Keeps each search waiting, until it is answered with a place or refused. */
async function holdSearches(page: Page) {
  const asked: ((found: boolean) => void)[] = [];
  await page.route(geocodeRoute('search'), async (route) => {
    const found = await new Promise<boolean>((resolve) => asked.push(resolve));
    if (found)
      await route.fulfill({
        json: [{ lat: '-22.9', lon: '-43.1', display_name: 'Rua do Porto' }],
      });
    else await route.fulfill({ status: 502, json: { error: 'upstream' } });
  });
  return asked;
}
/** Leaves the sheet for Work's edit, with a name typed in it. */
async function onToWork(page: Page) {
  const sheet = page.locator('#favorite-dialog');
  await sheet.locator('#favorite-cancel').click();
  await expect(sheet).toBeHidden();
  await editOf(page, 'Work').click();
  await sheet.locator('#favorite-name').fill('Office');
}
/** Work's edit is as `onToWork` left it. */
async function workAsLeft(page: Page) {
  await page.waitForTimeout(300);
  const sheet = page.locator('#favorite-dialog');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('#favorite-name')).toHaveValue('Office');
  await expect(sheet.locator('#favorite-where')).toHaveValue(
    '-22.93000, -43.24000',
  );
  await expect(sheet.locator('#favorite-error')).toBeHidden();
}

test('a location refused late says so only in the favorite sheet that asked for it', async ({
  browser,
}) => {
  const page = await keeping(browser, {
    beforeReload: (page) => void holdLocation(page),
  });
  await openFavorites(page);
  const sheet = await locateHome(page);
  await onToWork(page);
  await answerLocation(page, null);
  await workAsLeft(page);
  await sheet.locator('#favorite-cancel').click();
  await locateHome(page);
  await answerLocation(page, null);
  await expect(sheet.locator('#favorite-error')).toHaveText(
    'Your location is not available.',
  );
});

test('a location found late is the place only of the favorite it was asked for', async ({
  browser,
}) => {
  const page = await keeping(browser, {
    beforeReload: (page) => void holdLocation(page),
  });
  await openFavorites(page);
  const sheet = await locateHome(page);
  await onToWork(page);
  await answerLocation(page, [10, 20]);
  await workAsLeft(page);
  await sheet.locator('#favorite-cancel').click();
  await locateHome(page);
  await answerLocation(page, [10, 20]);
  await expect(sheet.locator('#favorite-where')).toHaveValue(
    '10.00000, 20.00000',
  );
});

test('a search that fails late says so only in the favorite sheet that made it', async ({
  browser,
}) => {
  const page = await keeping(browser);
  const asked: (() => void)[] = [];
  await page.route(geocodeRoute('search'), async (route) => {
    await new Promise<void>((resolve) => asked.push(resolve));
    await route.fulfill({ status: 502, json: { error: 'upstream' } });
  });
  await openFavorites(page);
  const sheet = page.locator('#favorite-dialog');
  const search = async (text: string) => {
    await editOf(page, 'Home').click();
    await sheet.locator('#favorite-where').fill(text);
    await sheet.locator('#favorite-where').press('Enter');
    await expect.poll(() => asked.length).toBe(1);
  };
  const fail = () => asked.pop()!();
  await search('Bakery street');
  await onToWork(page);
  fail();
  await workAsLeft(page);
  await sheet.locator('#favorite-cancel').click();
  await search('Market street');
  fail();
  await expect(sheet.locator('#favorite-error')).toHaveText(
    'Search is unavailable right now.',
  );
});

test('a search or a location left behind says nothing over what the favorite sheet waits for since (#563)', async ({
  browser,
}) => {
  const page = await keeping(browser, {
    beforeReload: (page) => void holdLocation(page),
  });
  const asked = await holdSearches(page);
  await openFavorites(page);
  await editOf(page, 'Home').click();
  const sheet = page.locator('#favorite-dialog'),
    where = sheet.locator('#favorite-where'),
    progress = sheet.locator('#favorite-progress'),
    error = sheet.locator('#favorite-error');
  const search = async (text: string, nth: number) => {
    await where.fill(text);
    await where.press('Enter');
    await expect.poll(() => asked.length).toBe(nth);
  };
  /** The sheet waits for `words`, with no error, also a moment later. */
  const waitsFor = async (words: string) => {
    await page.waitForTimeout(500);
    await expect(progress).toHaveText(words);
    await expect(error).toBeHidden();
  };
  const locate = async () => {
    // Its menu opens as the field takes the focus.
    await sheet.locator('#favorite-name').focus();
    await where.focus();
    await sheet.getByRole('option', { name: 'My location' }).click();
    await expect(progress).toHaveText('Finding your location…');
  };
  // Another search was asked for: it leaves once the first is answered.
  await search('Rua Antiga', 1);
  await where.fill('Rua Nova');
  await where.press('Enter');
  asked[0](false);
  await expect.poll(() => asked.length).toBe(2);
  await waitsFor('Searching…');
  asked[1](true);
  await expect(progress).toHaveText('Choose a place.');
  // Another text was typed.
  await search('Rua do Mar', 3);
  await where.fill('Rua do Mar 2');
  asked[2](false);
  await waitsFor('');
  // My location was chosen, whose answer is still to come.
  for (const found of [false, true]) {
    await search(`Rua do Sol ${found}`, asked.length + 1);
    await locate();
    asked.at(-1)!(found);
    await waitsFor('Finding your location…');
    await answerLocation(page, null);
    await expect(error).toHaveText('Your location is not available.');
  }
  // And a search asked for after My location.
  await locate();
  await search('Rua da Lua', asked.length + 1);
  await answerLocation(page, null);
  await waitsFor('Searching…');
  asked.at(-1)!(true);
  await expect(progress).toHaveText('Choose a place.');
});

/** Keeps what is written to the favorites from ending until `endWrites`. */
const holdWrites = (page: Page) =>
  page.evaluate(() => {
    const held = { on: true, abort: false };
    Object.assign(window, { held });
    const proto = IDBDatabase.prototype;
    const transaction = Object.getOwnPropertyDescriptor(proto, 'transaction')!
      .value as IDBDatabase['transaction'];
    proto.transaction = function (this: IDBDatabase, names, mode, options) {
      const tx = Reflect.apply(transaction, this, [names, mode, options]);
      if (mode !== 'readwrite') return tx;
      const wait = () => {
        if (held.on) tx.objectStore('favorites').count().onsuccess = wait;
        else if (held.abort) tx.abort();
      };
      wait();
      return tx;
    };
  });
const endWrites = (page: Page, abort: boolean) =>
  page.evaluate(
    (abort) =>
      Object.assign((window as unknown as { held: object }).held, {
        on: false,
        abort,
      }),
    abort,
  );
for (const ends of ['well', 'badly'] as const)
  test(`a save that ends late and ${ends} leaves the sheet of another favorite as it is`, async ({
    browser,
  }) => {
    const page = await keeping(browser);
    await openFavorites(page);
    await holdWrites(page);
    const sheet = page.locator('#favorite-dialog');
    await editOf(page, 'Home').click();
    await sheet.locator('#favorite-name').fill('Zoo');
    await sheet.locator('#favorite-save').click();
    await onToWork(page);
    await hearSnackbar(page);
    await endWrites(page, ends === 'badly');
    await workAsLeft(page);
    // It was saved all the same, and that is said; or it was not.
    const saved = ends === 'well';
    expect(await heard(page, SAID['en-US'].saved)).toHaveLength(saved ? 1 : 0);
    await expect(page.locator('#favorite-list strong')).toHaveText(
      saved ? ['Work', 'Zoo'] : ['Home', 'Work'],
    );
  });

for (const language of LANGUAGES) {
  const pt = language === 'pt-BR';
  test(`the favorite sheet says that it searches or finds the location, until it ends (${language}) (#563)`, async ({
    browser,
  }) => {
    const page = await keeping(browser, {
      language,
      beforeReload: (page) => void holdLocation(page),
    });
    const say = pt
      ? {
          searching: 'Buscando…',
          choose: 'Escolha um lugar.',
          failed: 'A busca está indisponível agora.',
          locating: 'Buscando sua localização…',
          refused: 'Sua localização não está disponível.',
          place: 'Minha localização',
        }
      : {
          searching: 'Searching…',
          choose: 'Choose a place.',
          failed: 'Search is unavailable right now.',
          locating: 'Finding your location…',
          refused: 'Your location is not available.',
          place: 'My location',
        };
    const asked = await holdSearches(page);
    await openFavorites(page);
    await editOf(page, 'Home', language).click();
    const sheet = page.locator('#favorite-dialog'),
      where = sheet.locator('#favorite-where'),
      progress = sheet.locator('#favorite-progress'),
      error = sheet.locator('#favorite-error');
    const resting = (await sheet.boundingBox())!.height;
    const search = async (text: string) => {
      await where.fill(text);
      await where.press('Enter');
      await expect(progress).toHaveText(say.searching);
      await expect.poll(() => asked.length).toBe(1);
    };
    await hearPage(page);
    await search('Porto velho');
    await heardOnce(page, say.searching);
    for (const { width, height } of SNACKBAR_SIZES) {
      await page.setViewportSize({ width, height });
      expect(
        await progress.evaluate((e) => {
          const { left, right } = e.getBoundingClientRect();
          return (
            left >= 0 &&
            right <= innerWidth &&
            e.scrollWidth <= e.clientWidth + 1
          );
        }),
      ).toBe(true);
    }
    asked.pop()!(false);
    await expect(error).toHaveText(say.failed);
    await expect(progress).toBeEmpty();
    // The failure goes as another search starts, and its places are told.
    await hearPage(page);
    await search('Rua do Porto');
    await expect(error).toBeHidden();
    asked.pop()!(true);
    await expect(progress).toHaveText(say.choose);
    await heardOnce(page, say.choose);
    await sheet.getByRole('button', { name: /Rua do Porto/ }).click();
    await expect(progress).toBeEmpty();
    // Typing on leaves a search behind, and what it says with it.
    await search('Rua do Mar');
    await where.fill('Rua do Mar 2');
    await expect(progress).toBeEmpty();
    asked.pop()!(true);
    // The same for the location, refused and then found.
    for (const coord of [null, [10, 20] as [number, number]]) {
      await where.fill('');
      // Its menu opens as the field takes the focus.
      await sheet.locator('#favorite-name').focus();
      await where.focus();
      await hearPage(page);
      await sheet.getByRole('option', { name: say.place }).click();
      await expect(progress).toHaveText(say.locating);
      await heardOnce(page, say.locating);
      await answerLocation(page, coord);
      if (!coord) await expect(error).toHaveText(say.refused);
      await expect(progress).toBeEmpty();
    }
    await expect(where).toHaveValue('10.00000, 20.00000');
    // At rest, the sheet is as tall as before.
    await page.setViewportSize({ width: 1280, height: 720 });
    expect((await sheet.boundingBox())!.height).toBeCloseTo(resting, 0);
  });

  test(`a favorite an old tab keeps from being saved says so in the page's language (${language}) (#563)`, async ({
    browser,
  }) => {
    // The storage answers as one that a tab with an older version holds.
    const page = await keeping(browser, {
      language,
      beforeReload: (page) =>
        void page.addInitScript(() => {
          const open = Object.getOwnPropertyDescriptor(
            IDBFactory.prototype,
            'open',
          )!.value as IDBFactory['open'];
          IDBFactory.prototype.open = function (...args) {
            const request = Reflect.apply(open, this, args);
            Object.defineProperties(request, {
              onsuccess: { set: () => undefined },
              onblocked: {
                set: (told: () => void) => setTimeout(told),
              },
            });
            return request;
          };
        }),
    });
    await openFavorites(page);
    await page.locator('#add-favorite').click();
    const sheet = page.locator('#favorite-dialog');
    await sheet.locator('#favorite-where').fill('-22.9, -43.1');
    await sheet.locator('#favorite-name').fill('Porto');
    await sheet.locator('#favorite-save').click();
    await expect(sheet.locator('#favorite-error')).toHaveText(
      pt
        ? 'O armazenamento local de rotas está bloqueado por outra aba.'
        : 'Local route storage is blocked by another tab.',
    );
    await expect(sheet).toBeVisible();
  });

  test(`an import says its result though a list can no longer be read (${language}) (#563)`, async ({
    browser,
  }) => {
    const page = await failing(browser, [], { language });
    await openArea(page, 'settings');
    const status = page.locator('#backup-status');
    await expect(page.locator('#backup-routes')).toBeEnabled();
    const file = {
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          format: 'nautavo-library',
          version: 1,
          routes: [],
          favorites: [{ name: 'Porto', coord: [-22.9, -43.1] }],
        }),
      ),
    };
    // Its reads fail from here on, and its writes work.
    await page.evaluate(() =>
      (window as unknown as { failing: Failing }).failing.add('favorites'),
    );
    await hearPage(page);
    await page.locator('#restore-routes').setInputFiles(file);
    const result = pt
      ? '0 rotas importadas e 1 favorito. Os nomes existentes foram mantidos.'
      : 'Imported 0 routes and 1 favorite. Existing names were kept.';
    await expect(status).toHaveText(result);
    await page.waitForTimeout(500);
    await expect(status).toHaveText(result);
    // Save backup still tells what it cannot do, as it is tapped.
    const refused = pt
      ? 'Não foi possível ler todos os dados. Nenhum backup foi salvo.'
      : READ_FAILED;
    expect(await said(page)).not.toContain(refused);
    await page.locator('#backup-routes').click();
    await expect(status).toHaveText(refused);
    // And the import did what it said.
    await readsWork(page);
    expect(await libraryEntry(page, 'favorites', 'porto')).toBeTruthy();
  });
}

// A favorite added under a name in use (#563): the sheet asks, and only
// Replace favorite writes over the one that has it.

/** The id of Home, as `keeping` has it. */
const HOME_ID = uuid(2);
/** The parts of the favorite's sheet. */
const sheetOf = (page: Page) => {
  const part = (name: string) => page.locator(`#favorite-${name}`);
  return {
    sheet: part('dialog'),
    where: part('where'),
    name: part('name'),
    error: part('error'),
    save: part('save'),
    rename: part('rename'),
    replace: part('replace'),
    cancel: part('cancel'),
  };
};
/** Fills Add favorite with `name`, at 10, 20, and presses Save. */
async function add(page: Page, name: string) {
  const parts = sheetOf(page);
  await page.locator('#add-favorite').click();
  await parts.where.fill('10, 20');
  await parts.name.fill(name);
  await parts.save.click();
  return parts;
}
/** The sheet asks: its question in place of Save. */
async function asks(page: Page, language: Said = 'en-US') {
  const { error, save, rename, replace } = sheetOf(page);
  await expect(error).toHaveText(SAID[language].question);
  await expect(rename).toHaveText(SAID[language].rename);
  await expect(replace).toHaveText(SAID[language].replace);
  await expect(rename).toBeFocused();
  await expect(save).toBeHidden();
}
/** The sheet asks nothing: Save is back. */
async function asksNothing(page: Page) {
  const { error, save, rename, replace } = sheetOf(page);
  await expect(save).toBeVisible();
  for (const part of [error, rename, replace]) await expect(part).toBeHidden();
}
/** Waits until a press answers the question: it is not the one that asked. */
const answerable = (page: Page) => page.waitForTimeout(REPEAT_MS + 100);
async function replaceIt(page: Page) {
  await answerable(page);
  await sheetOf(page).replace.click();
}
const kept = (page: Page) =>
  libraryEntry(page, 'favorites') as Promise<Record<string, unknown>[]>;

for (const language of LANGUAGES)
  test(`a favorite added under a name in use is asked about, and only Replace favorite replaces it (${language}) (#563)`, async ({
    browser,
  }) => {
    const page = await keeping(browser, { language });
    await openFavorites(page);
    const before = await kept(page);
    await hearPage(page);
    // The same name as the storage compares it.
    const { sheet, name, cancel, replace } = await add(page, '  ＨＯＭＥ ');
    await asks(page, language);
    expect(
      (await said(page)).filter((text) => text === SAID[language].question),
    ).toHaveLength(1);
    expect(await kept(page)).toEqual(before);
    // Left by Cancel or Escape, all is as it was, and nothing is asked next.
    await cancel.click();
    await expect(sheet).toBeHidden();
    expect(await kept(page)).toEqual(before);
    await page.locator('#add-favorite').click();
    await asksNothing(page);
    await cancel.click();
    await add(page, 'home');
    await asks(page, language);
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    // Or by leaving the page.
    await add(page, 'home');
    await asks(page, language);
    await page.reload();
    await openFavorites(page);
    expect(await kept(page)).toEqual(before);
    // The press that asked, repeated on what took its place, replaces nothing,
    // nor does Enter in the name again.
    await add(page, 'home');
    await asks(page, language);
    await replace.evaluate((button: HTMLElement) => button.click());
    await name.press('Enter');
    await asks(page, language);
    expect(await kept(page)).toEqual(before);
    await hearSnackbar(page);
    await replaceIt(page);
    await expect(sheet).toBeHidden();
    await expect
      .poll(async () => (await heard(page, SAID[language].saved)).length)
      .toBe(1);
    const [home, work] = await kept(page);
    expect(work).toEqual(before[1]);
    expect(home).toEqual({
      ...before[0],
      name: 'home',
      coord: [10, 20],
      updatedAt: home.changedAt,
      changedAt: expect.any(String) as unknown,
    });
    expect(home.changedAt).not.toBe(before[0].changedAt);
    await expect(page.locator('#add-favorite')).toBeFocused();
  });

test('another name saves beside the one in use, and the question goes with the name it was asked about (#563)', async ({
  browser,
}) => {
  const page = await keeping(browser);
  await openFavorites(page);
  const before = await kept(page);
  const { sheet, name, where, save, rename, error } = await add(page, 'Home');
  await asks(page);
  await answerable(page);
  await rename.click();
  await asksNothing(page);
  await expect(name).toBeFocused();
  await expect(where).toHaveValue('10.00000, 20.00000');
  // Selected, so what is typed takes its place.
  await page.keyboard.type('Work');
  await expect(name).toHaveValue('Work');
  await save.click();
  await asks(page);
  // Typed over, or changed by the icon.
  await name.fill('Works');
  await asksNothing(page);
  await name.fill('Work');
  await save.click();
  await asks(page);
  await sheet.getByText('Home', { exact: true }).click();
  await expect(name).toHaveValue('Home');
  await asksNothing(page);
  // Another message takes its place.
  await save.click();
  await asks(page);
  await where.fill('ab');
  await where.press('Enter');
  await expect(error).toHaveText('Enter a place or valid coordinates.');
  await expect(save).toBeVisible();
  await expect(rename).toBeHidden();
  await where.fill('10, 20');
  await name.fill('Home by the sea');
  await save.click();
  await expect(sheet).toBeHidden();
  const after = await kept(page);
  expect(after).toHaveLength(3);
  expect(after).toEqual(expect.arrayContaining(before));
});

for (const [how, press] of [
  [
    'pressed twice',
    async (page: Page) => {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(150);
      await page.keyboard.press('Enter');
    },
  ],
  [
    'held down',
    async (page: Page) => {
      // Longer than a press counts as the last one repeated.
      for (const until = Date.now() + REPEAT_MS * 2; Date.now() < until;) {
        await page.keyboard.down('Enter');
        await page.waitForTimeout(33);
      }
      await page.keyboard.up('Enter');
    },
  ],
] as const)
  test(`Enter ${how} asks about a name in use once, and leaves the question to be answered (#563)`, async ({
    browser,
  }) => {
    const page = await keeping(browser);
    await openFavorites(page);
    const before = await kept(page);
    const { where, name } = sheetOf(page);
    await page.locator('#add-favorite').click();
    await where.fill('10, 20');
    await name.fill('Home');
    await hearPage(page);
    await press(page);
    await page.waitForTimeout(300);
    await asks(page);
    expect(
      (await said(page)).filter((text) => text === SAID['en-US'].question),
    ).toHaveLength(1);
    expect(await kept(page)).toEqual(before);
  });

for (const by of ['keyboard', 'mouse', 'touch'] as const)
  test(`one press answers the question about a name in use, by ${by} (#563)`, async ({
    browser,
  }) => {
    const page = await keeping(browser, { touch: by === 'touch' });
    await openFavorites(page);
    const { sheet, name, save, rename, replace } = await add(page, 'Home');
    const press = async (button: Locator) => {
      await answerable(page);
      if (by === 'touch') await button.tap();
      else if (by === 'mouse') await button.click();
      else {
        await button.focus();
        await page.keyboard.press('Enter');
      }
    };
    await asks(page);
    await press(rename);
    await asksNothing(page);
    await expect(name).toBeFocused();
    await save.click();
    await asks(page);
    await press(replace);
    await expect(sheet).toBeHidden();
    expect(await libraryEntry(page, 'favorites', 'home')).toMatchObject({
      id: HOME_ID,
      coord: [10, 20],
    });
  });

test('Save pressed twice keeps one favorite and asks nothing (#563)', async ({
  browser,
}) => {
  const page = await keeping(browser);
  await openFavorites(page);
  await holdWrites(page);
  await hearPage(page);
  const { sheet, save } = await add(page, 'Bakery');
  await save.click();
  await endWrites(page, false);
  await expect(sheet).toBeHidden();
  await page.waitForTimeout(300);
  expect((await kept(page)).map(({ name }) => name).sort()).toEqual([
    'Bakery',
    'Home',
    'Work',
  ]);
  expect(await said(page)).not.toContain(SAID['en-US'].question);
});

/** Does `act` with the library in another tab of `page`'s device. */
async function inAnotherTab(
  page: Page,
  act: (library: typeof import('../src/saved-routes')) => Promise<unknown>,
) {
  const tab = await anotherTab(page, new CookieJar());
  await (await libraryOf(tab)).evaluate(act);
  await tab.close();
}
test('what another tab did to the name is seen as the favorite is saved, and never lost (#563)', async ({
  browser,
}) => {
  const page = await keeping(browser);
  await openFavorites(page);
  const parts = sheetOf(page);
  const places = async () =>
    Object.fromEntries(
      (await kept(page)).map(({ name, coord }) => [name ?? 'deleted', coord]),
    ) as Record<string, unknown>;
  const [was] = await kept(page);
  const HOME = was.coord;
  // Taken there while the sheet was open here, with a list that has it not.
  await page.locator('#add-favorite').click();
  await inAnotherTab(page, (library) => library.saveFavorite('Gym', [1, 2]));
  await parts.where.fill('10, 20');
  await parts.name.fill('Gym');
  await parts.save.click();
  await asks(page);
  await parts.cancel.click();
  await expect(page.locator('#favorite-list strong')).toHaveText([
    'Gym',
    'Home',
    'Work',
  ]);
  expect(await places()).toEqual({ Home: HOME, Work: HOME, Gym: [1, 2] });
  // Changed there after the question: asked again, and then replaced.
  await add(page, 'Home');
  await asks(page);
  await inAnotherTab(page, async (library) => {
    const home = (await library.listFavorites()).find((f) => f.key === 'home')!;
    await library.editFavorite(home.id, 'Home', 'home', [3, 4]);
  });
  await replaceIt(page);
  await asks(page);
  expect(await places()).toMatchObject({ Home: [3, 4] });
  await replaceIt(page);
  await expect(parts.sheet).toBeHidden();
  expect(await places()).toMatchObject({ Home: [10, 20] });
  expect(await libraryEntry(page, 'favorites', 'home')).toMatchObject({
    id: HOME_ID,
  });
  // Another one has the name by then: asked again too.
  await add(page, 'Home');
  await asks(page);
  await inAnotherTab(page, async (library) => {
    const home = (await library.listFavorites()).find((f) => f.key === 'home')!;
    await library.editFavorite(home.id, 'Old home', 'home', [5, 6]);
    await library.saveFavorite('Home', [7, 8]);
  });
  await replaceIt(page);
  await asks(page);
  await parts.cancel.click();
  expect(await places()).toMatchObject({ Home: [7, 8], 'Old home': [5, 6] });
  // Renamed there: it stays, and this one is new.
  await add(page, 'Old home');
  await asks(page);
  await inAnotherTab(page, async (library) => {
    const old = (await library.listFavorites()).find(
      (f) => f.key === 'old home',
    )!;
    await library.editFavorite(old.id, 'First home', 'home', [5, 6]);
  });
  await replaceIt(page);
  await expect(parts.sheet).toBeHidden();
  expect(await places()).toMatchObject({
    'First home': [5, 6],
    'Old home': [10, 20],
  });
  // Deleted there: a new one again, and the mark of the deletion stays.
  await add(page, 'First home');
  await asks(page);
  await inAnotherTab(page, async (library) => {
    const first = (await library.listFavorites()).find(
      (f) => f.key === 'first home',
    )!;
    await library.deleteFavorite(first.id);
  });
  await replaceIt(page);
  await expect(parts.sheet).toBeHidden();
  const rows = await kept(page);
  expect(rows.find(({ id }) => id === HOME_ID)).toEqual({
    id: HOME_ID,
    deleted: true,
    changedAt: expect.any(String) as unknown,
  });
  expect(rows.find(({ name }) => name === 'First home')).toMatchObject({
    coord: [10, 20],
  });
});

test('a replacement that storage refuses changes nothing and says why, and offline all is the same with no request (#563)', async ({
  browser,
}) => {
  const page = await keeping(browser);
  await openFavorites(page);
  const before = await kept(page);
  // The map has its style and tiles: what it asks for is over.
  await mapReady(page);
  await page.context().setOffline(true);
  // All but the site's own files, which a busy machine loads ahead late.
  const files = new URL('/assets/', base).href;
  const requests: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(files)) requests.push(request.url());
  });
  const { sheet, error, save, replace, cancel } = await add(page, 'Home');
  await asks(page);
  await replaceIt(page);
  await expect(sheet).toBeHidden();
  const replaced = await kept(page);
  expect(replaced[0]).toMatchObject({ id: before[0].id, coord: [10, 20] });
  expect(requests).toEqual([]);
  await add(page, 'Home');
  await asks(page);
  await failWrites(page, 'full');
  await replaceIt(page);
  await expect(error).toHaveText(SAID['en-US'].notStored);
  await expect(save).toBeVisible();
  await expect(replace).toBeHidden();
  await cancel.click();
  expect(await kept(page)).toEqual(replaced);
});

/** Draws the whole page in `font`. */
const inFont = (page: Page, font: string) =>
  page.evaluate((font) => {
    const style = new CSSStyleSheet();
    style.replaceSync(`* { font-family: "${font}" !important; }`);
    document.adoptedStyleSheets = [style];
  }, font);

for (const language of LANGUAGES)
  test(`the question about a name in use fits every screen, its buttons within reach (${language}) (#563)`, async ({
    browser,
  }) => {
    const page = await keeping(browser, { language });
    for (const font of ['', 'DejaVu Sans'])
      for (const [width, height] of [
        [320, 568],
        [360, 640],
        [390, 844],
        [430, 932],
        [844, 390],
        [1440, 900],
      ]) {
        await page.setViewportSize({ width, height });
        await openFavorites(page);
        if (font) await inFont(page, font);
        const { sheet, error, rename, replace, cancel } = await add(
          page,
          'Home',
        );
        await asks(page, language);
        const at = `${width} px ${font}`;
        for (const part of [error, rename, replace, cancel])
          expect(
            await part.evaluate((element) => ({
              whole:
                element.scrollWidth <= element.clientWidth + 1 &&
                element.scrollHeight <= element.clientHeight + 1,
              within:
                element.getBoundingClientRect().left >= 0 &&
                element.getBoundingClientRect().right <= innerWidth,
            })),
            at,
          ).toEqual({ whole: true, within: true });
        // What is asked and its two answers are in view as it is asked.
        for (const part of [error, rename, replace])
          await expect(part, at).toBeInViewport({ ratio: 1 });
        for (const button of [rename, replace, cancel]) {
          const { height } = (await button.boundingBox())!;
          expect(height, at).toBeGreaterThanOrEqual(44);
          // One line each.
          expect(height, at).toBeLessThan(60);
        }
        await cancel.click();
        await expect(sheet).toBeHidden();
      }
  });

for (const { list, store, open, rows, message, deleted } of LISTS) {
  test(`the time of Undo in ${list} stops while the page is hidden, and goes on as it returns (#563)`, async ({
    browser,
  }) => {
    const page = await device(browser, { rows: many(2) });
    await page.clock.install();
    await pauseClock(page);
    await open(page);
    const line = page.locator(message);
    const undo = line.getByRole('button', { name: 'Undo' });
    await lastDelete(page, rows).click();
    await expect(line).toContainText(SAID['en-US'][deleted]);
    await page.clock.runFor(3000);
    await setHidden(page, true);
    await page.clock.runFor(60_000);
    await setHidden(page, false);
    // What was left, not all of it again.
    await page.clock.runFor(4900);
    await expect(undo).toBeVisible();
    await page.clock.runFor(200);
    await expect(line).toBeEmpty();
    await expect(page.locator(rows)).toHaveCount(1);
  });

  test(`an Undo in ${list} that waited while hidden restores the entry, never over one another tab saved under its name (#563)`, async ({
    browser,
  }) => {
    const page = await device(browser, { rows: many(2) });
    await page.clock.install();
    await open(page);
    const line = page.locator(message);
    const undo = line.getByRole('button', { name: 'Undo' });
    const all = () => libraryEntry(page, store) as Promise<{ id: string }[]>;
    const before = await all();
    const away = async (act?: Parameters<typeof inAnotherTab>[1]) => {
      await lastDelete(page, rows).click();
      await expect(undo).toBeVisible();
      await setHidden(page, true);
      await page.clock.runFor(60_000);
      if (act) await inAnotherTab(page, act);
      await setHidden(page, false);
      await undo.click();
    };
    await away();
    await expect(line).toHaveText(/restored\.$/);
    expect((await all()).map(({ id }) => id)).toEqual(
      before.map(({ id }) => id),
    );
    await away(
      store === 'favorites'
        ? (library) => library.saveFavorite('Place 02', [1, 2])
        : async (library) => {
            const [route] = await library.listSavedRoutes();
            await library.saveNamedRoute(
              { ...route.state, name: 'Route 02' },
              route.route,
            );
          },
    );
    await expect(line).toHaveText(/ with this name already exists\.$/);
    const after = await all();
    expect(after).toHaveLength(3);
    expect(after.find(({ id }) => id === before[1].id)).toHaveProperty(
      'deleted',
      true,
    );
  });
}

test('an Enter still held does nothing in the favorite sheet, whatever it shows (#563)', async ({
  browser,
}) => {
  const page = await keeping(browser);
  await openFavorites(page);
  const { sheet, where, name, error } = sheetOf(page);
  await page.locator('#add-favorite').click();
  await where.fill('10, 20');
  await name.fill('');
  // The first of them saves, and is refused; a name typed since is not saved.
  await page.keyboard.down('Enter');
  await expect(error).toHaveText('Name the favorite before saving.');
  await name.fill('Bakery');
  for (let i = 0; i < 5; i++) await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await page.waitForTimeout(300);
  await expect(sheet).toBeVisible();
  expect(await kept(page)).toHaveLength(2);
  await page.keyboard.press('Enter');
  await expect(sheet).toBeHidden();
  expect(await kept(page)).toHaveLength(3);
});

// Favorites deleted in a row share one Undo (#563); saved routes do not.

/** What the line of the favorites says, in both languages. */
const ROW = {
  'en-US': {
    deleted: (n: number) => `${n} favorites deleted.`,
    restored: (n: number) =>
      n === 1 ? '1 favorite restored.' : `${n} favorites restored.`,
    another: 'Another could not be deleted.',
    taken: (names: string) => `Could not restore, name in use: ${names}.`,
    failed: (names: string) => `Could not restore, storage failed: ${names}.`,
  },
  'pt-BR': {
    deleted: (n: number) => `${n} favoritos excluídos.`,
    restored: (n: number) =>
      n === 1 ? '1 favorito restaurado.' : `${n} favoritos restaurados.`,
    another: 'Não foi possível excluir outro.',
    taken: (names: string) =>
      `Não foi possível restaurar, nome em uso: ${names}.`,
    failed: (names: string) =>
      `Não foi possível restaurar, falha no armazenamento: ${names}.`,
  },
};
/** The line of the favorites and its Undo. */
const undoOf = (page: Page) => {
  const line = page.locator('#favorite-status');
  return { line, undo: line.getByRole('button') };
};
/** Deletes the favorites `names`, one after another. */
async function deleteAll(page: Page, ...names: string[]) {
  for (const name of names) {
    const row = page
      .locator('#favorite-list .library-row')
      .filter({ has: page.getByText(name, { exact: true }) });
    await row.getByRole('button').last().click();
    await expect(row).toHaveCount(0);
  }
}
/** The favorites kept, those deleted apart, without their last change. */
const lasting = async (page: Page): Promise<Record<string, unknown>[]> =>
  (await kept(page))
    .filter(({ deleted }) => !deleted)
    .map((row) => ({ ...row, changedAt: undefined }));
const shownNames = (page: Page) =>
  page.locator('#favorite-list strong').allTextContents();
/** Keeping a favorite with one of `names` fails, as in a full storage. */
const refuse = (page: Page, ...names: string[]) =>
  page.evaluate((names) => {
    const proto = IDBObjectStore.prototype;
    const put = Object.getOwnPropertyDescriptor(proto, 'put')!
      .value as IDBObjectStore['put'];
    proto.put = function (this: IDBObjectStore, value: { name?: string }) {
      if (names.includes(value.name ?? 'deleted')) {
        this.transaction.abort();
        return {} as IDBRequest<IDBValidKey>;
      }
      return Reflect.apply(put, this, [value]);
    };
  }, names);

for (const language of LANGUAGES)
  test(`favorites deleted in a row come back whole with one Undo, for 8 s after the last (${language}) (#563)`, async ({
    browser,
  }) => {
    const say = ROW[language];
    const { favorites } = many(4);
    favorites[1] = { ...favorites[1], kind: 'home', place: 'Rua do Porto, 1' };
    const page = await device(browser, { language, rows: { favorites } });
    await page.clock.install();
    await pauseClock(page);
    await openFavorites(page);
    const { line, undo } = undoOf(page);
    const before = await lasting(page);
    const order = await shownNames(page);
    await hearPage(page);
    await deleteAll(page, 'Place 03');
    await expect(line).toContainText(SAID[language].deletedPlace);
    await page.clock.runFor(5000);
    await deleteAll(page, 'Place 02');
    await expect(line).toContainText(say.deleted(2));
    await page.clock.runFor(5000);
    await deleteAll(page, 'Place 01');
    await expect(line).toContainText(say.deleted(3));
    // From the last one, and stopped while the page is hidden.
    await page.clock.runFor(4000);
    await setHidden(page, true);
    await page.clock.runFor(60_000);
    await setHidden(page, false);
    await page.clock.runFor(3900);
    await expect(undo).toHaveCount(1);
    // Pressed twice, it restores once.
    await undo.evaluate((button: HTMLElement) => {
      button.click();
      button.click();
    });
    await expect(line).toHaveText(say.restored(3));
    await expect(undo).toHaveCount(0);
    expect(await lasting(page)).toEqual(before);
    expect(await kept(page)).toHaveLength(4);
    await expect.poll(() => shownNames(page)).toEqual(order);
    await expect
      .poll(async () =>
        (await said(page)).filter((words) => words === say.restored(3)),
      )
      .toHaveLength(1);
    // Another begins with the next one, and its time takes it away.
    await deleteAll(page, 'Place 04');
    await expect(line).toContainText(SAID[language].deletedPlace);
    await page.clock.runFor(8100);
    await expect(line).toBeEmpty();
    await deleteAll(page, 'Place 01');
    await expect(line).toContainText(SAID[language].deletedPlace);
    await undo.click();
    await expect(line).toHaveText(
      language === 'pt-BR' ? 'Favorito restaurado.' : 'Favorite restored.',
    );
    await expect
      .poll(() => shownNames(page))
      .toEqual(order.filter((name) => name !== 'Place 04'));
    // Left with an Undo showing, they stay deleted.
    await deleteAll(page, 'Place 01', 'Place 02');
    await page.reload();
    await openFavorites(page);
    await expect(line).toBeEmpty();
    expect(await shownNames(page)).toEqual(['Place 03']);
  });

for (const language of LANGUAGES)
  test(`an Undo of several favorites brings back those it can and names the others (${language}) (#563)`, async ({
    browser,
  }) => {
    const say = ROW[language];
    const page = await device(browser, {
      language,
      rows: { favorites: many(4).favorites },
    });
    await openFavorites(page);
    const { line, undo } = undoOf(page);
    const before = await lasting(page);
    await deleteAll(page, 'Place 01', 'Place 02', 'Place 03', 'Place 04');
    // One name is taken in another tab, and one favorite cannot be kept.
    await inAnotherTab(page, (library) =>
      library.saveFavorite('place 02', [1, 2]),
    );
    await refuse(page, 'Place 03');
    await undo.click();
    await expect(line).toHaveText(
      [say.restored(2), say.taken('Place 02'), say.failed('Place 03')].join(
        ' ',
      ),
    );
    await expect(line).toHaveClass(/error/);
    await expect(undo).toHaveCount(0);
    const after = await lasting(page);
    expect(after).toHaveLength(3);
    expect(after).toEqual(expect.arrayContaining([before[0], before[3]]));
    expect(after.find(({ name }) => name === 'place 02')).toMatchObject({
      coord: [1, 2],
    });
    for (const { id } of before.slice(1, 3))
      expect((await kept(page)).find((row) => row.id === id)).toEqual({
        id,
        deleted: true,
        changedAt: expect.any(String) as unknown,
      });
    // None of them back: only why.
    await refuse(page, 'Place 01', 'Place 04');
    await deleteAll(page, 'Place 01', 'Place 04');
    await undo.click();
    await expect(line).toHaveText(say.failed('Place 04, Place 01'));
    await expect.poll(() => shownNames(page)).toEqual(['place 02']);
  });

test('two favorites deleted under one name: the last comes back, and the other is named (#563)', async ({
  browser,
}) => {
  const page = await keeping(browser);
  await openFavorites(page);
  await deleteAll(page, 'Home');
  await add(page, 'Home');
  await expect.poll(() => shownNames(page)).toEqual(['Home', 'Work']);
  await deleteAll(page, 'Home');
  const { line, undo } = undoOf(page);
  await undo.click();
  await expect(line).toHaveText(
    [ROW['en-US'].restored(1), ROW['en-US'].taken('Home')].join(' '),
  );
  expect(await libraryEntry(page, 'favorites', 'home')).toMatchObject({
    coord: [10, 20],
  });
});

test('a deletion that fails leaves the Undo of those before, and one another tab made is not in it (#563)', async ({
  browser,
}) => {
  const page = await device(browser, {
    rows: { favorites: many(5).favorites },
  });
  await page.clock.install();
  await pauseClock(page);
  await openFavorites(page);
  const { line, undo } = undoOf(page);
  await deleteAll(page, 'Place 01', 'Place 02');
  // Deleted there, while the list here still shows it.
  await inAnotherTab(page, async (library) => {
    const { id } = (await library.listFavorites()).at(-1)!;
    await library.deleteFavorite(id);
  });
  await deleteAll(page, 'Place 05');
  await expect(line).toContainText(ROW['en-US'].deleted(2));
  await page.clock.runFor(6000);
  await refuse(page, 'deleted');
  await page
    .getByRole('button', { name: 'Delete favorite: Place 03', exact: true })
    .click();
  await expect(line).toContainText(
    `${ROW['en-US'].deleted(2)} ${ROW['en-US'].another}`,
  );
  // It began no time of its own.
  await page.clock.runFor(1900);
  await undo.click();
  await expect(line).toHaveText(ROW['en-US'].restored(2));
  await expect
    .poll(() => shownNames(page))
    .toEqual(['Place 01', 'Place 02', 'Place 03', 'Place 04']);
  // With no Undo showing, a failure is said as before.
  await page
    .getByRole('button', { name: 'Delete favorite: Place 03', exact: true })
    .click();
  await expect(line).toHaveText('Could not access favorites.');
});

test('a favorite deleted while an Undo restores the ones before has an Undo of its own after it (#563)', async ({
  browser,
}) => {
  const page = await device(browser, {
    rows: { favorites: many(4).favorites },
  });
  await openFavorites(page);
  const { line, undo } = undoOf(page);
  await deleteAll(page, 'Place 01', 'Place 02');
  await holdWrites(page);
  await undo.click();
  await page
    .getByRole('button', { name: 'Delete favorite: Place 04', exact: true })
    .click();
  await endWrites(page, false);
  await expect(line).toContainText(SAID['en-US'].deletedPlace);
  await expect
    .poll(() => shownNames(page))
    .toEqual(['Place 01', 'Place 02', 'Place 03']);
  await page.waitForTimeout(300);
  await undo.click();
  await expect(line).toHaveText('Favorite restored.');
  await expect.poll(() => shownNames(page)).toHaveLength(4);
});

test('saved routes deleted in a row keep an Undo each, for the last one alone (#563)', async ({
  browser,
}) => {
  const page = await device(browser, { rows: many(3) });
  await openSavedRoutes(page);
  const line = page.locator('#library-status');
  const names = page.locator('#saved-list strong');
  const last = async () => (await names.allTextContents()).at(-1)!;
  await lastDelete(page, '#saved-list .library-row').click();
  await expect(names).toHaveCount(2);
  const second = await last();
  await lastDelete(page, '#saved-list .library-row').click();
  await expect(names).toHaveCount(1);
  await expect(line).toContainText(SAID['en-US'].deletedRoute);
  await line.getByRole('button', { name: 'Undo' }).click();
  await expect(line).toHaveText('Saved route restored.');
  await expect(names).toHaveCount(2);
  expect(await last()).toBe(second);
  // Each list has its own: a favorite's leaves a route's as it is.
  await lastDelete(page, '#saved-list .library-row').click();
  await openFavorites(page);
  await deleteAll(page, 'Place 01', 'Place 02');
  await openSavedRoutes(page);
  await expect(line).toContainText(SAID['en-US'].deletedRoute);
  await expect(line.getByRole('button')).toBeVisible();
});

for (const language of LANGUAGES)
  for (const font of ['', 'DejaVu Sans'])
    test(`what Undo says of several favorites fits every screen, with long names (${language}, ${font || 'the font here'}) (#563)`, async ({
      browser,
    }) => {
      test.setTimeout(60_000);
      const say = ROW[language];
      const long = [
        'Casa da avó na Estrada das Paineiras, depois do mirante',
        'W'.repeat(160),
      ];
      for (const [width, height] of [
        [320, 568],
        [390, 844],
        [844, 390],
        [1440, 900],
      ]) {
        const page = await device(browser, {
          language,
          viewport: { width, height },
          rows: {
            favorites: [
              ...many(30).favorites,
              ...long.map((name, i) => favorite(name, uuid(300 + i))),
            ],
          },
        });
        await openFavorites(page);
        if (font) await inFont(page, font);
        const { line, undo } = undoOf(page);
        const at = `${width} px ${font}`;
        // Up the list by keyboard, no control stops under the message.
        const upTheList = async () => {
          const rows = page.locator('#favorite-list .library-row');
          await rows.last().getByRole('button').last().focus();
          for (let step = 0; step < 24; step++) {
            await page.keyboard.press('Shift+Tab');
            expect(await focusUnder(page, '#favorite-status'), at).toEqual({
              row: true,
              clear: true,
            });
          }
        };
        // How far it goes past its sides, or the screen's.
        const past = () =>
          line.evaluate((element) => {
            const { left, right } = element.getBoundingClientRect();
            return Math.max(
              -left,
              right - innerWidth,
              element.scrollWidth - element.clientWidth,
              0,
            );
          });
        await deleteAll(
          page,
          ...many(12)
            .favorites.slice(2)
            .map(({ name }) => name),
        );
        await refuse(page, 'deleted');
        await lastDelete(page, '#favorite-list .library-row').click();
        await expect(line).toContainText(`${say.deleted(10)} ${say.another}`);
        for (const part of [line, undo])
          await expect.poll(() => cut(part), at).toBeLessThan(ROUNDING);
        expect(await past(), at).toBeLessThanOrEqual(1);
        await upTheList();
        await page.reload();
        await openFavorites(page);
        if (font) await inFont(page, font);
        await deleteAll(page, ...long, 'Place 01');
        await expect(line).toContainText(say.deleted(3));
        // On one line, beside its button.
        expect(
          await line.evaluate((element) => {
            const text = document.createRange();
            text.selectNodeContents(element.firstChild!);
            return text.getClientRects().length;
          }),
          at,
        ).toBe(1);
        expect(await past(), at).toBeLessThanOrEqual(1);
        await refuse(page, ...long);
        await undo.click();
        await expect(line).toHaveText(
          `${say.restored(1)} ${say.failed([...long].reverse().join(', '))}`,
        );
        expect(await past(), at).toBeLessThanOrEqual(1);
        // It leaves room for the list under it.
        expect((await line.boundingBox())!.height, at).toBeLessThanOrEqual(
          height * 0.4 + 1,
        );
        await upTheList();
        await page.context().close();
      }
    });
