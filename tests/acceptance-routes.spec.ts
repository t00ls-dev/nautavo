import { test, expect, type Page } from '@playwright/test';
import { encodeState } from '../src/core';
import {
  closeNetwork,
  COMPUTER,
  expectSaved,
  openArea,
  PHONE,
  previewBase,
  routeReady,
  saveRoute,
} from './app-helpers';
import {
  documentMade,
  EDITED,
  editedInPlace,
  expectOnMap,
  exported,
  fields,
  NAME,
  NEW_ONLY,
  NEW_ROAD,
  openFromSaved,
  opensByItsOwnRoad,
  putSaved,
  restoreBackup,
  reverse,
  SAVED_ROAD,
  STATE,
} from './kept-route';

// Acceptance (docs/TESTING.md): what a person keeps, which any new frontend
// must keep too. A saved route is its own road, never one calculated again; a
// change of area stays in the document, on the same map; a reload is another
// document, which opens the same page and route. Everything is seen from
// outside (the address, the screen, the files, the requests), on a production
// build, served by Vite's preview or, with `npm run test:worker`, by the real
// Worker. areas.spec.ts and public-nav.spec.ts hold the rest of the areas:
// the focus, the scroll, the history and each area at its address.

/** The ways a route comes to be in Saved. */
const ORIGINS = {
  'saved here': async (page: Page) => {
    await page.goto(`${previewBase}plan${encodeState(STATE)}`);
    await routeReady(page);
    await saveRoute(page, NAME);
    await expectSaved(page, { routes: 1 });
  },
  'already on the device': putSaved,
  'restored from a backup': (page: Page) => restoreBackup(page, 'saved'),
};
for (const [origin, size] of [
  ['saved here', COMPUTER],
  ['already on the device', PHONE],
  ['restored from a backup', COMPUTER],
] as const)
  test(`a route ${origin} opens from Saved and is exported by its own road, in its order, asking no router, at ${size.width} px`, ({
    page,
  }) => opensByItsOwnRoad(page, size, ORIGINS[origin]));

test('the link of a saved route is not the saved route: followed or reloaded, it asks a router for the road of today', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  await closeNetwork(page, { road: NEW_ROAD, distance: 22_000 });
  await putSaved(page);
  const asked = await openFromSaved(page);
  await expectOnMap(page, SAVED_ROAD, NEW_ONLY);
  expect(asked).toEqual([]);
  // The address holds the points alone, as the link anyone would be sent.
  const link = page.url();
  for (const follow of [
    () => page.reload(),
    async () => {
      await page.goto('about:blank');
      await page.goto(link);
    },
  ]) {
    asked.length = 0;
    await follow();
    await routeReady(page);
    expect(asked.length).toBeGreaterThan(0);
    await expect(page.locator('#summary')).toContainText('22 km');
    await expectOnMap(page, NEW_ROAD, SAVED_ROAD.slice(5, -5));
    expect(await exported(page, 'gpx')).toEqual([NEW_ROAD]);
  }
  // Saved still has its own road.
  await openFromSaved(page);
  expect(await exported(page, 'gpx')).toEqual([SAVED_ROAD]);
});

for (const setting of [
  { ...PHONE, language: 'pt' },
  { ...COMPUTER, language: 'en' },
])
  test(`areas, Back and Forward keep the document, the map, its view and the route being edited, at ${setting.width} px`, async ({
    page,
  }) => {
    const { at, end } = await editedInPlace(page, setting);
    for (const area of ['saved', 'settings', 'help', 'plan'] as const) {
      await openArea(page, area);
      await at(area);
    }
    // Help was left for Plan: its step of the history went with it.
    for (const area of ['settings', 'saved', 'plan'] as const) {
      await page.goBack();
      await at(area);
    }
    for (const area of ['saved', 'settings', 'plan'] as const) {
      await page.goForward();
      await at(area);
    }
    // And back from a page of text.
    await openArea(page, 'changelog');
    await at('changelog');
    await page.goBack();
    await at('plan');
    await end();
  });

test('a reload is another document, which opens the same area and the route as it was edited', async ({
  page,
}) => {
  test.setTimeout(60_000);
  // Nothing here says the map stays or that nothing is asked: a reload may
  // make the map anew and ask the services again.
  await closeNetwork(page, { distance: 8000, duration: 600 });
  await page.goto(`${previewBase}plan?lang=pt${encodeState(EDITED)}`);
  await routeReady(page);
  await reverse(page);
  const kept = await fields(page);
  for (const area of ['plan', 'saved', 'settings'] as const) {
    await openArea(page, area);
    const address = page.url();
    const made = await documentMade(page);
    expect((await page.reload())!.status()).toBe(200);
    expect(await documentMade(page)).not.toBe(made);
    await expect(page.locator('body')).toHaveAttribute('data-area', area);
    await routeReady(page);
    expect(page.url()).toBe(address);
    expect(await fields(page)).toEqual(kept);
    await expect(page.locator('#route-name')).toHaveValue(EDITED.name);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  }
  // Help reloaded is the page on its own, which leads back to the route.
  await openArea(page, 'help');
  expect((await page.reload())!.status()).toBe(200);
  await expect(page.locator('#help-pt h1')).toBeVisible();
  await page.locator('#nav-plan').click();
  await routeReady(page);
  expect(await fields(page)).toEqual(kept);
});
