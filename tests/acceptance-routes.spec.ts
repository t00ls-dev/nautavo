import { test, expect, type Page } from '@playwright/test';
import {
  defaults,
  encodeState,
  meters,
  type Coord,
  type State,
} from '../src/core';
import { decodeFit } from '../src/fit';
import { LIBRARY_FORMAT, LIBRARY_VERSION } from '../src/library-format';
import { libraryKey, type SavedRoute } from '../src/saved-routes';
import { putRows } from './account-browser';
import {
  closeNetwork,
  COMPUTER,
  expectSaved,
  exportAs,
  gpxPoints,
  LOOKUPS,
  openArea,
  PHONE,
  previewBase,
  requestsTo,
  routeReady,
  ROUTERS,
  saveRoute,
  type AppArea,
} from './app-helpers';
import { record } from './library-fixture';
import { mapCanvas, routeLineAt } from './map-helpers';
import { readFile } from 'node:fs/promises';

// Acceptance (docs/TESTING.md): what a person keeps, which any new frontend
// must keep too. A saved route is its own road, never one calculated again; a
// change of area stays in the document, on the same map; a reload is another
// document, which opens the same page and route. Everything is seen from
// outside (the address, the screen, the files, the requests), on a production
// build, served by Vite's preview or, with `npm run test:worker`, by the real
// Worker. areas.spec.ts and public-nav.spec.ts hold the rest of the areas:
// the focus, the scroll, the history and each area at its address.

const round = (n: number) => Math.round(n * 1e6) / 1e6;
/** A road from Start, west, to Destination, east on the same parallel. */
const road = (points: number, north: (t: number) => number): Coord[] =>
  Array.from({ length: points }, (_, i) => {
    const t = i / (points - 1);
    return [round(-22.9 + north(t)), round(-43.3 + 0.2 * t)];
  });
/** The made-up route's own: an arch over the north, higher on its west. */
const SAVED_ROAD = road(
  81,
  (t) => 0.06 * Math.sin(Math.PI * t) + 0.02 * Math.sin(2 * Math.PI * t),
);
/** What the routers answer since: a dip to the south, between the same ends. */
const NEW_ROAD = road(41, (t) => -0.035 * Math.sin(Math.PI * t));
/** The same without its ends, where the two roads meet. */
const NEW_ONLY = NEW_ROAD.slice(5, -5);
const ENDS = [SAVED_ROAD[0], SAVED_ROAD.at(-1)!] as const;

const NAME = 'Made-up arch';
const STATE: State = {
  ...defaults(),
  name: NAME,
  points: [
    { name: 'West end', coord: ENDS[0] },
    { name: 'East end', coord: ENDS[1] },
  ],
};
/** The route as this version keeps it, in the library and in a backup. */
const SAVED: SavedRoute = {
  ...record(),
  key: libraryKey(NAME),
  name: NAME,
  state: STATE,
  route: {
    segments: [SAVED_ROAD],
    steps: [
      {
        name: 'Arch road',
        ref: '',
        distance: 26_000,
        duration: 1800,
        kind: 'depart',
        at: ENDS[0],
      },
      {
        name: '',
        ref: '',
        distance: 0,
        duration: 0,
        kind: 'arrive',
        at: ENDS[1],
      },
    ],
    distance: 26_000,
    duration: 1800,
    provider: 'Valhalla',
    snapped: [...ENDS],
  },
};

/** The routers, answering with SAVED_ROAD until they change. */
const routers = () => ({
  road: SAVED_ROAD,
  distance: 26_000,
  duration: 1800,
});
/** Opens the saved route from Saved, in a document that knows nothing else. */
async function openFromSaved(page: Page) {
  await page.goto('about:blank');
  await page.goto(`${previewBase}saved`);
  const asked = requestsTo(page, ROUTERS);
  await page
    .getByRole('button', { name: `Open saved route: ${NAME}`, exact: true })
    .click();
  await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
  await routeReady(page);
  await expect(page.locator('#route-name')).toHaveValue(NAME);
  return asked;
}
/** The map shows `shown` whole, on the screen alone, and none of `other`. */
async function expectOnMap(page: Page, shown: Coord[], other: Coord[]) {
  // The markers that place it come with the map, maybe after the route: one
  // at each end, on the screen.
  const markers = page.locator('.route-marker');
  await expect(markers).toHaveCount(ENDS.length);
  for (const marker of await markers.all()) await expect(marker).toBeVisible();
  await expect
    .poll(async () => {
      const { seen, drawn } = await routeLineAt(page, shown, ENDS);
      return seen > shown.length / 2 && drawn / seen;
    })
    .toBeGreaterThan(0.95);
  const { seen, drawn } = await routeLineAt(page, other, ENDS);
  expect(seen).toBeGreaterThan(other.length / 2);
  expect(drawn).toBe(0);
}
/** The track of each file Export gives, in the file's own order. */
async function exported(page: Page, format: 'gpx' | 'tcx' | 'fit') {
  const action = {
    gpx: 'download',
    tcx: 'download-tcx',
    fit: 'download-fit',
  } as const;
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, action[format]),
  ]);
  expect(download.suggestedFilename()).toBe(`made-up-arch.${format}`);
  const file = await readFile(await download.path());
  if (format === 'fit')
    // FIT keeps positions in units of its own, finer than 6 decimals.
    return decodeFit(new Uint8Array(file), meters).segments.map((segment) =>
      segment.map((coord) => coord.map(round)),
    );
  const text = file.toString('utf8');
  if (format === 'gpx') return text.split('<trkseg>').slice(1).map(gpxPoints);
  return text
    .split('<Track>')
    .slice(1)
    .map((track) =>
      [
        ...track.matchAll(
          /<Trackpoint>.*?<LatitudeDegrees>([^<]+)<.*?<LongitudeDegrees>([^<]+)</g,
        ),
      ].map((match) => [Number(match[1]), Number(match[2])]),
    );
}

/** The ways a route comes to be in Saved. */
const ORIGINS = {
  'saved here': async (page: Page) => {
    await page.goto(`${previewBase}plan${encodeState(STATE)}`);
    await routeReady(page);
    await saveRoute(page, NAME);
    await expectSaved(page, { routes: 1 });
  },
  'already on the device': async (page: Page) => {
    await page.goto(`${previewBase}saved`);
    await expectSaved(page, { routes: 0 });
    await putRows(page, { routes: [SAVED] });
  },
  'restored from a backup': async (page: Page) => {
    await page.goto(`${previewBase}saved`);
    const { name, state, route, createdAt, updatedAt } = SAVED;
    await page.locator('#restore-routes').setInputFiles({
      name: 'nautavo-routes.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          format: LIBRARY_FORMAT,
          version: LIBRARY_VERSION,
          exportedAt: updatedAt,
          routes: [{ name, state, route, createdAt, updatedAt }],
          favorites: [],
        }),
      ),
    });
    await expectSaved(page, { routes: 1 });
  },
};
for (const [origin, size] of [
  ['saved here', COMPUTER],
  ['already on the device', PHONE],
  ['restored from a backup', COMPUTER],
] as const)
  test(`a route ${origin} opens from Saved and is exported by its own road, in its order, asking no router, at ${size.width} px`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize(size);
    const router = routers();
    await closeNetwork(page, router);
    await ORIGINS[origin](page);
    // The roads changed since: whoever asks now gets another one.
    Object.assign(router, { road: NEW_ROAD, distance: 22_000 });
    const asked = await openFromSaved(page);
    await expect(page.locator('#summary')).toContainText('26 km');
    await expectOnMap(page, SAVED_ROAD, NEW_ONLY);
    for (const format of ['gpx', 'tcx', 'fit'] as const)
      expect(await exported(page, format), format).toEqual([SAVED_ROAD]);
    // Past the 0.9 s an edit waits and the 2 s of a detour's comparison.
    await page.waitForTimeout(3500);
    expect(asked).toEqual([]);
    await expectOnMap(page, SAVED_ROAD, NEW_ONLY);
  });

test('the link of a saved route is not the saved route: followed or reloaded, it asks a router for the road of today', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  await closeNetwork(page, { road: NEW_ROAD, distance: 22_000 });
  await ORIGINS['already on the device'](page);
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

/** A route being edited, of three made-up points, in the page's language. */
const EDITED: State = {
  ...defaults(),
  name: 'Three coves',
  points: [
    { name: 'First cove', coord: [-22.93, -43.24] },
    { name: 'Second cove', coord: [-22.941, -43.205] },
    { name: 'Third cove', coord: [-22.97, -43.19] },
  ],
};
/** What each point field shows, in order. */
const fields = (page: Page) =>
  page
    .locator('#points input[id^="location-"]')
    .evaluateAll((all) =>
      all.map((input) => (input as HTMLInputElement).value),
    );
/** When the document was made: another one has another time. */
const documentMade = (page: Page) =>
  page.evaluate(() => performance.timeOrigin);
/** Turns the route around, an edit nobody saved, and waits for its result. */
async function reverse(page: Page) {
  const before = await fields(page);
  await page.locator('#reverse').click();
  await expect.poll(() => fields(page)).toEqual([...before].reverse());
  await routeReady(page);
}

/** Counts the WebGL contexts the page makes, from before its own code. */
const countContexts = () => {
  const made = new Set<unknown>();
  Object.assign(window, { webglContexts: made });
  // eslint-disable-next-line @typescript-eslint/unbound-method -- called with this
  const get = HTMLCanvasElement.prototype.getContext as (
    ...a: unknown[]
  ) => unknown;
  HTMLCanvasElement.prototype.getContext = function (
    this: HTMLCanvasElement,
    ...rest: unknown[]
  ) {
    const context = get.apply(this, rest);
    if (context && String(rest[0]).startsWith('webgl')) made.add(context);
    return context;
  } as typeof HTMLCanvasElement.prototype.getContext;
};
const contextsMade = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { webglContexts: Set<unknown> }).webglContexts.size,
  );

/**
 * The forecast of the route that goes through `points`, answered whole. A
 * route asks for its own half a second after it is ready, so the one of a
 * route just edited may still come: told by its ends, not by its turn.
 */
const forecastOf = (page: Page, points: State['points']) =>
  page.waitForResponse(async (response) => {
    const url = new URL(response.url());
    if (url.hostname !== 'api.open-meteo.com') return false;
    const places = ['latitude', 'longitude'].map((name) =>
      (url.searchParams.get(name) ?? '').split(',').map(Number),
    );
    const at = (i: number) => places.map((values) => values.at(i));
    if (String(at(0)) !== String(points[0].coord)) return false;
    if (String(at(-1)) !== String(points.at(-1)!.coord)) return false;
    return (await response.finished()) === null;
  });

/**
 * Hides the markers, and only them, until the function it returns is called.
 * The sheet is one the page adopts: the site's policy refuses the style that
 * `screenshot` would add, and says so nowhere but in the console.
 */
async function hideMarkers(page: Page) {
  const sheet = await page.evaluateHandle(() => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync('.route-marker { visibility: hidden !important; }');
    document.adoptedStyleSheets.push(sheet);
    return sheet;
  });
  for (const marker of await page.locator('.route-marker').all())
    await expect(marker).toBeHidden();
  return () =>
    sheet.evaluate((hiding) => {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
        (sheet) => sheet !== hiding,
      );
    });
}

/**
 * The map in Plan as it is seen: where each marker stands, to the pixel, and
 * the picture of the map and the route's line in the part nothing covers,
 * right of or above the panel. The markers are elements over the map, whose
 * edges are not always drawn alike at the same place, so the picture leaves
 * them out and shows the line under them.
 */
async function mapSeen(page: Page) {
  const clip = await page.evaluate(() => {
    const map = document.querySelector('#map')!.getBoundingClientRect();
    const sheet = document.querySelector('#sheet')!.getBoundingClientRect();
    const beside = sheet.right < map.right - 100;
    const x = beside ? sheet.right + 80 : map.left + 10;
    const y = map.top + 90;
    return {
      x,
      y,
      width: map.right - 90 - x,
      height: (beside ? map.bottom : sheet.top) - 60 - y,
    };
  });
  const markers = await page.locator('.route-marker').evaluateAll((all) =>
    all.map((marker) => {
      const { x, y } = marker.getBoundingClientRect();
      return {
        name: marker.getAttribute('aria-label'),
        at: [x, y].map(Math.round),
        shows: marker.checkVisibility({
          opacityProperty: true,
          visibilityProperty: true,
        }),
      };
    }),
  );
  const show = await hideMarkers(page);
  const picture = await page.screenshot({ clip, scale: 'css' });
  await show();
  return { markers, picture: picture.toString('base64') };
}
/** The map once it has stopped: seen twice the same. */
async function mapStill(page: Page) {
  let last = await mapSeen(page);
  await expect
    .poll(
      async () => {
        const before = last;
        last = await mapSeen(page);
        return JSON.stringify(last) === JSON.stringify(before);
      },
      { intervals: [250] },
    )
    .toBe(true);
  return last;
}
/** Drags the map a little and zooms in once, from a place clear of the route. */
async function lookElsewhere(page: Page) {
  const from = await page.evaluate(() => {
    const canvas = document.querySelector('#map canvas.maplibregl-canvas')!;
    const box = canvas.getBoundingClientRect();
    const markers = [...document.querySelectorAll('.route-marker')].map((e) =>
      e.getBoundingClientRect(),
    );
    const free = (x: number, y: number) =>
      document.elementFromPoint(x, y) === canvas;
    let best = { x: 0, y: 0, away: 0 };
    for (let x = box.left + 40; x < box.right - 40; x += 20)
      for (let y = box.top + 40; y < box.bottom - 40; y += 20) {
        if (!free(x, y) || !free(x - 30, y + 30)) continue;
        const away = Math.min(
          ...markers.map((m) => Math.hypot(m.x + 15 - x, m.bottom - y)),
        );
        if (away > best.away) best = { x, y, away };
      }
    return best;
  });
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 30, from.y + 30, { steps: 6 });
  await page.mouse.up();
  await page.mouse.wheel(0, -120);
  // Off the map, where nothing answers to the pointer.
  await page.mouse.move(0, 0);
}

/**
 * Has the page make at once every request it would still make by itself after
 * a change of area. The last is a forecast, up to 6.5 s later: half a second
 * of rest and then the 6 s its service has between two requests. The page's
 * clock goes through that time, one timer after the other, and nobody waits.
 */
async function lateRequests(page: Page) {
  await page.clock.runFor(7000);
  // One more request, answered: those made before it have been seen.
  await page.evaluate(() => fetch('/api/seen'));
}

for (const { language, ...size } of [
  { ...PHONE, language: 'pt' },
  { ...COMPUTER, language: 'en' },
])
  test(`areas, Back and Forward keep the document, the map, its view and the route being edited, at ${size.width} px`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    // The automatic departure moves each half hour, and its forecast with it:
    // here it never does, while the page's timers run as always.
    await page.clock.setFixedTime(new Date('2026-11-07T10:10:00Z'));
    await page.addInitScript(countContexts);
    await closeNetwork(page, { distance: 8000, duration: 600 });
    await page.setViewportSize(size);
    const query = language === 'pt' ? '?lang=pt' : '';
    await page.goto(`${previewBase}plan${query}${encodeState(EDITED)}`);
    await routeReady(page);
    await mapCanvas(page).waitFor();
    // An edit nobody saved, its automatic departure's weather asked, and a
    // view the person chose, not the one that frames the route.
    const weather = forecastOf(page, [...EDITED.points].reverse());
    await reverse(page);
    await weather;
    const framed = await mapStill(page);
    await lookElsewhere(page);
    const seen = await mapStill(page);
    expect(seen.markers).not.toEqual(framed.markers);

    // The document itself: with the time fixed, all are made at the same one.
    const made = await page.evaluateHandle(() => document);
    const contexts = await contextsMade(page);
    const canvas = await mapCanvas(page).elementHandle();
    const hash = new URL(page.url()).hash;
    const kept = await fields(page);
    const asked = requestsTo(page, LOOKUPS);
    const documents: string[] = [];
    page.on('request', (request) => {
      if (request.isNavigationRequest()) documents.push(request.url());
    });
    /** `area` shows, over the same document, map and route. */
    const at = async (area: AppArea) => {
      await expect(page.locator('body')).toHaveAttribute('data-area', area);
      await expect(page).toHaveURL(`${previewBase}${area}${query}${hash}`);
      expect(await page.evaluate((first) => document === first, made)).toBe(
        true,
      );
      expect(await contextsMade(page)).toBe(contexts);
      expect(
        await mapCanvas(page).evaluate((e, first) => e === first, canvas),
      ).toBe(true);
      expect(await fields(page)).toEqual(kept);
      if (area !== 'plan') return;
      await page.mouse.move(0, 0);
      const { markers, picture } = await mapStill(page);
      expect(markers, 'the markers where they were left').toEqual(seen.markers);
      expect(picture, 'the map and the line as left').toBe(seen.picture);
      await expect(page.locator('#download')).toBeEnabled();
    };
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
    await lateRequests(page);
    expect(asked).toEqual([]);
    expect(documents).toEqual([]);
    // The edit can still be undone.
    await page.locator('#undo').click();
    await expect.poll(() => fields(page)).toEqual([...kept].reverse());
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
