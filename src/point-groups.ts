import type { Coord } from './core';
import { labelled, listed, t } from './i18n';
import type { Arranger } from './map-arranger';
import {
  DOT_FROM,
  dotsOf,
  PIN_RADIUS,
  PIN_TOP,
  type PinGroup,
} from './map-layout';
import { createListPopup, opensList, partAt } from './map-list-popup';
import { MAX_ZOOM, type MapMarker, type PlannerMap } from './planner-map';

/**
 * The route's points on the map that would hide each other, as one pin with
 * their numbers (`groupPins`, src/map-layout.ts): it stands on one of them, a
 * dot on each other that shows beside it, and opens their list, from which
 * any one is chosen and gets a pin of its own.
 */

export interface PointPin {
  marker: MapMarker;
  /** Its point's own (`MapPoint`). */
  key: number;
  /** Its place in the route, from 0. */
  index: number;
  /** English source text. */
  title: string;
  selected: boolean;
}
/** The list a point was chosen in, to go back to. */
export interface Together {
  count: number;
  open: () => void;
}
interface Shared {
  marker: MapMarker;
  dots: Map<number, HTMLElement>;
  /** What it was made for. */
  made: string;
  members: number[];
}

export function setupPointGroups(
  map: PlannerMap,
  deps: {
    arranger: Arranger;
    pins: () => PointPin[];
    /** The point that keeps its own pin, by its index in the route, and
     * whether it is being dragged from the others. */
    alone: () => { index: number; dragged: boolean } | null;
    /** A point of the list is chosen. */
    choose: (index: number, together: Together) => void;
    /** Frames coordinates on the map as close as `maxZoom`. */
    focus: (coords: Coord[], maxZoom: number) => void;
  },
) {
  let shared: Shared[] = [];
  const popup = createListPopup(map);

  /** Opens the list of points, by their index in the route. */
  function open(indexes: number[]) {
    const points = deps.pins().filter(({ index }) => indexes.includes(index));
    if (!points.length) return;
    const coords = points.map(({ marker }) => marker.getCoord()),
      apart = partAt(coords, MAX_ZOOM, 2 * PIN_RADIUS);
    popup.show({
      coord: (sharedBy(indexes[0])?.marker ?? points[0].marker).getCoord(),
      title: `${points.length} points ${apart ? 'close together' : 'at this place'}`,
      rows: points.map(({ index, title, selected }) => {
        const sign = document.createElement('span');
        sign.className = `point-popup-number${selected ? '' : ' unselected'}`;
        sign.textContent = String(index + 1);
        return {
          sign,
          name: title,
          choose: () => {
            popup.close();
            deps.choose(index, {
              count: points.length,
              open: () => open(indexes),
            });
          },
        };
      }),
      separate: apart ? () => deps.focus(coords, MAX_ZOOM) : undefined,
      back: () => map.refocus(pinOf(indexes[0])),
    });
  }
  const sharedBy = (index: number) => {
    const pins = deps.pins();
    return shared.find(({ members }) =>
      members.some((i) => pins[i]?.index === index),
    );
  };
  /** The pin a point shows in. */
  function pinOf(index: number) {
    const own = deps.pins().find((pin) => pin.index === index)?.marker;
    return (sharedBy(index)?.marker ?? own)?.element;
  }
  /** What it shows first, so voice control finds it, then its points. */
  const labelOf = ({ label }: PinGroup, members: PointPin[]) =>
    labelled(
      listed([label, t(`${members.length} points close together`)]),
      listed(members.map(({ title }) => t(title))),
    );
  function make(group: PinGroup, pins: PointPin[], made: string): Shared {
    const members = group.members.map((i) => pins[i]);
    const pin = document.createElement('b');
    pin.textContent = group.label;
    const marker = map.marker(pins[group.lead].marker.getCoord(), {
      className: `route-group${members.some(({ selected }) => selected) ? ' active' : ''}`,
      html: pin,
      size: [group.width, 38],
      anchor: [group.width / 2, PIN_TOP],
      interactive: true,
      z: 6,
    });
    opensList(marker, labelOf(group, members), () =>
      open(members.map(({ index }) => index)),
    );
    return { marker, dots: new Map(), made, members: group.members };
  }
  function draw(
    groups: PinGroup[],
    at: { at: { x: number; y: number }; number: number }[],
  ) {
    const pins = deps.pins();
    const focused = document.activeElement;
    const held =
      shared.find(({ marker }) => marker.element === focused)?.members[0] ??
      pins.findIndex(({ marker }) => marker.element === focused);
    const before = shared;
    shared = groups
      .filter(({ members }) => members.length > 1)
      .map((group) => {
        const members = group.members.map((i) => pins[i]);
        const made = [
          labelOf(group, members),
          group.width,
          members.some(({ selected }) => selected),
        ].join();
        const same = before.find((one) => one.made === made);
        const one = same ?? make(group, pins, made);
        one.members = group.members;
        const lead = pins[group.lead].marker.getCoord();
        if (String(lead) !== String(one.marker.getCoord()))
          one.marker.setCoord(lead);
        const beside = dotsOf(group, at);
        for (const [i, dot] of one.dots)
          if (!beside.includes(i)) {
            dot.remove();
            one.dots.delete(i);
          }
        for (const i of beside) {
          let dot = one.dots.get(i);
          if (!dot) {
            dot = document.createElement('i');
            one.dots.set(i, dot);
            one.marker.element.append(dot);
          }
          dot.style.left = `${group.width / 2 + at[i].at.x - at[group.lead].at.x}px`;
          dot.style.top = `${PIN_TOP + at[i].at.y - at[group.lead].at.y}px`;
        }
        return one;
      });
    for (const one of before) if (!shared.includes(one)) one.marker.remove();
    // The one chosen or dragged stands over the pin the others share.
    const front = deps.alone();
    for (const { marker, index } of pins)
      marker.element.style.zIndex = index === front?.index ? '8' : '6';
    // Nothing takes the focus wholly under it; its popup leads back to them.
    const own = pins.findIndex(({ index }) => index === front?.index);
    const beneath = (i: number) =>
      own >= 0 &&
      !front!.dragged &&
      i !== own &&
      Math.hypot(at[i].at.x - at[own].at.x, at[i].at.y - at[own].at.y) <
        DOT_FROM;
    pins.forEach(({ marker }, i) =>
      marker.element.classList.toggle(
        'grouped',
        beneath(i) || shared.some(({ members }) => members.includes(i)),
      ),
    );
    for (const { marker, members } of shared)
      marker.element.classList.toggle('grouped', members.every(beneath));
    // The focus stays on the point it was on, in the pin that shows it now.
    const pin = pins[held] && pinOf(pins[held].index);
    if (pin && document.activeElement !== pin) map.refocus(pin);
  }
  deps.arranger.join({
    pins: {
      read: () => {
        const pins = deps.pins(),
          alone = pins.findIndex(({ index }) => index === deps.alone()?.index);
        return {
          list: pins.map(({ marker, index }) => ({
            coord: marker.getCoord(),
            number: index + 1,
          })),
          alone: alone < 0 ? null : alone,
        };
      },
      draw,
    },
  });
  return { close: () => popup.close(), pinOf };
}
