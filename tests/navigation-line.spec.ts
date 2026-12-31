import { expect, test, type Page } from '@playwright/test';
import { meters, type Coord } from '../src/core';
import { activityGpx, type Sample } from './activity-fixture';
import {
  base,
  importTrack,
  mockRegion,
  replaceInApp,
  taken,
  travelRoute,
} from './app-helpers';
import { at, road } from './local-frame';
import {
  colors,
  mapReady,
  middle,
  mockBasemap,
  roadBands,
  TRAVELLED,
} from './map-helpers';

// The lines of the navigation map on a route that uses a road more than once
// or comes near itself (#546), read off the screen at three pixels per CSS
// pixel: on the route's own points at every zoom and bearing, the way
// travelled and the way ahead both showing. Simulate route and the replay of
// a recorded activity share the screen with Navigate, whose own cases are in
// navigation.spec.ts.

/** The navigation map, which the tests move by themselves. */
type NavigationWindow = {
  navigationMap: {
    jumpTo(view: object): void;
    project(at: [number, number]): { x: number; y: number };
    loaded(): boolean;
    triggerRepaint(): void;
    getContainer(): HTMLElement;
  };
};
test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (route) => route.fulfill({ status: 204 }));
  await mockBasemap(page);
  await mockRegion(page);
  // The map drawn at the screen's three pixels, as on a phone's GPU.
  await replaceInApp(
    page,
    'const pixelRatio = mapPixelRatio();',
    'const pixelRatio = 3; setTimeout(() => { window.navigationMap = map; });',
  );
});

/** Pins the navigation map on a point, with nothing drawn over it. */
async function look(
  page: Page,
  [lat, lon]: Coord,
  zoom: number,
  bearing = 0,
): Promise<{ x: number; y: number }> {
  return page.evaluate(
    async ([lat, lon, zoom, bearing]) => {
      const map = (window as unknown as NavigationWindow).navigationMap;
      map.jumpTo({ center: [lon, lat], zoom, bearing });
      // Drawn once the lines of this zoom are cut and three frames pass.
      let calm = 0;
      await new Promise<void>((done) => {
        const frame = () => {
          calm = map.loaded() ? calm + 1 : 0;
          if (calm > 3) return done();
          map.triggerRepaint();
          requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      });
      const box = map.getContainer().getBoundingClientRect(),
        { x, y } = map.project([lon, lat]);
      return { x: box.left + x, y: box.top + y };
    },
    [lat, lon, zoom, bearing] as const,
  );
}
/** The lines alone: the marks and controls over the map would cover them. */
const linesOnly = (page: Page) =>
  page.evaluate(() => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(
      '#nav-screen :is(.nav-position, .nav-chips, .nav-map-tools, .nav-banner, .nav-chip) { visibility: hidden !important; }',
    );
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  });
/** Simulates the imported route, stopped `share` of the way along it. */
async function simulate(page: Page, share: number) {
  await expect(page.locator('#travel-route')).toBeVisible();
  await travelRoute(page);
  await expect(page.locator('.nav-mark')).toBeVisible();
  await linesOnly(page);
  await moveTo(page, share);
}
const moveTo = (page: Page, share: number) =>
  page.locator('#nav-replay-position').fill(String(share * 1000));
const grayAt = (zoom: number) => (zoom <= 13 ? TRAVELLED.far : TRAVELLED.near);
/** What the road shows at `x` meters along it, and how far off its points. */
async function drawnAt(page: Page, x: number, zoom: number, y = 0) {
  const p = await look(page, at(x, y), zoom);
  const bands = await roadBands(page, p.x, p.y, { gray: grayAt(zoom) });
  if (bands.length)
    expect(
      Math.abs(middle(bands)),
      `off the road at ${x} m, zoom ${zoom}`,
    ).toBeLessThan(0.75);
  return colors(bands).join(' ');
}

/** 8 km east and back on the same road, a point every 100 m. */
const KM = 8;
const out = road(0, KM * 1000, 100);
const outAndBack = [...out, ...[...out].reverse().slice(1)];
/** What a road shows that is travelled and still to come. */
const BOTH = 'gray green gray';
/** Each state of the shared road: at 2 km and at 6 km from the start. */
const STATES = [
  { when: 'on the way out', share: 0.25, near: BOTH, far: 'green' },
  { when: 'at the turn', share: 0.5, near: BOTH, far: BOTH },
  { when: 'on the way back', share: 0.75, near: BOTH, far: 'gray' },
];
/** The states at `zoom`, 1 km before and after the position. */
async function expectStates(page: Page, zooms: number[]) {
  for (const { when, share, near, far } of STATES) {
    await moveTo(page, share);
    for (const zoom of zooms) {
      const where = `${when}, zoom ${zoom}`;
      await expect.poll(() => drawnAt(page, 2000, zoom), where).toBe(near);
      await expect.poll(() => drawnAt(page, 6000, zoom), where).toBe(far);
    }
  }
}

test('a road simulated out and back draws once, travelled and ahead both showing (#546)', async ({
  page,
}) => {
  test.slow();
  await importTrack(page, 'Out and back', outAndBack);
  await simulate(page, 0);
  await expectStates(page, [11, 13, 15, 17]);
});

test('a recorded ride out and back replays on one line (#546)', async ({
  page,
}) => {
  test.slow();
  await page.goto(`${base}plan`);
  await taken(page);
  await mapReady(page);
  // A step is 50 m: 8 km out and back at 10 m/s, with no stop.
  const steps = (KM * 1000) / 50;
  const ride = Array.from({ length: 2 * steps + 1 }, (_, i): Sample => ({
    t: i * 5,
    at: i <= steps ? i : 2 * steps - i,
    hr: 140,
  }));
  await page.locator('#import').setInputFiles({
    name: 'ride.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(activityGpx(ride)),
  });
  await page.locator('#activity-replay').click();
  await expect(page.locator('.nav-mark')).toBeVisible();
  await linesOnly(page);
  await expectStates(page, [13, 15]);
});

test('the lines stay after the base map changes (#546)', async ({ page }) => {
  // The style fails while the device is offline and loads when it returns.
  let offline = true;
  await page.route('https://tiles.openfreemap.org/styles/**', (route) =>
    offline ? route.abort('internetdisconnected') : route.fallback(),
  );
  const onLine = (value: boolean) =>
    page.evaluate((now) => {
      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        get: () => now,
      });
      window.dispatchEvent(new Event(now ? 'online' : 'offline'));
    }, value);
  await importTrack(page, 'Out and back', outAndBack);
  await onLine(false);
  await simulate(page, 0.25);
  // Its notice is up, though the lines are drawn alone here (`linesOnly`).
  const notice = page.locator('#nav-no-map');
  await expect(notice).not.toHaveAttribute('hidden');
  await expect.poll(() => drawnAt(page, 2000, 15)).toBe(BOTH);
  offline = false;
  await onLine(true);
  await expect(notice).toHaveAttribute('hidden');
  await expect.poll(() => drawnAt(page, 2000, 15)).toBe(BOTH);
  await expect.poll(() => drawnAt(page, 6000, 15)).toBe('green');
});

test('carriageways 12 m apart draw each on its own points (#546)', async ({
  page,
}) => {
  const back = road(0, KM * 1000, 100, 12).reverse();
  await importTrack(page, 'Divided road', [...out, ...back]);
  await simulate(page, 0.75);
  for (const bearing of [0, 180]) {
    // 12 m north of the way out is the way back.
    const south = await look(page, at(2000, 0), 17, bearing);
    const north = await page.evaluate(
      ([lat, lon]) => {
        const map = (window as unknown as NavigationWindow).navigationMap;
        return (
          map.getContainer().getBoundingClientRect().top +
          map.project([lon, lat]).y
        );
      },
      at(2000, 12),
    );
    const apart = north - south.y;
    expect(Math.abs(apart)).toBeGreaterThan(18);
    const across = () => roadBands(page, south.x, south.y, { reach: 34 });
    // The way travelled is drawn a moment after the position is set.
    await expect
      .poll(async () => colors(await across()))
      .toEqual(apart < 0 ? ['green', 'gray'] : ['gray', 'green']);
    const bands = await across();
    const gray = bands.find((b) => b.color === 'gray')!,
      green = bands.find((b) => b.color === 'green')!;
    expect(Math.abs(gray.at)).toBeLessThan(0.75);
    expect(Math.abs(green.at - apart)).toBeLessThan(0.75);
  }
});

test('two laps the same way show the lap done and the lap to come (#546)', async ({
  page,
}) => {
  // A square of 2 km a side, twice; the second lap is half done.
  const side = 2000;
  const corners: [number, number][] = [
    [0, 0],
    [side, 0],
    [side, side],
    [0, side],
  ];
  const lap = corners.flatMap(([x, y], i) => {
    const [nx, ny] = corners[(i + 1) % 4];
    return Array.from({ length: 20 }, (_, k) =>
      at(x + ((nx - x) * k) / 20, y + ((ny - y) * k) / 20),
    );
  });
  await importTrack(page, 'Two laps', [...lap, ...lap, at(0, 0)]);
  await simulate(page, 0.75);
  for (const zoom of [13, 15]) {
    // The side south was ridden twice, the one north once.
    await expect.poll(() => drawnAt(page, 1000, zoom)).toBe('gray');
    await expect.poll(() => drawnAt(page, 1000, zoom, side)).toBe(BOTH);
  }
});

for (const zoom of [15, 17])
  test(`the line is even where its stretches meet and at the traveler, at zoom ${zoom} (#546)`, async ({
    page,
  }) => {
    await importTrack(page, 'Out and back', outAndBack);
    // 4.5 km along: the stretch under way is the fifth.
    await simulate(page, 4500 / (2 * KM * 1000));
    // Stretches of 1 km meet at 2 km (both travelled) and 7 km (both ahead),
    // the way travelled ends at 4.5 km.
    for (const [x, pattern] of [
      [2000, BOTH],
      [7000, 'green'],
      [4500, null],
    ] as const) {
      // The way travelled is drawn a moment after the position is set.
      const drawn = expect.poll(() => drawnAt(page, x, zoom));
      await (pattern ? drawn.toBe(pattern) : drawn.not.toBe(''));
      const p = await look(page, at(x, 0), zoom);
      for (let dx = -9; dx <= 9; dx += 1.5) {
        const bands = await roadBands(page, p.x + dx, p.y);
        const place = `${dx} px from ${x} m`;
        if (pattern) expect(colors(bands).join(' '), place).toBe(pattern);
        // Neither a gap nor a bulge, whatever it shows.
        const width = bands.reduce((sum, b) => sum + b.width, 0);
        expect(Math.abs(width - 8), place).toBeLessThan(0.75);
        expect(Math.abs(middle(bands)), place).toBeLessThan(0.75);
      }
    }
  });

test('stretches that meet at a bend leave no notch in its corner (#546)', async ({
  page,
}) => {
  // The first bend that is 1 km from the start: east, then south.
  const side = 1000 ** 2 / meters(at(0, 0), at(1000, 0));
  const track = [
    ...Array.from({ length: 21 }, (_, i) => at((side * i) / 20, 0)),
    ...Array.from({ length: 20 }, (_, i) => at(side, -100 * (i + 1))),
  ];
  await importTrack(page, 'Bend', track);
  await simulate(page, 0.75);
  for (const zoom of [15, 17]) {
    const p = await look(page, at(side, 0), zoom);
    // Down the screen 2 px outside the corner: the ground, then the line,
    // with nothing of the whole route's green under the gray.
    await expect
      .poll(async () => colors(await roadBands(page, p.x + 2, p.y)))
      .toEqual(['gray']);
  }
});
