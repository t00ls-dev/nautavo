import type { Coord } from './core';
import { popupAction, popupHeader } from './map-list-popup';
import { MapPopup, type PlannerMap } from './planner-map';
import { icon, type IconName } from './icons';
import { visibleMapHeight } from './panel';
import { boxIn, showsNow } from './map-covers';

/**
 * Removing a route point from the map (#285): a trash zone at the bottom of the
 * map while a marker is dragged (drop it there), a popup on a tapped or
 * right-clicked marker with Remove. The route edit itself stays in
 * `src/session/planner-session.ts`, shared with the list's ×, and Undo restores
 * it.
 */

/** How far around the trash circle a marker's tip still counts, in pixels. */
const TRASH_REACH = 16;

/** The role of point `index` in a route of `count` points, for its labels. */
export type PointRole = 'start' | 'stop' | 'destination';
export const pointRole = (index: number, count: number): PointRole =>
  index === 0 ? 'start' : index === count - 1 ? 'destination' : 'stop';
const REMOVE_LABEL: Record<PointRole, string> = {
  start: 'Remove start',
  stop: 'Remove stop',
  destination: 'Remove destination',
};

/**
 * Pixels of the map's bottom covered: by the bottom sheet on phones, by the
 * closed Elevation button on wide screens.
 */
function coveredBelow(map: PlannerMap): number {
  const height = map.size().y,
    elevation = document.querySelector(
      '.elevation-strip #elevation:not([open])',
    );
  const top =
    elevation && showsNow(elevation)
      ? boxIn(map.container, elevation).top
      : height;
  return height - Math.min(top, visibleMapHeight(map.container));
}

/** The trash zone shown while a route point is dragged. */
export function createTrash(map: PlannerMap) {
  const zone = document.createElement('div');
  zone.className = 'map-trash';
  zone.hidden = true;
  zone.setAttribute('aria-hidden', 'true');
  const circle = document.createElement('span');
  circle.append(icon('trash'));
  const label = document.createElement('b');
  zone.append(circle, label);
  map.container.append(zone);
  let hot = false;
  const mark = (on: boolean) => {
    hot = on;
    zone.classList.toggle('hot', on);
    label.textContent = on ? 'Release to remove' : 'Drag here to remove';
  };
  return {
    show() {
      // Above what is there, so the whole zone is in view.
      zone.style.bottom = `${coveredBelow(map) + 20}px`;
      mark(false);
      zone.hidden = false;
    },
    hide() {
      zone.hidden = true;
      mark(false);
    },
    /** Whether a marker whose tip is at `coord` is over the trash. */
    over(coord: Coord): boolean {
      const tip = map.project(coord);
      if (zone.hidden || !tip) return false;
      const box = map.container.getBoundingClientRect();
      const c = circle.getBoundingClientRect();
      const x = c.left - box.left + c.width / 2;
      const y = c.top - box.top + c.height / 2;
      const on = Math.hypot(tip.x - x, tip.y - y) <= c.width / 2 + TRASH_REACH;
      if (on !== hot) mark(on);
      return on;
    },
  };
}

/** The popup of a route point on the map: its name, what can be done to it. */
export function createPointPopup(map: PlannerMap) {
  const popup = new MapPopup(map, 'point-popup');
  popup.element.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    popup.close();
    map.focus();
  });
  return {
    get open() {
      return popup.open;
    },
    show(options: {
      coord: Coord;
      /** The point's number, as on its marker. */
      number: number;
      name: string;
      role: PointRole;
      /** Removes the point, where the route can lose it. */
      remove?: (() => void) | undefined;
      /** Places the point with the crosshair (that placement preference). */
      move?: (() => void) | undefined;
      /** The points it shares its pin with, itself counted, and their list. */
      together?: { count: number; open: () => void } | undefined;
    }) {
      const box = document.createElement('div');
      box.className = 'point-popup-box';
      const number = document.createElement('span');
      number.className = 'point-popup-number';
      number.textContent = String(options.number);
      number.setAttribute('aria-hidden', 'true');
      const name = document.createElement('strong');
      name.textContent = options.name;
      const header = popupHeader(
        () => {
          popup.close();
          map.focus();
        },
        number,
        name,
      );
      const actions = document.createElement('div');
      actions.className = 'point-popup-actions';
      const action = (label: string, symbol: IconName, run: () => void) =>
        actions.append(
          popupAction(label, symbol, () => {
            popup.close();
            run();
          }),
        );
      if (options.move) action('Move point', 'locate', options.move);
      if (options.remove)
        action(REMOVE_LABEL[options.role], 'trash', options.remove);
      if (options.together) {
        const { count, open } = options.together;
        action(`See the ${count} points`, 'back', open);
      }
      box.append(header, actions);
      popup.show(options.coord);
      popup.setContent(box);
      actions.querySelector('button')?.focus({ preventScroll: true });
    },
    close: () => popup.close(),
    /** Called each time it closes. */
    onClose(closed: () => void) {
      popup.onClose = closed;
    },
  };
}
