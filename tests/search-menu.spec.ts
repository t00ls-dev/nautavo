import { mockBasemap } from './map-helpers';
import { defaults, encodeState } from '../src/core';
import { test, expect, type Locator, type Page } from '@playwright/test';
import { base, boxSettled, setLanguage, pressMapTool } from './app-helpers';

const start = '-22.900000, -43.100000';

test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
});
/** The field's two commands, by their full names (tiles show shorter ones). */
async function expectCommands(options: Locator) {
  await expect(options).toHaveCount(2);
  await expect(options.nth(0)).toHaveAccessibleName('My location');
  await expect(options.nth(1)).toHaveAccessibleName('Choose on map');
}
async function setup(page: Page, lang: 'en' | 'pt' = 'en') {
  await mockBasemap(page);
  await page.route('https://photon.komoot.io/**', (r) =>
    r.fulfill({
      json: {
        features: [
          {
            geometry: { type: 'Point', coordinates: [-43.0, -22.9] },
            properties: {
              name: 'Posto Shell',
              street: 'Avenida Roberto Silveira',
              city: 'Maricá',
              country: 'Brasil',
            },
          },
        ],
      },
    }),
  );
  await page.route('**/route/v1/driving/**', async (r) => {
    const part = new URL(r.request().url()).pathname.split('/driving/')[1];
    const points = part.split(';').map((p) => p.split(',').map(Number));
    await r.fulfill({
      json: {
        code: 'Ok',
        waypoints: points.map((location) => ({ location, distance: 0 })),
        routes: [
          {
            distance: 10000,
            duration: 600,
            geometry: { coordinates: points },
            legs: points.slice(1).map(() => ({ steps: [] })),
          },
        ],
      },
    });
  });
  const state = defaults();
  state.points = [
    { name: 'Start', coord: [-22.9, -43.1] },
    { name: 'Destination', coord: null },
  ];
  await page.goto(
    `${base}${lang === 'pt' ? '?lang=pt' : ''}${encodeState(state)}`,
  );
  if (lang === 'en') await setLanguage(page, 'en');
  await expect(page.locator('#location-0')).toHaveValue(start);
}

test('a focused field offers My location and Choose on map, then places with their distance', async ({
  page,
}) => {
  await setup(page);
  const menu = page.locator('#suggestions-1');
  await page.locator('#location-1').focus();
  await expectCommands(menu.getByRole('option'));
  await expect(page.locator('#location-1')).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await page.locator('#location-1').pressSequentially('posto');
  const place = menu.locator('.suggestion-place');
  await expect(place).toHaveCount(1);
  await expect(place.locator('b')).toHaveText('Posto Shell');
  await expect(place.locator('small')).toHaveText(
    'Avenida Roberto Silveira, Maricá, Brasil',
  );
  // From the start, 0.1° of longitude away at this latitude.
  await expect(place.locator('em')).toHaveText('10.2 km');
  await expect(place).toHaveAccessibleName(
    'Posto Shell, Avenida Roberto Silveira, Maricá, Brasil, 10.2 km',
  );
  await page.keyboard.press('Escape');
  await expect(menu.getByRole('option')).toHaveCount(0);
});

test('Choose on map places an empty point under the crosshair', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  await page.locator('#location-1').focus();
  await page
    .locator('#suggestions-1')
    .getByRole('option', { name: 'Choose on map' })
    .click();
  const bar = page.locator('.placement-bar');
  await expect(bar).toContainText('Move the map to place point 2');
  await expect(page.locator('.placement-pin')).toBeVisible();
  await bar.getByRole('button', { name: 'Confirm' }).click();
  await expect(bar).toBeHidden();
  await expect(page.locator('#location-1')).toHaveValue(
    /^-?\d+\.\d{6}, -?\d+\.\d{6}$/,
  );
  await expect(page.locator('.maplibregl-marker.route-marker')).toHaveCount(2);
});

test('My location sets the point to the exact position', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({
    latitude: -22.912345,
    longitude: -43.176543,
    accuracy: 10,
  });
  await setup(page, 'pt');
  await page.locator('#location-1').focus();
  await page
    .locator('#suggestions-1')
    .getByRole('option', { name: 'Minha localização' })
    .click();
  await expect(page.locator('#location-1')).toHaveValue(
    '-22.912345, -43.176543',
  );
});

for (const order of ['first', 'last'] as const)
  test(`two fields finding the location, both timed out, leave no Finding your location, the ${order} asked answering first`, async ({
    page,
  }) => {
    // Each request waits for the test to time it out.
    await page.addInitScript(() => {
      const timeouts: PositionErrorCallback[] = [];
      Object.assign(window, { timeouts });
      Object.defineProperty(navigator.geolocation, 'getCurrentPosition', {
        value: (_ok: unknown, fail: PositionErrorCallback) => {
          timeouts.push(fail);
        },
      });
    });
    await setup(page);
    const line = page.locator('#status');
    const before = await line.textContent();
    for (const field of [0, 1]) {
      await page.locator(`#location-${field}`).focus();
      await page
        .locator(`#suggestions-${field}`)
        .getByRole('option', { name: 'My location' })
        .click();
      await expect(line).toHaveText('Finding your location…');
    }
    const timeOut = (index: number) =>
      page.evaluate((index) => {
        const { timeouts } = window as unknown as {
          timeouts: PositionErrorCallback[];
        };
        timeouts[index]({ code: 3 } as GeolocationPositionError);
      }, index);
    const [answers, then] = order === 'first' ? [0, 1] : [1, 0];
    // One answer, the other still asked: still finding.
    await timeOut(answers);
    await expect(line).toHaveText('Finding your location…');
    // The last one: the line as it was, and the notice of the timeout.
    await timeOut(then);
    await expect(line).toHaveText(before!);
    await expect(page.locator('#snackbar .snackbar-message')).toContainText(
      'timed out',
    );
  });

test('a locked route offers no menu in its fields', async ({ page }) => {
  await setup(page);
  await pressMapTool(page, 'lock');
  await page.locator('#location-1').focus();
  await expect(page.locator('#suggestions-1').getByRole('option')).toHaveCount(
    0,
  );
});

test.describe('phone', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  test('a tap still chooses when the field lost focus first, as on iPhones', async ({
    page,
  }) => {
    // The page's clock is held while the tap arrives, so the 300 ms the list
    // waits after a blur does not depend on how fast the test machine is.
    await page.clock.install();
    await setup(page);
    await page.locator('#location-1').tap();
    const option = page
      .locator('#suggestions-1')
      .getByRole('option', { name: 'Choose on map' });
    await expect(option).toBeVisible();
    // The field raised the sheet (#204): aim once the menu stops moving.
    await boxSettled(page, '#suggestions-1');
    const box = (await option.boundingBox())!;
    const cdp = await page.context().newCDPSession(page);
    const point = { x: box.x + 40, y: box.y + box.height / 2 };
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
    // The keyboard closing blurs the field before the tap arrives.
    await page.locator('#location-1').evaluate((input) => input.blur());
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [point],
    });
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await page.clock.resume();
    await expect(page.locator('.placement-bar')).toContainText(
      'Move the map to place point 2',
    );
  });
  test('a tapped suggestion sets its point and presses nothing under the finger (#256)', async ({
    page,
  }) => {
    await setup(page);
    // A new route: Start is empty and the sheet starts low, as on a first visit.
    await page.goto(base);
    await setLanguage(page, 'en');
    const field = page.locator('#location-0');
    await field.tap();
    await field.pressSequentially('posto');
    const place = page
      .locator('#suggestions-0')
      .getByRole('option', { name: /Posto Shell/ });
    await expect(place).toBeVisible();
    await boxSettled(page, '#suggestions-0');
    const box = (await place.boundingBox())!;
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    // The list closes as the finger lifts; the click the browser sends after
    // the touch then lands on whatever moved under it. Counted as it reaches
    // the page (before the app's own listener) and as it would leave it.
    await page.evaluate(() => {
      const counts = { reached: 0, passed: 0 };
      Object.assign(window, { clickCounts: counts });
      document.addEventListener('click', () => counts.reached++, true);
      window.addEventListener('click', () => counts.passed++);
    });
    await page.touchscreen.tap(point.x, point.y);
    await expect(field).toHaveValue(/^Posto Shell/);
    // A click that slipped through would land right after the tap.
    await page.waitForTimeout(300);
    // The browser did send that click, and it pressed nothing.
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { clickCounts: Record<string, number> })
            .clickCounts,
      ),
    ).toEqual({ reached: 1, passed: 0 });
    await expect(field).toHaveValue(/^Posto Shell/);
    await expect(page.locator('#location-1')).toHaveValue('');
    // Trip options, which show from the first point on (#306), stay closed.
    await expect(page.locator('#trip-options')).not.toHaveAttribute('open', '');
  });
  test('the menu is as wide as its field, right below it', async ({ page }) => {
    await setup(page);
    await page.locator('#location-1').tap();
    const menu = page.locator('#suggestions-1');
    await expect(menu.getByRole('option').first()).toBeVisible();
    await boxSettled(page, '#suggestions-1');
    const field = (await page.locator('#location-1').boundingBox())!,
      box = (await menu.boundingBox())!;
    expect(Math.abs(box.x - field.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(box.width - field.width)).toBeLessThanOrEqual(1);
    expect(box.y).toBeGreaterThanOrEqual(field.y + field.height);
  });
  test('typing leaves only places in the menu, and clearing the field brings its commands back', async ({
    page,
  }) => {
    await setup(page);
    const field = page.locator('#location-1');
    const options = page.locator('#suggestions-1').getByRole('option');
    await field.tap();
    await expectCommands(options);
    await field.pressSequentially('posto');
    await expect(options).toHaveCount(1);
    await expect(options.locator('b')).toHaveText('Posto Shell');
    await page.getByRole('button', { name: 'Clear location of point 2' }).tap();
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();
    await expectCommands(options);
  });
  test('the clear button empties the field and keeps the point', async ({
    page,
  }) => {
    await setup(page, 'pt');
    const field = page.locator('#location-0');
    const clear = page.getByRole('button', { name: 'Limpar local do ponto 1' });
    // Inside the field, apart from the × that removes the point.
    const box = (await field.boundingBox())!,
      button = (await clear.boundingBox())!;
    expect(button.x).toBeGreaterThanOrEqual(box.x);
    expect(button.x + button.width).toBeLessThanOrEqual(box.x + box.width);
    await clear.tap();
    await expect(field).toHaveValue('');
    await expect(page.locator('#points li')).toHaveCount(2);
    await expect(clear).toBeHidden();
    await expect(
      page.getByRole('button', { name: 'Remover ponto 1' }),
    ).toBeVisible();
  });
  test("a point's menu offers no Save as favorite", async ({ page }) => {
    await setup(page);
    // The start is set, the case where the menu used to offer it.
    await page.locator('#location-0').tap();
    const options = page.locator('#suggestions-0').getByRole('option');
    await expectCommands(options);
    await expect(
      page.getByRole('option', { name: 'Save as favorite' }),
    ).toHaveCount(0);
  });
  for (const width of [320, 430])
    test(`My location and Choose on map are a list, one per row with a line between them, at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await setup(page);
      await page.locator('#location-1').tap();
      const options = page.locator('#suggestions-1').getByRole('option');
      await expectCommands(options);
      await boxSettled(page, '#suggestions-1');
      const [first, second] = await options.evaluateAll((items) =>
        items.map((item) => {
          const box = item.getBoundingClientRect();
          return {
            left: Math.round(box.left),
            top: Math.round(box.top),
            bottom: Math.round(box.bottom),
            above: parseFloat(getComputedStyle(item).borderTopWidth),
            below: parseFloat(getComputedStyle(item).borderBottomWidth),
            text: (item as HTMLElement).innerText,
          };
        }),
      );
      expect(second.left).toBe(first.left);
      expect(second.top).toBeGreaterThanOrEqual(first.bottom);
      // One line between them, whichever row draws it, none above the first.
      expect(first.above).toBe(0);
      expect(first.below + second.above).toBe(1);
      expect([first.text, second.text]).toEqual([
        'My location',
        'Choose on map',
      ]);
    });
});

// A place's name takes the menu's whole width, wrapping if need be, and
// its distance moves to the address line: names stay whole in a field as
// narrow as a 320 px phone's or one beside the panel of a phone held
// sideways.
for (const [width, height] of [
  [320, 568],
  [568, 320],
] as const)
  for (const lang of ['en', 'pt'] as const)
    test(`place names stay whole in the field's menu at ${width}x${height} in ${lang}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await setup(page, lang);
      const place = (name: string, coordinates: number[], extra: object) => ({
        geometry: { type: 'Point', coordinates },
        properties: {
          name,
          city: 'Rio de Janeiro',
          country: 'Brasil',
          ...extra,
        },
      });
      await page.route('https://photon.komoot.io/**', (r) =>
        r.fulfill({
          json: {
            features: [
              place('Praia de Grumari', [-43.53, -23.05], {
                state: 'Rio de Janeiro',
              }),
              place('Grumari', [-43.52, -23.04], {}),
              place('Restaurante Point de Grumari', [-43.51, -23.04], {
                street: 'Estrada do Grumari',
              }),
              place(
                'Entrada do Parque Natural Municipal de Grumari e Prainha',
                [-43.5, -23.04],
                {},
              ),
              place(
                'Mirante da Área de Proteção Ambiental de Grumari',
                [-43.49, -23.04],
                {},
              ),
            ],
          },
        }),
      );
      await page.locator('#location-1').focus();
      await page.locator('#location-1').pressSequentially('grumari');
      const places = page.locator('#suggestions-1 .suggestion-place');
      await expect(places).toHaveCount(5);
      // Arrow up from no selection scrolls to the last place, leaving the
      // editing field in focus. Long entries must not shrink into each other.
      const input = page.locator('#location-1');
      await input.press('ArrowUp');
      await expect(input).toBeFocused();
      await expect(places.last()).toHaveAttribute('aria-selected', 'true');
      await expect(places.last()).toBeInViewport();
      const rows = await places.evaluateAll((buttons) =>
        buttons.map((button) => {
          const name = button.querySelector('b')!,
            distance = button.querySelector('em')!,
            box = button.getBoundingClientRect(),
            away = distance.getBoundingClientRect();
          return {
            name: name.textContent,
            whole:
              name.scrollWidth <= name.clientWidth &&
              name.scrollHeight <= name.clientHeight + 1 &&
              name.getBoundingClientRect().top >= box.top &&
              button.querySelector('small')!.getBoundingClientRect().bottom <=
                box.bottom,
            distance: away.width > 0 && away.right <= box.right,
          };
        }),
      );
      expect(rows).toEqual(
        [
          'Praia de Grumari',
          'Grumari',
          'Restaurante Point de Grumari',
          'Entrada do Parque Natural Municipal de Grumari e Prainha',
          'Mirante da Área de Proteção Ambiental de Grumari',
        ].map((name) => ({ name, whole: true, distance: true })),
      );
    });
