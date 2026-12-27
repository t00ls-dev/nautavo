import { expect, test, type Page } from '@playwright/test';
import { encodeState, type State } from '../src/core';
import { AXE_PROBLEMS, knownOn } from './accessibility-problems';
import {
  closeNetwork,
  COMPUTER,
  errorsOf,
  NO_INSETS,
  PHONE,
  previewBase,
  routeReady,
  safeArea,
  taken,
  withoutReact,
} from './app-helpers';
import { axeFindings } from './axe-check';
import { EDITED, fields } from './kept-route';
import { mapIdle, mapReady } from './map-helpers';

// A press on a button of the page's first HTML, right before React takes it
// over and right after (src/app/first.ts): its effect once, at once where it
// needs nothing of React. React's file is held, so nothing here is a matter of
// how fast the machine is.

const GPX = {
  name: 'ride.gpx',
  mimeType: 'application/gpx+xml',
  buffer: Buffer.from(
    '<gpx><trk><name>Ride</name><trkseg><trkpt lat="-22.9" lon="-43.4"/><trkpt lat="-22.9" lon="-43.39"/></trkseg></trk></gpx>',
  ),
};
const WAYS = ['mouse', 'touch', 'keyboard'] as const;
type Way = (typeof WAYS)[number];
async function press(page: Page, selector: string, way: Way) {
  const control = page.locator(selector);
  if (way === 'touch') await control.tap({ noWaitAfter: true });
  else if (way === 'mouse') await control.click({ noWaitAfter: true });
  else {
    await control.focus();
    await page.keyboard.press('Enter');
  }
}
/** Opens `path` with React's file held, its first HTML ready to be pressed. */
async function openHeld(page: Page, path: string) {
  await closeNetwork(page);
  const react = await withoutReact(page);
  await page.goto(`${previewBase}${path}`, { waitUntil: 'commit' });
  await expect(page.locator('html')).toHaveAttribute('data-first', '');
  return react;
}
/** Chooses a file with the press that opens the browser's own chooser. */
async function chooseBy(page: Page, pressing: () => Promise<void>) {
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    pressing(),
  ]);
  await chooser.setFiles(GPX);
}
async function importedOnce(page: Page) {
  await expect(page.locator('#download')).toBeEnabled();
  await page.locator('#undo').click();
  await expect(page.locator('#undo')).toBeDisabled();
}
const panelClosed = (page: Page) =>
  expect(page.locator('#panel-toggle')).toHaveAttribute(
    'aria-expanded',
    'false',
  );
const showsMore = async (page: Page, open: boolean) => {
  await expect(page.locator('#more-menu')).toBeVisible({ visible: open });
  await expect(page.locator('#nav-more')).toHaveAttribute(
    'aria-expanded',
    String(open),
  );
  await expect(page.locator('.menu-shield')).toHaveCount(open ? 1 : 0);
  // The page behind is held while it is open, and only then.
  await expect(page.locator('#nav-saved')).toHaveJSProperty('inert', open);
};

for (const way of WAYS)
  test.describe(`by ${way}`, () => {
    test.use({ viewport: PHONE, hasTouch: way === 'touch' });
    for (const before of [true, false]) {
      const when = `right ${before ? 'before' : 'after'} React takes the page over`;
      /** The page ready for the press, and what lets React come after it. */
      const ready = async (page: Page, path = 'plan') => {
        const react = await openHeld(page, path);
        if (before) return react;
        react();
        await taken(page);
        return () => {};
      };

      test(`More opens once, ${when}`, async ({ page }) => {
        const errors = errorsOf(page);
        const react = await ready(page);
        await press(page, '#nav-more', way);
        await showsMore(page, true);
        await expect(page.locator('#more-settings')).toBeFocused();
        react();
        await taken(page);
        await showsMore(page, true);
        await expect(page.locator('#more-settings')).toBeFocused();
        await press(page, '#more-help', way);
        await expect(page.locator('body')).toHaveAttribute('data-area', 'help');
        await showsMore(page, false);
        expect(errors).toEqual([]);
      });

      test(`an area shows, ${when}`, async ({ page }) => {
        const react = await ready(page);
        await press(page, '#nav-saved', way);
        await expect(page).toHaveURL(/\/saved(#|$)/);
        react();
        await taken(page);
        await expect(page.locator('body')).toHaveAttribute(
          'data-area',
          'saved',
        );
        await expect(page.locator('#saved-title')).toBeVisible();
      });

      for (const control of ['.import-button', '#start-import'])
        test(`${control} imports a file once, ${when}`, async ({ page }) => {
          const errors = errorsOf(page);
          const react = await ready(page);
          await chooseBy(page, () =>
            press(
              page,
              way === 'keyboard' && control === '.import-button'
                ? '#import'
                : control,
              way,
            ),
          );
          react();
          await taken(page);
          await importedOnce(page);
          expect(errors).toEqual([]);
        });

      test(`a point's field takes the focus and the text, ${when}`, async ({
        page,
      }) => {
        const react = await ready(page);
        await press(page, '#location-0', way);
        await page.keyboard.type('Farol');
        react();
        await taken(page);
        await expect(page.locator('#location-0')).toBeFocused();
        await expect(page.locator('#location-0')).toHaveValue('Farol');
      });

      test(`the panel's handle closes it once, ${when}`, async ({ page }) => {
        const react = await ready(page);
        await press(page, '#panel-toggle', way);
        react();
        await taken(page);
        await panelClosed(page);
        await expect(page.locator('#route-panel')).toBeHidden();
      });
    }
  });

/** The other buttons the page's first HTML shows, and what each one does. */
const OTHERS: [
  selector: string,
  path: string,
  size: typeof PHONE | typeof COMPUTER,
  does: (page: Page) => Promise<void>,
][] = [
  [
    '#start-map',
    'plan',
    PHONE,
    async (page) => {
      await expect(page.locator('.placement-pin')).toBeVisible();
      await panelClosed(page);
    },
  ],
  [
    '#points > li:nth-child(2) .point-number',
    'plan',
    PHONE,
    (page) =>
      expect(
        page.locator('#points > li:nth-child(2) .point-number'),
      ).toHaveAttribute('aria-pressed', 'true'),
  ],
  ...(
    [
      ['#map-more', '#map-more-menu', PHONE],
      ['#layers-toggle', '#layers-menu', PHONE],
      ['#layers-toggle', '#layers-menu', COMPUTER],
    ] as const
  ).map(([button, menu, size]): (typeof OTHERS)[number] => [
    button,
    'plan',
    size,
    (page) => expect(page.locator(menu)).toBeVisible(),
  ]),
  [
    '#panel-toggle',
    'plan',
    COMPUTER,
    (page) => expect(page.locator('#route-panel')).toBeHidden(),
  ],
  [
    '#lock',
    'plan',
    COMPUTER,
    (page) =>
      expect(page.locator('#lock')).toHaveAttribute('aria-pressed', 'true'),
  ],
  [
    '#fullscreen',
    'plan',
    COMPUTER,
    (page) => expect(page.locator('body')).toHaveClass(/map-fullscreen/),
  ],
  [
    '#saved-tab-places',
    'saved',
    PHONE,
    async (page) => {
      await expect(page.locator('#saved-places-panel')).toBeVisible();
      await expect(page.locator('#saved-routes-panel')).toBeHidden();
    },
  ],
];
for (const [selector, path, size, does] of OTHERS)
  test(`${selector} pressed before React does its work once, at ${size.width} px`, async ({
    page,
  }) => {
    const errors = errorsOf(page);
    await page.setViewportSize(size);
    const react = await openHeld(page, path);
    // Twice, as whoever saw nothing happen does: one effect.
    await page.locator(selector).click();
    await page.locator(selector).click();
    react();
    await taken(page);
    await does(page);
    expect(errors).toEqual([]);
  });

test('Zoom in pressed before React brings the map one level closer', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  const zoom = async () => {
    await mapReady(page);
    await mapIdle(page);
    return page.evaluate(() =>
      (
        window as unknown as { plannerMap: { getZoom(): number } }
      ).plannerMap.getZoom(),
    );
  };
  (await openHeld(page, 'plan'))();
  const usual = await zoom();
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  const react = await openHeld(page, 'plan');
  await page.locator('.map-zoom-in').click();
  react();
  await expect.poll(zoom).toBeCloseTo(usual + 1, 3);
});

test('My location pressed before React shows where the device is', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 48.12, longitude: 11.76 });
  const react = await openHeld(page, 'plan');
  await page.locator('#locate').click();
  react();
  await expect(page.locator('.location-dot')).toHaveCount(1);
  await expect(page.locator('#locate')).toHaveClass(/following/);
});

test('of a button and what is done after it, before React, only the last counts', async ({
  page,
}) => {
  const react = await openHeld(page, 'plan');
  await page.locator('#panel-toggle').click();
  await page.locator('#lock').click();
  react();
  await taken(page);
  await expect(page.locator('#lock')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#route-panel')).toBeVisible();
});

for (const [what, act] of [
  ['text typed', (page: Page) => page.locator('#location-0').fill('Farol')],
  ['Escape', (page: Page) => page.keyboard.press('Escape')],
  ['More', (page: Page) => page.locator('#nav-more').click()],
] as const)
  test(`a press before React is left behind by ${what} after it`, async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    const react = await openHeld(page, 'plan');
    await page.locator('#panel-toggle').click();
    await act(page);
    react();
    await taken(page);
    await expect(page.locator('#route-panel')).toBeVisible();
  });

test('Layers pressed before the map is left behind by what is done after React', async ({
  page,
}) => {
  await closeNetwork(page);
  let come = () => {};
  const wait = new Promise<void>((resolve) => (come = resolve));
  await page.route(/\/app-map-[^/]+\.js/, async (route) => {
    await wait;
    await route.continue();
  });
  await page.goto(`${previewBase}plan`);
  await taken(page);
  await page.locator('#layers-toggle').click();
  await page.locator('#panel-toggle').click();
  come();
  await expect(page.locator('.maplibregl-canvas')).toBeVisible();
  await expect(page.locator('#layers-menu')).toBeHidden();
});

test('text typed before React stays with a press that follows it', async ({
  page,
}) => {
  const react = await openHeld(page, 'plan');
  await page.locator('#location-0').fill('Farol');
  await page.locator('#panel-toggle').click();
  react();
  await taken(page);
  await panelClosed(page);
  await expect(page.locator('#location-0')).toHaveValue('Farol');
});

/** A link in Portuguese opened in English: only React reads it is, and draws
 * the page anew. */
const ANEW: State = { ...EDITED, language: 'pt' };
for (const [page_, path, anew] of [
  ['in Portuguese', 'plan?lang=pt', false],
  ['drawn anew for its link', `plan${encodeState(ANEW)}`, true],
] as const) {
  test(`More opened before React stays as it is in a page ${page_}`, async ({
    page,
  }) => {
    const errors = errorsOf(page);
    await page.setViewportSize(PHONE);
    const react = await openHeld(page, path);
    await page.locator('#nav-more').click();
    await page.keyboard.press('Tab');
    await expect(page.locator('#more-help')).toBeFocused();
    react();
    await taken(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await showsMore(page, true);
    await expect(page.locator('#more-help')).toBeFocused();
    await page.keyboard.press('Escape');
    await showsMore(page, false);
    await expect(page.locator('#nav-more')).toBeFocused();
    // One listener: a press opens, the next closes, over what holds the page.
    await page.locator('#nav-more').click();
    await showsMore(page, true);
    await page.locator('#nav-more').click({ force: true });
    await showsMore(page, false);
    if (anew) await routeReady(page);
    expect(errors).toEqual([]);
  });

  test(`a button pressed before React keeps the focus in a page ${page_}`, async ({
    page,
  }) => {
    const react = await openHeld(page, path);
    await press(page, '#panel-toggle', 'keyboard');
    react();
    await taken(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await panelClosed(page);
    await expect(page.locator('#panel-toggle')).toBeFocused();
    if (!anew) return;
    await routeReady(page);
    expect(await fields(page)).toEqual(EDITED.points.map(({ name }) => name));
  });
}

test('More opened before React closes by a press outside it, before and after', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  const react = await openHeld(page, 'plan');
  const outside = () => page.mouse.click(195, 200);
  await page.locator('#nav-more').click();
  await outside();
  await showsMore(page, false);
  await expect(page.locator('#nav-more')).toBeFocused();
  await page.locator('#nav-more').click();
  react();
  await taken(page);
  await showsMore(page, true);
  await outside();
  await showsMore(page, false);
  await expect(page.locator('#nav-more')).toBeFocused();
  await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
});

test('a link of More pressed before React opens its area, with the route of the link', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  const react = await openHeld(page, `plan${encodeState(EDITED)}`);
  await page.locator('#nav-more').click();
  await page.locator('#more-settings').click({ noWaitAfter: true });
  await expect(page).toHaveURL(/\/settings#v2=/);
  react();
  await taken(page);
  await showsMore(page, false);
  await expect(page.locator('#settings-title')).toBeVisible();
});

test('a press on a point before React is not done to the point a link brings', async ({
  page,
}) => {
  const react = await openHeld(page, `plan${encodeState(EDITED)}`);
  await page.locator('#points > li:nth-child(2) .point-number').click();
  react();
  await taken(page);
  await routeReady(page);
  await expect(
    page.locator('#points > li:nth-child(2) .point-number'),
  ).toHaveAttribute('aria-pressed', 'false');
  expect(await fields(page)).toEqual(EDITED.points.map(({ name }) => name));
});

test('the blank under the bar presses nothing before React', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await (await safeArea(page)).set({ ...NO_INSETS, bottom: 34 });
  await openHeld(page, 'plan');
  const at = await page.locator('#nav-more').evaluate((button) => {
    const { left, width } = button.getBoundingClientRect();
    return { x: left + width / 2, y: innerHeight - 4 };
  });
  expect(
    await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.closest('button')?.id,
      at,
    ),
  ).toBe('nav-more');
  await page.mouse.click(at.x, at.y);
  await showsMore(page, false);
});

for (const language of ['en', 'pt'] as const)
  test(`axe-core finds nothing in More opened before React, nor as it takes it over (${language})`, async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    const react = await openHeld(page, `plan?lang=${language}`);
    await press(page, '#nav-more', 'keyboard');
    // A keyboard's press shows where the focus went.
    await expect(page.locator('#more-settings')).toBeFocused();
    const ring = () =>
      page
        .locator('#more-settings')
        .evaluate((link) => getComputedStyle(link).outlineStyle);
    expect(await ring()).not.toBe('none');
    const known = knownOn('More', { ...PHONE, language }, AXE_PROBLEMS);
    const others = async () => (await axeFindings(page, 'More', known)).others;
    expect(await others()).toEqual([]);
    react();
    await taken(page);
    expect(await ring()).not.toBe('none');
    expect(await others()).toEqual([]);
  });
