import { test, expect, type Page } from '@playwright/test';
import { defaults, encodeState } from '../src/core';
import { activityGpx, ride } from './activity-fixture';
import { base, exportAs, mockRouting, setLanguage } from './app-helpers';
import { mapReady, mockBasemap } from './map-helpers';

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
  lang: 'en' | 'pt' = 'en',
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
    `${base}${lang === 'pt' ? '?lang=pt' : ''}${encodeState(state)}`,
  );
  if (lang === 'en') await setLanguage(page, 'en');
  await expect(page.locator('#share-image')).toBeEnabled({ timeout: 15000 });
  await mapReady(page);
}
/** The size of the image the sheet shows, once it is drawn. */
async function previewSize(page: Page) {
  // The sheet is loaded on its first use: open before its image is ready.
  await expect(page.locator('#share-image-dialog')).toBeVisible();
  await expect(page.locator('#share-image-share')).toBeEnabled({
    timeout: 20000,
  });
  return page
    .locator('#share-image-preview')
    .evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]);
}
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
  await expect
    .poll(() =>
      page
        .locator('#share-image-preview')
        .evaluate((img: HTMLImageElement) => img.naturalHeight),
    )
    .toBe(1920);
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

test('Share image of an activity offers each recorded value on its own (#45)', async ({
  page,
}) => {
  const requests = await setup(page);
  await page.goto(base);
  await setLanguage(page, 'en');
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

/**
 * Text the page draws on canvases from now on, such as the image's title;
 * each finished image (`toBlob`) adds a mark after its text.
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
    const toBlob = Object.getOwnPropertyDescriptor(
      HTMLCanvasElement.prototype,
      'toBlob',
    )!.value as (
      this: HTMLCanvasElement,
      ...args: Parameters<HTMLCanvasElement['toBlob']>
    ) => void;
    HTMLCanvasElement.prototype.toBlob = function (...args) {
      drawn.push('<image>');
      toBlob.apply(this, args);
    };
  });
/** The text of the last image made. */
const imageText = (page: Page) =>
  page.evaluate(() => {
    const drawn = (window as unknown as { drawn: string[] }).drawn;
    const end = drawn.lastIndexOf('<image>');
    return drawn.slice(drawn.lastIndexOf('<image>', end - 1) + 1, end);
  });
const imageDrawn = (page: Page) =>
  expect(page.locator('#share-image-share')).toBeEnabled({ timeout: 20000 });

test('hidden ends leave their names, the link and the whole line out (#438)', async ({
  page,
}) => {
  await setup(page);
  await recordText(page);
  // No name of its own: the automatic title would name both ends.
  await openRoute(page, 'en', (state) => (state.name = ''));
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
  await openRoute(page, 'en', (state) => {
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

for (const lang of ['en', 'pt'] as const)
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
