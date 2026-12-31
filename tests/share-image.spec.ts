import { test, expect, type Page } from '@playwright/test';
import type { Language } from '../src/languages';
import { defaults, encodeState } from '../src/core';
import { activityGpx, ride } from './activity-fixture';
import {
  base,
  exportAs,
  holdRequests,
  mockRouting,
  openTab,
  setLanguage,
  fitsWidth,
  hearSnackbar,
  heard,
  SNACKBAR_SIZES,
} from './app-helpers';
import { road, segmentsGpx } from './local-frame';
import { indexTrack } from '../src/track-position';
import { mapIdle, mapReady, markerOffset, mockBasemap } from './map-helpers';

/**
 * The share image (#45): Route image in the Export menu and Share image in a
 * recorded activity open the sheet, draw the image on the device and save
 * it as a PNG. Every service answers empty, so the image has no weather or
 * climbs to show; the base map and routing are mocked.
 */
async function setup(page: Page) {
  const requests: string[] = [];
  await page.route('https://**/*', (r) => {
    requests.push(r.request().url());
    return r.fulfill({ status: 204 });
  });
  await mockBasemap(page);
  await mockRouting(page);
  await page.addInitScript(() => {
    localStorage.setItem('detect-region', 'off');
    localStorage.setItem('distance-units', 'metric');
    localStorage.setItem('temperature-units', 'celsius');
  });
  return requests;
}
async function openRoute(
  page: Page,
  lang: Language = 'en-US',
  edit: (state: ReturnType<typeof defaults>) => void = () => undefined,
) {
  const state = defaults();
  state.name = 'Lake loop';
  state.points = [
    { name: 'Town square', coord: [48.85, 2.35] },
    { name: 'Lookout', coord: [48.87, 2.4] },
  ];
  edit(state);
  await page.goto(
    `${base}${lang === 'pt-BR' ? '?lang=pt-BR' : ''}${encodeState(state)}`,
  );
  if (lang === 'en-US') await setLanguage(page, 'en-US');
  await expect(page.locator('#share-image')).toBeEnabled({ timeout: 15000 });
  await mapReady(page);
}
const imageDrawn = (page: Page) =>
  expect(page.locator('#share-image-share')).toBeEnabled({ timeout: 20000 });
/** The size of the image the sheet shows, once it is drawn. */
async function previewSize(page: Page) {
  // The sheet is loaded on its first use: open before its image is ready.
  await expect(page.locator('#share-image-dialog')).toBeVisible();
  await imageDrawn(page);
  return page
    .locator('#share-image-preview')
    .evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    });
}
const previewHeight = (page: Page) =>
  page
    .locator('#share-image-preview')
    .evaluate((img: HTMLImageElement) => img.naturalHeight);
const format = (page: Page, value: 'feed' | 'story') =>
  page.locator(`.segmented input[value="${value}"]`).check({
    force: true,
  });

test('Route image draws the route as a pass and saves it as a PNG (#45)', async ({
  page,
}) => {
  const requests = await setup(page);
  await openRoute(page);
  await exportAs(page, 'share-image');
  const sheet = page.locator('#share-image-dialog');
  await expect(sheet).toBeVisible();
  expect(await previewSize(page)).toEqual([1080, 1350]);
  await format(page, 'story');
  await expect.poll(() => previewHeight(page)).toBe(1920);
  // Weather and climbs need data the page does not have: off, with a hint.
  await expect(page.locator('#share-image-weather')).toBeDisabled();
  await expect(page.locator('#share-image-weather')).not.toBeChecked();
  await expect(page.locator('#share-image-climbs')).toBeDisabled();
  // The activity's options belong to activities only.
  await expect(page.locator('#share-image-hr')).toBeHidden();
  // The message carries the route's link.
  await expect(page.locator('#share-image-message')).toHaveValue(/#v2=/);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#share-image-download').click(),
  ]);
  expect(download.suggestedFilename()).toBe('lake-loop.png');
  await expect(sheet).toBeHidden();
  // Nothing is asked for the image but the base map: no elevation or weather.
  expect(
    requests.filter((url) => /open-meteo/.test(url) && /elevation/.test(url)),
  ).toEqual([]);
});

/**
 * Chooses a format in a page that is never idle from then on, as its work
 * fills every frame, and says how long the image takes, in milliseconds of
 * the page's own clock.
 */
async function formatWithoutIdle(page: Page, value: 'feed' | 'story') {
  await page
    .locator('#share-image-share')
    .evaluate((share: HTMLButtonElement) => {
      const frame = () => {
        const end = performance.now() + 32;
        while (performance.now() < end);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      const timed = window as unknown as { made: Promise<number> };
      timed.made = new Promise((resolve) =>
        document.addEventListener(
          'change',
          () => {
            const start = performance.now();
            // Off while the image is made.
            new MutationObserver(() => {
              if (!share.disabled) resolve(performance.now() - start);
            }).observe(share, { attributeFilter: ['disabled'] });
          },
          { capture: true, once: true },
        ),
      );
    });
  await format(page, value);
  return page.evaluate(
    () => (window as unknown as { made: Promise<number> }).made,
  );
}

for (const [from, to, height] of [
  ['feed', 'story', 1920],
  ['story', 'feed', 1350],
] as const)
  test(`from ${from} to ${to}, the image does not wait for an idle page (#567)`, async ({
    page,
  }) => {
    await setup(page);
    await openRoute(page);
    await exportAs(page, 'share-image');
    await previewSize(page);
    await format(page, from);
    await imageDrawn(page);
    // Chromium would start what waits for an idle page, as `toBlob` does,
    // after 1 s.
    expect(await formatWithoutIdle(page, to)).toBeLessThan(1000);
    await expect.poll(() => previewHeight(page)).toBe(height);
  });

test('a format changed while the image is made shows the last one alone (#567)', async ({
  page,
}) => {
  await setup(page);
  await openRoute(page);
  // The image's own view of the map, held until the format has changed.
  const tiles = await holdRequests(
    page,
    (url) => url.includes('tiles.openfreemap.org/planet/'),
    (r) => r.fulfill({ status: 204 }),
  );
  await exportAs(page, 'share-image');
  await expect(page.locator('#share-image-dialog')).toBeVisible();
  await expect.poll(() => tiles.held.length).toBeGreaterThan(0);
  await page.locator('#share-image-preview').evaluate((img) => {
    const shown: number[] = [];
    (window as unknown as { shown: number[] }).shown = shown;
    img.addEventListener('load', () =>
      shown.push((img as HTMLImageElement).naturalHeight),
    );
  });
  for (const value of ['story', 'feed', 'story'] as const)
    await format(page, value);
  await expect(page.locator('#share-image-share')).toBeDisabled();
  tiles.hold = false;
  for (const tile of tiles.held) await tile.fulfill({ status: 204 });
  await imageDrawn(page);
  await expect.poll(() => previewHeight(page)).toBe(1920);
  expect(
    await page.evaluate(() => (window as unknown as { shown: number[] }).shown),
  ).toEqual([1920]);
});

test('Share image of an activity offers each recorded value on its own (#45)', async ({
  page,
}) => {
  const requests = await setup(page);
  await page.goto(`${base}plan`);
  await setLanguage(page, 'en-US');
  await mapReady(page);
  await page.locator('#import').setInputFiles({
    name: 'ride.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(activityGpx(ride())),
  });
  await expect(page.locator('#activity')).toBeVisible();
  await page.locator('#activity-share').click();
  expect(await previewSize(page)).toEqual([1080, 1350]);
  for (const id of ['speed', 'hr', 'cadence', 'power'])
    await expect(page.locator(`#share-image-${id}`)).toBeVisible();
  // The route's options and message are not the activity's.
  await expect(page.locator('#share-image-day')).toBeHidden();
  await expect(page.locator('#share-image-message')).toBeHidden();
  // Leaving the heart rate out draws the image again.
  const before = await page.locator('#share-image-preview').getAttribute('src');
  await page.locator('#share-image-hr').uncheck({ force: true });
  await expect(page.locator('#share-image-preview')).not.toHaveAttribute(
    'src',
    before!,
  );
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#share-image-download').click(),
  ]);
  expect(download.suggestedFilename()).toBe('morning-ride.png');
  // The activity itself is never sent anywhere.
  expect(
    requests.filter((url) => !/tiles\.openfreemap\.org/.test(url)),
  ).toEqual([]);
});

/** A hill whose summit and the start of a higher, flat segment share a distance. */
for (const [lang, width] of [
  ['en-US', 1200],
  ['pt-BR', 390],
] as const)
  test(`the summit at a GPX break stays on its own segment in ${lang} (#448)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await setup(page);
    // Keep the imported elevations and geometry; no matching answer.
    await page.route('**/trace_route', (r) => r.fulfill({ status: 204 }));
    await page.goto(`${base}plan?lang=${lang}`);
    await mapReady(page);
    const segments = [road(0, 1000, 250), road(0, 1000, 250, 1200)];
    await page.locator('#import').setInputFiles({
      name: 'climb-and-gap.gpx',
      mimeType: 'application/gpx+xml',
      buffer: Buffer.from(
        segmentsGpx(segments, (s, i) => (s ? 500 : 100 + 25 * i)),
      ),
    });
    await openTab(page, 'elevation');
    await expect(page.locator('#elevation .climb')).toHaveCount(1);
    await mapIdle(page);
    // Aim just before the break. Both endpoints are equidistant; the first
    // one belongs to the summit, not the start of the higher segment.
    const distance = indexTrack([segments[0]]).total;
    const ratio = (distance - 10) / indexTrack(segments).total;
    const chart = page.locator('#elevation-chart .chart-frame');
    // Again if the chart was drawn anew meanwhile, which starts with no reading.
    await expect(async () => {
      await chart.evaluate((frame, ratio) => {
        const box = frame.querySelector('svg')!.getBoundingClientRect();
        frame.dispatchEvent(
          new PointerEvent('pointermove', {
            bubbles: true,
            clientX: box.left + box.width * ((4 + ratio * 292) / 300),
            clientY: box.top + box.height / 2,
          }),
        );
      }, ratio);
      await expect(page.locator('.elevation-readout')).toContainText('200 m', {
        timeout: 500,
      });
    }).toPass({ timeout: 5000 });
    // The cursor and the climb's summit mark the end of the first segment,
    // not the start of the higher one at the same distance.
    const summit = segments[0].at(-1)!;
    await expect.soft
      .poll(() => markerOffset(page.locator('.chart-cursor'), summit))
      .toBeLessThan(2);
    await page.locator('#elevation .climb').click();
    await mapIdle(page);
    const climbSummit = page.locator('.climb-summit');
    await expect.soft(climbSummit).toHaveCount(1);
    if (await climbSummit.count())
      await expect.soft
        .poll(() => markerOffset(climbSummit, summit))
        .toBeLessThan(2);

    await page.evaluate(() => {
      const proto = CanvasRenderingContext2D.prototype;
      const method = <K extends keyof CanvasRenderingContext2D>(key: K) =>
        Object.getOwnPropertyDescriptor(proto, key)!
          .value as CanvasRenderingContext2D[K];
      const beginPath = method('beginPath'),
        moveTo = method('moveTo'),
        lineTo = method('lineTo'),
        stroke = method('stroke');
      const paths = new WeakMap<CanvasRenderingContext2D, number[][]>();
      const highlights: number[][][] = [];
      Object.assign(window, { climbHighlights: highlights });
      proto.beginPath = function () {
        paths.set(this, []);
        return beginPath.call(this);
      };
      proto.moveTo = function (x, y) {
        paths.get(this)?.push([x, y]);
        return moveTo.call(this, x, y);
      };
      proto.lineTo = function (x, y) {
        paths.get(this)?.push([x, y]);
        return lineTo.call(this, x, y);
      };
      proto.stroke = function (path?: Path2D) {
        if (this.strokeStyle === '#e8603c' && paths.has(this))
          highlights.push(paths.get(this)!);
        Reflect.apply(stroke, this, path ? [path] : []);
      };
    });
    await exportAs(page, 'share-image');
    await previewSize(page);
    const highlights = await page.evaluate(
      () =>
        (window as unknown as { climbHighlights: number[][][] })
          .climbHighlights,
    );
    const climb = highlights.at(-1)!;
    expect.soft(climb).toHaveLength(segments[0].length);
    expect.soft(climb.every(([x], i) => !i || x > climb[i - 1][0])).toBe(true);
  });

/**
 * Text the page draws on canvases from now on, such as the image's title;
 * each finished image (`toDataURL`) adds a mark after its text.
 */
const recordText = (page: Page) =>
  page.addInitScript(() => {
    const drawn: string[] = [];
    (window as unknown as { drawn: string[] }).drawn = drawn;
    const proto = CanvasRenderingContext2D.prototype;
    const fillText = Object.getOwnPropertyDescriptor(proto, 'fillText')!
      .value as (
      this: CanvasRenderingContext2D,
      ...args: Parameters<CanvasRenderingContext2D['fillText']>
    ) => void;
    proto.fillText = function (text, ...rest) {
      drawn.push(String(text));
      fillText.call(this, text, ...rest);
    };
    const toDataURL = Object.getOwnPropertyDescriptor(
      HTMLCanvasElement.prototype,
      'toDataURL',
    )!.value as (
      this: HTMLCanvasElement,
      ...args: Parameters<HTMLCanvasElement['toDataURL']>
    ) => string;
    HTMLCanvasElement.prototype.toDataURL = function (...args) {
      drawn.push('<image>');
      return toDataURL.apply(this, args);
    };
  });
/** The text of the last image made. */
const imageText = (page: Page) =>
  page.evaluate(() => {
    const drawn = (window as unknown as { drawn: string[] }).drawn;
    const end = drawn.lastIndexOf('<image>');
    return drawn.slice(drawn.lastIndexOf('<image>', end - 1) + 1, end);
  });

test('hidden ends leave their names, the link and the whole line out (#438)', async ({
  page,
}) => {
  await setup(page);
  await recordText(page);
  // No name of its own: the automatic title would name both ends.
  await openRoute(page, 'en-US', (state) => (state.name = ''));
  await exportAs(page, 'share-image');
  await imageDrawn(page);
  const message = page.locator('#share-image-message');
  const places = page.locator('#share-image-places');
  const placesLabel = page.locator('label', { has: places });
  await expect(placesLabel).toBeVisible();
  await expect(message).toHaveValue(/^Town square to Lookout\n[\s\S]*#v2=/);
  await expect.poll(() => imageText(page)).toContain('Town square to Lookout');
  await expect(places).toBeChecked();
  await placesLabel.click();
  await expect(places).not.toBeChecked();
  // The image: the neutral title, no name of either end.
  await expect.poll(() => imageText(page)).toContain('Route');
  const drawn = (await imageText(page)).join('\n');
  expect(drawn).not.toMatch(/Town square|Lookout/);
  // The message: the same title, and no link, which carries every point.
  await expect(message).not.toHaveValue(/#v2=|Town square|Lookout/);
  await expect(message).toHaveValue(/^Route\n/);
  await expect(page.locator('#share-image-message-hint')).toBeHidden();
  // Text the person wrote is never replaced; a link left in it is pointed out.
  await expect(places).not.toBeChecked();
  await placesLabel.click();
  await expect(places).toBeChecked();
  await expect(message).toHaveValue(/#v2=/);
  await message.fill(`Join us! ${await message.inputValue()}`);
  await expect(places).toBeChecked();
  await placesLabel.click();
  await expect(places).not.toBeChecked();
  await expect(message).toHaveValue(/^Join us! [\s\S]*#v2=/);
  await expect(page.locator('#share-image-message-hint')).toBeVisible();
});

test('hidden ends on a short route draw no line and no map (#438)', async ({
  page,
}) => {
  await setup(page);
  // About 330 m: every part of it is within 500 m of an end.
  await openRoute(page, 'en-US', (state) => {
    state.points = [
      { name: 'Town square', coord: [48.85, 2.35] },
      { name: 'Bakery', coord: [48.853, 2.35] },
    ];
  });
  await exportAs(page, 'share-image');
  await imageDrawn(page);
  await expect(page.locator('#share-image-status')).toHaveText('');
  const places = page.locator('label', {
    has: page.locator('#share-image-places'),
  });
  await expect(places).toBeVisible();
  await places.click();
  await expect(page.locator('#share-image-places')).not.toBeChecked();
  await imageDrawn(page);
  await expect(page.locator('#share-image-status')).toHaveText(
    'With its start and destination hidden, the route is too short to draw.',
  );
  // The notice is centred under the image, with the same room above and
  // below it.
  const room = await page.evaluate(() => {
    const box = (id: string) =>
      document.getElementById(id)!.getBoundingClientRect();
    const image = box('share-image-preview'),
      notice = box('share-image-status'),
      next = document
        .querySelector('#share-image-dialog .segmented')!
        .getBoundingClientRect();
    const style = getComputedStyle(
      document.getElementById('share-image-status')!,
    );
    return {
      above: notice.top - image.bottom,
      below: next.top - notice.bottom,
      align: style.textAlign,
    };
  });
  expect(room.above).toBeGreaterThan(8);
  expect(Math.abs(room.above - room.below)).toBeLessThan(1);
  expect(room.align).toBe('center');
});

for (const lang of ['en-US', 'pt-BR'] as const)
  test(`the share sheet fits a 320 px phone with one-line labels (${lang})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await setup(page);
    await openRoute(page, lang);
    await exportAs(page, 'share-image');
    await previewSize(page);
    const fit = await page.evaluate(() => {
      const sheet = document.querySelector('#share-image-dialog')!;
      const oneLine = (el: Element) => {
        const style = getComputedStyle(el);
        return (
          el.getBoundingClientRect().height <=
          parseFloat(style.lineHeight || '0') * 1.5 + 1
        );
      };
      return {
        overflow: sheet.scrollWidth - sheet.clientWidth,
        title: oneLine(sheet.querySelector('h2')!),
        buttons: [...sheet.querySelectorAll('.sheet-actions button')].map(
          (b) => b.getBoundingClientRect().height,
        ),
        formats: [...sheet.querySelectorAll('.segmented span')].map(
          (s) => s.getBoundingClientRect().height,
        ),
      };
    });
    expect(fit.overflow).toBe(0);
    expect(fit.title).toBe(true);
    // Each button and format keeps its label on one line.
    expect(new Set(fit.buttons).size).toBe(1);
    for (const height of fit.formats) expect(height).toBeLessThan(30);
  });

for (const language of ['en-US', 'pt-BR'] as const)
  for (const missing of ['style', 'tiles'] as const)
    test(`the share image says that its map is missing or incomplete without its ${missing}, in ${language} (#563)`, async ({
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
      await exportAs(page, 'share-image');
      await expect(page.locator('#share-image-dialog')).toBeVisible();
      await imageDrawn(page);
      await Promise.all([
        page.waitForEvent('download'),
        page.locator('#share-image-download').click(),
      ]);
      const words =
        language === 'pt-BR'
          ? 'Download da imagem iniciado. O mapa dela não aparece ou está incompleto.'
          : 'Image download started. Its map is missing or incomplete.';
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
    });

for (const language of ['en-US', 'pt-BR'] as const)
  test(`a share image with its map whole says only that its download started, in ${language} (#563)`, async ({
    page,
  }) => {
    await setup(page);
    await openRoute(page, language);
    await exportAs(page, 'share-image');
    await expect(page.locator('#share-image-dialog')).toBeVisible();
    await imageDrawn(page);
    await Promise.all([
      page.waitForEvent('download'),
      page.locator('#share-image-download').click(),
    ]);
    await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
      language === 'pt-BR'
        ? 'Download da imagem iniciado.'
        : 'Image download started.',
    );
  });
