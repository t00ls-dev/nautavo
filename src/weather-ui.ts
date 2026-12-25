import { onlineAttempt } from './offline';
import { HOUR, departureError, localDateTime } from './departure-time';
import {
  countdown,
  retryIn,
  UsageLimitError,
  DEFAULT_WEATHER_URL,
} from './open-meteo-budget';
import { byId as $, text } from './dom';
import { keepInPlace } from './field-place';
import { weatherCards, type WeatherCard } from './weather-cards';
import { setupWeatherMarkers } from './weather-markers';
import { sheetCoversMap } from './panel';
import { type PlannerMap } from './planner-map';
import { type Route, type State } from './core';
import { alertKey } from './weather-risk';
import { icon } from './icons';
import {
  declineAutomaticDeparture,
  departureOf,
  isAutomaticDeparture,
  setAutomaticDeparture,
  untilNextSlot,
} from './departure';
import { weatherForecast } from './open-meteo';
import {
  forecastInterval,
  passageTime,
  refineSamples,
  sampleRoute,
  sampleRouteStops,
  weatherWindow,
  type WeatherForecast,
  type WeatherPoint,
} from './weather';
import type { PrintedWeather, ShareWeather } from './share-data';
const AUTOMATIC = 'automatic-departure';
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
  const markers = setupWeatherMarkers(map, (card) => void revealCard($(card)));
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
    markers.show([]);
    $('weather-result').hidden = true;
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
  /** A card: its lines, and the marker it shows on the map. */
  function cardButton(card: WeatherCard): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'weather-card';
    button.id = card.id;
    button.dataset.severity = String(card.severity);
    const line = (className: string, ...content: (Node | string)[]) => {
      const element = document.createElement('span');
      element.className = className;
      element.append(...content);
      return element;
    };
    if (card.badge) button.append(line('weather-card-severity', card.badge));
    const air = line(
      'weather-card-line',
      line('weather-card-wind', icon('wind'), card.wind),
    );
    button.append(
      line(
        'weather-card-header weather-card-line',
        text('strong', card.heading),
        line('weather-card-place', card.place),
      ),
      line(
        'weather-card-line',
        line('weather-card-conditions', icon(card.icon), card.sky),
        line('weather-card-temperature', icon('thermometer'), card.temperature),
        line('weather-card-rain', icon('droplet'), card.rain),
      ),
      air,
    );
    if (card.uv) {
      const uv = line(
        'weather-card-uv',
        icon(card.uv.alert ? 'alert' : 'weather-sun'),
        card.uv.text,
      );
      uv.dataset.category = card.uv.category;
      if (card.uv.alert) uv.dataset.alert = '';
      air.append(uv);
    }
    if (card.risks.length)
      button.append(
        line('weather-card-risks', icon('alert'), card.risks.join(' · ')),
      );
    button.setAttribute('aria-label', card.label);
    button.setAttribute('aria-controls', 'map');
    button.onclick = () => {
      if (!$('route-panel').hidden && sheetCoversMap())
        $('panel-toggle').click();
      markers.focus(card.id);
    };
    return button;
  }
  function render() {
    markers.show([]);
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
    const { cards, samples } = weatherCards(
      {
        route: sourceRoute!,
        points,
        passage,
        departure: Date.parse(sourceDeparture!),
        forecast,
      },
      state.language === 'pt' ? 'pt-BR' : 'en',
    );
    shown = {
      route: sourceRoute!,
      departure: sourceDeparture!,
      samples,
      cards: cards.map(({ printed }) => printed),
    };
    $('weather-details').replaceChildren(
      ...cards.map((card) => {
        const item = document.createElement('li');
        item.append(cardButton(card));
        return item;
      }),
    );
    markers.show(cards.map(({ mark }) => mark));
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
