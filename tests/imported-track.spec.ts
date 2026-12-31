import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { encodePolyline } from '../src/road-attributes';
import {
  base,
  gpxPoints,
  exportAs,
  compareTrack,
  setLanguage,
  hearPage,
  heardOnce,
  SNACKBAR_SIZES,
} from './app-helpers';
import { at, north, road } from './local-frame';
import { mapReady, mockBasemap, overlayCount } from './map-helpers';
const gpx = (points: [number, number][]) =>
  `<gpx><trk><name>Ride</name><trkseg>${points
    .map(([lat, lon]) => `<trkpt lat="${lat}" lon="${lon}"/>`)
    .join('')}</trkseg></trk></gpx>`;
/** A recorded ride east along a road, with a GPS zigzag while stopped. */
const zigzag = [at(1500, 40), at(1510, -35), at(1500, 60), at(1505, -45)];
const withZigzag = [...road(0, 1500), ...zigzag, ...road(1510, 3000)];
/** The same ride with a stretch on a path no road follows. */
const withPath = [
  ...road(0, 1000),
  ...[100, 200, 300, 400].map((y) => at(1000 + y, y)),
  ...[300, 200, 100].map((y) => at(1800 - y, y)),
  ...road(1800, 3000),
];

async function setup(page: Page, matched = road(0, 3000, 50)) {
  const requests = { trace: 0, routing: 0 };
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(page);
  await page.route('**/trace_route', async (r) => {
    requests.trace++;
    await r.fulfill({
      json: {
        trip: {
          status: 0,
          summary: { length: 3, time: 300 },
          legs: [
            {
              shape: encodePolyline(matched),
              maneuvers: [
                { street_names: ['Rua A'], length: 3, time: 300, type: 1 },
                { street_names: [], length: 0, time: 0, type: 4 },
              ],
            },
          ],
        },
      },
    });
  });
  page.on('request', (r) => {
    if (r.url().includes('/route/v1/') || r.url().includes('/route?'))
      requests.routing++;
  });
  await page.goto(`${base}plan`);
  await mapReady(page);
  return requests;
}
const importTrack = (page: Page, points: [number, number][]) =>
  page.locator('#import').setInputFiles({
    name: 'ride.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(gpx(points)),
  });
/** What the status line says as that ends with the track aligned. */
const aligned = (page: Page) =>
  expect(page.locator('#status')).toHaveText(
    'Route calculated along the imported track.',
  );
async function exported(page: Page) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, 'download'),
  ]);
  return gpxPoints(await readFile(await download.path(), 'utf8'));
}

test('an import says so once, and a later failed import shows its error alone', async ({
  page,
}) => {
  await setup(page);
  // The check gets no answer, so it changes nothing.
  await page.route('**/trace_route', (r) => r.fulfill({ status: 204 }));
  // Each text the status line shows, as it shows it.
  await page.evaluate(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    const line = document.getElementById('status')!;
    new MutationObserver(() => seen.push(line.textContent ?? '')).observe(
      line,
      { childList: true, characterData: true, subtree: true },
    );
  });
  await importTrack(page, road(0, 3000));
  const notice = page.locator('#snackbar .snackbar-bar');
  await expect(notice.locator('.snackbar-message')).toHaveText(
    'Route imported. Edits recalculate only the changed sections.',
  );
  // The check ends at Route ready, unsaid: the notice is not said again.
  const line = page.locator('#status');
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { seen: string[] }).seen),
    )
    .toEqual(['Reading file…', 'Route ready.']);
  await expect(line).toHaveAttribute('aria-live', 'off');
  // A file that is not a track: its error alone, the earlier notice gone.
  await page.locator('#import').setInputFiles({
    name: 'notes.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from('not a track'),
  });
  await expect(line).toHaveClass(/error/);
  await expect(line).not.toHaveText('Route ready.');
  await expect(notice).toHaveCount(0);
});

test('a track is aligned to the roads after import, and the recording can be kept', async ({
  page,
}) => {
  const requests = await setup(page);
  await importTrack(page, withZigzag);
  await compareTrack(page);
  await aligned(page);
  expect(requests.trace).toBe(1);
  expect(requests.routing).toBe(0);
  const notes = page.locator('#summary-notes');
  await expect(notes).toContainText('Track aligned to the roads.');
  // The exported track follows the road, without the zigzag.
  const fixed = await exported(page);
  expect(Math.max(...fixed.map((c) => Math.abs(north(c))))).toBeLessThan(31);
  // Kept as recorded on request, every point back.
  await notes.getByRole('button', { name: 'Keep the recorded track' }).click();
  await expect(page.locator('#status')).toHaveText('Recorded track restored.');
  const raw = await exported(page);
  expect(raw).toHaveLength(withZigzag.length);
  expect(Math.max(...raw.map((c) => Math.abs(north(c))))).toBeGreaterThan(55);
});

for (const language of ['en-US', 'pt-BR'] as const)
  test(`waypoints past the route's limit are counted apart from far ones in ${language} (#446)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await setup(page);
    if (language === 'pt-BR') await setLanguage(page, 'pt-BR');
    const wpt = ([lat, lon]: [number, number], name: string) =>
      `<wpt lat="${lat}" lon="${lon}"><name>${name}</name></wpt>`;
    const near = Array.from({ length: 60 }, (_, n) =>
      wpt(at(100 + n * 40, 0), `Place ${n + 1}`),
    );
    const file = gpx(road(0, 3000)).replace(
      '<gpx>',
      `<gpx>${near.join('')}${wpt(at(1500, 5000), 'Far')}`,
    );
    await page.locator('#import').setInputFiles({
      name: 'ride.gpx',
      mimeType: 'application/gpx+xml',
      buffer: Buffer.from(file),
    });
    const notes = page.locator('#summary-notes');
    await expect(notes).toContainText(
      language === 'pt-BR'
        ? '1 ponto longe da trilha não foi importado.'
        : '1 point far from the track was not imported.',
    );
    await expect(notes).toContainText(
      language === 'pt-BR'
        ? '12 pontos além do limite de 50 pontos não foram importados.'
        : '12 points past the 50-point limit were not imported.',
    );
    await expect(page.locator('#points li')).toHaveCount(50);
  });

test('a late track check keeps the error of a newer failed import', async ({
  page,
}) => {
  await setup(page);
  // Holds the check's answer until the second import has failed.
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/trace_route', async (r) => {
    await held;
    await r.fallback();
  });
  await importTrack(page, withZigzag);
  await compareTrack(page);
  await expect(page.locator('#status')).toHaveText('Calculating…');
  await page.locator('#import').setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not a track'),
  });
  const error = 'This file is not a valid GPX, TCX or FIT file.';
  await expect(page.locator('#status')).toHaveText(error);
  release();
  // The check still applies to the route on screen, without its message.
  await expect(page.locator('#summary-notes')).toContainText(
    'Track aligned to the roads.',
  );
  await expect(page.locator('#status')).toHaveText(error);
});

for (const [width, language] of [
  [320, 'pt-BR'],
  [1280, 'en-US'],
] as const)
  test(`a stretch no road follows is kept and flagged at ${width}px in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await setup(page);
    if (language === 'pt-BR') await setLanguage(page, 'pt-BR');
    await importTrack(page, withPath);
    await compareTrack(page);
    const warning = page.locator('#summary-notes .unfollowable');
    await expect(warning).toContainText(
      language === 'pt-BR'
        ? 'Esta rota não pode ser seguida exatamente em 1 trecho:'
        : 'This route cannot be followed exactly in 1 place:',
    );
    await expect.poll(() => overlayCount(page, 'rg-unfollowable')).toBe(1);
    // The recorded path stays in the route.
    const points = await exported(page);
    expect(Math.max(...points.map(north))).toBeGreaterThan(390);
    // The notice fits the panel: nothing runs off its edge.
    const box = (await warning.boundingBox())!;
    const panel = (await page.locator('#route-panel').boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(panel.x + panel.width + 1);
    expect(
      await warning.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    ).toBe(true);
  });

test('on an imported track, Calculate route, Reverse and Round trip never reroute it', async ({
  page,
}) => {
  // The matcher draws its road 10 m beside the recording.
  const requests = await setup(page, road(0, 3000, 50, 10));
  await importTrack(page, road(0, 3000));
  await compareTrack(page);
  await aligned(page);
  await page.locator('#calculate').click();
  await expect(page.locator('#status')).toHaveText(
    'Route calculated along the imported track.',
  );
  // The road, with its directions (Rua shows abbreviated as R.).
  await expect(page.locator('#itinerary')).toContainText('Depart R. A');
  const track = await exported(page);
  for (const c of track) expect(north(c)).toBeCloseTo(10, 0);
  await page.locator('#reverse').click();
  await expect(page.locator('#status')).toHaveText('Route ready.');
  await page.locator('#roundtrip').click();
  await expect(page.locator('#download')).toBeEnabled();
  expect(requests.routing).toBe(0);
});

for (const language of ['en-US', 'pt-BR'] as const)
  test(`copying the link of an imported route says it will be recalculated (${language})`, async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await setup(page);
    if (language === 'pt-BR') await setLanguage(page, 'pt-BR');
    await importTrack(page, road(0, 3000));
    await expect(page.locator('#download')).toBeEnabled();
    await exportAs(page, 'share');
    await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
      language === 'pt-BR'
        ? 'Link copiado. Ao abrir, a rota é recalculada e pode diferir da trilha importada; compartilhe o GPX para a trilha exata.'
        : 'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.',
    );
  });

test('the named ends of a file survive the check, the export and a new import', async ({
  page,
}) => {
  await setup(page);
  const [start, end] = [withZigzag[0], withZigzag.at(-1)!];
  const named = `<gpx><wpt lat="${start[0]}" lon="${start[1]}"><name>Praia</name></wpt><wpt lat="${end[0]}" lon="${end[1]}"><name>Lagoa</name></wpt>${gpx(withZigzag).slice(5)}`;
  const fields = () =>
    page
      .locator('#points input[id^="location-"]')
      .evaluateAll((inputs) =>
        inputs.map((input) => (input as HTMLInputElement).value),
      );
  await page.locator('#import').setInputFiles({
    name: 'named.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(named),
  });
  await compareTrack(page);
  await aligned(page);
  // No stops added between the named ends, which follow the road.
  expect(await fields()).toEqual(['Praia', 'Lagoa']);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, 'download'),
  ]);
  const file = await readFile(await download.path(), 'utf8');
  expect(
    [...file.matchAll(/<wpt [^>]*><name>([^<]*)/g)].map((m) => m[1]),
  ).toEqual(['Praia', 'Lagoa']);
  // In a fresh page, so the fields can only come from the exported file.
  await page.goto(`${base}plan`);
  await mapReady(page);
  expect(await fields()).toEqual(['', '']);
  await page.locator('#import').setInputFiles({
    name: 'again.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(file),
  });
  await expect(page.locator('#download')).toBeEnabled();
  await expect.poll(fields).toEqual(['Praia', 'Lagoa']);
});

for (const language of ['en-US', 'pt-BR'] as const)
  test(`the notice of an import counts what it left out, whole on every screen, in ${language} (#563)`, async ({
    page,
  }) => {
    await setup(page);
    if (language === 'pt-BR') await setLanguage(page, 'pt-BR');
    const places = (count: number, away: number) =>
      Array.from({ length: count }, (_, n) => {
        const [lat, lon] = at(100 + n * 40, away);
        return `<wpt lat="${lat}" lon="${lon}"><name>P${n}</name></wpt>`;
      }).join('');
    const file = (near: number, far: number) => ({
      name: 'ride.gpx',
      mimeType: 'application/gpx+xml',
      buffer: Buffer.from(
        gpx(road(0, 3000)).replace(
          '<gpx>',
          `<gpx>${places(near, 0)}${places(far, 5000)}`,
        ),
      ),
    });
    const words =
      language === 'pt-BR'
        ? {
            many: 'Rota importada, sem 13 pontos do arquivo. Alterações recalculam só os trechos alterados.',
            one: 'Rota importada, sem 1 ponto do arquivo. Alterações recalculam só os trechos alterados.',
            all: 'Rota importada. Alterações recalculam só os trechos alterados.',
          }
        : {
            many: 'Route imported, without 13 points of the file. Edits recalculate only the changed sections.',
            one: 'Route imported, without 1 point of the file. Edits recalculate only the changed sections.',
            all: 'Route imported. Edits recalculate only the changed sections.',
          };
    const message = page.locator('#snackbar .snackbar-message');
    await hearPage(page);
    // 12 of the 60 near ones are past the limit, and one is far away.
    for (const [chosen, notice] of [
      [file(60, 1), words.many],
      [file(2, 1), words.one],
      [file(2, 0), words.all],
    ] as const) {
      await page.locator('#import').setInputFiles(chosen);
      await expect(message).toHaveText(notice);
      await heardOnce(page, notice);
    }
    for (const { width, height } of SNACKBAR_SIZES) {
      await page.setViewportSize({ width, height });
      await page.locator('#import').setInputFiles(file(60, 1));
      await expect(message).toHaveText(words.many);
      const fit = await page
        .locator('#snackbar .snackbar-bar')
        .evaluate((e) => {
          const box = e.getBoundingClientRect();
          const text = e.querySelector('.snackbar-message')!;
          return {
            inside: box.left >= 0 && box.right <= innerWidth,
            whole:
              text.scrollWidth <= text.clientWidth + 1 &&
              e.scrollHeight <= e.clientHeight + 1,
          };
        });
      expect(fit).toEqual({ inside: true, whole: true });
    }
  });
