import { test, expect, type Page } from '@playwright/test';
import {
  expectOnly,
  KEYBOARD_PROBLEMS,
  knownOn,
  sorted,
  type Finding,
} from './accessibility-problems';
import {
  base,
  closeNetwork,
  COAST_LOOP,
  COMPUTER,
  expectSaved,
  gpxPoints,
  PHONE,
  routeReady,
} from './app-helpers';
import { putAt } from './busy-map';
import { focused, round, settled, startRound, tabTo } from './keyboard-round';
import { mapCanvas, mapReady } from './map-helpers';
import { isPhone, WALKS, type View } from './screens';
import { readFile } from 'node:fs/promises';

// What a keyboard needs of every screen, which axe-core cannot tell: Tab
// reaches each control, in the page's order, in sight and with a ring; what
// the keyboard opens takes the focus and gives it back; and a route can be
// made, kept and exported with nothing else. More of the focus is in
// areas.spec.ts (the areas' titles, More and the way back to Plan),
// public-nav.spec.ts (the pages of text), map-layers.spec.ts, map-credits.spec.ts,
// compact-ui.spec.ts (the map's tools), points.spec.ts (Export's formats),
// weather.spec.ts (the marks and their cards) and account.spec.ts.

/** What is wrong, by `rule`, where the control with the focus is hidden. */
async function hidden(page: Page, rule: string): Promise<Finding[]> {
  const { target, shows, over } = await focused(page);
  return shows ? [] : [{ rule, target: target!, why: `under ${over}` }];
}

/** The known problems that `rules` find. */
const knownTo = (...rules: string[]) =>
  KEYBOARD_PROBLEMS.filter(({ rule }) => rules.includes(rule));
const ROUND = knownTo(
  'focus-missed',
  'focus-order',
  'focus-hidden',
  'focus-ring',
);

for (const view of [
  { ...PHONE, language: 'pt-BR' },
  { ...PHONE, language: 'es' },
  { ...COMPUTER, language: 'en-US' },
] satisfies View[]) {
  const where = `on a ${isPhone(view) ? 'phone' : 'computer'} (${view.language})`;
  for (const [what, walk] of Object.entries(WALKS))
    test(`Tab reaches every control of ${what}, in order, in sight and with a ring, ${where}`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      for await (const screen of walk(page, view)) {
        // A menu with the arrows' keys, which Tab leaves and closes
        // (map-layers.spec.ts).
        if (await page.locator('[role="menu"]:visible').count()) continue;
        const expected = knownOn(screen, view, ROUND);
        const found = await sorted(page, await round(page), expected);
        expectOnly(expected, found, screen);
      }
    });

  test(`what the keyboard opens takes the focus and gives it back, ${where}`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    // Saved, with a route in it and another one in Plan, not saved.
    await WALKS['the other areas'](page, view).next();
    /** Opens `sheet` from `control` and closes it with Escape. */
    const openAndClose = async (control: string, sheet: string) => {
      await page.locator(control).press('Enter');
      await expect(page.locator(sheet)).toBeVisible();
      await expect
        .soft(page.locator(`${sheet}:focus-within`), `focus in ${sheet}`)
        .toHaveCount(1);
      await page.keyboard.press('Escape');
      await expect(page.locator(sheet)).toBeHidden();
    };
    for (const [area, control, sheet] of [
      ['#nav-saved', '.library-open', '#replace-dialog'],
      ['#saved-tab-places', '#add-favorite', '#favorite-dialog'],
      ['#nav-plan', '#save-route', '#save-dialog'],
      ...(isPhone(view) ? [['#nav-plan', '#navigate', '#nav-notice']] : []),
    ]) {
      await page.locator(area).press('Enter');
      await openAndClose(control, sheet);
      await expect.soft(page.locator(control)).toBeFocused();
    }
    // An action of Export goes with its menu, which leaves its button.
    const found: Finding[] = [];
    for (const [action, sheet] of [
      ['#download'],
      ['#share-image', '#share-image-dialog'],
      ['#print-route', '#print-dialog'],
      // On a phone, whose Export is a sheet.
      ...(isPhone(view) ? [['#close-export']] : []),
    ]) {
      await page.locator('#export').press('Enter');
      await expect(page.locator('#export-menu:focus-within')).toBeVisible();
      if (sheet) await openAndClose(action, sheet);
      else await page.locator(action).press('Enter');
      await expect(page.locator('#export-menu')).toBeHidden();
      await settled(page);
      const back = await page.evaluate(() => document.activeElement!.id);
      if (back !== 'export')
        found.push({
          rule: 'focus-lost',
          target: action,
          why: back ? `to #${back}` : 'to the page',
        });
    }
    const expected = knownOn('Export', view, knownTo('focus-lost'));
    expectOnly(expected, await sorted(page, found, expected), 'Export');
  });

  test(`a link of a page of text takes the focus at the foot of the window, ${where}`, async ({
    page,
  }) => {
    await page.setViewportSize(view);
    await closeNetwork(page);
    await page.goto(`${base}help?lang=${view.language}`);
    await expect(page.locator('article:visible')).toHaveCount(1);
    await startRound(page);
    // The page as a person may have left it: the focus on a link, and the next
    // one in the window's last pixels, or partly past them.
    for (const above of [8, -8]) {
      await page.evaluate((above) => {
        const links = [...document.querySelectorAll('article a')].filter((e) =>
          e.checkVisibility(),
        ) as HTMLElement[];
        const next = links.findIndex(
          (e) => e.getBoundingClientRect().top > innerHeight,
        );
        links[next - 1].focus({ preventScroll: true });
        const { bottom } = links[next].getBoundingClientRect();
        window.scrollTo(0, scrollY + bottom - innerHeight + above);
      }, above);
      await page.keyboard.press('Tab');
      await settled(page);
      expect
        .soft(await hidden(page, 'focus-hidden'), `${above} px above the foot`)
        .toEqual([]);
    }
  });

  test(`a popup control takes the focus after the map moved it out of sight, ${where}`, async ({
    page,
  }) => {
    await WALKS['points that share a pin'](page, view).next();
    await settled(page);
    await page.locator('.map-list-row').first().focus();
    const close = page.locator('.point-popup-close');
    await putAt(page, COAST_LOOP.points[0].coord!, view.width / 2, 40);
    await expect(close).not.toBeInViewport();
    await startRound(page);
    await page.keyboard.press('Shift+Tab');
    await expect(close).toBeFocused();
    await settled(page);
    await expect(close).toBeInViewport({ ratio: 1 });
    // Nor under what stands over the map.
    expect(await hidden(page, 'focus-hidden')).toEqual([]);
  });

  test(`a point of the map takes the focus where the arrows left the map, ${where}`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await WALKS['a route in Plan'](page, view).next();
    await startRound(page);
    // Until the first point is where the panel is.
    for (let presses = 0; presses < 3; presses++) {
      await mapCanvas(page).press(isPhone(view) ? 'ArrowUp' : 'ArrowRight');
      await settled(page);
    }
    await tabTo(page, '.route-marker[aria-label^="1, "]');
    await settled(page);
    expect(await hidden(page, 'focus-hidden')).toEqual([]);
  });

  test(`a route is made, saved, opened and exported with the keyboard alone, ${where}`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const places = {
      Lighthouse: [-43.24, -22.93],
      'Long beach': [-43.19, -22.97],
    };
    await page.setViewportSize(view);
    await closeNetwork(page);
    await page.route('https://photon.komoot.io/**', (r) => {
      const name = new URL(r.request().url()).searchParams.get('q')!;
      const coordinates = places[name as keyof typeof places];
      return r.fulfill({
        json: {
          features: [
            { properties: { name }, geometry: { type: 'Point', coordinates } },
          ],
        },
      });
    });
    await page.goto(`${base}plan?lang=${view.language}`);
    await mapReady(page);
    for (const [i, name] of Object.keys(places).entries()) {
      await tabTo(page, `#location-${i}`);
      await page.keyboard.type(name);
      const place = page.locator(`#suggestions-${i} .suggestion-place`);
      await expect(place).toHaveCount(1);
      // After the field's own commands.
      for (let presses = 0; presses < 5; presses++) {
        if ((await place.getAttribute('aria-selected')) === 'true') break;
        await page.keyboard.press('ArrowDown');
      }
      await page.keyboard.press('Enter');
      await expect(page.locator(`#location-${i}`)).toHaveValue(name);
    }
    await routeReady(page);
    await tabTo(page, '#save-route');
    await page.keyboard.press('Enter');
    await tabTo(page, '#save-name');
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('By the coast');
    await page.keyboard.press('Enter');
    await expectSaved(page, { routes: 1 });
    await tabTo(page, '#nav-saved');
    await page.keyboard.press('Enter');
    await expect(page.locator('body')).toHaveAttribute('data-area', 'saved');
    await tabTo(page, '.library-open');
    await page.keyboard.press('Enter');
    await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
    await expect(page.locator('#route-name')).toHaveValue('By the coast');
    await tabTo(page, '#export');
    await page.keyboard.press('Enter');
    await tabTo(page, '#download');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.keyboard.press('Enter'),
    ]);
    expect(download.suggestedFilename()).toBe('by-the-coast.gpx');
    const track = await readFile(await download.path(), 'utf8');
    expect(gpxPoints(track)).toEqual(
      Object.values(places).map(([lon, lat]) => [lat, lon]),
    );
  });
}
