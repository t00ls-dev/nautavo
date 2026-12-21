import { byId as $ } from './dom';
import { popupMenu } from './popup-menu';

/**
 * How the main navigation's controls answer, in the planner
 * (src/app-nav.ts, src/app-areas.ts) and in the pages opened on their own
 * (src/help.ts), whose controls are drawn at build (src/ui/AppNav.vue): apart
 * from how they look, so those pages load no icon they do not draw.
 */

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

/** Leaves the presses on the control's part of the bar, but not on it (over
 * the safe area), to the bar's blank. */
export function ownPresses(control: HTMLElement): void {
  control.addEventListener(
    'click',
    (event) => {
      // A keyboard's or a screen reader's press has no point.
      if (!event.detail || onControl(control, event.clientX, event.clientY))
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      // A tap on the bar's blank, as any other outside a menu or a list.
      control.parentElement!.dispatchEvent(
        new MouseEvent('click', { bubbles: true }),
      );
    },
    { capture: true },
  );
}

/** The menu More opens, which holds the page behind it while open. */
export const moreMenu = () =>
  popupMenu($('nav-more'), $('more-menu'), { modal: true });
