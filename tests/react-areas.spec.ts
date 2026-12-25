import { expect, test } from '@playwright/test';
import { encodeState } from '../src/core';
import {
  closeNetwork,
  COMPUTER,
  LOOKUPS,
  mockRouting,
  openArea,
  PHONE,
  previewBase,
  reactBuild,
  requestsTo,
  routeReady,
  ROUTERS,
} from './app-helpers';
import {
  EDITED,
  editedInPlace,
  expectOnMap,
  exported,
  fields,
  lateRequests,
  NAME,
  NEW_ONLY,
  NEW_ROAD,
  opensByItsOwnRoad,
  putSaved,
  restoreBackup,
  reverse,
  SAVED_ROAD,
  STATE,
} from './kept-route';

// The React app (react/, docs/TESTING.md) between Plan and Saved, by the same
// functions as acceptance-routes.spec.ts, which goes through every area: here
// with Back and Forward alone, and with what is written by hand between them.

test.afterEach(async ({ page }) => {
  await expect(page.locator('#app')).toHaveCount(reactBuild() ? 1 : 0);
});

for (const setting of [
  { ...PHONE, language: 'pt' },
  { ...COMPUTER, language: 'en' },
])
  test(`Plan and Saved, Back and Forward keep the document, the map, its view and the route being edited, at ${setting.width} px`, async ({
    page,
  }) => {
    const { at, end } = await editedInPlace(page, setting);
    for (const area of ['saved', 'plan', 'saved', 'plan'] as const) {
      await openArea(page, area);
      await at(area);
    }
    for (const area of ['saved', 'plan', 'saved', 'plan'] as const) {
      await page.goBack();
      await at(area);
    }
    for (const area of ['saved', 'plan', 'saved', 'plan'] as const) {
      await page.goForward();
      await at(area);
    }
    await end();
  });

test('a route restored from a backup, in Settings, opens from Saved by its own road, asking no router', ({
  page,
}) =>
  opensByItsOwnRoad(page, COMPUTER, (page) => restoreBackup(page, 'settings')));

for (const setting of [
  { ...PHONE, language: 'pt' },
  { ...COMPUTER, language: 'en' },
])
  test(`a saved route opened over the one being edited shows its own road on the same map, and Undo brings the edit back, at ${setting.width} px`, async ({
    page,
  }) => {
    await closeNetwork(page);
    await putSaved(page);
    await page.goto('about:blank');
    const { inPlace } = await editedInPlace(page, setting);
    // Whoever asks from now on gets a road that dips to the other side.
    await mockRouting(page, { road: NEW_ROAD, distance: 22_000 });
    const kept = await fields(page);
    const asked = requestsTo(page, ROUTERS);
    await openArea(page, 'saved');
    const row = page.locator('#saved-list .library-open', { hasText: NAME });
    // The edit was saved nowhere: Cancel leaves it as it was.
    await row.click();
    await page.locator('#replace-cancel').click();
    await expect(page.locator('body')).toHaveAttribute('data-area', 'saved');
    expect(await fields(page)).toEqual(kept);
    await row.click();
    await page.locator('#replace-confirm').click();
    await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
    await expect(page.locator('#route-name')).toHaveValue(NAME);
    for (const away of [false, true]) {
      if (away) {
        await openArea(page, 'saved');
        await page.goBack();
      }
      await routeReady(page);
      await inPlace();
      await expect(page.locator('#summary')).toContainText('26 km');
      await expectOnMap(page, SAVED_ROAD, NEW_ONLY);
      expect(await exported(page, 'gpx')).toEqual([SAVED_ROAD]);
    }
    await page.locator('#undo').click();
    await expect.poll(() => fields(page)).toEqual(kept);
    await routeReady(page);
    await inPlace();
    await page.waitForTimeout(3500);
    expect(asked).toEqual([]);
  });

test("the panel's scroll and the focus wait in Plan while Saved shows", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 480 });
  await closeNetwork(page, { distance: 8000, duration: 600 });
  await page.goto(`${previewBase}plan${encodeState(EDITED)}`);
  await routeReady(page);
  const panel = page.locator('#route-panel');
  await panel.evaluate((e) => {
    e.scrollTop = 120;
  });
  const scroll = await panel.evaluate((e) => e.scrollTop);
  expect(scroll).toBeGreaterThan(0);
  await page.locator('#export').focus();
  for (const way of ['navigation', 'back'] as const) {
    await page.locator('#nav-saved').click();
    await expect(page.locator('#saved-title')).toBeFocused();
    await expect(page.locator('#sheet')).toHaveJSProperty('inert', true);
    if (way === 'back') await page.goBack();
    else await page.locator('#nav-plan').click();
    await expect(page.locator('#export')).toBeFocused();
    expect(await panel.evaluate((e) => e.scrollTop)).toBe(scroll);
  }
});

test('a route link followed in the page opens its route, and Back the one before it', async ({
  page,
}) => {
  await closeNetwork(page, { distance: 8000, duration: 600 });
  await page.goto(`${previewBase}plan?lang=pt${encodeState(EDITED)}`);
  await routeReady(page);
  await reverse(page);
  const kept = await fields(page);
  await openArea(page, 'saved');
  await openArea(page, 'plan');
  await page.evaluate((hash) => (location.hash = hash), encodeState(STATE));
  await expect.poll(() => fields(page)).toEqual(['West end', 'East end']);
  await routeReady(page);
  await openArea(page, 'saved');
  await page.goBack();
  expect(await fields(page)).toEqual(['West end', 'East end']);
  await page.goBack();
  await expect.poll(() => fields(page)).toEqual(kept);
  await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
});

test('Saved opened at its address with a link has the route ready in Plan, asked once', async ({
  page,
}) => {
  // The automatic departure moves each half hour, and its forecast with it.
  await page.clock.setFixedTime(new Date('2026-11-07T10:10:00Z'));
  await closeNetwork(page, { distance: 8000, duration: 600 });
  await putSaved(page);
  await page.goto('about:blank');
  await page.goto(`${previewBase}saved?lang=pt${encodeState(EDITED)}`);
  await routeReady(page);
  await expect(page.locator('#saved-list .library-open')).toBeVisible();
  // Its own forecast comes half a second later, the first of its service.
  await page.waitForTimeout(3500);
  const asked = requestsTo(page, LOOKUPS);
  await openArea(page, 'plan');
  await lateRequests(page);
  expect(asked).toEqual([]);
  expect(await fields(page)).toEqual(EDITED.points.map(({ name }) => name));
});

test('without a connection a saved route opens and exports, and an edit is routed once when it returns', async ({
  page,
  context,
}) => {
  await closeNetwork(page, { road: NEW_ROAD, distance: 22_000 });
  await putSaved(page);
  await page.goto(`${previewBase}plan`);
  await openArea(page, 'saved');
  await context.setOffline(true);
  await page.route(ROUTERS, (route) => route.abort('internetdisconnected'));
  const asked = requestsTo(page, ROUTERS);
  await page.locator('#saved-list .library-open', { hasText: NAME }).click();
  await routeReady(page);
  expect(await exported(page, 'gpx')).toEqual([SAVED_ROAD]);
  expect(asked).toEqual([]);
  await page.locator('#reverse').click();
  await expect(page.locator('#status')).toHaveText(
    'No connection. The route will be calculated when the connection returns.',
  );
  await expect(page.locator('#download')).toBeDisabled();
  await page.unroute(ROUTERS);
  asked.length = 0;
  await context.setOffline(false);
  await routeReady(page);
  expect(await exported(page, 'gpx')).toEqual([NEW_ROAD]);
  expect(asked).toHaveLength(1);
});
