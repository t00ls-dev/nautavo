import { byId as $ } from './dom';
import {
  AREA_LOOKS,
  MORE,
  PAGE_AREAS,
  navControl,
  setupMore,
  type Area,
  type NavArea,
  type PageArea,
} from './app-nav';
import { FIELD, focusQuietly, watchInput } from './focus-ring';
import { onControl, opensElsewhere } from './nav-controls';
import { isTap, type TouchAt } from './tap-hold';

/**
 * The app's areas, one shown at a time and chosen in the main navigation
 * (src/app-nav.ts): Plan, Saved, My account and Settings, parts of the same
 * page, and Help, What's new, the privacy page and the terms, which show the
 * text of their own pages (src/app-pages.ts), the last two opened by a link
 * and with no place in the navigation. Each has its own address
 * (src/area-history.ts), which a reload, a bookmark or a new tab opens.
 *
 * Layout only. Plan is the planner as it was: beside another area it stays
 * laid out and drawn beneath it, only inert, so its route, points, map view
 * and scroll are exactly as left and nothing is routed or fitted again.
 * Leaving Plan closes only its menus, which the modules that own them do on
 * `areaChanges`.
 */
const PLACES = Object.keys(AREA_LOOKS) as NavArea[];
const AREAS: Area[] = [...new Set<Area>([...PLACES, ...PAGE_AREAS])];

/** Says `{ from, to }` (`AreaChange`) after the shown area changed. */
export const areaChanges = new EventTarget();
export type AreaChange = CustomEvent<{ from: Area; to: Area }>;

let current: Area = 'plan';
/** The area shown. */
export const currentArea = (): Area => current;

const navButton = (area: NavArea) => $(`nav-${area}`);
/** Where an area is chosen: in the navigation and, for some, in More. */
const navControls = (area: NavArea) => [
  navButton(area),
  ...(MORE.some((held) => held === area) ? [$(`more-${area}`)] : []),
];
/** Plan is the planner itself: its sheet (or side panel) and its map. */
const planParts = () => [$('sheet'), $('map').parentElement!];
const areaElement = (area: Exclude<Area, 'plan'>) => $(`${area}-area`);

/**
 * Where the focus was last in each area, to go back to it. Kept as the focus
 * moves, since a click on the navigation takes it before the area changes.
 */
const lastFocus = new Map<Area, HTMLElement>();
const areaParts = (area: Area) =>
  area === 'plan' ? planParts() : [areaElement(area)];

const focusable = (element: HTMLElement | undefined) =>
  !!element &&
  element.isConnected &&
  element.getClientRects().length > 0 &&
  !element.closest('[inert], [hidden]');

function focusIn(area: Area, restore: boolean) {
  const back = lastFocus.get(area);
  if (restore && focusable(back) && !back!.matches(FIELD)) {
    focusQuietly(back!);
    return;
  }
  // The area's title, which a screen reader reads as the area it entered;
  // never a field, even one left in use, so no keyboard, menu or picker
  // comes up by itself. Plan's title is in its
  // panel, which may be closed: its button in the navigation then.
  const title =
    area === 'plan'
      ? document.querySelector<HTMLElement>('#route-panel > h1')
      : areaElement(area).querySelector<HTMLElement>('.area-title');
  focusQuietly(focusable(title ?? undefined) ? title! : navButton('plan'));
}

/**
 * What an area still loading shows in its content: its place held (`true`),
 * nothing, or `failed`, why it could not load.
 */
export function holdPlace(
  area: 'account' | PageArea,
  loading: boolean,
  failed = '',
): void {
  $(`${area}-loading`).hidden = !loading;
  $(`${area}-offline`).textContent = failed;
}

/** Where Plan's brand starts a new route: its own link, the page's `#`. */
let newRoute: string | null = null;
/**
 * The brand, one for every area and never a copy: Plan's, at the head of
 * the area shown. Only in Plan is it the link that starts a new route; at
 * another area's head it is a picture, which starts nothing. Plan's header,
 * left empty beneath that area, is not drawn (style.css): an iPhone showed
 * the brand twice in My account while each area had a copy of its own.
 */
function placeBrand(area: Area) {
  const brand = document.querySelector<HTMLAnchorElement>('a.brand')!;
  newRoute ??= brand.getAttribute('href');
  const head =
    area === 'plan'
      ? $('sheet').querySelector(':scope > header')!
      : areaElement(area).querySelector('.area-head')!;
  head.prepend(brand);
  if (area === 'plan') {
    brand.setAttribute('href', newRoute!);
    brand.removeAttribute('aria-hidden');
  } else {
    brand.removeAttribute('href');
    brand.setAttribute('aria-hidden', 'true');
  }
}

/**
 * Shows `to` in place of the area shown. The focus goes to where it was in
 * `to` when it was left (with `restore`), else to its title; as the page opens
 * (no `focus`) it stays with the page, as in any page just loaded: nobody
 * moved it, and a browser draws its ring round a title focused then.
 */
export function showArea(
  to: Area,
  { restore = true, focus = true } = {},
): void {
  const from = current;
  if (to === from) return;
  current = to;
  // A field in use ends here: its keyboard, menu or picker goes with it, and
  // a list left open keeps the choice it had.
  const field = document.activeElement;
  if (field instanceof HTMLElement && field.matches(FIELD)) field.blur();
  for (const part of planParts()) part.inert = to !== 'plan';
  for (const area of AREAS)
    if (area !== 'plan') areaElement(area).hidden = area !== to;
  document.body.dataset.area = to;
  placeBrand(to);
  for (const area of PLACES)
    for (const control of navControls(area))
      if (area === to) control.setAttribute('aria-current', 'page');
      else control.removeAttribute('aria-current');
  areaChanges.dispatchEvent(
    new CustomEvent('change', { detail: { from, to } }),
  );
  if (focus) focusIn(to, restore);
}

/**
 * Shows `to` from a link in the area shown, which takes the focus again on
 * the way back: an iPhone gives a link no focus as it is tapped.
 */
export function showFrom(link: HTMLElement, to: Area): void {
  lastFocus.set(current, link);
  showArea(to);
}

/**
 * The main navigation: each area's link, with its icon and word, More
 * with those the bar of phones has no room for, and the brand at the head of
 * the area shown (`placeBrand`). My account stays
 * hidden unless `account` (a build with accounts).
 */
export function setupAreas(options: { account: boolean }): void {
  for (const area of PLACES) {
    const button = navButton(area);
    navControl(button, AREA_LOOKS[area].icon, AREA_LOOKS[area].label);
    for (const control of navControls(area))
      control.onclick = (event) => {
        // A new tab opens the area's own address.
        if (opensElsewhere(event)) return;
        event.preventDefault();
        // The area already shown, chosen again in More: its title.
        if (area === current && control !== button) focusIn(area, false);
        else showArea(area);
      };
  }
  navButton('account').hidden = !options.account;
  // Closed before the area shown takes the focus, as on the browser's Back.
  areaChanges.addEventListener('change', setupMore());
  watchKeyboard();
  watchInput();
  finishTapAfterKeyboard($('app-nav'));
  placeBrand(current);
  document.body.dataset.area = current;
  document.addEventListener('focusin', (event) => {
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      areaParts(current).some((part) => part.contains(target))
    )
      lastFocus.set(current, target);
  });
}

/** The field that kept the focus when its keyboard was put down. */
let putDown: Element | null = null;
/** A screen this much shorter (px) than it was has a keyboard over it; a
 * browser's own bars take less. */
const KEYBOARD = 120;
/**
 * `keyboard-open` on the page while an on-screen keyboard covers part of it,
 * the only time a field being typed in takes the bar away (style.css). A
 * field with the focus and no keyboard, as after it is put down, keeps the
 * bar in view and working.
 */
function watchKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  let width = 0,
    tallest = 0,
    wasOpen = false;
  const update = () => {
    const height = viewport.height * viewport.scale;
    const across = Math.round(viewport.width * viewport.scale);
    if (across !== width) {
      width = across;
      tallest = window.innerHeight;
    }
    tallest = Math.max(tallest, height);
    const open = tallest - height > KEYBOARD;
    document.body.classList.toggle('keyboard-open', open);
    if (open === wasOpen) return;
    wasOpen = open;
    const field = document.activeElement;
    putDown = !open && field?.matches(FIELD) ? field : null;
  };
  viewport.addEventListener('resize', update);
  update();
}

/**
 * Finishes the first tap on the navigation after a keyboard was put down with
 * its field still in focus. An iPhone sends that tap's touches to the right
 * control but no click after them, so the tap did nothing and a second was
 * needed. Only that tap is finished here, and only when it is one: a single
 * finger, short, in place and lifted on the control it pressed. Its touch is
 * then cancelled, so a browser that would send the click does not send it
 * too. Every other tap, and a screen reader's or a keyboard's press, stays
 * the browser's own click.
 */
function finishTapAfterKeyboard(nav: HTMLElement) {
  let control: HTMLElement | null = null,
    down: TouchAt | null = null;
  const at = (event: TouchEvent): TouchAt => {
    const { clientX: x, clientY: y } = event.changedTouches[0];
    return { x, y, time: event.timeStamp };
  };
  const drop = () => (control = down = null);
  nav.addEventListener(
    'touchstart',
    (event) => {
      drop();
      if (event.touches.length !== 1) return;
      if (!putDown || document.activeElement !== putDown) return;
      const pressed = (event.target as Element).closest<HTMLElement>(
        'button, a',
      );
      down = at(event);
      control = pressed && onControl(pressed, down.x, down.y) ? pressed : null;
    },
    { passive: true },
  );
  nav.addEventListener(
    'touchmove',
    (event) => {
      if (down && !isTap(down, at(event))) drop();
    },
    { passive: true },
  );
  nav.addEventListener('touchcancel', drop, { passive: true });
  nav.addEventListener('touchend', (event) => {
    const pressed = control,
      from = down;
    drop();
    if (!pressed || !from || event.touches.length || !event.cancelable) return;
    const up = at(event);
    if (!isTap(from, up)) return;
    if (!pressed.contains(document.elementFromPoint(up.x, up.y))) return;
    if (!onControl(pressed, up.x, up.y)) return;
    event.preventDefault();
    putDown = null;
    pressed.click();
  });
}
