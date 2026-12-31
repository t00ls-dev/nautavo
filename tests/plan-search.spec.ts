import {
  test,
  expect,
  type Browser,
  type Locator,
  type Page,
} from '@playwright/test';
import type { Language } from '../src/languages';
import { closeDevices, device } from './account-browser';
import { activityGpx, ride } from './activity-fixture';
import {
  drawIn,
  COMPUTER,
  coveredControls,
  geocodeRoute,
  hearPage,
  heardOnce,
  limited,
  MAPLIBRE_FILE,
  mockRouting,
  NO_INSETS,
  onScreenKeyboard,
  openArea,
  PHONE,
  pressMapTool,
  requestsTo,
  safeArea,
  serverFailure,
  swipe,
  twoPointLink,
  withoutFile,
  withoutReact,
} from './app-helpers';
import { favorite, uuid } from './library-fixture';
import { mapReady, turnMap } from './map-helpers';

test.afterEach(closeDevices);

const PHOTON = 'https://photon.komoot.io/**';
const SERVICES = /photon\.komoot\.io|\/api\/geocode\//;
/** A street typed whole, whose number only one of its parts has. */
const TYPED = 'Rua das Acácias, 134';
const FAR = 'Rua das Acácias, 134, Campinas';

/** Photon's answers, round the map wherever it is: the address asked for, the
 * street alone, and the same address a long way off. */
const photonAnswer = (url: string) => {
  const asked = new URL(url).searchParams;
  const [lat, lon] = ['lat', 'lon'].map((name) => Number(asked.get(name)));
  const feature = (north: number, properties: object) => ({
    geometry: { type: 'Point', coordinates: [lon, lat + north] },
    properties: {
      state: 'Rio de Janeiro',
      country: 'Brasil',
      countrycode: 'BR',
      ...properties,
    },
  });
  return {
    features: [
      feature(5, {
        type: 'house',
        street: 'Rua das Acácias',
        housenumber: '134',
        city: 'Campinas',
        state: 'São Paulo',
      }),
      feature(0.02, {
        type: 'street',
        name: 'Rua das Acácias',
        district: 'Vila Verde',
        city: 'Rio de Janeiro',
      }),
      feature(0.01, {
        type: 'house',
        street: 'Rua das Acácias',
        housenumber: '134',
        district: 'Jardim do Vale',
        city: 'Rio de Janeiro',
      }),
    ],
  };
};
/** Nominatim's, of a street far away and none of its numbers. */
const NOMINATIM = [
  {
    display_name: 'Rua das Acácias, Centro, Belém, Pará, Brazil',
    name: 'Rua das Acácias',
    lat: '-1.45',
    lon: '-48.5',
    category: 'highway',
    place_rank: 26,
    address: {
      road: 'Rua das Acácias',
      suburb: 'Centro',
      city: 'Belém',
      state: 'Pará',
      country: 'Brazil',
      country_code: 'br',
    },
  },
];
const places = [
  { name: 'Casa', kind: 'home', place: 'Rua das Acácias, Jardim do Vale' },
  { name: 'Trabalho', kind: 'work', place: 'Avenida Central, 500' },
  { name: 'Parque do Vale', kind: 'place', place: 'Jardim das Acácias' },
] as const;

/** The empty Plan of a device with favorites, both searches answering. */
async function plan(
  browser: Browser,
  {
    size = PHONE,
    language = 'en-US',
    touch = size.width < 760 || size.height <= 500,
  }: {
    size?: { width: number; height: number };
    language?: Language;
    touch?: boolean;
  } = {},
): Promise<Page> {
  const page = await device(browser, {
    viewport: size,
    language,
    touch,
    rows: {
      favorites: places.map(({ name, kind, place }, i) => ({
        ...favorite(name, uuid(i + 1)),
        kind,
        place,
      })),
    },
  });
  await page.route(PHOTON, (r) =>
    r.fulfill({ json: photonAnswer(r.request().url()) }),
  );
  await page.route(geocodeRoute('search'), (r) =>
    r.fulfill({ json: NOMINATIM }),
  );
  return page;
}
const field = (page: Page, i = 0) => page.locator(`#location-${i}`);
const list = (page: Page, i = 0) => page.locator(`#suggestions-${i}`);
const options = (page: Page, i = 0) => list(page, i).getByRole('option');
const screen = (page: Page) => page.locator('li.searching');
const message = (page: Page, i = 0) => page.locator('.point-message').nth(i);
const box = async (locator: Locator) => (await locator.boundingBox())!;

/** What of `scope` is cut, wider than the page or, of `targets`, too small to
 * press. */
const badlyLaid = (page: Page, scope: string) =>
  page.evaluate((scope) => {
    const root = document.querySelector(scope)!;
    const wrong: string[] = [];
    for (const element of root.querySelectorAll<HTMLElement>(
      'button, input, b, strong, small, h2, span',
    )) {
      if (element.closest('.sr-only, .button-label') || !element.offsetParent)
        continue;
      const { left, right, width, height } = element.getBoundingClientRect();
      const name = `${element.tagName}.${element.className} ${element.textContent}`;
      if (left < -0.5 || right > innerWidth + 0.5) wrong.push(`wide: ${name}`);
      // The address below a name may end in an ellipsis; nothing else.
      if (
        !element.matches('input, small, .icon-only') &&
        element.scrollWidth > element.clientWidth + 1 &&
        getComputedStyle(element).display !== 'inline' &&
        getComputedStyle(element).display !== 'contents'
      )
        wrong.push(`cut: ${name}`);
      if (!element.matches('button, input')) continue;
      const after = getComputedStyle(element, '::after');
      // One laid outside the element widens it; a line drawn in it does not.
      const more =
        after.content === 'none' ? 0 : Math.max(0, -2 * parseFloat(after.top));
      if (height + more < 43.9 || width + more < 43.9)
        wrong.push(`small (${width}x${height}): ${name}`);
    }
    if (document.documentElement.scrollWidth > innerWidth)
      wrong.push('the page scrolls sideways');
    return wrong;
  }, scope);

test('the empty Plan is one box of two points with Reverse on their line, and the ways to start', async ({
  browser,
}) => {
  const page = await plan(browser, { language: 'pt-BR' });
  const points = await box(page.locator('.point-box'));
  // The drawing's measures at 390 px (docs/INTERFACE.md).
  expect(points.x).toBe(16);
  expect(points.width).toBe(358);
  expect(points.height).toBeGreaterThanOrEqual(113);
  expect(points.height).toBeLessThanOrEqual(115);
  const second = await box(page.locator('#points li').nth(1));
  const reverse = await box(page.locator('#reverse'));
  expect(reverse.width).toBe(40);
  expect(Math.abs(reverse.y + 20 - second.y)).toBeLessThanOrEqual(1);
  await expect(page.locator('#reverse')).toHaveCount(1);
  await expect(page.locator('.point-grip, .point-remove')).toHaveCount(0);
  // The ways to start are one box too, drawn as the points' and as wide.
  const ways = page.locator('#start-options');
  const drawn = await box(ways);
  expect([drawn.x, drawn.width]).toEqual([points.x, points.width]);
  expect(drawn.y - (points.y + points.height)).toBe(16);
  const frame = (locator: Locator) =>
    locator.evaluate((e) => {
      const { borderTopWidth, borderTopColor, borderRadius } =
        getComputedStyle(e);
      return [borderTopWidth, borderTopColor, borderRadius];
    });
  expect(await frame(ways)).toEqual(await frame(page.locator('.point-box')));
  await expect(page.locator('#start-map')).toHaveText(
    'Escolher no mapaMarque o início com a mira',
  );
  await expect(page.locator('#start-import')).toHaveText(
    'Importar arquivoGPX, FIT ou TCX',
  );
  // Whole over the bar, with no second Import and no favorite.
  const last = await box(page.locator('#start-import'));
  // Two rows alike, a line between them, each pressed over the box's width.
  const first = await box(page.locator('#start-map'));
  expect([first.x, first.width]).toEqual([drawn.x + 1, drawn.width - 2]);
  expect([last.x, last.width]).toEqual([first.x, first.width]);
  expect(last.y).toBe(first.y + first.height);
  expect(first.height).toBeGreaterThanOrEqual(44);
  expect(last.height).toBe(first.height);
  await expect(page.locator('#start-import')).toHaveCSS(
    'border-top-width',
    '1px',
  );
  const parts = (id: string) =>
    page.locator(`${id} > :not(.action-chevron)`).evaluateAll((all) =>
      all.map((e) => {
        const { x, width, height } = e.getBoundingClientRect();
        const { fontSize, fontWeight, color } = getComputedStyle(e);
        // Each text is as wide as its words' column.
        return [e.tagName, x, width, height, fontSize, fontWeight, color];
      }),
    );
  expect(await parts('#start-map')).toEqual(await parts('#start-import'));
  expect(last.y + last.height).toBeLessThanOrEqual(
    (await box(page.locator('#app-nav'))).y + 1,
  );
  await expect(page.locator('#action-bar')).toBeHidden();
  await expect(page.locator('#sheet')).not.toContainText('Casa');
  // Closed, the sheet keeps Import.
  await page.locator('#panel-toggle').click();
  await expect(page.locator('.import-button')).toBeVisible();
});

for (const [width, height, brand, more] of [
  [320, 568, 17, 108],
  [390, 844, 16, 109],
] as const)
  test(`the brand floats over the map and its tools keep their order and groups at ${width}x${height}`, async ({
    browser,
  }) => {
    const page = await device(browser, {
      viewport: { width, height },
      touch: true,
    });
    await mockRouting(page);
    /** The card of the brand and the three tools, and which share a group. */
    const drawn = async () => {
      const boxes: Record<string, unknown> = {};
      for (const selector of [
        '#sheet > header .brand-icon',
        '#locate',
        '#layers-toggle',
        '#map-more',
      ])
        boxes[selector] = await page.locator(selector).boundingBox();
      const header = await box(page.locator('#sheet > header'));
      return {
        ...boxes,
        card: [header.x, header.y, header.height, header.width < width / 2],
        together: await page.evaluate(() => {
          const group = (id: string) =>
            document.getElementById(id)!.closest('.map-tool-group');
          return [
            group('locate') === group('layers-toggle'),
            group('locate') === group('map-more'),
          ];
        }),
      };
    };
    const tool = (y: number) => ({
      x: width - 10 - 44,
      y,
      width: 44,
      height: 44,
    });
    const expected = {
      card: [8, 8, 44, true],
      '#sheet > header .brand-icon': { x: brand, y: 17, width: 26, height: 26 },
      '#locate': tool(10),
      '#layers-toggle': tool(55),
      '#map-more': tool(more),
      together: [true, false],
    };
    await mapReady(page);
    expect(await drawn(), 'empty').toEqual(expected);
    await page.locator('#start-map').tap();
    await expect(page.locator('.placement-bar')).toBeVisible();
    expect(await drawn(), 'choosing on the map').toEqual(expected);
    await page.goto(twoPointLink());
    await page.reload();
    await expect(page.locator('#download')).toBeEnabled();
    expect(await drawn(), 'a route').toEqual(expected);
    await page.locator('#import').setInputFiles({
      name: 'ride.gpx',
      mimeType: 'application/gpx+xml',
      buffer: Buffer.from(activityGpx(ride())),
    });
    await expect(page.locator('body')).toHaveClass(/activity-open/);
    expect(await drawn(), 'a recorded activity').toEqual(expected);
  });

for (const size of [{ width: 320, height: 568 }, PHONE, COMPUTER])
  test(`the rows of the search fill the list, to touch and to look at, at ${size.width} px`, async ({
    browser,
  }) => {
    const page = await plan(browser, { size });
    await field(page).click();
    const outer = await box(page.locator('.point-search').first());
    const rows = ['My location', 'Choose on map', 'Casa'];
    for (const name of rows) {
      const row = options(page).filter({ hasText: name });
      const at = await box(row);
      expect(at.x).toBe(outer.x);
      // On a computer the list may keep the width of its scroll bar.
      expect(outer.width - at.width).toBeLessThanOrEqual(
        size === COMPUTER ? 16 : 0,
      );
      expect(at.height).toBeGreaterThanOrEqual(44);
      // Its very edges take the press, and it is marked whole.
      const edges = await row.evaluate((e) => {
        const { left, right, top, height } = e.getBoundingClientRect();
        return [left + 1, right - 1].map((x) =>
          e.contains(document.elementFromPoint(x, top + height / 2)),
        );
      });
      expect(edges).toEqual([true, true]);
    }
    // Touched and left, a row does not stay marked.
    const first = options(page).first();
    const plain = await first.evaluate(
      (e) => getComputedStyle(e).backgroundColor,
    );
    if (size === COMPUTER) {
      await first.hover();
      await expect(first).not.toHaveCSS('background-color', plain);
    } else {
      await page.locator('.suggestion-heading').tap();
      await expect(first).toHaveCSS('background-color', plain);
    }
  });

test('the position orders the places on the device, and no search receives it', async ({
  browser,
}) => {
  const page = await plan(browser);
  const asked = requestsTo(page, SERVICES);
  const at = (latitude: number, longitude: number) =>
    page.context().setGeolocation({ latitude, longitude, accuracy: 20 });
  await page.context().grantPermissions(['geolocation']);
  await at(-22.95, -43.2);
  // Beside the address Photon puts far north of the map.
  const near = { latitude: -17.912345, longitude: -43.212345 };
  await page.route(PHOTON, (r) => {
    const answer = photonAnswer(r.request().url());
    answer.features[0].geometry.coordinates = [
      near.longitude,
      near.latitude + 0.01,
    ];
    return r.fulfill({ json: answer });
  });
  await page.reload();
  const dot = page.locator('.location-dot');
  await expect(dot).toBeInViewport();
  // The device goes there, and the map stays.
  await at(near.latitude, near.longitude);
  await expect(dot).not.toBeInViewport();
  await field(page).tap();
  await field(page).fill(TYPED);
  await expect(list(page).locator('.suggestion-heading').first()).toHaveText(
    'Results near you or the map',
  );
  await expect(options(page).first()).toContainText('Campinas');
  await page.keyboard.press('Enter');
  await expect.poll(() => asked.length).toBeGreaterThanOrEqual(2);
  for (const url of asked) {
    expect(url).not.toContain('17.9');
    expect(url).not.toContain('43.21');
  }
});

/** Of `selector`, each control in view with a part that takes no press: under
 * something else, or outside the page. */
const badlyPressed = (page: Page, selector: string) =>
  page.evaluate((selector) => {
    const wrong: string[] = [];
    for (const control of document.querySelectorAll<HTMLElement>(selector)) {
      if (!control.getClientRects().length) continue;
      const { left, top, width, height } = control.getBoundingClientRect();
      for (const x of [0.1, 0.5, 0.9])
        for (const y of [0.1, 0.5, 0.9]) {
          const at = document.elementFromPoint(
            left + x * width,
            top + y * height,
          );
          if (!control.contains(at))
            wrong.push(
              `${control.id} at ${x}, ${y}: ${at?.id || at?.className}`,
            );
        }
    }
    return wrong;
  }, selector);

for (const [width, height] of [
  [320, 501],
  [360, 510],
  [360, 535],
  [360, 540],
  [390, 560],
  [320, 568],
  [390, 844],
] as const)
  test(`every map tool is whole and pressable over the half sheet and beside the crosshair's bar at ${width}x${height}`, async ({
    browser,
  }) => {
    const page = await plan(browser, {
      size: { width, height },
      language: 'pt-BR',
    });
    await mockRouting(page);
    await mapReady(page);
    const TOOLS =
      ':is(#layers-toggle, #locate, #map-more, #undo, #redo, #compass)';
    const whole = async (state: string) => {
      expect(await badlyPressed(page, TOOLS), state).toEqual([]);
      // The crosshair's bar is over the menu of the last one, on main too.
      if (state === 'choosing on a turned map') return;
      await page.locator('#map-more').tap();
      await expect(page.locator('#lock')).toBeVisible();
      expect(await badlyPressed(page, '#map-more-menu button'), state).toEqual(
        [],
      );
      await page.locator('#map-more').tap();
      await expect(page.locator('#lock')).toBeHidden();
    };
    await whole('empty');
    expect(await badlyPressed(page, '.brand')).toEqual([]);
    // The crosshair's bar covers none of them either.
    await turnMap(page, 40);
    await page.locator('#start-map').tap();
    await expect(page.locator('.placement-bar')).toBeVisible();
    await expect(page.locator('#compass')).toBeVisible();
    await whole('choosing on a turned map');
    expect(await badlyPressed(page, '.placement-bar button')).toEqual([]);
    await page.locator('.placement-bar').getByRole('button').first().tap();
    // The sheet, which made way for the map, is opened again.
    await page.locator('#panel-toggle').tap();
    await expect(page.locator('#start-map')).toBeVisible();
    await page.goto(twoPointLink());
    await page.reload();
    await expect(page.locator('#download')).toBeEnabled();
    // Only for a step to undo: what arrives with the route still moves Reverse
    // down, so a tap may miss it.
    await page.locator('#reverse').dispatchEvent('click');
    await expect(page.locator('#undo')).toBeVisible();
    await turnMap(page, 40);
    await expect(page.locator('#compass')).toBeVisible();
    await whole('a route, Undo and the compass');
  });

test('Reverse trades the two points, and is a tile from the third on', async ({
  browser,
}) => {
  const page = await plan(browser, { size: COMPUTER });
  await field(page).fill('-22.900000, -43.100000');
  await field(page).press('Enter');
  await page.locator('.point-box > #reverse').click();
  await expect(field(page, 1)).toHaveValue('-22.900000, -43.100000');
  await expect(field(page)).toHaveValue('');
  await page.locator('#add').click();
  await expect(page.locator('.point-grip')).toHaveCount(3);
  await expect(page.locator('.point-remove')).toHaveCount(3);
  await expect(page.locator('.inline-actions > #reverse')).toBeVisible();
  await expect(page.locator('#reverse')).toHaveCount(1);
  // The lock holds what moves and removes them.
  await pressMapTool(page, 'lock');
  for (const name of ['Move point 2', 'Remove point 2'])
    await expect(
      page.getByRole('button', { name, exact: true }),
    ).toBeDisabled();
  await page.locator('#unlock').click();
  await page.locator('.point-remove').nth(1).click();
  await expect(page.locator('.point-box > #reverse')).toBeVisible();
});

test('a tap on a field is the search over the whole page, with the focus in that field', async ({
  browser,
}) => {
  const page = await plan(browser);
  await field(page).tap();
  await expect(screen(page)).toBeVisible();
  await expect(field(page)).toBeFocused();
  await expect(page.locator('.point-hint')).toHaveText(
    'Address, place or coordinates',
  );
  expect(await box(screen(page))).toEqual({ x: 0, y: 0, ...PHONE });
  await expect(options(page)).toHaveText([
    'My location',
    'Choose on map',
    ...places.map(({ name, place }) => `${name} ${place}`),
  ]);
  await expect(list(page).locator('.suggestion-heading')).toHaveText(
    'Favorites',
  );
  // It is over everything, and all else is out of reach.
  expect(await coveredControls(page, 'li.searching')).toEqual([]);
  const reached = await page.evaluate(
    () =>
      [...document.querySelectorAll('button, a, input')].filter(
        (e) =>
          !e.closest('[inert], li.searching, dialog, #snackbar') &&
          e.getClientRects().length,
      ).length,
  );
  expect(reached).toBe(0);
  // The arrow puts it all back, with the focus on the point.
  await page.getByRole('button', { name: 'Back', exact: true }).tap();
  await expect(screen(page)).toHaveCount(0);
  await expect(page.locator('.point-number').first()).toBeFocused();
  await expect(page.locator('#sheet [inert], #sheet[inert]')).toHaveCount(0);
  await page.locator('#nav-saved').tap();
  await expect(page.locator('body')).toHaveAttribute('data-area', 'saved');
});

test('the search ends by Escape, a choice, the browser going back and a wider window', async ({
  browser,
}) => {
  const page = await plan(browser);
  const open = async (i: number) => {
    await field(page, i).tap();
    await expect(screen(page)).toBeVisible();
  };
  const closed = () => expect(screen(page)).toHaveCount(0);
  await open(0);
  await page.keyboard.press('Escape');
  await closed();
  await expect(page.locator('.point-number').first()).toBeFocused();
  await open(1);
  await options(page, 1).filter({ hasText: 'Trabalho' }).tap();
  await closed();
  await expect(field(page, 1)).toHaveValue('Trabalho');
  await open(0);
  await options(page).filter({ hasText: 'Choose on map' }).tap();
  await closed();
  await expect(page.locator('.placement-bar')).toBeVisible();
  await page.locator('.placement-bar').getByRole('button').first().tap();
  await openArea(page, 'settings');
  await openArea(page, 'plan');
  if (!(await field(page).isVisible()))
    await page.locator('#panel-toggle').click();
  await open(0);
  await page.goBack();
  await closed();
  await expect(page.locator('body')).toHaveAttribute('data-area', 'settings');
  await expect(page.locator('#sheet')).toHaveAttribute('inert');
  await page.goForward();
  await open(0);
  await page.setViewportSize(COMPUTER);
  await closed();
  await expect(options(page).first()).toBeVisible();
  await expect(page.locator('#app-nav')).not.toHaveAttribute('inert');
});

test('Tab goes by a field and changes nothing; typing or an arrow opens its search', async ({
  browser,
}) => {
  const page = await plan(browser, { touch: false });
  await page.keyboard.press('Tab');
  await field(page).focus();
  await expect(screen(page)).toHaveCount(0);
  await page.keyboard.press('ArrowDown');
  await expect(screen(page)).toBeVisible();
  await expect(field(page)).toHaveAttribute(
    'aria-activedescendant',
    'suggestions-0-action-0',
  );
  await page.keyboard.press('Escape');
  await expect(page.locator('.point-number').first()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(field(page)).toBeFocused();
  await page.keyboard.type('Trab');
  await expect(screen(page)).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(field(page)).toHaveValue('Trabalho');
  await expect(screen(page)).toHaveCount(0);
});

for (const [size, language] of [
  [PHONE, 'pt-BR'],
  [COMPUTER, 'en-US'],
] as const)
  test(`the address asked for comes first, the street without it says so, at ${size.width} px (${language})`, async ({
    browser,
  }) => {
    const page = await plan(browser, { size, language });
    const pt = language === 'pt-BR';
    await field(page).click();
    await field(page).pressSequentially(TYPED);
    const mark = pt ? 'Número não localizado' : 'Number not found';
    await expect(list(page).locator('> *')).toHaveText([
      pt ? 'Resultados próximos ao mapa' : 'Results near the map',
      'Rua das Acácias, 134Jardim do Vale · Rio de Janeiro, RJ',
      `Rua das AcáciasVila Verde · Rio de Janeiro, RJ${mark}`,
      pt ? 'Outras regiões' : 'Other regions',
      'Rua das Acácias, 134Campinas, SP · Brasil',
      pt
        ? 'Escolher no mapa Marque o local exato'
        : 'Choose on map Mark the exact spot',
      pt ? 'Buscar em outra região' : 'Search in another region',
    ]);
    await expect(options(page).filter({ hasText: mark })).toHaveAccessibleName(
      `Rua das Acácias, Vila Verde, Rio de Janeiro, RJ, ${mark}`,
    );
    await mapReady(page);
    await options(page).first().click();
    await expect(field(page)).toHaveValue(/134/);
    await field(page).click();
    await field(page).fill(TYPED);
    const reverse = requestsTo(page, /geocode\/reverse/);
    const adjust = async () => {
      await options(page).filter({ hasText: mark }).click();
      await expect(picker).toBeVisible();
    };
    const picker = page.locator('.placement-bar');
    const confirm = picker.getByRole('button', {
      name: pt ? 'Confirmar' : 'Confirm',
    });
    await adjust();
    await expect(page.locator('#placement-text')).toHaveText(
      pt
        ? 'Mova o mapa para marcar o local exato'
        : 'Move the map to mark the exact spot',
    );
    // Confirmed where it was found, it is the street, by its name.
    await confirm.click();
    await expect(picker).toBeHidden();
    await expect(field(page)).toHaveValue(
      'Rua das Acácias, Vila Verde, Rio de Janeiro, Brasil',
    );
    // Moved, it is another spot, by its coordinates.
    await field(page).click();
    await field(page).fill(TYPED);
    await adjust();
    const canvas = (await page
      .locator('#map canvas.maplibregl-canvas')
      .boundingBox())!;
    const [x, y] = [canvas.x + canvas.width / 2, canvas.y + 200];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y + 40, { steps: 5 });
    await page.mouse.up();
    await confirm.click();
    await expect(picker).toBeHidden();
    await expect(field(page)).toHaveValue(/^-?\d+\.\d+, -?\d+\.\d+$/);
    expect(reverse).toEqual([]);
  });

test('leaving Plan ends Choose on map and gives the page back', async ({
  browser,
}) => {
  const page = await plan(browser);
  await mapReady(page);
  await openArea(page, 'saved');
  await openArea(page, 'plan');
  await field(page).tap();
  await options(page).filter({ hasText: 'Choose on map' }).tap();
  await expect(page.locator('.placement-bar')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/saved/);
  await expect(page.locator('.app-nav')).toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/placing-point/);
  await openArea(page, 'plan');
  await expect(page.locator('.placement-bar')).toBeHidden();
  await expect(page.locator('#route-panel [inert], #map[inert]')).toHaveCount(
    0,
  );
  await page.locator('#panel-toggle').tap();
  await field(page).tap();
  await expect(screen(page)).toBeVisible();
});

test('a second place looked for on the map leaves the panel closed over it', async ({
  browser,
}) => {
  const page = await plan(browser);
  await mapReady(page);
  const picker = page.locator('.placement-bar');
  const panel = page.locator('#panel-toggle');
  for (const next of ['Choose on map', 'Number not found']) {
    await field(page).tap();
    await field(page).fill(TYPED);
    await options(page).filter({ hasText: 'Number not found' }).tap();
    await expect(picker).toBeVisible();
    await panel.tap();
    await expect(panel).toHaveAttribute('aria-expanded', 'true');
    await field(page, 1).tap();
    if (next === 'Number not found') await field(page, 1).fill(TYPED);
    await options(page, 1).filter({ hasText: next }).tap();
    await expect(picker).toBeVisible();
    await expect(panel).toHaveAttribute('aria-expanded', 'false');
    await picker.getByRole('button', { name: 'Cancel' }).tap();
    await expect(picker).toBeHidden();
    if ((await panel.getAttribute('aria-expanded')) === 'false')
      await panel.tap();
  }
});

for (const size of [PHONE, COMPUTER])
  test(`adjusting a street gives the focus back to its point, at ${size.width} px`, async ({
    browser,
  }) => {
    const page = await plan(browser, { size });
    await mapReady(page);
    for (const exit of ['Confirm', 'Cancel', 'Escape']) {
      await field(page).click();
      await field(page).fill(TYPED);
      await options(page).filter({ hasText: 'Number not found' }).click();
      const picker = page.locator('.placement-bar');
      await expect(picker).toBeVisible();
      if (exit === 'Escape') await page.keyboard.press('Escape');
      else await picker.getByRole('button', { name: exit }).click();
      await expect(picker).toBeHidden();
      await expect(page.locator('.point-number').first()).toBeFocused();
    }
  });

test('before the map comes a street without the number is chosen as it was found', async ({
  browser,
}) => {
  const page = await plan(browser);
  const come = await withoutFile(page, MAPLIBRE_FILE);
  await page.reload();
  await field(page).tap();
  await field(page).pressSequentially(TYPED);
  await options(page).filter({ hasText: 'Number not found' }).tap();
  const found = 'Rua das Acácias, Vila Verde, Rio de Janeiro, Brasil';
  await expect(field(page)).toHaveValue(found);
  await expect(page.locator('#route-panel')).toBeVisible();
  come();
  await mapReady(page);
  await expect(page.locator('.placement-bar')).toBeHidden();
  await expect(field(page)).toHaveValue(found);
});

test('without WebGL a street without the number is chosen as it was found', async ({
  browser,
}) => {
  const page = await plan(browser);
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.reload();
  await expect(page.locator('#map-no-gl')).toBeVisible();
  await field(page).tap();
  await field(page).pressSequentially(TYPED);
  await options(page).filter({ hasText: 'Number not found' }).tap();
  await expect(field(page)).toHaveValue(
    'Rua das Acácias, Vila Verde, Rio de Janeiro, Brasil',
  );
  await expect(page.locator('.placement-bar')).toBeHidden();
  await expect(page.locator('#route-panel')).toBeVisible();
});

test('the current area keeps the original bottom bar typography and order', async ({
  browser,
}) => {
  const page = await plan(browser);
  const nav = page.locator('.app-nav');
  for (const area of ['plan', 'saved'] as const) {
    if (area === 'saved') await openArea(page, 'saved');
    await expect(nav.locator('[aria-current] .button-label')).toHaveCSS(
      'font-weight',
      '500',
    );
    await expect(
      nav.locator(':is(a, button):visible > .button-label'),
    ).toHaveText(['Plan', 'Saved', 'My account', 'More']);
  }
  await expect(page.locator('.area-head .brand-icon:visible')).toHaveCSS(
    'width',
    '26px',
  );
});

test('dragging the phone search keeps Back reachable and releases the page', async ({
  browser,
}) => {
  const page = await plan(browser);
  await field(page).tap();
  await expect(screen(page)).toBeVisible();
  await swipe(page, { x: 195, y: 295 }, { x: 195, y: 780 });
  await expect(page.locator('#route-panel')).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).tap();
  await expect(screen(page)).toHaveCount(0);
  await expect(page.locator('[inert]')).toHaveCount(0);
  await field(page, 1).tap();
  await expect(field(page, 1)).toBeFocused();
});

test('another region is asked for only as it is pressed, and once', async ({
  browser,
}) => {
  const page = await plan(browser);
  const asked = requestsTo(page, SERVICES);
  const counts = () => [
    asked.filter((url) => url.includes('photon')).length,
    asked.filter((url) => url.includes('geocode')).length,
  ];
  await field(page).tap();
  await field(page).pressSequentially(TYPED);
  await expect(options(page).first()).toContainText('134');
  expect(counts()).toEqual([1, 0]);
  // Leaving and coming back asks nothing.
  await page.keyboard.press('Escape');
  await field(page).tap();
  await expect(options(page).first()).toContainText('134');
  expect(counts()).toEqual([1, 0]);
  await options(page).filter({ hasText: 'Search in another region' }).tap();
  await expect(options(page)).toHaveText([
    'Rua das AcáciasCentro · Belém, PA · BrazilNumber not found',
    'Choose on map Mark the exact spot',
  ]);
  await expect(list(page).locator('.suggestion-heading')).toHaveText('Results');
  await expect(field(page)).toBeFocused();
  expect(counts()).toEqual([1, 1]);
  expect(new URL(asked[1]).searchParams.has('viewbox')).toBe(false);
  // Enter asks for the region of the map, in whole degrees.
  await page.keyboard.press('Enter');
  await expect.poll(counts).toEqual([1, 2]);
  expect(new URL(asked[2]).searchParams.get('viewbox')).toMatch(
    /^-?\d+(,-?\d+){3}$/,
  );
  await expect(
    options(page).filter({ hasText: 'Search in another region' }),
  ).toBeVisible();
  // Clear goes back to what an empty field offers, and choosing asks nothing.
  await page.getByRole('button', { name: 'Clear location of point 1' }).tap();
  await expect(field(page)).toBeFocused();
  await expect(options(page).first()).toHaveText('My location');
  await options(page).filter({ hasText: 'Casa' }).tap();
  await expect(field(page)).toHaveValue('Casa');
  expect(counts()).toEqual([1, 2]);
});

test('a city in the text is never passed over for what is near', async ({
  browser,
}) => {
  const page = await plan(browser);
  await field(page).tap();
  await field(page).fill(FAR);
  await expect(options(page).first()).toContainText('Campinas');
});

for (const language of ['en-US', 'pt-BR'] as const)
  test(`waiting, nothing found, failures, a limit and no connection say so in the search (${language})`, async ({
    browser,
  }) => {
    const page = await plan(browser, { language });
    const say = (en: string, pt: string) =>
      expect(message(page)).toHaveText(language === 'pt-BR' ? pt : en);
    const after = () => expect(options(page)).toHaveCount(2);
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(PHOTON, async (r) => {
      await held;
      await r.fulfill({ json: { features: [] } });
    });
    await hearPage(page);
    await field(page).tap();
    await field(page).pressSequentially('Nowhere');
    await say('Searching…', 'Buscando…');
    release();
    const none = [
      'No suggestions found. Press Enter to search addresses.',
      'Nenhuma sugestão encontrada. Pressione Enter para buscar endereços.',
    ] as const;
    await say(...none);
    await after();
    await heardOnce(page, none[language === 'pt-BR' ? 1 : 0]);
    await page.route(geocodeRoute('search'), (r) => r.fulfill({ json: [] }));
    await page.keyboard.press('Enter');
    await say(
      'No address found. Try a nearby street, city, or coordinates.',
      'Nenhum endereço encontrado. Tente uma rua próxima, cidade ou coordenadas.',
    );
    await after();
    await page.route(geocodeRoute('search'), (r) =>
      r.fulfill({ ...limited(5), json: { message: 'Search is busy.' } }),
    );
    await field(page).fill('Nowhere, limit');
    await page.keyboard.press('Enter');
    await say(
      'The search is busy. Wait a moment and try again.',
      'A busca está ocupada. Aguarde um momento e tente de novo.',
    );
    await after();
    await page.route(geocodeRoute('search'), (r) => r.fulfill(serverFailure));
    await field(page).fill('Nowhere, failing');
    await page.keyboard.press('Enter');
    await say(
      'Address search unavailable. Try again later or paste coordinates.',
      'Busca de endereços indisponível. Tente mais tarde ou cole coordenadas.',
    );
    await after();
    await page.context().setOffline(true);
    await field(page).fill('Nowhere, offline');
    await page.keyboard.press('Enter');
    await say(
      'You are offline. The search needs a connection.',
      'Você está sem conexão. A busca precisa de internet.',
    );
    await after();
    // The next thing typed takes it back.
    await field(page).pressSequentially('x');
    await expect(message(page)).not.toHaveClass(/error/);
  });

/** Both searches of `page`, whose answers wait until they are let go. */
async function holdAnswers(page: Page) {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(PHOTON, async (r) => {
    await held;
    await r.fulfill({ json: photonAnswer(r.request().url()) });
  });
  await page.route(geocodeRoute('search'), async (r) => {
    await held;
    await r.fulfill({ json: NOMINATIM });
  });
  return () => release();
}
const EMPTY = 'Set your start and destination.';

for (const how of ['suggestions', 'Enter'] as const)
  for (const way of ['Back', 'Escape'] as const)
    test(`leaving by ${way} before the answer ends the search and what it said (${how})`, async ({
      browser,
    }) => {
      const page = await plan(browser);
      const status = page.locator('#status');
      const release = await holdAnswers(page);
      await field(page).tap();
      await field(page).fill(TYPED);
      if (how === 'Enter') await page.keyboard.press('Enter');
      await expect(message(page)).toHaveText('Searching…');
      await expect(status).toHaveText('Searching…');
      if (way === 'Back')
        await page.getByRole('button', { name: 'Back', exact: true }).tap();
      else await page.keyboard.press('Escape');
      await expect(screen(page)).toHaveCount(0);
      await expect(status).toHaveText(EMPTY);
      await expect(field(page)).toHaveValue(TYPED);
      // The answer comes with another area open: nothing opens over it.
      await page.locator('#nav-saved').tap();
      release();
      await page.waitForTimeout(500);
      await expect(page.locator('body')).toHaveAttribute('data-area', 'saved');
      await expect(options(page)).toHaveCount(0);
      await page.locator('#nav-plan').tap();
      await expect(status).toHaveText(EMPTY);
      // Back in the field, nothing is under way.
      await field(page).tap();
      await expect(message(page)).toHaveText('');
    });

test('on a computer the places Enter finds show though the field was left, and go with its text', async ({
  browser,
}) => {
  const page = await plan(browser, { size: COMPUTER });
  const status = page.locator('#status');
  const release = await holdAnswers(page);
  await field(page).fill(TYPED);
  await page.keyboard.press('Enter');
  await expect(status).toHaveText('Searching…');
  await page.locator('#route-panel').click({ position: { x: 5, y: 5 } });
  await page.waitForTimeout(400);
  await expect(status).toHaveText('Searching…');
  release();
  await expect(options(page).first()).toContainText('Rua das Acácias');
  await expect(status).toHaveText('Choose a place.');
  await options(page).first().click();
  await expect(options(page)).toHaveCount(0);
  const picker = page.locator('.placement-bar');
  await expect(picker).toBeVisible();
  await picker.getByRole('button', { name: 'Confirm' }).click();
  await expect(field(page)).toHaveValue('Rua das Acácias, Centro');
  // Suggestions close with the field, and so does what was said of them.
  await field(page, 1).pressSequentially(TYPED);
  await expect(status).toHaveText('Choose a place.');
  await page.locator('#route-panel').click({ position: { x: 5, y: 5 } });
  await expect(options(page, 1)).toHaveCount(0);
  await expect(status).toHaveText('Set your destination.');
});

test('on a computer an answer that comes with another field in use neither shows nor moves it', async ({
  browser,
}) => {
  const page = await plan(browser, { size: COMPUTER });
  const release = await holdAnswers(page);
  await field(page).fill(TYPED);
  await page.keyboard.press('Enter');
  await expect(page.locator('#status')).toHaveText('Searching…');
  await field(page, 1).click();
  // The first field's list goes, and with it what the search said.
  await expect(options(page)).toHaveCount(0);
  await expect(page.locator('#status')).toHaveText(EMPTY);
  await field(page, 1).pressSequentially('Ru');
  const before = await field(page, 1).boundingBox();
  release();
  await page.waitForTimeout(500);
  await expect(options(page)).toHaveCount(0);
  expect(await field(page, 1).boundingBox()).toEqual(before);
  await expect(field(page)).toHaveValue(TYPED);
});

for (const size of [PHONE, { width: 852, height: 393 }])
  for (const key of ['Tab', 'Shift+Tab']) {
    const at = `${key} at ${size.width}x${size.height}`;

    test(`coordinates end the search as they are left, at once or rested: ${at}`, async ({
      browser,
    }) => {
      const page = await plan(browser, { size });
      for (const rest of [0, 900]) {
        await field(page).tap();
        await field(page).fill('-22.93, -43.24');
        await expect(screen(page)).toBeVisible();
        // Rested, they are the point already, with the field still in use.
        if (rest) {
          await expect(field(page)).toHaveValue('-22.930000, -43.240000');
          await expect(screen(page)).toBeVisible();
        }
        await page.keyboard.press(key);
        await expect(screen(page)).toHaveCount(0);
        await expect(page.locator('[inert]')).toHaveCount(0);
        await expect(field(page)).toHaveValue('-22.930000, -43.240000');
        await field(page, 1).tap();
        await expect(field(page, 1)).toBeFocused();
        await page.keyboard.press('Escape');
      }
    });

    for (const what of ['nothing typed', 'an address', 'a search on its way'])
      test(`Tab goes round the search with ${what}, and Back ends it: ${at}`, async ({
        browser,
      }) => {
        const page = await plan(browser, { size });
        const release = await holdAnswers(page);
        await field(page).tap();
        if (what !== 'nothing typed') await field(page).fill(TYPED);
        if (what === 'a search on its way') {
          await page.keyboard.press('Enter');
          await expect(message(page)).toHaveText('Searching…');
        }
        // Out of it, the focus is on nothing of the page, and comes back in.
        const went: string[] = [];
        for (let presses = 0; presses < 12; presses++) {
          await page.keyboard.press(key);
          went.push(
            await page.evaluate(() => {
              const at = document.activeElement!;
              if (at === document.body) return 'out of the page';
              if (!at.closest('li.searching')) return 'behind it';
              return at.matches('.point-back') ? 'Back' : 'in the search';
            }),
          );
        }
        expect(went).not.toContain('behind it');
        expect(went).toContain('Back');
        await page.getByRole('button', { name: 'Back', exact: true }).focus();
        await page.keyboard.press('Enter');
        await expect(screen(page)).toHaveCount(0);
        await expect(page.locator('[inert]')).toHaveCount(0);
        release();
        await field(page, 1).tap();
        await expect(field(page, 1)).toBeFocused();
        await expect(field(page)).toHaveValue(
          what === 'nothing typed' ? '' : TYPED,
        );
      });
  }

test('coordinates typed are offered, and taken by Enter', async ({
  browser,
}) => {
  const page = await plan(browser);
  await field(page).tap();
  await field(page).fill('-22.95, -43.2');
  await expect(options(page)).toHaveText(['-22.95, -43.2 Coordinates']);
  await page.keyboard.press('Enter');
  await expect(screen(page)).toHaveCount(0);
  await expect(field(page)).toHaveValue('-22.950000, -43.200000');
  // Wrong ones are refused in the search itself.
  await field(page, 1).tap();
  await field(page, 1).fill('-122.95, -43.2');
  await page.keyboard.press('Enter');
  await expect(message(page, 1)).toContainText('Invalid coordinates');
  await expect(field(page, 1)).toHaveAttribute('aria-invalid', 'true');
});

test('the last row of the search comes above the keyboard, and the safe areas stay clear', async ({
  browser,
}) => {
  const page = await plan(browser);
  await (await safeArea(page)).set({ ...NO_INSETS, top: 47, bottom: 34 });
  const keyboard = await onScreenKeyboard(page);
  await field(page).tap();
  await keyboard(300);
  expect((await box(field(page))).y).toBeGreaterThanOrEqual(47 + 14);
  await field(page).fill(TYPED);
  await expect(options(page)).toHaveCount(5);
  await options(page).last().scrollIntoViewIfNeeded();
  const last = await box(options(page).last());
  expect(last.y + last.height).toBeLessThanOrEqual(PHONE.height - 300);
  await keyboard(0);
  await expect(screen(page)).toBeVisible();
});

test('on a computer the search opens in the box of the points, under its row and over nothing', async ({
  browser,
}) => {
  const page = await plan(browser, { size: COMPUTER });
  await field(page).click();
  await expect(screen(page)).toHaveCount(0);
  const found = page.locator('.point-search').first();
  const points = await box(page.locator('.point-box'));
  const at = await box(found);
  expect(Math.abs(at.width - points.width)).toBeLessThanOrEqual(2);
  const first = await box(field(page));
  expect(at.y).toBeGreaterThanOrEqual(first.y + first.height);
  const second = await box(field(page, 1));
  expect(second.y).toBeGreaterThanOrEqual(at.y + at.height);
  // Reverse stays on the line above the second point.
  const reverse = await box(page.locator('#reverse'));
  expect(Math.abs(reverse.y + 20 - second.y)).toBeLessThanOrEqual(1);
  expect(await coveredControls(page, '#points')).toEqual([]);
  await hearPage(page);
  await field(page).pressSequentially(TYPED);
  await expect(options(page)).toHaveCount(5);
  await heardOnce(page, 'Choose a place.');
  await page.keyboard.press('Escape');
  await expect(found).toBeHidden();
});

for (const [width, height] of [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 932],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1440, 900],
])
  for (const language of ['en-US', 'pt-BR'] as const)
    test(`Plan and its search fit at ${width}x${height} (${language})`, async ({
      browser,
    }) => {
      const page = await plan(browser, { size: { width, height }, language });
      // The widest font of the machines this runs on (docs/TESTING.md).
      await drawIn(page, 'DejaVu Sans');
      expect(await badlyLaid(page, '#route-panel')).toEqual([]);
      await field(page).click();
      await expect(options(page)).toHaveCount(5);
      // What the field takes is said whole at the narrowest, and the list,
      // a stop of the Tab key where it scrolls, has a name.
      if (width === 320)
        expect(
          await field(page).evaluate((input: HTMLInputElement) => {
            const { font, borderLeftWidth, paddingLeft, paddingRight } =
              getComputedStyle(input);
            const context = document.createElement('canvas').getContext('2d')!;
            context.font = font;
            return (
              input.getBoundingClientRect().width -
              2 * parseFloat(borderLeftWidth) -
              parseFloat(paddingLeft) -
              parseFloat(paddingRight) -
              context.measureText(input.placeholder).width
            );
          }),
        ).toBeGreaterThanOrEqual(0);
      await expect(page.locator('.point-search').first()).toHaveAccessibleName(
        language === 'pt-BR' ? 'Busca do ponto 1' : 'Search of point 1',
      );
      expect(await badlyLaid(page, '#points li')).toEqual([]);
      await field(page).fill(TYPED);
      await expect(options(page)).toHaveCount(5);
      await expect(options(page).nth(1).locator('strong')).toBeVisible();
      expect(await badlyLaid(page, '#points li')).toEqual([]);
      await options(page).last().scrollIntoViewIfNeeded();
      await expect(options(page).last()).toBeInViewport({ ratio: 1 });
    });

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [1280, 800],
] as const)
  for (const times of [1.5, 2])
    test(`the search keeps its words whole with the text ${times} times larger at ${width}x${height}`, async ({
      browser,
    }) => {
      const page = await plan(browser, {
        size: { width, height },
        language: 'pt-BR',
      });
      /** As a device's text setting: every text larger, and nothing else. */
      const enlarge = () =>
        list(page).evaluate((list, times) => {
          const all = [...list.querySelectorAll<HTMLElement>('*')];
          const sizes = all.map((e) =>
            parseFloat(getComputedStyle(e).fontSize),
          );
          all.forEach((e, i) => (e.style.fontSize = `${sizes[i] * times}px`));
        }, times);
      /** Rows whose words are cut, or pass their row. */
      const cut = () =>
        list(page).evaluate((list) =>
          [...list.querySelectorAll<HTMLElement>('button')].flatMap((row) => {
            const room = row.getBoundingClientRect();
            return [...row.querySelectorAll<HTMLElement>('b, span, strong, em')]
              .filter((part) => part.getClientRects().length > 0)
              .filter((part) => {
                const box = part.getBoundingClientRect();
                return (
                  part.scrollWidth > part.clientWidth + 1 ||
                  box.right > room.right + 1 ||
                  box.bottom > room.bottom + 1
                );
              })
              .map((part) => part.textContent);
          }),
        );
      await field(page).click();
      await expect(options(page)).toHaveCount(5);
      await enlarge();
      expect(await cut()).toEqual([]);
      await field(page).fill(TYPED);
      await expect(options(page)).toHaveCount(5);
      await enlarge();
      expect(await cut()).toEqual([]);
    });

test('suggestions that come with the keyboard put down show in the search', async ({
  browser,
}) => {
  const page = await plan(browser);
  const release = await holdAnswers(page);
  await field(page).tap();
  await field(page).fill(TYPED);
  await expect(message(page)).toHaveText('Searching…');
  await field(page).blur();
  release();
  await expect(options(page)).toHaveCount(5);
  await expect(message(page)).toHaveText('Choose a place.');
  await expect(screen(page)).toBeVisible();
});

test('Escape ends the search with the focus out of its row, but not under a dialog', async ({
  browser,
}) => {
  const page = await plan(browser);
  // As Safari and Firefox, which have no CloseWatcher to hear the key for it.
  await page.addInitScript(() =>
    Reflect.deleteProperty(window, 'CloseWatcher'),
  );
  await page.reload();
  await mapReady(page);
  await field(page).tap();
  await field(page).blur();
  await page.evaluate(() => {
    const dialog = document.createElement('dialog');
    dialog.id = 'over';
    document.body.append(dialog);
    dialog.showModal();
  });
  await page.keyboard.press('Escape');
  await expect(page.locator('#over')).not.toHaveAttribute('open');
  await expect(screen(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(screen(page)).toHaveCount(0);
  await expect(page.locator('.point-number').first()).toBeFocused();
  await expect(page.locator('#sheet [inert], #sheet[inert]')).toHaveCount(0);
});

test('choosing no file gives the focus back to the button that asked for one', async ({
  browser,
}) => {
  const page = await plan(browser);
  await mapReady(page);
  page.on('filechooser', () => {});
  // As Safari, which gives a pressed button no focus.
  await page
    .locator('#start-import')
    .evaluate((button: HTMLButtonElement) => button.click());
  await page.locator('#import').dispatchEvent('cancel');
  await expect(page.locator('#start-import')).toBeFocused();
});

test('with editing locked the ways to start are off, and on again unlocked', async ({
  browser,
}) => {
  const page = await plan(browser);
  await mapReady(page);
  const ways = page.locator('#start-options button');
  const colors = () =>
    ways.evaluateAll((all) =>
      all.flatMap((button) =>
        [button, ...button.querySelectorAll('strong, span, svg')].map(
          (part) => getComputedStyle(part).color,
        ),
      ),
    );
  const before = await colors();
  await pressMapTool(page, 'lock');
  for (const way of await ways.all()) await expect(way).toBeDisabled();
  const off = await colors();
  expect(new Set(off).size).toBe(1);
  expect(off).not.toContain(before[0]);
  await page.locator('#panel-toggle').click();
  await expect(page.locator('.import-button input')).toBeDisabled();
  await page.locator('#panel-toggle').click();
  await page.locator('#unlock').click();
  for (const way of await ways.all()) await expect(way).toBeEnabled();
  expect(await colors()).toEqual(before);
});

test('a touch outside the field puts the keyboard down, and keeps the search and its text', async ({
  browser,
}) => {
  const page = await plan(browser);
  const keyboard = await onScreenKeyboard(page);
  await field(page).tap();
  await field(page).fill('Ru');
  // With no keyboard up, a touch is not one to put it down.
  const blank = { x: 195, y: PHONE.height - 330 };
  await page.touchscreen.tap(blank.x, blank.y);
  await expect(field(page)).toBeFocused();
  await keyboard(300);
  // A control keeps its first touch, and the field its keyboard.
  await page.locator('.searching .point-clear').tap();
  await expect(field(page)).toHaveValue('');
  await expect(field(page)).toBeFocused();
  await field(page).fill('Ru');
  await field(page).tap();
  await expect(field(page)).toBeFocused();
  // A finger held, as to select text, is neither a tap nor a drag. Emulated,
  // it sends a mouse press which alone would move the focus: held back, only
  // the app could.
  await page.evaluate(() =>
    document.addEventListener('mousedown', (event) => event.preventDefault(), {
      capture: true,
      once: true,
    }),
  );
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [blank],
  });
  await page.waitForTimeout(600);
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
  await expect(field(page)).toBeFocused();
  await page.touchscreen.tap(blank.x, blank.y);
  await expect(field(page)).not.toBeFocused();
  await expect(screen(page)).toBeVisible();
  await expect(field(page)).toHaveValue('Ru');
  // A drag over what does not scroll, too.
  await field(page).tap();
  await swipe(page, blank, { x: blank.x, y: blank.y - 120 });
  await expect(field(page)).not.toBeFocused();
  await expect(screen(page)).toBeVisible();
});

test('scrolling the suggestions keeps the keyboard up', async ({ browser }) => {
  const page = await plan(browser, { size: { width: 360, height: 640 } });
  const keyboard = await onScreenKeyboard(page);
  await field(page).tap();
  await keyboard(300);
  await field(page).fill(TYPED);
  await expect(options(page)).toHaveCount(5);
  const scrolled = () =>
    options(page)
      .first()
      .evaluate((option) => {
        for (let e = option.parentElement; e; e = e.parentElement)
          if (e.scrollTop > 0) return true;
        return false;
      });
  await swipe(page, { x: 180, y: 320 }, { x: 180, y: 180 });
  await expect.poll(scrolled).toBe(true);
  await expect(field(page)).toBeFocused();
});

test('suggestions for a field left as the window widens say no more that they are sought', async ({
  browser,
}) => {
  const page = await plan(browser);
  const release = await holdAnswers(page);
  await field(page).tap();
  await field(page).fill(TYPED);
  await expect(message(page)).toHaveText('Searching…');
  await field(page).blur();
  // Past the moment a field left keeps its list, which the search's screen
  // holds beyond it.
  await page.waitForTimeout(500);
  await page.setViewportSize(COMPUTER);
  await expect(screen(page)).toHaveCount(0);
  release();
  await expect(page.locator('#status')).toHaveText(EMPTY);
});

test('a drag over a suggestion chooses nothing, and a single tap chooses it', async ({
  browser,
}) => {
  const page = await plan(browser, { size: { width: 360, height: 640 } });
  await field(page).tap();
  await field(page).fill(TYPED);
  await expect(options(page)).toHaveCount(5);
  // The keyboard put down, as before the list is read.
  await field(page).blur();
  const first = await box(options(page).first());
  const from = { x: first.x + 80, y: first.y + first.height / 2 };
  // Short and long, down at the list's top, where nothing scrolls, and up.
  for (const by of [14, 20, 120, -20, -150]) {
    await swipe(page, from, { x: from.x, y: from.y + by });
    await page.waitForTimeout(100);
    await expect(screen(page)).toBeVisible();
    await expect(field(page)).toHaveValue(TYPED);
    await page
      .locator('.searching .point-search')
      .evaluate((list) => (list.scrollTop = 0));
  }
  // The touch that stops a list still moving chooses nothing either.
  await page.waitForTimeout(200);
  await page.evaluate(() =>
    document
      .querySelector('.searching .point-search')!
      .dispatchEvent(new Event('scroll')),
  );
  await options(page).first().tap();
  await expect(screen(page)).toBeVisible();
  await page.waitForTimeout(200);
  // What scrolls behind the search moves nothing in it: the tap is a choice.
  await page.evaluate(() =>
    document.querySelector('#route-panel')!.dispatchEvent(new Event('scroll')),
  );
  await options(page).first().tap();
  await expect(screen(page)).toHaveCount(0);
  await expect(field(page)).not.toHaveValue(TYPED);
});

for (const [width, language] of [
  [320, 'en-US'],
  [360, 'pt-BR'],
  [375, 'pt-BR'],
  [390, 'pt-BR'],
] as const)
  test(`the search's empty field has a hint where its text starts, and no placeholder for the caret to follow, at ${width} px (${language})`, async ({
    browser,
  }) => {
    const page = await plan(browser, {
      size: { width, height: 740 },
      language,
    });
    const native = await field(page).getAttribute('placeholder');
    await field(page).tap();
    const hint = page.locator('.point-hint');
    await expect(hint).toBeVisible();
    // An iPhone may draw the caret at the placeholder's end: it has no width.
    await expect(field(page)).toHaveAttribute('placeholder', '\u200b');
    const words = (await hint.textContent())!;
    await expect(field(page)).toHaveAccessibleDescription(words);
    const place = await field(page).evaluate((input) => {
      const style = getComputedStyle(input);
      const hint = document.querySelector('.point-hint')!;
      return {
        start:
          input.getBoundingClientRect().left +
          parseFloat(style.borderLeftWidth) +
          parseFloat(style.paddingLeft),
        hint: hint.getBoundingClientRect().left,
        sizes: [style.fontSize, getComputedStyle(hint).fontSize],
        cut: hint.scrollWidth - hint.clientWidth,
      };
    });
    expect(place.hint).toBe(place.start);
    expect(place.sizes[0]).toBe(place.sizes[1]);
    expect(place.cut).toBeLessThanOrEqual(0);
    // A press on it is one on the field, and what is typed takes its place.
    const at = await box(hint);
    await page.touchscreen.tap(at.x + at.width - 4, at.y + at.height / 2);
    await expect(field(page)).toBeFocused();
    await field(page).pressSequentially('Ru');
    await expect(field(page)).toHaveValue('Ru');
    await expect(hint).toBeHidden();
    await expect(field(page)).toHaveAccessibleDescription('');
    await page.locator('.searching .point-clear').tap();
    await expect(hint).toBeVisible();
    await page.locator('.point-back').tap();
    await expect(hint).toHaveCount(0);
    await expect(field(page)).toHaveAttribute('placeholder', native!);
  });

for (const at of ['start', 'end'] as const)
  test(`the first tap after loading, at the ${at} of the empty field, focuses it only once it is the search`, async ({
    browser,
  }) => {
    const page = await plan(browser, { language: 'pt-BR' });
    await mapReady(page);
    await page.evaluate(() => {
      const heard: string[] = [];
      Object.assign(window, { heard });
      const field = document.querySelector<HTMLInputElement>('#location-0')!;
      const place = () => {
        const { x, y, width } = field.getBoundingClientRect();
        return [x, y, width, field.selectionStart, field.selectionEnd].join();
      };
      field.addEventListener('focus', () => heard.push(`focus ${place()}`));
      // Of the tap itself nothing is left, which could place the caret.
      for (const type of ['mousedown', 'mouseup', 'click'])
        document.addEventListener(type, () => heard.push(type), true);
      Object.assign(window, { place });
    });
    const { x, y, width, height } = await box(field(page));
    await page.touchscreen.tap(
      at === 'start' ? x + 12 : x + width - 70,
      y + height / 2,
    );
    await expect(screen(page)).toBeVisible();
    await expect(field(page)).toBeFocused();
    await expect(options(page)).toHaveCount(5);
    await page.waitForTimeout(400);
    // Where the focus found it is where it stays, with the caret at 0.
    const [heard, place] = await page.evaluate(() => {
      const { heard, place } = window as never as {
        heard: string[];
        place: () => string;
      };
      return [heard, place()] as const;
    });
    expect(heard).toEqual([`focus ${place}`]);
    expect(place).toMatch(/,0,0$/);
    await page.keyboard.type('Ru');
    await expect(field(page)).toHaveValue('Ru');
    // Left and come back to with text, the tap is the browser's own.
    await page.locator('.point-back').tap();
    await expect(screen(page)).toHaveCount(0);
    await field(page).tap();
    await expect(screen(page)).toBeVisible();
    await expect(field(page)).toBeFocused();
    expect(
      await page.evaluate(() => (window as never as { heard: string[] }).heard),
    ).toContain('mousedown');
  });

test('what is no tap on an empty field opens no search, and a click without touches does', async ({
  browser,
}) => {
  const page = await plan(browser);
  await mapReady(page);
  const { x, y, width, height } = await box(field(page));
  const middle = { x: x + width / 2, y: y + height / 2 };
  await swipe(page, middle, { x: middle.x, y: middle.y - 90 });
  await page.waitForTimeout(200);
  await expect(screen(page)).toHaveCount(0);
  await expect(field(page)).not.toBeFocused();
  // As a screen reader presses it.
  await field(page).evaluate((input: HTMLInputElement) => {
    input.focus();
    input.click();
  });
  await expect(screen(page)).toBeVisible();
  await expect(field(page)).toBeFocused();
  await page.locator('.point-back').tap();
  await pressMapTool(page, 'lock');
  await field(page).tap();
  await expect(screen(page)).toHaveCount(0);
});

test('a drag puts the keyboard down as it starts, before the page could move', async ({
  browser,
}) => {
  const page = await plan(browser);
  const keyboard = await onScreenKeyboard(page);
  await field(page).tap();
  await field(page).fill('Ca');
  await keyboard(300);
  const session = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: y === undefined ? [] : [{ x: 195, y }],
    });
  await touch('touchStart', 480);
  await touch('touchMove', 476);
  await expect(field(page)).toBeFocused();
  await touch('touchMove', 460);
  await expect(field(page)).not.toBeFocused();
  await touch('touchEnd');
  await expect(screen(page)).toBeVisible();
  await expect(field(page)).toHaveValue('Ca');
});

test('the bar stays at the end of what shows as the browser bars fold and come back', async ({
  browser,
}) => {
  const page = await plan(browser);
  await mapReady(page);
  const hide = await onScreenKeyboard(page);
  const bar = page.locator('.app-nav');
  const ends = async () => {
    const [nav, main] = [await box(bar), await box(page.locator('main'))];
    return [main.y, main.y + main.height - nav.y, nav.y + nav.height].map(
      Math.round,
    );
  };
  // `main` from the top, no space between it and the bar, the bar at the end.
  const at = (end: number, top = 0) =>
    expect.poll(ends, { message: `${top} to ${end}` }).toEqual([top, 0, end]);
  const { height } = PHONE;
  await at(height);
  // A browser bar back over the page's fixed area, and folded away again.
  await hide(60);
  await at(height - 60);
  // The same in an area that scrolls, whose scroll is its own.
  await openArea(page, 'settings');
  const body = page.locator('.app-area:not([hidden]) .area-body').first();
  await body.evaluate((area) => (area.scrollTop = 80));
  await at(height - 60);
  expect(await body.evaluate((area) => area.scrollTop)).toBeGreaterThan(0);
  await openArea(page, 'plan');
  await hide(0);
  await at(height);
  expect(
    await page.evaluate(() =>
      document.body.style.getPropertyValue('--view-gap'),
    ),
  ).toBe('');
  // More of the page shows than the fixed area has.
  await hide(-50);
  await at(height + 50);
  // A keyboard is no such bar: nothing moves for it, and all is back after.
  await field(page).tap();
  await hide(300);
  await expect(bar).toBeHidden();
  await expect
    .poll(() =>
      page.evaluate(
        () => document.querySelector('#app')!.getBoundingClientRect().height,
      ),
    )
    .toBe(height);
  await hide(0);
  await page.locator('.point-back').tap();
  await expect(bar).toBeVisible();
  await at(height);
  // Turned, also with a bar over the page meanwhile.
  await hide(40);
  await at(height - 40);
  await page.setViewportSize({ width: 844, height: 390 });
  await at(350);
  await hide(0);
  await at(390);
});

test('nothing moves for the browser bars under a finger', async ({
  browser,
}) => {
  const page = await plan(browser);
  await mapReady(page);
  const hide = await onScreenKeyboard(page);
  const end = async () => {
    const { y, height } = await box(page.locator('.app-nav'));
    return y + height;
  };
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: 195, y: 200 }],
  });
  await hide(60);
  await page.waitForTimeout(400);
  expect(await end()).toBe(PHONE.height);
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
  await expect.poll(end).toBe(PHONE.height - 60);
});

test('a drag puts the keyboard down though the panel behind the search scrolls', async ({
  browser,
}) => {
  const page = await plan(browser, { size: { width: 360, height: 640 } });
  const keyboard = await onScreenKeyboard(page);
  await field(page).tap();
  await keyboard(300);
  // A short list, which has nothing to scroll.
  await field(page).fill('Ca');
  const scroller = page.locator('.searching .point-search');
  expect(
    await scroller.evaluate((list) => list.scrollHeight - list.clientHeight),
  ).toBe(0);
  expect(
    await page
      .locator('#route-panel')
      .evaluate((panel) => panel.scrollHeight - panel.clientHeight),
  ).toBeGreaterThan(0);
  const results = await box(page.locator('.searching .point-search'));
  const blank = { x: 180, y: results.y + results.height - 30 };
  for (const to of [
    { x: blank.x, y: blank.y - 120 },
    { x: blank.x - 120, y: blank.y },
  ]) {
    await field(page).tap();
    await expect(field(page)).toBeFocused();
    await swipe(page, blank, to);
    await expect(field(page)).not.toBeFocused();
    await expect(screen(page)).toBeVisible();
  }
});

/** How far the icon and the words of a button are, as one, from its middle. */
const offCenter = (button: Locator) =>
  button.evaluate((whole) => {
    const { left, right } = whole.getBoundingClientRect();
    const icon = whole.querySelector('.button-icon')!.getBoundingClientRect();
    const words = document.createRange();
    words.selectNodeContents(whole.querySelector('.button-label')!);
    const end = words.getBoundingClientRect().right;
    if (whole.querySelectorAll('svg').length !== 1) return Infinity;
    return Math.abs((icon.left + end) / 2 - (left + right) / 2);
  });

for (const language of ['en-US', 'pt-BR'] as const)
  test(`Import is centered in the closed sheet (${language})`, async ({
    browser,
  }) => {
    const page = await plan(browser, { language });
    await mapReady(page);
    await page.locator('#panel-toggle').tap();
    const load = page.locator('#action-bar .import-button');
    await expect(load).toBeVisible();
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 780 });
      await expect.poll(async () => (await box(load)).width).toBe(width - 32);
      expect(await offCenter(load), `${width}`).toBeLessThan(1);
    }
  });

for (const language of ['en-US', 'pt-BR'] as const)
  test(`the bar of an activity cuts neither of its buttons (${language})`, async ({
    browser,
  }) => {
    const page = await plan(browser, { language });
    await mapReady(page);
    await page.locator('#import').setInputFiles({
      name: 'ride.gpx',
      mimeType: 'application/gpx+xml',
      buffer: Buffer.from(activityGpx(ride())),
    });
    const replay = page.locator('#activity-replay');
    const load = page.locator('#action-bar .import-button');
    await expect(replay).toBeVisible();
    for (const [width, height] of [
      [320, 568],
      [360, 640],
      [390, 844],
      [430, 932],
      [700, 900],
      [844, 390],
      [1280, 800],
    ]) {
      await page.setViewportSize({ width, height });
      const wide = `${width}x${height}`;
      for (const button of [replay, load])
        await expect
          .poll(
            () =>
              button.evaluate((b) =>
                [b, ...b.querySelectorAll('.button-label')].every(
                  (part) => part.scrollWidth <= part.clientWidth + 1,
                ),
              ),
            { message: wide },
          )
          .toBe(true);
      const [a, b, bar] = await Promise.all([
        box(replay),
        box(load),
        box(page.locator('#action-bar .export-actions')),
      ]);
      expect(await offCenter(load), wide).toBeLessThan(1);
      // Side by side as equals, or one over the other across the bar.
      if (Math.abs(a.y - b.y) < 1)
        expect(b.width, wide).toBeLessThan(a.width * 1.5);
      else {
        expect(a.y, wide).toBeLessThan(b.y);
        for (const each of [a, b])
          expect(Math.abs(each.width - bar.width), wide).toBeLessThan(1);
      }
    }
  });

/** The styles only iOS takes, also in this browser, which shows what they draw
 * but never iOS's own caret. */
const asOnIos = (page: Page) =>
  page.route('**/assets/style-*.css', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      /@supports\s*\(-webkit-touch-callout:\s*none\)/g,
      '@supports (display: block)',
    );
    await route.fulfill({ response, body });
  });
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

/** How far the caret drawn for an empty field is from where its text starts,
 * and from the middle of its height; null without one. */
const drawnCaret = (input: Locator) =>
  input.evaluate((el) => {
    const form = el.closest('form')!;
    const caret = getComputedStyle(form, '::before');
    if (caret.content === 'none') return null;
    const style = getComputedStyle(el);
    const from = form.getBoundingClientRect();
    const { left, top, height } = el.getBoundingClientRect();
    return [
      from.left +
        parseFloat(caret.left) -
        (left +
          parseFloat(style.borderLeftWidth) +
          parseFloat(style.paddingLeft)),
      from.top +
        parseFloat(caret.top) +
        parseFloat(caret.height) / 2 -
        (top + height / 2),
    ].map(Math.round);
  });

for (const index of [0, 1])
  for (const early of [true, false])
    test(`on iOS the empty field of point ${index + 1} has its caret at the text start on the first tap ${early ? 'before' : 'after'} the map loads`, async ({
      browser,
    }) => {
      const page = await plan(browser, { language: 'pt-BR' });
      await asOnIos(page);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const release = early ? await withoutFile(page, MAPLIBRE_FILE) : null;
      await page.reload();
      if (!early) await mapReady(page);
      const keyboard = await onScreenKeyboard(page);
      const input = field(page, index);
      // iOS takes the color as the focus comes, so it is there before it.
      await expect(input).toHaveCSS('caret-color', TRANSPARENT);
      expect(await drawnCaret(input)).toBeNull();
      await input.tap();
      await expect(input).toBeFocused();
      const hint = page.locator('.point-hint');
      await expect(hint).toBeVisible();
      await expect(input).toHaveCSS('caret-color', TRANSPARENT);
      expect(await drawnCaret(input)).toEqual([0, 0]);
      expect(
        await input.evaluate(
          (el) =>
            getComputedStyle(el.closest('form')!, '::before').animationName,
        ),
      ).toBe('none');
      await keyboard(300);
      release?.();
      await mapReady(page);
      expect(await drawnCaret(input)).toEqual([0, 0]);
      // The system's own returns with the text, and goes with it.
      await page.keyboard.type('R');
      await expect(input).not.toHaveCSS('caret-color', TRANSPARENT);
      expect(await drawnCaret(input)).toBeNull();
      await expect(hint).toBeHidden();
      await page.keyboard.type('ua');
      await input.press('Shift+ArrowLeft');
      await page.keyboard.type('i');
      await expect(input).toHaveValue('Rui');
      await input.fill('');
      expect(await drawnCaret(input)).toEqual([0, 0]);
      await input.blur();
      expect(await drawnCaret(input)).toBeNull();
    });

test('on iOS an empty field in use outside the search has its caret at the text start too', async ({
  browser,
}) => {
  const page = await plan(browser);
  await asOnIos(page);
  // Focused before the app starts, the search opens only with it.
  const release = await withoutReact(page);
  await page.reload({ waitUntil: 'commit' });
  const input = field(page);
  await input.tap();
  await expect(input).toBeFocused();
  await expect(screen(page)).toHaveCount(0);
  await expect(input).toHaveCSS('caret-color', TRANSPARENT);
  expect(await drawnCaret(input)).toEqual([0, 0]);
  release();
  await expect(screen(page)).toBeVisible();
  await expect(input).toBeFocused();
  expect(await drawnCaret(input)).toEqual([0, 0]);
});
