import { expect, test, type Page } from '@playwright/test';
import { mapIdle, mapReady, mockBasemap, overlayLines } from './map-helpers';
import { base, mockRegion, taken } from './app-helpers';

// The planner map's direction arrows where a route comes near itself (#467):
// a one-way zigzag, a tight one-way bend whose legs run a few meters apart,
// a road taken back the same way, a return a few meters off it and a road
// that divides and joins again, at zooms 9, 12 and 15 on a phone.

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://**/*', (route) => route.fulfill({ status: 204 }));
  await mockBasemap(page);
  await mockRegion(page);
});

/** Degrees of latitude in `m` meters. */
const north = (m: number) => m * 0.0000089932;
/** Points every 0.001° of longitude (about 111 m) from `from` to `to`. */
const run = (
  from: number,
  to: number,
  lat: (lon: number) => number = () => 0,
) =>
  Array.from({ length: Math.round(Math.abs(to - from) * 1000) + 1 }, (_, i) => {
    const lon = from + Math.sign(to - from) * i * 0.001;
    return [lat(lon), lon] as [number, number];
  });
// Hills along the road, steeper than 8 %, at the same height whichever way
// the route passes: the climbs out are the descents back.
const height = (lon: number) => 100 + 60 * Math.sin(lon * 200);

async function importTrack(
  page: Page,
  name: string,
  points: [number, number][],
) {
  await page.goto(base);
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

interface Arrow {
  two: boolean;
  /** Degrees clockwise from east, 0 to 360. */
  heading: number;
  lat: number;
  lon: number;
  x: number;
  y: number;
}

/** Shows `[lat, lon]` at `zoom` and gives the arrows drawn on screen. */
async function arrowsAt(
  page: Page,
  [lat, lon]: [number, number],
  zoom: number,
): Promise<Arrow[]> {
  await page.evaluate(
    ({ lat, lon, zoom }) =>
      (
        window as unknown as {
          plannerMap: {
            gl(): {
              jumpTo(o: { center: [number, number]; zoom: number }): void;
            };
          };
        }
      ).plannerMap
        .gl()
        .jumpTo({ center: [lon, lat], zoom }),
    { lat, lon, zoom },
  );
  await mapIdle(page);
  await page.waitForFunction(() =>
    (
      window as unknown as { plannerMap: { gl(): { loaded(): boolean } } }
    ).plannerMap
      .gl()
      .loaded(),
  );
  return page.evaluate(() => {
    const gl = (
      window as unknown as {
        plannerMap: {
          gl(): {
            getStyle(): { layers: { id: string }[] };
            queryRenderedFeatures(o: { layers: string[] }): {
              properties: { two: boolean; rotate: number };
              geometry: { coordinates: [number, number] };
            }[];
            project(c: [number, number]): { x: number; y: number };
          };
        };
      }
    ).plannerMap.gl();
    const layers = gl
      .getStyle()
      .layers.map((l) => l.id)
      .filter((id) => id.startsWith('rg-arrows'));
    return gl.queryRenderedFeatures({ layers }).map((f) => {
      const [lon, lat] = f.geometry.coordinates;
      const { x, y } = gl.project([lon, lat]);
      return {
        two: f.properties.two,
        heading:
          Math.round((((f.properties.rotate % 360) + 360) % 360) * 10) / 10,
        lat,
        lon,
        x,
        y,
      };
    });
  });
}

/** Whether the coloring is drawn on screen at each `[lat, lon]`. */
function coloredAt(page: Page, points: [number, number][]) {
  return page.evaluate((points) => {
    const gl = (
      window as unknown as {
        plannerMap: {
          gl(): {
            getStyle(): { layers: { id: string; source?: string }[] };
            queryRenderedFeatures(
              box: [[number, number], [number, number]],
              o: { layers: string[] },
            ): unknown[];
            project(c: [number, number]): { x: number; y: number };
          };
        };
      }
    ).plannerMap.gl();
    const layers = gl
      .getStyle()
      .layers.filter((l) => l.source === 'rg-coloring')
      .map((l) => l.id);
    return points.map(([lat, lon]) => {
      const { x, y } = gl.project([lon, lat]);
      return (
        gl.queryRenderedFeatures(
          [
            [x - 1, y - 1],
            [x + 1, y + 1],
          ],
          { layers },
        ).length > 0
      );
    });
  }, points);
}

/** No two arrows cover each other: the diagonal of the 20 x 14 px image apart. */
function expectApart(arrows: Arrow[]) {
  for (const [i, a] of arrows.entries())
    for (const b of arrows.slice(i + 1))
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(
        Math.hypot(20, 14) - 0.5,
      );
}

const ZOOMS = [9, 12, 15];

test('a one-way zigzag keeps its arrows the way each leg goes, however near the legs come', async ({
  page,
}) => {
  // 8 legs of 30 km, each 80 m north of the last: one line at zoom 9 and
  // 12, legs 17 px apart at 15.
  const legs = Array.from({ length: 8 }, (_, i) =>
    run(i % 2 ? 0.27 : 0, i % 2 ? 0 : 0.27, () => north(80 * i)),
  ).flat();
  await importTrack(page, 'Zigzag', legs);
  for (const zoom of ZOOMS) {
    const arrows = await arrowsAt(page, [north(280), 0.135], zoom);
    expect(arrows.length, `arrows at zoom ${zoom}`).toBeGreaterThan(0);
    expect(arrows.filter((a) => a.two)).toEqual([]);
    for (const a of arrows) {
      const leg = Math.round(a.lat / north(80));
      // Arrows on the bends between legs point north; on a leg, its way.
      if (Math.abs(a.lat - north(80 * leg)) < north(1))
        expect(a.heading, `leg ${leg} at zoom ${zoom}`).toBe(leg % 2 ? 180 : 0);
    }
    expectApart(arrows);
    if (zoom === 15)
      // Where the legs part on screen, each keeps arrows of its own.
      expect(
        new Set(arrows.map((a) => Math.round(a.lat / north(80)))).size,
      ).toBe(8);
  }
});

test('a road taken back the same way carries two-way arrows at every zoom, and its grade both ways', async ({
  page,
}) => {
  await importTrack(page, 'Out and back', [
    ...run(0, 0.27),
    ...run(0.27, 0).slice(1),
  ]);
  await page.locator('#layers-toggle').click();
  await page.locator('[data-coloring="grade"]').click();
  await page.keyboard.press('Escape');
  for (const zoom of ZOOMS) {
    const arrows = await arrowsAt(page, [0, 0.135], zoom);
    expect(arrows.length, `arrows at zoom ${zoom}`).toBeGreaterThan(0);
    // One line, two-way all along it but at the turn.
    expect(arrows.filter((a) => !a.two && a.lon < 0.26)).toEqual([]);
    expectApart(arrows);
    expect(await coloredAt(page, [[0, 0.135]])).toEqual([true]);
  }
});

test('a road that divides and joins again: two-way where it is one, each carriageway its own way and color between', async ({
  page,
}) => {
  // 30 km out and back; from 10 to 20 km the return runs 25 m north.
  const apart = (lon: number) => (lon > 0.09 && lon < 0.18 ? north(25) : 0);
  await importTrack(page, 'Divides and joins', [
    ...run(0, 0.27),
    ...run(0.27, 0, apart).slice(1),
  ]);
  await page.locator('#layers-toggle').click();
  await page.locator('[data-coloring="grade"]').click();
  await page.keyboard.press('Escape');
  // The coloring each side of where the road divides, on both passes.
  const transition: [number, number][] = [
    [0, 0.088],
    [0, 0.092],
    [north(25), 0.092],
  ];
  for (const zoom of ZOOMS) {
    const arrows = await arrowsAt(page, [0, zoom === 9 ? 0.135 : 0.09], zoom);
    expect(arrows.length, `arrows at zoom ${zoom}`).toBeGreaterThan(0);
    // Clear of the 100 m over which the distance between passes is
    // smoothed, each side of where the road divides and joins.
    const divided = arrows.filter((a) => a.lon > 0.0915 && a.lon < 0.1785);
    const one = arrows.filter(
      (a) => (a.lon < 0.0885 || a.lon > 0.1815) && a.lon < 0.26,
    );
    // Being near on screen makes no two-way arrow of the carriageways...
    expect(divided.filter((a) => a.two)).toEqual([]);
    for (const a of divided)
      expect(a.heading).toBe(a.lat > north(12) ? 180 : 0);
    // ...and the road where it is one keeps them.
    expect(one.filter((a) => !a.two)).toEqual([]);
    if (zoom > 9) {
      expect(divided.some((a) => a.heading === 0)).toBe(true);
      expect(divided.some((a) => a.heading === 180)).toBe(true);
      expect(one.length).toBeGreaterThan(0);
    }
    expectApart(arrows);
    expect(await coloredAt(page, transition), `colors at zoom ${zoom}`).toEqual(
      [true, true, true],
    );
  }
});

/** Whether the arrows' own data mark any stretch two-way. */
const twoWayData = async (page: Page) =>
  (await overlayLines(page, 'rg-marks')).some((l) => l.properties.two);

for (const apart of [5, 6, 7])
  test(`a tight one-way bend whose legs run ${apart} m apart makes no two-way arrow, drawn or in its data`, async ({
    page,
  }) => {
    // 30 km east, a tight turn, 30 km back west on a road of its own.
    await importTrack(page, `Bend ${apart} m`, [
      ...run(0, 0.27),
      ...run(0.27, 0, () => north(apart)),
    ]);
    expect(await twoWayData(page)).toBe(false);
    for (const zoom of ZOOMS) {
      const arrows = await arrowsAt(page, [0, 0.135], zoom);
      expect(arrows.length, `arrows at zoom ${zoom}`).toBeGreaterThan(0);
      expect(arrows.filter((a) => a.two)).toEqual([]);
      for (const a of arrows.filter((a) => a.lon < 0.26))
        expect(a.heading).toBe(a.lat > north(apart / 2) ? 180 : 0);
      expectApart(arrows);
    }
  });

test('a road taken back the same way, its points recorded at other places, keeps both directions', async ({
  page,
}) => {
  // The way back on the same line, each point halfway between two of the
  // way out.
  await importTrack(page, 'Back the same way', [
    ...run(0, 0.27),
    ...run(0.2695, 0.0005),
  ]);
  expect(await twoWayData(page)).toBe(true);
  for (const zoom of ZOOMS) {
    const arrows = await arrowsAt(page, [0, 0.135], zoom);
    expect(arrows.length, `arrows at zoom ${zoom}`).toBeGreaterThan(0);
    expect(arrows.filter((a) => !a.two && a.lon < 0.26)).toEqual([]);
    expectApart(arrows);
  }
});

// Carriageways 7 m apart, as on the BR-101 near Itacuruçá, and a return 2 m
// off, as a recorded track may come back over the same road: the colorings
// count both as one road, but the arrows claim a road used both ways only
// where the passes run on one line, and give every other pass its own way.
for (const apart of [7, 2])
  test(`a return ${apart} m off the way out keeps each pass its own arrows, two-way only where they are one line`, async ({
    page,
  }) => {
    const off = (lon: number) => (lon > 0.09 && lon < 0.18 ? north(apart) : 0);
    await importTrack(page, `Return ${apart} m off`, [
      ...run(0, 0.27),
      ...run(0.27, 0, off).slice(1),
    ]);
    for (const zoom of ZOOMS) {
      const arrows = await arrowsAt(page, [0, zoom === 9 ? 0.135 : 0.09], zoom);
      expect(arrows.length, `arrows at zoom ${zoom}`).toBeGreaterThan(0);
      const divided = arrows.filter((a) => a.lon > 0.0915 && a.lon < 0.1785);
      const one = arrows.filter(
        (a) => (a.lon < 0.0885 || a.lon > 0.1815) && a.lon < 0.26,
      );
      expect(divided.filter((a) => a.two)).toEqual([]);
      expect(one.filter((a) => !a.two)).toEqual([]);
      // Rendered points come back on the tile grid, some 10 m at zoom 9 and
      // 1 m at 12: from 12 on it tells which pass an arrow is on.
      if (zoom > 9) {
        for (const a of divided)
          expect(a.heading).toBe(a.lat > north(apart / 2) ? 180 : 0);
        expect(divided.some((a) => a.heading === 0)).toBe(true);
        expect(divided.some((a) => a.heading === 180)).toBe(true);
        expect(one.length).toBeGreaterThan(0);
      }
      expectApart(arrows);
    }
  });
