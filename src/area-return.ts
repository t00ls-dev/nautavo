import { isArea, isPage, opensElsewhere, type Area } from './app-nav';

/**
 * The way from Help and What's new, opened on their own, to an area of the
 * planner. (Opened from the planner they are areas of it, with nothing to go
 * back to: src/app-pages.ts.) The link is followed as it is, its hash holding
 * the route the page was opened with, and the area goes along in
 * `window.name`, which the planner reads and clears once as it starts. Never
 * in the address, the storage or a request. A name the tab already has from
 * elsewhere is neither replaced nor cleared: the planner then opens on Plan.
 */
const HANDED = 'nautavo-area:';

/** The area `window.name` hands over; null when empty or anyone else's. */
function handed(): Area | null {
  if (!window.name.startsWith(HANDED)) return null;
  const area = window.name.slice(HANDED.length);
  return isArea(area) && !isPage(area) ? area : null;
}

/** On Help and What's new: `link` goes to the planner, at `area`. */
export function returnLink(link: HTMLAnchorElement, area: Area): void {
  link.addEventListener('click', (event) => {
    if (opensElsewhere(event)) return;
    if (!window.name || handed())
      window.name = area === 'plan' ? '' : HANDED + area;
  });
}

/** On the planner, as it starts: shows the area handed over, once. */
export function acceptArea(show: (area: Area) => void): void {
  const area = handed();
  if (!area) return;
  window.name = '';
  show(area);
}
