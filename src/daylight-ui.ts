import { departureOf } from './departure';
import type { Route, State } from './core';
import { daylightOf, nextSunrise, sunTimes } from './daylight';

/**
 * The dark part of the trip, for the Attention row of the panel
 * (`src/attention-words.ts`): the distance in the dark and, when one helps, the
 * departure that avoids it, or that no departure does at this speed; null
 * when the whole trip is in daylight or there is no departure. Text stays in
 * English source form for the DOM translator.
 */
export function darkTrip(
  state: State,
  route: Route,
  /** The same average speed as time, arrival and weather. */
  speedKmh: number,
): { distance: number; advice: string | null } | null {
  const start = route.segments.find((segment) => segment.length)?.[0];
  const leaving = departureOf(state);
  const departure = leaving ? Date.parse(leaving) : NaN;
  if (!start || !Number.isFinite(departure)) return null;
  const result = daylightOf(route, departure, speedKmh);
  if (result.nightDistance <= 0) return null;
  const locale = state.language === 'pt' ? 'pt-BR' : 'en';
  const sameDay = (time: number) =>
    new Date(time).toDateString() === new Date(departure).toDateString();
  // The clock alone on the departure's day, else with the date.
  const when = (time: number) =>
    new Date(time).toLocaleString(locale, {
      ...(sameDay(time) ? {} : { month: 'short', day: 'numeric' }),
      hour: '2-digit',
      minute: '2-digit',
    });
  const sunrise = nextSunrise(departure, start);
  const latest = result.latestDeparture;
  // Leaving in the dark waits for the sunrise (when the night is not over
  // before the route is), leaving too late in the day runs into the night,
  // unless the latest departure that arrives before that sunset comes before
  // the dawn of the same day: then no departure avoids the dark, the route
  // being longer than the daylight at this speed.
  const dawn =
    latest === null
      ? null
      : sunTimes(latest + result.arrival - departure, start).dawn;
  const advice =
    sunrise !== null && result.sections[0]?.from === 0
      ? `Daylight at the start from ${when(sunrise)}.`
      : latest !== null && departure > latest
        ? dawn !== null && latest < dawn
          ? 'Longer than the daylight at this speed.'
          : `Leave by ${when(latest)} to arrive before sunset.`
        : null;
  return { distance: result.nightDistance, advice };
}
