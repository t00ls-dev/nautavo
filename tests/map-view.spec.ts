import { test, expect, type Page } from '@playwright/test';
import {
  closePanel,
  mapIdle,
  mapReady,
  mockBasemap,
  panMap,
} from './map-helpers';
import { defaults, encodeState, decodeState } from '../src/core';
import {
  base,
  mockRouting,
  mockRegion,
  parisRegion,
  regionRoute,
  saveRoute,
  setLanguage,
  pressMapTool,
  openArea,
  expectSaved,
  taken,
} from './app-helpers';
import { weatherResponse } from './weather-fixture';
import { REGION_PATH } from '../src/region';
const position = { latitude: 48.1234567, longitude: 11.7654321, accuracy: 35 };
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (route) => route.fulfill({ status: 204 }));

  await mockBasemap(page);
  await mockRegion(page, parisRegion);
});
async function locate(page: Page) {
  await page.locator('#locate').click();
  await expect(page.locator('#confirm-location')).toHaveCount(0);
}
async function noExactStorage(page: Page) {
  const content = await page.evaluate(async () => {
    const records: unknown[] = [];
    for (const info of await indexedDB.databases()) {
      if (!info.name) continue;
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open(info.name!);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () =>
          reject(req.error ?? new Error('IndexedDB request failed'));
      });
      for (const name of db.objectStoreNames) {
        const rows = await new Promise((resolve, reject) => {
          const req = db.transaction(name).objectStore(name).getAll();
          req.onsuccess = () => resolve(req.result);
          req.onerror = () =>
            reject(req.error ?? new Error('IndexedDB request failed'));
        });
        records.push(rows);
      }
      db.close();
    }
    return JSON.stringify({
      hash: location.hash,
      local: { ...localStorage },
      session: { ...sessionStorage },
      records,
    });
  });
  expect(content).not.toContain(String(position.latitude));
  expect(content).not.toContain(String(position.longitude));
  if (new URL(page.url()).hash) {
    const controls = JSON.stringify(decodeState(new URL(page.url()).hash));
    expect(controls).not.toContain(String(position.latitude));
    expect(controls).not.toContain(String(position.longitude));
  }
}
test('granted GPS centers the marker and accuracy circle without storing or transmitting exact coordinates', async ({
  page,
  context,
}) => {
  await mockRouting(page, { distance: 1000, duration: 100 });
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation(position);
  let ipRequests = 0;
  const sent: string[] = [];
  page.on('request', (r) => {
    sent.push(r.url() + (r.postData() ?? ''));
    if (r.url().includes(REGION_PATH)) ipRequests++;
  });
  await page.goto(base);
  await taken(page);
  await locate(page);
  await expect(page.locator('.location-accuracy')).toHaveCount(1);
  await expect(page.locator('.location-dot')).toHaveCount(1);
  const box = await page.locator('#map').boundingBox();
  const dot = await page.locator('.location-dot').boundingBox();
  expect(
    Math.abs(dot!.x + dot!.width / 2 - box!.x - box!.width / 2),
  ).toBeLessThan(3);
  expect(
    Math.abs(dot!.y + dot!.height / 2 - box!.y - box!.height / 2),
  ).toBeLessThan(3);
  await expect(page.locator('#location-0')).toHaveValue('');
  await expect(page.locator('#locate')).toHaveClass(/following/);
  expect(ipRequests).toBe(0);
  await noExactStorage(page);
  // The dot follows the device and the map follows the dot.
  await context.setGeolocation({ ...position, latitude: 48.1244567 });
  await expect
    .poll(async () => {
      const moved = (await page.locator('.location-dot').boundingBox())!;
      return Math.abs(moved.y + moved.height / 2 - box!.y - box!.height / 2);
    })
    .toBeLessThan(3);
  await noExactStorage(page);
  await page.locator('#location-0').fill('48.123, 11.765');
  await page.locator('#location-0').press('Tab');
  await page.locator('#location-1').fill('48.2, 11.8');
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#download')).toBeEnabled();
  await page.locator('#route-name').fill('GPS approximate start');
  await saveRoute(page);
  await expectSaved(page, { routes: 1 });
  await noExactStorage(page);
  expect(sent.join('\n')).not.toContain(String(position.latitude));
  expect(sent.join('\n')).not.toContain(String(position.longitude));
});
/** Fires a page transition, as the browser does around the back/forward cache. */
const transition = (page: Page, type: string, persisted: boolean) =>
  page.evaluate(
    ([type, persisted]) =>
      window.dispatchEvent(
        new PageTransitionEvent(type as string, {
          persisted: persisted as boolean,
        }),
      ),
    [type, persisted],
  );

test('a location turned on by tap comes back with a page restored from the back/forward cache', async ({
  page,
  context,
}) => {
  // A browser that cannot tell the permission (iOS browsers other than Safari).
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'permissions', { value: undefined }),
  );
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation(position);
  await page.goto(base);
  await taken(page);
  await locate(page);
  await expect(page.locator('.location-dot')).toHaveCount(1);
  // Left for Help: location stops, as on every page hide.
  await transition(page, 'pagehide', true);
  await expect(page.locator('.location-dot')).toHaveCount(0);
  // Back from the cache: the dot returns without another tap.
  await transition(page, 'pageshow', true);
  await expect(page.locator('.location-dot')).toHaveCount(1);
});

test('a one-time grant gone back to prompt is not used again from the back/forward cache', async ({
  page,
  context,
}) => {
  // The browser reports 'prompt' again, as after Chrome's Allow this time.
  await page.addInitScript(() => {
    navigator.permissions.query = async () =>
      ({
        state: 'prompt',
        addEventListener() {},
      }) as unknown as PermissionStatus;
  });
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation(position);
  await page.goto(base);
  await taken(page);
  await locate(page);
  await expect(page.locator('.location-dot')).toHaveCount(1);
  await transition(page, 'pagehide', true);
  await page.evaluate(() => {
    navigator.geolocation.watchPosition = () => {
      document.documentElement.dataset.gpsCalls = 'unexpected';
      return 0;
    };
  });
  await transition(page, 'pageshow', true);
  await page.waitForTimeout(300);
  await expect(page.locator('.location-dot')).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.dataset.gpsCalls),
  ).toBeUndefined();
});

test('denial is actionable and points remain editable without automatic re-prompts', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.geolocation, 'watchPosition', {
      value: (_ok: unknown, fail: PositionErrorCallback) => {
        fail({ code: 1 } as GeolocationPositionError);
        return 1;
      },
    });
  });
  await page.goto(base);
  await taken(page);
  await locate(page);
  await expect(page.locator('#snackbar .snackbar-message')).toContainText(
    'browser site settings',
  );
  await expect(page.locator('#locate')).not.toHaveClass(/following/);
  await expect(page.locator('.location-dot')).toHaveCount(0);
  await page.locator('#location-0').fill('40, 10');
  await page.locator('#location-0').press('Tab');
  await expect(page.locator('.route-marker')).toHaveCount(1);
});
test('startup never calls geolocation while permission is prompt', async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const name of ['getCurrentPosition', 'watchPosition'])
      Object.defineProperty(navigator.geolocation, name, {
        value: () => {
          document.documentElement.dataset.gpsCalls = 'unexpected';
        },
      });
  });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await expect(page.locator('#map')).toBeVisible();
  await expect(page.locator('#location-notice')).toBeHidden();
  await page.waitForTimeout(300);
  expect(errors).toEqual([]);
  await expect(page.locator('html')).not.toHaveAttribute('data-gps-calls');
});
test('URL route is fitted and skips GPS permissions and IP', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation(position);
  await page.addInitScript(() => {
    navigator.permissions.query = () => {
      throw new Error('Unexpected permission lookup');
    };
  });
  let ip = 0;
  page.on('request', (r) => {
    if (r.url().includes(REGION_PATH)) ip++;
  });
  await page.route('**/route/v1/driving/**', (r) => r.abort());
  const state = defaults();
  state.points = [
    { name: 'Start', coord: [-22, -43] },
    { name: 'End', coord: [-23, -44] },
  ];
  await page.goto(base + encodeState(state));
  await expect(page.locator('.route-marker')).toHaveCount(2);
  const mapBox = await page.locator('#map').boundingBox();
  for (const marker of await page.locator('.route-marker').all()) {
    const box = await marker.boundingBox();
    expect(box!.x).toBeGreaterThan(mapBox!.x);
    expect(box!.x).toBeLessThan(mapBox!.x + mapBox!.width);
  }
  expect(ip).toBe(0);
});
for (const mode of [
  'success',
  'failure',
  'invalid',
  'timeout',
  'disabled',
] as const) {
  test(`IP startup: ${mode}`, async ({ page }) => {
    let requests = 0;
    const tiles: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('tiles.openfreemap.org/planet/'))
        tiles.push(r.url());
    });
    if (mode === 'disabled')
      await page.addInitScript(() =>
        localStorage.setItem('detect-region', 'false'),
      );
    await page.route(regionRoute, async (r) => {
      requests++;
      if (mode === 'timeout') {
        await new Promise((resolve) => setTimeout(resolve, 3500));
        await r.abort();
      } else if (mode === 'failure') await r.fulfill({ status: 429 });
      else
        await r.fulfill({
          json:
            mode === 'invalid'
              ? { city: 'X', latitude: 500, longitude: 2 }
              : parisRegion,
        });
    });
    await page.goto(base);
    await taken(page);
    // It is asked as the map comes.
    if (mode !== 'disabled') await expect.poll(() => requests).toBe(1);
    await page.waitForTimeout(mode === 'timeout' ? 3800 : 350);
    expect(requests).toBe(mode === 'disabled' ? 0 : 1);
    // Zoom 10 in Leaflet is zoom 9 of the 512 px vector tiles.
    await expect
      .poll(() => tiles.some((url) => url.includes('/planet/9/')))
      .toBe(mode === 'success');
    await expect(page.locator('#location-notice')).toBeHidden();
    await expect(page.locator('#status')).not.toHaveClass('error');
    await page.reload();
    await taken(page);
    await page.waitForTimeout(100);
    expect(requests).toBe(mode === 'disabled' ? 0 : 1);
  });
}
for (const mobile of [false, true]) {
  test(`viewport map and panel, fullscreen fallback, translations: ${mobile ? 'mobile' : 'desktop'}`, async ({
    page,
  }) => {
    await page.setViewportSize(
      mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    );
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(base);
    await taken(page);
    const mapBox = await page.locator('#map').boundingBox();
    // The map fills what the main navigation and the panel leave: all the
    // height above the bar on a phone, all the width beside the rail and
    // the panel on a wide screen.
    const nav = (await page.locator('#app-nav').boundingBox())!;
    const { width, height } = page.viewportSize()!;
    if (mobile) expect(mapBox!.height).toBe(height - nav.height);
    else {
      expect(mapBox!.height).toBe(height);
      expect(mapBox!.width).toBe(width - nav.width - 400);
    }
    await page.locator('#panel-toggle').click();
    await expect(page.locator('#route-panel')).toBeHidden();
    await page.reload();
    await taken(page);
    await expect(page.locator('#route-panel')).toBeHidden();
    await page.locator('#panel-toggle').click();
    await expect(page.locator('#route-panel')).toBeVisible();
    await page.setViewportSize(
      mobile ? { width: 844, height: 390 } : { width: 1400, height: 800 },
    );
    // A phone held sideways keeps the bar at the bottom, lower than upright.
    const bar = mobile
      ? (await page.locator('#app-nav').boundingBox())!.height
      : 0;
    if (mobile) expect(bar).toBeLessThan(nav.height);
    await expect
      .poll(async () => (await page.locator('#map').boundingBox())!.height)
      .toBe(page.viewportSize()!.height - bar);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    // The vector map covers the resized map, including after hiding the panel.
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const map = document.getElementById('map')!.getBoundingClientRect();
          const canvas = document
            .querySelector('#map canvas.maplibregl-canvas')
            ?.getBoundingClientRect();
          return (
            !!canvas &&
            canvas.left <= map.left + 1 &&
            canvas.right >= map.right - 1 &&
            canvas.top <= map.top + 1 &&
            canvas.bottom >= map.bottom - 1
          );
        }),
      )
      .toBe(true);
    await pressMapTool(page, 'fullscreen');
    await expect
      .poll(() => page.evaluate(() => !!document.fullscreenElement))
      .toBe(true);
    await pressMapTool(page, 'fullscreen');
    await expect
      .poll(() => page.evaluate(() => !!document.fullscreenElement))
      .toBe(false);
    await page.evaluate(() => {
      Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', {
        value: undefined,
      });
    });
    await pressMapTool(page, 'fullscreen');
    await expect(page.locator('body')).toHaveClass(/map-fullscreen/);
    expect((await page.locator('#map').boundingBox())!.width).toBe(
      page.viewportSize()!.width,
    );
    await pressMapTool(page, 'fullscreen');
    await setLanguage(page, 'pt');
    await expect(page.locator('#locate')).toHaveAccessibleName(
      'Usar minha localização',
    );
    await setLanguage(page, 'en');
    await expect(page.locator('#locate')).toHaveAccessibleName(
      'Use my location',
    );
    // Phones zoom with pinch and double tap, sideways too (#252).
    if (mobile) await expect(page.locator('.map-zoom-in')).toBeHidden();
    else {
      const zoom = await page.locator('.map-zoom-in').boundingBox();
      expect(zoom!.width).toBeGreaterThanOrEqual(44);
      expect(zoom!.height).toBeGreaterThanOrEqual(44);
    }
  });
}

for (const code of [2, 3]) {
  test(`GPS error ${code} offers a map alternative`, async ({ page }) => {
    await page.addInitScript((code) => {
      Object.defineProperty(navigator.geolocation, 'watchPosition', {
        value: (_ok: unknown, fail: PositionErrorCallback) => {
          fail({ code } as GeolocationPositionError);
          return 1;
        },
      });
    }, code);
    await page.goto(base);
    await taken(page);
    await locate(page);
    await expect(page.locator('#snackbar .snackbar-message')).toContainText(
      code === 3 ? 'timed out' : 'unavailable',
    );
    await expect(page.locator('#snackbar .snackbar-message')).toContainText(
      'point on the map',
    );
  });
}
test('unsupported browser explains map alternative', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'geolocation', { value: undefined }),
  );
  await page.goto(base);
  await taken(page);
  await locate(page);
  await expect(page.locator('#snackbar .snackbar-message')).toContainText(
    'does not support location',
  );
});
test('late IP result cannot override a manually chosen map view', async ({
  page,
}) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(regionRoute, async (r) => {
    await pending;
    await r.fulfill({
      json: parisRegion,
    });
  });
  await page.goto(base);
  await mapReady(page);
  await page.locator('#map').click({ position: { x: 170, y: 200 } });
  const value = await page.locator('#location-0').inputValue();
  release();
  await page.waitForTimeout(200);
  await expect(page.locator('#location-0')).toHaveValue(value);
  await expect(page.locator('.route-marker')).toHaveCount(1);
});

test('a late IP result leaves the point menu opened from the keyboard in place', async ({
  page,
}) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(regionRoute, async (r) => {
    await pending;
    await r.fulfill({ json: parisRegion });
  });
  await page.goto(base);
  await mapReady(page);
  const center = () =>
    page.evaluate(() =>
      (
        window as unknown as { plannerMap: { getCenter(): [number, number] } }
      ).plannerMap.getCenter(),
    );
  const before = await center();
  await page.locator('#map canvas.maplibregl-canvas').focus();
  await page.keyboard.press('Shift+F10');
  const menu = page.locator('#point-menu');
  await expect(menu).toBeVisible();
  const answered = page.waitForResponse(`**${REGION_PATH}`);
  release();
  // The region answered: the map stays where it was and the menu open.
  await answered;
  await page.waitForTimeout(300);
  expect(await center()).toEqual(before);
  await expect(menu.getByRole('menuitem')).toBeFocused();
});

test('insecure context explains HTTPS requirement', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'isSecureContext', { value: false }),
  );
  await page.goto(base);
  await taken(page);
  await locate(page);
  await expect(page.locator('#snackbar .snackbar-message')).toContainText(
    'requires HTTPS',
  );
});
test('IP detection can be disabled in Settings and stays disabled after reload', async ({
  page,
}) => {
  await page.goto(base);
  await openArea(page, 'settings');
  await page.locator('#detect-region').uncheck();
  await page.evaluate(() => sessionStorage.removeItem('region-attempted'));
  let calls = 0;
  page.on('request', (r) => {
    if (r.url().includes(REGION_PATH)) calls++;
  });
  await page.reload();
  await openArea(page, 'settings');
  await expect(page.locator('#detect-region')).not.toBeChecked();
  await page.waitForTimeout(200);
  expect(calls).toBe(0);
});

/** Boxes of the route and weather markers that overlap what covers the map. */
async function coveredMarkers(page: Page) {
  return page.evaluate(() => {
    const covers = [
      '#map-corner-top-right',
      '.map-credits',
      // The panel lies on the map on phones, upright or sideways.
      ...(innerWidth < 900 || innerHeight <= 500
        ? ['#sheet', '#sheet > header']
        : []),
    ]
      .flatMap((s) => [...document.querySelectorAll(s)])
      .filter((e) => e.getClientRects().length)
      .map((e) => [e.id || e.className, e.getBoundingClientRect()] as const);
    const map = document.getElementById('map')!.getBoundingClientRect();
    const problems: string[] = [];
    for (const marker of document.querySelectorAll(
      '.route-marker, .weather-marker',
    )) {
      const r = marker.getBoundingClientRect(),
        kind = marker.className.split(' ')[0];
      // A marker not drawn (a sample merged into another's card).
      if (!marker.getClientRects().length || (!r.width && !r.height)) continue;
      if (r.left < map.left || r.right > map.right || r.top < map.top)
        problems.push(`${kind} outside the map`);
      for (const [name, c] of covers)
        if (
          r.left < c.right &&
          c.left < r.right &&
          r.top < c.bottom &&
          c.top < r.bottom
        )
          problems.push(`${kind} under ${name}`);
    }
    return problems;
  });
}
/** A route with three points and its weather markers, fitted. */
async function fittedRoute(page: Page) {
  await page.clock.install({ time: new Date('2026-11-07T10:00:00Z') });
  await mockRouting(page);
  await page.route('**/v1/forecast?**', (r) =>
    r.fulfill({ json: weatherResponse(new URL(r.request().url())) }),
  );
  const state = defaults();
  state.departure = '2026-11-07T11:00:00.000Z';
  state.points = [
    { name: 'Start', coord: [-22.97, -43.18] },
    { name: 'Stop', coord: [-22.98, -43.21] },
    { name: 'End', coord: [-23.02, -43.48] },
  ];
  await page.goto(base + encodeState(state));
  await mapReady(page);
  await expect(page.locator('.weather-marker').first()).toBeVisible();
  await mapIdle(page);
}

for (const [width, height] of [
  [320, 568],
  [360, 740],
  [390, 844],
  [430, 932],
  // Phones in landscape, with the panel on the left (#252).
  [667, 375],
  [932, 430],
  [1280, 800],
])
  test(`the fitted route stays clear of the map tools, header and sheet at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await fittedRoute(page);
    await expect.poll(() => coveredMarkers(page)).toEqual([]);
    if (width >= 760 && height > 500) return;
    // Closed, the sheet leaves more map, and the route is fitted to it.
    await closePanel(page);
    expect(await coveredMarkers(page)).toEqual([]);
  });

test('a moved map is not fitted again when the sheet changes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fittedRoute(page);
  const fitted = (await page.locator('.route-marker').first().boundingBox())!;
  await panMap(page, { x: 120, y: 200 });
  await mapIdle(page);
  const moved = (await page.locator('.route-marker').first().boundingBox())!;
  expect(moved.y).not.toBe(fitted.y);
  await page.locator('#panel-toggle').click();
  // Longer than the refit's settling delay.
  await page.waitForTimeout(500);
  expect((await page.locator('.route-marker').first().boundingBox())!.y).toBe(
    moved.y,
  );
});

test('the dot follows, and the button re-centers a panned map without ever turning location off', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => {
    const w = window as unknown as {
      fix: (lat: number, lon: number, accuracy: number) => void;
      watches: number;
      cleared: number;
    };
    let callback: PositionCallback | null = null;
    w.watches = 0;
    w.cleared = 0;
    w.fix = (latitude, longitude, accuracy) =>
      callback?.({
        coords: { latitude, longitude, accuracy },
        timestamp: Date.now(),
      } as GeolocationPosition);
    Object.defineProperty(navigator.geolocation, 'watchPosition', {
      value: (ok: PositionCallback) => {
        callback = ok;
        return ++w.watches;
      },
    });
    Object.defineProperty(navigator.geolocation, 'clearWatch', {
      value: () => {
        callback = null;
        w.cleared++;
      },
    });
  });
  await page.goto(base);
  await taken(page);
  await locate(page);
  await expect(page.locator('#location-notice')).toContainText(
    'Finding your location',
  );
  await expect(page.locator('#locate')).toHaveClass(/locating/);
  const fix = (lat: number, lon: number, accuracy: number) =>
    page.evaluate(
      ([lat, lon, accuracy]) =>
        (
          window as unknown as {
            fix: (a: number, b: number, c: number) => void;
          }
        ).fix(lat, lon, accuracy),
      [lat, lon, accuracy],
    );
  await fix(48.1234, 11.7654, 20);
  await expect(page.locator('#location-notice')).toBeHidden();
  await expect(page.locator('#locate')).not.toHaveClass(/locating/);
  const map = (await page.locator('#map').boundingBox())!;
  const center = async () => {
    const dot = (await page.locator('.location-dot').boundingBox())!;
    return [
      dot.x + dot.width / 2 - map.x - map.width / 2,
      dot.y + dot.height / 2 - map.y - map.height / 2,
    ];
  };
  const radius = async () =>
    (await page.locator('.location-accuracy').boundingBox())!.width;
  const precise = await radius();
  // A less reliable fix widens the margin of error around the moved dot.
  await fix(48.1244, 11.7664, 400);
  await expect.poll(radius).toBeGreaterThan(precise * 5);
  await expect
    .poll(async () => Math.max(...(await center()).map(Math.abs)))
    .toBeLessThan(3);
  // A pan leaves the dot behind; the next fix does not pull the map back.
  // The pan starts once the map has finished following the last fix.
  await mapIdle(page);
  await page.mouse.move(map.x + 300, map.y + 300);
  await page.mouse.down();
  await page.mouse.move(map.x + 450, map.y + 380, { steps: 10 });
  await page.mouse.up();
  await expect(page.locator('#locate')).toHaveClass(/free/);
  // The button looks the same whether or not the map follows the dot.
  const look = () =>
    page.locator('#locate').evaluate((e) => {
      const style = getComputedStyle(e);
      return [style.backgroundColor, style.color, style.boxShadow].join();
    });
  const free = await look();
  await fix(48.1245, 11.7665, 20);
  await page.waitForTimeout(400);
  expect(Math.max(...(await center()).map(Math.abs))).toBeGreaterThan(50);
  await page.locator('#locate').click();
  await expect(page.locator('#locate')).not.toHaveClass(/free/);
  await page.mouse.move(0, 0);
  expect(await look()).toBe(free);
  await expect
    .poll(async () => Math.max(...(await center()).map(Math.abs)))
    .toBeLessThan(3);
  await expect(page.locator('#locate')).toHaveClass(/following/);
  // A press while following keeps location on.
  await page.locator('#locate').click();
  await expect(page.locator('#locate')).toHaveClass(/following/);
  await expect(page.locator('.location-dot')).toHaveCount(1);
  await expect(page.locator('.location-accuracy')).toHaveCount(1);
  expect(
    await page.evaluate(
      () => (window as unknown as { cleared: number }).cleared,
    ),
  ).toBe(0);
  await expect(page.locator('#location-0')).toHaveValue('');
});

test('a dot without new fixes turns grey', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() =>
    Object.defineProperty(navigator.geolocation, 'watchPosition', {
      value: (ok: PositionCallback) => {
        ok({
          coords: { latitude: 48.123, longitude: 11.765, accuracy: 25 },
          timestamp: Date.now(),
        } as GeolocationPosition);
        return 1;
      },
    }),
  );
  await page.goto(base);
  await taken(page);
  await locate(page);
  await expect(page.locator('.location-dot')).not.toHaveClass(/stale/);
  await page.clock.runFor(31_000);
  await expect(page.locator('.location-dot')).toHaveClass(/stale/);
});

for (const width of [320, 390, 1280])
  test(`a location refusal shows whole at the top, and its × gives the map tools back at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.addInitScript(() =>
      Object.defineProperty(navigator.geolocation, 'watchPosition', {
        value: (_ok: unknown, fail: PositionErrorCallback) => {
          fail({ code: 1 } as GeolocationPositionError);
          return 1;
        },
      }),
    );
    await page.goto(base);
    for (const language of ['en', 'pt']) {
      await setLanguage(page, language);
      await locate(page);
      const notice = page.locator('#snackbar .snackbar-bar');
      await expect(notice).toBeVisible();
      await expect(page.locator('#location-notice')).toBeHidden();
      if (language === 'pt')
        await expect(notice).toContainText('Permissão de localização negada');
      const box = (await notice.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(8);
      expect(box.x + box.width).toBeLessThanOrEqual(width - 8);
      expect(
        await notice.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
      ).toBe(true);
      // It may cover Locate for its time; gone by its ×, Locate takes a tap.
      await page.locator('#snackbar .snackbar-dismiss').click();
      await expect(notice).toHaveCount(0);
      expect(
        await page.locator('#locate').evaluate((button) => {
          const r = button.getBoundingClientRect();
          return button.contains(
            document.elementFromPoint(
              r.left + r.width / 2,
              r.top + r.height / 2,
            ),
          );
        }),
      ).toBe(true);
    }
  });

test('with location already allowed, the map opens on the device above the sheet, without IP', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation(position);
  let ip = 0;
  page.on('request', (r) => {
    if (r.url().includes(REGION_PATH)) ip++;
  });
  await page.goto(base);
  await mapReady(page);
  const sheet = (await page.locator('#sheet').boundingBox())!;
  await expect
    .poll(() =>
      page.evaluate(
        ([lat, lon]) =>
          (
            window as unknown as {
              plannerMap: {
                project(c: [number, number]): { x: number; y: number } | null;
              };
            }
          ).plannerMap.project([lat, lon]),
        [position.latitude, position.longitude],
      ),
    )
    .toEqual({
      x: expect.closeTo(195, 0),
      y: expect.closeTo(sheet.y / 2, 0),
    });
  expect(ip).toBe(0);
  // The dot shows without a press, and the position sets no route point.
  await expect(page.locator('.location-dot')).toHaveCount(1);
  await expect(page.locator('#locate')).not.toHaveClass(/following/);
  await expect(page.locator('#location-notice')).toBeHidden();
  await expect(page.locator('#location-0')).toHaveValue('');
});

/** A fake geolocation watch and permission whose state the test changes. */
async function fakeLocation(page: Page, state: PermissionState) {
  await page.addInitScript((state) => {
    const w = window as unknown as {
      fix: (lat: number, lon: number, accuracy?: number) => void;
      watching: () => boolean;
      watches: number;
      setPermission: (state: PermissionState) => void;
    };
    let callback: PositionCallback | null = null;
    w.watches = 0;
    w.watching = () => !!callback;
    w.fix = (latitude, longitude, accuracy = 20) =>
      callback?.({
        coords: { latitude, longitude, accuracy },
        timestamp: Date.now(),
      } as GeolocationPosition);
    Object.defineProperty(navigator.geolocation, 'watchPosition', {
      value: (ok: PositionCallback) => {
        callback = ok;
        return ++w.watches;
      },
    });
    Object.defineProperty(navigator.geolocation, 'clearWatch', {
      value: () => (callback = null),
    });
    // The startup view reads one position too; it never answers here.
    Object.defineProperty(navigator.geolocation, 'getCurrentPosition', {
      value: () => {},
    });
    const status = new EventTarget() as PermissionStatus & {
      state: PermissionState;
    };
    status.state = state;
    navigator.permissions.query = async () => status;
    w.setPermission = (next) => {
      status.state = next;
      status.dispatchEvent(new Event('change'));
    };
  }, state);
}
const watching = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { watching: () => boolean }).watching(),
  );
const fixAt = (page: Page, lat: number, lon: number, accuracy = 20) =>
  page.evaluate(
    ([lat, lon, accuracy]) =>
      (
        window as unknown as {
          fix: (a: number, b: number, c: number) => void;
        }
      ).fix(lat, lon, accuracy),
    [lat, lon, accuracy],
  );
const mapView = (page: Page) =>
  page.evaluate(() => {
    const map = (
      window as unknown as {
        plannerMap: { getZoom(): number; getCenter(): [number, number] };
      }
    ).plannerMap;
    return { zoom: map.getZoom(), center: map.getCenter() };
  });

test('already allowed, the dot shows with the page and never moves the map until the button is pressed', async ({
  page,
}) => {
  await fakeLocation(page, 'granted');
  await page.route('**/route/v1/driving/**', (r) => r.abort());
  const state = defaults();
  state.points = [
    { name: 'Start', coord: [-22, -43] },
    { name: 'End', coord: [-23, -44] },
  ];
  await page.goto(base + encodeState(state));
  await mapReady(page);
  await expect.poll(() => watching(page)).toBe(true);
  await fixAt(page, 48.1234, 11.7654);
  await expect(page.locator('.location-dot')).toHaveCount(1);
  await expect(page.locator('#location-notice')).toBeHidden();
  await expect(page.locator('#locate')).not.toHaveClass(/locating|following/);
  // The route stays in view: the dot is far off screen.
  await mapIdle(page);
  const markers = page.locator('.route-marker');
  await expect(markers).toHaveCount(2);
  const map = (await page.locator('#map').boundingBox())!;
  const dot = await page.locator('.location-dot').boundingBox();
  expect(
    !dot ||
      dot.x > map.x + map.width ||
      dot.x + dot.width < map.x ||
      dot.y > map.y + map.height ||
      dot.y + dot.height < map.y,
  ).toBe(true);
  // The button centers on the dot and follows it.
  await page.locator('#locate').click();
  await expect(page.locator('#locate')).toHaveClass(/following/);
  await expect
    .poll(async () => {
      const box = (await page.locator('.location-dot').boundingBox())!;
      return Math.abs(box.x + box.width / 2 - map.x - map.width / 2);
    })
    .toBeLessThan(3);
});

test('the location watch pauses while hidden and during navigation, and stops when the permission is revoked', async ({
  page,
}) => {
  await fakeLocation(page, 'granted');
  await page.goto(base);
  await expect.poll(() => watching(page)).toBe(true);
  await fixAt(page, 48.1234, 11.7654);
  await expect(page.locator('.location-dot')).toHaveCount(1);
  const setHidden = (hidden: boolean) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: () => hidden,
      });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await setHidden(true);
  await expect.poll(() => watching(page)).toBe(false);
  await setHidden(false);
  await expect.poll(() => watching(page)).toBe(true);
  // Guided navigation keeps its own watch.
  await page.evaluate(() => {
    document.documentElement.classList.add('navigating');
    document.dispatchEvent(new Event('navigationchange'));
  });
  await expect.poll(() => watching(page)).toBe(false);
  await page.evaluate(() => {
    document.documentElement.classList.remove('navigating');
    document.dispatchEvent(new Event('navigationchange'));
  });
  await expect.poll(() => watching(page)).toBe(true);
  await expect(page.locator('.location-dot')).toHaveCount(1);
  // Revoked in the browser's settings: the dot goes away, quietly.
  await page.evaluate(() =>
    (
      window as unknown as { setPermission: (s: PermissionState) => void }
    ).setPermission('denied'),
  );
  await expect(page.locator('.location-dot')).toHaveCount(0);
  await expect.poll(() => watching(page)).toBe(false);
  await expect(page.locator('#location-notice')).toBeHidden();
  // Allowed again: on with no press.
  await page.evaluate(() =>
    (
      window as unknown as { setPermission: (s: PermissionState) => void }
    ).setPermission('granted'),
  );
  await expect.poll(() => watching(page)).toBe(true);
});

test('started with the page, a slow first fix waits without a notice', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.geolocation, 'watchPosition', {
      value: (_ok: unknown, fail: PositionErrorCallback) => {
        fail({ code: 3 } as GeolocationPositionError);
        return 1;
      },
    });
    Object.defineProperty(navigator.geolocation, 'getCurrentPosition', {
      value: () => {},
    });
    const status = new EventTarget() as PermissionStatus & {
      state: PermissionState;
    };
    status.state = 'granted';
    navigator.permissions.query = async () => status;
  });
  await page.goto(base);
  await mapReady(page);
  await page.waitForTimeout(300);
  await expect(page.locator('#location-notice')).toBeHidden();
});

test('already allowed, a slow GPS still opens the map on the device at street zoom, without IP', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fakeLocation(page, 'granted');
  let ip = 0;
  page.on('request', (r) => {
    if (r.url().includes(REGION_PATH)) ip++;
  });
  await page.goto(base);
  await mapReady(page);
  await expect.poll(() => watching(page)).toBe(true);
  // No fix for a while: the map waits on the local default, never on IP.
  await page.waitForTimeout(1500);
  expect(ip).toBe(0);
  const before = await mapView(page);
  expect(before.zoom).toBeLessThan(10);
  // A rough first fix frames the area; a precise one zooms to the street.
  await fixAt(page, -22.6919, -43.4589, 800);
  await expect.poll(async () => (await mapView(page)).zoom).toBe(13);
  await fixAt(page, -22.692, -43.459, 15);
  await expect.poll(async () => (await mapView(page)).zoom).toBe(15);
  // The dot shows above the sheet.
  const sheet = (await page.locator('#sheet').boundingBox())!;
  const dot = (await page.locator('.location-dot').boundingBox())!;
  expect(dot.y + dot.height / 2).toBeCloseTo(sheet.y / 2, -1);
  // Once the traveler moves the map, fixes no longer frame it.
  await mapIdle(page);
  // Released on the map, clear of the credits: MapLibre ends a mouse drag
  // released over a control only at the next move.
  await page.mouse.move(200, 300);
  await page.mouse.down();
  await page.mouse.move(260, 250, { steps: 8 });
  await page.mouse.up();
  await mapIdle(page);
  const moved = await mapView(page);
  await fixAt(page, -22.7, -43.47, 5);
  await page.waitForTimeout(400);
  expect(await mapView(page)).toEqual(moved);
  await expect(page.locator('#location-notice')).toBeHidden();
  expect(ip).toBe(0);
});

for (const state of ['prompt', 'denied'] as const)
  test(`location ${state}: ${state === 'prompt' ? 'the map opens where it was last left, without IP or asking' : 'the map opens on the IP region, not the last view'}`, async ({
    page,
  }) => {
    await page.addInitScript((state) => {
      localStorage.setItem(
        'last-view',
        JSON.stringify({ center: [-22.912, -43.23], zoom: 14 }),
      );
      for (const name of ['getCurrentPosition', 'watchPosition'])
        Object.defineProperty(navigator.geolocation, name, {
          value: () => {
            document.documentElement.dataset.gpsCalls = 'unexpected';
          },
        });
      navigator.permissions.query = async () => ({ state }) as PermissionStatus;
    }, state);
    let ip = 0;
    page.on('request', (r) => {
      if (r.url().includes(REGION_PATH)) ip++;
    });
    await page.goto(base);
    await mapReady(page);
    if (state === 'prompt') {
      await expect
        .poll(() => mapView(page))
        .toEqual({ zoom: 14, center: [-22.912, -43.23] });
      expect(ip).toBe(0);
    } else {
      // The mocked IP answer is Paris.
      await expect
        .poll(async () => (await mapView(page)).center[0])
        .toBeCloseTo(48.85, 1);
      expect(ip).toBe(1);
    }
    await expect(page.locator('html')).not.toHaveAttribute('data-gps-calls');
  });

test('the map view is kept on the device when the page is left', async ({
  page,
}) => {
  await page.goto(base);
  await mapReady(page);
  await page.evaluate(() =>
    (
      window as unknown as {
        plannerMap: { setView(c: [number, number], z: number): void };
      }
    ).plannerMap.setView([-22.95, -43.2], 13),
  );
  await mapIdle(page);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const saved = await page.evaluate(() => localStorage.getItem('last-view'));
  const view = JSON.parse(saved!) as {
    zoom: number;
    center: [number, number];
  };
  expect(view.zoom).toBeCloseTo(13, 1);
  expect(view.center[0]).toBeCloseTo(-22.95, 3);
  expect(view.center[1]).toBeCloseTo(-43.2, 3);
});

for (const sheet of ['open', 'closed'] as const)
  test(`reopening on the last view keeps the map in place (sheet ${sheet})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((sheet) => {
      if (!sessionStorage.getItem('seeded')) {
        sessionStorage.setItem('seeded', '1');
        if (sheet === 'closed') sessionStorage.setItem('panel-open', 'false');
        localStorage.setItem(
          'last-view',
          JSON.stringify({ center: [-22.97, -43.18], zoom: 15 }),
        );
      }
      navigator.permissions.query = async () =>
        ({ state: 'prompt' }) as PermissionStatus;
    }, sheet);
    const leave = () =>
      page.evaluate(() => {
        Object.defineProperty(document, 'hidden', {
          configurable: true,
          get: () => true,
        });
        document.dispatchEvent(new Event('visibilitychange'));
        return JSON.parse(localStorage.getItem('last-view')!) as {
          center: [number, number];
          zoom: number;
        };
      });
    // Open and leave three times: the place must not move a little each time.
    for (let visit = 0; visit < 3; visit++) {
      await page.goto(base);
      await mapReady(page);
      await mapIdle(page);
      const saved = await leave();
      expect(saved.zoom).toBeCloseTo(15, 1);
      expect(saved.center[0]).toBeCloseTo(-22.97, 4);
      expect(saved.center[1]).toBeCloseTo(-43.18, 4);
    }
  });
