import { expect, test, type Page } from '@playwright/test';
import { encodeState, type State } from '../src/core';
import { localView } from '../src/default-view';
import { AXE_PROBLEMS, knownOn } from './accessibility-problems';
import {
  closeNetwork,
  COMPUTER,
  errorsOf,
  NO_INSETS,
  parisRegion,
  PHONE,
  previewBase,
  regionRoute,
  routeReady,
  safeArea,
  taken,
  withoutFile,
  MAPLIBRE_FILE,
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
const MAP_FILE = 'app-map-*.js';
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

      test(`Import a file imports a file once, ${when}`, async ({ page }) => {
        const errors = errorsOf(page);
        const react = await ready(page);
        await chooseBy(page, () => press(page, '#start-import', way));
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

/** The level of the map, once it is there and still. */
async function zoomOf(page: Page) {
  await mapReady(page);
  await mapIdle(page);
  return page.evaluate(() =>
    (
      window as unknown as { plannerMap: { getZoom(): number } }
    ).plannerMap.getZoom(),
  );
}
/** The one it opens at with no place to show, which the closed network is. */
const usual = localView().zoom;
const IN = '#zoom-in',
  OUT = '#zoom-out';
const pressAll = async (page: Page, buttons: readonly string[]) => {
  for (const button of buttons) await page.locator(button).click();
};
for (const [presses, levels] of [
  [[IN], 1],
  [[IN, IN], 2],
  [[IN, OUT], 0],
  [[IN, IN, OUT], 1],
] as const) {
  const asked = `${presses.map((id) => (id === IN ? '+' : '-')).join(' ')} is ${levels} closer`;
  test(`the zoom pressed before React: ${asked}`, async ({ page }) => {
    await page.setViewportSize(COMPUTER);
    const react = await openHeld(page, 'plan');
    await pressAll(page, presses);
    react();
    await expect.poll(() => zoomOf(page)).toBeCloseTo(usual + levels, 3);
  });
  for (const [file, name] of [
    [MAP_FILE, "the map's file"],
    [MAPLIBRE_FILE, 'MapLibre'],
  ] as const)
    test(`the zoom pressed after React, before ${name}: ${asked}`, async ({
      page,
    }) => {
      await page.setViewportSize(COMPUTER);
      await closeNetwork(page);
      const come = await withoutFile(page, file);
      await page.goto(`${previewBase}plan`);
      await taken(page);
      await pressAll(page, presses);
      come();
      await expect.poll(() => zoomOf(page)).toBeCloseTo(usual + levels, 3);
    });
}
for (const [what, act, zoom] of [
  [
    'text typed',
    (page: Page) => page.locator('#location-0').fill('Farol'),
    usual,
  ],
  [
    'an imported file',
    async (page: Page) => {
      await page.locator('#import').setInputFiles(GPX);
      await expect(page.locator('#download')).toBeEnabled();
    },
    undefined,
  ],
] as const)
  for (const file of [MAP_FILE, MAPLIBRE_FILE])
    test(`the zoom pressed before ${file} is left behind by ${what}`, async ({
      page,
    }) => {
      await page.setViewportSize(COMPUTER);
      const open = async (press: boolean) => {
        await closeNetwork(page);
        const come = await withoutFile(page, file);
        await page.goto(`${previewBase}plan`);
        await taken(page);
        if (press) await page.locator(IN).click();
        await act(page);
        come();
        const zoom = await zoomOf(page);
        await page.unrouteAll({ behavior: 'ignoreErrors' });
        return zoom;
      };
      // Where the map would be with no press at all.
      const without = zoom ?? (await open(false));
      expect(await open(true)).toBeCloseTo(without, 3);
    });

for (const late of ["the region's answer", 'the last view'] as const)
  test(`the zoom pressed before React is not undone by ${late} coming after the map`, async ({
    page,
  }) => {
    await page.setViewportSize(COMPUTER);
    const last = late === 'the last view';
    await page.addInitScript((last) => {
      if (last)
        localStorage.setItem(
          'last-view',
          JSON.stringify({ center: [-22.912, -43.23], zoom: 14 }),
        );
      // Asked whether location is allowed, which the last view waits for.
      const promise = new Promise((tell) => Object.assign(window, { tell }));
      navigator.permissions.query = async () => {
        if (last) await promise;
        return { state: 'prompt' } as PermissionStatus;
      };
    }, last);
    const react = await openHeld(page, 'plan');
    let answer = () => {};
    const wait = new Promise<void>((resolve) => (answer = resolve));
    await page.route(regionRoute, async (route) => {
      await wait;
      await route.fulfill({ json: parisRegion });
    });
    const region = last ? null : page.waitForResponse(regionRoute);
    await page.locator(IN).click();
    react();
    await expect.poll(() => zoomOf(page)).toBeCloseTo(usual + 1, 3);
    answer();
    await page.evaluate(() =>
      (window as unknown as { tell: () => void }).tell(),
    );
    await (await region)?.finished();
    // What the answer would do, it does in the turns that follow it.
    await page.evaluate(async () => {
      for (let frame = 0; frame < 10; frame++)
        await new Promise(requestAnimationFrame);
    });
    expect(await zoomOf(page)).toBeCloseTo(usual + 1, 3);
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

test('the handle pressed before React, then Tab to a field: the panel and the focus stay', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  const react = await openHeld(page, 'plan');
  await press(page, '#panel-toggle', 'keyboard');
  const field = page.locator('#location-0');
  for (let tab = 0; tab < 12; tab++) {
    if (await field.evaluate((input) => input === document.activeElement))
      break;
    await page.keyboard.press('Tab');
  }
  await expect(field).toBeFocused();
  react();
  await taken(page);
  await expect(page.locator('#route-panel')).toBeVisible();
  await expect(field).toBeFocused();
});

// Set by hand: none of the first HTML's buttons changes so on its own today.
for (const [what, change] of [
  [
    'out of sight',
    (button: HTMLElement) => {
      button.style.display = 'none';
    },
  ],
  ['out of reach', (button: HTMLElement) => button.setAttribute('inert', '')],
  [
    'already as the press asked',
    (button: Element) => button.setAttribute('aria-expanded', 'false'),
  ],
] as const)
  test(`a press before React is not done on a button now ${what}`, async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    const react = await openHeld(page, 'plan');
    await page.locator('#panel-toggle').click();
    await page.locator('#panel-toggle').evaluate(change);
    react();
    await taken(page);
    await expect(page.locator('#route-panel')).toBeVisible();
  });

test('a page with nothing focused stays so as React takes it', async ({
  page,
}) => {
  (await openHeld(page, 'plan'))();
  await taken(page);
  await expect(page.locator('body')).not.toHaveAttribute('data-quiet-focus');
  await expect(page.locator('body')).toBeFocused();
});

test('Layers pressed before the map is left behind by what is done after React', async ({
  page,
}) => {
  await closeNetwork(page);
  const come = await withoutFile(page, MAP_FILE);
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
  ['in Portuguese', 'plan?lang=pt-BR', false],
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

for (const [what, hash] of [
  ['no route', ''],
  ['a route', encodeState(EDITED)],
])
  test(`a link of More pressed before React keeps the language and the parameters of the address, with ${what}`, async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await page.addInitScript(() => localStorage.setItem('language', 'pt-BR'));
    const react = await openHeld(
      page,
      `plan?lang=en-US&ref=locale-test${hash}`,
    );
    await page.locator('#nav-more').click();
    await page.locator('#more-settings').click({ noWaitAfter: true });
    await expect(page).toHaveURL(
      `${previewBase}settings?lang=en-US&ref=locale-test${hash}`,
    );
    react();
    await taken(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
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

for (const language of ['en-US', 'pt-BR'] as const)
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

// A field filled and left before React comes opens no search over the page:
// nobody is in it, and what is behind that search is out of reach.
for (const viewport of [PHONE, { width: 852, height: 393 }])
  test.describe(`a field left early at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });
    for (const [what, text, kept] of [
      ['coordinates', '-22.93, -43.24', '-22.930000, -43.240000'],
      ['an address', 'Rua das Acácias', 'Rua das Acácias'],
      ['nothing', '', ''],
    ] as const)
      for (const key of ['Tab', 'Shift+Tab'])
        test(`${what} typed, then ${key}: the page stays in reach`, async ({
          page,
        }) => {
          const react = await openHeld(page, 'plan');
          await page.locator('#location-0').tap();
          if (text) await page.keyboard.type(text);
          await page.keyboard.press(key);
          await expect(page.locator('#location-0')).not.toBeFocused();
          react();
          await taken(page);
          // Coordinates rest a moment before they become the point.
          await expect(page.locator('#location-0')).toHaveValue(kept);
          await expect(page.locator('li.searching')).toHaveCount(0);
          await expect(page.locator('[inert]')).toHaveCount(0);
          await page.locator('#location-1').fill('-22.93, -43.22');
          await expect(page.locator('#location-1')).toHaveValue(
            /^-22\.93\d*, -43\.22\d*$/,
          );
        });
    for (const when of ['before React', 'as React comes', 'right after'])
      test(`coordinates with Enter ${when} end their search`, async ({
        page,
      }) => {
        const react = await openHeld(page, 'plan');
        await page.locator('#location-0').fill('-22.93, -43.24');
        if (when === 'before React') await page.keyboard.press('Enter');
        react();
        if (when === 'right after') await taken(page);
        if (when !== 'before React') await page.keyboard.press('Enter');
        await taken(page);
        await expect(page.locator('#location-0')).toHaveValue(
          '-22.930000, -43.240000',
        );
        await expect(page.locator('li.searching')).toHaveCount(0);
        await expect(page.locator('[inert]')).toHaveCount(0);
        await page.locator('#location-1').fill('-22.93, -43.22');
        await page.locator('#location-1').press('Tab');
        await expect(page.locator('#navigate')).toBeEnabled();
      });
    test('coordinates edited after early Enter remain editable at rest', async ({
      page,
    }) => {
      const react = await openHeld(page, 'plan');
      const start = page.locator('#location-0');
      await start.fill('-22.93, -43.24');
      await start.press('Enter');
      await start.fill('-22.93, -43.22');
      react();
      await taken(page);
      await expect(start).toHaveValue('-22.930000, -43.220000');
      await expect(start).toBeFocused();
      await expect(page.locator('li.searching')).toHaveCount(1);
      await start.fill('-22.93, -43.225');
      await start.press('Enter');
      await expect(start).toHaveValue('-22.930000, -43.225000');
      await expect(page.locator('li.searching')).toHaveCount(0);
    });
    test('both points typed before React make the route', async ({ page }) => {
      const react = await openHeld(page, 'plan');
      for (const [i, text] of ['-22.93, -43.24', '-22.93, -43.22'].entries()) {
        await page.locator(`#location-${i}`).fill(text);
        await page.keyboard.press('Tab');
      }
      react();
      await taken(page);
      await expect(page.locator('#navigate')).toBeEnabled();
      await expect(page.locator('li.searching')).toHaveCount(0);
      await expect(page.locator('[inert]')).toHaveCount(0);
    });
    test('the next point, in use as React comes, takes what is typed', async ({
      page,
    }) => {
      const react = await openHeld(page, 'plan');
      await page.locator('#location-0').fill('-22.93, -43.24');
      await page.locator('#location-1').focus();
      react();
      await taken(page);
      await expect(page.locator('li.searching')).toHaveCount(1);
      await expect(page.locator('#location-1')).toBeFocused();
      await page.keyboard.insertText('-22.93, -43.22');
      await page.locator('#location-1').press('Tab');
      await expect(page.locator('#navigate')).toBeEnabled();
      await expect(page.locator('[inert]')).toHaveCount(0);
    });
    test('a field still in use opens its search as React comes', async ({
      page,
    }) => {
      const react = await openHeld(page, 'plan');
      await page.locator('#location-0').tap();
      await page.keyboard.type('Rua');
      react();
      await taken(page);
      await expect(page.locator('li.searching #location-0')).toBeFocused();
    });
  });
