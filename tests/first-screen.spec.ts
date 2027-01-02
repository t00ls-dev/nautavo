import { expect, test, type Locator, type Page } from '@playwright/test';
import { KEPT_WAIT } from '../src/app/first-words';
import { defaults, encodeState } from '../src/core';
import {
  AXE_PROBLEMS,
  KEYBOARD_PROBLEMS,
  knownOn,
  sorted,
  type KnownProblem,
} from './accessibility-problems';
import { activityGpx, ride } from './activity-fixture';
import {
  closeNetwork,
  COMPUTER,
  errorsOf,
  exportAs,
  heard,
  hearSnackbar,
  mapLibrary,
  openArea,
  PHONE,
  previewBase,
  requestsTo,
  routeReady,
  ROUTERS,
  taken,
  travelRoute,
  withoutReact,
} from './app-helpers';
import { axeFindings } from './axe-check';
import { EDITED, fields, NAME, putSaved } from './kept-route';
import { round, settled, tabTo } from './keyboard-round';
import { favorite } from './library-fixture';
import { mapCanvas } from './map-helpers';
import type { Screen, View } from './screens';

// The app (docs/TESTING.md) from its first HTML, made by Astro, until React has
// taken it over; what a phone does with its panel; and its two areas by
// axe-core and by the keyboard.

const WORDS = {
  'en-US': {
    plan: ['Nautavo: Route Planner & GPX Export', 'Plan a route'],
    saved: ['Nautavo: Saved', 'Saved'],
  },
  'pt-BR': {
    plan: ['Nautavo: Planejador de rotas e exportação GPX', 'Planeje uma rota'],
    saved: ['Nautavo: Salvos', 'Salvos'],
  },
  es: {
    plan: [
      'Nautavo: Planificador de rutas y exportación GPX',
      'Planifica una ruta',
    ],
    saved: ['Nautavo: Guardados', 'Guardados'],
  },
  'fr-FR': {
    plan: [
      "Nautavo: Planificateur d'itinéraires et export GPX",
      'Planifier un itinéraire',
    ],
    saved: ['Nautavo: Enregistrés', 'Enregistrés'],
  },
  'de-DE': {
    plan: ['Nautavo: Routenplaner und GPX-Export', 'Route planen'],
    saved: ['Nautavo: Gespeichert', 'Gespeichert'],
  },
  'it-IT': {
    plan: [
      'Nautavo: Pianificatore di percorsi ed esportazione GPX',
      'Pianifica un percorso',
    ],
    saved: ['Nautavo: Salvati', 'Salvati'],
  },
  'nl-NL': {
    plan: ['Nautavo: Routeplanner en GPX-export', 'Route plannen'],
    saved: ['Nautavo: Opgeslagen', 'Opgeslagen'],
  },
  'ja-JP': {
    plan: ['Nautavo: ルート計画とGPXエクスポート', 'ルートを計画'],
    saved: ['Nautavo: 保存済み', '保存済み'],
  },
  'zh-Hans': {
    plan: ['Nautavo: 路线规划与 GPX 导出', '规划路线'],
    saved: ['Nautavo: 已保存', '已保存'],
  },
  'zh-Hant': {
    plan: ['Nautavo: 路線規劃與 GPX 匯出', '規劃路線'],
    saved: ['Nautavo: 已儲存', '已儲存'],
  },
  'th-TH': {
    plan: ['Nautavo: วางแผนเส้นทางและส่งออก GPX', 'วางแผนเส้นทาง'],
    saved: ['Nautavo: ที่บันทึกไว้', 'ที่บันทึกไว้'],
  },
  'ru-RU': {
    plan: [
      'Nautavo: Планировщик маршрутов и экспорт GPX',
      'Спланировать маршрут',
    ],
    saved: ['Nautavo: Сохранённое', 'Сохранённое'],
  },
  'ko-KR': {
    plan: ['Nautavo: 경로 플래너 및 GPX 내보내기', '경로 계획하기'],
    saved: ['Nautavo: 저장됨', '저장됨'],
  },
  'id-ID': {
    plan: ['Nautavo: Perencana Rute & Ekspor GPX', 'Rencanakan rute'],
    saved: ['Nautavo: Tersimpan', 'Tersimpan'],
  },
} as const;
type Language = keyof typeof WORDS;
/** What a part of the page that cannot load says. */
const OFFLINE = 'This needs a connection. Try again when you are back online.';
const TITLE = { plan: '#plan-title', saved: '#saved-title' };

/**
 * Lets the page wait for the words and the other areas for as long as they
 * take: how soon they come is this computer's matter, not the app's.
 */
const waitForKept = (page: Page) =>
  page.addInitScript((limit) => {
    const later = window.setTimeout.bind(window);
    window.setTimeout = ((
      run: TimerHandler,
      ms?: number,
      ...rest: unknown[]
    ) => (ms === limit ? 0 : later(run, ms, ...rest))) as typeof setTimeout;
  }, KEPT_WAIT);
/**
 * How many pixels two pictures of the same size have of clearly another color:
 * the edge of a circle is not always drawn quite alike.
 */
async function changed(page: Page, pictures: Buffer[]) {
  const apart = await page.context().newPage();
  const count = await apart.evaluate(
    async (pictures) => {
      const [before, after] = await Promise.all(
        pictures.map(async (picture) => {
          const image = new Image();
          image.src = `data:image/png;base64,${picture}`;
          await image.decode();
          const { width, height } = image;
          const canvas = new OffscreenCanvas(width, height).getContext('2d')!;
          canvas.drawImage(image, 0, 0);
          return canvas.getImageData(0, 0, width, height);
        }),
      );
      if (before.width !== after.width || before.height !== after.height)
        return Infinity;
      return before.data.filter(
        (value, i) => Math.abs(value - after.data[i]) > 48,
      ).length;
    },
    pictures.map((picture) => picture.toString('base64')),
  );
  await apart.close();
  return count;
}
/** Notes each text the area's title shows, and each move of the page. */
const watchTitle = (page: Page, title: string) =>
  page.addInitScript((title) => {
    const seen = { titles: [] as string[], moves: 0 };
    Object.assign(window, { seen });
    const look = () => {
      const shown = document.querySelector<HTMLElement>(title);
      const text = shown?.checkVisibility({ visibilityProperty: true })
        ? shown.innerText
        : '';
      if (text && seen.titles.at(-1) !== text) seen.titles.push(text);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        seen.moves += (entry as unknown as { value: number }).value;
    }).observe({ type: 'layout-shift', buffered: true });
  }, title);
const titleSeen = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { seen: { titles: string[]; moves: number } }).seen,
  );

// A partial repaint that cuts across a point number can change the color
// of its edge in Chromium. Rasterize whole tiles for both pictures.
const pictureTest = test.extend({
  launchOptions: async ({ launchOptions }, use) => {
    await use({
      ...launchOptions,
      args: [...(launchOptions.args ?? []), '--disable-partial-raster'],
    });
  },
});

for (const { how, language, locale, query, kept } of [
  { how: 'by default', language: 'en-US', locale: 'en-US', query: '' },
  {
    how: 'of its address',
    language: 'pt-BR',
    locale: 'en-US',
    query: '?lang=pt-BR',
  },
  { how: 'of the device', language: 'pt-BR', locale: 'pt-BR', query: '' },
  { how: 'of its address', language: 'es', locale: 'en-US', query: '?lang=es' },
  { how: 'of the device', language: 'es', locale: 'es-MX', query: '' },
  {
    how: 'of its address',
    language: 'fr-FR',
    locale: 'en-US',
    query: '?lang=fr-FR',
  },
  {
    how: 'of its address',
    language: 'de-DE',
    locale: 'en-US',
    query: '?lang=de-DE',
  },
  {
    how: 'of its address',
    language: 'it-IT',
    locale: 'en-US',
    query: '?lang=it-IT',
  },
  {
    how: 'of its address',
    language: 'nl-NL',
    locale: 'en-US',
    query: '?lang=nl-NL',
  },
  {
    how: 'of its address',
    language: 'ja-JP',
    locale: 'en-US',
    query: '?lang=ja-JP',
  },
  {
    how: 'of its address',
    language: 'zh-Hans',
    locale: 'en-US',
    query: '?lang=zh-Hans',
  },
  {
    how: 'of its address',
    language: 'zh-Hant',
    locale: 'en-US',
    query: '?lang=zh-Hant',
  },
  {
    how: 'of its address',
    language: 'th-TH',
    locale: 'en-US',
    query: '?lang=th-TH',
  },
  {
    how: 'of its address',
    language: 'ru-RU',
    locale: 'en-US',
    query: '?lang=ru-RU',
  },
  {
    how: 'of its address',
    language: 'ko-KR',
    locale: 'en-US',
    query: '?lang=ko-KR',
  },
  {
    how: 'of its address',
    language: 'id-ID',
    locale: 'en-US',
    query: '?lang=id-ID',
  },
  {
    how: 'chosen before',
    language: 'en-US',
    locale: 'pt-BR',
    query: '',
    kept: 'en-US',
  },
] satisfies (Record<'how' | 'locale' | 'query', string> & {
  language: Language;
  kept?: string;
})[])
  for (const area of ['plan', 'saved'] as const)
    for (const size of [PHONE, COMPUTER])
      test.describe(() => {
        test.use({ locale });
        const what = `${area} shows its title in the language ${how} (${language}) before React, which changes nothing of it, at ${size.width} px`;
        pictureTest(what, async ({ page }) => {
          const errors = errorsOf(page);
          const [title, heading] = WORDS[language][area];
          await page.setViewportSize(size);
          await closeNetwork(page);
          if (kept)
            await page.addInitScript(
              (kept) => localStorage.setItem('language', kept),
              kept,
            );
          await watchTitle(page, TITLE[area]);
          const react = await withoutReact(page);
          await page.goto(`${previewBase}${area}${query}`, {
            waitUntil: 'commit',
          });
          await expect(page.locator('html')).toHaveAttribute('data-first', '');
          await expect(page.locator(TITLE[area])).toHaveText(heading);
          await expect(page.locator(TITLE[area])).toBeInViewport();
          await expect(page).toHaveTitle(title);
          await expect(page.locator('html')).toHaveAttribute('lang', language);
          await page.evaluate(() => document.fonts.ready);
          const look = async () => ({
            words: await page.locator('#app-nav, #sheet').allInnerTexts(),
            // Nothing is there twice.
            twice: await page.evaluate(() => {
              const ids = [...document.querySelectorAll('[id]')].map(
                (e) => e.id,
              );
              return ids.filter((id, i) => ids.indexOf(id) !== i);
            }),
          });
          await expect(page.locator('.brand img').first()).toHaveJSProperty(
            'complete',
            true,
          );
          const picture = () =>
            page
              .locator(area === 'plan' ? '#sheet' : '#saved-title')
              .screenshot();
          const before = await look();
          const pictured = await picture();
          expect(before.twice).toEqual([]);
          const element = await page.locator(TITLE[area]).elementHandle();
          react();
          await taken(page);
          await mapCanvas(page).waitFor();
          expect(await look()).toEqual(before);
          expect(await changed(page, [pictured, await picture()])).toBe(0);
          // The same element, not another one in its place.
          expect(
            await page
              .locator(TITLE[area])
              .evaluate((now, first) => now === first, element),
          ).toBe(true);
          expect(
            await page.evaluate(() => document.activeElement?.tagName),
          ).toBe('BODY');
          const { titles, moves } = await titleSeen(page);
          expect(titles).toEqual([heading]);
          expect(moves).toBeLessThan(0.01);
          expect(errors).toEqual([]);
        });
      });

for (const { typed, before, after } of [
  { typed: 'partly', before: 'Farol inv', after: 'entado' },
  { typed: 'whole', before: 'Farol inventado', after: '' },
])
  for (const size of [PHONE, COMPUTER])
    test(`what is typed ${typed} before React stays, with the focus, and is searched, at ${size.width} px`, async ({
      page,
    }) => {
      const errors = errorsOf(page);
      await page.setViewportSize(size);
      await closeNetwork(page);
      const searched = requestsTo(page, /photon\.komoot\.io/);
      const react = await withoutReact(page);
      await page.goto(`${previewBase}plan?lang=pt-BR`, { waitUntil: 'commit' });
      const field = page.locator('#location-0');
      await field.click();
      await page.keyboard.type(before);
      // Enter loads nothing.
      await page.keyboard.press('Enter');
      react();
      await taken(page);
      await expect(field).toBeFocused();
      await page.keyboard.type(after);
      await expect(field).toHaveValue('Farol inventado');
      await expect
        .poll(() => searched.map((url) => new URL(url).searchParams.get('q')))
        .toContain('Farol inventado');
      await expect(field).toBeFocused();
      expect(errors).toEqual([]);
    });

test('an area chosen while its file is on the way says it is loading, then shows, and one that failed is asked for again', async ({
  page,
}) => {
  await closeNetwork(page);
  await putSaved(page);
  let fail = () => {};
  const failed = new Promise<void>((resolve) => (fail = resolve));
  const file = '**/assets/app-rest-*.js';
  await page.route(file, async (route) => {
    await failed;
    await route.abort();
  });
  await page.goto(`${previewBase}plan`, { waitUntil: 'domcontentloaded' });
  await taken(page);
  await page.locator('#nav-saved').click();
  await expect(page.locator('#saved-title')).toBeFocused();
  await expect(page.locator('#saved-loading')).toBeVisible();
  fail();
  await expect(page.locator('#saved-offline')).toContainText(
    'needs a connection',
  );
  await page.unroute(file);
  await page.locator('#nav-plan').click();
  await page.locator('#nav-saved').click();
  await expect(page.locator('.library-open')).toBeVisible();
});

/** The words in Portuguese, which no page of `page` gets for now. */
async function withoutWords(page: Page) {
  const file = '**/assets/app-i18n-*.js';
  await page.route(file, (route) => route.abort());
  return () => page.unroute(file);
}
test('a language that cannot load says so in Settings, where it was chosen, and works once it can', async ({
  page,
}) => {
  await closeNetwork(page);
  const words = await withoutWords(page);
  await page.goto(`${previewBase}plan`);
  await taken(page);
  const status = await page.locator('#status').textContent();
  await openArea(page, 'settings');
  await hearSnackbar(page);
  const language = page.locator('#language');
  await language.selectOption('pt-BR');
  const bar = page.locator('#snackbar .snackbar-bar');
  await expect(bar.locator('.snackbar-message')).toHaveText(OFFLINE);
  await expect(bar).toHaveAttribute('data-kind', 'error');
  await expect
    .poll(async () => (await heard(page)).map(({ text }) => text))
    .toEqual([OFFLINE]);
  await expect(language).toHaveValue('en-US');
  await expect(page.locator('#status')).toHaveText(status!);
  // Its × gives the focus back to the choice, which now works.
  await bar.getByRole('button').click();
  await expect(language).toBeFocused();
  await language.selectOption('pt-BR');
  await expect(bar).toBeVisible();
  await words();
  await language.selectOption('pt-BR');
  await expect(page.locator('#settings-title')).toHaveText('Ajustes');
  await expect(language).toHaveValue('pt-BR');
  await expect(bar).toHaveCount(0);
});
for (const query of ['', '?lang=pt-BR'])
  test(`a language that did not load as the page opened at "${query}" comes with a reload`, async ({
    page,
  }) => {
    await closeNetwork(page);
    await page.addInitScript(() => localStorage.setItem('language', 'pt-BR'));
    const words = await withoutWords(page);
    await page.goto(`${previewBase}plan${query}`);
    await taken(page);
    const html = page.locator('html');
    await expect(html).toHaveAttribute('lang', 'en-US');
    await openArea(page, 'settings');
    await expect(html).toHaveAttribute('lang', 'en-US');
    await expect(page).toHaveURL(
      ({ pathname, search }) => pathname + search === '/settings?lang=pt-BR',
    );
    await words();
    await page.reload();
    await expect(html).toHaveAttribute('lang', 'pt-BR');
    await expect(page.locator('#settings-title')).toHaveText('Ajustes');
  });
test('a language that did not load stays in the address through a new route, Back and the links of Help', async ({
  page,
}) => {
  await closeNetwork(page);
  await page.addInitScript(() => localStorage.setItem('language', 'pt-BR'));
  const words = await withoutWords(page);
  const state = defaults();
  state.points[0].coord = [-22.9, -43.1];
  await page.goto(`${previewBase}plan?lang=pt-BR${encodeState(state)}`);
  await taken(page);
  const wanted = (step: string) =>
    expect(page, step).toHaveURL(({ search }) => search === '?lang=pt-BR');
  await wanted('opened');
  await page.locator('.brand').click();
  await expect(page.locator('#location-0')).toHaveValue('');
  await wanted('a new route');
  await page.goBack();
  await expect(page.locator('#location-0')).toHaveValue(/-22\.9/);
  await wanted('Back');
  await openArea(page, 'help');
  await expect(
    page.locator('#help-en a[data-page-link]:visible').first(),
  ).toHaveAttribute('href', /\?lang=pt-BR/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
  await words();
  await openArea(page, 'plan');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('#location-0')).toHaveValue(/-22[.,]9/);
});
test('a link in a language that cannot load says so in Plan alone', async ({
  page,
}) => {
  await closeNetwork(page);
  await withoutWords(page);
  await page.goto(`${previewBase}plan`);
  await taken(page);
  const state = defaults();
  state.language = 'pt';
  state.points[0].coord = [-22.9, -43.1];
  await page.evaluate((link) => (location.hash = link), encodeState(state));
  await expect(page.locator('#status')).toHaveText(OFFLINE);
  await expect(page.locator('#location-0')).toHaveValue(/-22\.9/);
  await expect(page.locator('#snackbar')).toHaveCount(0);
});

const chooseTrack = (page: Page, times: boolean) =>
  page.locator('#import').setInputFiles({
    name: 'ride.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(activityGpx(ride(), { times })),
  });

// In Safari a file that fails as another imports it, and in every browser a
// part that fails as it runs, would stay failed (src/app/whole-part.ts).
for (const [what, file] of [
  ['a file it shares', '**/assets/app-picture-*.js'],
  ['its stylesheet', '**/assets/print-*.css'],
])
  test(`the printed route opens with a connection after ${what} did not come without one`, async ({
    page,
  }) => {
    await closeNetwork(page);
    await page.route(file, (route) => route.abort());
    await page.goto(`${previewBase}plan`);
    await chooseTrack(page, false);
    await exportAs(page, 'print-route');
    await expect(page.locator('#status')).toContainText('needs a connection');
    await expect(page.locator('#print-dialog')).toBeHidden();
    await page.unroute(file);
    await exportAs(page, 'print-route');
    await expect(page.locator('#print-dialog')).toBeVisible();
  });

test('a field chosen on a phone before React is the search once it runs', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await closeNetwork(page);
  const react = await withoutReact(page);
  await page.goto(`${previewBase}plan`, { waitUntil: 'commit' });
  await page.locator('#location-1').click();
  react();
  await expect(page.locator('li.searching #location-1')).toBeFocused();
  // At the top of the page, with its list under it: a keyboard covers half.
  const field = (await page.locator('#location-1').boundingBox())!;
  expect(field.y).toBeLessThan(PHONE.height / 3);
  await expect(page.locator('#suggestions-1')).toContainText('My location');
  await page.keyboard.press('Escape');
  await expect(page.locator('li.searching')).toHaveCount(0);
});

test('a file chosen before React is imported once', async ({ page }) => {
  const errors = errorsOf(page);
  await closeNetwork(page);
  const react = await withoutReact(page);
  await page.goto(`${previewBase}plan`, { waitUntil: 'commit' });
  await page.locator('#import').setInputFiles({
    name: 'ride.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(
      '<gpx><trk><name>Ride</name><trkseg><trkpt lat="-22.9" lon="-43.4"/><trkpt lat="-22.9" lon="-43.39"/></trkseg></trk></gpx>',
    ),
  });
  react();
  await expect(page.locator('#download')).toBeEnabled();
  // Read, the field lets it go: the same file can be chosen again.
  await expect(page.locator('#import')).toHaveValue('');
  // One step to undo, not two.
  await page.locator('#undo').click();
  await expect(page.locator('#download')).toBeDisabled();
  await expect(page.locator('#undo')).toBeDisabled();
  expect(errors).toEqual([]);
});

test('a backup chosen in Settings before React is imported', async ({
  page,
}) => {
  const errors = errorsOf(page);
  await closeNetwork(page);
  const react = await withoutReact(page);
  await page.goto(`${previewBase}settings`, { waitUntil: 'commit' });
  await page.locator('#restore-routes').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        format: 'nautavo-library',
        version: 1,
        routes: [],
        favorites: [favorite()],
      }),
    ),
  });
  react();
  await expect(page.locator('#backup-status')).toHaveText(
    'Imported 0 routes and 1 favorite. Existing names were kept.',
  );
  await expect(page.locator('#restore-routes')).toHaveValue('');
  expect(errors).toEqual([]);
});

/** Every choice Settings shows in the page's HTML: what is kept of it before,
 * if not nothing, what is chosen and what is kept then. */
const CHOICES = [
  { id: 'language', key: 'language', choose: 'pt-BR', kept: 'pt-BR' },
  { id: 'distance-units', key: 'distance-units', choose: 'imperial' },
  { id: 'temperature-units', key: 'temperature-units', choose: 'fahrenheit' },
  { id: 'point-placement', key: 'point-placement', choose: 'crosshair' },
  { id: 'detect-region', key: 'detect-region', choose: false, kept: 'false' },
  { id: 'nav-notice-setting', key: 'navigation-notice', choose: false },
  { id: 'auto-reroute-setting', key: 'auto-reroute', choose: false },
  { id: 'voice-setting', key: 'navigation-voice', choose: true, kept: 'on' },
].map(
  (choice: {
    id: string;
    key: string;
    choose: string | boolean;
    kept?: string;
  }) => ({
    kept: typeof choice.choose === 'string' ? choice.choose : 'off',
    ...choice,
  }),
);
const choose = (field: Locator, value: string | boolean) =>
  typeof value === 'string'
    ? field.selectOption(value).then(() => undefined)
    : field.setChecked(value);
const expectChosen = (field: Locator, value: string | boolean) =>
  typeof value === 'string'
    ? expect(field).toHaveValue(value)
    : expect(field).toBeChecked({ checked: value });
/** Notes each time a preference is written, until the page goes. */
const watchWrites = (page: Page) =>
  page.addInitScript(() => {
    const writes: string[] = [];
    Object.assign(window, { writes });
    for (const name of ['setItem', 'removeItem'] as const) {
      const write: (...what: string[]) => void = Reflect.get(
        Storage.prototype,
        name,
      );
      Storage.prototype[name] = function (...what: string[]) {
        writes.push(what[0]);
        write.apply(this, what);
      };
    }
  });
const writesOf = (page: Page, key: string) =>
  page.evaluate(
    (key) =>
      (window as unknown as { writes: string[] }).writes.filter(
        (written) => written === key,
      ).length,
    key,
  );

for (const { id, key, choose: chosen, kept } of CHOICES)
  test(`${id} chosen in Settings before React is kept, once, and what is chosen later wins`, async ({
    page,
  }) => {
    const errors = errorsOf(page);
    await closeNetwork(page);
    await watchWrites(page);
    const field = page.locator(`#${id}`);
    const stored = () => page.evaluate((key) => localStorage.getItem(key), key);
    const react = await withoutReact(page);
    await page.goto(`${previewBase}settings`, { waitUntil: 'commit' });
    const first = await field.evaluate((element) =>
      element instanceof HTMLSelectElement
        ? element.value
        : (element as HTMLInputElement).checked,
    );
    await choose(field, chosen);
    react();
    await taken(page);
    await expect.poll(stored).toBe(kept);
    await expectChosen(field, chosen);
    // The map, the sync and all else that comes after it have run.
    await mapCanvas(page).waitFor({ state: 'attached' });
    await expectChosen(field, chosen);
    expect(await writesOf(page, key)).toBe(1);
    // Through another area, and as the page opens again.
    await openArea(page, 'plan');
    await openArea(page, 'settings');
    await expectChosen(field, chosen);
    await page.goto('about:blank');
    await page.goto(`${previewBase}settings`);
    await taken(page);
    await expectChosen(field, chosen);
    // The page's HTML shows what it would without a choice, until React.
    await choose(field, first);
    await openArea(page, 'plan');
    await openArea(page, 'settings');
    await expectChosen(field, first);
    await page.reload();
    await taken(page);
    await expectChosen(field, first);
    expect(errors).toEqual([]);
  });

// The app writes the address right before React takes the page over, both in
// one task: a choice comes just before them, or as soon as they end.
for (const before of [true, false])
  test(`a choice made just ${before ? 'before' : 'after'} React takes the page over is kept`, async ({
    page,
  }) => {
    await closeNetwork(page);
    await page.addInitScript((before) => {
      const replace = history.replaceState.bind(history);
      history.replaceState = (...entry) => {
        replace(...entry);
        history.replaceState = replace;
        const choose = () => {
          document.body.dataset.chosen = String(
            'first' in document.documentElement.dataset,
          );
          const list =
            document.querySelector<HTMLSelectElement>('#distance-units')!;
          list.value = 'imperial';
          for (const type of ['input', 'change'])
            list.dispatchEvent(new Event(type, { bubbles: true }));
          document.querySelector<HTMLInputElement>('#voice-setting')!.click();
        };
        if (before) choose();
        else queueMicrotask(choose);
      };
    }, before);
    await page.goto(`${previewBase}settings`);
    await taken(page);
    await expect(page.locator('body')).toHaveAttribute(
      'data-chosen',
      String(before),
    );
    await expect(page.locator('#distance-units')).toHaveValue('imperial');
    await expect(page.locator('#voice-setting')).toBeChecked();
    expect(
      await page.evaluate(() =>
        ['distance-units', 'navigation-voice'].map((key) =>
          localStorage.getItem(key),
        ),
      ),
    ).toEqual(['imperial', 'on']);
  });

test('of several choices before React the last one is kept, the others with it, in Portuguese too', async ({
  page,
}) => {
  const errors = errorsOf(page);
  await closeNetwork(page);
  const react = await withoutReact(page);
  await page.goto(`${previewBase}settings?lang=pt-BR`, { waitUntil: 'commit' });
  await expect(page.locator('html')).toHaveAttribute('data-first', '');
  await page.locator('#distance-units').selectOption('imperial');
  await page.locator('#distance-units').selectOption('metric');
  await page.locator('#voice-setting').check();
  await page.locator('#auto-reroute-setting').uncheck();
  await page.locator('#auto-reroute-setting').check();
  await page.locator('#language').selectOption('en-US');
  react();
  await taken(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
  await expect(page.locator('#settings-title')).toHaveText('Settings');
  await expect(page.locator('#language')).toHaveValue('en-US');
  await expect(page.locator('#distance-units')).toHaveValue('metric');
  await expect(page.locator('#voice-setting')).toBeChecked();
  await expect(page.locator('#auto-reroute-setting')).toBeChecked();
  expect(
    await page.evaluate(() =>
      ['language', 'distance-units', 'navigation-voice', 'auto-reroute'].map(
        (key) => localStorage.getItem(key),
      ),
    ),
  ).toEqual(['en-US', 'metric', 'on', null]);
  expect(errors).toEqual([]);
});

test("what is kept shows over the page's HTML, and a choice made there over what is kept", async ({
  page,
}) => {
  await closeNetwork(page);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('kept')) return;
    sessionStorage.setItem('kept', '');
    localStorage.setItem('distance-units', 'imperial');
    localStorage.setItem('point-placement', 'crosshair');
    localStorage.setItem('navigation-voice', 'on');
    localStorage.setItem('auto-reroute', 'off');
  });
  const react = await withoutReact(page);
  await page.goto(`${previewBase}settings`, { waitUntil: 'commit' });
  // It shows Auto, and off for the voice: a tap turns that on, as it is.
  await page.locator('#distance-units').selectOption('metric');
  await page.locator('#voice-setting').check();
  react();
  await taken(page);
  await expect(page.locator('#distance-units')).toHaveValue('metric');
  await expect(page.locator('#voice-setting')).toBeChecked();
  await expect(page.locator('#point-placement')).toHaveValue('crosshair');
  await expect(page.locator('#auto-reroute-setting')).not.toBeChecked();
});

test('English chosen while the words in Portuguese still come stays', async ({
  page,
}) => {
  await closeNetwork(page);
  let come = () => {};
  const wait = new Promise<void>((resolve) => (come = resolve));
  await page.route('**/assets/app-i18n-*.js', async (route) => {
    await wait;
    await route.continue();
  });
  await page.goto(`${previewBase}settings`);
  await taken(page);
  await page.locator('#language').selectOption('pt-BR');
  await page.locator('#language').selectOption('en-US');
  const words = page.waitForResponse('**/assets/app-i18n-*.js');
  come();
  await (await words).finished();
  // Long enough for the words to be read.
  await page.waitForTimeout(500);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
  await expect(page.locator('#language')).toHaveValue('en-US');
});

// What React's own handlers do not hear is wired as it takes the page over,
// by the modules that work on the page itself.
for (const [button, menu] of [
  ['nav-more', 'more-menu'],
  ['map-more', 'map-more-menu'],
  ['layers-toggle', 'layers-menu'],
])
  test(`${button} opens its menu from the instant the page answers`, async ({
    page,
  }) => {
    await closeNetwork(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((id) => {
      // Before any other task: no real press comes sooner. The app may run
      // before the page's DOMContentLoaded, so the document is what it sees.
      new MutationObserver((_, seen) => {
        if ('first' in document.documentElement.dataset) return;
        seen.disconnect();
        document.getElementById(id)!.click();
      }).observe(document, { subtree: true, attributeFilter: ['data-first'] });
    }, button);
    await page.goto(`${previewBase}plan`);
    await expect(page.locator(`#${menu}`)).toBeVisible();
  });

test('the page answers once the words and the other areas, about to come, are there', async ({
  page,
}) => {
  await closeNetwork(page);
  await waitForKept(page);
  const held = /\/app-rest-|\/app-i18n-/;
  await page.route(held, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    await route.fallback();
  });
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const page = document.documentElement;
      new MutationObserver((_, seen) => {
        if ('first' in page.dataset) return;
        seen.disconnect();
        const files = performance.getEntriesByType('resource');
        Object.assign(window, { there: files.map(({ name }) => name) });
      }).observe(page, { attributeFilter: ['data-first'] });
    });
  });
  await page.goto(`${previewBase}plan`);
  await taken(page);
  const there = await page.evaluate(
    () => (window as unknown as { there: string[] }).there,
  );
  expect(there.filter((name) => held.test(name))).toHaveLength(2);
});

for (const [pressed, link, area] of [
  ['an area', '#nav-settings', 'settings'],
  ['the brand', '.brand', 'plan'],
])
  test(`the route of a link stays when ${pressed} is pressed before React`, async ({
    page,
  }) => {
    await closeNetwork(page);
    const react = await withoutReact(page);
    await page.goto(`${previewBase}plan${encodeState(EDITED)}`, {
      waitUntil: 'commit',
    });
    await page.locator(link).click({ noWaitAfter: true });
    await expect(page).toHaveURL(new RegExp(`/${area}#v2=`));
    react();
    await taken(page);
    if (area !== 'plan') await openArea(page, 'plan');
    await routeReady(page);
    expect(await fields(page)).toEqual(EDITED.points.map(({ name }) => name));
  });

test('Portuguese chosen before its words came is written once they have', async ({
  page,
}) => {
  await closeNetwork(page);
  let come = () => {};
  const wait = new Promise<void>((resolve) => (come = resolve));
  await page.route('**/assets/app-i18n-*.js', async (route) => {
    await wait;
    await route.continue();
  });
  await page.goto(`${previewBase}settings`);
  await taken(page);
  await page.locator('#language').selectOption('pt-BR');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
  come();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('#settings-title')).toHaveText('Ajustes');
  await expect(page.locator('#nav-saved')).toContainText('Salvos');
});

// A browser may tell the page of React's file before it runs the app, or after.
for (const told of ['before', 'after'] as const)
  test(`the navigation is asked for before the app's work, with its last file told ${told} it runs`, async ({
    page,
  }) => {
    await page.addInitScript((late) => {
      const order: string[] = ((
        window as unknown as { order: string[] }
      ).order = []);
      const append: (this: Element, ...nodes: (Node | string)[]) => void =
        Reflect.get(Element.prototype, 'append');
      Element.prototype.append = function (...nodes) {
        for (const node of nodes)
          if (
            node instanceof HTMLLinkElement &&
            node.href.includes('/app-navigation-') &&
            // The app asks for it again as it uses it.
            !order.includes('navigation')
          )
            order.push('navigation');
        append.apply(this, nodes);
      };
      // React looks for it as its module runs.
      Object.defineProperty(window, '__REACT_DEVTOOLS_GLOBAL_HOOK__', {
        get: () => void (order.includes('app') || order.push('app')),
      });
      if (late)
        document.addEventListener(
          'load',
          (event) => {
            const { href } = event.target as HTMLLinkElement;
            if (href?.includes('/app-library-'))
              event.stopImmediatePropagation();
          },
          true,
        );
    }, told === 'after');
    await page.route('**/assets/app-library-*.js', async (route) => {
      // As on a slow connection: the last, once the words are asked for.
      await page.waitForFunction(() =>
        document.querySelector('link[href*="/app-i18n-"]'),
      );
      await route.continue();
    });
    await page.goto(`${previewBase}plan?lang=en-US`);
    await taken(page);
    expect(
      await page.evaluate(
        () => (window as unknown as { order: string[] }).order,
      ),
    ).toEqual(['navigation', 'app']);
  });

/** Gives the page a file by Import. */
// What the app does without a connection from its first instant on.
for (const [what, works] of [
  [
    'Portuguese, in Settings',
    async (page) => {
      await openArea(page, 'settings');
      await page.locator('#language').selectOption('pt-BR');
      await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
      await expect(page.locator('#settings-title')).toHaveText('Ajustes');
    },
  ],
  [
    'a saved route',
    async (page) => {
      await openArea(page, 'saved');
      await page.locator('.library-open').click();
      await expect(page.locator('#route-name')).toHaveValue(NAME);
    },
  ],
  [
    'a file, imported and exported',
    async (page) => {
      await chooseTrack(page, false);
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        exportAs(page, 'download'),
      ]);
      expect(file.suggestedFilename()).toBe('morning-ride.gpx');
    },
  ],
  [
    'a recording, to be looked at',
    async (page) => {
      await chooseTrack(page, true);
      await expect(page.locator('#activity-title')).toHaveText('Morning ride');
      await expect(page.locator('#activity-stats dt').first()).toBeVisible();
    },
  ],
  [
    'the navigation, on its whole screen',
    async (page) => {
      await chooseTrack(page, false);
      await travelRoute(page);
      const rest = page.locator('#nav-rest');
      const before = await rest.innerText();
      await page.locator('#nav-replay-toggle').click();
      await expect(rest).not.toHaveText(before);
      const { width, height } = page.viewportSize()!;
      expect(await page.locator('#nav-screen').boundingBox()).toEqual({
        x: 0,
        y: 0,
        width,
        height,
      });
    },
  ],
] satisfies [string, (page: Page) => Promise<void>][])
  test(`without the map's files and all that comes after them there is ${what}`, async ({
    page,
    request,
  }) => {
    const errors = errorsOf(page);
    await closeNetwork(page);
    await waitForKept(page);
    await putSaved(page);
    const mapFile = await mapLibrary(request, `${previewBase}plan`);
    let map = false;
    await page.route('**/assets/*', (route) => {
      map ||= route.request().url().endsWith(mapFile);
      return map ? route.abort() : route.fallback();
    });
    await page.goto(`${previewBase}plan`, { waitUntil: 'domcontentloaded' });
    await taken(page);
    await works(page);
    expect(map).toBe(true);
    expect(errors).toEqual([]);
  });

test('each area has a page of its own at its address, which no browser keeps without asking', async ({
  request,
}) => {
  const titles: (string | undefined)[] = [];
  for (const area of ['plan', 'saved', 'settings', 'account']) {
    const response = await request.get(previewBase + area, { maxRedirects: 0 });
    expect(response.status(), area).toBe(200);
    expect(response.headers()['cache-control'], area).toBe(
      'public, max-age=0, must-revalidate, no-transform',
    );
    expect(response.headers()['x-robots-tag'], area).toBeUndefined();
    titles.push(/<title>([^<]*)/.exec(await response.text())?.[1]);
  }
  // This build has no accounts.
  expect(titles.slice(0, 3)).toEqual([
    'Nautavo: Route Planner &amp; GPX Export',
    'Nautavo: Saved',
    'Nautavo: Settings',
  ]);
  // Where the pages are, which nothing leads to.
  const apart = await request.get(`${previewBase}areas/saved`);
  expect(apart.headers()['cache-control']).not.toContain('immutable');
  expect(apart.headers()['x-robots-tag']).toBe('noindex');
});

test('Help and the page not found load nothing of React', async ({ page }) => {
  await closeNetwork(page);
  const loaded = requestsTo(page, /\/assets\/.*\.js/);
  for (const address of ['help', 'nowhere']) {
    loaded.length = 0;
    await page.goto(`${previewBase}${address}`);
    await expect(page.locator('h1:visible')).toBeVisible();
    expect(loaded).not.toEqual([]);
    expect(loaded.filter((url) => url.includes('/app-'))).toEqual([]);
  }
});

test('a route link says nothing of an empty route before React', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await closeNetwork(page);
  const react = await withoutReact(page);
  await page.goto(`${previewBase}plan${encodeState(EDITED)}`, {
    waitUntil: 'commit',
  });
  await expect(page.locator('#plan-title')).toBeVisible();
  await expect(page.locator('#start-options')).toBeHidden();
  await expect(page.locator('#peek-status')).toBeHidden();
  react();
  await routeReady(page);
  expect(await fields(page)).toEqual(EDITED.points.map(({ name }) => name));
});

test('Plan with no route has Import once, among its ways to start', async ({
  page,
}) => {
  for (const { width, height } of [
    COMPUTER,
    { width: 760, height: 900 },
    PHONE,
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize({ width, height });
    await closeNetwork(page);
    await page.goto(`${previewBase}plan`);
    await taken(page);
    await expect(page.locator('#start-map')).toBeVisible();
    await expect(page.locator('#start-import')).toBeVisible();
    for (const id of ['save-route', 'export'])
      await expect(page.locator(`#${id}`)).toBeHidden();
    await expect(page.locator('#action-bar')).toBeHidden();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
});

test.describe('on a phone', () => {
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true });
  const height = (page: Page) =>
    page.locator('#sheet').evaluate((e) => e.getBoundingClientRect().height);
  /** The height once it rests. */
  const rests = async (page: Page) => {
    let last = -1;
    await expect
      .poll(
        async () => {
          const before = last;
          last = await height(page);
          return last === before;
        },
        { intervals: [100] },
      )
      .toBe(true);
    return last;
  };
  /** A finger drags what is at `from` by `by` pixels down. */
  async function drag(page: Page, from: { x: number; y: number }, by: number) {
    const session = await page.context().newCDPSession(page);
    const touch = (type: string, y?: number) =>
      session.send('Input.dispatchTouchEvent', {
        type: type as 'touchStart',
        touchPoints: y === undefined ? [] : [{ x: from.x, y }],
      });
    await touch('touchStart', from.y);
    for (let step = 1; step <= 8; step++)
      await touch('touchMove', from.y + (by * step) / 8);
    await touch('touchEnd');
    await session.detach();
  }
  const middle = async (page: Page, selector: string) => {
    const box = (await page.locator(selector).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };

  test('a finger drags the panel to its heights, and a tap closes and opens it', async ({
    page,
  }) => {
    await closeNetwork(page);
    await page.goto(`${previewBase}plan`);
    await taken(page);
    const half = await rests(page);
    await drag(page, await middle(page, '#panel-toggle'), -300);
    const full = await rests(page);
    expect(full).toBeGreaterThan(half + 150);
    // From inside, where it has nothing to scroll.
    await drag(page, await middle(page, '#plan-title'), 260);
    expect(await rests(page)).toBe(half);
    await page.locator('#panel-toggle').tap();
    const closed = await rests(page);
    expect(closed).toBeLessThan(half - 100);
    await expect(page.locator('#route-panel')).toBeHidden();
    await page.locator('#panel-toggle').tap();
    expect(await rests(page)).toBe(half);
    // The search leaves it as it was.
    await page.locator('#location-1').tap();
    await expect(page.locator('#suggestions-1')).toContainText('Choose on map');
    await page.keyboard.press('Escape');
    expect(await rests(page)).toBe(half);
  });

  test('start and destination are chosen on the map, and only then a route is asked', async ({
    page,
  }) => {
    await closeNetwork(page);
    const asked = requestsTo(page, ROUTERS);
    await page.goto(`${previewBase}plan?lang=pt-BR`);
    await mapCanvas(page).waitFor();
    await page.locator('#start-map').tap();
    await expect(page.locator('.placement-pin')).toBeVisible();
    await expect(page.locator('#route-panel')).toBeHidden();
    await expect(page.locator('#placement-text')).toHaveText(
      'Mova o mapa para posicionar o ponto 1',
    );
    await page.locator('.placement-bar .primary').tap();
    await expect(page.locator('.route-marker')).toHaveCount(1);
    await page.locator('#panel-toggle').tap();
    await page.locator('#location-1').tap();
    await page
      .locator('#suggestions-1 [role="option"]', { hasText: 'mapa' })
      .tap();
    await expect(page.locator('.placement-pin')).toBeVisible();
    await drag(page, { x: 195, y: 300 }, 120);
    expect(asked).toEqual([]);
    await page.locator('.placement-bar .primary').tap();
    await routeReady(page);
    await expect(page.locator('.route-marker')).toHaveCount(2);
    expect(asked).toHaveLength(1);
  });
});

/** The screens the React app has, each as a person comes to it. */
async function* screens(
  page: Page,
  { language, ...size }: View,
): AsyncGenerator<Screen> {
  await page.setViewportSize(size);
  await closeNetwork(page);
  await putSaved(page);
  await page.goto('about:blank');
  await page.goto(`${previewBase}plan?lang=${language}`);
  await mapCanvas(page).waitFor();
  yield 'Plan without a route';
  await page.locator('#location-0').click();
  await expect(
    page.locator('#suggestions-0 [role="option"]').first(),
  ).toBeVisible();
  yield 'A point in use';
  await page.goto('about:blank');
  await page.goto(`${previewBase}plan?lang=${language}${encodeState(EDITED)}`);
  await routeReady(page);
  await expect(page.locator('.route-marker')).toHaveCount(EDITED.points.length);
  yield 'Plan with a route';
  await page.locator('#export').click();
  await expect(page.locator('#export-menu')).toBeVisible();
  yield 'Export';
  await page.keyboard.press('Escape');
  await page.locator('#save-route').click();
  await expect(page.locator('#save-dialog')).toBeVisible();
  yield 'Save route';
  await page.keyboard.press('Escape');
  await page.locator('#nav-saved').click();
  await expect(page.locator('.library-open')).toBeVisible();
  yield 'Saved routes';
  await page.locator('.library-open').click();
  await expect(page.locator('#replace-dialog')).toBeVisible();
  yield 'Open another route';
}
/** Nothing but the known problems of the same screen. */
const onlyKnown = (
  { others }: Awaited<ReturnType<typeof sorted>>,
  screen: Screen,
) => expect.soft(others, `new in ${screen}`).toEqual([]);

for (const view of [
  { ...PHONE, language: 'pt-BR' },
  { ...PHONE, language: 'en-US' },
  { ...COMPUTER, language: 'en-US' },
  { ...COMPUTER, language: 'pt-BR' },
] satisfies View[]) {
  const where = `at ${view.width} px (${view.language})`;
  const known = (screen: Screen, all: readonly KnownProblem[]) =>
    // Whatever the name of the route.
    knownOn(screen, view, all).map((entry) => ({ ...entry, name: /./ }));

  test(`axe-core finds nothing new in Plan and Saved, ${where}`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    for await (const screen of screens(page, view)) {
      const found = await axeFindings(
        page,
        screen,
        known(screen, AXE_PROBLEMS),
      );
      onlyKnown(found, screen);
    }
  });

  test(`Tab reaches every control of Plan and Saved, in order, in sight and with a ring, ${where}`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    for await (const screen of screens(page, view)) {
      const expected = known(screen, KEYBOARD_PROBLEMS);
      onlyKnown(await sorted(page, await round(page), expected), screen);
      if (screen === 'Export') await page.locator('#export').focus();
    }
  });
}

test('a route is opened, saved under another name and opened again by the keyboard alone', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize(COMPUTER);
  await closeNetwork(page);
  await putSaved(page);
  await page.goto('about:blank');
  await page.goto(`${previewBase}plan${encodeState(EDITED)}`);
  await routeReady(page);
  await tabTo(page, '#save-route');
  await page.keyboard.press('Enter');
  await expect(page.locator('#save-dialog:focus-within')).toBeVisible();
  await tabTo(page, '#save-name');
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('By keyboard');
  await page.keyboard.press('Enter');
  await expect(page.locator('#save-dialog')).toBeHidden();
  await settled(page);
  await tabTo(page, '#nav-saved');
  await page.keyboard.press('Enter');
  await expect(page.locator('#saved-title')).toBeFocused();
  await expect(page.locator('.library-open')).toHaveCount(2);
  await tabTo(page, `.library-open[title="${NAME}"]`);
  await page.keyboard.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
  await expect(page.locator('#route-name')).toHaveValue(NAME);
});
