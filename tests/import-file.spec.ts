import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { encodeState, meters, type Coord } from '../src/core';
import { decodeFit } from '../src/fit';
import { activityGpx, iso, ride } from './activity-fixture';
import {
  closeNetwork,
  COMPUTER,
  drawIn,
  exportAs,
  fitsWidth,
  gpxPoints,
  hearPage,
  libraryEntry,
  mockRouting,
  openArea,
  PHONE,
  pressMapTool,
  previewBase,
  requestsTo,
  routeReady,
  ROUTERS,
  said,
  saveRoute,
  serverFailure,
  setHidden,
  withoutReact,
} from './app-helpers';
import { Fit, le, name as fitName, recordFields, semi } from './fit-fixture';
import {
  documentMade,
  EDITED,
  expectOnMap,
  exported,
  fields,
  NAME,
  NEW_ONLY,
  NEW_ROAD,
  SAVED_ROAD,
} from './kept-route';
import { mapReady } from './map-helpers';

// Importing a file (docs/TESTING.md), which opens by the track it recorded and
// nothing compares it with the roads. The files are made up: their track is an
// arch to the north, and the routers of these tests answer a dip to the south
// between the same ends.

const NOTICE = 'Route imported. Edits recalculate only the changed sections.';
const ENDS = [SAVED_ROAD[0], SAVED_ROAD.at(-1)!];

interface MadeFile {
  name: string;
  mimeType: string;
  buffer: Buffer;
}
const file = (name: string, content: string | Uint8Array): MadeFile => ({
  name,
  mimeType: 'application/octet-stream',
  buffer: Buffer.from(content),
});
const gpx = (segments: Coord[][], name = NAME, ends = ENDS) =>
  `<gpx>${ends
    .map(
      ([lat, lon], i) =>
        `<wpt lat="${lat}" lon="${lon}"><name>${i ? 'East' : 'West'} end</name></wpt>`,
    )
    .join('')}<trk><name>${name}</name>${segments
    .map(
      (segment) =>
        `<trkseg>${segment.map(([lat, lon]) => `<trkpt lat="${lat}" lon="${lon}"/>`).join('')}</trkseg>`,
    )
    .join('')}</trk></gpx>`;
const position = ([lat, lon]: Coord) =>
  `<Position><LatitudeDegrees>${lat}</LatitudeDegrees><LongitudeDegrees>${lon}</LongitudeDegrees></Position>`;
const tcx = (track: Coord[]) =>
  `<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Courses><Course><Name>${NAME}</Name><Track>${track
    .map((at) => `<Trackpoint>${position(at)}</Trackpoint>`)
    .join('')}</Track>${ENDS.map(
    (at, i) =>
      `<CoursePoint><Name>${i ? 'East' : 'West'} end</Name>${position(at)}</CoursePoint>`,
  ).join('')}</Course></Courses></TrainingCenterDatabase>`;
function fit(track: Coord[]): Uint8Array {
  const made = new Fit()
    .define(1, 31, [[5, 16, 0x07]])
    .data(1, fitName(NAME))
    .define(0, 20, recordFields);
  for (const at of track) made.record(...at);
  made.define(2, 32, [
    [2, 4, 0x85],
    [3, 4, 0x85],
    [6, 16, 0x07],
  ]);
  for (const [i, [lat, lon]] of ENDS.entries())
    made.data(
      2,
      le(semi(lat), 4),
      le(semi(lon), 4),
      fitName(`${i ? 'East' : 'West'} end`),
    );
  return made.file();
}
const ARCH = file('arch.gpx', gpx([SAVED_ROAD]));

const choose = (page: Page, chosen: MadeFile) =>
  page.locator('#import').setInputFiles(chosen);
const notice = (page: Page) => page.locator('#snackbar .snackbar-message');
/** Plan with the network closed, and the routers' own road between the ends. */
async function plan(page: Page, path = '') {
  const router = { road: NEW_ROAD, distance: 22_000, duration: 1500 };
  await closeNetwork(page, router);
  await page.goto(`${previewBase}plan${path}`);
  await mapReady(page);
  return {
    /** Roads calculated anew: only for what a person edits. */
    routes: requestsTo(page, /\/route\/v1\/|\/route\?json=/),
    /** The track compared with the roads: only by Calculate route. */
    alignments: requestsTo(page, /\/trace_route/),
    /** Its turns' names, which leave the track as it is: only for a course's
     * export, the print or the open Itinerary. */
    turns: requestsTo(page, /\/match\/v1\//),
  };
}
const NOTHING = { routes: [], alignments: [], turns: [] };
/** Past the 0.9 s an edit waits before it is calculated. */
const settled = (page: Page) => page.waitForTimeout(1500);

test.afterEach(async ({ page }) => {
  await expect(page.locator('#app')).toHaveCount(1);
});

const FIT_ARCH = fit(SAVED_ROAD);
for (const { format, made, track } of [
  { format: 'GPX', made: ARCH, track: [SAVED_ROAD] },
  {
    format: 'TCX',
    made: file('arch.tcx', tcx(SAVED_ROAD)),
    track: [SAVED_ROAD],
  },
  {
    format: 'FIT',
    made: file('arch.fit', FIT_ARCH),
    // FIT keeps positions in units of its own, finer than 6 decimals.
    track: decodeFit(FIT_ARCH, meters).segments,
  },
])
  test(`a ${format} file opens by the track it recorded, and keeps it in Saved and back`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize(COMPUTER);
    const asked = await plan(page);
    await choose(page, made);
    await expect(notice(page)).toHaveText(NOTICE);
    await routeReady(page);
    await expect(page.locator('#route-name')).toHaveValue(NAME);
    expect(await fields(page)).toEqual(['West end', 'East end']);
    await expectOnMap(page, SAVED_ROAD, NEW_ONLY);

    const canvas = await page.locator('#map canvas').first().elementHandle();
    const opened = await documentMade(page);
    const summary = await page.locator('#summary').innerText();
    await openArea(page, 'saved');
    await openArea(page, 'plan');
    expect(await documentMade(page)).toBe(opened);
    expect(
      await page
        .locator('#map canvas')
        .first()
        .evaluate((now, before) => now === before, canvas),
    ).toBe(true);
    expect(await page.locator('#summary').innerText()).toBe(summary);
    await settled(page);
    await expectOnMap(page, SAVED_ROAD, NEW_ONLY);
    expect(await exported(page, 'gpx')).toEqual(track);
    expect(asked).toEqual(NOTHING);
    // A course carries its turns, asked for then, on the track as it is.
    expect(await exported(page, 'tcx')).toEqual(track);
    expect(asked.turns).not.toEqual([]);
    expect(await exported(page, 'fit')).toEqual([SAVED_ROAD]);
    await settled(page);
    await expectOnMap(page, SAVED_ROAD, NEW_ONLY);
    expect(await exported(page, 'gpx')).toEqual(track);
    expect({ ...asked, turns: [] }).toEqual(NOTHING);
  });

test.describe('on a phone', () => {
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

  test('an import over an edited route is one step: Undo brings the route back, Redo the track', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const asked = await plan(page, encodeState(EDITED));
    await routeReady(page);
    await page.locator('#reverse').tap();
    await routeReady(page);
    const edited = await fields(page);
    const summary = await page.locator('#summary').innerText();
    const { hash } = new URL(page.url());
    const requests = asked.routes.length;
    await choose(page, ARCH);
    await expect(page.locator('#route-name')).toHaveValue(NAME);
    await expectOnMap(page, SAVED_ROAD, NEW_ONLY);

    // Saved keeps the undo steps too.
    await openArea(page, 'saved');
    await openArea(page, 'plan');
    await page.locator('#undo').tap();
    await expect.poll(() => fields(page)).toEqual(edited);
    // At once, by the road it had: calculated again it would not be ready.
    expect(await page.locator('#download').isEnabled()).toBe(true);
    expect(await page.locator('#summary').innerText()).toBe(summary);
    expect(new URL(page.url()).hash).toBe(hash);
    await page.locator('#redo').tap();
    await expect(page.locator('#route-name')).toHaveValue(NAME);
    await expectOnMap(page, SAVED_ROAD, NEW_ONLY);
    await settled(page);
    expect(asked.routes).toHaveLength(requests);
    expect({ ...asked, routes: [] }).toEqual(NOTHING);
  });
});

const damaged = Buffer.from(FIT_ARCH);
damaged[60] ^= 0xff;
const INVALID: [
  what: string,
  chosen: MadeFile,
  message: string,
  translated: string,
][] = [
  [
    'a text that is no track',
    file('notes.gpx', 'not a track'),
    'This file is not a valid GPX, TCX or FIT file.',
    'Este arquivo não é um GPX, TCX ou FIT válido.',
  ],
  [
    'a GPX cut short',
    file('cut.gpx', gpx([SAVED_ROAD]).slice(0, -40)),
    'This file is not a valid GPX, TCX or FIT file.',
    'Este arquivo não é um GPX, TCX ou FIT válido.',
  ],
  [
    'a GPX without a track',
    file('places.gpx', gpx([])),
    'No track or route geometry found in this GPX.',
    'Este GPX não contém geometria de trajeto ou rota.',
  ],
  [
    'a GPX with a place off the Earth',
    file('off.gpx', gpx([[...SAVED_ROAD.slice(0, 40), [95, -43.2]]])),
    'The GPX contains invalid coordinates.',
    'O GPX contém coordenadas inválidas.',
  ],
  [
    'a damaged FIT',
    file('damaged.fit', damaged),
    'This FIT file is damaged (checksum mismatch).',
    'Este arquivo FIT está corrompido (soma de verificação não confere).',
  ],
  [
    'a file of more than 10 MB',
    file('large.gpx', ' '.repeat(10_000_001)),
    'Choose a file smaller than 10 MB.',
    'Escolha um arquivo menor que 10 MB.',
  ],
];
for (const language of ['en-US', 'pt-BR'] as const)
  test(`a file that cannot be imported says why and leaves the route as it was (${language})`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize(COMPUTER);
    const asked = await plan(page, `?lang=${language}`);
    await choose(page, ARCH);
    await routeReady(page);
    // An edit of the track, which a failed import must not undo either.
    await page.locator('#reverse').click();
    await routeReady(page);
    const before = await fields(page);
    expect(before).toEqual(['East end', 'West end']);
    const { hash } = new URL(page.url());
    const status = page.locator('#status');
    for (const [what, chosen, message, translated] of INVALID) {
      await choose(page, chosen);
      await expect(status, what).toHaveText(
        language === 'pt-BR' ? translated : message,
      );
      await expect(status).toHaveClass(/error/);
      // Its error alone: no notice of the import before.
      await expect(page.locator('#snackbar .snackbar-bar')).toHaveCount(0);
      expect(await fields(page), what).toEqual(before);
      expect(new URL(page.url()).hash, what).toBe(hash);
      await expect(page.locator('#route-name')).toHaveValue(NAME);
      await expect(page.locator('#download')).toBeEnabled();
    }
    expect(await exported(page, 'gpx')).toEqual([[...SAVED_ROAD].reverse()]);
    // No failure is a step: the first Undo takes the edit back.
    await page.locator('#undo').click();
    await expect.poll(() => fields(page)).toEqual(['West end', 'East end']);
    expect(await exported(page, 'gpx')).toEqual([SAVED_ROAD]);
    expect(asked).toEqual(NOTHING);
  });

test('a file the browser cannot read says so, and can be chosen again', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  await page.addInitScript(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with this
    const read = File.prototype.arrayBuffer;
    let gone = true;
    File.prototype.arrayBuffer = function () {
      if (!gone) return read.call(this);
      gone = false;
      return Promise.reject(new DOMException('Gone', 'NotReadableError'));
    };
  });
  await plan(page);
  await choose(page, ARCH);
  await expect(page.locator('#status')).toHaveText(
    'Something went wrong. Try again.',
  );
  expect(await fields(page)).toEqual(['', '']);
  // Empty again, so the same file is another choice.
  await expect(page.locator('#import')).toHaveValue('');
  await choose(page, ARCH);
  await expect(page.locator('#route-name')).toHaveValue(NAME);
  await expect(page.locator('#status')).toHaveText('Route ready.');
});

test('of two files chosen one after the other the last one stays, however slow the first is', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  await page.addInitScript(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with this
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = async function () {
      if (this.name.startsWith('slow'))
        await new Promise((resolve) => setTimeout(resolve, 1500));
      return read.call(this);
    };
  });
  await plan(page);
  for (const slow of [
    file('slow.gpx', gpx([NEW_ROAD], 'Slow')),
    file('slow.gpx', 'not a track'),
  ]) {
    await choose(page, slow);
    await choose(page, ARCH);
    await expect(page.locator('#route-name')).toHaveValue(NAME);
    await page.waitForTimeout(2000);
    await expect(page.locator('#route-name')).toHaveValue(NAME);
    await expect(page.locator('#status')).toHaveText('Route ready.');
  }
});

test('two tracks through the same points are two steps of Undo', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  await plan(page);
  await choose(page, ARCH);
  await expect(page.locator('#route-name')).toHaveValue(NAME);
  await choose(page, file('dip.gpx', gpx([NEW_ROAD])));
  await expectOnMap(page, NEW_ROAD, SAVED_ROAD.slice(10, -10));
  await page.locator('#undo').click();
  await expectOnMap(page, SAVED_ROAD, NEW_ONLY);
  expect(await exported(page, 'gpx')).toEqual([SAVED_ROAD]);
});

test('the separate parts of a track stay apart, and every point stays', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  const asked = await plan(page);
  const parts = [SAVED_ROAD.slice(0, 30), SAVED_ROAD.slice(45)];
  await choose(page, file('parts.gpx', gpx(parts)));
  await expect(page.locator('#route-name')).toHaveValue(NAME);
  expect(await exported(page, 'gpx')).toEqual(parts);
  expect(asked).toEqual(NOTHING);
});

test('an edit the router refuses keeps the rest of the track, also when tried again', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize(COMPUTER);
  const asked = await plan(page);
  await choose(page, ARCH);
  await routeReady(page);
  await page.route(ROUTERS, (route) => route.fulfill(serverFailure));
  // A new stop near the middle of the arch.
  await page.locator('#add').click();
  await page.locator('#location-1').fill('-22.85, -43.2');
  await page.locator('#location-1').press('Enter');
  await expect(page.locator('#calculate')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#status')).toHaveClass(/error/);
  await page.unroute(ROUTERS);
  // Straight from point to point from now on.
  await mockRouting(page);
  asked.routes.length = 0;
  await page.locator('#calculate').click();
  await routeReady(page);
  expect(asked.routes).not.toEqual([]);
  expect(asked.alignments).toEqual([]);
  // The track away from the stop is the recording's, point by point.
  const track = (await exported(page, 'gpx')).flat();
  expect(track.slice(0, 25)).toEqual(SAVED_ROAD.slice(0, 25));
  expect(track.slice(-25)).toEqual(SAVED_ROAD.slice(-25));
  // And Undo goes back to the whole of it.
  await page.locator('#undo').click();
  await page.locator('#undo').click();
  await expect.poll(() => fields(page)).toEqual(['West end', 'East end']);
  expect(await exported(page, 'gpx')).toEqual([SAVED_ROAD]);
});

test('an imported track is saved and opened again by itself', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize(COMPUTER);
  const asked = await plan(page);
  await choose(page, ARCH);
  await routeReady(page);
  await saveRoute(page);
  await expect(notice(page)).toHaveText('Route saved on this device.');
  // In a document that knows nothing else.
  await page.goto('about:blank');
  await page.goto(`${previewBase}saved`);
  await page.locator('.library-open').click();
  await routeReady(page);
  await expectOnMap(page, SAVED_ROAD, NEW_ONLY);
  await settled(page);
  expect(await exported(page, 'gpx')).toEqual([SAVED_ROAD]);
  expect(asked).toEqual(NOTHING);
});

test('an import nobody saved is asked about before a saved route replaces it', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  await plan(page);
  await choose(page, ARCH);
  await routeReady(page);
  await saveRoute(page);
  await expect(notice(page)).toHaveText('Route saved on this device.');
  // Another file over the saved route is no longer that route.
  await choose(page, file('dip.gpx', gpx([NEW_ROAD], 'Dip')));
  await expect(page.locator('#route-name')).toHaveValue('Dip');
  await openArea(page, 'saved');
  await page.locator('.library-open').click();
  await expect(page.locator('#replace-dialog')).toBeVisible();
  await page.locator('#replace-cancel').click();
  await openArea(page, 'plan');
  await expect(page.locator('#route-name')).toHaveValue('Dip');
});

test('a recording with times opens to be looked at, over the draft as it was, and becomes the route only when asked', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  const asked = await plan(page);
  await choose(page, ARCH);
  await routeReady(page);
  const { hash } = new URL(page.url());
  const recording = activityGpx(ride());
  await choose(page, file('ride.gpx', recording));
  await expect(page.locator('#activity-title')).toHaveText('Morning ride');
  expect(new URL(page.url()).hash).toBe(hash);
  await page.locator('#activity-close').click();
  await expect(page.locator('#activity')).toBeHidden();
  await expect(page.locator('#route-name')).toHaveValue(NAME);
  expect(await exported(page, 'gpx')).toEqual([SAVED_ROAD]);
  await expectOnMap(page, SAVED_ROAD, NEW_ONLY);

  // Its times and sensors stay behind as it becomes the route.
  await choose(page, file('ride.gpx', recording));
  await page.locator('#activity-route').click();
  await expect(page.locator('#route-name')).toHaveValue('Morning ride');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    exportAs(page, 'download'),
  ]);
  const written = await readFile(await download.path(), 'utf8');
  expect(gpxPoints(written)).toEqual(gpxPoints(recording));
  await saveRoute(page);
  await expect(notice(page)).toHaveText('Route saved on this device.');
  const kept = JSON.stringify(await libraryEntry(page, 'routes'));
  for (const text of [written, kept]) {
    expect(text).not.toContain(iso(0).slice(0, 13));
    expect(text).not.toMatch(/<\/ele><(?!\/trkpt)|TrackPoint|"times"|"hr"/);
  }
  expect(asked).toEqual(NOTHING);
});

test('Import works from the keyboard, keeps the focus and waits while the route is locked', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  // From before the page opens: the browser takes a moment to hand choosers
  // over, and one asked for right after the key was sometimes missed.
  page.on('filechooser', (chooser) => void chooser.setFiles(ARCH));
  await plan(page);
  await page.locator('#start-import').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#route-name')).toHaveValue(NAME);
  // The button pressed gave its place to the route's points.
  await expect(page.locator('#start-import')).toBeHidden();
  await expect(page.locator('#import')).toBeFocused();
  await pressMapTool(page, 'lock');
  await expect(page.locator('#import')).toBeDisabled();
  await page.locator('#unlock').click();
  await expect(page.locator('#import')).toBeEnabled();
});

for (const [width, height] of [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 932],
  [568, 320],
  [1280, 800],
  [1920, 1080],
])
  for (const language of ['en-US', 'pt-BR'])
    test(`Import fits before and after a file at ${width}x${height} in ${language}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await plan(page, `?lang=${language}`);
      /** What of the panel and the bar below it is cut or out of its place. */
      const wrong = () =>
        page.evaluate(() => {
          const found: string[] = [];
          if (document.scrollingElement!.scrollWidth > innerWidth)
            found.push('the page scrolls aside');
          const { left, right } = document
            .querySelector('#sheet')!
            .getBoundingClientRect();
          for (const element of document.querySelectorAll<HTMLElement>(
            '#action-bar :is(button, label), #start-options :is(button, span), #summary-notes p',
          )) {
            const box = element.getBoundingClientRect();
            if (box.width <= 1) continue;
            const name = `${element.tagName} ${element.id || element.className}`;
            if (box.left < left - 0.5 || box.right > right + 0.5)
              found.push(`${name} leaves the panel`);
            if (element.scrollWidth > element.clientWidth + 1)
              found.push(`${name} is cut`);
          }
          return found;
        });
      if (await page.locator('#route-panel').isHidden())
        await page.locator('#panel-toggle').click();
      await expect(page.locator('#start-import')).toBeVisible();
      await expect(page.locator('.import-button')).toBeHidden();
      expect(await wrong()).toEqual([]);
      if (width < 760 && height > 500) {
        await drawIn(page, 'DejaVu Sans');
        const openImport = page.locator('#start-import');
        const openBox = (await openImport.boundingBox())!;
        await page.locator('#panel-toggle').click();
        const action = page.locator('.import-button');
        const label =
          language === 'pt-BR' ? 'Importar arquivo' : 'Import a file';
        await expect(action).toHaveText(label);
        await expect(page.locator('#import')).toHaveAccessibleName(label);
        await expect(page.locator('#peek-status')).toHaveText(
          language === 'pt-BR'
            ? 'Defina o início e o destino.'
            : 'Set your start and destination.',
        );
        await expect(action.locator('.action-chevron')).toHaveCount(0);
        const closedBox = (await action.boundingBox())!;
        expect([closedBox.x, closedBox.width]).toEqual([
          openBox.x - 1,
          openBox.width + 2,
        ]);
        expect(closedBox.height).toBeGreaterThanOrEqual(44);
        expect(closedBox.height).toBeLessThan(openBox.height);
        expect(await wrong()).toEqual([]);
        const chooser = page.waitForEvent('filechooser');
        await action.click();
        await (await chooser).setFiles(ARCH);
        await expect(page.locator('#route-name')).toHaveValue(NAME);
        if (await page.locator('#route-panel').isHidden())
          await page.locator('#panel-toggle').click();
      }
      const far = `<wpt lat="-22.5" lon="-43.2"><name>Far</name></wpt>`;
      const near = SAVED_ROAD.slice(2, -2)
        .map(
          ([lat, lon], i) =>
            `<wpt lat="${lat}" lon="${lon}"><name>Place ${i + 1}</name></wpt>`,
        )
        .join('');
      await choose(
        page,
        file(
          'long.gpx',
          gpx([SAVED_ROAD], 'Made-up arch over the north '.repeat(5)).replace(
            '<gpx>',
            `<gpx>${far}${near}`,
          ),
        ),
      );
      await expect(page.locator('#points li')).toHaveCount(50);
      await expect(page.locator('#summary-notes p')).toHaveText(
        language === 'pt-BR'
          ? [
              '1 ponto longe da trilha não foi importado.',
              '29 pontos além do limite de 50 pontos não foram importados.',
            ]
          : [
              '1 point far from the track was not imported.',
              '29 points past the 50-point limit were not imported.',
            ],
      );
      expect(await wrong()).toEqual([]);
    });

// While a file is read, which holds the page still when it is a long one, the
// status says so.
const READING = { 'en-US': 'Reading file…', 'pt-BR': 'Lendo arquivo…' };
/** Where the status is seen: on the handle of a phone's sheet, or in the
 * panel. */
const statusSeen = async (page: Page) =>
  (await page.locator('#peek-status').isVisible()) ? '#peek-status' : '#status';
interface Reading {
  /** What the status said, frame after frame, each once in a row. */
  frames: string[];
  /** Each document read: the words of the last frame before it, and what the
   * browser says called the task that it held still. */
  documents: { words: string; task: string }[];
}
/** Watches the status by frame, and makes each XML document slow to read. */
const watchReading = (page: Page) =>
  page.addInitScript(() => {
    const reading: Reading = { frames: [], documents: [] };
    Object.assign(window, { reading });
    const look = () => {
      const words =
        [...document.querySelectorAll('#peek-status, #status')].find((e) =>
          e.checkVisibility(),
        )?.textContent ?? '';
      if (words !== reading.frames.at(-1)) reading.frames.push(words);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with this
    const parse = DOMParser.prototype.parseFromString;
    DOMParser.prototype.parseFromString = function (...given) {
      if (given[1] !== 'application/xml') return parse.apply(this, given);
      const words = reading.frames.at(-1) ?? '';
      const from = performance.now();
      while (performance.now() - from < 400);
      new PerformanceObserver((list, observer) => {
        for (const { scripts } of list.getEntries() as unknown as {
          scripts: { invoker: string; startTime: number; duration: number }[];
        }[])
          for (const { invoker, startTime, duration } of scripts)
            if (startTime <= from && startTime + duration >= from + 400) {
              reading.documents.push({ words, task: invoker });
              observer.disconnect();
            }
      }).observe({ type: 'long-animation-frame', buffered: true });
      return parse.apply(this, given);
    };
  });
const reading = (page: Page) =>
  page.evaluate(() => (window as unknown as { reading: Reading }).reading);
/** The browser gives a file's bytes only once `come` is called on the page. */
const holdFiles = (page: Page) =>
  page.addInitScript(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with this
    const read = File.prototype.arrayBuffer;
    const waiting: (() => void)[] = [];
    Object.assign(window, {
      come: () => waiting.splice(0).forEach((go) => go()),
    });
    File.prototype.arrayBuffer = async function () {
      await new Promise<void>((go) => waiting.push(go));
      return read.call(this);
    };
  });
const come = (page: Page) =>
  page.evaluate(() => (window as unknown as { come: () => void }).come());
/** As the browser does with a page that nobody sees: no frame comes. */
const noFrames = (page: Page) =>
  page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
  });

const RIDE = file('ride.gpx', activityGpx(ride()));
for (const [device, viewport] of [
  ['a computer', COMPUTER],
  ['a phone', PHONE],
] as const)
  test(`the words that a file is being read are painted before it holds ${device} still`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize(viewport);
    await watchReading(page);
    await plan(page);
    for (const [i, chosen] of [
      ARCH,
      file('arch.tcx', tcx(SAVED_ROAD)),
      RIDE,
    ].entries()) {
      await choose(page, chosen);
      await expect
        .poll(async () => (await reading(page)).documents.length)
        .toBe(i + 1);
      const { words, task } = (await reading(page)).documents[i];
      expect(words, chosen.name).toBe(READING['en-US']);
      // In a task of its own: a frame's callback runs before its painting.
      expect(task, chosen.name).toBe('TimerHandler:setTimeout');
      await expect(page.locator('#status')).not.toHaveText(READING['en-US']);
    }
    await expect(page.locator('#activity-replay')).toBeVisible();
  });

for (const [way, chosen] of [
  ['a FIT', file('arch.fit', FIT_ARCH)],
  ['a compressed GPX', file('arch.gpx.gz', gzipSync(ARCH.buffer))],
] as const)
  test(`${way} chosen by the button of the empty planner says that it is read`, async ({
    page,
  }) => {
    await page.setViewportSize(COMPUTER);
    await watchReading(page);
    await plan(page);
    const chooser = page.waitForEvent('filechooser');
    await page.locator('#start-import').click();
    await (await chooser).setFiles(chosen);
    await expect(page.locator('#route-name')).toHaveValue(NAME);
    await expect(page.locator('#status')).toHaveText('Route ready.');
    expect((await reading(page)).frames.slice(-2)).toEqual([
      READING['en-US'],
      'Route ready.',
    ]);
  });

test('a file chosen before React says that it is read, once the app takes it', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  await watchReading(page);
  await closeNetwork(page);
  const react = await withoutReact(page);
  await page.goto(`${previewBase}plan`, { waitUntil: 'commit' });
  await choose(page, ARCH);
  react();
  await expect(page.locator('#route-name')).toHaveValue(NAME);
  await expect
    .poll(async () => (await reading(page)).documents.map((d) => d.words))
    .toEqual([READING['en-US']]);
  await expect(page.locator('#status')).toHaveText('Route ready.');
});

test('no ending of a file leaves the words that it is read', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize(COMPUTER);
  await holdFiles(page);
  await plan(page, encodeState(EDITED));
  await routeReady(page);
  const status = page.locator('#status');

  // One that is no good, for each reason.
  for (const [what, chosen, message] of INVALID) {
    await choose(page, chosen);
    if (chosen.buffer.length <= 10_000_000) {
      await expect(status, what).toHaveText(READING['en-US']);
      await expect(status, what).not.toHaveClass(/error/);
      await come(page);
    }
    await expect(status, what).toHaveText(message);
  }
  // Another in its place, refused at once: the first one says nothing more.
  await choose(page, ARCH);
  await expect(status).toHaveText(READING['en-US']);
  const [, large, tooLarge] = INVALID.at(-1)!;
  await choose(page, large);
  await expect(status).toHaveText(tooLarge);
  await come(page);
  await settled(page);
  await expect(status).toHaveText(tooLarge);
  await expect(page.locator('#route-name')).not.toHaveValue(NAME);

  // An edit meanwhile says its own; the file, once it comes, replaces it.
  await choose(page, ARCH);
  await expect(status).toHaveText(READING['en-US']);
  await page.locator('#reverse').click();
  await expect(status).toHaveText(/^Route ready\./);
  await come(page);
  await expect(page.locator('#route-name')).toHaveValue(NAME);
  await expect(status).toHaveText('Route ready.');

  // Locked meanwhile: the route stays, and that is what is said.
  await choose(page, file('dip.gpx', gpx([NEW_ROAD], 'Dip')));
  await expect(status).toHaveText(READING['en-US']);
  await pressMapTool(page, 'lock');
  await come(page);
  await expect(status).toHaveText('Route locked. Unlock editing to change it.');
  await expect(page.locator('#route-name')).toHaveValue(NAME);
});

test('an edit while a file is held says its own, and the words come back before the reading', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  await watchReading(page);
  await holdFiles(page);
  await plan(page, encodeState(EDITED));
  await routeReady(page);
  await choose(page, ARCH);
  await expect(page.locator('#status')).toHaveText(READING['en-US']);
  await page.locator('#reverse').click();
  await expect(page.locator('#status')).toHaveText(/^Route ready\./);
  await come(page);
  await expect
    .poll(async () => (await reading(page)).documents.map((d) => d.words))
    .toEqual([READING['en-US']]);
});

test('a file replaced while its words wait for a frame leaves no step of Undo', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  await holdFiles(page);
  await plan(page);
  await noFrames(page);
  await choose(page, file('dip.gpx', gpx([NEW_ROAD], 'Dip')));
  await come(page);
  // Real time, for its bytes to come and the wait for the frame to begin.
  await page.waitForTimeout(300);
  await choose(page, ARCH);
  await come(page);
  await page.waitForTimeout(300);
  // Both waits end at once, the first file's before.
  await setHidden(page, true);
  await expect(page.locator('#route-name')).toHaveValue(NAME);
  await page.locator('#undo').click();
  await expect.poll(() => fields(page)).toEqual(['', '']);
  await expect(page.locator('#undo')).toBeDisabled();
});

test('a route file chosen as an activity opened leaves what was said before', async ({
  page,
}) => {
  await page.setViewportSize(COMPUTER);
  await watchReading(page);
  await plan(page);
  await choose(page, RIDE);
  await expect(page.locator('#activity-replay')).toBeVisible();
  // From a file list left open: the button itself is away by now.
  await choose(page, ARCH);
  await expect.poll(async () => (await reading(page)).documents.length).toBe(2);
  await expect(page.locator('#status')).toHaveText(
    'Activity opened. Its times and values stay on this device.',
  );
});

for (const [when, hiddenFirst] of [
  ['hidden before the file is chosen', true],
  ['hidden while its words wait for a frame', false],
] as const)
  test(`a page ${when} reads it all the same`, async ({ page }) => {
    await page.setViewportSize(COMPUTER);
    await holdFiles(page);
    await plan(page);
    if (hiddenFirst) {
      await noFrames(page);
      await setHidden(page, true);
    }
    await choose(page, ARCH);
    await expect(page.locator('#status')).toHaveText(READING['en-US']);
    if (!hiddenFirst) await noFrames(page);
    await come(page);
    if (!hiddenFirst) {
      await page.waitForTimeout(300);
      await expect(page.locator('#status')).toHaveText(READING['en-US']);
      await setHidden(page, true);
    }
    await expect(page.locator('#route-name')).toHaveValue(NAME);
    await expect(page.locator('#status')).toHaveText('Route ready.');
  });

for (const [device, viewport] of [
  ['a computer', COMPUTER],
  ['a phone', PHONE],
] as const)
  test(`a screen reader on ${device} hears once that a file is read, then how it ended`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await holdFiles(page);
    await plan(page);
    await hearPage(page);
    await choose(page, ARCH);
    await expect.poll(() => said(page)).toEqual([READING['en-US']]);
    await come(page);
    await expect.poll(() => said(page)).toContain(NOTICE);
    await settled(page);
    const heard = await said(page);
    expect(heard.filter((words) => words === READING['en-US'])).toHaveLength(1);
    expect(heard.filter((words) => words === NOTICE)).toHaveLength(1);
    // One that fails: its words, then why.
    const [, chosen, message] = INVALID[0];
    await choose(page, chosen);
    await expect
      .poll(async () => (await said(page)).at(-1))
      .toBe(READING['en-US']);
    await come(page);
    await expect.poll(async () => (await said(page)).at(-1)).toBe(message);
    expect((await said(page)).slice(heard.length)).toEqual([
      READING['en-US'],
      message,
    ]);
  });

for (const language of ['en-US', 'pt-BR'] as const)
  test(`the words that a file is read show whole at every width (${language})`, async ({
    page,
  }) => {
    await holdFiles(page);
    await plan(page, `?lang=${language}`);
    await choose(page, ARCH);
    for (const [width, height] of [
      [320, 568],
      [360, 740],
      [390, 844],
      [430, 932],
      [844, 390],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      const seen = await statusSeen(page),
        status = page.locator(seen);
      await expect(status).toHaveText(READING[language]);
      // The words alone: nothing drawn beside them.
      await expect(status.locator('svg, img, progress')).toHaveCount(0);
      expect(await fitsWidth(page, seen), `${width}px`).toEqual({
        inside: true,
        whole: true,
        page: true,
      });
    }
  });
