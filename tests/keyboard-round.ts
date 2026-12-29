import { expect, type Page } from '@playwright/test';
import type { Finding } from './accessibility-problems';

// Tab once around a screen, and to one control of it (keyboard.spec.ts,
// first-screen.spec.ts).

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
  /** Its selector, as it had the focus. */
  lastPlace?: string;
  /** The weather marks that did not show at some time, most counted by
   * another, as the map moved to the one with the focus. */
  counted: Set<HTMLElement>;
}
type Walked = Window & { round: Round };

/**
 * Notes the controls Tab should reach in what is on top, the open sheet or the
 * page, and how each one looks. Returns how many they are.
 */
export const startRound = (page: Page) =>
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
      counted: new Set(),
    };
    return controls.length;
  });
/** Each control of the round as it is now: its selector, or none once gone,
 * and whether another counted it. */
const controlsNow = (page: Page) =>
  page.evaluate(() => {
    const { controls, now, selector, counted } = (window as unknown as Walked)
      .round;
    return controls.map((control) => {
      const e = now(control);
      return {
        target: e.isConnected ? selector(e) : null,
        counted: counted.has(control),
      };
    });
  });

/** The control with the focus and its state; none of the round's, no `at`. */
export const focused = (page: Page) =>
  page.evaluate(() => {
    const round = (window as unknown as Walked).round;
    const { controls, rest, look, now, selector } = round;
    const control = document.activeElement as HTMLElement;
    for (const mark of controls)
      if (now(mark).matches('.weather-marker-clustered'))
        round.counted.add(mark);
    // The one that had the focus as the round began, now without it.
    const unknown = rest.indexOf(undefined);
    if (unknown >= 0 && controls[unknown] !== control)
      rest[unknown] = look(controls[unknown]);
    // Out of the page, whose first control comes next.
    if (control === document.body) round.last = undefined;
    const at = controls.findIndex((e) => now(e) === control);
    if (at < 0) return {};
    controls[at] = control;
    // One drawn again since, as the climbs are with the road data: the one now
    // in its place, as a control out of the page is before and after nothing.
    const last =
      round.last && !round.last.isConnected
        ? document.querySelector(round.lastPlace!)
        : round.last;
    round.last = control;
    round.lastPlace = selector(control);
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
export const settled = (page: Page) =>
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
export async function round(page: Page): Promise<Finding[]> {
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
  controls.forEach(({ target, counted }, at) => {
    if (target && !counted && !reached.includes(at))
      found.push({
        at,
        rule: 'focus-missed',
        target,
        why: 'Tab never reaches it',
      });
  });
  return found.map(({ at, target, ...finding }) => ({
    ...finding,
    target: controls[at].target ?? target,
  }));
}
/** Takes Tab to `control`, from where the focus is. */
export async function tabTo(page: Page, control: string) {
  const target = page.locator(control);
  for (let presses = 0; presses < 150; presses++) {
    if (await target.evaluate((e) => e === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}
