import { test, expect, type Page } from '@playwright/test';
import type { Language } from '../src/languages';
import { readFile } from 'node:fs/promises';
import { encodeState, type Coord } from '../src/core';
import {
  base,
  exportAs,
  holdRequests,
  mockRouting,
  openTab,
  openTripOptions,
  osrmFirstState,
  setLanguage,
  serverFailure,
  fitsWidth,
  hearSnackbar,
  heard,
  SNACKBAR_SIZES,
} from './app-helpers';
import { road, segmentsGpx } from './local-frame';
import { mapReady, mockBasemap } from './map-helpers';
import { weatherResponse } from './weather-fixture';

/**
 * Print route (#25): the sheet builds the pages from what the page has
 * (steps, the profile Elevation loaded, the cards Weather shows) as whole
 * sheets, a folded booklet or the 8-page pocket book, and hands them to the
 * browser's print. Routing, weather, elevation and the base map are mocked.
 */
const step = (
  name: string,
  distance: number,
  type: string,
  modifier: string | undefined,
  location: number[],
) => ({
  name,
  distance,
  duration: distance / 10,
  mode: 'driving',
  maneuver: { type, ...(modifier ? { modifier } : {}), location },
  geometry: { coordinates: [location] },
});
const LEGS = [
  {
    steps: [
      step('Rue de Rivoli', 400, 'depart', undefined, [2.35, 48.85]),
      step('Avenue de la Grande Armée', 1200, 'turn', 'right', [2.34, 48.84]),
      step(
        'Boulevard Périphérique',
        2800,
        'roundabout',
        'straight',
        [2.3, 48.82],
      ),
      step('A6', 9600, 'fork', 'slight right', [2.28, 48.8]),
      step('Route de Chartres', 6400, 'turn', 'left', [2.12, 48.71]),
      step('', 0, 'arrive', undefined, [2.1, 48.7]),
    ],
  },
  {
    steps: [
      step('Route de Chartres', 200, 'depart', undefined, [2.1, 48.7]),
      step('D 988', 8900, 'turn', 'right', [2.09, 48.69]),
      step('Rue du Lac', 7700, 'turn', 'slight left', [2.02, 48.56]),
      step('', 0, 'arrive', undefined, [2.0, 48.5]),
    ],
  },
];

async function setup(page: Page) {
  await page.clock.setFixedTime(new Date('2026-11-07T10:00:00Z'));
  await page.addInitScript(() => {
    localStorage.setItem('detect-region', 'off');
    localStorage.setItem('auto-departure', 'off');
    localStorage.setItem('distance-units', 'metric');
    // The browser's print dialog is replaced by a counter.
    window.print = () => {
      const w = window as unknown as { printed?: number };
      w.printed = (w.printed ?? 0) + 1;
    };
  });
  const requests: string[] = [];
  await page.route('https://**/*', (r) => {
    requests.push(r.request().url());
    return r.fulfill({ status: 204 });
  });
  await mockBasemap(page);
  await page.route('**/v1/forecast?**', (r) =>
    r.fulfill({ json: weatherResponse(new URL(r.request().url())) }),
  );
  await page.route('**/v1/elevation?**', (r) => {
    const lats = new URL(r.request().url()).searchParams
      .get('latitude')!
      .split(',');
    return r.fulfill({
      json: { elevation: lats.map((_, i) => 600 + 300 * Math.sin(i / 9)) },
    });
  });
  await mockRouting(page, { distance: 48200, duration: 6000, legs: LEGS });
  return requests;
}

async function openRoute(
  page: Page,
  lang: Language,
  long = false,
  name = long ? 'A very long route name '.repeat(6).trim() : 'Lake loop',
) {
  const state = osrmFirstState();
  state.name = name;
  state.points = [
    {
      name: long ? 'Town square '.repeat(12).trim() : 'Town square',
      coord: [48.85, 2.35],
    },
    { name: 'Gas station on the hill', coord: [48.7, 2.1] },
    { name: 'Lookout over the lake', coord: [48.5, 2.0] },
  ];
  await page.goto(
    `${base}${lang === 'pt-BR' ? '?lang=pt-BR' : ''}${encodeState(state)}`,
  );
  if (lang === 'en-US') await setLanguage(page, 'en-US');
  await expect(page.locator('#print-route')).toBeEnabled({ timeout: 15000 });
  await mapReady(page);
}

/** Weather and the elevation profile, loaded as the traveler would. */
async function loadAnalyses(page: Page) {
  await openTripOptions(page);
  await page.locator('#departure').fill('2026-11-08T07:00');
  await page.locator('#departure').press('Tab');
  await openTab(page, 'weather-section');
  await expect(page.locator('#weather-result')).toBeVisible({ timeout: 15000 });
  await openTab(page, 'elevation');
  await expect(page.locator('#elevation-chart svg').first()).toBeVisible({
    timeout: 15000,
  });
}

/**
 * Chooses a segmented option by its visible label, as a traveler taps it,
 * rather than forcing a click on the hidden radio, which a layout change
 * while the sheet renders could send elsewhere.
 */
async function choose(page: Page, name: string, value: string) {
  const radio = page.locator(`input[name="print-${name}"][value="${value}"]`);
  await page.locator('label').filter({ has: radio }).click();
  await expect(radio).toBeChecked();
}
/** The sheet is open (loaded on its first use) and its PDF is built. */
async function ready(page: Page) {
  await expect(page.locator('#print-dialog')).toBeVisible();
  await expect(page.locator('#print-download')).toBeEnabled({ timeout: 30000 });
}

/** Downloads the PDF and reads its pages' sizes and image sizes. */
async function downloadPdf(page: Page) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#print-download').click(),
  ]);
  const bytes = await readFile(await download.path());
  const text = bytes.toString('latin1');
  return {
    name: download.suggestedFilename(),
    bytes,
    header: text.slice(0, 8),
    boxes: [...text.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)].map(
      (m) => [Number(m[1]), Number(m[2])],
    ),
    images: [...text.matchAll(/\/Width (\d+) \/Height (\d+)/g)].map((m) => [
      Number(m[1]),
      Number(m[2]),
    ]),
  };
}

/** Pages whose content runs past their own box, by page number. */
function overflowing(page: Page) {
  return page.locator('#print-document .print-page').evaluateAll((pages) =>
    pages.flatMap((p, i) => {
      // Offsets, not screen boxes: the spreads and the pocket's top row are
      // turned.
      const body = p.querySelector<HTMLElement>('.print-body')!;
      const below = [...body.children].some(
        (e) =>
          (e as HTMLElement).offsetTop + (e as HTMLElement).offsetHeight >
          body.clientHeight + 1,
      );
      // A number wider than its card or line is cut.
      const cut = [
        ...p.querySelectorAll<HTMLElement>(
          '.print-stat strong, .print-stat-list dd',
        ),
      ].some((e) => e.scrollWidth > e.clientWidth + 1);
      return below || cut || body.scrollHeight > body.clientHeight + 1
        ? [i + 1]
        : [];
    }),
  );
}

test('a road attributes status that changes after the sheet is ready does not build it again', async ({
  page,
}) => {
  await setup(page);
  // The terrain profile asks for the road attributes, to level tunnels and
  // bridges; their request waits.
  const trace = await holdRequests(
    page,
    (url) => url.endsWith('/trace_attributes'),
    (r) => r.fulfill({ status: 204 }),
  );
  await openRoute(page, 'en-US');
  await loadAnalyses(page);
  await expect.poll(() => trace.held.length).toBe(1);
  await exportAs(page, 'print-route');
  await ready(page);
  await page.evaluate(() => {
    const w = window as unknown as { shown: string[] };
    w.shown = [];
    const status = document.getElementById('print-status')!;
    new MutationObserver(() => w.shown.push(status.textContent ?? '')).observe(
      status,
      { childList: true, characterData: true, subtree: true },
    );
  });
  // The attributes fail: only their status changes, and the sheet stays.
  const answered = page.waitForEvent('requestfinished', (r) =>
    r.url().endsWith('/trace_attributes'),
  );
  await trace.held[0].fulfill(serverFailure);
  await answered;
  await page.waitForTimeout(1500);
  expect(
    await page.evaluate(() => (window as unknown as { shown: string[] }).shown),
  ).toEqual([]);
  await expect(page.locator('#print-download')).toBeEnabled();
});

test('Print route makes a PDF of a booklet or a pocket book (#25)', async ({
  page,
}) => {
  const requests = await setup(page);
  await openRoute(page, 'en-US');
  await loadAnalyses(page);
  await exportAs(page, 'print-route');
  await ready(page);
  // A booklet: pages in fours, two to a side of an A4 sheet.
  const pages = await page.locator('#print-document .print-page').count();
  expect(pages % 4).toBe(0);
  await expect(page.locator('#print-preview .print-thumb')).toHaveCount(pages);
  await expect(page.locator('#print-pages')).toHaveText(
    `${pages / 4} sheets, ${pages} pages`,
  );
  const cover = page.locator('#print-document .print-page').first();
  await expect(cover).toContainText('Lake loop');
  await expect(cover).toContainText('© OpenStreetMap © OpenMapTiles');
  const document = page.locator('#print-document');
  await expect(document).toContainText('Elevation profile');
  await expect(document).toContainText('Turn right');
  await expect(document).toContainText('The directions follow traffic rules.');
  await expect(document).toContainText('Weather data by Open-Meteo');
  // The sun, the wind's direction and the route's link as a QR code.
  await expect(document).toContainText('Sunrise');
  await expect(document).toContainText('from East');
  await expect(
    page
      .locator('#print-document .print-page')
      .last()
      .locator('.print-qr-code'),
  ).toHaveCount(1);
  // The PDF: one A4 portrait page per side of a sheet, each one image of
  // the sheet at print resolution.
  let pdf = await downloadPdf(page);
  expect(pdf.name).toBe('lake-loop.pdf');
  expect(pdf.header).toBe('%PDF-1.4');
  expect(pdf.boxes).toEqual(
    Array.from({ length: pages / 2 }, () => [595.28, 841.89]),
  );
  for (const [w, h] of pdf.images) {
    expect(w).toBe(1654);
    expect(h).toBe(2339);
  }
  await expect(page.locator('#print-dialog')).toBeHidden();
  // The pocket book: 8 pages on one sheet.
  await exportAs(page, 'print-route');
  await choose(page, 'format', 'pocket');
  await ready(page);
  await expect(page.locator('#print-document .print-page')).toHaveCount(8);
  await expect(page.locator('#print-pages')).toHaveText('1 sheet, 8 pages');
  pdf = await downloadPdf(page);
  expect(pdf.boxes).toEqual([[595.28, 841.89]]);
  // Line draws the track alone: no map is asked for.
  await exportAs(page, 'print-route');
  await choose(page, 'map', 'line');
  await ready(page);
  await expect(page.locator('#print-document .print-map-base')).toHaveCount(0);
  await expect(page.locator('#print-document .print-scale')).toHaveCount(1);
  // Nothing was asked for printing but the map style and tiles.
  expect(requests.filter((url) => /open-meteo/.test(url))).toEqual([]);
});

test('a title without spaces between its words prints on each of its lines', async ({
  page,
}) => {
  // Long enough for two lines in any font, as CI's, which has none for it.
  const title = '山の上の灯台までゆっくり走る海沿いの長い道の記録です'.repeat(
    3,
  );
  await setup(page);
  await page.addInitScript(() => {
    const drawn: { text: string; y: number }[] = [];
    Object.assign(window, { drawn });
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with this
    const draw = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y) {
      drawn.push({ text, y });
      draw.call(this, text, x, y);
    };
  });
  await openRoute(page, 'en-US', false, title);
  await exportAs(page, 'print-route');
  await ready(page);
  const lines = await page.evaluate((title) => {
    const { drawn } = window as unknown as {
      drawn: { text: string; y: number }[];
    };
    return drawn.filter(
      ({ text, y }, i) =>
        text &&
        drawn[i + 1] &&
        title.startsWith(text + drawn[i + 1].text) &&
        drawn[i + 1].y > y + 10,
    ).length;
  }, title);
  expect(lines).toBeGreaterThan(0);
});

test('a cancelled share of the PDF says nothing and leaves Print route open', async ({
  page,
}) => {
  // A device that shares files, where the share is cancelled.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', {
      value: () => Promise.reject(new DOMException('', 'AbortError')),
    });
  });
  await setup(page);
  await openRoute(page, 'en-US');
  await exportAs(page, 'print-route');
  await ready(page);
  const line = await page.locator('#status').textContent();
  await page.locator('#print-share').click();
  await page.waitForTimeout(500);
  await expect(page.locator('#print-dialog')).toBeVisible();
  await expect(page.locator('#snackbar .snackbar-bar')).toHaveCount(0);
  await expect(page.locator('#status')).toHaveText(line!);
});

test('Print route without weather or a profile leaves them out (#25)', async ({
  page,
}) => {
  await setup(page);
  await openRoute(page, 'en-US');
  await exportAs(page, 'print-route');
  await ready(page);
  await expect(page.locator('#print-weather')).toBeDisabled();
  await expect(page.locator('#print-weather-hint')).toHaveText(
    'Open Weather with a departure to include it',
  );
  await expect(page.locator('#print-document')).not.toContainText(
    'Elevation profile',
  );
  await expect(page.locator('#print-profile')).toBeDisabled();
  await expect(page.locator('#print-profile-hint')).toHaveText(
    'Open Elevation to include it',
  );
  // What the points leave on their page becomes notes lines.
  await expect(
    page.locator('#print-document .print-page').nth(2).locator('.print-fill'),
  ).toHaveCount(1);
  await page.locator('#print-steps').uncheck({ force: true });
  await ready(page);
  await expect(page.locator('#print-document')).not.toContainText(
    'Turn by turn',
  );
});

test('a forecast that arrives while the sheet is open is offered (#25)', async ({
  page,
}) => {
  await setup(page);
  // The forecast is held until the sheet is open.
  let release = () => undefined as void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/v1/forecast?**', async (r) => {
    await held;
    return r.fulfill({ json: weatherResponse(new URL(r.request().url())) });
  });
  await openRoute(page, 'en-US');
  await openTripOptions(page);
  await page.locator('#departure').fill('2026-11-08T07:00');
  await page.locator('#departure').press('Tab');
  await exportAs(page, 'print-route');
  await ready(page);
  await expect(page.locator('#print-weather')).toBeDisabled();
  release();
  await expect(page.locator('#print-weather')).toBeEnabled({ timeout: 15000 });
  await expect(page.locator('#print-weather')).toBeChecked();
  await ready(page);
  await expect(page.locator('#print-document')).toContainText(
    'Weather on the way',
  );
});

test('marks on an out-and-back do not overlap on the printed maps (#25)', async ({
  page,
}) => {
  await setup(page);
  const state = osrmFirstState();
  state.name = 'There and back';
  state.points = [
    { name: 'Town square', coord: [48.85, 2.35] },
    { name: 'Lookout', coord: [48.5, 2.0] },
    { name: 'Town square', coord: [48.85, 2.35] },
  ];
  await page.goto(base + encodeState(state));
  await setLanguage(page, 'en-US');
  await expect(page.locator('#print-route')).toBeEnabled({ timeout: 15000 });
  await mapReady(page);
  await loadAnalyses(page);
  await exportAs(page, 'print-route');
  await ready(page);
  const gaps = await page
    .locator('#print-document .print-map-marks')
    .evaluateAll((maps: Element[]) =>
      maps.map((svg) => {
        const centers = [...svg.querySelectorAll('g[transform]')].map((g) =>
          (g.getAttribute('transform') ?? '')
            .match(/[-\d.]+/g)!
            .slice(0, 2)
            .map(Number),
        );
        let least = Infinity;
        centers.forEach(([x, y], i) =>
          centers.slice(0, i).forEach(([ox, oy]) => {
            least = Math.min(least, Math.hypot(x - ox, y - oy));
          }),
        );
        return {
          weather: svg.querySelector('.print-weather-mark') !== null,
          least,
        };
      }),
    );
  expect(gaps.some((m) => m.weather)).toBe(true);
  for (const map of gaps)
    expect(map.least).toBeGreaterThanOrEqual(map.weather ? 103.9 : 53.9);
});

test('the printed wind arrows show the strength, by color and by thickness', async ({
  page,
}) => {
  await setup(page);
  // A headwind on the way south that is stronger at each card.
  const speeds = [12, 25, 42, 70];
  await page.route('**/v1/forecast?**', (r) => {
    const rows = weatherResponse(new URL(r.request().url()));
    rows.forEach(({ hourly }, i) => {
      hourly.wind_speed_10m.fill(speeds[i % speeds.length]);
      hourly.wind_direction_10m.fill(200);
    });
    return r.fulfill({ json: rows });
  });
  await openRoute(page, 'en-US');
  await loadAnalyses(page);
  await exportAs(page, 'print-route');
  await ready(page);
  const arrows = () =>
    page.locator('#print-document .print-wind').evaluateAll((all) =>
      all.slice(0, 4).map((arrow) => {
        const { stroke, strokeWidth, strokeDasharray } =
          getComputedStyle(arrow);
        return [stroke, strokeWidth, strokeDasharray];
      }),
    );
  await choose(page, 'map', 'color');
  await ready(page);
  expect(await arrows()).toEqual([
    ['rgb(83, 97, 112)', '4px', 'none'],
    ['rgb(133, 96, 19)', '8px', 'none'],
    ['rgb(154, 34, 39)', '12px', 'none'],
    ['rgb(154, 34, 39)', '12px', 'none'],
  ]);
  await choose(page, 'map', 'gray');
  await ready(page);
  expect(await arrows()).toEqual([
    ['rgb(17, 17, 17)', '4px', 'none'],
    ['rgb(17, 17, 17)', '8px', 'none'],
    ['rgb(17, 17, 17)', '12px', 'none'],
    ['rgb(17, 17, 17)', '12px', 'none'],
  ]);
  // The rows say it in words, with or without color.
  const document = page.locator('#print-document');
  for (const wind of [
    'Light headwind · 12 km/h, from South',
    'Moderate headwind · 25 km/h, from South',
    'Strong headwind · 42 km/h, from South',
    'Very strong headwind · 70 km/h, from South',
  ])
    await expect(document).toContainText(wind);
  await expect(document).toContainText(
    'Arrows: where the wind blows, thicker when stronger.',
  );
});

for (const lang of ['en-US', 'pt-BR'] as const)
  test(`printed pages keep their content inside the page: ${lang} (#25)`, async ({
    page,
  }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 320, height: 640 });
    await setup(page);
    await page.addInitScript(() =>
      localStorage.setItem('distance-units', 'imperial'),
    );
    await openRoute(page, lang, true);
    await loadAnalyses(page);
    await exportAs(page, 'print-route');
    await ready(page);
    // The sheet fits a 320 px phone.
    expect(
      await page
        .locator('#print-dialog')
        .evaluate((d) => d.scrollWidth <= d.clientWidth),
    ).toBe(true);
    for (const format of ['booklet', 'pocket']) {
      await choose(page, 'format', format);
      await ready(page);
      expect(await overflowing(page), format).toEqual([]);
    }
  });

test('Print route lists the Attention stretches already loaded and says what is not (#43)', async ({
  page,
}) => {
  const requests = await setup(page);
  await openRoute(page, 'en-US');
  // Nothing loaded and no departure: no stretch to print.
  await exportAs(page, 'print-route');
  await ready(page);
  await expect(page.locator('#print-attention')).toBeDisabled();
  await expect(page.locator('#print-attention-hint')).toHaveText(
    'Tap Attention in the panel to include it',
  );
  await expect(page.locator('#print-loaded-hint')).toBeVisible();
  await page.locator('#print-close').click();
  // The profile gives the grades; the surface is still unknown (its request
  // answers nothing). Leaving at 15:30 in November runs into the dark, known
  // on the device.
  await loadAnalyses(page);
  await openTripOptions(page);
  await page.locator('#departure').fill('2026-11-08T15:30');
  await page.locator('#departure').press('Tab');
  const asked = requests.length;
  await exportAs(page, 'print-route');
  await ready(page);
  await expect(page.locator('#print-attention')).toBeEnabled();
  await expect(page.locator('#print-attention')).toBeChecked();
  await expect(page.locator('#print-attention-hint')).toHaveText(
    /^\d+ stretch(es)?; grades and surface once loaded$/,
  );
  const part = page.locator('#print-document .print-page').filter({
    has: page.locator('.print-part-title', {
      hasText: /^(Attention|Atenção)$/,
    }),
  });
  await expect(part).toHaveCount(1);
  await expect(
    part.locator('.print-step-instruction', { hasText: /^Dark$/ }),
  ).not.toHaveCount(0);
  await expect(part.locator('.print-step-road').first()).toHaveText(
    /^\d+([.,]\d)?\s?km$/,
  );
  await expect(part).toContainText('Surface not loaded.');
  expect(await overflowing(page)).toEqual([]);
  await page.locator('#print-close').click();
  await setLanguage(page, 'pt-BR');
  await exportAs(page, 'print-route');
  await ready(page);
  await expect(page.locator('#print-attention-hint')).toHaveText(
    /^\d+ trechos?; inclinações e pavimento depois de carregados$/,
  );
  await expect(page.locator('#print-loaded-hint')).toHaveText(
    'Pavimento, travessias e acostamento entram na impressão depois de carregados no mapa.',
  );
  // The pocket book keeps the part, on one page.
  await choose(page, 'format', 'pocket');
  await ready(page);
  await expect(part).toHaveCount(1);
  expect(await overflowing(page)).toEqual([]);
  // Left out on request.
  await page.locator('#print-attention').uncheck({ force: true });
  await ready(page);
  await expect(part).toHaveCount(0);
  // Printing asked for no elevation or route: the stretches are those the
  // page had.
  expect(
    requests.slice(asked).filter((url) => /v1\/elevation|\/route/.test(url)),
  ).toEqual([]);
});

/** A printed elevation profile's SVG path, as its subpaths' points. */
const parsePath = (d: string) =>
  d
    .split('M')
    .filter(Boolean)
    .map((part) => ({
      points: [...part.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [
        Number(m[1]),
        Number(m[2]),
      ]),
      // `Z` closes it.
      closed: part.trim().endsWith('Z'),
    }));
/**
 * Imports `segments` as a GPX track with the elevations `ele` gives, opens
 * Elevation and Print route, and reads the printed profile: its line, area
 * and climb highlights, and the figure's height.
 */
async function printedProfile(
  page: Page,
  lang: Language,
  segments: Coord[][],
  ele: (segment: number, point: number) => number,
) {
  await setup(page);
  // Keep the imported elevations and geometry; no matching answer.
  await page.route('**/trace_route', (r) => r.fulfill({ status: 204 }));
  await page.goto(`${base}plan${lang === 'pt-BR' ? '?lang=pt-BR' : ''}`);
  if (lang === 'en-US') await setLanguage(page, 'en-US');
  await mapReady(page);
  await page.locator('#import').setInputFiles({
    name: 'climb-at-break.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(segmentsGpx(segments, ele)),
  });
  await openTab(page, 'elevation');
  await expect(page.locator('#elevation .climb')).toHaveCount(1);
  await exportAs(page, 'print-route');
  await ready(page);
  const figure = page.locator('#print-document .print-profile');
  const paths = (cls: string) =>
    figure
      .locator(`path.${cls}`)
      .evaluateAll((all) => all.map((p) => p.getAttribute('d')!));
  return {
    line: (await paths('print-profile-line')).map(parsePath)[0],
    area: (await paths('print-profile-area')).map(parsePath)[0],
    highlights: (await paths('print-profile-climb')).map(parsePath),
    height: await figure.evaluate(
      (svg) => (svg as SVGSVGElement).viewBox.baseVal.height,
    ),
  };
}
/** The Ascent card of the printed route. */
const printedAscent = (page: Page, lang: Language) =>
  page.locator('#print-document .print-stat').filter({
    hasText: lang === 'pt-BR' ? 'Subida' : 'Ascent',
  });

/**
 * A climb from 100 to 220 m ending where a flat segment at 500 m starts, at
 * the same along-track distance (#448), and the same climb alone.
 */
for (const [lang, separate] of [
  ['pt-BR', true],
  ['en-US', false],
] as const)
  test(`the printed profile fills each GPX segment down to its own base: ${separate ? 'two segments' : 'one segment'} (#448)`, async ({
    page,
  }) => {
    const climb = road(0, 1400, 25);
    const segments = separate ? [climb, road(0, 1000, 25, 1500)] : [climb];
    const { line, area, highlights, height } = await printedProfile(
      page,
      lang,
      segments,
      (s, i) => (s ? 500 : 100 + (120 * i) / (climb.length - 1)),
    );
    expect(line).toHaveLength(segments.length);
    expect(area).toHaveLength(segments.length);
    area.forEach((part, s) => {
      // The segment's own line, then straight down and back along the base.
      const own = line[s].points;
      expect.soft(part.closed).toBe(true);
      expect.soft(part.points.slice(0, own.length)).toEqual(own);
      expect.soft(part.points.slice(own.length)).toEqual([
        [own.at(-1)![0], height],
        [own[0][0], height],
      ]);
    });
    // The climb's highlight keeps to its segment: no step up at the break.
    expect(highlights).toHaveLength(1);
    const [{ points }] = highlights[0];
    const first = line[0].points.map(String);
    expect.soft(points.filter((p) => !first.includes(String(p)))).toEqual([]);
    await expect(printedAscent(page, lang)).toContainText('120 m');
  });

/**
 * The hill of the share image's test (#448): a climb from 100 to 200 m whose
 * summit ends the first segment, at the distance where a flat segment at
 * 500 m starts; and the same hill alone.
 */
for (const [lang, separate] of [
  ['pt-BR', true],
  ['en-US', false],
] as const)
  test(`the printed climb ends at its summit, not at the next segment: ${separate ? 'two segments' : 'one segment'} (#448)`, async ({
    page,
  }) => {
    const hill = road(0, 1000, 250);
    const segments = separate ? [hill, road(0, 1000, 250, 1200)] : [hill];
    const { line, highlights } = await printedProfile(
      page,
      lang,
      segments,
      (s, i) => (s ? 500 : 100 + 25 * i),
    );
    // The whole hill is the climb, and its highlight is the hill's own line.
    expect(highlights).toHaveLength(1);
    expect(highlights[0]).toHaveLength(1);
    expect(highlights[0][0].points).toEqual(line[0].points);
    await expect(printedAscent(page, lang)).toContainText('100 m');
  });

for (const language of ['en-US', 'pt-BR'] as const)
  for (const missing of ['style', 'tiles'] as const)
    test(`the printed route says that its map is missing or incomplete without its ${missing}, in ${language} (#563)`, async ({
      page,
    }) => {
      await setup(page);
      await openRoute(page, language);
      // The connection drops with the planner's map on screen.
      await page.route('https://tiles.openfreemap.org/**', (route) =>
        missing === 'tiles' && route.request().url().includes('/styles/')
          ? route.fallback()
          : route.abort(),
      );
      await hearSnackbar(page);
      await exportAs(page, 'print-route');
      await ready(page);
      await downloadPdf(page);
      const words =
        language === 'pt-BR'
          ? 'Download do PDF iniciado. Um mapa dele não aparece ou está incompleto.'
          : 'PDF download started. A map in it is missing or incomplete.';
      await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
        words,
      );
      await expect.poll(async () => (await heard(page, words)).length).toBe(1);
      for (const { width, height } of SNACKBAR_SIZES) {
        await page.setViewportSize({ width, height });
        expect(await fitsWidth(page, '#snackbar .snackbar-bar')).toEqual({
          inside: true,
          whole: true,
          page: true,
        });
      }
      // Made again with the line alone, which needs no map, it says none is missing.
      await page.locator('#snackbar .snackbar-dismiss').click();
      await expect(page.locator('#snackbar .snackbar-bar')).toHaveCount(0);
      await exportAs(page, 'print-route');
      await ready(page);
      await choose(page, 'map', 'line');
      await expect(page.locator('.print-north-scale').first()).toBeAttached();
      await ready(page);
      await downloadPdf(page);
      await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
        language === 'pt-BR'
          ? 'Download do PDF iniciado.'
          : 'PDF download started.',
      );
    });

for (const language of ['en-US', 'pt-BR'] as const)
  test(`a printed route with its map whole says only that its download started, in ${language} (#563)`, async ({
    page,
  }) => {
    await setup(page);
    await openRoute(page, language);
    await exportAs(page, 'print-route');
    await ready(page);
    await downloadPdf(page);
    await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
      language === 'pt-BR'
        ? 'Download do PDF iniciado.'
        : 'PDF download started.',
    );
  });

test('a map that cannot be put in the PDF is told as missing (#563)', async ({
  page,
}) => {
  await setup(page);
  await openRoute(page, 'en-US');
  // As a browser with no memory left for the picture of a map; the pages,
  // JPEG, are still made.
  await page.evaluate(() => {
    const encode = Object.getOwnPropertyDescriptor(
      HTMLCanvasElement.prototype,
      'toDataURL',
    )!.value as HTMLCanvasElement['toDataURL'];
    HTMLCanvasElement.prototype.toDataURL = function (type, quality) {
      return type === 'image/png'
        ? 'data:,'
        : Reflect.apply(encode, this, [type, quality]);
    };
  });
  await exportAs(page, 'print-route');
  await ready(page);
  await downloadPdf(page);
  await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
    'PDF download started. A map in it is missing or incomplete.',
  );
});
