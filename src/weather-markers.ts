import type { Coord } from './core';
import { text, whileFocusStays } from './dom';
import { centerIcon, icon } from './icons';
import type { MapMarker, PlannerMap } from './planner-map';
import { clickByKeys, isolate } from './map-features';
import type { Arranger } from './map-arranger';
import type { ForecastPlace } from './map-layout';
import type { WeatherMark } from './weather-cards';
import {
  clusterOf,
  MARKER_SIZE,
  OUTBOUND_ANCHOR,
  RETURN_ANCHOR,
  type ForecastRank,
} from './weather-clusters';

interface Placed {
  marker: MapMarker;
  /** The card it opens. */
  card: string;
  coord: Coord;
  /** Cluster description, read after the marker's name. */
  note: HTMLElement;
  count: HTMLElement;
  /** The samples it stands for on screen, itself first. */
  members: number[];
  /** The note as it is said now. */
  said: string;
  item: ForecastRank;
}
/**
 * The weather on the map, one marker for each card of Weather, with those
 * that have no room at the zoom shown counted by another (#119).
 */
export function setupWeatherMarkers(
  map: PlannerMap,
  arranger: Arranger,
  /** Opens the card of a marker chosen on the map. */
  open: (card: string) => void,
) {
  let placed: Placed[] = [];
  /** The one being looked for, until it has the focus. */
  let sought: Placed | null = null;
  /** The cards asked for so far: the last one alone counts. */
  let asked = 0;
  arranger.join({
    forecasts: {
      read: () => ({
        list: placed.map(({ coord, item }) => ({ ...item, coord })),
        wanted: wantedIndex(),
      }),
      draw: drawPlaces,
    },
  });
  /** The one sought, or in use by the keyboard: it keeps its marker. */
  function wantedIndex(): number | null {
    const i = placed.findIndex((p) =>
      sought ? p === sought : p.marker.element === document.activeElement,
    );
    return i < 0 ? null : i;
  }
  /**
   * Puts each marker on the clear side of its place on the route and hides
   * those another one counts (`placeForecasts`).
   */
  function drawPlaces(places: (ForecastPlace | null)[]) {
    places.forEach((place, i) => {
      const { marker, note, count } = placed[i];
      const { element, options } = marker;
      element.classList.toggle('weather-marker-clustered', !place);
      if (!place) return;
      placed[i].members = place.members;
      const x = place.x + options.anchor[0],
        y = place.y + options.anchor[1];
      element.style.translate = x || y ? `${x}px ${y}px` : '';
      const more = place.members.length - 1;
      count.hidden = !more;
      count.classList.toggle('at-left', place.count.left);
      count.classList.toggle('low', place.count.low);
      const words = more ? `+${more}` : '';
      const cluster = clusterOf(
        placed.map((p) => p.item),
        place.members,
      );
      count.classList.toggle('has-alerts', cluster.hiddenAlerts > 0);
      // English source text in fresh nodes, so the DOM translator handles it.
      const parts = more
        ? [
            `${more} more ${more === 1 ? 'sample' : 'samples'} here${cluster.noneWorse ? ', none worse' : ''}`,
            ...(cluster.alerts
              ? [`${cluster.alerts} of ${place.members.length} with alerts`]
              : []),
            'Zoom in to see them',
          ]
        : [];
      if (placed[i].said === parts.join()) return;
      placed[i].said = parts.join();
      count.textContent = words;
      note.replaceChildren(
        ...parts.flatMap((part, n) => {
          const span = document.createElement('span');
          span.textContent = part;
          return n ? [document.createTextNode(' · '), span] : [span];
        }),
      );
    });
  }
  /** Zooms in until a clustered marker shows on its own. */
  function revealMarker(marker: MapMarker) {
    const element = marker.element;
    // Stops when the zoom no longer grows (the map's or the layers' limit).
    for (let step = 0; step < 20; step++) {
      if (!element.classList.contains('weather-marker-clustered')) return;
      const zoom = map.getZoom();
      map.setView(marker.getCoord(), zoom + 1);
      if (map.getZoom() <= zoom) return;
    }
  }
  function add(mark: WeatherMark) {
    const { card, coord, pass, flow } = mark;
    const body = document.createElement('span');
    body.className = 'weather-marker-content';
    const symbol = document.createElement('span');
    symbol.className = 'weather-marker-symbol';
    symbol.setAttribute('aria-hidden', 'true');
    const sky = icon(mark.icon);
    symbol.append(sky);
    const wind = document.createElement('span');
    wind.className = 'weather-marker-wind';
    wind.dataset.strength = mark.strength;
    wind.setAttribute('aria-hidden', 'true');
    // Calm and missing data have a sign of their own in the arrow's place.
    const calm = mark.strength === 'calm';
    const arrow = icon(
      flow !== null
        ? 'up'
        : calm
          ? 'wind-calm'
          : mark.strength === 'unknown'
            ? 'wind'
            : 'help',
    );
    if (flow === null && !calm) wind.dataset.missing = '';
    if (flow !== null) {
      arrow.classList.add('weather-wind-arrow');
      arrow.dataset.direction = String(flow);
      arrow.style.transform = `rotate(${flow}deg)`;
    }
    wind.append(
      arrow,
      text('span', mark.speed, 'weather-marker-wind-value'),
      text('span', mark.unit, 'weather-marker-wind-unit'),
    );
    // "+N" when this marker stands for others; tapping it zooms in.
    const count = document.createElement('span');
    count.className = 'weather-marker-count';
    count.setAttribute('aria-hidden', 'true');
    count.hidden = true;
    // Read after the marker's name while it stands for others.
    const note = document.createElement('span');
    note.className = 'sr-only';
    note.id = card.replace('point', 'cluster');
    body.append(symbol, wind, count, note);
    const marker = map.marker(coord, {
      // A return marker hangs to the left, beside the outbound one.
      className:
        pass === 'return'
          ? 'weather-marker weather-marker-return'
          : 'weather-marker',
      html: body,
      size: MARKER_SIZE,
      anchor: pass === 'return' ? RETURN_ANCHOR : OUTBOUND_ANCHOR,
      interactive: true,
      // Pins and the places asked about stay above weather.
      z: 4,
      framed: true,
    });
    centerIcon(sky);
    const { element } = marker;
    element.setAttribute('aria-label', mark.label);
    element.setAttribute('aria-describedby', note.id);
    element.setAttribute('aria-controls', card);
    isolate(count);
    const own: Placed = {
      marker,
      card,
      coord,
      note,
      count,
      members: [],
      said: '',
      item: mark.item,
    };
    count.addEventListener('click', (event) => {
      event.preventDefault();
      // Zoom in on this cluster until its samples separate.
      const together = own.members.map((i) => placed[i].coord);
      const before = map.getZoom();
      const { x, y } = map.size();
      map.fit(together, { padding: 0.2 * Math.min(x, y) });
      map.setView(map.getCenter(), Math.max(before + 1, map.getZoom()));
    });
    clickByKeys(element);
    element.addEventListener('click', () => open(card));
    placed.push(own);
  }
  function show(marks: WeatherMark[]) {
    for (const { marker } of placed) marker.remove();
    placed = [];
    marks.forEach(add);
    arranger.now();
  }
  return {
    show,
    /** Shows the marker of a card, close enough to stand on its own, once the
     * map is there: the last one asked for, unless the focus went elsewhere. */
    focus(card: string) {
      const turn = ++asked;
      map.ready(
        whileFocusStays(() => {
          const chosen = placed.find((p) => p.card === card);
          if (!chosen || turn !== asked) return;
          const { marker, coord } = chosen;
          map.stop();
          sought = chosen;
          map.setView(coord, Math.max(map.getZoom(), 11));
          arranger.now();
          revealMarker(marker);
          marker.element.focus({ preventScroll: true });
          sought = null;
        }),
      );
    },
  };
}
