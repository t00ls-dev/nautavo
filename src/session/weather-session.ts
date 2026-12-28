import type { Route } from '../core';
import { departureError, HOUR } from '../departure-time';
import {
  countdown,
  DEFAULT_WEATHER_URL,
  retryIn,
  UsageLimitError,
} from '../open-meteo-budget';
import { untilNextSlot } from '../departure';
import { onlineAttempt } from '../offline';
import type { PrintedWeather, ShareWeather } from '../share-data';
import type { WeatherForecast, WeatherPoint } from '../weather';
import type { WeatherCard } from '../weather-cards';
import type { DeviceStore } from './device-store';
import type { PlannerSession } from './planner-session';
import { Store } from './store';

export interface WeatherView {
  /** `counting`: the seconds of a wait already said go by. */
  status: { text: string; error: boolean; counting?: boolean };
  /** There is a route and no departure: the weather asks for one. */
  wantsDeparture: boolean;
  /** Try again shows. */
  failed: boolean;
  cards: readonly WeatherCard[];
  /** The card whose marker was chosen on the map. */
  pointed: string | null;
}
const NOTHING: WeatherView = {
  status: { text: '', error: false },
  wantsDeparture: false,
  failed: false,
  cards: [],
  pointed: null,
};
/** Milliseconds a route rests before its forecast is asked. */
const REST = 500;
/** Milliseconds the automatic departure waits while its field is in use. */
const FIELD_IN_USE = 30_000;

/** What a forecast is asked for. */
interface Trip {
  route: Route;
  departure: string;
  speedKmh: number;
}
/** A forecast as it came, for the trip it was asked for. */
interface Held extends Trip {
  points: WeatherPoint[];
  /** The stops of the route, some of which have no sample of their own. */
  stops: number;
  forecast: WeatherForecast;
}
const sameTrip = (a: Trip, b: Trip) =>
  a.route === b.route && a.departure === b.departure;
/** Without a connection the caller says so, as of the forecast itself. */
const loadForecasts = () =>
  import('./forecast').catch((cause: unknown) => {
    throw new Error('Weather unavailable. Try again.', { cause });
  });
const largestGap = (points: WeatherPoint[]) =>
  Math.max(
    0,
    ...points.slice(1).map((p, i) => p.distance - points[i].distance),
  );

type Forecasts = typeof import('./forecast');

/**
 * The weather of the route on screen at the departure, asked once for each
 * route and departure, whatever area shows. A change of speed only moves the
 * times along the forecast there is, while that covers them.
 */
export class WeatherSession extends Store<WeatherView> {
  /** What makes a forecast, a file of its own: the first one loads it, and
   * nothing is held before. */
  private forecasts: Forecasts | null = null;
  private held: Held | null = null;
  private asked: Trip | null = null;
  private request: AbortController | null = null;
  private refinement: AbortController | null = null;
  private resting: ReturnType<typeof setTimeout> | undefined;
  private slot: ReturnType<typeof setTimeout> | undefined;
  private whenOnline = onlineAttempt();
  private cancelLimit: () => void = () => undefined;
  /** The one retry after a usage limit was used already. */
  private limitRetried = false;
  /** What the cards shown were made of, and what else is made of them. */
  private drawn: {
    held: Held;
    speedKmh: number;
    written: number;
    samples: ShareWeather[];
  } | null = null;
  constructor(
    private planner: PlannerSession,
    private device: DeviceStore,
  ) {
    super(NOTHING);
  }
  start(): void {
    this.planner.subscribe(() => this.follow());
    this.device.subscribe(() => this.follow());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      this.planner.refresh();
      this.nextSlot();
    });
    this.nextSlot();
  }
  /** The samples and the cards shown, for the image and the printed route. */
  get shared(): ShareWeather[] | null {
    return this.snapshot().cards.length ? (this.drawn?.samples ?? null) : null;
  }
  get printed(): PrintedWeather[] | null {
    const { cards } = this.snapshot();
    return cards.length ? cards.map(({ printed }) => printed) : null;
  }
  /** Marks the card of a marker chosen on the map. */
  point(card: string): void {
    this.show({ pointed: card });
  }
  /** Asks again, on the press of Try again. */
  retry(): void {
    const trip = this.trip();
    if (trip) void this.ask(trip);
  }

  /** The automatic departure moves each half hour, and its forecast with it. */
  private nextSlot(): void {
    clearTimeout(this.slot);
    const move = () => {
      if (document.hidden) return;
      if (document.activeElement?.id === 'departure') {
        this.slot = setTimeout(move, FIELD_IN_USE);
        return;
      }
      this.planner.refresh();
      this.nextSlot();
    };
    // At least a second apart, so the boundary itself cannot spin.
    this.slot = setTimeout(move, Math.max(1000, untilNextSlot()));
  }
  private trip(): Trip | null {
    const { route } = this.planner.current;
    const { departure } = this.planner.snapshot();
    return route && departure
      ? { route, departure, speedKmh: this.device.speedKmh }
      : null;
  }
  private say(text: string, error = false, failed = false): void {
    this.show({ ...NOTHING, status: { text, error }, failed });
  }
  /** Drops what is under way; what was answered stays, for its own trip. */
  private stop(): void {
    this.cancelLimit();
    clearTimeout(this.resting);
    this.request?.abort();
    this.refinement?.abort();
    this.asked = null;
  }
  private follow(): void {
    const trip = this.trip();
    if (!trip) {
      if (this.asked || this.snapshot() !== NOTHING) this.stop();
      this.drawn = null;
      this.show({
        ...NOTHING,
        wantsDeparture: this.planner.current.route !== null,
      });
      return;
    }
    if (this.asked && sameTrip(this.asked, trip)) return;
    const { held } = this;
    if (held && sameTrip(held, trip) && this.draw(held, trip)) return;
    this.stop();
    const wrong = departureError(trip.departure);
    if (wrong) {
      this.say(wrong, true);
      return;
    }
    this.asked = trip;
    this.drawn = null;
    this.say(held ? 'Updating weather…' : '');
    this.resting = setTimeout(() => {
      const now = this.trip();
      if (now) void this.ask(now);
    }, REST);
  }
  /**
   * Shows the cards of a forecast at the times of `trip`. False: its samples
   * are too far apart for them, at that speed, and others are to be asked.
   */
  private draw(held: Held, trip: Trip): boolean {
    const { speedKmh } = trip;
    const { written } = this.device.snapshot();
    const { drawn } = this;
    if (
      drawn?.held === held &&
      drawn.speedKmh === speedKmh &&
      drawn.written === written
    )
      return true;
    const { passages, sampleRoute, weatherCards } = this.forecasts!;
    const { points, forecast, stops, route } = held;
    const passage = passages(points, trip.departure, speedKmh);
    if (
      passage[0] - HOUR < forecast.start ||
      passage.at(-1)! + HOUR > forecast.end
    ) {
      this.drawn = null;
      this.say('Passage times exceed the fetched interval.', false, true);
      return true;
    }
    const wanted = sampleRoute(
      route,
      this.planner.current.state.points,
      speedKmh,
    );
    if (largestGap(points) > largestGap(wanted) + 1) return false;
    const { cards, samples } = weatherCards(
      {
        route,
        points,
        passage,
        departure: Date.parse(held.departure),
        forecast,
      },
      this.device.snapshot().language === 'pt' ? 'pt-BR' : 'en',
    );
    this.drawn = { held, speedKmh, written, samples };
    // More stops than samples: how many have a card of their own.
    const sampled = points.filter(({ stop }) => stop).length;
    this.show({
      ...NOTHING,
      status: {
        text:
          sampled < stops
            ? `Weather sampled at ${sampled} of ${stops} stops.`
            : '',
        error: false,
      },
      cards,
    });
    return true;
  }
  private async ask(trip: Trip): Promise<void> {
    this.stop();
    this.asked = trip;
    const { signal } = (this.request = new AbortController());
    const isCurrent = () => !signal.aborted;
    const { route, departure, speedKmh } = trip;
    this.say('Loading weather…');
    try {
      const { forecastInterval, passages, sampleRouteStops, weatherForecast } =
        (this.forecasts ??= await loadForecasts());
      if (!isCurrent()) return;
      const { samples, stops } = sampleRouteStops(
        route,
        this.planner.current.state.points,
        speedKmh,
      );
      const passage = passages(samples, departure, speedKmh);
      const { start, end } = forecastInterval(passage[0], passage.at(-1)!);
      const forecast = await weatherForecast(
        DEFAULT_WEATHER_URL,
        samples,
        start,
        end,
        signal,
        isCurrent,
      );
      if (!isCurrent()) return;
      this.limitRetried = false;
      this.asked = null;
      this.held = { ...trip, points: samples, stops, forecast };
      // The speed may have changed while it was asked for.
      this.follow();
      if (isCurrent()) void this.refine(this.held, passage);
    } catch (error) {
      if (isCurrent()) this.fail(error, trip, isCurrent);
    }
  }
  private fail(error: unknown, trip: Trip, isCurrent: () => boolean): void {
    if (error instanceof UsageLimitError) {
      // The countdown, then one retry; refused again, only the button.
      const again = !this.limitRetried;
      this.limitRetried = true;
      let counting = false;
      this.cancelLimit = countdown(
        error.wait,
        (seconds) => {
          const text = `Weather usage limit reached. ${retryIn(seconds * 1000)}`;
          this.show({ ...NOTHING, status: { text, error: false, counting } });
          counting = true;
        },
        () => {
          if (again) void this.ask(this.trip() ?? trip);
          else this.say('Weather usage limit reached.', true, true);
        },
      );
      return;
    }
    if (
      this.whenOnline(() => {
        if (isCurrent()) this.retry();
      })
    )
      this.say(
        'No connection. The weather will load when the connection returns.',
      );
    else
      this.say(
        error instanceof Error
          ? error.message
          : 'Weather unavailable. Try again.',
        true,
        true,
      );
  }
  /**
   * One more request, of at most 20 samples, between neighbours whose alerts
   * differ (#65). If it fails, the samples there are stay.
   */
  private async refine(held: Held, passage: number[]): Promise<void> {
    const { alertKey, refineSamples, weatherForecast, weatherWindow } =
      this.forecasts!;
    const { route, points, forecast } = held;
    const alerts = points.map((_, i) =>
      alertKey(weatherWindow(forecast.hours[i], passage[i])),
    );
    const added = refineSamples(
      route,
      points,
      (i) => alerts[i] !== alerts[i + 1],
    );
    if (!added.length) return;
    const { signal } = (this.refinement = new AbortController());
    const isCurrent = () => !signal.aborted && this.held === held;
    const extra = await weatherForecast(
      DEFAULT_WEATHER_URL,
      added,
      forecast.start,
      forecast.end,
      signal,
      isCurrent,
    ).catch(() => null);
    if (!extra || !isCurrent()) return;
    const all = [
      ...points.map((point, i) => ({ point, hours: forecast.hours[i] })),
      ...added.map((point, i) => ({ point, hours: extra.hours[i] })),
    ].sort((a, b) => a.point.distance - b.point.distance);
    this.held = {
      ...held,
      points: all.map(({ point }) => point),
      forecast: { ...forecast, hours: all.map(({ hours }) => hours) },
    };
    this.follow();
  }
}
