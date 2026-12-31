// A route calculation is cancelled by the next edit, by opening another
// route or by Cancel, which shows once the server has been slow for 8 s; a
// slow answer is still awaited and shown, and the fallback router is never
// asked after a cancellation.
import { test, expect, type Page } from '@playwright/test';
import {
  base,
  holdRequests,
  mockRouting,
  openSavedRoutes,
  pauseClock,
  saveRoute,
  setLanguage,
  valhallaAnswer,
} from './app-helpers';
import { mapReady, mockBasemap } from './map-helpers';

const START = '-22.930929, -43.238286',
  END = '-22.951916, -43.210487',
  OTHER_END = '-22.9705, -43.1866';
const VALHALLA = /\/route\?json=/;

async function setup(page: Page) {
  await mockBasemap(page);
  await mockRouting(page);
  await page.goto(`${base}plan`);
  await setLanguage(page, 'en-US');
  await mapReady(page);
}
/**
 * Holds Valhalla route requests (the first router with the default road
 * options) unanswered while `hold` is on, and counts the requests the page
 * cancelled and those sent to OSRM, the fallback.
 */
async function slowRouter(page: Page) {
  const router = Object.assign(
    await holdRequests(
      page,
      (url) => VALHALLA.test(url),
      (r) => r.fulfill({ json: valhallaAnswer(r.request().url()) }),
    ),
    { osrm: 0 },
  );
  page.on('request', (r) => {
    if (r.url().includes('/route/v1/driving/')) router.osrm++;
  });
  return router;
}
async function setPair(page: Page, end = END) {
  await page.locator('#location-0').fill(START);
  // Out of the start's search, which has the whole screen on phones.
  await page.locator('#location-0').press('Enter');
  await page.locator('#location-1').fill(end);
  await page.locator('#location-1').press('Tab');
}
const status = (page: Page) => page.locator('#status');

test('an edit cancels the route under way, and an old answer never replaces the new one', async ({
  page,
}) => {
  await setup(page);
  const router = await slowRouter(page);
  await setPair(page);
  await expect.poll(() => router.held.length).toBe(1);
  router.hold = false;
  await page.locator('#location-1').fill(OTHER_END);
  await page.locator('#location-1').press('Tab');
  // The queue moves on at once: the new route comes in seconds, not after
  // the old request's 30 s deadline and a fallback.
  await expect(status(page)).toHaveText('Route ready.', { timeout: 10000 });
  await expect.poll(() => router.cancelled).toBe(1);
  // The old answer, arriving late, is dropped.
  const [old] = router.held;
  await old
    .fulfill({ json: valhallaAnswer(old.request().url(), { distance: 99000 }) })
    .catch(() => undefined);
  await page.waitForTimeout(2000);
  await expect(page.locator('#summary')).toContainText('42 km');
  await expect(page.locator('#summary')).not.toContainText('99 km');
  expect(router.osrm).toBe(0);
});

test('opening a saved route cancels the route under way, and the next comes at once', async ({
  page,
}) => {
  await setup(page);
  await setPair(page);
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await saveRoute(page, 'Weekend route');
  await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
    'Route saved on this device.',
  );
  const router = await slowRouter(page);
  await page.locator('#location-1').fill(OTHER_END);
  await page.locator('#location-1').press('Tab');
  await expect.poll(() => router.held.length).toBe(1);
  await openSavedRoutes(page);
  await page
    .getByRole('button', { name: 'Open saved route: Weekend route' })
    .click();
  // The edit under way is unsaved work: opening asks first.
  await page.locator('#replace-confirm').click();
  await expect(page.locator('#download')).toBeEnabled();
  await expect.poll(() => router.cancelled).toBe(1);
  // Past the fallback's pause: no fallback, and no error for a cancellation.
  await page.waitForTimeout(2500);
  expect(router.osrm).toBe(0);
  await expect(status(page)).not.toHaveClass(/error/);
  router.hold = false;
  await page.locator('#reverse').click();
  await expect(status(page)).toHaveText('Route ready.', { timeout: 10000 });
});

for (const [width, language] of [
  [1280, 'en-US'],
  [320, 'pt-BR'],
] as const)
  test(`after 8 s the status says the server is slow and Cancel stops the route, at ${width} px in ${language}`, async ({
    page,
  }) => {
    const say = {
      'en-US': {
        waiting: 'Still waiting for the server…',
        cancel: 'Cancel',
        cancelled: 'Calculation cancelled.',
        again: 'Try again',
      },
      'pt-BR': {
        waiting: 'Ainda esperando o servidor…',
        cancel: 'Cancelar',
        cancelled: 'Cálculo cancelado.',
        again: 'Tentar novamente',
      },
    }[language];
    await page.setViewportSize({ width, height: 700 });
    await page.clock.install();
    await setup(page);
    await setLanguage(page, language);
    const router = await slowRouter(page);
    await setPair(page);
    await expect.poll(() => router.held.length).toBe(1);
    // Calculating began at most a queue interval and a moment ago.
    await pauseClock(page, 100);
    const cancel = page.locator('#cancel-route');
    await page.clock.runFor(5000);
    await expect(cancel).toBeHidden();
    await expect(status(page)).not.toHaveText(say.waiting);
    await page.clock.runFor(3100);
    await expect(status(page)).toHaveText(say.waiting);
    await expect(cancel).toBeVisible();
    await expect(cancel).toHaveAccessibleName(say.cancel);
    // The button fits its row on one line.
    expect(
      await cancel.evaluate((b) => {
        const box = b.getBoundingClientRect();
        return (
          b.scrollWidth <= b.clientWidth &&
          box.left >= 0 &&
          box.right <= innerWidth &&
          box.height <= 56
        );
      }),
    ).toBe(true);
    await cancel.click();
    await expect(status(page)).toHaveText(say.cancelled);
    await expect(cancel).toBeHidden();
    await expect.poll(() => router.cancelled).toBe(1);
    // No fallback after a cancellation.
    await page.clock.runFor(5000);
    expect(router.osrm).toBe(0);
    // Try again calculates the route again.
    const again = page.locator('#calculate');
    await expect(again).toHaveText(say.again);
    router.hold = false;
    await again.click();
    await page.clock.runFor(2000);
    await expect(page.locator('#download')).toBeEnabled();
  });

test('a slow route is awaited: an answer after 20 s arrives and shows', async ({
  page,
}) => {
  await page.clock.install();
  await setup(page);
  const router = await slowRouter(page);
  await setPair(page);
  await expect.poll(() => router.held.length).toBe(1);
  await pauseClock(page, 100);
  await page.clock.runFor(20000);
  await expect(status(page)).toHaveText('Still waiting for the server…');
  const [slow] = router.held;
  await slow.fulfill({ json: valhallaAnswer(slow.request().url()) });
  await expect(status(page)).toHaveText('Route ready.');
  await expect(page.locator('#cancel-route')).toBeHidden();
  await expect(page.locator('#summary')).toContainText('42 km');
  expect(router.cancelled).toBe(0);
  expect(router.osrm).toBe(0);
});
