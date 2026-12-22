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
  COMPUTER,
  expectSaved,
  gpxPoints,
  PHONE,
  routeReady,
} from './app-helpers';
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

/** What the page keeps while Tab goes once around a screen. */
interface Round {
  controls: HTMLElement[];
  /** How each looks without the focus; not yet known of the one with it. */
  rest: (string | undefined)[];
  look: (control: HTMLElement) => string;
  /** The same control now: the map makes its marks anew as it moves. */
  now: (control: HTMLElement) => HTMLElement;
  selector: (control: Element) => string;
  /** The last control reached since the focus came into the page. */
  last?: HTMLElement | undefined;
}
type Walked = Window & { round: Round };

/**
 * Notes the controls Tab should reach in what is on top, the open sheet or the
 * page, and how each one looks. Returns how many they are.
 */
const startRound = (page: Page) =>
  page.evaluate(() => {
    const CONTROLS =
      'a[href], button, input, select, textarea, summary, [tabindex]';
    const top =
      [...document.querySelectorAll('dialog:modal')].at(-1) ?? document.body;
    // Out of Tab's way on purpose: the titles an area focuses, and the tabs
    // and suggestions the arrows go through.
    const elsewhere = (e: HTMLElement) =>
      e.tabIndex < 0 && e.matches('h1, [role="tab"], [role="option"]');
    // Of a group of radio buttons Tab reaches the chosen one alone.
    const unchosen = (e: Element) =>
      e instanceof HTMLInputElement &&
      e.type === 'radio' &&
      !e.checked &&
      !!top.querySelector(`input[type="radio"][name="${e.name}"]:checked`);
    const controls = [...top.querySelectorAll<HTMLElement>(CONTROLS)].filter(
      (e) =>
        !elsewhere(e) &&
        !e.matches(':disabled') &&
        !e.closest('[inert]') &&
        e.checkVisibility({ visibilityProperty: true }) &&
        !unchosen(e),
    );
    // The outline and shadow of the control or of what shows it: its label,
    // what comes after it and each box around it with no other control.
    const look = (control: HTMLElement) => {
      const shown = [control, ...((control as HTMLInputElement).labels ?? [])];
      if (control.nextElementSibling instanceof HTMLElement)
        shown.push(control.nextElementSibling);
      for (
        let box = control.parentElement;
        box && box !== top && box.querySelectorAll(CONTROLS).length === 1;
        box = box.parentElement
      )
        shown.push(box);
      return shown
        .flatMap((e) =>
          [null, '::before', '::after'].map((part) => {
            const { outlineStyle, outlineWidth, outlineColor, boxShadow } =
              getComputedStyle(e, part);
            return outlineStyle === 'none'
              ? boxShadow
              : [outlineStyle, outlineWidth, outlineColor, boxShadow].join();
          }),
        )
        .join(';');
    };
    // By its name, which each mark has.
    const MARK = '.maplibregl-marker';
    const now = (control: HTMLElement) => {
      if (control.isConnected || !control.matches(MARK)) return control;
      const name = control.getAttribute('aria-label');
      const marks = [...top.querySelectorAll<HTMLElement>(MARK)];
      return (
        marks.find((e) => e.getAttribute('aria-label') === name) ?? control
      );
    };
    const selector = (e: Element): string =>
      e.id
        ? `#${CSS.escape(e.id)}`
        : `${e.parentElement ? `${selector(e.parentElement)} > ` : ''}${e.localName}:nth-child(${[...(e.parentElement?.children ?? [e])].indexOf(e) + 1})`;
    (window as unknown as Walked).round = {
      controls,
      rest: controls.map((e) =>
        e === document.activeElement ? undefined : look(e),
      ),
      look,
      now,
      selector,
    };
    return controls.length;
  });
/** A selector of each control of the round as it is now, or none once gone. */
const controlsNow = (page: Page) =>
  page.evaluate(() => {
    const { controls, now, selector } = (window as unknown as Walked).round;
    return controls.map(now).map((e) => (e.isConnected ? selector(e) : null));
  });

/** The control with the focus and its state; none of the round's, no `at`. */
const focused = (page: Page) =>
  page.evaluate(() => {
    const round = (window as unknown as Walked).round;
    const { controls, rest, look, now, selector } = round;
    const control = document.activeElement as HTMLElement;
    // The one that had the focus as the round began, now without it.
    const unknown = rest.indexOf(undefined);
    if (unknown >= 0 && controls[unknown] !== control)
      rest[unknown] = look(controls[unknown]);
    // Out of the page, whose first control comes next.
    if (control === document.body) round.last = undefined;
    const at = controls.findIndex((e) => now(e) === control);
    if (at < 0) return {};
    controls[at] = control;
    const last = round.last;
    round.last = control;
    const { left, top, width, height } = control.getBoundingClientRect();
    const own = [control, ...((control as HTMLInputElement).labels ?? [])];
    const over = new Set<string>();
    let shows = false;
    for (const x of [0.02, 0.25, 0.5, 0.75, 0.98])
      for (const y of [0.05, 0.25, 0.5, 0.75, 0.95]) {
        // The clear shield under an open menu hides nothing.
        const hit = document
          .elementsFromPoint(left + width * x, top + height * y)
          .find((e) => !e.matches('.menu-shield'));
        if (hit && own.some((e) => e.contains(hit))) {
          shows = true;
          continue;
        }
        const box =
          hit?.closest(
            'dialog, nav, [id$="-menu"], .map-popup, #action-bar, #sheet',
          ) ?? hit?.closest('[id]');
        over.add(box ? box.id || box.className : 'nothing');
      }
    return {
      at,
      target: selector(control),
      shows,
      over: [...over].join(', '),
      ring: look(control) !== rest[at],
      follows:
        !last ||
        last === control ||
        !!(
          last.compareDocumentPosition(control) &
          Node.DOCUMENT_POSITION_FOLLOWING
        ),
    };
  });

/**
 * Waits for what a Tab sets moving to end, as a person's next one would come
 * after it: the sheet of a phone, whole while a point field has the focus, and
 * the map with its marks. Each may only start in the frame after another ends.
 */
const settled = (page: Page) =>
  page.evaluate(async () => {
    const { plannerMap } = window as unknown as {
      plannerMap?: { gl(): { isMoving(): boolean } | null };
    };
    const moves = () =>
      !!plannerMap?.gl()?.isMoving() ||
      document
        .getAnimations()
        .some(
          ({ effect, playState }) =>
            playState === 'running' &&
            effect?.getComputedTiming().endTime !== Infinity,
        );
    for (let still = 0; still < 3; still = moves() ? 0 : still + 1)
      await new Promise(requestAnimationFrame);
  });

/**
 * Takes Tab once around the screen, from where the focus is. What it finds:
 * a control Tab does not reach, or reaches before one that comes first in the
 * page, and one that has the focus with no ring or wholly out of sight.
 */
async function round(page: Page): Promise<Finding[]> {
  const count = await startRound(page);
  const reached: number[] = [];
  const found: (Finding & { at: number })[] = [];
  let before = '';
  // A date takes a Tab for each of its parts, and the browser's own bar one.
  for (let presses = 0; presses < 2 * count + 20; presses++) {
    await page.keyboard.press('Tab');
    await settled(page);
    const now = await focused(page);
    if (now.at === undefined || now.at === reached.at(-1)) continue;
    const { at, target } = now;
    if (at === reached[0]) break;
    const add = (rule: string, why: string) =>
      found.push({ at, rule, target, why });
    if (!now.follows) add('focus-order', `after ${before}`);
    if (!now.shows) add('focus-hidden', `under ${now.over}`);
    if (!now.ring) add('focus-ring', 'looks as without the focus');
    reached.push(at);
    before = target;
  }
  // Where each one is by the end, as the page may have changed meanwhile.
  const controls = await controlsNow(page);
  controls.forEach((target, at) => {
    if (target && !reached.includes(at))
      found.push({
        at,
        rule: 'focus-missed',
        target,
        why: 'Tab never reaches it',
      });
  });
  return found.map(({ at, target, ...finding }) => ({
    ...finding,
    target: controls[at] ?? target,
  }));
}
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

/** Takes Tab to `control`, from where the focus is. */
async function tabTo(page: Page, control: string) {
  const target = page.locator(control);
  for (let presses = 0; presses < 150; presses++) {
    if (await target.evaluate((e) => e === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

for (const view of [
  { ...PHONE, language: 'pt' },
  { ...COMPUTER, language: 'en' },
] satisfies View[]) {
  const where = `on a ${isPhone(view) ? 'phone' : 'computer'}`;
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
    // The page as a person may have left it: a link in the window's last
    // pixels, and the focus on the one before.
    await page.evaluate(() => {
      const links = [...document.querySelectorAll('article a')].filter((e) =>
        e.checkVisibility(),
      ) as HTMLElement[];
      const next = links.findIndex(
        (e) => e.getBoundingClientRect().top > innerHeight,
      );
      links[next - 1].focus({ preventScroll: true });
      const { bottom } = links[next].getBoundingClientRect();
      window.scrollTo(0, scrollY + bottom - innerHeight + 8);
    });
    await page.keyboard.press('Tab');
    await settled(page);
    const { known, others } = await sorted(
      page,
      await hidden(page, 'focus-hidden'),
      knownOn('help', view, ROUND),
    );
    expect(others).toEqual([]);
    // Always met here, where the round above meets it only at times.
    expect(known).toHaveLength(isPhone(view) ? 1 : 0);
  });

  test(`a point of the map takes the focus where the arrows left the map, ${where}`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const screen = 'Plan with a route';
    await WALKS['a route in Plan'](page, view).next();
    await startRound(page);
    // Until the first point is where the panel is.
    for (let presses = 0; presses < 3; presses++) {
      await mapCanvas(page).press(isPhone(view) ? 'ArrowUp' : 'ArrowRight');
      await settled(page);
    }
    await tabTo(page, '.route-marker[aria-label^="1, "]');
    await settled(page);
    const expected = knownOn(screen, view, knownTo('focus-not-followed'));
    const found = await hidden(page, 'focus-not-followed');
    expectOnly(expected, await sorted(page, found, expected), screen);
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
