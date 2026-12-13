import { icon, iconControl } from './icons';
import { popupMenu } from './popup-menu';
import { isolate, type PlannerMap } from './planner-map';
import { byId as $, optionalById } from './dom';
import { COMPACT } from './panel';

/** A corner of the map holding controls, above the map's own layers. */
export function mapCorner(
  map: PlannerMap,
  position: 'top-right' | 'bottom-left',
): HTMLElement {
  const id = `map-corner-${position}`;
  let corner = optionalById(id);
  if (!corner) {
    corner = document.createElement('div');
    corner.id = id;
    corner.className = `map-corner map-${position}`;
    map.container.append(corner);
  }
  return corner;
}

/** Zoom buttons for pointers without pinch (hidden on phones). */
function zoomControl(map: PlannerMap): HTMLElement {
  const box = document.createElement('div');
  box.className = 'map-zoom map-control';
  for (const [kind, label, symbol] of [
    ['in', 'Zoom in', '+'],
    ['out', 'Zoom out', '−'],
  ] as const) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `map-zoom-${kind}`;
    button.textContent = symbol;
    button.setAttribute('aria-label', label);
    button.title = label;
    button.onclick = () => (kind === 'in' ? map.zoomIn() : map.zoomOut());
    box.append(button);
  }
  return box;
}

/**
 * The compass: shown only on a turned map, its needle pointing to the map's
 * north; a press puts north up again.
 */
function compassControl(map: PlannerMap): HTMLElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'compass';
  button.className = 'map-compass map-control';
  button.hidden = true;
  iconControl(button, 'compass', 'North up', true);
  const needle = button.querySelector<SVGSVGElement>('svg')!;
  button.onclick = () => map.gl()?.resetNorth();
  map.on('rotate', () => {
    const bearing = Math.round(map.getBearing() * 10) / 10 || 0;
    button.hidden = !bearing;
    needle.style.transform = bearing ? `rotate(${-bearing}deg)` : '';
  });
  return button;
}

export function setupMapControls(map: PlannerMap) {
  iconControl($('locate'), 'locate', 'Use my location');
  iconControl($('layers-toggle'), 'layers', 'Layers and analyses');
  iconControl($('fullscreen'), 'maximize', 'Full screen');
  $('fullscreen').prepend(icon('minimize'));
  iconControl($('fit'), 'route', 'Fit route');
  iconControl($('undo'), 'undo', 'Undo');
  iconControl($('redo'), 'redo', 'Redo');
  iconControl($('lock'), 'unlock', 'Lock editing');
  $('lock').prepend(icon('lock'));
  const container = document.createElement('div');
  container.className = 'map-action-control map-control';
  const group = (...items: HTMLElement[]) => {
    const element = document.createElement('div');
    element.className = 'map-tool-group';
    element.append(...items);
    return element;
  };
  // On phones a menu holds the last group; wider screens show it in the column.
  const toggle = document.createElement('button'),
    menu = group($('fullscreen'), $('fit'), $('lock'));
  toggle.id = 'map-more';
  toggle.type = 'button';
  iconControl(toggle, 'more', 'More map tools');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'map-more-menu');
  menu.id = 'map-more-menu';
  menu.classList.add('map-more-menu');
  menu.hidden = true;
  const more = document.createElement('div');
  more.className = 'map-more';
  more.append(toggle, menu);
  popupMenu(toggle, menu);
  // A tool chosen with the keyboard (a click with no pointer) closes the
  // menu over the focused button: focus returns to More map tools while it
  // shows, as with Escape, unless the tool moved focus elsewhere itself.
  menu.addEventListener('click', (event) => {
    const chosen = (event.target as Element).closest('button');
    if (!chosen || event.detail !== 0) return;
    const focus = document.activeElement;
    if (
      (focus === chosen || focus === document.body) &&
      toggle.getClientRects().length > 0
    )
      toggle.focus();
  });
  const history = group($('undo'), $('redo'));
  history.classList.add('map-history');
  container.append(
    group($('locate'), $('layers-toggle').parentElement!),
    history,
    more,
  );
  // On phones Undo and Redo show only when they can act (style.css), at the
  // free end of the tools so nothing else moves: below More map tools in
  // the upright column, first in the row of short screens, which is held
  // to the right. The page's order follows, so the keyboard meets them
  // where they are seen; wider screens keep them in the middle.
  const row = matchMedia('(max-height: 500px)'),
    phone = matchMedia(COMPACT);
  const placeHistory = () => {
    if (row.matches) container.prepend(history);
    else if (phone.matches) container.append(history);
    else more.before(history);
  };
  placeHistory();
  row.addEventListener('change', placeHistory);
  phone.addEventListener('change', placeHistory);
  // Short screens stand the tools in one row, which wraps beside the open
  // panel where the map is too narrow for it (style.css); the notices and
  // Map layers below the row then make room for its second line.
  new ResizeObserver(() => {
    const row = getComputedStyle(container).display === 'flex';
    const tops = new Set(
      [...container.children].map((item) => (item as HTMLElement).offsetTop),
    );
    document.body.classList.toggle('map-tools-wrapped', row && tops.size > 1);
  }).observe(container);
  document.querySelector('.map-tools')?.remove();
  const zoom = zoomControl(map);
  const compass = compassControl(map);
  isolate(container);
  isolate(compass);
  isolate(zoom);
  mapCorner(map, 'top-right').append(container, compass, zoom);
  // The canvas takes keyboard focus; the hint describes it.
  map.ready((gl) =>
    gl.getCanvas().setAttribute('aria-describedby', 'map-note'),
  );
  window.addEventListener('resize', () => map.resize());
}
