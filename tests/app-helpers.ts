import {
  test,
  expect,
  type APIRequestContext,
  type BrowserContext,
  type Page,
  type Route,
} from '@playwright/test';
import type { Language } from '../src/languages';
import {
  defaults,
  encodeState,
  meters,
  type Coord,
  type Route as PlannedRoute,
  type State,
} from '../src/core';
import { GEOCODE_PATH, type GeocodeKind } from '../src/geocode-format';
import { encodePolyline } from '../src/road-attributes';
import { REGION_PATH } from '../src/region';
import { decodePolyline } from '../src/routing';
import { LIBRARY_DATABASE } from '../src/saved-routes';
import { mapIdle, mapReady, mockBasemap } from './map-helpers';

/**
 * A saved route as kept before turn directions (#23): its steps have a kind
 * but no turn direction or location, so opening its Itinerary asks OSRM
 * once for them (`mockTurnDirections`) and the app saves them on its own.
 */
export function routeBeforeTurns(name: string): {
  state: State;
  route: PlannedRoute;
} {
  const state = defaults();
  state.name = name;
  state.points = [
    { name: 'Start', coord: [-22.9, -43.2] },
    { name: 'End', coord: [-22.9, -43.1] },
  ];
  return {
    state,
    route: {
      segments: [
        [
          [-22.9, -43.2],
          [-22.9, -43.15],
          [-22.9, -43.1],
        ],
      ],
      steps: [
        {
          name: 'Rua A',
          ref: '',
          distance: 5000,
          duration: 300,
          kind: 'depart',
        },
        { name: 'Rua B', ref: '', distance: 5200, duration: 300, kind: 'turn' },
      ],
      distance: 10200,
      duration: 600,
      provider: 'OSRM',
    },
  };
}
/**
 * OSRM answering with the road of `routeBeforeTurns`, now with directions
 * (a left turn onto Rua B); the requests it took, as they come.
 */
export async function mockTurnDirections(page: Page): Promise<string[]> {
  const requests: string[] = [];
  await page.route('**/route/v1/driving/**', (r) => {
    requests.push(r.request().url());
    return r.fulfill({
      json: {
        code: 'Ok',
        waypoints: [
          { location: [-43.2, -22.9], distance: 0 },
          { location: [-43.1, -22.9], distance: 0 },
        ],
        routes: [
          {
            distance: 10200,
            duration: 600,
            geometry: {
              coordinates: [
                [-43.2, -22.9],
                [-43.1, -22.9],
              ],
            },
            legs: [
              {
                steps: [
                  {
                    name: 'Rua A',
                    distance: 5000,
                    duration: 300,
                    maneuver: { type: 'depart', location: [-43.2, -22.9] },
                  },
                  {
                    name: 'Rua B',
                    distance: 5200,
                    duration: 300,
                    maneuver: {
                      type: 'turn',
                      modifier: 'left',
                      location: [-43.15, -22.9],
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    });
  });
  return requests;
}
/**
 * A device that can share files, for `addInitScript`: each share keeps the
 * file's name and type, in order (`sharedFiles`), and refuses anything but
 * the file, as iOS saves a title or text as a second, text file.
 */
export const shareMock = () => {
  Object.defineProperty(navigator, 'canShare', { value: () => true });
  Object.defineProperty(navigator, 'share', {
    configurable: true,
    value: async (data: ShareData) => {
      const shared = ((window as unknown as { shared?: string[] }).shared ??=
        []);
      if (Object.keys(data).join() !== 'files')
        throw new Error('Share only the file');
      shared.push(`${data.files![0].name} ${data.files![0].type}`);
    },
  });
};
/** The files shared on `page` (`shareMock`), as name and type. */
export const sharedFiles = (page: Page) =>
  page.evaluate(() => (window as unknown as { shared?: string[] }).shared);
/** The build with accounts (playwright.config.ts). */
export const base = 'http://127.0.0.1:5173/';
/** The site's own build, without accounts, as a copy of the project is. */
export const previewBase = 'http://127.0.0.1:4175/';
/** A build for the preview, in the development mode (src/dev-mode.ts). */
export const devBase = 'http://127.0.0.1:4176/';
/** The comparison pages, guides, privacy and terms, at their public paths. */
export const contentPages = [
  'komoot-alternative',
  'compare-route-planners',
  'create-a-gpx-file',
  'plan-a-cycling-route',
  'privacy',
  'terms',
] as const;
/** The pages beside the app, at their public paths (the sitemap's pages). */
export const separatePages = [
  'help',
  'changelog',
  'changelog-2026-12',
  'changelog-2026-11',
  ...contentPages,
] as const;
/** Every page's public path: the home page, the app, then the rest. */
export const pagePaths = ['', 'plan', ...separatePages] as const;

/** The window of a phone and of a computer, for what runs on one of each. */
export const PHONE = { width: 390, height: 844 };
export const COMPUTER = { width: 1280, height: 800 };

/** The site's approximate-region endpoint (src/worker.ts) as a route pattern. */
export const regionRoute = `**${REGION_PATH}`;
/** An answer of that endpoint: Paris, as Cloudflare would place a visitor. */
/** The site's Nominatim proxy (src/geocode.ts), which the page asks first:
 * `/api/geocode/search` or `/reverse`, with its query. */
export const geocodeRoute = (kind: GeocodeKind) =>
  `**${GEOCODE_PATH}/${kind}?**`;
/**
 * A routing server that failed, as the site's routing proxy answers it
 * (src/routing-proxy.ts): its own JSON 502, which the page never goes
 * around. A bare 500 or 503 would be the proxy itself failing, which the
 * page answers with one direct request.
 */
export const serverFailure = {
  status: 502,
  json: { message: 'The routing server did not answer correctly.' },
};
/** A refusal for `seconds`, exposed as a script of another origin reads it. */
export const limited = (seconds: number) => ({
  status: 429,
  headers: {
    'Retry-After': String(seconds),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Expose-Headers': 'Retry-After',
  },
});
export const parisRegion = { city: 'Paris', latitude: 48.85, longitude: 2.35 };
/** Answers the region endpoint with `answer`, or as unavailable without one. */
export async function mockRegion(page: Page, answer?: object) {
  await page.route(regionRoute, (r) =>
    answer ? r.fulfill({ json: answer }) : r.fulfill({ status: 503 }),
  );
}

/** The points ([lon, lat]) of an OSRM route request URL. */
export function osrmPoints(url: string): number[][] {
  return new URL(url).pathname
    .split('/driving/')[1]
    .split(';')
    .map((p) => p.split(',').map(Number));
}
/** What a mocked router answers with; `road` is the one between two points. */
interface RouterAnswer {
  distance?: number;
  duration?: number;
  legs?: unknown[];
  road?: Coord[];
}
/** An OSRM answer that goes straight through the requested points, or by `road`. */
export function osrmAnswer(
  url: string,
  {
    distance = 42000,
    duration = 2940,
    legs = [] as unknown[],
    road,
  }: RouterAnswer = {},
) {
  const coords = osrmPoints(url);
  const coordinates = road?.map(([lat, lon]) => [lon, lat]) ?? coords;
  return {
    code: 'Ok',
    waypoints: coords.map((location) => ({ location, distance: 0 })),
    routes: [{ distance, duration, geometry: { coordinates }, legs }],
  };
}
/**
 * A Valhalla `/route` answer that goes straight through the requested
 * locations, or by `road`, one leg between each pair, with the totals of
 * `osrmAnswer` and the names and references of its steps, when given.
 */
export function valhallaAnswer(
  url: string,
  {
    distance = 42000,
    duration = 2940,
    legs: steps = [] as unknown[],
    road,
  }: RouterAnswer = {},
) {
  const { locations } = JSON.parse(new URL(url).searchParams.get('json')!) as {
    locations: { lat: number; lon: number }[];
  };
  const legs = locations.slice(1).map((to, i) => {
    const from = locations[i],
      length = distance / 1000 / (locations.length - 1),
      time = duration / (locations.length - 1);
    const shape = road ?? [
      [from.lat, from.lon],
      [to.lat, to.lon],
    ];
    return {
      shape: encodePolyline(shape),
      maneuvers: [
        ...((
          steps[i] as
            | { steps?: { name?: string; ref?: string; distance: number }[] }
            | undefined
        )?.steps?.map((s, n) => ({
          type: n ? 9 : 1,
          length: s.distance / 1000,
          time,
          begin_shape_index: 0,
          street_names: [s.name, s.ref].filter(Boolean),
        })) ?? [{ type: 1, length, time, begin_shape_index: 0 }]),
        {
          type: 4,
          length: 0,
          time: 0,
          begin_shape_index: shape.length - 1,
        },
      ],
    };
  });
  return {
    trip: {
      status: 0,
      summary: { length: distance / 1000, time: duration },
      legs,
    },
  };
}
/**
 * A route with both road options off, the only case where OSRM routes first:
 * for specs whose OSRM mock carries the maneuvers they test.
 */
export function osrmFirstState(): State {
  const state = defaults();
  state.prefer = false;
  state.avoidUnpaved = false;
  return state;
}
/** A made-up route of three points, for what needs a stop. */
export const COAST_LOOP: State = {
  ...defaults(),
  name: 'Coast loop',
  points: [
    { name: 'Lighthouse', coord: [-22.93, -43.24] },
    { name: 'Café', coord: [-22.95, -43.21] },
    { name: 'Long beach', coord: [-22.9675, -43.165] },
  ],
};
/** The app with no points and OSRM routing first (`osrmFirstState`). */
export const osrmFirst = () => base + encodeState(osrmFirstState());
/** The app with a route of two points, in English or with `?lang=pt-BR`. */
export function twoPointLink(language: Language = 'en-US') {
  const state = defaults();
  state.points = [
    { name: 'Start', coord: [-22.93, -43.24] },
    { name: 'Destination', coord: [-22.97, -43.19] },
  ];
  return `${base}${language === 'pt-BR' ? '?lang=pt-BR' : ''}${encodeState(state)}`;
}
/** The number of points of an OSRM or Valhalla route request, else null. */
export function routedPoints(url: string): number | null {
  if (url.includes('/route/v1/driving/')) return osrmPoints(url).length;
  const json = /\/route\?json=/.test(url)
    ? new URL(url).searchParams.get('json')
    : null;
  return json
    ? (JSON.parse(json) as { locations: unknown[] }).locations.length
    : null;
}
/**
 * Answer every route request: OSRM with `osrmAnswer` and Valhalla's
 * `/route` (asked first with Prefer main roads) with `valhallaAnswer`.
 */
export async function mockRouting(
  target: Page | BrowserContext,
  options?: RouterAnswer,
) {
  await target.route('**/route/v1/driving/**', (r) =>
    r.fulfill({ json: osrmAnswer(r.request().url(), options) }),
  );
  await target.route(/\/route\?json=/, (r) =>
    r.fulfill({ json: valhallaAnswer(r.request().url(), options) }),
  );
}
/**
 * Closes the network of a page on any server, the real Worker included
 * (tests/worker.config.ts), whose proxies would ask the services: every
 * other site and the site's own API answer from here, the map and the
 * routers with their mocks. A change to `router` changes their next answer.
 */
export async function closeNetwork(
  target: Page | BrowserContext,
  router?: RouterAnswer,
) {
  await target.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await target.route('**/api/**', (r) => r.fulfill({ status: 503 }));
  await mockBasemap(target);
  await mockRouting(target, router);
}
/**
 * A mocked Valhalla `/trace_attributes` to the request's `body`: one edge
 * between each pair of the points it sent, with what `road` says of it.
 */
export function traceOf(
  body: string,
  road: (from: Coord, to: Coord, index: number) => object,
) {
  const coords = decodePolyline(
    (JSON.parse(body) as { encoded_polyline: string }).encoded_polyline,
  );
  const edges = coords.slice(1).map((to, i) => ({
    length: meters(coords[i], to) / 1000,
    ...road(coords[i], to, i),
  }));
  return {
    edges,
    matched_points: coords.map((_, k) => ({
      type: 'matched',
      edge_index: Math.min(k, edges.length - 1),
      distance_along_edge: k < edges.length ? 0 : 1,
    })),
  };
}
/** Any request to OSRM or Valhalla, directly or through the site's proxy. */
export const ROUTERS =
  /\/api\/(osrm|valhalla)\/|\/\/router\.project-osrm\.org|\/\/valhalla1\.openstreetmap\.de/;
/** What would route, search or forecast again. */
export const LOOKUPS =
  /\/route\/v1\/|route\?json=|trace_route|geocode|api\.open-meteo\.com/;
/** The addresses `page` asks from now on, of those `matching`, as they come. */
export function requestsTo(page: Page, matching: RegExp): string[] {
  const asked: string[] = [];
  page.on('request', (request) => {
    if (matching.test(request.url())) asked.push(request.url());
  });
  return asked;
}

/** The route is calculated, so it can be saved and exported. */
export const routeReady = (page: Page) =>
  expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
/** The `[lat, lon]` of every track point of a GPX text, in order. */
export const gpxPoints = (xml: string): number[][] =>
  [...xml.matchAll(/<trkpt lat="([^"]+)" lon="([^"]+)"/g)].map((m) => [
    Number(m[1]),
    Number(m[2]),
  ]);

/** The page's own src/saved-routes.ts, which a build for the specs keeps in
 * reach (TESTED, src/app/main.tsx). */
export const libraryOf = (page: Page) =>
  page.evaluateHandle(
    () =>
      (
        window as unknown as {
          savedRoutes: typeof import('../src/saved-routes');
        }
      ).savedRoutes,
  );

/**
 * From now on, the page loads the app with `from`, code as it was written,
 * replaced by `to`; says whether it was.
 */
export async function replaceInApp(page: Page, from: string, to: string) {
  const swap = { done: false };
  await page.route(
    ({ pathname }) => /^\/assets\/.+\.js$/.test(pathname),
    async (route) => {
      // None: the page or the test ended with a file still on its way, as
      // the app takes some once the page is idle.
      const file = await route
        .fetch()
        .then(async (response) => ({ response, code: await response.text() }))
        .catch(() => null);
      if (!file) return;
      const { response, code } = file;
      const changed = code.replace(from, to);
      swap.done ||= changed !== code;
      await route.fulfill({ response, body: changed });
    },
  );
  return swap;
}

/**
 * Pauses the page clock (installed with `page.clock.install`) a moment ahead
 * of now, so a countdown the app starts next holds its first value until the
 * test moves time on with `runFor`: the real seconds a busy CI machine takes
 * before the assertion can no longer tick it (a running clock showed 59s
 * where the test expected 60s). Called before the response that starts the
 * countdown, so the jump ahead passes before it begins.
 */
export async function pauseClock(page: Page, ahead = 1000) {
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + ahead);
}

/** A frame of the page's clock, as Playwright steps it, ms: 60 a second. */
export const FRAME = 16;
/**
 * Moves the page's clock, paused, by one frame and waits until the browser has
 * painted it, after the app's size observers: a movement stepped so shows the
 * same frames on a slow machine as on a fast one.
 */
export async function stepFrame(page: Page) {
  await page.clock.runFor(FRAME);
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        const probe = document.createElement('i');
        probe.style.cssText =
          'position:fixed;visibility:hidden;width:1px;height:1px';
        document.body.append(probe);
        new ResizeObserver((_, observer) => {
          observer.disconnect();
          probe.remove();
          done();
        }).observe(probe);
      }),
  );
}

/** The page goes out of view, as behind another tab or app, or comes back. */
export const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((hidden) => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => hidden,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);

/**
 * Waits until an element's box stops moving or resizing, before positions
 * are measured or touches aimed at it: the phone's bottom sheet after a point
 * field raises or lowers it, the point rows as the summary above them fills.
 */
export async function boxSettled(page: Page, selector: string) {
  let last = '';
  await expect
    .poll(
      async () => {
        const box = await page.locator(selector).boundingBox();
        const now = JSON.stringify(
          box && [box.x, box.y, box.width, box.height].map(Math.round),
        );
        const still = now === last;
        last = now;
        return still;
      },
      { intervals: [100] },
    )
    .toBe(true);
}

/**
 * A saved route or favorite as the app's IndexedDB holds it (store `routes`
 * or `favorites`), found by its normalized name `key`, or null when there is
 * none; without `key`, every record of the store, deletion marks included.
 */
export function libraryEntry(
  page: Page,
  store: 'routes' | 'favorites',
  key?: string,
): Promise<unknown> {
  return page.evaluate(
    ([database, name, key]) =>
      new Promise<unknown>((resolve, reject) => {
        const request = indexedDB.open(database);
        request.onerror = () =>
          reject(request.error ?? new Error('IndexedDB request failed'));
        request.onsuccess = () => {
          const db = request.result;
          const objects = db.transaction(name).objectStore(name);
          const read =
            key === null ? objects.getAll() : objects.index('key').get(key);
          read.onerror = () =>
            reject(read.error ?? new Error('IndexedDB request failed'));
          read.onsuccess = () => {
            db.close();
            resolve(read.result ?? null);
          };
        };
      }),
    [LIBRARY_DATABASE, store, key ?? null] as const,
  );
}

/**
 * A test whose browser draws no text smaller than `px`, as its setting for a
 * minimum size does: the styles size text in px, so a larger default size
 * changes nothing.
 */
export const textFrom = (px: number) =>
  test.extend({
    launchOptions: async ({ launchOptions }, use) => {
      await use({
        ...launchOptions,
        args: [
          ...(launchOptions.args ?? []),
          `--blink-settings=minimumFontSize=${px}`,
        ],
      });
    },
    page: async ({ page }, use) => {
      await page.setContent('<i style="font-size: 1px">x</i>');
      const drawn = (await page.locator('i').boundingBox())!;
      expect(drawn.height).toBeGreaterThanOrEqual(px);
      await use(page);
    },
  });

/** Draws every text of the page in `font`, as DejaVu Sans, CI's wider one. */
export const drawIn = (page: Page, font: string) =>
  page.evaluate((font) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`* { font-family: "${font}" !important; }`);
    document.adoptedStyleSheets.push(sheet);
  }, font);

/**
 * Pairs of shown elements, among those the selectors match, whose boxes
 * overlap; an element inside another does not count.
 */
export function overlapping(page: Page, selectors: string[]) {
  return page.evaluate((selectors) => {
    const name = (e: Element) => e.id || e.className.toString();
    const shown = [...document.querySelectorAll(selectors.join(','))].filter(
      (e) => e.checkVisibility() && e.getBoundingClientRect().width > 0,
    );
    const hits: string[] = [];
    shown.forEach((a, i) => {
      const p = a.getBoundingClientRect();
      for (const b of shown.slice(i + 1)) {
        const q = b.getBoundingClientRect();
        if (
          !a.contains(b) &&
          !b.contains(a) &&
          p.left < q.right &&
          q.left < p.right &&
          p.top < q.bottom &&
          q.top < p.bottom
        )
          hits.push(`${name(a)} over ${name(b)}`);
      }
    });
    return hits;
  }, selectors);
}

/**
 * Shown controls inside `scope` (or `scope` itself, a control) that
 * something else covers at their center.
 */
export function coveredControls(page: Page, scope: string) {
  return page.evaluate((scope) => {
    const covered: string[] = [];
    const controls = ':is(button, input, select)';
    for (const control of document.querySelectorAll(
      `:is(${scope}) ${controls}, :is(${scope})${controls}`,
    )) {
      const r = control.getBoundingClientRect();
      if (!control.checkVisibility() || !r.width) continue;
      const hit = document.elementFromPoint(
        r.left + r.width / 2,
        r.top + r.height / 2,
      );
      if (!hit || !control.contains(hit))
        covered.push(control.id || control.className.toString());
    }
    return covered;
  }, scope);
}

/**
 * An action of the Export menu (#301): opens the menu, chooses the route
 * file's format for a download, then the action.
 */
export async function exportAs(
  page: Page,
  id:
    | 'download'
    | 'download-tcx'
    | 'download-fit'
    | 'share-file'
    | 'share'
    | 'share-image'
    | 'print-route',
) {
  if (await page.locator('#export-menu').isHidden())
    await page.locator('#export').click();
  const format = {
    download: 'gpx',
    'download-tcx': 'tcx',
    'download-fit': 'fit',
  }[id as string];
  if (format)
    await page
      .locator(`input[name="export-format"][value="${format}"]`)
      .check();
  await page.locator(`#${id}`).click();
}

/**
 * Holds the requests `matches` picks unanswered while `hold` is on (a server
 * that does not answer), and otherwise answers them with `answer`; counts
 * those the page cancelled. Registered last, it comes before other mocks.
 */
export async function holdRequests(
  page: Page,
  matches: (url: string) => boolean,
  answer: (route: Route) => Promise<void>,
) {
  const requests = { hold: true, held: [] as Route[], cancelled: 0 };
  await page.route(
    (url) => matches(url.href),
    (r) => (requests.hold ? void requests.held.push(r) : answer(r)),
  );
  page.on('requestfailed', (r) => {
    if (matches(r.url())) requests.cancelled++;
  });
  return requests;
}
/** A late answer to a request the page cancelled is refused by the browser. */
export const answerLate = (route: Route, json: unknown) =>
  route.fulfill({ json }).catch(() => undefined);

/**
 * Save route (#301): opens the save sheet, types `name` when given (it is
 * filled with the route's name) and confirms.
 */
export async function saveRoute(page: Page, name?: string) {
  await page.locator('#save-route').click();
  if (name !== undefined) await page.locator('#save-name').fill(name);
  await page.locator('#save-confirm').click();
}

/** A routed pair of points from a link, in `language`. */
export async function routed(page: Page, language: Language = 'en-US') {
  await page.goto(twoPointLink(language));
  if (language === 'en-US') await setLanguage(page, 'en-US');
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await mapIdle(page);
}

/**
 * Opens Trip options, which folds into one line once a route shows (#303),
 * so its departure, speed and road choice can be changed.
 */
export async function openTripOptions(page: Page) {
  const options = page.locator('#trip-options');
  if ((await options.getAttribute('open')) === null)
    await options.locator('> summary').click();
}

/** Compares the track just imported with the roads, which only Calculate
 * route does. */
export async function compareTrack(page: Page) {
  await expect(page.locator('#download')).toBeEnabled();
  await page.locator('#calculate').click();
}
/** The app's four areas, in the main navigation (src/app/AppNav.tsx). */
export type AppArea =
  'plan' | 'saved' | 'account' | 'settings' | 'help' | 'changelog';
/**
 * Shows one of the app's areas from the main navigation, or from its More menu
 * where the bar has no room for it.
 */
export async function openArea(page: Page, area: AppArea) {
  await expect(page.locator('body')).toHaveAttribute('data-area', /./);
  // More does nothing before.
  await taken(page);
  const button = page.locator(`#nav-${area}`);
  if (!(await button.isVisible())) {
    await page.locator('#nav-more').click();
    await page.locator(`#more-${area}`).click();
  } else await button.click();
  await expect(page.locator(`#nav-${area}`)).toHaveAttribute(
    'aria-current',
    'page',
  );
}

/** The names of the controls a screen reader reaches, in the page's order. */
export async function reachedControls(page: Page): Promise<string[]> {
  const session = await page.context().newCDPSession(page);
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  await session.detach();
  const roles =
    /^(button|link|switch|textbox|searchbox|combobox|tab|checkbox|radio|slider)$/;
  return nodes
    .filter((node) => !node.ignored && roles.test(String(node.role?.value)))
    .map((node) => String(node.name?.value));
}

/** Opens More, if it is not open, as a finger does. */
export async function tapMore(page: Page) {
  const menu = page.locator('#more-menu');
  if (await menu.isHidden()) await page.locator('#nav-more').tap();
  await expect(menu).toBeVisible();
}

/**
 * Keeps every press and key that reaches the page's content or another place
 * of the main navigation, for `behindMore`.
 */
export const watchBehindMore = (page: Page) =>
  page.evaluate(() => {
    const seen: string[] = [];
    (window as unknown as { behindMore: string[] }).behindMore = seen;
    for (const type of ['pointerdown', 'touchstart', 'touchend', 'click'])
      document.addEventListener(type, (event) => {
        const target = event.target as Element;
        if (target.closest('main, #app-nav') && !target.closest('#nav-more'))
          seen.push(`${type} ${target.closest('[id]')?.id}`);
      });
    document.addEventListener('keydown', (event) => seen.push(event.key));
  });
export const behindMore = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { behindMore: string[] }).behindMore,
  );

/**
 * Chooses the interface language in Settings (#304), then goes back to the
 * area shown before.
 */
export async function setLanguage(page: Page, language: string) {
  const body = page.locator('body');
  await expect(body).toHaveAttribute('data-area', /./);
  const from = (await body.getAttribute('data-area')) as AppArea;
  if (from !== 'settings') await openArea(page, 'settings');
  // By its code, which every version of the site has (switch.ts).
  await page.locator('#language').selectOption(language);
  // Its words come apart: a reload before them would lose the choice.
  await expect(page.locator('html')).toHaveAttribute('lang', language);
  if (from !== 'settings') await openArea(page, from);
}

/**
 * Presses Full screen, Fit route or Lock editing, which upright phones keep
 * in the More map tools menu.
 */
export async function pressMapTool(
  page: Page,
  id: 'fullscreen' | 'fit' | 'lock',
) {
  const more = page.locator('#map-more');
  await expect(page.locator('#undo')).toBeAttached();
  if (await more.isVisible()) await more.click();
  await page.locator(`#${id}`).click();
}

type RouteTab = 'points' | 'itinerary' | 'weather-section' | 'elevation';
/**
 * Opens one of the route's tabs (#305); on wide screens Elevation is no tab
 * but the strip under the map, opened by its button.
 */
export async function openTab(page: Page, id: RouteTab) {
  const { width, height } = page.viewportSize()!;
  if (id === 'elevation' && width >= 760 && height > 500) {
    const strip = page.locator('#elevation');
    await expect(strip.locator('> summary')).toBeVisible();
    if ((await strip.getAttribute('open')) === null)
      await strip.locator('> summary').click();
    return;
  }
  await page.locator(`#tab-${id}`).click();
}

/** The address of MapLibre's file, as the page at `url` names it. */
export async function mapLibrary(request: APIRequestContext, url: string) {
  const html = await (await request.get(url)).text();
  return /data-map="([^ "]+)/.exec(html)?.[1] ?? '/assets/maplibre-gl-';
}

/** Waits until the app answers, once it has taken its page's HTML over. */
export const taken = (page: Page) =>
  expect(page.locator('html')).not.toHaveAttribute('data-first');

/** What the page's own errors, React's and the security policy's say. */
export function errorsOf(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    const text = message.text();
    // The answers of the closed network.
    if (message.type() === 'error' && !text.startsWith('Failed to load'))
      errors.push(text);
  });
  return errors;
}
/** Keeps a file of the app from the page until the function it returns is
 * called. */
export async function withoutFile(page: Page, file: string) {
  let come = () => {};
  const wait = new Promise<void>((resolve) => (come = resolve));
  await page.route(`**/assets/${file}`, async (route) => {
    await wait;
    await route.continue();
  });
  return come;
}
export const MAPLIBRE_FILE = 'app-maplibre-gl-*.js';
export const withoutReact = (page: Page) => withoutFile(page, 'app-main-*.js');

/**
 * The planner with a track imported from a file, `height` giving each
 * point's elevation from its longitude.
 */
export async function importTrack(
  page: Page,
  name: string,
  points: Coord[],
  height: (lon: number) => number = () => 0,
) {
  await page.goto(`${base}plan`);
  await taken(page);
  await mapReady(page);
  const trkpts = points
    .map(
      ([lat, lon]) =>
        `<trkpt lat="${lat.toFixed(7)}" lon="${lon.toFixed(7)}"><ele>${height(lon).toFixed(1)}</ele></trkpt>`,
    )
    .join('');
  await page.locator('#import').setInputFiles({
    name: `${name}.gpx`,
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(
      `<gpx><trk><name>${name}</name><trkseg>${trkpts}</trkseg></trk></gpx>`,
    ),
  });
  await expect(page.locator('#route-name')).toHaveValue(name);
}
/** Simulate route, beside the route's name (and Navigate on phones). */
export async function travelRoute(page: Page) {
  await page.locator('#travel-route').click();
}

/** Opens Saved at its routes. */
export async function openSavedRoutes(page: Page) {
  await openArea(page, 'saved');
  await page.locator('#saved-tab-routes').click();
}
/** Opens Saved at its favorite places. */
export async function openFavorites(page: Page) {
  await openArea(page, 'saved');
  await page.locator('#saved-tab-places').click();
}
/** Waits until Saved lists `routes` or `places`, shown or not. */
export async function expectSaved(
  page: Page,
  saved: { routes?: number; places?: number },
) {
  for (const [list, count] of [
    ['saved', saved.routes],
    ['favorite', saved.places],
  ] as const) {
    if (count === undefined) continue;
    const loading = list === 'saved' ? 'saved-loading' : 'favorites-loading';
    await expect(page.locator(`#${loading}`)).toHaveAttribute('hidden', '');
    await expect(page.locator(`#${list}-list .library-open`)).toHaveCount(
      count,
    );
  }
}

/**
 * How Chromium's accessibility tree marks `selector` for screen readers:
 * `polite` or `assertive` for a live region, which says its changes, and
 * `off` for anything that says nothing as it changes.
 */
async function liveness(page: Page, selector: string) {
  const session = await page.context().newCDPSession(page);
  try {
    const { root } = await session.send('DOM.getDocument', { depth: 0 });
    const { nodeId } = await session.send('DOM.querySelector', {
      nodeId: root.nodeId,
      selector,
    });
    const { nodes } = await session.send('Accessibility.getPartialAXTree', {
      nodeId,
      fetchRelatives: false,
    });
    const live = nodes[0]?.properties?.find(({ name }) => name === 'live');
    return String(live?.value.value ?? 'off');
  } finally {
    await session.detach();
  }
}

/** What a person can press or type into, for `controlsUnder`. */
const CONTROLS =
  'button, input, select, textarea, a[href], summary, label, [role="button"]';

/**
 * The geometry of `surface` (a sheet or dialog) and the page: its box, the
 * box of each control in it, and the scroll position and height of the page
 * and of every scroller in it, rounded to whole pixels. A snackbar that only
 * floats over them leaves it as it was.
 */
export function surfaceLayout(page: Page, surface: string) {
  return page.evaluate(
    ([surface, controls]) => {
      const root = document.querySelector<HTMLElement>(surface)!;
      const box = (element: Element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        return [left, top, width, height].map(Math.round).join(' ');
      };
      const scrollers = [
        document.scrollingElement!,
        root,
        ...root.querySelectorAll('*'),
      ].filter(
        (element) =>
          element === document.scrollingElement ||
          /auto|scroll/.test(getComputedStyle(element).overflowY),
      );
      return {
        surface: box(root),
        controls: [...root.querySelectorAll(controls)]
          .filter((element) => !element.closest('.snackbar'))
          .map(box),
        scroll: scrollers.map(
          (element) => `${element.scrollTop} ${element.scrollHeight}`,
        ),
      };
    },
    [surface, CONTROLS] as const,
  );
}

/**
 * The visible controls of `surface` that `bar` covers, by their text or
 * label, so a test can name what a snackbar hides.
 */
export function controlsUnder(page: Page, bar: string, surface: string) {
  return page.evaluate(
    ([bar, surface, controls]) => {
      const over = document.querySelector(bar)!.getBoundingClientRect();
      return [...document.querySelector(surface)!.querySelectorAll(controls)]
        .filter((element) => {
          if (element.closest('.snackbar')) return false;
          const box = element.getBoundingClientRect();
          return (
            box.width > 0 &&
            box.height > 0 &&
            box.left < over.right &&
            box.right > over.left &&
            box.top < over.bottom &&
            box.bottom > over.top
          );
        })
        .map(
          (element) =>
            element.getAttribute('aria-label') ??
            element.textContent.trim().slice(0, 40),
        );
    },
    [bar, surface, CONTROLS] as const,
  );
}

/**
 * Where a tap on the snackbar of `region` lands: its × takes it (`dismiss`),
 * and its words let it through to what is under them (`through`).
 */
export function snackbarTaps(page: Page, region: string) {
  return page.evaluate((region) => {
    const at = (element: Element) => {
      const box = element.getBoundingClientRect();
      return document.elementFromPoint(
        box.left + box.width / 2,
        box.top + box.height / 2,
      );
    };
    const bar = document.querySelector(`${region} .snackbar-bar`)!;
    const dismiss = bar.querySelector('.snackbar-dismiss')!;
    return {
      dismiss: dismiss.contains(at(dismiss)),
      through: !bar.contains(at(bar.querySelector('.snackbar-message')!)),
    };
  }, region);
}

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}
/** What a phone in landscape shows over the planner map. */
export const PLANNER_OVERLAYS = [
  '#sheet',
  '.planner header',
  '.map-top-right',
  '#map-note',
  '.map-notice',
  '.map-credits-toggle',
];
export const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
/**
 * The screens a snackbar is checked on: the smallest phone, an iPhone with
 * its notch and home bar as safe area, two more phone widths, and a desktop.
 */
export const SNACKBAR_SIZES = [
  { width: 320, height: 568, insets: NO_INSETS },
  { width: 360, height: 640, insets: NO_INSETS },
  { width: 390, height: 844, insets: { ...NO_INSETS, top: 47, bottom: 34 } },
  { width: 430, height: 932, insets: NO_INSETS },
  { width: 1440, height: 900, insets: NO_INSETS },
];

/** `selector` stays within the screen's width, its text unclipped. */
export const fitsWidth = (page: Page, selector: string) =>
  page.locator(selector).evaluate((e) => ({
    inside: e.getBoundingClientRect().right <= innerWidth + 0.5,
    whole:
      e.scrollWidth <= e.clientWidth + 1 &&
      e.scrollHeight <= e.clientHeight + 1,
    page: document.documentElement.scrollWidth <= innerWidth,
  }));
/** Sets the screen's safe area, as `env(safe-area-inset-*)` reads it. */
export async function safeArea(page: Page) {
  const session = await page.context().newCDPSession(page);
  return {
    set: (insets: Insets) =>
      session.send('Emulation.setSafeAreaInsetsOverride', { insets }),
  };
}

/**
 * Where the snackbar of `region` is: at the top below the safe area (with
 * the `--safe-top` the page resolves, the height of `.top-edge`), centered
 * on the screen, and clear of `surface` (a sheet or menu).
 */
export function snackbarPlace(page: Page, region: string, surface: string) {
  return page.evaluate(
    ([region, surface]) => {
      const box = document
        .querySelector(`${region} .snackbar-bar`)!
        .getBoundingClientRect();
      const around = document.querySelector(surface)!.getBoundingClientRect();
      const safeTop =
        document.querySelector('.top-edge')?.getBoundingClientRect().height ??
        0;
      return {
        belowSafeArea: box.top >= safeTop + 8 - 0.5,
        centered: Math.abs(box.left + box.width / 2 - innerWidth / 2) <= 1,
        clear:
          box.bottom <= around.top ||
          box.top >= around.bottom ||
          box.right <= around.left ||
          box.left >= around.right,
      };
    },
    [region, surface] as const,
  );
}

/**
 * What the snackbar of `region` shows (`bars`) and what its live region says
 * (`said`): none and nothing once it has left.
 */
export function snackbarShown(page: Page, region: string) {
  return page.evaluate(
    (region) => ({
      bars: document.querySelectorAll(`${region} .snackbar-bar`).length,
      said: document.querySelector(`${region} [role="status"]`)!.textContent,
    }),
    region,
  );
}
export const SNACKBAR_GONE = { bars: 0, said: '' };

/** Words the snackbar's live region was given (`hearSnackbar`). */
interface Heard {
  text: string;
  /** The dialog the region was in then, by its id, or `page`. */
  where: string;
  /** Milliseconds since a dialog last closed, or since the region was put
   * there if that was later, whatever the page did right after. */
  settled: number;
}
/**
 * Keeps, from now on, every text the snackbar's live region is given, also one
 * taken away before it could be heard (`heard`).
 */
export const hearSnackbar = (page: Page) =>
  page.evaluate(() => {
    const heard: Heard[] = [];
    Object.assign(window, { heard });
    let since = -Infinity;
    const LIVE = '#snackbar [role="status"]';
    // When the page's own code closed a dialog or moved the region: the
    // observer hears of it only once all that code has run.
    let moved: number | undefined;
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with this
    const { append } = Element.prototype;
    Element.prototype.append = function (...nodes) {
      append.apply(this, nodes);
      const live = document.querySelector(LIVE);
      if (nodes.some((node) => node instanceof Node && node.contains(live)))
        moved = performance.now();
    };
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with this
    const { close } = HTMLDialogElement.prototype;
    HTMLDialogElement.prototype.close = function (value) {
      const { open } = this;
      close.call(this, value);
      if (open) moved = performance.now();
    };
    new MutationObserver((records) => {
      const live = document.querySelector(LIVE);
      let given = false;
      for (const { type, target, addedNodes } of records) {
        if (
          (type === 'attributes' && !(target as HTMLDialogElement).open) ||
          [...addedNodes].some((node) => node.contains(live))
        )
          since = moved ?? performance.now();
        else given ||= !!live?.contains(target);
      }
      moved = undefined;
      if (!given || !live?.textContent) return;
      heard.push({
        text: live.textContent,
        where: live.closest('dialog')?.id ?? 'page',
        settled: performance.now() - since,
      });
    }).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: ['open'],
    });
  });
/** What `hearSnackbar` kept so far of `words`, or all of it. */
export const heard = (page: Page, words?: string) =>
  page.evaluate(
    (words) =>
      (window as unknown as { heard: Heard[] }).heard.filter(
        ({ text }) => words === undefined || text === words,
      ),
    words,
  );

/**
 * How a screen reader meets the snackbar of `region`: its live region says
 * the words alone, the words on the bar are not said twice, and its ×, out
 * of the live region, is a button named `dismiss`.
 */
export async function snackbarSpeech(
  page: Page,
  region: string,
  dismiss: string,
) {
  // The first words of a page come once its region is known.
  await expect(page.locator(`${region} [role="status"]`)).not.toBeEmpty();
  return {
    words: await liveness(page, `${region} [role="status"]`),
    said: await page.locator(`${region} [role="status"]`).textContent(),
    shownWords: await page
      .locator(`${region} .snackbar-message`)
      .getAttribute('aria-hidden'),
    dismiss: await liveness(page, `${region} .snackbar-dismiss`),
    named: await page
      .locator(region)
      .getByRole('button', { name: dismiss, exact: true })
      .count(),
  };
}

/** Words a live region of the page was given (`hearPage`). */
interface Said {
  text: string;
  /** The region was there, and could be heard, before its words came: a
   * screen reader may miss those of one that comes with them. */
  known: boolean;
}
/**
 * Keeps, from now on, what the page's live regions are given while a screen
 * reader can reach them: rendered, neither inert nor hidden from it, not
 * `off`, and not busy, which holds the words back until it ends (`said`).
 */
export const hearPage = (page: Page) =>
  page.evaluate(() => {
    const said: Said[] = [];
    Object.assign(window, { said });
    let regions = new Map<Element, string>();
    const listen = (first: boolean) => {
      const now = new Map<Element, string>();
      for (const region of document.querySelectorAll(
        '[role="status"], [role="alert"], [aria-live]',
      )) {
        if (
          region.closest('[inert], [aria-hidden="true"]') ||
          !region.checkVisibility({ visibilityProperty: true })
        )
          continue;
        const before = regions.get(region);
        // Spaces as `toHaveText` takes them, those that do not break included.
        const text = region.textContent.replace(/\s+/g, ' ').trim();
        if (region.getAttribute('aria-busy') === 'true') {
          now.set(region, before ?? '');
          continue;
        }
        now.set(region, text);
        if (
          !first &&
          text &&
          text !== before &&
          region.getAttribute('aria-live') !== 'off'
        )
          said.push({ text, known: before !== undefined });
      }
      regions = now;
    };
    listen(true);
    // Once the changes of a moment are all made, their translation included,
    // and also while the page's clock is paused.
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => listen(false);
    new MutationObserver(() => port2.postMessage(null)).observe(document, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
  });
/** What `hearPage` kept so far, in order. */
export const said = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { said: Said[] }).said.map(({ text }) => text),
  );
/** Expects `words` to be heard once, in a region that was there before them,
 * and not again in the next moment. */
export async function heardOnce(page: Page, words: string) {
  const times = () =>
    page.evaluate(
      (words) =>
        (window as unknown as { said: Said[] }).said.filter(
          ({ text }) => text === words,
        ),
      words,
    );
  await expect
    .poll(times, { timeout: 15000 })
    .toEqual([{ text: words, known: true }]);
  // Real time, for a second telling to come.
  await page.waitForTimeout(300);
  expect(await times()).toHaveLength(1);
}

/**
 * An on-screen keyboard, as iOS and Chrome show it: the visual viewport gets
 * shorter by its height, the page itself does not. Chromium has none to show,
 * so the viewport's height is replaced.
 */
export async function onScreenKeyboard(page: Page) {
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    const full = (): number =>
      Reflect.get(VisualViewport.prototype, 'height', viewport);
    const keyboard = { height: 0 };
    Object.assign(window, { keyboard });
    Object.defineProperty(viewport, 'height', {
      get: () => full() - keyboard.height,
    });
  });
  return (height: number) =>
    page.evaluate((height) => {
      (window as unknown as { keyboard: { height: number } }).keyboard.height =
        height;
      window.visualViewport!.dispatchEvent(new Event('resize'));
    }, height);
}

/** One finger dragged from `from` to `to`, as a touch screen sends it. */
export async function swipe(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  const session = await page.context().newCDPSession(page);
  const send = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    touchPoints: { x: number; y: number }[],
  ) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  await send('touchStart', [from]);
  const steps = 10;
  for (let i = 1; i <= steps; i++)
    await send('touchMove', [
      {
        x: from.x + ((to.x - from.x) * i) / steps,
        y: from.y + ((to.y - from.y) * i) / steps,
      },
    ]);
  await send('touchEnd', []);
  await session.detach();
}
