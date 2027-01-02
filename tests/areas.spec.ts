import { test, expect, type Page } from '@playwright/test';
import {
  base,
  behindMore,
  coveredControls,
  drawIn,
  LOOKUPS,
  mockRouting,
  openArea,
  overlapping,
  PLANNER_OVERLAYS,
  previewBase,
  reachedControls,
  routed,
  requestsTo,
  safeArea,
  NO_INSETS,
  saveRoute,
  setLanguage,
  tapMore,
  textFrom,
  travelRoute,
  twoPointLink,
  watchBehindMore,
  type AppArea,
  expectSaved,
  taken,
  hearPage,
  heardOnce,
  replaceInApp,
  said,
  onScreenKeyboard,
} from './app-helpers';
import { closeDevices, device, mockTurnstile } from './account-browser';
import { favorite } from './library-fixture';
import { decodeState, defaults, encodeState } from '../src/core';
import { languages, partId, type Language } from '../src/languages';
import { TEXT_TIMEOUT } from '../src/page-text';
import { mapIdle, mockBasemap, scriptedTouches } from './map-helpers';

// The main navigation's four areas (src/app/AppNav.tsx): Plan, Saved, Settings
// and My account, one shown at a time over a planner that stays as it was.

test.afterEach(closeDevices);
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(page);
  await mockRouting(page);
  await mockTurnstile(page);
});

const AREAS: AppArea[] = ['plan', 'saved', 'settings', 'account'];

/**
 * The requests a route makes by itself once it is ready: the automatic
 * departure's weather and, 2 s later, the detour comparison of Avoid unpaved
 * roads (docs/NETWORK.md), the same route asked for without avoiding them.
 * Listen before the route is made; `to`, the longitude it ends at, tells it
 * from the route before, whose weather may still be on its way.
 */
const ownRequests = (page: Page, to?: number) => {
  const ends = (lon: unknown) => to === undefined || Number(lon) === to;
  return Promise.all([
    page.waitForRequest((request) => {
      const { host, searchParams } = new URL(request.url());
      return (
        host === 'api.open-meteo.com' &&
        ends(searchParams.get('longitude')?.split(',').at(-1))
      );
    }),
    page.waitForRequest((request) => {
      const { pathname, searchParams } = new URL(request.url());
      const asked = searchParams.get('json');
      if (!pathname.endsWith('/route') || !asked) return false;
      const { locations } = JSON.parse(asked) as {
        locations: { lon: number }[];
      };
      return !asked.includes('exclude_unpaved') && ends(locations.at(-1)?.lon);
    }),
  ]);
};

/** What the planner keeps: its route, link, map view, scroll and sheet. */
const planner = (page: Page) =>
  page.evaluate(() => {
    const map = (
      window as unknown as {
        plannerMap: {
          getCenter(): number[];
          getZoom(): number;
          getBearing(): number;
        };
      }
    ).plannerMap;
    const panel = document.getElementById('route-panel')!;
    return {
      hash: location.hash,
      center: map.getCenter().map((n) => n.toFixed(6)),
      zoom: map.getZoom().toFixed(4),
      bearing: map.getBearing(),
      scroll: panel.scrollTop,
      sheet: Math.round(document.getElementById('sheet')!.offsetHeight),
      body: ['panel-closed', 'sheet-full'].filter((name) =>
        document.body.classList.contains(name),
      ),
      fields: [
        ...document.querySelectorAll<HTMLInputElement>('#points input'),
      ].map((input) => input.value),
      download: !(document.getElementById('download') as HTMLButtonElement)
        .disabled,
    };
  });

for (const { width, height, language } of [
  { width: 390, height: 844, language: 'pt-BR' },
  { width: 1280, height: 560, language: 'en-US' },
] as const)
  test(`every area and back to Plan keep the route, its link, the map and the panel's scroll, asking nothing, at ${width} px (${language})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const own = ownRequests(page);
    await routed(page, language);
    await own;
    // The panel scrolled down, as someone editing leaves it.
    await page.locator('#route-panel').evaluate((panel) => {
      panel.scrollTop = 120;
    });
    const before = await planner(page);
    expect(before.scroll).toBeGreaterThan(0);
    const requests = requestsTo(page, LOOKUPS);
    for (const area of [...AREAS.slice(1), 'plan', 'saved', 'plan'] as const) {
      await openArea(page, area);
      for (const other of AREAS.slice(1))
        await expect(page.locator(`#${other}-area`)).toBeVisible({
          visible: other === area,
        });
      // The planner stays beneath, inert, as it was.
      expect(
        await page
          .locator('#sheet')
          .evaluate((sheet) => (sheet as HTMLElement).inert),
      ).toBe(area !== 'plan');
    }
    await page.waitForTimeout(500);
    expect(await planner(page)).toEqual(before);
    expect(requests).toEqual([]);
  });

test('opening a saved route asks first only when unsaved work would be lost, and Cancel keeps it all', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await routed(page);
  await saveRoute(page, 'First');
  await expectSaved(page, { routes: 1 });
  // Another route, from its link: saving it adds a second one.
  const other = defaults();
  other.points = [
    { name: 'Destination', coord: [-22.97, -43.19] },
    { name: 'Start', coord: [-22.93, -43.24] },
  ];
  await page.goto('about:blank');
  await page.goto(base + encodeState(other));
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await saveRoute(page, 'Second');
  await expectSaved(page, { routes: 2 });
  const dialog = page.locator('#replace-dialog');
  const row = (name: string) =>
    page.locator('#saved-routes-panel .library-open', { hasText: name });

  // Second, as saved, holds nothing unsaved: First opens at once, in Plan,
  // from its title.
  await openArea(page, 'saved');
  await row('First').click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#nav-plan')).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.locator('#route-panel > h1')).toBeFocused();
  await expect(page.locator('#summary-title')).toContainText('First');
  // Opened and left as it was, it holds nothing either.
  await openArea(page, 'saved');
  await row('Second').click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#summary-title')).toContainText('Second');

  // An edit: now opening another route asks.
  await page.locator('#reverse').click();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  const edited = await planner(page);
  await openArea(page, 'saved');
  await row('First').click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeFocused();
  await expect(
    page.getByRole('dialog', { name: 'Open another route?' }),
  ).toBeVisible();
  // Cancel: nothing changed, still in Saved, the focus back on the route.
  await page.locator('#replace-cancel').click();
  await expect(dialog).toBeHidden();
  await expect(row('First')).toBeFocused();
  await expect(page.locator('#saved-area')).toBeVisible();
  // Escape cancels as well.
  await row('First').click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await openArea(page, 'plan');
  expect(await planner(page)).toEqual(edited);

  // Open route replaces it, and Undo brings the edit back.
  await openArea(page, 'saved');
  await row('First').click();
  await page.locator('#replace-confirm').click();
  await expect(page.locator('#summary-title')).toContainText('First');
  await expect(page.locator('#route-panel > h1')).toBeFocused();
  await page.locator('#undo').click();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe(edited.hash);
});

for (const language of ['en-US', 'pt-BR'] as const)
  test(`Open another route? has two buttons of one width, 8 px apart, at every size in ${language}`, async ({
    page,
  }) => {
    await routed(page, language);
    await saveRoute(page, 'Coast');
    await expectSaved(page, { routes: 1 });
    await page.locator('#reverse').click();
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    await openArea(page, 'saved');
    await page.locator('#saved-routes-panel .library-open').click();
    await expect(page.locator('#replace-dialog')).toBeVisible();
    for (const font of ['', 'DejaVu Sans']) {
      if (font) await drawIn(page, font);
      for (const [width, height] of [
        [320, 568],
        [360, 740],
        [390, 844],
        [430, 932],
        [844, 390],
        [768, 1024],
        [1024, 768],
        [1280, 800],
        [1440, 900],
      ]) {
        await page.setViewportSize({ width, height });
        const at = `${width}x${height} ${font}`;
        const [form, open, cancel] = await page.evaluate(() =>
          ['#replace-form', '#replace-confirm', '#replace-cancel'].map((id) => {
            const part = document.querySelector<HTMLElement>(id)!;
            const { left, right, top, bottom } = part.getBoundingClientRect();
            const { color, backgroundColor, borderTopColor } =
              getComputedStyle(part);
            return {
              ...{ left, right, top, bottom, width: right - left },
              cut: part.scrollWidth > part.clientWidth,
              look: [color, backgroundColor, borderTopColor],
            };
          }),
        );
        expect(cancel.top, at).toBe(open.top);
        expect(cancel.width, at).toBeCloseTo(open.width, 1);
        expect(cancel.left - open.right, at).toBeCloseTo(8, 1);
        expect(open.left, at).toBeCloseTo(form.left, 1);
        expect(cancel.right, at).toBeCloseTo(form.right, 1);
        for (const button of [open, cancel]) {
          expect(button.bottom - button.top, at).toBeGreaterThanOrEqual(44);
          expect(button.bottom, at).toBeLessThanOrEqual(height);
          expect(button.cut, at).toBe(false);
        }
        // The primary color, and an outline on the sheet's own.
        const green = 'rgb(15, 122, 107)',
          white = 'rgb(255, 255, 255)';
        expect(open.look, at).toEqual([white, green, green]);
        expect(cancel.look.slice(1), at).toEqual([white, 'rgb(135, 149, 161)']);
      }
    }
    // Text of twice the size: whole words in both, one under the other where
    // they do not fit side by side.
    for (const width of [320, 360, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      const places = await page
        .locator('.replace-actions > button')
        .evaluateAll((buttons) =>
          buttons.map((button) => {
            (button as HTMLElement).style.fontSize = '36px';
            const words = document.createRange();
            words.selectNodeContents(button);
            const text = words.getBoundingClientRect();
            const { left, right } = button.getBoundingClientRect();
            const row = button.parentElement!.getBoundingClientRect();
            return [text.left - left, right - text.right, row.right - right];
          }),
        );
      for (const [i, room] of places.flat().entries())
        expect(room, `${width} px, ${i}`).toBeGreaterThanOrEqual(-0.5);
    }
  });

test('the focus goes to each area title and back to where it was in Plan; Escape and Undo do nothing outside Plan', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await routed(page);
  await page.locator('#reverse').click();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  const hash = await page.evaluate(() => location.hash);
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.locator(':is(button, a):visible')).toHaveText([
    'Plan',
    'Saved',
    'My account',
    'Settings',
    'Help',
    "What's new",
  ]);
  await page.locator('#export').focus();
  await page.locator('#nav-saved').click();
  await expect(page.getByRole('region', { name: 'Saved' })).toBeVisible();
  await expect(page.locator('#saved-title')).toBeFocused();
  await expect(page.locator('#nav-saved')).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.locator('#nav-plan')).not.toHaveAttribute('aria-current');
  // An area is no layer: Escape leaves it shown; Undo changes nothing.
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+z');
  await expect(page.locator('#saved-area')).toBeVisible();
  expect(await page.evaluate(() => location.hash)).toBe(hash);
  // The tabs move with the arrow keys.
  await page.locator('#saved-tab-routes').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#saved-tab-places')).toBeFocused();
  await expect(page.locator('#saved-tab-places')).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('#saved-places-panel #add-favorite')).toBeVisible();
  await expect(page.locator('#saved-routes-panel')).toBeHidden();
  // Shift+Tab from the area's top reaches the navigation, never the planner
  // beneath.
  await page.locator('#saved-title').focus();
  await page.keyboard.press('Shift+Tab');
  expect(
    await page.evaluate(() => document.activeElement?.closest('#app-nav')),
  ).not.toBeNull();
  // Back in Plan, the focus is where it was, and Undo works again.
  await page.locator('#nav-plan').click();
  await expect(page.locator('#export')).toBeFocused();
  await page.keyboard.press('Control+z');
  await expect.poll(() => page.evaluate(() => location.hash)).not.toBe(hash);
});

test('outside Plan the map on a wide screen stays in view but takes no tap, and a favorite in Saved only shows its place', async ({
  browser,
}) => {
  const page = await device(browser, {
    viewport: { width: 1280, height: 800 },
    rows: { favorites: [favorite('Corner bakery')] },
  });
  await mockRouting(page.context());
  await page.goto(twoPointLink());
  await setLanguage(page, 'en-US');
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await mapIdle(page);
  const before = await planner(page);
  await openArea(page, 'saved');
  // The map beside the area, drawn, untouched by a click.
  const map = (await page.locator('#map').boundingBox())!;
  const area = (await page.locator('#saved-area').boundingBox())!;
  expect(map.x).toBeGreaterThanOrEqual(area.x + area.width - 1);
  await page.mouse.click(map.x + map.width / 2, map.y + map.height / 2);
  await page.waitForTimeout(500);
  expect(await planner(page)).toEqual(before);
  // A favorite's name shows Plan, the map at its place, no point changed.
  await page.locator('#saved-tab-places').click();
  await page
    .locator('#saved-places-panel .library-open', { hasText: 'Corner bakery' })
    .click();
  await expect(page.locator('#nav-plan')).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect
    .poll(async () => (await planner(page)).center)
    .toEqual(['-22.930000', '-43.240000']);
  const after = await planner(page);
  expect([after.hash, after.fields]).toEqual([before.hash, before.fields]);
});

/** The navigation's layout problems: a word cut, wrapped or past its button,
 * a button under 44 px or off the screen, and in the phones' bar also a word
 * under 13 px or against the next one. The rail of wide screens stacks its
 * buttons and keeps its own smaller words. */
const navProblems = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    // Where the CSS draws the bar rather than the rail.
    const bar = matchMedia('(max-width: 759px), (max-height: 500px)').matches;
    let before = -Infinity;
    for (const button of document.querySelectorAll<HTMLElement>(
      '#app-nav :is(button, a)',
    )) {
      if (!button.checkVisibility()) continue;
      const box = button.getBoundingClientRect();
      const label = button.querySelector<HTMLElement>('.button-label')!;
      const word = label.getBoundingClientRect();
      const line = parseFloat(getComputedStyle(label).lineHeight);
      if (box.width < 44 || box.height < 44) out.push(`${button.id} small`);
      if (box.left < 0 || box.right > innerWidth + 0.5)
        out.push(`${button.id} off screen`);
      if (word.height > line * 1.5) out.push(`${button.id} wraps`);
      if (word.left < box.left - 0.5 || word.right > box.right + 0.5)
        out.push(`${button.id} past its button`);
      if (label.scrollWidth > label.clientWidth + 1)
        out.push(`${button.id} cut`);
      if (!bar) continue;
      if (parseFloat(getComputedStyle(label).fontSize) < 13)
        out.push(`${button.id} small text`);
      // Apart enough to read as two words.
      if (word.left < before + 3) out.push(`${button.id} against the last`);
      before = word.right;
    }
    return out;
  });

for (const width of [320, 360, 390, 430])
  for (const language of ['en-US', 'pt-BR'] as const)
    test(`the bar keeps every word whole and covers nothing at ${width} px (${language})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
      await routed(page, language);
      expect(await navProblems(page)).toEqual([]);
      // At the bottom, the planner above it; nothing of Plan beneath it (the
      // sheet lies over the map by design, so each is checked on its own).
      const nav = (await page.locator('#app-nav').boundingBox())!;
      expect(nav.y + nav.height).toBeCloseTo(page.viewportSize()!.height, 0);
      expect([
        ...(await overlapping(page, ['#app-nav', '#sheet'])),
        ...(await overlapping(page, ['#app-nav', '.map-container'])),
      ]).toEqual([]);
      // The sheet's own bar and header, which scroll with nothing.
      expect(
        await coveredControls(page, ':is(#action-bar, .sheet > header)'),
      ).toEqual([]);
      expect(await coveredControls(page, '#app-nav')).toEqual([]);
      // Each area ends where the bar starts.
      for (const area of ['saved', 'settings', 'account'] as const) {
        await openArea(page, area);
        const box = (await page.locator(`#${area}-area`).boundingBox())!;
        expect(box.y + box.height, area).toBeLessThanOrEqual(nav.y + 0.5);
      }
    });

// The narrowest phone, both sides of 340 px, common phones and phones held
// sideways, in every language, in DejaVu Sans, wider than the fonts of phones.
for (const { width, height, bar } of [
  { width: 320, height: 568, bar: 64 },
  { width: 339, height: 700, bar: 64 },
  { width: 340, height: 700, bar: 64 },
  { width: 360, height: 640, bar: 64 },
  { width: 390, height: 844, bar: 64 },
  { width: 568, height: 320, bar: 45 },
  { width: 844, height: 390, bar: 45 },
])
  test(`the bar's words are whole, of 13 px, in every language at ${width}×${height}`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height });
    await routed(page);
    await drawIn(page, 'DejaVu Sans');
    const heights: Partial<Record<Language, number>> = {};
    const check = async (what: string) => {
      expect.soft(await navProblems(page), what).toEqual([]);
      return (await page.locator('#app-nav').boundingBox())!.height;
    };
    for (const language of languages) {
      await setLanguage(page, language);
      heights[language] = await check(language);
    }
    expect(heights).toEqual(
      Object.fromEntries(languages.map((language) => [language, bar])),
    );
    // Russian has the longest words: also in the system's dark and high
    // contrast.
    await setLanguage(page, 'ru-RU');
    for (const forcedColors of ['none', 'active'] as const) {
      await page.emulateMedia({ colorScheme: 'dark', forcedColors });
      expect(await check(`dark, forced ${forcedColors}`)).toBe(bar);
    }
  });

/** Every button of the bar on a screen of `size` and at least `least` wide, in
 * every language, chosen at 320 px; gives the heights the bar has. */
async function expectBarButtons(
  page: Page,
  size = { width: 320, height: 568 },
  least = 44,
) {
  const heights = new Set<number>();
  for (const language of languages) {
    await page.setViewportSize({ width: 320, height: 568 });
    await setLanguage(page, language);
    await page.setViewportSize(size);
    const boxes = await page
      .locator('#app-nav :is(button, a):visible')
      .evaluateAll((buttons) =>
        buttons.map((button) => {
          const { left, right, width } = button.getBoundingClientRect();
          return { left, past: right - innerWidth, width };
        }),
      );
    expect(boxes.length, language).toBeGreaterThan(2);
    for (const { left, past, width } of boxes) {
      expect.soft(left, language).toBeGreaterThanOrEqual(0);
      expect.soft(past, language).toBeLessThanOrEqual(0.5);
      expect.soft(width, language).toBeGreaterThanOrEqual(least);
    }
    heights.add((await page.locator('#app-nav').boundingBox())!.height);
  }
  return [...heights];
}
// A phone of 320 px with its page zoomed to twice the size, upright and
// sideways: the words overlap there, but More is never off the screen.
for (const { width, height } of [
  { width: 160, height: 284 },
  { width: 284, height: 160 },
])
  test(`the bar's buttons stay on the screen in every language at ${width}×${height}`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await routed(page);
    await drawIn(page, 'DejaVu Sans');
    await expectBarButtons(page, { width, height }, width / 5);
  });

// Words that large have no room in some languages, but every button does.
textFrom(18)(
  "the bar's buttons stay whole on the screen in every language at 320 px with text no smaller than 18 px",
  async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 320, height: 568 });
    await routed(page);
    await drawIn(page, 'DejaVu Sans');
    expect(await expectBarButtons(page)).toEqual([64]);
  },
);

/** What of the route panel a touch cannot reach once scrolled into view:
 * the summary's cards and every control. One taller than the panel's visible
 * part never shows whole, so its top, middle and bottom are each scrolled to
 * and must each be reached. */
const unreachable = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    for (const item of document.querySelectorAll<HTMLElement>(
      '#route-panel dl.stats > div, #route-panel :is(button, input, select), #action-bar button',
    )) {
      if (!item.checkVisibility()) continue;
      const r = item.getBoundingClientRect();
      if (!r.width) continue;
      const panel = item.closest('#route-panel');
      const reached = (block: ScrollLogicalPosition, part: number) => {
        item.scrollIntoView({ block });
        const { left, top, width, height } = item.getBoundingClientRect();
        const y = Math.min(Math.max(height * part, 2), height - 2);
        return item.contains(
          document.elementFromPoint(left + width / 2, top + y),
        );
      };
      const whole = !panel || r.height <= panel.clientHeight;
      if (
        whole
          ? !reached('nearest', 0.5)
          : !reached('start', 0) ||
            !reached('center', 0.5) ||
            !reached('end', 1)
      )
        out.push(item.id || item.textContent.trim().slice(0, 20));
    }
    return out;
  });

/** A clock by day and one at night, when the Attention card adds its longest
 * text: the distance in the dark and when daylight comes back. */
const LIGHTS = [
  { light: 'by day', now: '2026-12-19T12:00:00Z' },
  { light: 'at night', now: '2026-12-19T22:01:00Z' },
];

// // A phone held sideways: the bar at the bottom, compact (44 px, each icon
// beside its label), so the map and the panel beside it
// keep more of their height.
for (const { width, height, notch, light, now } of [
  { width: 568, height: 320, notch: 0 },
  { width: 568, height: 320, notch: 50 },
  { width: 700, height: 320, notch: 50 },
  { width: 667, height: 375, notch: 0 },
  { width: 844, height: 390, notch: 0 },
  { width: 812, height: 375, notch: 50 },
  { width: 600, height: 480, notch: 0 },
  { width: 932, height: 430, notch: 59 },
].flatMap((size) => LIGHTS.map((time) => ({ ...size, ...time }))))
  test(`a phone held sideways keeps the compact bar at the bottom, clear of the panel, the map tools and notices, at ${width}×${height}${notch ? ' with a notch' : ''} ${light}`, async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date(now));
    await page.setViewportSize({ width, height });
    const bottom = notch ? 21 : 0;
    if (notch)
      await (
        await safeArea(page)
      ).set({ ...NO_INSETS, left: notch, right: notch, bottom });
    // The base map's style fails, so its notice shows too.
    await page.route('https://tiles.openfreemap.org/**', (r) => r.abort());
    await routed(page, 'pt-BR');
    await expect(page.locator('#map-no-style')).toBeVisible();
    const clear = async () => {
      expect(await navProblems(page)).toEqual([]);
      expect([
        ...(await overlapping(page, ['#app-nav', '#sheet'])),
        ...(await overlapping(page, ['#app-nav', '.map-container'])),
        ...(await overlapping(page, PLANNER_OVERLAYS)),
      ]).toEqual([]);
      // The sheet's own bar and header, which scroll with nothing.
      expect(
        await coveredControls(page, ':is(#action-bar, .sheet > header)'),
      ).toEqual([]);
      expect(await coveredControls(page, '.map-container')).toEqual([]);
      expect(await coveredControls(page, '#app-nav')).toEqual([]);
    };
    // At the bottom edge, the four in order, each inside the safe areas.
    const nav = (await page.locator('#app-nav').boundingBox())!;
    expect(nav.y + nav.height).toBeCloseTo(height, 0);
    // // 44 px targets and the bar's border.
    expect(nav.height).toBeCloseTo(45 + bottom, 0);
    const buttons = await page.locator('#app-nav button').evaluateAll((all) =>
      all
        .filter((b) => b.checkVisibility())
        .map((b) => {
          const box = b.getBoundingClientRect(),
            icon = b.querySelector('.button-icon')!.getBoundingClientRect(),
            label = b.querySelector('.button-label')!.getBoundingClientRect();
          return {
            left: box.left,
            right: box.right,
            bottom: box.bottom,
            height: box.height,
            beside: icon.right <= label.left,
          };
        }),
    );
    expect(buttons.map((b) => b.left)).toEqual(
      [...buttons.map((b) => b.left)].sort((a, b) => a - b),
    );
    for (const b of buttons) {
      expect(b.left).toBeGreaterThanOrEqual(notch);
      expect(b.right).toBeLessThanOrEqual(width - notch);
      expect(b.bottom).toBeLessThanOrEqual(height - bottom);
      expect(b.beside).toBe(true);
      expect(b.height).toBeGreaterThanOrEqual(44);
    }
    await clear();
    // The summary may scroll, but each card and control is reached.
    expect(await unreachable(page)).toEqual([]);
    // Closed, the panel's actions stay clear of it too, and it opens again.
    await page.locator('#panel-toggle').click();
    await expect(page.locator('#route-panel')).toBeHidden();
    await clear();
    await page.locator('#panel-toggle').click();
    await expect(page.locator('#route-panel')).toBeVisible();
    await clear();
  });

// The least room the panel has: a finger brings the whole Attention card out
// from behind the actions, and a tap on what shows of it works.
test.describe('on a small phone held sideways with a notch', () => {
  test.use({ viewport: { width: 568, height: 320 }, hasTouch: true });
  for (const { light, now } of LIGHTS)
    test(`a finger scrolls to all of the Attention card and taps it ${light}`, async ({
      page,
    }) => {
      await page.clock.setFixedTime(new Date(now));
      await (
        await safeArea(page)
      ).set({ ...NO_INSETS, left: 50, right: 50, bottom: 21 });
      await routed(page, 'pt-BR');
      const card = page.locator('#attention-alert');
      await expect(card).toContainText('Atenção');
      const dark = card.getByText('no escuro');
      await expect(dark).toHaveCount(light === 'at night' ? 1 : 0);
      const panel = page.locator('#route-panel');
      const box = (await panel.boundingBox())!;
      const x = box.x + box.width / 2;
      /** The card's rows of pixels a finger reaches now, from its top, and
       * where the lowest of them is on the screen. */
      const shown = () =>
        card.evaluate((card) => {
          const { left, top, width, height } = card.getBoundingClientRect();
          const rows: number[] = [];
          for (let row = 1; row < height - 1; row++)
            if (
              card.contains(
                document.elementFromPoint(left + width / 2, top + row),
              )
            )
              rows.push(row);
          return {
            rows,
            all: Math.ceil(height - 2),
            bottom: top + rows.at(-1)!,
          };
        });
      const { gesture, pause, touch } = await scriptedTouches(page);
      const from = box.y + box.height - 4;
      const swipe = async () => {
        const before = await panel.evaluate((panel) => panel.scrollTop);
        gesture();
        await touch('touchStart', x, from);
        for (let step = 1; step <= 8; step++)
          await touch('touchMove', x, from - step * 5);
        // Still before it lifts, so the panel does not run on past the card.
        await pause(100);
        await touch('touchEnd', x, from - 40);
        await expect
          .poll(() => panel.evaluate((panel) => panel.scrollTop))
          .toBeGreaterThan(before);
      };
      // Short swipes, each less than the panel's visible part.
      const reached = new Set<number>();
      let view = await shown();
      while (reached.size < view.all) {
        await swipe();
        view = await shown();
        for (const row of view.rows) reached.add(row);
      }
      // The lowest part that shows, which the actions would cover first.
      await page.touchscreen.tap(x, view.bottom - 1);
      await expect(page.locator('[data-coloring="attention"]')).toHaveAttribute(
        'aria-checked',
        'true',
      );
    });
});

// Turning the phone, between the compact bar sideways and the strip of map
// tools upright, and changing area keep the draft and route nothing again.
test('turning the phone and changing area keep the draft and route nothing again', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await routed(page, 'pt-BR');
  // An unsaved change: the destination typed anew and routed.
  const own = ownRequests(page, -43.2);
  await page.locator('#location-1').fill('-22.92, -43.20');
  await page.locator('#location-1').press('Tab');
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  // They belong to the edit: counting starts after them.
  await own;
  await mapIdle(page);
  const fields = (await planner(page)).fields;
  const hash = (await planner(page)).hash;
  const requests = requestsTo(page, LOOKUPS);
  for (const [w, h] of [
    [568, 320],
    [320, 568],
    [568, 320],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width: w, height: h });
    for (const area of ['saved', 'settings', 'account', 'plan'] as const)
      await openArea(page, area);
    expect(await planner(page)).toMatchObject({ hash, fields, download: true });
    // Undo and Redo still reached where they stand now.
    await expect(page.locator('#undo')).toBeVisible();
    expect(await coveredControls(page, '.map-container')).toEqual([]);
  }
  await page.waitForTimeout(500);
  expect(requests).toEqual([]);
});

test("the bar takes the home indicator safe area and the wide screen has a rail with Help and What's new at its foot", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const insets = await safeArea(page);
  await insets.set({ ...NO_INSETS, top: 47, bottom: 34 });
  await routed(page, 'pt-BR');
  const nav = (await page.locator('#app-nav').boundingBox())!;
  const button = (await page.locator('#nav-plan').boundingBox())!;
  expect(nav.y + nav.height).toBeCloseTo(844, 0);
  expect(button.y + button.height).toBeLessThanOrEqual(844 - 34);
  // The action bar sits on the bar, with no safe area of its own.
  const actions = (await page.locator('#action-bar').boundingBox())!;
  expect(actions.y + actions.height).toBeCloseTo(nav.y, 0);
  await insets.set(NO_INSETS);
  await page.setViewportSize({ width: 1280, height: 800 });
  const rail = (await page.locator('#app-nav').boundingBox())!;
  expect(rail).toMatchObject({ x: 0, y: 0, height: 800 });
  // Two groups: the app's own areas at the top, the pages at the foot.
  const place = async (id: string) =>
    (await page.locator(`#nav-${id}`).boundingBox())!;
  expect((await place('plan')).y).toBeLessThan(100);
  const news = await place('changelog');
  expect(news.y + news.height).toBeGreaterThan(800 - 30);
  const settings = await place('settings');
  expect((await place('help')).y).toBeGreaterThan(
    settings.y + settings.height + 64,
  );
  await expect(page.locator('#nav-more')).toBeHidden();
  const sheet = (await page.locator('#sheet').boundingBox())!;
  expect(sheet.x).toBe(rail.width);
  expect(await navProblems(page)).toEqual([]);
});

for (const { width, height } of [
  { width: 390, height: 844 },
  { width: 320, height: 568 },
  { width: 568, height: 320 },
])
  test(`the bar hides while the keyboard is open, folds away for the crosshair and stays under the navigation screen, at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await routed(page);
    const nav = page.locator('#app-nav');
    const bar = await nav.evaluate((e) => e.getBoundingClientRect().height);
    const before = await planner(page);
    // Typing: upright, hidden in place, so nothing moves under the keyboard;
    // sideways, folded away, the panel taking its room. The field stays in
    // view and reached, with the button that leaves its search.
    const field = page.locator('#location-1');
    const keyboard = await onScreenKeyboard(page);
    await field.focus();
    await expect(nav).toBeVisible();
    await keyboard(260);
    await expect(nav).toBeHidden();
    expect((await page.locator('main').boundingBox())!.height).toBe(
      height - (width < height ? bar : 0),
    );
    expect(await coveredControls(page, '#location-1')).toEqual([]);
    expect(await coveredControls(page, '.point-back')).toEqual([]);
    // Put down with the field still in use, as iOS leaves it: back at once.
    await keyboard(0);
    await expect(field).toBeFocused();
    await expect(nav).toBeVisible();
    await page.locator('.point-back').click();
    // The crosshair: folded away, the map taking its room; the route stays.
    await openArea(page, 'settings');
    await page.locator('#point-placement').selectOption('crosshair');
    await page.locator('#nav-plan').click();
    // The sheet lowered, to reach the point on the map.
    await page.locator('#panel-toggle').click();
    await page.locator('.maplibregl-marker.route-marker').last().click();
    await expect(page.locator('.placement-bar')).toBeVisible();
    await expect(nav).toBeHidden();
    expect((await page.locator('main').boundingBox())!.height).toBe(height);
    expect(await coveredControls(page, '.placement-bar')).toEqual([]);
    expect(await coveredControls(page, '.map-container')).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(nav).toBeVisible();
    expect((await planner(page)).hash).toBe(before.hash);
    // The navigation screen covers it whole.
    await page.locator('#panel-toggle').click();
    await travelRoute(page);
    await expect(
      page.getByRole('dialog', { name: 'Navigation' }),
    ).toBeVisible();
    const covered = await page.locator('#nav-plan').evaluate((button) => {
      const r = button.getBoundingClientRect();
      const hit = document.elementFromPoint(
        r.left + r.width / 2,
        r.top + r.height / 2,
      );
      return !!hit?.closest('#nav-screen');
    });
    expect(covered).toBe(true);
  });

/** The address shown: its path, language and route. */
const addressOf = (page: Page) => {
  const { pathname, search, hash } = new URL(page.url());
  return { pathname, search, hash };
};

for (const language of ['en-US', 'pt-BR'] as const)
  test(`the root goes to Plan with the language and the route of an old link, in ${language}`, async ({
    page,
  }) => {
    const link = new URL(twoPointLink(language));
    await page.goto(link.href);
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    const { pathname, search, hash } = addressOf(page);
    expect([pathname, search]).toEqual(['/plan', link.search]);
    expect(decodeState(hash).points).toEqual(decodeState(link.hash).points);
    await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
  });

for (const { width, height } of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
])
  for (const area of AREAS)
    test(`${area} opens and reloads at its own address, with the route of its link at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const { search, hash } = new URL(twoPointLink('pt-BR'));
      const shown = async () => {
        await expect(page.locator('body')).toHaveAttribute('data-area', area);
        await expect(page.locator(`#nav-${area}`)).toHaveAttribute(
          'aria-current',
          'page',
        );
        await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
        expect(await navProblems(page)).toEqual([]);
        expect(await coveredControls(page, '#app-nav')).toEqual([]);
        // Nobody moved the focus: it stays with the page, with no ring round
        // the title; from the keyboard the ring shows as ever.
        await expect(page.locator('body')).toBeFocused();
        await page.keyboard.press('Tab');
        const focused = page.locator(':focus-visible');
        await expect(focused).toHaveCount(1);
        await expect(focused).not.toHaveCSS('outline-style', 'none');
        expect(addressOf(page)).toMatchObject({ pathname: `/${area}`, search });
        expect(decodeState(addressOf(page).hash).points).toEqual(
          decodeState(hash).points,
        );
      };
      const response = await page.goto(`${base}${area}${search}${hash}`);
      expect(response!.status()).toBe(200);
      await shown();
      const length = await page.evaluate(() => history.length);
      await page.reload();
      await shown();
      expect(await page.evaluate(() => history.length)).toBe(length);
      // Nobody signed in: nothing of an account shows.
      if (area === 'account') {
        await expect(page.locator('#account-out')).toBeVisible();
        await expect(page.locator('#account-in')).toBeHidden();
      }
    });

// The brand has one place and size on a phone: Plan's, over the map, is where
// every other area shows it, opened from the navigation, at its address, with
// a field's keyboard up or scrolled. It is one brand, never a copy, moved to
// the head of the area shown, and a link that starts a new route only in Plan.
for (const { width, height } of [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 844, height: 390 },
  { width: 1280, height: 800 },
])
  test(`every area shows the one brand in Plan's place and size at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await routed(page, 'pt-BR');
    const route = new URL(page.url()).hash;
    /** The mark and the name of each brand a finger can reach, once drawn: an
     * image not drawn yet has the proportion of its attributes, not its own. */
    const brands = () =>
      page.evaluate(async () => {
        const images =
          document.querySelectorAll<HTMLImageElement>('.brand img');
        await Promise.all([...images].map((image) => image.decode()));
        return [...document.querySelectorAll('.brand')]
          .filter((brand) => {
            const box = brand
              .querySelector('.brand-icon')!
              .getBoundingClientRect();
            const hit = document.elementFromPoint(
              box.x + box.width / 2,
              box.y + box.height / 2,
            );
            return box.width > 0 && !!hit && brand.contains(hit);
          })
          .map((brand) =>
            ['.brand-icon', '.brand-name'].map((part) => {
              const box = brand.querySelector(part)!.getBoundingClientRect();
              return box.width ? [box.x, box.y, box.width, box.height] : null;
            }),
          );
      });
    /** Every brand in the page, by the part it heads and whether it links. */
    const placed = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('.brand')].map(
          (brand) =>
            `${brand.closest('.app-area, .sheet')!.id} ${brand.getAttribute('href')}`,
        ),
      );
    const plan = await brands();
    expect(plan).toHaveLength(1);
    expect(await placed()).toEqual(['sheet #']);
    for (const area of ['saved', 'account', 'settings', 'plan'] as const) {
      await openArea(page, area);
      expect(await brands(), area).toEqual(plan);
      expect(await placed(), area).toEqual([
        area === 'plan' ? 'sheet #' : `${area}-area null`,
      ]);
      // Plan's header, left empty beneath another area, is not drawn.
      await expect(page.locator('#sheet > header'), area).toHaveCSS(
        'visibility',
        area === 'plan' ? 'visible' : 'hidden',
      );
    }
    await openArea(page, 'account');
    // Tapped there, it starts nothing: the route and the area stay.
    const account = page.url();
    await page.locator('#account-area .brand-icon').click();
    expect(page.url()).toBe(account);
    await openArea(page, 'plan');
    expect(new URL(page.url()).hash).toBe(route);
    await expect(page.locator('#download')).toBeEnabled();
    await openArea(page, 'account');
    await page.locator('#account-area input[type=email]').click();
    await page.evaluate(() => document.body.classList.add('keyboard-open'));
    expect(await brands(), 'typing').toEqual(plan);
    await page.evaluate(() => document.body.classList.remove('keyboard-open'));
    const body = page.locator('#account-body');
    await body.evaluate(
      (element) => (element.scrollTop = element.scrollHeight),
    );
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.wheel(0, 400);
    expect(await brands(), 'scrolled').toEqual(plan);
    expect(await placed(), 'scrolled').toEqual(['account-area null']);
    await page.goto(`${base}account?lang=pt-BR`);
    await expect(page.locator('body')).toHaveAttribute('data-area', 'account');
    expect(await brands(), 'at its address').toEqual(plan);
    expect(await placed(), 'at its address').toEqual(['account-area null']);
  });

// On an iPhone a tap gives what it taps no focus, and the browser then takes
// the title's, which a script gives, for the keyboard's (`:focus-visible`).
// Here that match comes from a real key, and the tap after it is told to the
// page alone.
test("an area's title has a ring from the keyboard only, with the focus on it either way", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}plan`);
  await taken(page);
  const ringed = async (area: AppArea, ring: boolean) => {
    const title = page.locator(`#${area}-title`);
    await expect(title).toBeFocused();
    expect(await title.evaluate((e) => e.matches(':focus-visible'))).toBe(true);
    await expect(title).toHaveCSS('outline-style', ring ? 'solid' : 'none');
  };
  const tapped = () =>
    page.evaluate(() =>
      document.body.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true }),
      ),
    );
  for (const area of ['saved', 'account'] as const) {
    await page.locator(`#nav-${area}`).focus();
    await page.keyboard.press('Enter');
    await ringed(area, true);
    await tapped();
    await ringed(area, false);
  }
  await page.goBack();
  await ringed('saved', false);
  await page.goForward();
  await ringed('account', false);
  // What is typed in a field is no going through the page; Tab is.
  await page.locator('#account-email').focus();
  await page.keyboard.type('a');
  await expect(page.locator('body')).not.toHaveAttribute('data-keyboard');
  await page.keyboard.press('Tab');
  await expect(page.locator('body')).toHaveAttribute('data-keyboard');
});

// The same for the controls a script focuses: with Plan's sheet closed its
// title is away and its button of the bar takes the focus, and More's menu and
// button take it as the menu opens and closes.
test('a control focused on the way between areas has a ring from the keyboard only', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}plan`);
  await taken(page);
  // As an iPhone does, with no focus left on the handle.
  await page
    .locator('#panel-toggle')
    .evaluate((handle: HTMLElement) => handle.click());
  await expect(page.locator('#route-panel')).toBeHidden();
  const ringed = async (id: string) => {
    const control = page.locator(`#${id}`);
    await expect(control).toBeFocused();
    expect(await control.evaluate((e) => e.matches(':focus-visible'))).toBe(
      true,
    );
    await expect(control).toHaveCSS('outline-style', 'solid');
    await page.evaluate(() =>
      document.body.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true }),
      ),
    );
    await expect(control).toHaveCSS('outline-style', 'none');
    await expect(control).toBeFocused();
  };
  for (const way of ['navigation', 'back']) {
    await page.locator('#nav-saved').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#saved-title')).toBeFocused();
    if (way === 'back') await page.goBack();
    else {
      await page.locator('#nav-plan').focus();
      await page.keyboard.press('Enter');
    }
    await ringed('nav-plan');
    await expect(page.locator('#nav-plan')).toHaveAttribute(
      'aria-current',
      'page',
    );
    // The keys that move the focus bring the ring with it.
    await page.keyboard.press('Tab');
    await expect(page.locator('#nav-saved')).toHaveCSS(
      'outline-style',
      'solid',
    );
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#nav-plan')).toHaveCSS('outline-style', 'solid');
  }
  for (const path of ['plan', 'help']) {
    await page.goto(base + path);
    await taken(page);
    await page.locator('#nav-more').focus();
    await page.keyboard.press('Enter');
    await ringed('more-settings');
    await page.keyboard.press('Escape');
    await ringed('nav-more');
  }
});

test('My account at its address opens Plan in a build without accounts', async ({
  page,
}) => {
  await page.goto(`${previewBase}account?lang=pt-BR`);
  await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
  await expect(page.locator('#nav-account')).toBeHidden();
  await expect(page).toHaveURL(/\/plan\?lang=pt-BR/);
});

test('Back and Forward go over the areas shown, the route on screen kept and nothing asked again', async ({
  page,
}) => {
  const own = ownRequests(page);
  await routed(page, 'pt-BR');
  await own;
  const before = await planner(page);
  const requests = requestsTo(page, LOOKUPS);
  let loads = 0;
  page.on('load', () => loads++);
  const length = await page.evaluate(() => history.length);
  const at = async (area: AppArea) => {
    await expect(page.locator('body')).toHaveAttribute('data-area', area);
    await expect(page).toHaveURL(
      `${base}${area}?lang=pt-BR${(await planner(page)).hash}`,
    );
  };
  const path = ['saved', 'account', 'settings', 'plan'] as const;
  for (const area of path) {
    await openArea(page, area);
    await at(area);
  }
  expect(await page.evaluate(() => history.length)).toBe(length + 4);
  await expect(page).toHaveTitle(/Planejador/);
  for (const area of ['settings', 'account', 'saved', 'plan'] as const) {
    await page.goBack();
    await at(area);
  }
  for (const area of path) {
    await page.goForward();
    await at(area);
  }
  expect(await planner(page)).toEqual(before);
  expect(requests).toEqual([]);
  // Edited since: every earlier entry now has the route on screen.
  await page.locator('#reverse').click();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  const edited = await planner(page);
  expect(edited.hash).not.toBe(before.hash);
  const after = requests.length;
  await page.goBack();
  await expect(page).toHaveTitle('Nautavo: Ajustes');
  await at('settings');
  // To an entry of the same area over another: no link to open either.
  await page.evaluate(() => history.go(-3));
  await at('plan');
  expect((await planner(page)).fields).toEqual(edited.fields);
  expect((await planner(page)).hash).toBe(edited.hash);
  await page.evaluate(() => history.go(4));
  await at('plan');
  expect(requests.length).toBe(after);
  expect(loads).toBe(0);
});

test('a route link followed in the page opens its route, and Back the one before it', async ({
  page,
}) => {
  await routed(page, 'pt-BR');
  const first = (await planner(page)).fields;
  await openArea(page, 'saved');
  await openArea(page, 'plan');
  const other = defaults();
  other.points = [
    { name: 'Start', coord: [-22.91, -43.21] },
    { name: 'Destination', coord: [-22.92, -43.22] },
  ];
  await page.evaluate((hash) => (location.hash = hash), encodeState(other));
  await expect(page.locator('#location-0')).toHaveValue(/-22\.91/);
  await openArea(page, 'settings');
  await page.goBack();
  await expect(page.locator('#location-0')).toHaveValue(/-22\.91/);
  await page.goBack();
  await expect(page.locator('#location-0')).toHaveValue(first[0]);
  await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
});

test('each area of the navigation is a link to its address, which a new tab opens', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await routed(page, 'pt-BR');
  const { hash } = await planner(page);
  for (const area of AREAS)
    await expect(page.locator(`#nav-${area}`)).toHaveJSProperty(
      'href',
      `${base}${area}?lang=pt-BR${hash}`,
    );
  const [apart] = await Promise.all([
    context.waitForEvent('page'),
    page.locator('#nav-settings').click({ modifiers: ['ControlOrMeta'] }),
  ]);
  await expect(apart.locator('#settings-area')).toBeVisible();
  await apart.close();
  await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
});

for (const [language, chosen] of [
  ['pt-BR', 'Lupa'],
  ['en-US', 'Magnifier'],
] as const)
  test(`a reload in Settings keeps its choices in the page's language, in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(
      (language) => localStorage.setItem('language', language),
      language,
    );
    await page.goto(`${base}plan`);
    await openArea(page, 'settings');
    await page.locator('#point-placement').selectOption('loupe');
    const saved = () =>
      page.evaluate(() => localStorage.getItem('point-placement'));
    const kept = await saved();
    const shown = () =>
      page
        .locator('#settings-area select')
        .evaluateAll((selects) =>
          (selects as HTMLSelectElement[]).flatMap((select) =>
            [...select.options].map((option) => option.text),
          ),
        );
    const placement = page.locator('#point-placement option:checked');
    await expect(placement).toHaveText(chosen);
    const before = await shown();
    // Reloaded there, or opened at its address.
    for (const open of [
      () => page.reload(),
      () => page.goto(`${base}settings`),
    ]) {
      await open();
      await expect(page.locator('#settings-area')).toBeVisible();
      await expect(placement).toHaveText(chosen);
      expect(await shown()).toEqual(before);
      expect(await saved()).toBe(kept);
    }
  });

test.describe('by touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  for (const keyboard of [false, true])
    test(`one tap on Back closes a point's search, and one on Saved then shows it, the route untouched (${keyboard ? 'after a keyboard was put down' : 'no keyboard'})`, async ({
      page,
    }) => {
      const own = ownRequests(page);
      await routed(page, 'pt-BR');
      await own;
      const before = await planner(page);
      const press = await onScreenKeyboard(page);
      await page.locator('#location-1').tap();
      const menu = page.getByRole('option', { name: /Escolher no mapa/ });
      await expect(menu).toBeVisible();
      if (keyboard) {
        await press(300);
        await press(0);
      }
      const requests = requestsTo(page, LOOKUPS);
      if (keyboard) await touchesOnly(page, '.point-back');
      else await page.locator('.point-back').tap();
      await expect(menu).toHaveCount(0);
      await expect(page.locator('#app-nav')).toBeVisible();
      const saved = (await page.locator('#nav-saved').boundingBox())!;
      // Where a finger falls, whatever is there.
      await page.touchscreen.tap(
        saved.x + saved.width / 2,
        saved.y + saved.height / 2,
      );
      await expect(page.locator('#saved-area')).toBeVisible();
      await expect(menu).toHaveCount(0);
      await expect(page.locator('#app-nav')).toBeVisible();
      // Marked as the area shown, also under the finger that tapped it.
      const mark = (id: string) =>
        page
          .locator(`#${id} .button-icon`)
          .evaluate((e) => getComputedStyle(e).backgroundColor);
      expect(await mark('nav-saved')).toBe('rgb(231, 243, 241)');
      expect(await mark('nav-plan')).toBe('rgba(0, 0, 0, 0)');
      // Back in Plan: the focus in it, no field in use, no menu and no search
      // by themselves.
      await page.locator('#nav-plan').tap();
      await expect(
        page.locator('#route-panel :focus:not(input, textarea)'),
      ).toHaveCount(1);
      await page.waitForTimeout(400);
      await expect(menu).toHaveCount(0);
      const after = await planner(page);
      expect([after.hash, after.fields, after.download]).toEqual([
        before.hash,
        before.fields,
        before.download,
      ]);
      expect(requests).toEqual([]);
    });

  /**
   * Touches on a control as an iPhone sends them for the first tap after a
   * keyboard is put down with its field in focus: to the right control, with
   * no mouse event or click after them. Chromium always sends the click after
   * a real touch, so these are made in the page.
   */
  const touchesOnly = (
    page: Page,
    control: string,
    kind:
      | 'tap'
      | 'cancelled'
      | 'moved away and back'
      | 'lifted elsewhere'
      | 'held'
      | 'below it'
      | 'with a second finger' = 'tap',
  ) =>
    page.locator(control).evaluate(async (target, kind) => {
      const box = target.getBoundingClientRect();
      // Near its top for a finger that then leaves it by a little.
      const y =
        kind === 'below it'
          ? box.bottom + 16
          : box.y + (kind === 'lifted elsewhere' ? 4 : box.height / 2);
      const finger = (identifier: number, dy = 0) =>
        new Touch({
          identifier,
          target,
          clientX: box.x + box.width / 2,
          clientY: y + dy,
        });
      const send = (type: string, changed: Touch, touches: Touch[]) =>
        target.dispatchEvent(
          new TouchEvent(type, {
            bubbles: true,
            cancelable: type !== 'touchcancel',
            touches,
            targetTouches: touches,
            changedTouches: [changed],
          }),
        );
      const one = finger(1);
      send('touchstart', one, [one]);
      if (kind === 'moved away and back')
        for (const dy of [-80, 0]) {
          const moved = finger(1, dy);
          send('touchmove', moved, [moved]);
        }
      if (kind === 'held')
        await new Promise((resolve) => setTimeout(resolve, 600));
      if (kind === 'with a second finger') {
        const two = finger(2);
        send('touchstart', two, [one, two]);
        send('touchend', two, [one]);
      }
      if (kind === 'cancelled') send('touchcancel', one, []);
      else
        send('touchend', finger(1, kind === 'lifted elsewhere' ? -12 : 0), []);
    }, kind);

  /** Counts the clicks the navigation gets, from a finger or from the app. */
  const countClicks = (page: Page) =>
    page.evaluate(() => {
      const seen = { clicks: 0 };
      Object.assign(window, { seen });
      document
        .getElementById('app-nav')!
        .addEventListener('click', () => seen.clicks++, { capture: true });
    });
  const clicks = (page: Page) =>
    page.evaluate(
      () => (window as unknown as { seen: { clicks: number } }).seen.clicks,
    );

  /** My account's email, a field with the navigation below it: a point's has
   * its search over the whole screen. */
  async function emailField(page: Page) {
    await openArea(page, 'account');
    return page.locator('#account-email');
  }
  /** An email being typed, its keyboard put down, the field in focus. */
  async function draftPutDown(page: Page) {
    const press = await onScreenKeyboard(page);
    const email = await emailField(page);
    await email.tap();
    await press(300);
    await email.fill('Ru');
    await press(0);
    await expect(email).toBeFocused();
    await expect(page.locator('#app-nav')).toBeVisible();
    await countClicks(page);
  }

  for (const sent of ['touches and no click', 'a whole tap'] as const)
    test(`the first tap after the email's keyboard is put down opens Saved once and keeps the draft (${sent})`, async ({
      page,
    }) => {
      const own = ownRequests(page);
      await routed(page, 'pt-BR');
      await own;
      await draftPutDown(page);
      const before = await planner(page);
      const entries = await page.evaluate(() => history.length);
      const requests = requestsTo(page, LOOKUPS);
      if (sent === 'a whole tap') await page.locator('#nav-saved').tap();
      else await touchesOnly(page, '#nav-saved');
      await expect(page.locator('#saved-title')).toBeFocused();
      await page.waitForTimeout(400);
      expect(await clicks(page)).toBe(1);
      await page.locator('#nav-account').tap();
      await expect(page.locator('#account-email')).toHaveValue('Ru');
      const after = await planner(page);
      expect([after.hash, after.fields, after.download]).toEqual([
        before.hash,
        before.fields,
        before.download,
      ]);
      // One step of the history to Saved, one back to My account: no tap counted twice.
      expect(await page.evaluate(() => history.length)).toBe(entries + 2);
      expect(requests).toEqual([]);
    });

  for (const sent of ['touches and no click', 'a whole tap'] as const)
    test(`the first tap after a keyboard is put down opens More and leaves it open (${sent})`, async ({
      page,
    }) => {
      await routed(page, 'pt-BR');
      await draftPutDown(page);
      if (sent === 'a whole tap') await page.locator('#nav-more').tap();
      else await touchesOnly(page, '#nav-more');
      await page.waitForTimeout(400);
      await expect(page.locator('#more-menu')).toBeVisible();
      expect(await clicks(page)).toBe(1);
    });

  for (const kind of [
    'cancelled',
    'moved away and back',
    'lifted elsewhere',
    'held',
    'below it',
    'with a second finger',
  ] as const)
    test(`a touch on Saved that is no tap does nothing after a keyboard is put down (${kind})`, async ({
      page,
    }) => {
      await (await safeArea(page)).set({ ...NO_INSETS, bottom: 34 });
      await routed(page, 'pt-BR');
      await draftPutDown(page);
      await touchesOnly(page, '#nav-saved', kind);
      expect(await clicks(page)).toBe(0);
      await expect(page.locator('#saved-area')).toBeHidden();
      // The next tap is whole.
      await page.locator('#nav-saved').tap();
      await expect(page.locator('#saved-area')).toBeVisible();
      expect(await clicks(page)).toBe(1);
    });

  test('touches on the navigation are left to the browser unless a keyboard was just put down, and a press with no touch still works after it', async ({
    page,
  }) => {
    await routed(page, 'pt-BR');
    const email = await emailField(page);
    await countClicks(page);
    // No field in use, then one in focus that brought up no keyboard.
    await touchesOnly(page, '#nav-saved');
    await email.focus();
    await touchesOnly(page, '#nav-saved');
    expect(await clicks(page)).toBe(0);
    await expect(page.locator('#saved-area')).toBeHidden();
    // As a screen reader presses it.
    await draftPutDown(page);
    await page
      .locator('#nav-saved')
      .evaluate((button: HTMLElement) => button.click());
    await expect(page.locator('#saved-title')).toBeFocused();
    expect(await clicks(page)).toBe(1);
  });

  // The field is left first and the keyboard then goes down over the bar, as
  // when it is put away on iOS. Chromium has no such keyboard: this covers the
  // page's own part, its timers and layout changes, not the phone's.
  for (const delay of [0, 120, 300])
    test(`one tap on Saved as the keyboard goes down shows Saved (${delay} ms after the field is left)`, async ({
      page,
    }) => {
      await routed(page, 'pt-BR');
      const email = await emailField(page);
      const press = await onScreenKeyboard(page);
      const saved = (await page.locator('#nav-saved').boundingBox())!;
      await email.tap();
      await press(300);
      await expect(page.locator('#app-nav')).toBeHidden();
      await email.blur();
      await page.waitForTimeout(delay);
      await page.touchscreen.tap(
        saved.x + saved.width / 2,
        saved.y + saved.height / 2,
      );
      await press(0);
      await expect(page.locator('#saved-area')).toBeVisible();
      await expect(email).not.toBeFocused();
    });

  test('leaving Settings from the language list keeps the language and does not go back into the list', async ({
    page,
  }) => {
    await routed(page, 'pt-BR');
    await openArea(page, 'settings');
    const language = page.locator('#language');
    await language.focus();
    await page.locator('#nav-saved').tap();
    await expect(page.locator('#saved-title')).toBeFocused();
    await openArea(page, 'settings');
    await expect(page.locator('#settings-title')).toBeFocused();
    await expect(language).toHaveValue('pt-BR');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  });
});

for (const { width, height } of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 320 },
  { width: 640, height: 900 },
  { width: 700, height: 320 },
])
  for (const language of ['en-US', 'pt-BR'] as const)
    test(`More opens its menu whole, in order, and closes it at ${width}×${height} (${language})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await routed(page, language);
      // Where the bar has room for one more, Settings leaves the menu.
      const room = width >= 600;
      const more = page.locator('#nav-more');
      const menu = page.locator('#more-menu');
      await expect(more.locator('.icon-more')).toBeVisible();
      await expect(more.locator('.button-label')).toBeVisible();
      await expect(more).toHaveText(language === 'pt-BR' ? 'Mais' : 'More');
      await more.click();
      const words =
        language === 'pt-BR'
          ? ['Ajustes', 'Ajuda', 'Novidades']
          : ['Settings', 'Help', "What's new"];
      const choices = menu.locator(':is(button, a):visible');
      await expect(choices).toHaveText(room ? words.slice(1) : words);
      await expect(page.locator('#nav-settings')).toBeVisible({
        visible: room,
      });
      expect(await navProblems(page)).toEqual([]);
      await expect(choices.first()).toBeFocused();
      const box = (await menu.boundingBox())!;
      const nav = (await page.locator('#app-nav').boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y + box.height).toBeLessThanOrEqual(nav.y);
      for (const choice of await choices.all())
        expect((await choice.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      expect(await coveredControls(page, '#more-menu')).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
      await expect(more).toBeFocused();
      // A press on another area only closes it, as anywhere outside it.
      await more.click();
      const saved = (await page.locator('#nav-saved').boundingBox())!;
      await page.mouse.click(
        saved.x + saved.width / 2,
        saved.y + saved.height / 2,
      );
      await expect(menu).toBeHidden();
      await expect(more).toBeFocused();
      await expect(page.locator('#saved-area')).toBeHidden();
      await page.locator('#nav-saved').click();
      await expect(page.locator('#saved-area')).toBeVisible();
      // Settings is an area of its own; More marks it where it holds it.
      await openArea(page, 'settings');
      await expect(menu).toBeHidden();
      await expect(page.locator('#settings-title')).toBeFocused();
      if (!room) {
        await more.click();
        await expect(page.locator('#more-settings')).toHaveAttribute(
          'aria-current',
          'page',
        );
      }
    });

// With More open a screen reader must neither read nor press what is behind
// it, and a finger must not either: two ways in, each held by itself
// (src/popup-menu.ts). Chromium shows what it offers a screen reader and what
// each press does; VoiceOver's own cursor needs an iPhone.
test.describe('an open More holds the page behind it', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  /** What the harmless controls of Plan used here hold. */
  const behind = (page: Page) =>
    page.evaluate(() => ({
      area: document.body.dataset.area,
      sheet: document
        .getElementById('panel-toggle')!
        .getAttribute('aria-expanded'),
      layers: document
        .getElementById('layers-toggle')!
        .getAttribute('aria-expanded'),
      tab: document.querySelector('[role="tab"][aria-selected="true"]')?.id,
      hash: location.hash,
    }));

  for (const { width, height } of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 568, height: 320 },
  ])
    for (const language of ['en-US', 'pt-BR'] as const)
      test(`focus and screen readers reach only its options and More at ${width}×${height} (${language})`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height });
        await routed(page, language);
        const all = await reachedControls(page);
        await tapMore(page);
        await expect(page.locator('#more-settings')).toBeFocused();
        const names =
          language === 'pt-BR'
            ? ['Mais', 'Ajustes', 'Ajuda', 'Novidades']
            : ['More', 'Settings', 'Help', "What's new"];
        expect(await reachedControls(page)).toEqual(names);
        const inside = ['more-settings', 'more-help', 'more-changelog'];
        const visited: string[] = [];
        for (let press = 0; press < 12; press++) {
          await page.keyboard.press('Tab');
          visited.push(
            await page.evaluate(() => document.activeElement?.id ?? ''),
          );
        }
        // The body (no id) is where the browser's own controls come in.
        expect(visited.slice(0, 2)).toEqual(inside.slice(1));
        expect(
          visited.filter((id) => id && ![...inside, 'nav-more'].includes(id)),
        ).toEqual([]);
        await page.locator('#more-help').focus();
        await page.keyboard.press('Escape');
        await expect(page.locator('#more-menu')).toBeHidden();
        await expect(page.locator('#nav-more')).toBeFocused();
        expect(await reachedControls(page)).toEqual(all);
      });

  test('a tap outside it, on the panel, the map, another area or More, only closes it', async ({
    page,
  }) => {
    await routed(page);
    const before = await behind(page);
    await watchBehindMore(page);
    for (const target of [
      '#panel-toggle',
      '#layers-toggle',
      '#travel-route',
      '#nav-saved',
      '#nav-plan',
      '#nav-more',
      '#map',
    ]) {
      const box = (await page.locator(target).boundingBox())!;
      // Opened with no touch for a tap on More itself, or the two would be
      // one double tap, whose second click Chromium drops.
      if (target === '#nav-more')
        await page
          .locator(target)
          .evaluate((control: HTMLElement) => control.click());
      else await tapMore(page);
      // The map by its top left, away from the menu and the panel.
      const [x, y] =
        target === '#map' ? [60, 200] : [box.width / 2, box.height / 2];
      await page.touchscreen.tap(box.x + x, box.y + y);
      await expect(page.locator('#more-menu'), target).toBeHidden();
      await expect(page.locator('#nav-more'), target).toBeFocused();
      expect(await behind(page), target).toEqual(before);
    }
    expect(await behindMore(page)).toEqual([]);
    // The page is back: the next tap is whole.
    await page.locator('#layers-toggle').tap();
    expect((await behind(page)).layers).toBe('true');
  });

  test('a control behind it, even one it covers, does nothing when a screen reader presses it', async ({
    page,
  }) => {
    await routed(page);
    const before = await behind(page);
    await watchBehindMore(page);
    await tapMore(page);
    const covered = await page.evaluate(() => {
      const menu = document
        .getElementById('more-menu')!
        .getBoundingClientRect();
      const box = document
        .getElementById('tab-elevation')!
        .getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      return x > menu.left && x < menu.right && y > menu.top && y < menu.bottom;
    });
    expect(covered).toBe(true);
    for (const target of [
      '#tab-elevation',
      '#layers-toggle',
      '#panel-toggle',
      '#nav-saved',
    ]) {
      await tapMore(page);
      // As a screen reader presses it, with no touch.
      await page
        .locator(target)
        .evaluate((control: HTMLElement) => control.click());
      await expect(page.locator('#more-menu'), target).toBeHidden();
      await expect(page.locator('#nav-more'), target).toBeFocused();
      expect(await behind(page), target).toEqual(before);
    }
    expect(await behindMore(page)).toEqual([]);
  });

  for (const way of ['tap', 'Enter', 'screen reader'] as const)
    test(`each option opens its area and takes the focus there, also from that area (${way})`, async ({
      page,
    }) => {
      await routed(page);
      for (const [area, title] of [
        ['settings', '#settings-title'],
        ['help', '#help-area .area-title'],
        ['changelog', '#changelog-area .area-title'],
      ] as const)
        for (const from of ['another area', 'the same area']) {
          const option = page.locator(`#more-${area}`);
          await tapMore(page);
          if (way === 'tap') await option.tap();
          else if (way === 'Enter') await option.press('Enter');
          else await option.evaluate((control: HTMLElement) => control.click());
          await expect(page.locator('#more-menu')).toBeHidden();
          await expect(page.locator('body')).toHaveAttribute('data-area', area);
          await expect(page.locator(title), from).toBeFocused();
          expect(await page.locator('.menu-shield').count()).toBe(0);
        }
    });

  test('it does not stay over the page when the bar turns into the rail or the browser goes back', async ({
    page,
  }) => {
    await routed(page);
    const free = () =>
      page.evaluate(
        () =>
          !document.querySelector('main')!.inert &&
          !document.querySelector('.menu-shield'),
      );
    await openArea(page, 'help');
    await tapMore(page);
    expect(await free()).toBe(false);
    await page.goBack();
    await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
    await expect(page.locator('#more-menu')).toBeHidden();
    expect(await free()).toBe(true);
    await tapMore(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.locator('#nav-more')).toBeHidden();
    await expect.poll(free).toBe(true);
    await page.locator('#nav-saved').click();
    await expect(page.locator('#saved-area')).toBeVisible();
  });
});

for (const [width, height] of [
  [760, 501],
  [1024, 600],
  [1280, 800],
])
  for (const language of ['en-US', 'pt-BR'] as const)
    test(`the rail has every place once, whole, and no More at ${width}×${height} (${language})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await routed(page, language);
      await expect(page.locator('#app-nav :is(button, a):visible')).toHaveText(
        language === 'pt-BR'
          ? [
              'Planejar',
              'Salvos',
              'Minha conta',
              'Ajustes',
              'Ajuda',
              'Novidades',
            ]
          : ['Plan', 'Saved', 'My account', 'Settings', 'Help', "What's new"],
      );
      expect(await navProblems(page)).toEqual([]);
      expect(await coveredControls(page, '#app-nav')).toEqual([]);
      await expect(page.locator('#more-menu')).toBeHidden();
    });

test('Plan holds neither the saved lists nor the links of More, and a point still takes a favorite', async ({
  browser,
}) => {
  const page = await device(browser, {
    viewport: { width: 390, height: 844 },
    rows: { favorites: [favorite('Corner bakery')] },
  });
  await setLanguage(page, 'en-US');
  await expect(page.locator('#sheet details')).not.toHaveCount(0);
  for (const gone of [
    '#saved-list',
    '#favorite-list',
    '#more-help',
    '#nav-help',
  ])
    await expect(page.locator(`#sheet ${gone}`)).toHaveCount(0);
  await expect(page.locator('#start-map')).toBeVisible();
  await expect(page.locator('#start-import')).toBeVisible();
  await expect(page.locator('.start-options')).not.toContainText('Export');
  await page.locator('#location-0').focus();
  await page.getByRole('option', { name: /Corner bakery/ }).click();
  await expect(page.locator('#location-0')).toHaveValue('Corner bakery');
});

test('the area shows at once while My account loads slowly, its place held, and never when it is ready', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/account-ui|AccountPanel/, async (route) => {
    await held;
    await route.continue();
  });
  await routed(page);
  const loading = page.locator('#account-loading');
  const opacity = () =>
    loading.evaluate((e) => Number(getComputedStyle(e).opacity));
  // Highlighted and titled in the tap itself, nothing awaited.
  expect(
    await page.evaluate(() => {
      const button = document.getElementById('nav-account')!;
      button.click();
      return [
        button.getAttribute('aria-current'),
        document.getElementById('account-title')!.checkVisibility(),
      ];
    }),
  ).toEqual(['page', true]);
  await expect.poll(opacity).toBe(1);
  await expect(loading).toHaveText('Loading…');
  // The bar works meanwhile.
  await openArea(page, 'saved');
  await openArea(page, 'account');
  release();
  await expect(page.locator('#account-out')).toBeVisible();
  await expect(loading).toBeHidden();
  // Ready: no placeholder for a single frame.
  await openArea(page, 'plan');
  expect(
    await page.evaluate(async () => {
      document.getElementById('nav-account')!.click();
      const seen: boolean[] = [];
      for (let frame = 0; frame < 20; frame++) {
        seen.push(
          document.getElementById('account-loading')!.checkVisibility(),
        );
        await new Promise(requestAnimationFrame);
      }
      return seen.some(Boolean);
    }),
  ).toBe(false);
});

test('My account that fails to load says so under its title and loads when entered again', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(/account-ui|AccountPanel/, (route) => route.abort());
  await routed(page);
  await openArea(page, 'account');
  await expect(page.locator('#account-offline')).not.toBeEmpty();
  await expect(page.locator('#account-loading')).toBeHidden();
  await page.unroute(/account-ui|AccountPanel/);
  await openArea(page, 'plan');
  await openArea(page, 'account');
  await expect(page.locator('#account-offline')).toBeEmpty();
});

for (const language of ['en-US', 'pt-BR'] as const) {
  const offline =
    language === 'pt-BR'
      ? 'Isto precisa de conexão. Tente de novo quando a conexão voltar.'
      : 'This needs a connection. Try again when you are back online.';
  test(`a part loaded ahead that fails says so only once it is asked for, in ${language} (#563)`, async ({
    page,
  }) => {
    // Its file is the map's too: only what loads it here fails, as told.
    const start = 'var navigation = onDemand(() => Promise.all([';
    await replaceInApp(
      page,
      start,
      `${start}new Promise((_, fail) => (window.failPart = fail)), `,
    );
    const fail = () =>
      page.evaluate(() => {
        const asked = window as { failPart?: ((e: Error) => void) | undefined };
        const { failPart } = asked;
        delete asked.failPart;
        failPart?.(Error('No connection'));
        return !!failPart;
      });
    await routed(page, language);
    const status = page.locator('#status');
    await hearPage(page);
    // The route is ready: whatever is told from now on stays.
    await expect.poll(fail, { timeout: 15000 }).toBe(true);
    await page.waitForTimeout(500);
    await expect(status).not.toHaveText(offline);
    expect(await said(page)).not.toContain(offline);
    // Asked for, it is told where the route's other results are, once.
    await page.locator('#travel-route').click();
    await expect.poll(fail).toBe(true);
    await expect(status).toHaveText(offline);
    await heardOnce(page, offline);
  });
  test(`My account that fails to load is told in its area alone, in ${language} (#563)`, async ({
    page,
  }) => {
    await page.route(/AccountPanel/, (route) => route.abort());
    await routed(page, language);
    const status = page.locator('#status');
    const before = await status.textContent();
    await page.waitForTimeout(2000);
    await openArea(page, 'account');
    await expect(page.locator('#account-offline')).toHaveText(offline);
    await openArea(page, 'plan');
    await expect(status).toHaveText(before!);
  });
}

/** The languages Help is read in, each time it is asked for. */
function helpRead(page: Page): string[] {
  const read: string[] = [];
  page.on('request', (request) => {
    const { pathname, searchParams } = new URL(request.url());
    if (request.resourceType() === 'fetch' && pathname === '/help')
      read.push(searchParams.get('lang') ?? 'none');
  });
  return read;
}
const helpIn = (page: Page, language: Language) =>
  page.locator(`#help-area article:visible#${partId('help', language)}`);

for (const { language, asked } of [
  // Its own first, and what is kept ahead for later.
  { language: 'en-US', asked: ['en-US', 'pt-BR'] },
  { language: 'pt-BR', asked: ['pt-BR', 'en-US'] },
  { language: 'es', asked: ['es', 'en-US', 'pt-BR'] },
] satisfies { language: Language; asked: Language[] }[])
  test(`Help in the app loads the text of ${language} and what is kept ahead, no other, each once`, async ({
    page,
  }) => {
    const read = helpRead(page);
    await page.goto(`${base}plan?lang=${language}`);
    await openArea(page, 'help');
    await expect(helpIn(page, language)).toHaveCount(1);
    await expect(page.locator('#help-area article')).toHaveCount(asked.length);
    await expect(page.locator('#help-area article:visible')).toHaveCount(1);
    await openArea(page, 'plan');
    await openArea(page, 'help');
    await expect(helpIn(page, language)).toHaveCount(1);
    expect(read).toEqual(asked);
  });

test('Help read in the app changes language without a connection, as the app does', async ({
  page,
  context,
}) => {
  await page.goto(`${base}plan?lang=en-US`);
  await openArea(page, 'help');
  await expect(helpIn(page, 'en-US')).toHaveCount(1);
  await expect(page.locator('#help-area article')).toHaveCount(2);
  await context.setOffline(true);
  await setLanguage(page, 'pt-BR');
  await expect(helpIn(page, 'pt-BR')).toHaveCount(1);
  await setLanguage(page, 'en-US');
  await expect(helpIn(page, 'en-US')).toHaveCount(1);
});

test('Help that does not come in the language chosen stays in English, and is in it once it can', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto(`${base}plan?lang=en-US`);
  await openArea(page, 'help');
  await expect(page.locator('#help-area article')).toHaveCount(2);
  const read = helpRead(page);
  // Never answered, then refused.
  const spanish = '**/help?lang=es';
  await page.route(spanish, () => undefined);
  await setLanguage(page, 'es');
  await openArea(page, 'help');
  await expect.poll(() => read).toEqual(['es']);
  await page.clock.runFor(TEXT_TIMEOUT);
  await expect(helpIn(page, 'en-US')).toHaveCount(1);
  await expect(page.locator('#nav-plan')).toHaveText('Planificar');
  expect(read).toEqual(['es']);
  await page.unroute(spanish);
  await page.route(spanish, (route) => route.abort());
  await openArea(page, 'plan');
  await openArea(page, 'help');
  await expect.poll(() => read).toEqual(['es', 'es']);
  await expect(helpIn(page, 'en-US')).toHaveCount(1);
  await page.unroute(spanish);
  await openArea(page, 'plan');
  await openArea(page, 'help');
  await expect(helpIn(page, 'es')).toHaveCount(1);
  await expect(page.locator('#help-area article:visible')).toHaveCount(1);
});

test('Help that cannot load says so, and comes once it can', async ({
  page,
}) => {
  const any = '**/help?lang=*';
  await page.route(any, (route) => route.abort());
  await page.goto(`${base}plan?lang=es`);
  await openArea(page, 'help');
  await expect(page.locator('#help-offline')).toBeVisible();
  await expect(page.locator('#help-area article')).toHaveCount(0);
  await page.unroute(any);
  await openArea(page, 'plan');
  await openArea(page, 'help');
  await expect(helpIn(page, 'es')).toHaveCount(1);
});

test('Help of a version of the site without the language chosen shows its English', async ({
  page,
}) => {
  // As the one before Spanish has it: one page, with each text it has.
  await page.route('**/help?lang=*', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<html lang="en-US"><main><article id="help-en" lang="en-US"><p>As before</p></article><article id="help-pt" lang="pt-BR" hidden><p>Como antes</p></article></main>',
    }),
  );
  await page.goto(`${base}plan?lang=es`);
  await openArea(page, 'help');
  await expect(helpIn(page, 'en-US')).toHaveText('As before');
  await setLanguage(page, 'pt-BR');
  await openArea(page, 'help');
  await expect(helpIn(page, 'pt-BR')).toHaveText('Como antes');
});
