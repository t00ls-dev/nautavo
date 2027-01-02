import { expect, type Browser, type Page } from '@playwright/test';
import { partId, type Language } from '../src/languages';
import { encodeState } from '../src/core';
import { deletionStep, device, mockTurnstile } from './account-browser';
import { lastCode } from './account-harness';
import { activityGpx, ride } from './activity-fixture';
import {
  base,
  closeNetwork,
  COAST_LOOP,
  expectSaved,
  exportAs,
  openArea,
  openFavorites,
  openSavedRoutes,
  openTab,
  openTripOptions,
  previewBase,
  routeReady,
  saveRoute,
  separatePages,
  travelRoute,
} from './app-helpers';
import { favorite, record } from './library-fixture';
import { mapReady } from './map-helpers';
import { weatherResponse } from './weather-fixture';

// The site's screens, for the checks that go over every one of them
// (page-accessibility.spec.ts, fit.spec.ts, keyboard.spec.ts and languages.spec.ts).
// A walk opens them one after the other, as a person would, and gives the name
// of each once it shows whole; whoever follows it may scroll the screen and
// move the focus, nothing else, before asking for the next one.

/** The names the walks give their screens. */
export type Screen =
  | 'Plan without a route'
  | 'Layers and analyses'
  | 'More map tools'
  | 'More'
  | 'A point in use'
  | 'Places found for a point'
  | 'No place found for a point'
  | 'Plan with a route'
  | 'Elevation'
  | 'Itinerary'
  | 'Weather'
  | 'Trip options'
  | 'A point of the map'
  | 'Points at one place'
  | 'A point chosen at that place'
  | 'Export'
  | 'Save route'
  | 'Share image'
  | 'Print route'
  | 'Before navigation'
  | 'Simulated route'
  | 'Saved routes'
  | 'Open another route'
  | 'Add favorite'
  | 'Favorite places'
  | 'Settings'
  | 'My account'
  | 'Help in the app'
  | "What's new in the app"
  | 'Activity'
  | 'My account, its code'
  | 'My account, signed in'
  | `Delete account, step ${1 | 2 | 3 | 4}`
  | (typeof separatePages)[number]
  | 'Page not found';

/** How a walk is seen: the interface's language and, on phones, its layout. */
export interface View {
  width: number;
  height: number;
  language: Language;
}
export const isPhone = ({ width }: Pick<View, 'width'>) => width < 760;

/** The roads of the made-up route, the first with a name and a number. */
const ROADS = [
  {
    steps: [
      { name: 'Coast road', ref: 'RJ-071', distance: 21000, duration: 1500 },
      { name: 'Hill street', distance: 21000, duration: 1440 },
    ].map((step, i) => ({
      ...step,
      maneuver: i
        ? { type: 'turn', modifier: 'left', location: [-43.21, -22.95] }
        : { type: 'depart', location: [-43.24, -22.93] },
    })),
  },
];

/** Opens `path` in the view's size and language, with every service mocked. */
async function open(page: Page, view: View, path: string, hash = '') {
  await page.setViewportSize(view);
  await page.clock.setFixedTime(new Date('2026-11-07T10:00:00Z'));
  await closeNetwork(page, { legs: ROADS });
  await mockTurnstile(page);
  await page.route('**/v1/forecast?**', (r) =>
    r.fulfill({ json: weatherResponse(new URL(r.request().url())) }),
  );
  await page.route('**/v1/elevation?**', (r) => {
    const places = new URL(r.request().url()).searchParams
      .get('latitude')!
      .split(',');
    return r.fulfill({
      json: { elevation: places.map((_, i) => 600 + 300 * Math.sin(i / 9)) },
    });
  });
  await page.goto(`${base}${path}?lang=${view.language}${hash}`);
}
/** Plan with the route, its line and its forecast on the map. */
async function openRoute(page: Page, view: View, route = COAST_LOOP) {
  await open(page, view, 'plan', encodeState(route));
  await routeReady(page);
  await mapReady(page);
  await expect(page.locator('.weather-marker').first()).toBeAttached();
}
/** Closes a menu with Escape, from its first choice, wherever the focus is. */
async function closeMenu(page: Page, menu: string) {
  await page
    .locator(`${menu} :is(a, button, input):visible`)
    .first()
    .press('Escape');
  await expect(page.locator(menu)).toBeHidden();
}
/** The sheet, once open, has made its image or PDF, which `download` saves. */
async function madeIn(page: Page, sheet: string, download: string) {
  await expect(page.locator(sheet)).toBeVisible();
  await expect(page.locator(download)).toBeEnabled({ timeout: 30_000 });
}
/** Takes the notice away, unless its time has: it would end as a later screen
 * is read. */
const dismissNotice = (page: Page) =>
  page.evaluate(() =>
    document.querySelector<HTMLElement>('#snackbar .snackbar-dismiss')?.click(),
  );
async function closeSheet(page: Page, sheet: string) {
  await page.keyboard.press('Escape');
  await expect(page.locator(sheet)).toBeHidden();
}

type Walk = (page: Page, view: View) => AsyncGenerator<Screen, void, void>;
export const WALKS: Record<string, Walk> = {
  async *'Plan without a route'(page, view) {
    await open(page, view, 'plan');
    await mapReady(page);
    yield 'Plan without a route';
    await page.locator('#layers-toggle').click();
    await expect(page.locator('#layers-menu')).toBeVisible();
    yield 'Layers and analyses';
    await closeMenu(page, '#layers-menu');
    if (isPhone(view)) {
      await page.locator('#map-more').click();
      await expect(page.locator('#map-more-menu')).toBeVisible();
      yield 'More map tools';
      await closeMenu(page, '#map-more-menu');
      await page.locator('#nav-more').click();
      await expect(page.locator('#more-menu')).toBeVisible();
      yield 'More';
      await closeMenu(page, '#more-menu');
    }
    const field = page.locator('#location-0');
    await field.click();
    await expect(page.locator('#suggestions-0')).toBeVisible();
    yield 'A point in use';
    // One without the number asked for, which says so.
    await page.route('https://photon.komoot.io/**', (r) =>
      r.fulfill({
        json: {
          features: [
            {
              geometry: { type: 'Point', coordinates: [-43.24, -22.93] },
              properties: {
                type: 'street',
                name: 'Coast road',
                city: 'Rio de Janeiro',
                country: 'Brazil',
              },
            },
          ],
        },
      }),
    );
    await field.fill('Coast road, 134');
    await expect(page.locator('#suggestions-0 strong')).toBeVisible();
    yield 'Places found for a point';
    await page.route('https://photon.komoot.io/**', (r) =>
      r.fulfill({ json: { features: [] } }),
    );
    await field.fill('Nowhere at all');
    await expect(
      page.locator('#suggestions-0 .suggestion-again'),
    ).toBeVisible();
    yield 'No place found for a point';
  },
  async *'a route in Plan'(page, view) {
    await openRoute(page, view);
    yield 'Plan with a route';
    // First of the tabs: on a computer it is a strip under the map, beside
    // whichever of them is open.
    await openTab(page, 'elevation');
    await expect(page.locator('#elevation-chart svg')).toBeVisible();
    yield 'Elevation';
    await openTab(page, 'itinerary');
    await expect(page.locator('.step-item').first()).toBeVisible();
    yield 'Itinerary';
    await openTab(page, 'weather-section');
    await expect(page.locator('.weather-card').first()).toBeVisible();
    yield 'Weather';
    await openTab(page, 'points');
    await openTripOptions(page);
    yield 'Trip options';
    await page.locator('.route-marker').nth(1).click();
    await expect(page.locator('.map-popup')).toBeVisible();
    yield 'A point of the map';
  },
  async *'points that share a pin'(page, view) {
    const [home, away] = COAST_LOOP.points;
    await openRoute(page, view, { ...COAST_LOOP, points: [home, away, home] });
    await page.locator('.route-group').click();
    await expect(page.locator('.map-list-popup')).toBeVisible();
    yield 'Points at one place';
    await page.locator('.map-list-row').last().click();
    await expect(page.locator('.point-popup-number')).toHaveText('3');
    yield 'A point chosen at that place';
  },
  async *'what opens over a route'(page, view) {
    await openRoute(page, view);
    await page.locator('#export').click();
    await expect(page.locator('#export-menu')).toBeVisible();
    yield 'Export';
    await closeMenu(page, '#export-menu');
    await page.locator('#save-route').click();
    await expect(page.locator('#save-dialog')).toBeVisible();
    yield 'Save route';
    await closeSheet(page, '#save-dialog');
    await exportAs(page, 'share-image');
    await madeIn(page, '#share-image-dialog', '#share-image-download');
    yield 'Share image';
    await closeSheet(page, '#share-image-dialog');
    await exportAs(page, 'print-route');
    await madeIn(page, '#print-dialog', '#print-download');
    yield 'Print route';
    await closeSheet(page, '#print-dialog');
    if (isPhone(view)) {
      await page.locator('#navigate').click();
      await expect(page.locator('#nav-notice')).toBeVisible();
      yield 'Before navigation';
      await closeSheet(page, '#nav-notice');
    }
    await travelRoute(page);
    await expect(page.locator('#nav-road')).toHaveText('Café');
    yield 'Simulated route';
  },
  async *'the other areas'(page, view) {
    await openRoute(page, view);
    await saveRoute(page);
    await expectSaved(page, { routes: 1 });
    await page.locator('#snackbar .snackbar-dismiss').click();
    // Work that opening the saved route would lose.
    await page.locator('#reverse').click();
    await routeReady(page);
    await openSavedRoutes(page);
    yield 'Saved routes';
    await page.locator('.library-open').click();
    await expect(page.locator('#replace-dialog')).toBeVisible();
    yield 'Open another route';
    await closeSheet(page, '#replace-dialog');
    await openFavorites(page);
    await page.locator('#add-favorite').click();
    await expect(page.locator('#favorite-dialog')).toBeVisible();
    yield 'Add favorite';
    await page.locator('#favorite-where').fill('-22.97, -43.18');
    await page.locator('#favorite-name').fill('Bakery');
    await page.locator('#favorite-save').click();
    await expectSaved(page, { places: 1 });
    yield 'Favorite places';
    await dismissNotice(page);
    await openArea(page, 'settings');
    yield 'Settings';
    await openArea(page, 'account');
    await expect(page.locator('#account-email')).toBeVisible();
    yield 'My account';
    await openArea(page, 'help');
    await expect(
      page.locator(`#${partId('help', view.language)}`),
    ).toBeVisible();
    yield 'Help in the app';
    await openArea(page, 'changelog');
    await expect(
      page.locator(`#${partId('changelog', view.language)}`),
    ).toBeVisible();
    yield "What's new in the app";
  },
  async *'an activity'(page, view) {
    await open(page, view, 'plan');
    await mapReady(page);
    await page.locator('#import').setInputFiles({
      name: 'ride.gpx',
      mimeType: 'application/gpx+xml',
      buffer: Buffer.from(activityGpx(ride())),
    });
    await expect(page.locator('#activity')).toBeVisible();
    yield 'Activity';
  },
  async *'the pages of text'(page, view) {
    await page.setViewportSize(view);
    await closeNetwork(page);
    for (const path of separatePages) {
      await page.goto(`${base}${path}?lang=${view.language}`);
      await expect(page.locator('article:visible')).toHaveCount(1);
      yield path;
    }
    // The development server has no page not found.
    await page.goto(`${previewBase}nowhere?lang=${view.language}`);
    await expect(page.locator('main h1:visible')).toHaveCount(1);
    yield 'Page not found';
  },
};

/**
 * My account past its sign-in, on a device of its own: the site's Worker
 * answers it, which the spec starts and stops (tests/account-harness.ts).
 */
export async function* accountWalk(
  browser: Browser,
  view: View,
): AsyncGenerator<readonly [Page, Screen], void, void> {
  const { width, height, language } = view;
  const page = await device(browser, {
    rows: { routes: [record()], favorites: [favorite()] },
    language,
    viewport: { width, height },
  });
  await mockTurnstile(page);
  await openArea(page, 'account');
  await page.locator('#account-email').fill('ana@example.com');
  await page.locator('#account-send').click();
  await expect(page.locator('#account-code-step')).toBeVisible();
  yield [page, 'My account, its code'];
  await page.locator('#account-otp').fill(lastCode());
  await expect(page.locator('#account-in')).toBeVisible();
  yield [page, 'My account, signed in'];
  await page.locator('#account-delete').click();
  await deletionStep(page, 1);
  yield [page, 'Delete account, step 1'];
  await page.locator('#account-delete-next').click();
  await deletionStep(page, 2);
  yield [page, 'Delete account, step 2'];
  await page.locator('#account-delete-send').click();
  await deletionStep(page, 3);
  yield [page, 'Delete account, step 3'];
  await page.locator('#account-delete-otp').fill(lastCode());
  await deletionStep(page, 4);
  yield [page, 'Delete account, step 4'];
}
