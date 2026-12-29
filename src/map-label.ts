import type { LabelPlace } from './label-places';

/**
 * A label of a point on the map, wherever there is room for it: beside the
 * point with its pointer on it, or farther with a line to it. Its marker
 * stands on the point, with a ring there (`map-label-dot`).
 */
export interface MapLabelBox {
  chip: HTMLElement;
  line: HTMLElement;
  /** Its size, read by `measureLabel` when it changes. */
  width: number;
  height: number;
  now: LabelPlace | null;
}

/** A label around `chip`, and what goes in its marker. */
export function mapLabel(chip: HTMLElement): MapLabelBox & { html: Node } {
  chip.classList.add('map-label', 'away');
  const line = document.createElement('span');
  line.className = 'map-label-line away';
  const html = document.createDocumentFragment();
  html.append(line, chip);
  return { chip, line, html, width: 0, height: 0, now: null };
}
export function measureLabel(label: MapLabelBox): void {
  // Not `offsetWidth`: it rounds the half pixels of a label's text away.
  ({ width: label.width, height: label.height } =
    label.chip.getBoundingClientRect());
}
/** Puts it at its place, or hides it with its line without one. */
export function showLabel(label: MapLabelBox, place: LabelPlace | null): void {
  const { chip, line } = label;
  chip.classList.toggle('away', !place);
  line.classList.toggle('away', !place || !!place.side);
  if (!place || place === label.now) return;
  label.now = place;
  for (const side of ['below', 'above', 'right', 'left'])
    chip.classList.toggle(side, side === place.side);
  chip.style.setProperty('--x', `${place.x}px`);
  chip.style.setProperty('--y', `${place.y}px`);
  drawLine(line, place.end);
}
/** Turns a line's element from its point to `end`, px from it. */
export function drawLine(line: HTMLElement, { x, y }: LabelPlace['end']): void {
  line.style.width = `${Math.hypot(x, y)}px`;
  line.style.transform = `rotate(${Math.atan2(y, x)}rad)`;
}
