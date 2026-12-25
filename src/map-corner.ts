import type { PlannerMap } from './planner-map';
import { optionalById } from './dom';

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
