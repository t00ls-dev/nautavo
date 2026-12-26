import {
  expect,
  type BrowserContext,
  type Locator,
  type Page,
} from '@playwright/test';
import type { Coord } from '../src/core';

/** 256 px tiles: Terrarium sea level for terrain, a green field for imagery. */
const TERRAIN_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAIAAADTED8xAAAB+0lEQVR42u3TQQkAAAjAwEU3un8reHAJBmsK3pIAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgAJMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAyAASTAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADADHAnGpB4FDLHHvAAAAAElFTkSuQmCC';
const IMAGERY_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAIAAADTED8xAAACAElEQVR42u3TMQ0AAAgEsRfGjBz8j8xooEkVXHKpaXgrEmAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAOogAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAAMAAYAAwABgADgAHAAGAADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAANgABUwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADAAGAAOAAcAAYAAwABgADIABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA4ABwABgADAAGAAMAAYAA8C1RXcOEeTrLbsAAAAASUVORK5CYII=';
/** OpenFreeMap's style reduced to its two kinds of layers, on empty tiles. */
export const BASEMAP_STYLE = {
  version: 8,
  sources: {
    openmaptiles: {
      type: 'vector',
      tiles: ['https://tiles.openfreemap.org/planet/{z}/{x}/{y}.pbf'],
      maxzoom: 14,
    },
  },
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': '#e3ecea' },
    },
    {
      id: 'road_minor',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'transportation',
    },
    {
      id: 'label_city',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'place',
      layout: { 'text-field': ['get', 'name:en'] },
    },
  ],
};

/**
 * Serves the base map without the network: the style, empty vector tiles and
 * plain imagery and terrain tiles. Register after any catch-all route.
 */
export async function mockBasemap(target: Page | BrowserContext) {
  await target.route('https://tiles.openfreemap.org/**', (route) =>
    route.request().url().includes('/styles/')
      ? route.fulfill({ json: BASEMAP_STYLE })
      : route.fulfill({ status: 204 }),
  );
  await target.route('https://tiles.maps.eox.at/**', (route) =>
    route.fulfill({
      contentType: 'image/png',
      body: Buffer.from(IMAGERY_PNG, 'base64'),
    }),
  );
  // Terrain through the site's proxy, and on S3 for its fallback.
  for (const tiles of [TERRAIN_TILES, TERRAIN_S3])
    await target.route(tiles, (route) =>
      route.fulfill({
        contentType: 'image/png',
        body: Buffer.from(TERRAIN_PNG, 'base64'),
      }),
    );
}
/** The terrain tiles through the site's proxy, and directly on S3. */
export const TERRAIN_TILES = '**/api/terrain/**';
export const TERRAIN_S3 = 'https://s3.amazonaws.com/elevation-tiles-prod/**';
export async function holdMap(page: Page, x = 205, y = 245) {
  await mapReady(page);
  const box = (await page.locator('#map').boundingBox())!;
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: box.x + x, y: box.y + y }],
  });
  await page.waitForTimeout(550);
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
  await session.detach();
}

/** Waits for the planner map, which loads after the first painted frame. */
export async function mapReady(page: Page) {
  await page.locator('#map canvas.maplibregl-canvas').waitFor();
  await page.waitForFunction(() =>
    (
      window as unknown as {
        plannerMap?: { gl(): { loaded(): boolean } | null };
      }
    ).plannerMap
      ?.gl()
      ?.loaded(),
  );
}
/** The planner map's canvas: the map's keyboard focus target. */
export const mapCanvas = (page: Page) =>
  page.locator('#map canvas.maplibregl-canvas');
/** Waits until the planner map has stopped moving or zooming. */
export async function mapIdle(page: Page) {
  await page.waitForFunction(() => {
    const gl = (
      window as unknown as {
        plannerMap?: { gl(): { isMoving(): boolean } | null };
      }
    ).plannerMap?.gl();
    return !!gl && !gl.isMoving();
  });
}
/** Turns the planner map to `degrees` from north, which shows the compass. */
export async function turnMap(page: Page, degrees: number) {
  await mapReady(page);
  await page.evaluate((d) => {
    (
      window as unknown as {
        plannerMap: { gl(): { setBearing(b: number): void } };
      }
    ).plannerMap
      .gl()
      .setBearing(d);
  }, degrees);
}
/**
 * A mouse drag on the planner map that pans it, `by` page pixels from a start
 * near `near` (map pixels). The canvas itself is under both ends (no marker,
 * sheet or control: MapLibre ends a drag released over a control only at the
 * next move), and the start is at least `margin` px from the route line, so
 * the line's handle (#285), shown within a few pixels of the line under the
 * mouse, cannot take the press.
 */
export async function panMap(
  page: Page,
  near: { x: number; y: number },
  by = { x: -60, y: -50 },
  margin = 40,
) {
  const from = await page.evaluate(
    ([near, by, margin]) => {
      const gl = (
        window as unknown as {
          plannerMap: {
            gl(): {
              getCanvas(): HTMLCanvasElement;
              getSource(id: string):
                | {
                    serialize(): {
                      data: {
                        features: {
                          geometry: {
                            type: string;
                            coordinates: number[][] | number[][][];
                          };
                        }[];
                      };
                    };
                  }
                | undefined;
              project(c: [number, number]): { x: number; y: number };
            } | null;
          };
        }
      ).plannerMap.gl()!;
      const canvas = gl.getCanvas();
      const rect = canvas.getBoundingClientRect();
      const lines = (gl.getSource('rg-route')?.serialize().data.features ?? [])
        .flatMap((f) =>
          f.geometry.type === 'MultiLineString'
            ? (f.geometry.coordinates as number[][][])
            : [f.geometry.coordinates as number[][]],
        )
        .map((line) => line.map(([lon, lat]) => gl.project([lon, lat])));
      const toLine = (x: number, y: number) => {
        let best = Infinity;
        for (const line of lines)
          for (let i = 1; i < line.length; i++) {
            const a = line[i - 1],
              b = line[i];
            const dx = b.x - a.x,
              dy = b.y - a.y;
            const t = Math.max(
              0,
              Math.min(
                1,
                ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1),
              ),
            );
            best = Math.min(
              best,
              Math.hypot(x - a.x - t * dx, y - a.y - t * dy),
            );
          }
        return best;
      };
      const onCanvas = (x: number, y: number) =>
        document.elementFromPoint(rect.left + x, rect.top + y) === canvas;
      let found: { x: number; y: number; d: number } | null = null;
      for (let y = 0; y < rect.height; y += 10)
        for (let x = 0; x < rect.width; x += 10) {
          if (!onCanvas(x, y) || !onCanvas(x + by.x, y + by.y)) continue;
          if (toLine(x, y) < margin) continue;
          const d = Math.hypot(x - near.x, y - near.y);
          if (!found || d < found.d) found = { x, y, d };
        }
      return found && { x: rect.left + found.x, y: rect.top + found.y };
    },
    [near, by, margin] as const,
  );
  if (!from) throw new Error('No place on the map to pan from');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + by.x, from.y + by.y, { steps: 5 });
  await page.mouse.up();
}

/**
 * Properties of the features an overlay of the planner map draws (its
 * GeoJSON source): `rg-route`, `rg-coloring`, `rg-marks`, `rg-surface` or
 * `rg-climb`. Empty before the map exists.
 */
export function overlayFeatures(
  page: Page,
  source: string,
): Promise<Record<string, unknown>[]> {
  return page.evaluate((id) => {
    const gl = (
      window as unknown as {
        plannerMap: {
          gl(): {
            getSource(id: string):
              | {
                  serialize(): {
                    data: { features: { properties: object }[] };
                  };
                }
              | undefined;
          } | null;
        };
      }
    ).plannerMap.gl();
    const data = gl?.getSource(id)?.serialize().data;
    return (data?.features ?? []).map(
      (f) => f.properties as Record<string, unknown>,
    );
  }, source);
}
/**
 * The lines an overlay of the planner map draws, with their properties and
 * points as `[latitude, longitude]`.
 */
export function overlayLines(
  page: Page,
  source: string,
): Promise<
  { properties: Record<string, unknown>; coords: [number, number][] }[]
> {
  return page.evaluate((id) => {
    const gl = (
      window as unknown as {
        plannerMap: {
          gl(): {
            getSource(id: string):
              | {
                  serialize(): {
                    data: {
                      features: {
                        properties: Record<string, unknown>;
                        geometry: { type: string; coordinates: unknown };
                      }[];
                    };
                  };
                }
              | undefined;
          } | null;
        };
      }
    ).plannerMap.gl();
    return (gl?.getSource(id)?.serialize().data.features ?? [])
      .filter((f) => f.geometry.type === 'LineString')
      .map((f) => ({
        properties: f.properties,
        coords: (f.geometry.coordinates as [number, number][]).map(
          ([lon, lat]): [number, number] => [lat, lon],
        ),
      }));
  }, source);
}
/** Kinds of route coloring drawn on the planner map. */
export async function coloringKinds(page: Page): Promise<string[]> {
  return (await overlayFeatures(page, 'rg-coloring')).map((f) =>
    String(f.kind),
  );
}
/** Number of lines an overlay draws (a highlighted stretch, the coloring). */
export async function overlayCount(page: Page, source: string) {
  return (await overlayFeatures(page, source)).length;
}
/**
 * Distance in pixels between the center of a map marker and where the
 * planner map draws a coordinate (`[latitude, longitude]`).
 */
export function markerOffset(
  marker: Locator,
  coord: readonly [number, number],
): Promise<number> {
  return marker.evaluate((element, coord) => {
    const point = (
      window as unknown as {
        plannerMap: {
          project(c: readonly [number, number]): { x: number; y: number };
        };
      }
    ).plannerMap.project(coord);
    const origin = document.querySelector('#map')!.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    return Math.hypot(
      box.left + box.width / 2 - origin.left - point.x,
      box.top + box.height / 2 - origin.top - point.y,
    );
  }, coord);
}
/** Web Mercator, as the map draws a coordinate, with the world 1 wide. */
const mercator = ([lat, lon]: Coord) => ({
  x: lon / 360,
  y: -Math.asinh(Math.tan((lat * Math.PI) / 180)) / (2 * Math.PI),
});
/**
 * Which of `coords` the planner map draws in the route's color, as seen on
 * the screen alone, so it holds on a production build too. The first and last
 * markers, whose tips stand on the coordinates `ends`, give the map's place
 * and scale, north up. Those off the map or under something else are left
 * out: `seen` counts the others and `drawn` those with the line on them.
 */
export async function routeLineAt(
  page: Page,
  coords: Coord[],
  ends: readonly [Coord, Coord],
): Promise<{ seen: number; drawn: number }> {
  const tips = await page.locator('.route-marker').evaluateAll((markers) =>
    [markers[0], markers.at(-1)!].map((marker) => {
      const box = marker.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.bottom - 2 };
    }),
  );
  const [a, b] = ends.map(mercator);
  const scale =
    Math.hypot(tips[1].x - tips[0].x, tips[1].y - tips[0].y) /
    Math.hypot(b.x - a.x, b.y - a.y);
  const pixels = coords.map(mercator).map(({ x, y }) => ({
    x: Math.round(tips[0].x + (x - a.x) * scale),
    y: Math.round(tips[0].y + (y - a.y) * scale),
  }));
  const shot = await page.screenshot({ scale: 'css' });
  return page.evaluate(
    async ([png, pixels]) => {
      // Built from the bytes: the page's policy refuses fetching data: URLs.
      const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
      const image = await createImageBitmap(
        new Blob([bytes], { type: 'image/png' }),
      );
      const context = new OffscreenCanvas(image.width, image.height).getContext(
        '2d',
      )!;
      context.drawImage(image, 0, 0);
      const canvas = document.querySelector('#map canvas.maplibregl-canvas');
      // The Standard map's route line, #12796e.
      const line = [0x12, 0x79, 0x6e];
      const near = 3;
      let seen = 0,
        drawn = 0;
      for (const { x, y } of pixels) {
        if (document.elementFromPoint(x, y) !== canvas) continue;
        seen++;
        const { data } = context.getImageData(
          x - near,
          y - near,
          2 * near + 1,
          2 * near + 1,
        );
        for (let i = 0; i < data.length; i += 4)
          if (line.every((value, k) => Math.abs(data[i + k] - value) < 12)) {
            drawn++;
            break;
          }
      }
      return { seen, drawn };
    },
    [shot.toString('base64'), pixels] as const,
  );
}
/**
 * Closes the route panel on a phone and waits until the fitted route is
 * framed again in the map it uncovers, so the map then stays put.
 */
export async function closePanel(page: Page) {
  const marker = page.locator('.route-marker').first();
  const before = (await marker.boundingBox())!.y;
  await page.locator('#panel-toggle').click();
  await expect
    .poll(async () => (await marker.boundingBox())!.y)
    .not.toBe(before);
  await mapIdle(page);
}

/**
 * One-finger touches through the browser's own touch events, each stamped
 * with the script's time, not the moment a busy renderer accepts it:
 * MapLibre and the app time taps by the event's timeStamp, and under load
 * the real gaps outgrew the 500 ms double tap (#272). The clock follows the
 * script's pauses and catches up with real time at each gesture, so it
 * never runs ahead of it.
 */
export async function scriptedTouches(page: Page) {
  const session = await page.context().newCDPSession(page);
  let clock = 0;
  const gesture = () => {
    clock = Math.max(clock, Date.now() / 1000);
  };
  const pause = async (ms: number) => {
    clock += ms / 1000;
    await page.waitForTimeout(ms);
  };
  const touch = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    x: number,
    y: number,
  ) => {
    clock += 0.001;
    return session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
      timestamp: clock,
    });
  };
  /** A quick double tap at one point, as MapLibre counts it. */
  const doubleTap = async (x: number, y: number) => {
    gesture();
    await touch('touchStart', x, y);
    await touch('touchEnd', x, y);
    await pause(80);
    await touch('touchStart', x, y);
    await touch('touchEnd', x, y);
  };
  return { session, gesture, pause, touch, doubleTap };
}

/** Chooses a route coloring in Layers and analyses: the request's explicit choice. */
export async function chooseColoring(page: Page, id: string) {
  await page.locator('#layers-toggle').click();
  await page.locator(`[data-coloring="${id}"]`).click();
  await page.keyboard.press('Escape');
}
/** The grays of the way travelled on the navigation map, far and close up. */
export const TRAVELLED = {
  far: [0xa9, 0xb4, 0xbd],
  near: [0x87, 0x95, 0xa1],
} as const;
export interface Band {
  color: 'gray' | 'green';
  /** Its center, px below (or, across the screen, right of) the point asked. */
  at: number;
  width: number;
}
/**
 * The bands navigation draws across a road at a point of the screen, in
 * order: `gray` the way travelled, `green` the way ahead. The strip read, 1
 * px wide and `reach` px to each side, runs down the screen (a road going
 * across it) or, with `along: 'x'`, across it. Each pixel is told apart into
 * its shares of both colors over the ground at the strip's start, so an edge
 * between pixels counts for the part it covers.
 */
export async function roadBands(
  page: Page,
  x: number,
  y: number,
  {
    gray = TRAVELLED.near,
    reach = 14,
    along = 'y',
  }: { gray?: readonly number[]; reach?: number; along?: 'x' | 'y' } = {},
): Promise<Band[]> {
  const down = along === 'y';
  const left = Math.floor(down ? x : x - reach),
    top = Math.floor(down ? y - reach : y),
    length = 2 * reach + 1;
  const shot = await page.screenshot({
    clip: {
      x: left,
      y: top,
      width: down ? 1 : length,
      height: down ? length : 1,
    },
  });
  return page.evaluate(
    async ([png, gray, length, start, down]) => {
      // Built from the bytes: the page's policy refuses fetching data: URLs.
      const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
      const image = await createImageBitmap(
        new Blob([bytes], { type: 'image/png' }),
      );
      const context = new OffscreenCanvas(image.width, image.height).getContext(
        '2d',
      )!;
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      const count = down ? image.height : image.width,
        step = length / count,
        aside = Math.floor((down ? image.width : image.height) / 2);
      const color = (i: number) => {
        const k = (down ? i * image.width + aside : aside * count + i) * 4;
        return [data[k], data[k + 1], data[k + 2]];
      };
      const ground = color(0);
      const from = (c: readonly number[]) => c.map((v, i) => v - ground[i]);
      const dot = (a: number[], b: number[]) =>
        a.reduce((sum, v, i) => sum + v * b[i], 0);
      // The route's green, #12796e.
      const u = from([0x12, 0x79, 0x6e]),
        v = from(gray);
      const uu = dot(u, u),
        vv = dot(v, v),
        uv = dot(u, v);
      const bands: { color: 'gray' | 'green'; at: number; width: number }[] =
        [];
      for (const name of ['green', 'gray'] as const) {
        let sum = 0,
          moment = 0;
        const close = () => {
          // Less than half a pixel is the edge of something else.
          if (sum * step > 0.5)
            bands.push({ color: name, at: moment / sum, width: sum * step });
          sum = moment = 0;
        };
        for (let i = 0; i < count; i++) {
          const c = from(color(i));
          const [a, b, c1, c2] =
            name === 'green'
              ? [dot(c, u), dot(c, v), vv, uv]
              : [dot(c, v), dot(c, u), uu, uv];
          const share = Math.min(1, (a * c1 - b * c2) / (uu * vv - uv * uv));
          if (share > 0.2) {
            sum += share;
            moment += share * (start + (i + 0.5) * step);
          } else close();
        }
        close();
      }
      return bands.sort((a, b) => a.at - b.at);
    },
    [
      shot.toString('base64'),
      gray,
      length,
      down ? top - y : left - x,
      down,
    ] as const,
  );
}
/** The colors of bands, in order. */
export const colors = (bands: Band[]) => bands.map(({ color }) => color);
/** The middle of all the bands together, px from the point asked. */
export const middle = (bands: Band[]) => {
  const [first, last] = [bands[0], bands.at(-1)!];
  return (first.at - first.width / 2 + last.at + last.width / 2) / 2;
};
