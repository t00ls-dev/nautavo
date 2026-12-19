import { byId as $, text } from './dom';
import { icon, iconControl, type IconName } from './icons';
import { popupMenu } from './popup-menu';

/**
 * What the main navigation shows, shared by the planner (src/app-areas.ts)
 * and by Help and What's new, which carry the same bar on phones
 * (src/area-return.ts): the areas, and More with its menu. Help and What's new
 * are areas too, which show the text of their own pages (src/app-pages.ts).
 */
export type PageArea = 'help' | 'changelog';
export type Area = 'plan' | 'saved' | 'account' | 'settings' | PageArea;
export const AREA_LOOKS: Record<Area, { icon: IconName; label: string }> = {
  plan: { icon: 'map', label: 'Plan' },
  saved: { icon: 'bookmark', label: 'Saved' },
  account: { icon: 'person', label: 'My account' },
  settings: { icon: 'settings', label: 'Settings' },
  help: { icon: 'help', label: 'Help' },
  changelog: { icon: 'news', label: "What's new" },
};
export const isArea = (value: unknown): value is Area =>
  typeof value === 'string' && Object.hasOwn(AREA_LOOKS, value);
export const isPage = (value: unknown): value is PageArea =>
  value === 'help' || value === 'changelog';

/** The areas More's menu holds, where the bar has no room for them. */
export const MORE = ['settings', 'help', 'changelog'] as const;

/** A click the browser takes to another tab or window by itself. */
export const opensElsewhere = (event: MouseEvent) =>
  event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;

/** A control of the bar: its icon over its word, which is also its name. */
export function navControl(
  control: HTMLElement,
  name: IconName,
  label: string,
): void {
  iconControl(control, name, label);
  // The word shows under the icon: no tooltip repeats it.
  control.removeAttribute('title');
}

/** More: three dots and its word, and the menu they open. */
export function setupMore(): void {
  navControl($('nav-more'), 'more', 'More');
  popupMenu($('nav-more'), $('more-menu'));
  for (const area of MORE) {
    const choice = $(`more-${area}`);
    choice.replaceChildren(
      icon(AREA_LOOKS[area].icon),
      text('span', choice.textContent.trim(), 'button-label'),
    );
  }
}
