import { readFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import {
  base,
  libraryEntry,
  mockRouting,
  saveRoute,
  setLanguage,
  openSavedRoutes,
} from './app-helpers';
import { mockBasemap } from './map-helpers';

const start = '-22.930929, -43.238286',
  end = '-23.050160, -43.535240';

test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(page);
  await mockRouting(page);
});

/** A routed pair of points, then the point menu of field `i` opened. */
async function routed(page: Page) {
  await page.goto(base);
  await setLanguage(page, 'en');
  await page.locator('#location-0').fill(start);
  await page.locator('#location-1').fill(end);
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
}
const menu = (page: Page, i: number) =>
  page.locator(`#suggestions-${i}`).getByRole('option');
/**
 * Saves the place of field `i` as a favorite with Add favorite, in Favorite
 * places, leaving that section as it was.
 */
async function saveFavorite(
  page: Page,
  i: number,
  name: string,
  save = 'Save',
  kind?: string,
) {
  const where = await page.locator(`#location-${i}`).inputValue();
  const section = page.locator('.favorites');
  const open = await section.evaluate((e) => (e as HTMLDetailsElement).open);
  if (!open) await section.locator('> summary').click();
  await page.locator('#add-favorite').click();
  const sheet = page.locator('#favorite-dialog');
  await expect(sheet).toBeVisible();
  await sheet.locator('#favorite-where').fill(where);
  if (kind) await sheet.getByText(kind, { exact: true }).click();
  await sheet.locator('#favorite-name').fill(name);
  await sheet.getByRole('button', { name: save, exact: true }).click();
  await expect(sheet).toBeHidden();
  if (!open) await section.locator('> summary').click();
}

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
  await expect(page.locator('#favorite-status')).toHaveText('Favorite saved.');
  // The point keeps its own text; its menu shows the favorite at its place.
  await expect(page.locator('#location-0')).toHaveValue(start);
  await page.locator('#location-1').focus();
  await page.locator('#location-0').focus();
  await expect(menu(page, 0).filter({ hasText: 'Home' })).toContainText(
    'This point',
  );
  await expect(page.locator('#favorite-count')).toHaveText('(1)');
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
  await openSavedRoutes(page);
  await page.locator('.favorites > summary').click();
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
  await expect(page.locator('#favorite-count')).toHaveText('(0)');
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
  // Favorite places sit right below Saved routes, not inside it.
  await expect(page.locator('.saved-routes .favorites')).toHaveCount(0);
  await page.locator('.favorites > summary').click();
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

test('Add favorite in Favorite places starts an empty sheet, and the menu lists favorites in their own section', async ({
  page,
}) => {
  await routed(page);
  await page.locator('.favorites > summary').click();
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
  await expect(page.locator('#favorite-count')).toHaveText('(1)');
  await expect(page.locator('#favorite-status')).toHaveText('Favorite saved.');
  // The route is unchanged, and the point menu shows the favorite under
  // its heading, below the commands, with its place on a second line.
  await expect(page.locator('#location-0')).toHaveValue(start);
  await page.locator('#location-1').focus();
  const list = page.locator('#suggestions-1');
  await expect(list.locator('.suggestion-heading')).toHaveText(
    'Favorite places',
  );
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
  await expect(page.locator('#favorite-count')).toHaveText('(1)');
  // The backup lives in Settings.
  await page.locator('#open-settings').click();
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
  await other.goto(base);
  await setLanguage(other, 'en');
  await other.locator('#open-settings').click();
  await other.locator('#restore-routes').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: backup,
  });
  await expect(other.locator('#backup-status')).toHaveText(
    'Imported 0 routes and 1 favorite. Existing names were kept.',
  );
  await expect(other.locator('#favorite-count')).toHaveText('(1)');
  await other.close();
});

for (const [width, language] of [
  [320, 'pt'],
  [1280, 'en'],
] as const)
  test(`a long favorite name fits the menu and the library at ${width}px in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await routed(page);
    if (language === 'pt') await setLanguage(page, 'pt');
    const long = 'Casa da avó na Estrada das Paineiras, depois do mirante';
    await saveFavorite(page, 0, long, language === 'pt' ? 'Salvar' : 'Save');
    await expect(page.locator('#favorite-count')).toHaveText('(1)');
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
    await openSavedRoutes(page);
    await page.locator('.favorites > summary').click();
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
  [320, 640, 'pt'],
  [360, 740, 'en'],
  [390, 844, 'en'],
  [844, 390, 'pt'],
  [430, 932, 'pt'],
  [1280, 800, 'en'],
  [1280, 800, 'pt'],
] as const)
  test(`Saved routes with none saved show Navi and one line, then the list once one is saved, at ${width}px in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await routed(page);
    if (language === 'pt') await setLanguage(page, 'pt');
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
      language === 'pt' ? 'Nenhuma rota salva' : 'No saved routes',
    );
    // Back to map only where the panel covers the map, a phone held upright.
    const back = empty.getByRole('button', {
      name: language === 'pt' ? 'Voltar ao mapa' : 'Back to map',
    });
    await expect(back).toBeVisible({ visible: width < 760 });
    // Everything fits the panel, centered, with nothing over anything.
    const outside = await page
      .locator('.library-empty, .library-empty > *')
      .evaluateAll((items: Element[]) => {
        const panel = document
          .querySelector('#route-panel')!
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
    await saveRoute(page, 'Weekend route');
    await expect(page.locator('#saved-count')).toHaveText('(1)');
    await expect(empty).toHaveCount(0);
    await expect(page.locator('#saved-list .library-row')).toHaveCount(1);
    await page
      .locator('#saved-list .library-row button:not(.library-open)')
      .click();
    await expect(empty).toBeVisible();
  });

test('Back to map in empty Saved routes closes the panel, as its handle does', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base);
  await setLanguage(page, 'en');
  await openSavedRoutes(page);
  await page.getByRole('button', { name: 'Back to map' }).click();
  await expect(page.locator('#route-panel')).toBeHidden();
  await expect(page.locator('#panel-toggle')).toHaveAttribute(
    'aria-expanded',
    'false',
  );
});

test('Saved routes say storage failed instead of showing none saved', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { value: undefined });
  });
  await page.goto(base);
  await setLanguage(page, 'en');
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
  await page.locator('.favorites > summary').click();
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
  await expect(page.locator('#favorite-count')).toHaveText('(0)');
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
  await expect(page.locator('#favorite-count')).toHaveText('(1)');
  // Back with its id, changed after its deletion.
  const restored = (await libraryEntry(page, 'favorites', 'grumari beach')) as {
    changedAt: string;
  };
  expect(restored).toEqual({ ...saved, changedAt: restored.changedAt });
  expect(restored.changedAt >= mark.changedAt).toBe(true);
});
