import type { Page } from '@playwright/test';
import { defaults, encodeState, type Coord } from '../src/core';
import { base, closeNetwork, routeReady } from './app-helpers';
import { mapIdle, mapReady } from './map-helpers';
import { weatherResponse } from './weather-fixture';

/** A route that fills its map, for what checks that nothing there hides
 * something else (map-framing.spec.ts). */
export interface BusyMap {
  width: number;
  height: number;
  language?: 'en' | 'pt';
  points?: Coord[];
  names?: string[];
  /** The road, instead of straight lines through the points. */
  road?: Coord[];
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
  const { width, height, language = 'en', points = HILL_ROUTE } = busy;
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
