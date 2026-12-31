import { byId as $, text } from './dom';
import { icon, iconControl, type IconName } from './icons';
import { popupMenu } from './popup-menu';

/**
 * What the main navigation shows, shared by the planner (src/app/AppNav.tsx)
 * and by the pages opened on their own, which carry the same bar
 * (src/help.ts): the places it has, and More with its menu. Help and What's
 * new are areas too, which show the text of their own pages
 * (src/app-pages.ts), as are the privacy page and the terms, which have no
 * place in the navigation.
 */
export const PAGE_AREAS = ['help', 'changelog', 'privacy', 'terms'] as const;
export type PageArea = (typeof PAGE_AREAS)[number];
export type NavArea =
  'plan' | 'saved' | 'account' | 'settings' | 'help' | 'changelog';
export type Area = NavArea | PageArea;
export const AREA_LOOKS: Record<NavArea, { icon: IconName; label: string }> = {
  plan: { icon: 'map', label: 'Plan' },
  saved: { icon: 'bookmark', label: 'Saved' },
  account: { icon: 'person', label: 'My account' },
  settings: { icon: 'settings', label: 'Settings' },
  help: { icon: 'help', label: 'Help' },
  changelog: { icon: 'news', label: "What's new" },
};
/** All the navigation says, in English. */
export const NAV_WORDS = [
  ...Object.values(AREA_LOOKS).map(({ label }) => label),
  'More',
  'Main',
];
/** Whether the navigation has a place for `area`. */
export const inNav = (area: string): area is NavArea =>
  Object.hasOwn(AREA_LOOKS, area);
export const isPage = (area: string): area is PageArea =>
  PAGE_AREAS.some((page) => page === area);

/** The area at the address `path`, each at its own name: `/plan`, `/saved`... */
export function areaAt(path: string): Area | null {
  const name = path.slice(1);
  return inNav(name) || isPage(name) ? name : null;
}

/** The areas More's menu holds, where the bar has no room for them. */
export const MORE = ['settings', 'help', 'changelog'] as const;

/** A click the browser takes to another tab or window by itself. */
export const opensElsewhere = (event: MouseEvent) =>
  event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;

/** How far from a control, in px, a finger still presses it: what a browser
 * itself allows a touch that just misses one. */
const REACH = 8;
/**
 * Whether a press at `x`, `y` is the control's, not on the rest of its part
 * of the bar (`.app-nav :is(button, a)::after`), over the safe area.
 */
export function onControl(control: Element, x: number, y: number): boolean {
  const box = control.getBoundingClientRect();
  return (
    x >= box.left - REACH &&
    x <= box.right + REACH &&
    y >= box.top - REACH &&
    y <= box.bottom + REACH
  );
}

/**
 * A press on the blank of the bar is a tap outside any control, as any other
 * outside a menu or a list. Whether `event`, on `control`, was one.
 */
export function pressesBlank(event: MouseEvent, control: Element): boolean {
  // A keyboard's or a screen reader's press has no point.
  if (!event.detail || onControl(control, event.clientX, event.clientY))
    return false;
  event.preventDefault();
  event.stopImmediatePropagation();
  control.parentElement!.dispatchEvent(
    new MouseEvent('click', { bubbles: true }),
  );
  return true;
}

/**
 * Gives the control the name its word shows, and keeps the word itself from a
 * screen reader. On an iPhone a link counts as one element only with nothing
 * readable inside: with the word readable, just the word answers a finger
 * exploring, not the icon or the space beside it.
 */
function nameOnControl(control: HTMLElement): void {
  const word = control.querySelector('.button-label')!;
  control.setAttribute('aria-label', word.textContent);
  word.setAttribute('aria-hidden', 'true');
}

/**
 * A control of the bar: its icon over its word, which is also its name.
 *
 * A finger exploring with a screen reader finds a control at every point of
 * the bar, never what the page has behind it, which takes two things on an
 * iPhone. Where a point is on no control, WebKit looks for another element
 * near it: each control therefore answers for its whole part of the bar
 * (`::after`, src/style.css), though a tap far below it, over the safe area,
 * still presses nothing. And its name is on the control alone
 * (`nameOnControl`).
 */
export function navControl(
  control: HTMLElement,
  name: IconName,
  label: string,
): void {
  iconControl(control, name, label);
  // The word shows under the icon: no tooltip repeats it.
  control.removeAttribute('title');
  nameOnControl(control);
  control.addEventListener('click', (event) => pressesBlank(event, control), {
    capture: true,
  });
}

/**
 * More: three dots and its word, and the menu they open, which holds the page
 * behind it while open. Returns what closes it when the area changes by
 * itself.
 */
export function setupMore(): () => void {
  navControl($('nav-more'), 'more', 'More');
  const show = popupMenu($('nav-more'), $('more-menu'), { modal: true });
  for (const area of MORE) {
    const choice = $(`more-${area}`);
    choice.replaceChildren(
      icon(AREA_LOOKS[area].icon),
      text('span', choice.textContent.trim(), 'button-label'),
    );
    nameOnControl(choice);
  }
  return () => show(false);
}
