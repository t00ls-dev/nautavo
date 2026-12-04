// A moved point takes its new place's name: the old one never stays with
// the new coordinates, in the list, the link or the exported file.
import { test, expect, type Page, type Route } from '@playwright/test';
import { defaults, decodeState, encodeState } from '../src/core';
import {
  base,
  mockRouting,
  openSavedRoutes,
  saveRoute,
  setLanguage,
} from './app-helpers';
import { mapReady, mockBasemap } from './map-helpers';

const PLACE = 'Praça Antiga, Rio de Janeiro';
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
});
/** Opens a route whose stop is named after a place. */
async function setup(page: Page, name = PLACE) {
  await mockBasemap(page);
  await mockRouting(page, { legs: [{ steps: [] }] });
  const state = defaults();
  state.points = [
    { name: 'Start', coord: [-22.93, -43.24] },
    { name, coord: [-22.94, -43.26] },
    { name: 'Destination', coord: [-22.95, -43.28] },
  ];
  await page.goto(base + encodeState(state));
  await setLanguage(page, 'en');
  await mapReady(page);
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
}
/** Answers reverse geocoding with a name near the place asked. */
async function names(
  page: Page,
  answer: (n: number, r: Route) => Promise<string | null> | string | null,
) {
  const asked: string[] = [];
  await page.route(
    'https://nominatim.openstreetmap.org/reverse?**',
    async (r) => {
      const q = new URL(r.request().url()).searchParams;
      asked.push(`${q.get('lat')},${q.get('lon')}`);
      const name = await answer(asked.length, r);
      if (name === null) await r.fulfill({ status: 503 });
      else
        await r.fulfill({
          json: name
            ? { display_name: name, lat: q.get('lat'), lon: q.get('lon') }
            : { error: 'Unable to geocode' },
        });
    },
  );
  return asked;
}
async function dragStop(page: Page, dx: number, dy: number) {
  const marker = page.locator('.maplibregl-marker.route-marker').nth(1);
  const box = (await marker.boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + 12;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 6 });
  await page.mouse.up();
}
const field = (page: Page) => page.locator('#location-1');
/** What a stop without a name shows: its coordinates (#208 labels only automatic stops of imported tracks). */
const COORDINATES = /^-?\d+\.\d{6}, -?\d+\.\d{6}$/;
const linkPoint = (page: Page) =>
  decodeState(new URL(page.url()).hash).points[1];

test("a moved point loses its old name at once and gets the new place's", async ({
  page,
}) => {
  await setup(page);
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  const asked = await names(page, async () => {
    await held;
    return 'Rua Nova, Centro, Rio de Janeiro, Brazil';
  });
  await expect(field(page)).toHaveValue(PLACE);
  await dragStop(page, 60, 40);
  // Before the answer: the coordinates, in the list and in the link.
  await expect(field(page)).toHaveValue(COORDINATES);
  expect(linkPoint(page).name).toBe('Stop 1');
  await expect.poll(() => asked.length).toBe(1);
  release();
  await expect(field(page)).toHaveValue('Rua Nova, Centro');
  const moved = linkPoint(page);
  expect(moved.name).toBe('Rua Nova, Centro');
  expect(asked[0]).toBe(moved.coord!.map((n) => n.toFixed(6)).join(','));
  await expect(
    page.locator('.maplibregl-marker.route-marker').nth(1),
  ).toHaveAttribute('aria-label', '2, Rua Nova, Centro');
  // The same place in the file and after a reload, asking nothing more.
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await page.reload();
  await expect(field(page)).toHaveValue('Rua Nova, Centro');
  expect(asked).toHaveLength(1);
});

test('undo takes back the move and its name in one step', async ({ page }) => {
  await setup(page);
  await names(page, () => 'Rua Nova, Centro');
  await dragStop(page, 60, 40);
  await expect(field(page)).toHaveValue('Rua Nova, Centro');
  await page.locator('#undo').click();
  await expect(field(page)).toHaveValue(PLACE);
  expect(linkPoint(page).coord).toEqual([-22.94, -43.26]);
});

test('quick moves keep only the last place, even when answers come late', async ({
  page,
}) => {
  await setup(page);
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  const asked = await names(page, async (n) => {
    if (n === 1) await held;
    return n === 1 ? 'Old Street, Centro' : 'Last Street, Centro';
  });
  await dragStop(page, 60, 40);
  await expect.poll(() => asked.length).toBe(1);
  await dragStop(page, 30, 20);
  await dragStop(page, 30, 20);
  release();
  await expect(field(page)).toHaveValue('Last Street, Centro');
  // The move in between was dropped while it waited: two requests, not three.
  expect(asked).toHaveLength(2);
  expect(asked[1]).toBe(
    linkPoint(page)
      .coord!.map((n) => n.toFixed(6))
      .join(','),
  );
});

for (const [what, answer] of [
  ['fails', null],
  ['finds nothing', ''],
] as const)
  test(`when the search ${what}, the point keeps its coordinates, also after a reload`, async ({
    page,
  }) => {
    await setup(page);
    const asked = await names(page, () => answer);
    await dragStop(page, 60, 40);
    await expect.poll(() => asked.length).toBe(1);
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    await expect(field(page)).toHaveValue(COORDINATES);
    await page.reload();
    await expect(field(page)).toHaveValue(COORDINATES);
    // A failure is not retried.
    expect(asked).toHaveLength(1);
  });

test('a tiny move drops a place name too, and a distant answer is refused', async ({
  page,
}) => {
  await setup(page);
  await page.route('https://nominatim.openstreetmap.org/reverse?**', (r) =>
    r.fulfill({
      json: { display_name: 'Far Town, Elsewhere', lat: '-20', lon: '-40' },
    }),
  );
  const done = page.waitForResponse(/\/reverse\?/);
  await dragStop(page, 6, 4);
  await done;
  await expect(field(page)).toHaveValue(COORDINATES);
});

test('a point that shows coordinates is never asked about', async ({
  page,
}) => {
  await setup(page, 'Stop 1');
  const asked = await names(page, () => 'Rua Nova, Centro');
  await dragStop(page, 60, 40);
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await expect(page.locator('#status')).toHaveText('Route ready.');
  await expect.poll(() => linkPoint(page).coord).not.toEqual([-22.94, -43.26]);
  expect(asked).toEqual([]);
});

test('a name found while another field is typed in leaves that text alone', async ({
  page,
}) => {
  await setup(page);
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  const asked = await names(page, async () => {
    await held;
    return 'Rua Nova, Centro';
  });
  await dragStop(page, 60, 40);
  await expect.poll(() => asked.length).toBe(1);
  await page.locator('#location-2').fill('Copaca');
  release();
  await expect(field(page)).toHaveValue('Rua Nova, Centro');
  await expect(page.locator('#location-2')).toHaveValue('Copaca');
  await expect(page.locator('#location-2')).toBeFocused();
});

test('a stop typed as coordinates shows them after undo, redo and another edit', async ({
  page,
}) => {
  await setup(page);
  const marker = page.locator('.maplibregl-marker.route-marker').nth(1);
  const edit = async (text: string) => {
    await field(page).fill(text);
    await field(page).press('Enter');
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  };
  /** The field, the marker and the link all say the same about the stop. */
  const shows = async (coord: [number, number] | null) => {
    if (coord)
      await expect(field(page)).toHaveValue(
        coord.map((n) => n.toFixed(6)).join(', '),
      );
    else await expect(field(page)).toHaveValue(PLACE);
    await expect(marker).toHaveAttribute(
      'aria-label',
      `2, ${coord ? 'Stop 1' : PLACE}`,
    );
    expect(linkPoint(page)).toEqual({
      name: coord ? 'Stop 1' : PLACE,
      coord: coord ?? [-22.94, -43.26],
    });
  };
  // The route comes while the field still has focus, and after it leaves.
  await edit('-22.945, -43.265');
  await shows([-22.945, -43.265]);
  await page.locator('#route-name').focus();
  await shows([-22.945, -43.265]);
  for (let round = 0; round < 3; round++) {
    await page.locator('#undo').click();
    await shows(null);
    await page.locator('#redo').click();
    await shows([-22.945, -43.265]);
  }
  await page.locator('#undo').click();
  await shows(null);
  await edit('-22.946, -43.266');
  await shows([-22.946, -43.266]);
  await expect(page.locator('#redo')).toBeDisabled();
  await page.locator('#undo').click();
  await shows(null);
  await page.locator('#redo').click();
  await shows([-22.946, -43.266]);
});

/** What an automatic stop of an imported track shows (#208). */
const STOP_LABEL = /^Stop · km\s\d+\.\d$/;
/** Imports a straight 30 km track without waypoints: the import adds stops. */
async function importLine(page: Page) {
  await mockBasemap(page);
  await mockRouting(page, { legs: [{ steps: [] }] });
  await page.goto(base);
  await setLanguage(page, 'en');
  await mapReady(page);
  const track = Array.from({ length: 300 }, (_, i) => [
    -22.9,
    -43.4 + i * 0.001,
  ]);
  await page.locator('#import').setInputFiles({
    name: 'line.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(
      `<gpx><trk><trkseg>${track.map(([lat, lon]) => `<trkpt lat="${lat}" lon="${lon}"/>`).join('')}</trkseg></trk></gpx>`,
    ),
  });
  await expect(page.locator('#status')).toHaveText(
    'Route imported. Edits recalculate only the changed sections.',
    { timeout: 15000 },
  );
  await expect(field(page)).toHaveValue(STOP_LABEL);
}

test('automatic stops of an imported track keep their place through undo and redo', async ({
  page,
}) => {
  await importLine(page);
  const count = await page.locator('#points li').count();
  expect(count).toBeGreaterThan(3);
  const last = page.locator(`#location-${count - 2}`);
  const label = await last.inputValue();
  expect(label).toMatch(STOP_LABEL);
  // Typing coordinates makes the first stop the user's own: no label.
  await field(page).fill('-22.9005, -43.37');
  await field(page).press('Enter');
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await page.locator('#route-name').focus();
  await expect(field(page)).toHaveValue('-22.900500, -43.370000');
  // The rerouted leg may move the later stops along the route a little.
  await expect(last).toHaveValue(STOP_LABEL);
  const edited = await last.inputValue();
  for (let round = 0; round < 3; round++) {
    await page.locator('#undo').click();
    await expect(field(page)).toHaveValue(STOP_LABEL);
    await expect(last).toHaveValue(label);
    await page.locator('#redo').click();
    await expect(field(page)).toHaveValue('-22.900500, -43.370000');
    await expect(last).toHaveValue(edited);
  }
  // The stop's popup on the map gives the same place on the route.
  await page
    .locator('.maplibregl-marker.route-marker')
    .nth(count - 2)
    .click();
  await expect(page.locator('.point-popup strong')).toHaveText(
    edited.replace('Stop · ', ''),
  );
});

test('a stop added to a planned route shows its coordinates, never a place on the route', async ({
  page,
}) => {
  await setup(page, 'Stop 1');
  await expect(field(page)).toHaveValue('-22.940000, -43.260000');
  await page.reload();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await expect(field(page)).toHaveValue('-22.940000, -43.260000');
});

test('a link to an imported track opens a route of stops without a place on it', async ({
  page,
}) => {
  await importLine(page);
  const link = page.url();
  // The link carries the points, not the track: it plans the route again,
  // which is no imported track, so its stops show their coordinates.
  await page.goto('about:blank');
  await page.goto(link);
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await expect(field(page)).toHaveValue(COORDINATES);
  expect(linkPoint(page).name).toBe('Stop 1');
});

test("a saved imported track takes its unnamed stops as automatic, the user's too", async ({
  page,
}) => {
  await importLine(page);
  // A stop of the user's own: coordinates while the page remembers it.
  await field(page).fill('-22.9005, -43.37');
  await field(page).press('Enter');
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await page.locator('#route-name').focus();
  await expect(field(page)).toHaveValue('-22.900500, -43.370000');
  await saveRoute(page, 'Line');
  await expect(page.locator('#status')).toHaveText(
    'Route saved on this device.',
  );
  // A saved route does not say which stops were automatic: reopened, all
  // its unnamed stops show their place on the route.
  await page.goto(base);
  await openSavedRoutes(page);
  await page
    .getByRole('button', { name: 'Open saved route: Line', exact: true })
    .click();
  await expect(page.locator('#download')).toBeEnabled();
  await expect(field(page)).toHaveValue(STOP_LABEL);
});
