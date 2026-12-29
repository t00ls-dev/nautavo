// The first route of a page is framed; later ones keep the view.
import { test, expect, type Page } from '@playwright/test';
import {
  base,
  boxSettled,
  closeNetwork,
  mockRouting,
  openArea,
  PHONE,
  twoPointLink,
} from './app-helpers';
import {
  expectOnMap,
  NEW_ONLY,
  openFromSaved,
  putSaved,
  SAVED_ROAD,
} from './kept-route';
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
  await page.goto(`${base}plan`);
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
    await page.locator('#location-0').press('Enter');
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

// The brand leaves Plan's header for the area shown, at the same place on
// screen: the route stays framed clear of it, so it does not move on the way
// back.
test('a map framed again beneath another area keeps the route clear of the brand', async ({
  page,
}) => {
  await setup(page, 390);
  await page.goto('about:blank');
  await page.goto(twoPointLink());
  await ready(page);
  await mapIdle(page);
  const settled = async () => {
    // Longer than a resize takes to frame the route again.
    await page.waitForTimeout(300);
    await boxSettled(page, '.route-marker >> nth=1');
    const boxes = await markers(page).evaluateAll((all) =>
      all.map((marker) => marker.getBoundingClientRect()),
    );
    return boxes.map((box) => [Math.round(box.x), Math.round(box.y)]);
  };
  const before = await settled();
  await openArea(page, 'settings');
  await page.setViewportSize({ width: 390, height: 760 });
  await settled();
  await page.setViewportSize({ width: 390, height: 800 });
  expect(await settled()).toEqual(before);
  await openArea(page, 'plan');
  expect(await settled()).toEqual(before);
});

test('a saved route opened on a phone is clear of the panel from its first frame', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await closeNetwork(page, {
    road: SAVED_ROAD,
    distance: 26_000,
    duration: 1800,
  });
  await putSaved(page);
  // Where the markers stand over the panel's top, each time either moves.
  await page.addInitScript(() => {
    const places: { top: number; tips: number[] }[] = [];
    Object.assign(window, { places });
    const look = () => {
      const tips = [...document.querySelectorAll('.route-marker')].map((e) =>
        Math.round(e.getBoundingClientRect().bottom),
      );
      const top = document.getElementById('sheet')?.getBoundingClientRect().top;
      const now = { top: Math.round(top ?? 0), tips };
      if (tips.length && JSON.stringify(now) !== JSON.stringify(places.at(-1)))
        places.push(now);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await openFromSaved(page);
  await expectOnMap(page, SAVED_ROAD, NEW_ONLY);
  // Past the panel's 180 ms and the 150 ms a new framing waits.
  await page.waitForTimeout(1000);
  const places = await page.evaluate(
    () =>
      (window as unknown as { places: { top: number; tips: number[] }[] })
        .places,
  );
  // The credits may still move the route up as they take their place.
  expect(new Set(places.map(({ top }) => top)).size).toBe(1);
  for (const { top, tips } of places)
    expect(Math.max(...tips)).toBeLessThanOrEqual(top);
});
