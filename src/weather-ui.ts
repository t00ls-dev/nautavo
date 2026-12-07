import { onlineAttempt } from './offline';
import { speedFromKmh } from './travel-time';
import { byId as $ } from './dom';
import { sheetCoversMap } from './panel';
import { isolate, type MapMarker, type PlannerMap } from './planner-map';
import { type Route, type State } from './core';
import { t, weatherDescription } from './i18n';
import {
  distanceLabel,
  MISSING,
  precipitationLabel,
  temperatureLabel,
  withUnit,
} from './units';
import {
  alertKey,
  classifyWeather,
  groupWeather,
  uvCategory,
} from './weather-risk';
import {
  compassPoint,
  windRelation,
  windStrength,
  windFlowDirection,
} from './weather-wind';
import { icon, centerIcon } from './icons';
import {
  declineAutomaticDeparture,
  departureOf,
  isAutomaticDeparture,
  setAutomaticDeparture,
  untilNextSlot,
} from './departure';
import {
  countdown,
  retryIn,
  UsageLimitError,
  weatherForecast,
} from './open-meteo';
import {
  DEFAULT_WEATHER_URL,
  HOUR,
  departureError,
  forecastInterval,
  localDateTime,
  nearestHour,
  passageTime,
  refineSamples,
  sampleRoute,
  sampleRouteStops,
  weatherWindow,
  type WeatherForecast,
  type WeatherPoint,
} from './weather';
import { distanceUnits, temperatureUnits } from './unit-preferences';
import { weatherPasses } from './route-marks';
import {
  MARKER_SIZE,
  OUTBOUND_ANCHOR,
  RETURN_ANCHOR,
  type ClusterItem,
  clusterWeather,
  markerBox,
} from './weather-clusters';
import type { PrintedWeather, ShareWeather } from './share-data';
const AUTOMATIC = 'automatic-departure';
/**
 * Runs a change that resizes content above `element` (weather cards, arrival)
 * and scrolls back so the element stays where the user touched it. Browsers
 * without scroll anchoring, such as Safari, would otherwise jump.
 */
function keepInPlace(element: HTMLElement, change: () => void) {
  const before = element.getBoundingClientRect().top;
  change();
  // Measured before the next paint, after every change listener has run
  // (the route summary re-renders in its own listener).
  requestAnimationFrame(() => restorePosition(element, before));
}
function restorePosition(element: HTMLElement, before: number) {
  const delta = element.getBoundingClientRect().top - before;
  if (Math.abs(delta) < 1) return;
  let scroller: HTMLElement | null = element.parentElement;
  while (
    scroller &&
    !(
      scroller.scrollHeight > scroller.clientHeight &&
      /auto|scroll/.test(getComputedStyle(scroller).overflowY)
    )
  )
    scroller = scroller.parentElement;
  (scroller ?? document.scrollingElement)?.scrollBy(0, delta);
}
interface Placed {
  marker: MapMarker;
  coord: [number, number];
  /** Cluster description, read after the marker's name. */
  note: HTMLElement;
  count: HTMLElement;
  /** The cluster this marker belongs to at the current zoom. */
  cluster: number;
  item: Omit<ClusterItem, 'box'>;
}
/** Alerts the UV line itself carries on a weather card. */
const UV_RISKS = new Set(['Very high UV', 'Extreme UV']);
/** Alerts that mean rain on the way, for the share image's summary. */
const RAIN_RISKS = new Set([
  'Rain risk',
  'Heavy rain',
  'Light rain likely',
  'Thunderstorm',
]);

export function setupWeather(
  map: PlannerMap,
  getState: () => State,
  getRoute: () => Route | null,
  syncState: () => void,
  /** The device's average speed in km/h (see `storedSpeedKmh`). */
  getSpeed: () => number,
  /** Called after the cards are shown again, for their other users. */
  onShown: () => void = () => undefined,
) {
  const departure = $<HTMLInputElement>('departure'),
    retry = $<HTMLButtonElement>('weather-retry');
  /** A forecast that failed offline waits for the connection (one attempt). */
  const whenOnline = onlineAttempt();
  /** Markers on the map, for clustering those that would overlap (#119). */
  let placed: Placed[] = [];
  const markers = {
    clearLayers: () => placed.forEach((p) => p.marker.remove()),
  };
  map.on('zoomend', () => layoutClusters());
  map.on('rotateend', () => layoutClusters());
  map.on('resize', () => layoutClusters());
  // Markers placed before the map existed are clustered once it shows them.
  map.ready(() => requestAnimationFrame(() => layoutClusters()));
  const endpoint = DEFAULT_WEATHER_URL;
  let forecast: WeatherForecast | undefined,
    points: WeatherPoint[] = [],
    /** Distinct route stops for the fetched samples. */
    stops = 0,
    sourceRoute: Route | null = null,
    sourceDeparture: string | undefined,
    sourceEndpoint = '',
    stale = false,
    controller: AbortController | undefined,
    /** The request for samples where conditions change (#65). */
    refinement: AbortController | undefined,
    requestVersion = 0,
    automaticTimer: ReturnType<typeof setTimeout> | undefined,
    attemptedRoute: Route | null = null,
    attemptedDeparture: string | undefined,
    attemptedEndpoint = '',
    attemptedSpeed = 0;
  let cancelLimit = () => {},
    /** The single automatic retry after a usage limit was already used. */
    limitRetried = false;
  const message = (value: string, error = false) => {
    $('weather-status').replaceChildren(document.createTextNode(value));
    $('weather-status').classList.toggle('error', error);
  };
  /** No departure: say so, with a link to the departure field. */
  function askForDeparture() {
    const choose = document.createElement('button');
    choose.type = 'button';
    choose.className = 'link-button';
    choose.textContent = 'Choose departure';
    choose.onclick = () => {
      departure.scrollIntoView({ block: 'center' });
      departure.focus({ preventScroll: true });
      // Opens the date picker where the browser allows it.
      try {
        departure.showPicker();
      } catch {
        /* Focus is enough without picker support. */
      }
    };
    $('weather-status').classList.remove('error');
    $('weather-status').replaceChildren(
      document.createTextNode(
        'Choose a departure to see the weather along the route.',
      ),
      document.createTextNode(' '),
      choose,
    );
  }
  function invalidate() {
    cancelLimit();
    requestVersion++;
    controller?.abort();
    controller = undefined;
    refinement?.abort();
    refinement = undefined;
    clearTimeout(automaticTimer);
    automaticTimer = undefined;
    attemptedRoute = null;
    retry.disabled = false;
    retry.hidden = true;
    if (forecast) {
      stale = true;
      message('Updating weather…');
    }
    markers.clearLayers();
    placed = [];
    $('weather-result').hidden = true;
  }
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
  function times(samples: WeatherPoint[]) {
    const date = departureOf(getState()) ?? '';
    const error = departureError(date);
    if (error) throw new Error(error);
    return samples.map((p) => passageTime(p, Date.parse(date), getSpeed()));
  }
  async function revealCard(card: HTMLElement) {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        $('fullscreen').click();
      }
    } else if (document.body.classList.contains('map-fullscreen'))
      $('fullscreen').click();
    if (!card.isConnected) return;
    if ($('route-panel').hidden) $('panel-toggle').click();
    $<HTMLDetailsElement>('weather-section').open = true;
    $('weather-details')
      .querySelectorAll('[aria-current]')
      .forEach((element) => element.removeAttribute('aria-current'));
    card.setAttribute('aria-current', 'true');
    card.focus({ preventScroll: true });
    card.scrollIntoView({
      block: 'center',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
  }
  /**
   * The samples Weather shows, for the share image (#45), and its cards as
   * text, for the printed route (#25).
   */
  let shown: {
    route: Route;
    departure: string;
    samples: ShareWeather[];
    cards: PrintedWeather[];
  } | null = null;
  function render() {
    markers.clearLayers();
    placed = [];
    shown = null;
    showDeparture();
    if (!departureOf(getState())) {
      $('weather-result').hidden = true;
      // Weather is sampled at the passage times, which need a departure.
      if (getRoute()) askForDeparture();
      else message('');
      return;
    }
    if (!forecast) {
      schedule();
      return;
    }
    const state = getState();
    if (
      stale ||
      getRoute() !== sourceRoute ||
      departureOf(state) !== sourceDeparture ||
      endpoint !== sourceEndpoint
    ) {
      $('weather-result').hidden = true;
      schedule();
      return;
    }
    let passage: number[];
    try {
      passage = times(points);
    } catch (error) {
      message((error as Error).message, true);
      $('weather-result').hidden = true;
      return;
    }
    if (
      passage[0] - HOUR < forecast.start ||
      passage.at(-1)! + HOUR > forecast.end
    ) {
      message('Passage times exceed the fetched interval.');
      retry.hidden = false;
      $('weather-result').hidden = true;
      return;
    }
    const desiredPoints = sampleRoute(sourceRoute!, state.points, getSpeed());
    const largestGap = (samples: WeatherPoint[]) =>
      Math.max(
        0,
        ...samples.slice(1).map((p, i) => p.distance - samples[i].distance),
      );
    if (largestGap(points) > largestGap(desiredPoints) + 1) {
      message('Updating weather…');
      $('weather-result').hidden = true;
      schedule();
      return;
    }
    if (automaticTimer !== undefined) {
      clearTimeout(automaticTimer);
      automaticTimer = undefined;
      attemptedRoute = null;
    }
    const locale = state.language === 'pt' ? 'pt-BR' : 'en';
    const time = (v: number) =>
      new Date(v).toLocaleString(locale, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    const details = $('weather-details');
    details.replaceChildren();
    // On a road used both ways, each sample names its pass.
    const passes = weatherPasses(sourceRoute!, points);
    // What each sample shows; consecutive equivalent samples share a card.
    const facts = points.map((point, i) => {
      const hour = nearestHour(forecast!.hours[i], passage[i]);
      const window = weatherWindow(forecast!.hours[i], passage[i]);
      const risks = classifyWeather(window);
      const uvRisk = risks.find((risk) => UV_RISKS.has(risk.text));
      const nearUv = hour.uv === null ? null : Math.round(hour.uv);
      // A UV alert covers the worst hour of the passage window.
      const topUv = uvRisk
        ? Math.round(Math.max(...window.map((h) => h.uv ?? -Infinity)))
        : nearUv;
      return {
        point,
        hour,
        risks,
        uvRisk,
        nearUv,
        topUv,
        weather: weatherDescription(hour.code),
        relation: windRelation(hour.wind, hour.windDirection, point.bearing),
        pass: passes[i],
      };
    });
    shown = {
      route: sourceRoute!,
      departure: sourceDeparture!,
      samples: facts.map((f, i) => ({
        time: passage[i],
        distance: f.point.distance,
        temperature: f.hour.temperature,
        icon: f.weather.icon,
        relation: f.relation,
        wind: f.hour.wind,
        rain: f.risks.some((risk) => RAIN_RISKS.has(risk.text)),
      })),
      cards: [],
    };
    const cards = shown.cards;
    const groups = groupWeather(
      facts.map((f) => ({
        stop: !!f.point.stop,
        text: f.weather.text,
        severity: f.risks[0]?.severity ?? 0,
        risks: f.risks.map((risk) => risk.text).sort(),
        relation: f.relation,
        uv: f.topUv !== null && f.topUv >= 1 ? uvCategory(f.topUv) : null,
        uvAlert: !!f.uvRisk,
        pass: f.pass,
        temperature: f.hour.temperature,
        probability: f.hour.probability,
        wind: f.hour.wind,
      })),
    );
    const speedUnit = () => (distanceUnits() === 'imperial' ? 'mph' : 'km/h');
    const speedLabel = (kmh: number | null) =>
      kmh === null
        ? null
        : withUnit(
            speedFromKmh(kmh, distanceUnits()).toLocaleString(locale, {
              maximumFractionDigits: 1,
            }),
            speedUnit(),
          );
    /** "4 km" or "4–9 km": the number of the lowest, the label of the highest. */
    const range = (
      values: (number | null)[],
      label: (value: number | null) => string,
    ) => {
      const known = values.filter((v): v is number => v !== null);
      if (!known.length) return label(null);
      const low = Math.min(...known),
        high = Math.max(...known);
      const top = label(high);
      return label(low) === top ? top : `${label(low).split(/\s/)[0]}–${top}`;
    };
    const clock = (v: number) =>
      new Date(v).toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
      });
    // Local calendar days between two times, for "23:51–06:23 (+1)".
    const daysApart = (a: number, b: number) => {
      const day = (v: number) => {
        const d = new Date(v);
        return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
      };
      return Math.round((day(b) - day(a)) / 86_400_000);
    };
    // The date shows on a card only when its day differs from the card
    // before (the departure's day for the first card) (#215).
    const dayOf = (v: number) => new Date(v).toDateString();
    let shownDay = departureOf(getState())
      ? dayOf(Date.parse(departureOf(getState())!))
      : '';
    groups.forEach((group) => {
      const first = group[0],
        last = group.at(-1)!,
        // The marker sits on the middle sample of the run.
        mid = group[Math.floor((group.length - 1) / 2)];
      const f = facts[first],
        m = facts[mid];
      const { weather, relation, pass, risks, uvRisk } = f;
      const at = (i: number) => facts[i];
      const values = (pick: (i: number) => number | null) => group.map(pick);
      const km = range(
        values((i) => at(i).point.distance),
        (v) => distanceLabel(v ?? 0, distanceUnits(), locale),
      );
      // A later day: the end time with its day offset, as "23:51–06:23 (+1)".
      const until = (from: number, to: number) => {
        const days = daysApart(from, to);
        return `${clock(to)}${days ? ` (+${days})` : ''}`;
      };
      const when =
        first === last
          ? time(passage[first])
          : `${time(passage[first])}–${until(passage[first], passage[last])}`;
      const passText = pass
        ? ` · ${t(pass === 'return' ? 'Return' : 'Outbound')}`
        : '';

      const severity = risks[0]?.severity ?? 0;
      // The badge names the main risk (#215), or light rain likely in the
      // card's neutral color (#300); no badge without either.
      const main = risks[0]?.text ?? null;
      const item = document.createElement('li');
      const detail = document.createElement('button');
      detail.type = 'button';
      detail.className = 'weather-card';
      detail.id = `weather-point-${first}`;
      detail.dataset.severity = String(severity);
      // Line 1: when and where.
      const header = document.createElement('span');
      header.className = 'weather-card-header weather-card-line';
      const heading = document.createElement('strong');
      const day = dayOf(passage[first]);
      const date =
        day === shownDay
          ? ''
          : `${new Date(passage[first]).toLocaleDateString(locale, {
              month: 'short',
              day: 'numeric',
            })} · `;
      shownDay = day;
      heading.textContent = `${date}${
        first === last
          ? clock(passage[first])
          : `${clock(passage[first])}–${until(passage[first], passage[last])}`
      }`;
      const place = document.createElement('span');
      place.className = 'weather-card-place';
      place.textContent = `${km}${passText}`;
      header.append(heading, place);
      if (main) {
        const badge = document.createElement('span');
        badge.className = 'weather-card-severity';
        badge.textContent = t(main);
        detail.append(badge);
      }
      // Line 2: the sky, the temperature and the rain; line 3: the wind and
      // UV, in the chosen units and the interface's number format; a merged
      // card shows ranges.
      const conditions = document.createElement('span');
      conditions.className = 'weather-card-conditions';
      conditions.append(icon(weather.icon), t(weather.text));
      const temperature = document.createElement('span');
      temperature.className = 'weather-card-temperature';
      temperature.append(
        icon('thermometer'),
        range(
          values((i) => at(i).hour.temperature),
          (v) => temperatureLabel(v, temperatureUnits(), locale),
        ),
      );
      const rain = document.createElement('span');
      rain.className = 'weather-card-rain';
      rain.append(
        icon('droplet'),
        `${range(
          values((i) => at(i).hour.probability),
          (v) => `${v ?? MISSING}%`,
        )} · ${range(
          values((i) => at(i).hour.precipitation),
          (v) => precipitationLabel(v, temperatureUnits(), locale),
        )}`,
      );
      const wind = document.createElement('span');
      wind.className = 'weather-card-wind';
      const windRange = values((i) => at(i).hour.wind).every((v) => v === null)
        ? null
        : range(
            values((i) => at(i).hour.wind),
            (v) => speedLabel(v) ?? MISSING,
          );
      wind.append(
        icon('wind'),
        document.createTextNode(
          `${t(relation)}${windRange === null ? '' : ` · ${windRange}`}`,
        ),
      );
      const sky = document.createElement('span');
      sky.className = 'weather-card-line';
      sky.append(conditions, temperature, rain);
      const air = document.createElement('span');
      air.className = 'weather-card-line';
      air.append(wind);
      detail.append(header, sky, air);
      // UV only while the sun counts (rounded index 1 or more). With a UV
      // alert the line carries it, from the nearest hour up to the worst one.
      let uvText = '';
      const tops = values((i) => at(i).topUv).filter(
        (v): v is number => v !== null,
      );
      if (tops.length && Math.max(...tops) >= 1) {
        const high = Math.max(...tops);
        const lows = values((i) => at(i).nearUv ?? at(i).topUv).filter(
          (v): v is number => v !== null,
        );
        const low = Math.min(...lows, high);
        uvText = t(
          `UV ${low < high ? `${low}–${high}` : high} · ${uvCategory(high)}`,
        );
        const uv = document.createElement('span');
        uv.className = 'weather-card-uv';
        uv.dataset.category = uvCategory(high);
        if (uvRisk) uv.dataset.alert = '';
        uv.append(
          icon(uvRisk ? 'alert' : 'weather-sun'),
          document.createTextNode(uvText),
        );
        air.append(uv);
      }
      // Line 4, only with other risks than the badge's, the sky's and UV's.
      const extraRisks = risks.filter(
        (risk) =>
          risk.severity > 0 &&
          risk.text !== main &&
          risk.text !== weather.text &&
          !UV_RISKS.has(risk.text),
      );
      if (extraRisks.length) {
        const warnings = document.createElement('span');
        warnings.className = 'weather-card-risks';
        warnings.append(
          icon('alert'),
          document.createTextNode(
            extraRisks.map((risk) => t(risk.text)).join(' · '),
          ),
        );
        detail.append(warnings);
      }
      item.append(detail);
      details.append(item);
      const markerFlow =
        m.hour.wind !== null && m.hour.wind >= 1
          ? windFlowDirection(m.hour.windDirection)
          : null;
      cards.push({
        when: heading.textContent ?? '',
        place: place.textContent ?? '',
        sky: t(weather.text),
        icon: weather.icon,
        temperature: temperature.textContent ?? '',
        rain: rain.textContent ?? '',
        wind: wind.textContent ?? '',
        from:
          f.hour.wind !== null &&
          f.hour.wind >= 1 &&
          f.hour.windDirection !== null
            ? `from ${compassPoint(f.hour.windDirection)}`
            : '',
        relation,
        uv: uvText,
        alerts: [main, ...extraRisks.map((risk) => risk.text)]
          .filter((text): text is string => !!text)
          .map(t),
        coord: m.point.coord,
        flow: markerFlow?.degrees ?? null,
      });
      const markerBody = document.createElement('span');
      markerBody.className = 'weather-marker-content';
      const markerIcon = document.createElement('span');
      markerIcon.className = 'weather-marker-symbol';
      markerIcon.setAttribute('aria-hidden', 'true');
      const mapSymbol = icon(weather.icon);
      markerIcon.append(mapSymbol);
      const hour = m.hour;
      const strength = windStrength(hour.wind);
      const flow =
        hour.wind !== null && hour.wind >= 1
          ? windFlowDirection(hour.windDirection)
          : null;
      const windBadge = document.createElement('span');
      windBadge.className = 'weather-marker-wind';
      windBadge.dataset.strength = strength.level;
      windBadge.dataset.relation = relation;
      windBadge.setAttribute('aria-hidden', 'true');
      const arrow = icon(flow ? 'up' : 'wind');
      if (flow) {
        arrow.classList.add('weather-wind-arrow');
        arrow.dataset.direction = String(flow.degrees);
        arrow.style.transform = `rotate(${flow.degrees}deg)`;
      }
      const windValue = document.createElement('span');
      windValue.className = 'weather-marker-wind-value';
      windValue.textContent =
        hour.wind === null
          ? MISSING
          : speedFromKmh(hour.wind, distanceUnits()).toLocaleString(locale, {
              maximumFractionDigits: hour.wind < 100 ? 1 : 0,
            });
      const windUnit = document.createElement('span');
      windUnit.className = 'weather-marker-wind-unit';
      windUnit.textContent = speedUnit();
      windBadge.append(arrow, windValue, windUnit);
      // "+N" when this marker stands for others; tapping it zooms in.
      const count = document.createElement('span');
      count.className = 'weather-marker-count';
      count.setAttribute('aria-hidden', 'true');
      count.hidden = true;
      // Read after the marker's name while it stands for others.
      const note = document.createElement('span');
      note.className = 'sr-only';
      note.id = `weather-cluster-${first}`;
      markerBody.append(markerIcon, windBadge, count, note);
      const marker = map.marker(m.point.coord, {
        // A return marker hangs to the left, beside the outbound one.
        className:
          pass === 'return'
            ? 'weather-marker weather-marker-return'
            : 'weather-marker',
        html: markerBody,
        size: MARKER_SIZE,
        anchor: pass === 'return' ? RETURN_ANCHOR : OUTBOUND_ANCHOR,
        interactive: true,
        // Route editing pins stay above weather.
        z: 5,
        framed: true,
      });
      centerIcon(mapSymbol);
      const markerSpeed = speedLabel(hour.wind);
      // The speed drawn on it first, so voice control finds it.
      const markerLabel = `${markerSpeed === null ? '' : `${markerSpeed} · `}${t('View weather')}: ${when} · ${km}${passText} · ${t(weather.text)} · ${t(strength.text)}${relation === strength.text ? '' : ` · ${t(relation)}`}${flow ? ` · ${t('Wind toward')} ${t(flow.compass)}` : ''}`;
      marker.element.setAttribute('aria-label', markerLabel);
      marker.element.setAttribute('aria-describedby', note.id);
      const members = group.map((i) => facts[i].point);
      isolate(count);
      count.addEventListener('click', (event) => {
        event.preventDefault();
        // Zoom in on this cluster until its samples separate.
        const together = placed
          .filter((p) => p.cluster === placed[index].cluster)
          .map((p) => p.coord);
        const coords = together.length ? together : [m.point.coord];
        const before = map.getZoom();
        const { x, y } = map.size();
        map.fit(coords, { padding: 0.2 * Math.min(x, y) });
        map.setView(map.getCenter(), Math.max(before + 1, map.getZoom()));
        layoutClusters();
      });
      const index = placed.length;
      placed.push({
        marker,
        coord: m.point.coord,
        note,
        count,
        cluster: 0,
        item: {
          severity,
          condition: weather.icon,
          headwind: relation === 'Headwind',
          wind: hour.wind,
          point: members.some((point) => !!point.stop),
          ...(pass ? { pass } : {}),
        },
      });
      detail.setAttribute(
        'aria-label',
        // What the card shows first comes first, so voice control finds it.
        `${main ? `${t(main)} ` : ''}${heading.textContent} ${place.textContent} · ${t('Show on map')}${date ? '' : `, ${new Date(passage[first]).toLocaleDateString(locale, { month: 'short', day: 'numeric' })}`} · ${conditions.textContent} · ${temperature.textContent} · ${t('Rain')} ${rain.textContent} · ${wind.textContent}${uvText ? ` · ${uvText}` : ''}${
          main
            ? risks
                .slice(1)
                .map((risk) => ` · ${t(risk.text)}`)
                .join('')
            : ` · ${t('No alert')}`
        }`,
      );
      detail.setAttribute('aria-controls', 'map');
      detail.onclick = () => {
        if (!$('route-panel').hidden && sheetCoversMap())
          $('panel-toggle').click();
        map.stop();
        map.setView(m.point.coord, Math.max(map.getZoom(), 11));
        layoutClusters();
        revealMarker(marker);
        marker.element.focus({ preventScroll: true });
      };
      marker.element.setAttribute('aria-controls', detail.id);
      marker.element.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          void revealCard(detail);
        }
      });
      marker.element.addEventListener('click', () => {
        void revealCard(detail);
      });
    });
    layoutClusters();
    $('weather-result').hidden = false;
    retry.hidden = true;
    // More stops than the sample cap: say how many have their own card.
    const sampled = points.filter((p) => p.stop).length;
    message(
      sampled < stops ? `Weather sampled at ${sampled} of ${stops} stops.` : '',
    );
    onShown();
  }
  // Date errors show next to the field, which lives in the route summary.
  const dateError = (value: string) => {
    $('departure-error').replaceChildren(document.createTextNode(value));
    if (value) departure.setAttribute('aria-invalid', 'true');
    else departure.removeAttribute('aria-invalid');
  };
  departure.onchange = (event) => {
    if (!(event instanceof CustomEvent))
      return keepInPlace(departure, () => applyDeparture(event));
    applyDeparture(event);
  };
  function applyDeparture(event: Event) {
    invalidate();
    // The automatic departure moving: nothing to store.
    if (event instanceof CustomEvent && event.detail === AUTOMATIC) {
      dateError('');
      render();
      return;
    }
    const value = departure.value;
    if (!value) {
      declineAutomaticDeparture();
      delete getState().departure;
      dateError('');
      showDeparture();
      syncState();
      render();
      return;
    }
    const date = new Date(value);
    const iso = Number.isFinite(date.getTime()) ? date.toISOString() : '';
    const error = departureError(iso);
    if (error) {
      declineAutomaticDeparture();
      delete getState().departure;
      dateError(error);
      automaticBox.checked = false;
      message('');
      syncState();
      return;
    }
    dateError('');
    // Any edit by the user fixes the departure, even the suggested time.
    getState().departure = iso;
    showDeparture();
    syncState();
    schedule();
  }
  /** Change event for the automatic departure, told apart from user edits. */
  const automaticChange = () =>
    new CustomEvent('change', { detail: AUTOMATIC });
  const automaticBox = $<HTMLInputElement>('auto-departure');
  /** Last automatic departure shown, to notice when it moves to a new slot. */
  let shownAutomatic = departureOf(getState());
  /** Field and checkbox for the automatic or chosen departure. */
  function showDeparture() {
    const state = getState(),
      automatic = isAutomaticDeparture(state);
    if (document.activeElement !== departure) {
      const value = departureOf(state);
      departure.value = value ? localDateTime(value) : '';
    }
    if (automatic) shownAutomatic = departureOf(state);
    automaticBox.checked = automatic;
  }
  // Checked: follow the next half hour again. Unchecked by hand: no automatic
  // departure on this device. Editing or clearing the field only unchecks it.
  automaticBox.onchange = () =>
    keepInPlace(automaticBox, () => {
      setAutomaticDeparture(automaticBox.checked);
      if (automaticBox.checked) {
        delete getState().departure;
        dateError('');
        syncState();
      }
      departure.dispatchEvent(automaticChange());
    });
  // The automatic departure moves at each slot while the page is visible;
  // a hidden tab catches up when it becomes visible again.
  let slotTimer: ReturnType<typeof setTimeout> | undefined;
  /** Announces the automatic departure when it has moved to a new slot. */
  function moveAutomatic() {
    const state = getState(),
      value = departureOf(state);
    if (!isAutomaticDeparture(state) || value === shownAutomatic) return;
    shownAutomatic = value;
    if (getRoute()) departure.dispatchEvent(automaticChange());
    else showDeparture();
  }
  function nextSlot() {
    clearTimeout(slotTimer);
    // At least a second apart, so an exact slot boundary cannot spin.
    slotTimer = setTimeout(
      () => {
        if (document.hidden) return;
        if (document.activeElement === departure) {
          slotTimer = setTimeout(nextSlot, 30_000);
          return;
        }
        moveAutomatic();
        nextSlot();
      },
      Math.max(1000, untilNextSlot()),
    );
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    moveAutomatic();
    nextSlot();
  });
  nextSlot();
  function schedule() {
    const state = getState(),
      route = getRoute(),
      date = departureOf(state);
    if (!route || !date) return;
    const error = departureError(date);
    if (error) {
      message(error, true);
      return;
    }
    if (
      attemptedRoute === route &&
      attemptedDeparture === date &&
      attemptedEndpoint === endpoint &&
      attemptedSpeed === getSpeed()
    )
      return;
    attemptedRoute = route;
    attemptedDeparture = date;
    attemptedEndpoint = endpoint;
    attemptedSpeed = getSpeed();
    clearTimeout(automaticTimer);
    automaticTimer = setTimeout(() => {
      automaticTimer = undefined;
      requestForecast();
    }, 500);
  }
  function requestForecast() {
    let samples: WeatherPoint[],
      requestedStops: number,
      passage: number[],
      interval: { start: number; end: number };
    try {
      const route = getRoute();
      if (!route) throw new Error('Calculate or import a route first.');
      ({ samples, stops: requestedStops } = sampleRouteStops(
        route,
        getState().points,
        getSpeed(),
      ));
      passage = times(samples);
      interval = forecastInterval(passage[0], passage.at(-1)!);
    } catch (error) {
      message((error as Error).message, true);
      return;
    }
    invalidate();
    const version = requestVersion,
      route = getRoute(),
      date = departureOf(getState()),
      base = endpoint;
    const valid = () =>
      version === requestVersion &&
      route === getRoute() &&
      date === departureOf(getState()) &&
      base === endpoint;
    attemptedRoute = route;
    attemptedDeparture = date;
    attemptedEndpoint = base;
    attemptedSpeed = getSpeed();
    controller = new AbortController();
    retry.disabled = true;
    retry.hidden = true;
    message('Loading weather…');
    void weatherForecast(
      base,
      samples,
      interval.start,
      interval.end,
      controller.signal,
      valid,
    )
      .then((data) => {
        if (!valid()) return;
        limitRetried = false;
        forecast = data;
        points = samples;
        stops = requestedStops;
        sourceRoute = route;
        sourceDeparture = date;
        sourceEndpoint = base;
        stale = false;
        render();
        refine(route!, data, samples, passage, base, valid);
      })
      .catch((error: unknown) => {
        if (!valid()) return;
        // Usage limit: a live countdown, then one automatic retry; refused
        // again, the button appears only when the countdown ends.
        if (error instanceof UsageLimitError) {
          const again = !limitRetried;
          limitRetried = true;
          cancelLimit();
          cancelLimit = countdown(
            error.wait,
            (seconds) => {
              if (!valid()) return cancelLimit();
              message(
                `Weather usage limit reached. ${retryIn(seconds * 1000)}`,
              );
            },
            () => {
              if (!valid()) return;
              if (again) requestForecast();
              else {
                message('Weather usage limit reached.', true);
                retry.hidden = false;
              }
            },
          );
          return;
        }
        // Offline: asked once more when the connection returns.
        if (
          whenOnline(() => {
            if (valid()) requestForecast();
          })
        ) {
          message(
            'No connection. The weather will load when the connection returns.',
          );
          return;
        }
        message(
          error instanceof Error
            ? error.message
            : 'Weather unavailable. Try again.',
          true,
        );
        retry.hidden = false;
      })
      .finally(() => {
        if (valid()) {
          retry.disabled = false;
          controller = undefined;
        }
      });
  }
  /**
   * One more request, of at most 20 samples, between neighbouring samples
   * whose alerts differ (`refineSamples`), then the cards again with every
   * sample. Its failure, a usage limit or no connection keep the samples
   * shown, with no retry.
   */
  function refine(
    route: Route,
    data: WeatherForecast,
    samples: WeatherPoint[],
    passage: number[],
    base: string,
    valid: () => boolean,
  ) {
    const alerts = samples.map((_, i) =>
      alertKey(weatherWindow(data.hours[i], passage[i])),
    );
    const added = refineSamples(
      route,
      samples,
      (i) => alerts[i] !== alerts[i + 1],
    );
    if (!added.length) return;
    const own = new AbortController();
    refinement = own;
    void weatherForecast(base, added, data.start, data.end, own.signal, valid)
      .then((extra) => {
        if (!valid() || refinement !== own) return;
        const all = [
          ...samples.map((point, i) => ({ point, hours: data.hours[i] })),
          ...added.map((point, i) => ({ point, hours: extra.hours[i] })),
        ].sort((a, b) => a.point.distance - b.point.distance);
        points = all.map((s) => s.point);
        forecast = { ...data, hours: all.map((s) => s.hours) };
        render();
      })
      .catch(() => undefined)
      .finally(() => {
        if (refinement === own) refinement = undefined;
      });
  }
  retry.onclick = requestForecast;
  /** What Weather shows, while it is for the route and departure in use. */
  const current = () =>
    shown &&
    shown.route === getRoute() &&
    shown.departure === departureOf(getState())
      ? shown
      : null;
  return {
    invalidate,
    render,
    syncInputs: showDeparture,
    /** The samples shown for the current route and departure, else null. */
    shared: () => current()?.samples ?? null,
    /** The cards shown for the current route and departure, else null. */
    printed: () => current()?.cards ?? null,
    /** The Open-Meteo base URL (device preference), also used for elevation. */
    endpoint: () => endpoint,
  };
}
