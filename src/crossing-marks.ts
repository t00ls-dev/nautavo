import type { Coord } from './core';
import { crossingLabel, type CrossingKind } from './crossings';
import { text } from './dom';
import { labelled, listed, t } from './i18n';
import { icon, type IconName } from './icons';
import type { Arranger } from './map-arranger';
import { drawLine } from './map-label';
import { CROSSING_APART, type CrossingPlace } from './map-layout';
import { createListPopup, opensList, partAt } from './map-list-popup';
import type { MapMarker, PlannerMap } from './planner-map';
import { PART_ZOOM } from './route-fit';

/**
 * The crossings on the map while their coloring shows: an icon on each place,
 * or, where they are together, one with how many more there are, which opens
 * their list (`placeCrossings`, src/map-layout.ts).
 */

export interface CrossingAt {
  kind: CrossingKind;
  icon: IconName;
  coord: Coord;
  /** How far along the route, as it is said. */
  distance: string;
}
/** The mark, px: a circle in the middle of its marker. */
const SIZE = 30;

export function setupCrossingMarks(
  map: PlannerMap,
  deps: {
    arranger: Arranger;
    /** Frames coordinates on the map, clear of the interface over it. */
    focus: (coords: Coord[]) => void;
  },
) {
  let crossings: CrossingAt[] = [],
    /** The same, as they are said. */
    said = '';
  /** The marker of each one shown, and what it was made for. */
  const drawn = new Map<
    number,
    { marker: MapMarker; line: HTMLElement; made: string; members: number[] }
  >();
  const popup = createListPopup(map, 'crossing-popup');
  /** The mark that a crossing shows in, itself or another's. */
  const markOf = (i: number) =>
    [...drawn].find(
      ([lead, { members }]) => lead === i || members.includes(i),
    )?.[1].marker.element;

  const open = (members: number[], lead: number) => {
    const coords = members.map((i) => crossings[i].coord);
    popup.show({
      coord: crossings[lead].coord,
      title: `${members.length} crossings here`,
      rows: [...members]
        .sort((a, b) => a - b)
        .map((i) => crossings[i])
        .map(({ kind, icon: name, distance }) => {
          const sign = document.createElement('span');
          sign.className = `map-list-sign route-coloring-${kind}`;
          sign.append(icon(name));
          return { sign, name: crossingLabel(kind), detail: distance };
        }),
      separate: partAt(coords, PART_ZOOM, CROSSING_APART)
        ? () => deps.focus(coords)
        : undefined,
      back: () => map.refocus(markOf(lead)),
    });
  };

  function mark(i: number, members: number[]) {
    const { kind, icon: name, coord } = crossings[i],
      more = members.length - 1;
    const body = document.createDocumentFragment();
    const line = text('span', '', 'route-mark-line');
    const sign = icon(name);
    sign.classList.add('route-mark-icon');
    body.append(line, sign);
    if (more) body.append(text('span', `+${more}`, 'route-mark-count'));
    const marker = map.marker(coord, {
      className: `route-mark route-coloring-${kind}`,
      html: body,
      size: [SIZE, SIZE],
      anchor: [SIZE / 2, SIZE / 2],
      interactive: more > 0,
      // Under the forecasts: a ring on its place may reach under one.
      z: 3,
    });
    if (more)
      opensList(
        marker,
        labelled(
          listed([`+${more}`, t(`${members.length} crossings here`)]),
          t(crossingLabel(kind)),
        ),
        () => open(members, i),
      );
    return { marker, line };
  }
  function draw(places: (CrossingPlace | null)[]) {
    const [focused = -1] =
      [...drawn].find(
        ([, { marker }]) => marker.element === document.activeElement,
      ) ?? [];
    places.forEach((place, i) => {
      const was = drawn.get(i);
      const made = place ? [...place.members].sort((a, b) => a - b).join() : '';
      if (was && was.made !== made) {
        was.marker.remove();
        drawn.delete(i);
      }
      if (!place) return;
      const { members } = place;
      const one = drawn.get(i) ?? { ...mark(i, members), made, members };
      drawn.set(i, one);
      const { marker, line } = one;
      const { x, y, end } = place;
      marker.element.style.translate = end ? `${x}px ${y}px` : '';
      line.hidden = !end;
      if (!end) return;
      // From the crossing itself, as the mark stands beside it.
      line.style.left = `${SIZE / 2 - x}px`;
      line.style.top = `${SIZE / 2 - y}px`;
      drawLine(line, end);
    });
    // Also where it was made anew.
    if (focused >= 0 && document.activeElement === document.body)
      map.refocus(markOf(focused));
  }
  deps.arranger.join({ crossings: { read: () => crossings, draw } });
  map.on('click', ({ originalEvent }: { originalEvent: Event }) => {
    if (!(originalEvent.target as Element).closest('.maplibregl-marker'))
      popup.close();
  });
  return {
    show(next: CrossingAt[]) {
      const now = JSON.stringify([
        next,
        next.map((c) => t(crossingLabel(c.kind))),
      ]);
      if (now === said) return;
      said = now;
      for (const { marker } of drawn.values()) marker.remove();
      drawn.clear();
      if (crossings.length) popup.close();
      crossings = next;
      deps.arranger.now();
    },
  };
}
