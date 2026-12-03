// The first route of a page is framed; later ones keep the view.
import { test, expect, type Page } from '@playwright/test';
import { base, boxSettled, mockRouting } from './app-helpers';
import { mapIdle, mapReady, mockBasemap } from './map-helpers';

const markers = (page: Page) => page.locator('.maplibregl-marker.route-marker');
/** Pixels between the route's two ends on screen. */
async function span(page: Page) {
  const boxes = await Promise.all(
    [0, 1].map(async (n) => (await markers(page).nth(n).boundingBox())!),
  );
  return Math.hypot(boxes[0].x - boxes[1].x, boxes[0].y - boxes[1].y);
}
async function setup(page: Page, width: number) {
  await page.setViewportSize({ width, height: 800 });
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(page);
  await mockRouting(page, { legs: [{ steps: [] }] });
  // The whole state is in view: a short route is a few pixels long.
  await page.addInitScript(() => {
    localStorage.setItem('detect-region', 'off');
    localStorage.setItem(
      'last-view',
      JSON.stringify({ center: [-22.5, -43.5], zoom: 6 }),
    );
  });
  await page.goto(base);
  await mapReady(page);
}
const ready = (page: Page) =>
  expect(page.locator('#status')).toHaveText('Route ready.', {
    timeout: 15000,
  });

for (const width of [390, 1280])
  test(`the first route from typed points is framed, and an edit keeps the view, at ${width}px`, async ({
    page,
  }) => {
    await setup(page, width);
    await page.locator('#location-0').fill('-22.93, -43.24');
    await page.locator('#location-1').fill('-22.95, -43.30');
    await page.locator('#location-1').press('Tab');
    await ready(page);
    await expect.poll(() => span(page)).toBeGreaterThan(100);
    // A view the user chose, no longer the route's own fit.
    await mapIdle(page);
    await page.evaluate(() => {
      const { plannerMap } = window as unknown as {
        plannerMap: {
          gl(): { getZoom(): number; setZoom(z: number): void };
        };
      };
      const gl = plannerMap.gl();
      gl.setZoom(gl.getZoom() - 0.5);
    });
    await boxSettled(page, '.route-marker >> nth=0');
    const marker = () => markers(page).first().boundingBox();
    const before = (await marker())!;
    await page.locator('#location-1').fill('-23.4, -43.9');
    await page.locator('#location-1').press('Tab');
    await expect(page.locator('#download')).toBeDisabled();
    await ready(page);
    const after = (await marker())!;
    expect(Math.round(after.x - before.x)).toBe(0);
    expect(Math.round(after.y - before.y)).toBe(0);
  });

test('a first route placed on the map keeps the view it was placed at', async ({
  page,
}) => {
  await setup(page, 1280);
  const map = (await page.locator('#map').boundingBox())!;
  const x = map.x + map.width / 2,
    y = map.y + map.height / 2;
  await page.mouse.click(x - 60, y);
  await expect(markers(page)).toHaveCount(1);
  await page.mouse.click(x + 60, y);
  await ready(page);
  expect(Math.round(await span(page))).toBe(120);
});
