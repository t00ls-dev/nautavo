import type { Page } from '@playwright/test';
import type { Language } from '../src/languages';
import { defaults, encodeState, type Coord } from '../src/core';
import {
  base,
  closeNetwork,
  FRAME,
  pauseClock,
  routeReady,
  stepFrame,
  traceOf,
} from './app-helpers';
import { mapIdle, mapReady } from './map-helpers';
import { weatherResponse } from './weather-fixture';

/** A route that fills its map, for what checks that nothing there hides
 * something else (map-framing.spec.ts and map-collisions.spec.ts). */
export interface BusyMap {
  width: number;
  height: number;
  language?: Language;
  points?: Coord[];
  names?: string[];
  /** The road, instead of straight lines through the points. */
  road?: Coord[];
  /** Whether there is a toll at a place of the road, for the crossings. */
  toll?: (at: Coord) => boolean;
  /** Meters above the sea at a place. */
  altitude?: (at: Coord) => number;
}
/** Station, viewpoint, lake and lighthouse: a climb, a descent and the coast. */
export const HILL_ROUTE: Coord[] = [
  [-22.93, -43.24],
  [-22.95, -43.21],
  [-22.94, -43.185],
  [-22.9675, -43.165],
];
const NAMES = ['Station', 'Viewpoint', 'Lake', 'Lighthouse'];
/** 20 m at the start, 400 m at the second point, then down to the sea. */
const hillHeight = ([, lon]: Coord) =>
  lon < -43.21
    ? 20 + ((lon + 43.24) / 0.03) * 380
    : Math.max(2, 400 - ((lon + 43.21) / 0.045) * 398);

/** Opens it in Plan, with its line, its forecast and every service mocked. */
export async function openBusyMap(page: Page, busy: BusyMap) {
  const { width, height, language = 'en-US', points = HILL_ROUTE } = busy;
  await page.setViewportSize({ width, height });
  await page.clock.setFixedTime(new Date('2026-11-07T10:00:00Z'));
  await closeNetwork(page, busy.road ? { road: busy.road } : {});
  await page.route('**/v1/forecast?**', (r) =>
    r.fulfill({ json: weatherResponse(new URL(r.request().url())) }),
  );
  await page.route('**/v1/elevation?**', (r) => {
    const query = new URL(r.request().url()).searchParams;
    const [lats, lons] = ['latitude', 'longitude'].map((key) =>
      query.get(key)!.split(',').map(Number),
    );
    return r.fulfill({
      json: {
        elevation: lats.map((lat, i) =>
          Math.round((busy.altitude ?? hillHeight)([lat, lons[i]])),
        ),
      },
    });
  });
  await page.route('**/trace_attributes', (r) =>
    r.fulfill({
      json: traceOf(r.request().postData()!, (_, to) => ({
        end_node: { type: busy.toll?.(to) ? 'toll_booth' : 'gate' },
      })),
    }),
  );
  const state = defaults();
  state.points = points.map((coord, i) => ({
    name: busy.names?.[i] ?? NAMES[i] ?? `Stop ${i}`,
    coord,
  }));
  await page.goto(`${base}plan?lang=${language}${encodeState(state)}`);
  await routeReady(page);
  await mapReady(page);
  await page
    .locator('.weather-marker')
    .first()
    .waitFor({ state: 'attached', timeout: 15000 });
  await mapIdle(page);
}

/** Moves the map at once so a place is at a point of it, map pixels. */
export async function putAt(page: Page, coord: Coord, x: number, y: number) {
  await page.evaluate(
    ([[lat, lon], x, y]) => {
      const gl = (
        window as unknown as {
          plannerMap: {
            gl(): {
              project(c: [number, number]): { x: number; y: number };
              panBy(by: [number, number], options: object): void;
            };
          };
        }
      ).plannerMap.gl();
      const at = gl.project([lon, lat]);
      gl.panBy([at.x - x, at.y - y], { animate: false });
    },
    [coord, x, y] as const,
  );
  await mapIdle(page);
}

/** Changes the planner map's camera at once. */
export async function camera(
  page: Page,
  to: { center?: [number, number]; zoom?: number; bearing?: number },
) {
  await page.evaluate(
    (to) =>
      (
        window as unknown as {
          plannerMap: { gl(): { jumpTo(to: object): void } };
        }
      ).plannerMap
        .gl()
        .jumpTo(to),
    to,
  );
  await mapIdle(page);
}

/** What stands over the map, each control of a corner by itself. */
export const OVER_MAP = [
  '#sheet',
  '.brand',
  '#map-note',
  '.elevation-strip #elevation:not([open])',
  '.map-tool-group',
  '#map-more',
  '#compass',
  '.map-zoom',
  '.map-credits',
];

/**
 * What marks the route on the map and hides another mark, by the pixels each
 * draws: the pins' numbers, the forecasts with their winds and counts, the
 * heights, the crossings and what tells a place asked about. For a movement,
 * `watchMarks` reads the same on every frame.
 */
function marksInPage() {
  /** Each kind, and px of its edge that others may touch. */
  const KINDS: [string, number][] = [
    ['.route-marker:not(.grouped) b', 0],
    ['.route-group b', 3],
    ['.weather-marker-symbol', 2],
    ['.weather-marker-wind', 2],
    ['.weather-marker-count:not([hidden])', 2],
    ['.map-extreme', 1],
    ['.route-mark-icon', 2],
    ['.route-mark-count', 2],
  ];
  const read = () => {
    const map = document.querySelector('#map')!.getBoundingClientRect();
    const over = [...document.querySelectorAll('#sheet, #elevation')]
      .filter((e) => e.checkVisibility())
      .map((e) => e.getBoundingClientRect());
    const marks = KINDS.flatMap(([kind, edge]) =>
      [...document.querySelectorAll(`#map ${kind}`)]
        .filter((e) => e.checkVisibility({ visibilityProperty: true }))
        .map((e) => {
          const r = e.getBoundingClientRect();
          return {
            marker: e.closest('.maplibregl-marker'),
            name: `${kind} ${e.textContent}`.trim(),
            left: r.left + edge,
            top: r.top + edge,
            right: r.right - edge,
            bottom: r.bottom - edge,
          };
        })
        .filter(
          (r) =>
            r.right > map.left &&
            r.left < map.right &&
            r.bottom > map.top &&
            r.top < map.bottom &&
            // Not wholly under a panel, where nothing is in its way.
            !over.some(
              (o) =>
                r.left >= o.left &&
                r.right <= o.right &&
                r.top >= o.top &&
                r.bottom <= o.bottom,
            ),
        ),
    );
    return marks.flatMap((a, i) =>
      marks
        .slice(i + 1)
        .filter(
          (b) =>
            a.marker !== b.marker &&
            a.left < b.right &&
            b.left < a.right &&
            a.top < b.bottom &&
            b.top < a.bottom,
        )
        .map((b) => `${a.name} and ${b.name}`),
    );
  };
  (window as unknown as { hiddenMarks: () => string[] }).hiddenMarks = read;
}
export async function hiddenMarks(page: Page): Promise<string[]> {
  await page.evaluate(marksInPage);
  return page.evaluate(() =>
    (window as unknown as { hiddenMarks: () => string[] }).hiddenMarks(),
  );
}
/**
 * Moves the camera over a while: what hid another mark on each frame, as
 * painted, and which pins it had. The page's clock stops and moves only from
 * one frame to the next (`stepFrame`), so every machine shows the same frames,
 * and none takes time of the page: the marks are placed on each of them, as on
 * a machine that keeps up (`FRAME` in src/map-arranger.ts).
 */
export async function watchMarks(
  page: Page,
  to: { zoom?: number; bearing?: number },
  duration = 1500,
) {
  await pauseClock(page);
  // The movement starts with a frame, not at any moment of one.
  await page.clock.runFor(
    await page.evaluate((frame) => frame - (performance.now() % frame), FRAME),
  );
  await mapIdle(page);
  await page.evaluate(marksInPage);
  await page.evaluate(
    ([to, duration]) =>
      (
        window as unknown as {
          plannerMap: { gl(): { easeTo(to: object): void } };
        }
      ).plannerMap
        .gl()
        .easeTo({ ...to, duration, essential: true }),
    [to, duration] as const,
  );
  const hidden: string[][] = [],
    pins: string[] = [];
  for (let moving = true; moving;) {
    await stepFrame(page);
    const now = await page.evaluate(() => {
      const { plannerMap, hiddenMarks } = window as unknown as {
        plannerMap: { gl(): { isMoving(): boolean } };
        hiddenMarks: () => string[];
      };
      return {
        hidden: hiddenMarks(),
        pins: [...document.querySelectorAll('.route-group b')]
          .map((e) => e.textContent)
          .join(),
        moving: plannerMap.gl().isMoving(),
      };
    });
    hidden.push(now.hidden);
    if (pins.at(-1) !== now.pins) pins.push(now.pins);
    moving = now.moving;
  }
  return { hidden, pins };
}
