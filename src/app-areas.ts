import { byId as $ } from './dom';
import {
  AREA_LOOKS,
  isArea,
  isPage,
  MORE,
  navControl,
  onControl,
  opensElsewhere,
  setupMore,
  type Area,
  type PageArea,
} from './app-nav';
import { isTap, type TouchAt } from './tap-hold';

/**
 * The app's areas, one shown at a time and chosen in the main navigation
 * (src/app-nav.ts): Plan, Saved, My account and Settings, parts of the same
 * page with no address of their own, and Help and What's new, which show the
 * text of their own pages under those pages' addresses (src/app-pages.ts).
 * Which of the first four shows is kept only by name, in the state of the
 * page's own history entry, so a reload opens it again; never in the link,
 * storage or a request, and a new visit opens on Plan.
 *
 * Layout only. Plan is the planner as it was: beside another area it stays
 * laid out and drawn beneath it, only inert, so its route, points, map view
 * and scroll are exactly as left and nothing is routed or fitted again.
 * Leaving Plan closes only its menus, which the modules that own them do on
 * `areaChanges`.
 */
const ORDER = Object.keys(AREA_LOOKS) as Area[];

/** Says `{ from, to }` (`AreaChange`) after the shown area changed. */
export const areaChanges = new EventTarget();
export type AreaChange = CustomEvent<{ from: Area; to: Area }>;

let current: Area = 'plan';
/** The area shown. */
export const currentArea = (): Area => current;

const navButton = (area: Area) => $(`nav-${area}`);
/** Where an area is chosen: in the navigation and, for some, in More. */
const navControls = (area: Area) => [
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

/** A field that brings up a keyboard or a picker when it gets the focus. */
const FIELD =
  'textarea, select, input:not([type=checkbox], [type=radio], [type=range])';

const focusable = (element: HTMLElement | undefined) =>
  !!element &&
  element.isConnected &&
  element.getClientRects().length > 0 &&
  !element.closest('[inert], [hidden]');

function focusIn(area: Area, restore: boolean) {
  const back = lastFocus.get(area);
  if (restore && focusable(back) && !back!.matches(FIELD)) {
    back!.focus({ preventScroll: true });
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
  (focusable(title ?? undefined) ? title! : navButton(area)).focus({
    preventScroll: true,
  });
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
  for (const area of ORDER)
    if (area !== 'plan') areaElement(area).hidden = area !== to;
  document.body.dataset.area = to;
  for (const area of ORDER)
    for (const control of navControls(area))
      if (area === to) control.setAttribute('aria-current', 'page');
      else control.removeAttribute('aria-current');
  areaChanges.dispatchEvent(
    new CustomEvent('change', { detail: { from, to } }),
  );
  if (focus) focusIn(to, restore);
  if (!isPage(to)) rememberArea(to);
}

/**
 * Keeps `area`, its name alone, in the planner's entry of the browser's
 * history, beside what its state already holds. Help's and What's new's entry
 * (`{ page }`, src/app-pages.ts) is theirs and left as it is.
 */
export function rememberArea(area: Area): void {
  const state = history.state as Record<string, unknown> | null;
  if (isPage(state?.page) || (state?.area ?? 'plan') === area) return;
  const kept = { ...state };
  if (area === 'plan') delete kept.area;
  else kept.area = area;
  history.replaceState(Object.keys(kept).length ? kept : null, '');
}

/** The area this history entry showed before a reload: Plan when it holds
 * none, or one this build does not offer. */
export function rememberedArea(): Area {
  const area = (history.state as { area?: unknown } | null)?.area;
  const known = isArea(area) && !isPage(area) && !navButton(area).hidden;
  if (!known) rememberArea('plan');
  return known ? area : 'plan';
}

/**
 * The main navigation: each area's button, with its icon and word, More
 * with those the bar of phones has no room for, and the brand at the head of
 * each area as in Plan's header. My account stays
 * hidden unless `account` (a build with accounts).
 */
export function setupAreas(options: { account: boolean }): void {
  for (const area of ORDER) {
    const button = navButton(area);
    navControl(button, AREA_LOOKS[area].icon, AREA_LOOKS[area].label);
    for (const control of navControls(area))
      control.onclick = (event) => {
        // Help and What's new are links: a new tab opens their own page.
        if (control instanceof HTMLAnchorElement && opensElsewhere(event))
          return;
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
  finishTapAfterKeyboard($('app-nav'));
  // The brand, as a picture only: Plan's is a link that starts a new route,
  // which another area never does.
  const brand = document.querySelector('.sheet > header .brand')!;
  for (const head of document.querySelectorAll('.area-head')) {
    const mark = document.createElement('span');
    mark.className = 'brand';
    mark.setAttribute('aria-hidden', 'true');
    mark.append(...[...brand.children].map((child) => child.cloneNode(true)));
    head.append(mark);
  }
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
