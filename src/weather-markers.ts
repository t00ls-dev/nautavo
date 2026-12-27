import type { Coord } from './core';
import { text } from './dom';
import { centerIcon, icon } from './icons';
import type { MapMarker, PlannerMap } from './planner-map';
import { isolate } from './map-features';
import type { WeatherMark } from './weather-cards';
import {
  MARKER_SIZE,
  OUTBOUND_ANCHOR,
  RETURN_ANCHOR,
  type ClusterItem,
  clusterWeather,
  markerBox,
} from './weather-clusters';

interface Placed {
  marker: MapMarker;
  /** The card it opens. */
  card: string;
  coord: Coord;
  /** Cluster description, read after the marker's name. */
  note: HTMLElement;
  count: HTMLElement;
  /** The cluster this marker belongs to at the current zoom. */
  cluster: number;
  item: Omit<ClusterItem, 'box'>;
}
/**
 * The weather on the map, one marker for each card of Weather, with those
 * that would overlap at the zoom shown standing as one (#119).
 */
export function setupWeatherMarkers(
  map: PlannerMap,
  /** Opens the card of a marker chosen on the map. */
  open: (card: string) => void,
) {
  let placed: Placed[] = [];
  map.on('zoomend', layoutClusters);
  map.on('rotateend', layoutClusters);
  map.on('resize', layoutClusters);
  // Markers placed before the map existed are clustered once it shows them.
  map.ready(() => requestAnimationFrame(layoutClusters));
  /**
   * Shows one marker for markers that would overlap at this zoom:
   * the worst alert, else a route point, else the worst sample, with a count.
   */
  function layoutClusters() {
    if (!placed.length) return;
    if (!map.gl()) return;
    const items = placed.map((p) => {
      const at = map.project(p.coord)!;
      return { ...p.item, box: markerBox(at.x, at.y, p.item.pass) };
    });
    clusterWeather(items).forEach((cluster, group) => {
      for (const i of cluster.members) {
        placed[i].cluster = group;
        const { marker, note, count } = placed[i];
        const element = marker.element;
        const shown = i === cluster.shown;
        element.classList.toggle('weather-marker-clustered', !shown);
        const more = cluster.members.length - 1;
        count.hidden = !shown || !more;
        if (!shown) continue;
        count.textContent = more ? `+${more}` : '';
        count.classList.toggle('has-alerts', cluster.hiddenAlerts > 0);
        // English source text in fresh nodes, so the DOM translator handles it.
        const parts = more
          ? [
              `${more} more ${more === 1 ? 'sample' : 'samples'} here${cluster.noneWorse ? ', none worse' : ''}`,
              ...(cluster.alerts
                ? [`${cluster.alerts} of ${cluster.members.length} with alerts`]
                : []),
              'Zoom in to see them',
            ]
          : [];
        note.replaceChildren(
          ...parts.flatMap((part, n) => {
            const span = document.createElement('span');
            span.textContent = part;
            return n ? [document.createTextNode(' · '), span] : [span];
          }),
        );
      }
    });
    placeCounts();
  }
  /** Moves a count to the other side of its symbol when route pins or other markers cover it. */
  function placeCounts() {
    const shown = placed.filter(
      (p) => !p.marker.element.classList.contains('weather-marker-clustered'),
    );
    const parts = (p: Placed) =>
      [
        ...p.marker.element.querySelectorAll(
          '.weather-marker-symbol, .weather-marker-wind',
        ),
      ].map((e) => e.getBoundingClientRect());
    const pins = [...map.container.querySelectorAll('.route-marker')].map((e) =>
      e.getBoundingClientRect(),
    );
    const hits = (a: DOMRect, b: DOMRect) =>
      a.left < b.right &&
      a.right > b.left &&
      a.top < b.bottom &&
      a.bottom > b.top;
    for (const p of shown) {
      if (p.count.hidden) continue;
      p.count.classList.remove('flipped');
      const others = [...pins, ...shown.filter((o) => o !== p).flatMap(parts)];
      const covered = () =>
        others.some((r) => hits(p.count.getBoundingClientRect(), r));
      if (!covered()) continue;
      p.count.classList.add('flipped');
      if (covered()) p.count.classList.remove('flipped');
    }
  }
  /** Zooms in until a clustered marker shows on its own. */
  function revealMarker(marker: MapMarker) {
    const element = marker.element;
    // Stops when the zoom no longer grows (the map's or the layers' limit).
    for (let step = 0; step < 20; step++) {
      if (!element.classList.contains('weather-marker-clustered')) return;
      const zoom = map.getZoom();
      map.setView(marker.getCoord(), zoom + 1);
      layoutClusters();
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
      // Route editing pins stay above weather.
      z: 5,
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
      cluster: 0,
      item: mark.item,
    };
    count.addEventListener('click', (event) => {
      event.preventDefault();
      // Zoom in on this cluster until its samples separate.
      const together = placed
        .filter((p) => p.cluster === own.cluster)
        .map((p) => p.coord);
      const before = map.getZoom();
      const { x, y } = map.size();
      map.fit(together, { padding: 0.2 * Math.min(x, y) });
      map.setView(map.getCenter(), Math.max(before + 1, map.getZoom()));
      layoutClusters();
    });
    element.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        open(card);
      }
    });
    element.addEventListener('click', () => open(card));
    placed.push(own);
  }
  function show(marks: WeatherMark[]) {
    for (const { marker } of placed) marker.remove();
    placed = [];
    marks.forEach(add);
    layoutClusters();
  }
  return {
    show,
    /** Shows the marker of a card, close enough to stand on its own. */
    focus(card: string) {
      const chosen = placed.find((p) => p.card === card);
      if (!chosen) return;
      const { marker, coord } = chosen;
      map.stop();
      map.setView(coord, Math.max(map.getZoom(), 11));
      layoutClusters();
      revealMarker(marker);
      marker.element.focus({ preventScroll: true });
    },
  };
}
