import { icon, iconControl, type IconName } from './icons';
import { clickByKeys } from './map-features';
import {
  MapPopup,
  metersPerPixel,
  type MapMarker,
  type PlannerMap,
} from './planner-map';
import { meters, type Coord } from './core';
import { text } from './dom';

/**
 * What stands for several places of the map, a shared pin or a counted
 * crossing, opened: the list of them, each to be chosen where it can be, and
 * the way to see them apart.
 */
export interface ListRow {
  /** Its sign on the map: its number or its icon. */
  sign: HTMLElement;
  /** English source text. */
  name: string;
  /** Said after the name, already in the page's language. */
  detail?: string;
  choose?: () => void;
}

/** Whether some of these places part by `px` as close as `zoom` gets. */
export const partAt = (coords: Coord[], zoom: number, px: number): boolean =>
  coords.some((a) =>
    coords.some((b) => meters(a, b) >= px * metersPerPixel(a[0], zoom)),
  );

/** One place of a popup's list. */
function row({ sign, name, detail, choose }: ListRow): HTMLElement {
  const item = document.createElement('li');
  const body = document.createElement(choose ? 'button' : 'div');
  body.className = 'map-list-row';
  body.append(sign, text('span', name, 'map-list-name'));
  if (detail) body.append(text('span', detail, 'map-list-detail'));
  if (choose) {
    (body as HTMLButtonElement).type = 'button';
    body.append(icon('chevron'));
    body.addEventListener('click', choose);
  }
  item.append(body);
  return item;
}
/** A popup's action: an icon and its words. */
export function popupAction(label: string, symbol: IconName, run: () => void) {
  const button = document.createElement('button');
  button.type = 'button';
  button.append(icon(symbol), document.createTextNode(label));
  button.onclick = run;
  return button;
}
/** A popup's first line: what it is of, and Close. */
export function popupHeader(close: () => void, ...title: HTMLElement[]) {
  const header = document.createElement('div');
  header.className = 'point-popup-header';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'point-popup-close';
  iconControl(button, 'close', 'Close', true);
  button.onclick = close;
  header.append(...title, button);
  return header;
}

export function createListPopup(map: PlannerMap, className = '') {
  const popup = new MapPopup(
    map,
    `point-popup map-list-popup ${className}`.trim(),
  );
  /** Where the focus goes back to. */
  let opener = () => map.focus();
  const leave = () => {
    popup.close();
    opener();
  };
  popup.element.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    leave();
  });
  let titles = 0;
  return {
    close: () => popup.close(),
    show(options: {
      coord: Coord;
      /** English source text; the page has it translated. */
      title: string;
      rows: ListRow[];
      /** Shows each on its own, where the map gets close enough. */
      separate?: (() => void) | undefined;
      back: () => void;
    }) {
      opener = options.back;
      const box = document.createElement('div');
      box.className = 'point-popup-box';
      box.setAttribute('role', 'group');
      const title = text('strong', options.title);
      title.id = `map-list-title-${++titles}`;
      box.setAttribute('aria-labelledby', title.id);
      const list = document.createElement('ul');
      list.className = 'map-list';
      // A list that scrolls is reached by the keyboard too.
      if (!options.rows.some(({ choose }) => choose)) list.tabIndex = 0;
      list.setAttribute('aria-labelledby', title.id);
      list.append(...options.rows.map(row));
      box.append(popupHeader(leave, title), list);
      if (options.separate) {
        const { separate } = options;
        const actions = document.createElement('div');
        actions.className = 'point-popup-actions';
        actions.append(
          popupAction('Zoom in to separate them', 'plus', () => {
            popup.close();
            separate();
          }),
        );
        box.append(actions);
      }
      popup.show(options.coord);
      popup.setContent(box, list);
      box
        .querySelector<HTMLElement>(
          '.map-list-row[type], .map-list[tabindex="0"]',
        )
        ?.focus({ preventScroll: true });
    },
  };
}

/** Makes an interactive marker, `label` its name, open what it stands for. */
export function opensList(
  { element }: MapMarker,
  label: string,
  open: () => void,
): void {
  element.setAttribute('aria-label', label);
  element.addEventListener('click', (event) => {
    event.stopPropagation();
    open();
  });
  element.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    event.stopPropagation();
    open();
  });
  clickByKeys(element);
}
