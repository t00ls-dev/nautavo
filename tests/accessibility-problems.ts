import { expect, type Page } from '@playwright/test';
import { separatePages } from './app-helpers';
import { isPhone, type Screen, type View } from './screens';

// The accessibility problems this version is known to have, with what each one
// means to a person. accessibility.spec.ts and keyboard.spec.ts, which found
// them, fail on any other: another rule, control, name, reason or screen. They
// fail as well on an entry they no longer find, so what is solved leaves this
// list in the same change. An entry only records what was already published; a
// new problem is solved, not added here.

interface Expected {
  /** What is found, as the tests' report names it. */
  problem: string;
  /** The axe-core rule that finds it, or the check of keyboard.spec.ts. */
  rule: string;
  /** A selector of the elements that have it, and no other. */
  control: string;
  /** Their accessible name, where the name is what is wrong. */
  name?: RegExp;
  /** What the check says of it, where the rule alone says too little. */
  why?: RegExp;
  /** The screens that show it, where not all may. */
  screens?: readonly Screen[];
  /** Who meets it, how, and what would solve it. */
  context: string;
}
export interface KnownProblem extends Expected {
  /** Its success criterion in WCAG 2.2. */
  criterion: string;
  /** Every screen that shows it, on phones alone with `phones`. */
  screens: readonly Screen[];
  phones?: true;
  /** Where the text falls decides whether a screen shows it; a test of its
   * own always meets it. */
  sometimes?: true;
}

/** Found by axe-core (accessibility.spec.ts). */
export const AXE_PROBLEMS: readonly KnownProblem[] = [
  {
    problem: 'a row of Saved leaves its second line out of its name',
    rule: 'label-content-name-mismatch',
    criterion: '2.5.3 Label in Name (A)',
    control: '.library-open',
    name: /^(Open saved route|Abrir rota salva): Coast loop$|^(Show on map|Mostrar no mapa): Bakery$/,
    screens: ['Saved routes', 'Favorite places'],
    context:
      'A route shows "Coast loop 42 km" and is named "Open saved route: Coast loop"; a favorite shows its place and is named "Show on map: Bakery". A screen reader says neither the distance nor the place, and a voice command with all the row shows does not open it. The second line should be in the name too.',
  },
  {
    problem: 'an action of Export leaves its second line out of its name',
    rule: 'label-content-name-mismatch',
    criterion: '2.5.3 Label in Name (A)',
    control: '#share, #share-image, #print-route',
    name: /^(Copy link|Route image|Print route|Copiar link|Imagem da rota|Imprimir rota)$/,
    screens: ['Export'],
    context:
      'Under "Copy link" the button shows "Recalculated when opened", which only who sees it gets to know. The second line should describe the button (aria-describedby) or be in its name.',
  },
  {
    problem: "a weather card's name puts other words among those it shows",
    rule: 'label-content-name-mismatch',
    criterion: '2.5.3 Label in Name (A)',
    control: '.weather-card',
    name: /(Show on map|Mostrar no mapa).*(Rain|Chuva) 80%/,
    screens: ['Weather'],
    context:
      'All the card shows is in its name, with "Show on map", the date and "Rain" in between, so a voice command has to say it as the name does. Those words belong before or after what the card shows.',
  },
  {
    problem: "a step's name says the road's number twice",
    rule: 'label-content-name-mismatch',
    criterion: '2.5.3 Label in Name (A)',
    control: '.step-item',
    name: /· RJ-071 · Coast road \/ RJ-071 ·/,
    screens: ['Itinerary'],
    context:
      'For a road with a name and a number, which routers give together: the step shows "Coast road / RJ-071" and is named "RJ-071 · Coast road / RJ-071". The number should be in the name once.',
  },
  {
    problem: "the map's weather marks have no space before km/h",
    rule: 'label-content-name-mismatch',
    criterion: '2.5.3 Label in Name (A)',
    control: '.weather-marker',
    name: /^20\skm\/h · (View weather|Ver clima): /,
    screens: [
      'Plan with a route',
      'Itinerary',
      'Weather',
      'Elevation',
      'Trip options',
      'A point of the map',
      'Export',
    ],
    context:
      'A false alarm to a person, as the mark shows "20 km/h" and its name starts with it. The number and the unit are two elements with no space between them in the text, which the rule reads as "20km/h". A space there would end it.',
  },
  {
    problem: 'a button that counts down to another code is named without it',
    rule: 'label-content-name-mismatch',
    criterion: '2.5.3 Label in Name (A)',
    control: '#account-resend, #account-delete-resend',
    name: /^(New code|Novo código|Send a new code|Enviar novo código)$/,
    screens: ['My account, its code', 'Delete account, step 3'],
    context:
      'A choice of the code (waitWords in src/account-ui.ts): the button shows "New code in 58s" and keeps the plain name, so a screen reader is not told each second. A voice command finds it by "New code". The time left could describe the button instead.',
  },
  {
    problem: 'the open sheet leaves a strip of Layers and analyses',
    rule: 'target-size',
    criterion: '2.5.8 Target Size (Minimum) (AA)',
    control: '#layers-toggle',
    why: /it is partially obscured/,
    screens: ['A point in use'],
    phones: true,
    context:
      'With a point field in use the sheet takes the height from 60 px down and covers the button but for its first 5 px, too thin a target. The button should be out of reach while the sheet covers it.',
  },
];

/** Found by going through the site with a keyboard (keyboard.spec.ts). */
export const KEYBOARD_PROBLEMS: readonly KnownProblem[] = [
  {
    problem: 'the open Export menu covers what Tab reaches after it',
    rule: 'focus-hidden',
    criterion: '2.4.11 Focus Not Obscured (Minimum) (AA)',
    control: ':not(#export-menu, #export-menu *)',
    why: /^under export-menu$/,
    screens: ['Export'],
    context:
      'Tab goes on from the last action to the page behind, with the menu still open over it: over the points on a computer and over nearly everything on a phone, where Escape no longer closes it either, as the menu hears that key only with the focus inside (popupMenu in src/popup-menu.ts). Leaving it should close it, or the page behind should be out of reach, as with More.',
  },
  {
    problem: 'an action of Export leaves the focus nowhere',
    rule: 'focus-lost',
    criterion: '2.4.3 Focus Order (A)',
    control: '#download, #share-image, #print-route, #close-export',
    why: /^to the page$/,
    screens: ['Export'],
    context:
      'The menu closes with the focus on the action chosen, which goes with it, so the focus falls to the page: after a download, after Close and once the sheets of Share image and Print route close. The next Tab starts far from Export. The focus should go back to the Export button, as it does with Escape.',
  },
  {
    problem: "a phone's sheet lowers over the button that clears a point",
    rule: 'focus-hidden',
    criterion: '2.4.11 Focus Not Obscured (Minimum) (AA)',
    control: '.point-clear',
    why: /^under (action-bar|app-nav|action-bar, app-nav)$/,
    screens: ['Plan with a route', 'Trip options', 'A point of the map'],
    phones: true,
    context:
      "The sheet is whole while a point field has the focus. Tab goes from it to the field's Clear, which brings the sheet back to half its height at once (lower in src/panel.ts) and leaves the button below it, under the actions and the navigation: point 3 at 390 px, points 2 and 3 at 430 px. The next Tab brings the panel along. The panel should scroll to what has the focus once the sheet has lowered.",
  },
  {
    problem: "a point's menu covers the marks under it",
    rule: 'focus-hidden',
    criterion: '2.4.11 Focus Not Obscured (Minimum) (AA)',
    control: '.route-marker, .weather-marker',
    why: /^under map-popup point-popup$/,
    screens: ['A point of the map'],
    phones: true,
    context:
      'Tab goes from the menu of a point to the points and weather marks, with the menu still open over the ones beside it. Escape no longer closes it either, as it hears that key only with the focus inside (createPointPopup in src/point-removal.ts). The route of these checks shows it on a phone; on a computer it takes points as close on the screen. Leaving the menu should close it.',
  },
  {
    problem: 'the map does not follow the focus to its marks',
    rule: 'focus-not-followed',
    criterion: '2.4.11 Focus Not Obscured (Minimum) (AA)',
    control: '.route-marker, .weather-marker',
    why: /^under sheet$/,
    screens: ['Plan with a route'],
    context:
      'Tab goes to every point and weather mark, also to the ones that the arrows, the zoom or a drag left under the panel or out of the window, and the map stays where it is. It should bring into sight the mark that takes the focus.',
  },
  {
    problem: 'a link of a page takes the focus under the bar of a phone',
    rule: 'focus-hidden',
    criterion: '2.4.11 Focus Not Obscured (Minimum) (AA)',
    control: 'article a',
    why: /^under app-nav$/,
    screens: separatePages,
    phones: true,
    sometimes: true,
    context:
      'A browser scrolls to what takes the focus only when it is out of the window, and what is at its foot is not, though the main navigation covers it. Only on the pages of text opened on their own, which scroll behind the bar; the areas of the planner end above it. A `scroll-padding-bottom` of the height of the bar would bring the link into sight.',
  },
];

/** What axe-core leaves for a person to decide (docs/ACCESSIBILITY.md). */
export const FOR_A_PERSON: readonly Expected[] = [
  {
    problem: 'contrast over the map, a picture, a gradient or a sheet',
    rule: 'color-contrast',
    control: '*',
    // Not the ones it leaves for their own colors, as text on its same color.
    why: /background color could not be determined|too short to determine|only non-text characters|has no value/,
    context:
      'axe-core cannot tell the color behind the text, or whether one letter, a sign or an empty field is text.',
  },
  {
    problem: 'an empty list of suggestions',
    rule: 'aria-required-children',
    control: '[role="listbox"]:empty',
    context: 'The list is in the page, with no height, before any suggestion.',
  },
  {
    problem: 'the zoom buttons show a sign',
    rule: 'label-content-name-mismatch',
    control: '.map-zoom-in, .map-zoom-out',
    context: '"+" and "−" are named "Zoom in" and "Zoom out".',
  },
  {
    problem: "a chosen point's marker is larger than its box",
    rule: 'target-size',
    control: '.route-marker.active',
    context: 'Its size is drawn past the 30 by 38 px it takes.',
  },
  {
    problem: 'the speed of a navigation has a name on a paragraph',
    rule: 'aria-prohibited-attr',
    control: '#nav-speed',
    context: 'Screen readers differ on the name of a paragraph.',
  },
  {
    problem: 'nothing to skip to while More is open',
    rule: 'bypass',
    control: 'html',
    screens: ['More'],
    context: 'More leaves the rest of the page out of reach, titles included.',
  },
];

/** The problems of `all` that `screen` has or, with `sometimes`, may have. */
export const knownOn = (
  screen: Screen,
  view: View,
  all: readonly KnownProblem[],
): KnownProblem[] =>
  all.filter(
    ({ screens, phones }) =>
      screens.includes(screen) && (!phones || isPhone(view)),
  );

/** A problem as a check found it. */
export interface Finding {
  rule: string;
  /** A selector of the element that has it. */
  target: string;
  /** What the check says of it. */
  why: string;
}
/**
 * Splits what was found in `page` into the entries of `expected` it is, by
 * name, and what is none of them, as whoever has to solve it needs it.
 */
export async function sorted(
  page: Page,
  found: readonly Finding[],
  expected: readonly Expected[],
): Promise<{ known: string[]; others: string[] }> {
  const elements = await page.evaluate(
    ([targets, controls]) =>
      targets.map((target) => {
        const element = document.querySelector(target);
        return {
          name:
            element?.getAttribute('aria-label') ??
            element?.textContent.replace(/\s+/g, ' ').trim().slice(0, 60),
          is: controls.map((control) => !!element?.matches(control)),
        };
      }),
    [
      found.map(({ target }) => target),
      expected.map(({ control }) => control),
    ] as const,
  );
  const known = new Set<string>();
  const others = new Set<string>();
  found.forEach(({ rule, target, why }, i) => {
    const { name, is } = elements[i];
    const entry = expected.find(
      (e, n) =>
        e.rule === rule &&
        is[n] &&
        (!e.name || e.name.test(name ?? '')) &&
        (!e.why || e.why.test(why)),
    );
    if (entry) known.add(entry.problem);
    else others.add(`${rule}: ${target} "${name}" ${why}`);
  });
  return { known: [...known], others: [...others] };
}
/**
 * Fails on what is new in `where` and on what it no longer has of `expected`,
 * and lets the test go on to the next screen, whatever this one had.
 */
export function expectOnly(
  expected: readonly KnownProblem[],
  { known, others }: Awaited<ReturnType<typeof sorted>>,
  where: string,
) {
  expect.soft(others, `new in ${where}`).toEqual([]);
  const solved = expected
    .filter(({ sometimes }) => !sometimes)
    .map(({ problem }) => problem)
    .filter((problem) => !known.includes(problem));
  expect
    .soft(solved, `not in ${where} any more: update accessibility-problems.ts`)
    .toEqual([]);
}
