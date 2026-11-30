import { departureOf } from './departure';
import type { Route, State } from './core';
import { byId as $ } from './dom';
import { icon } from './icons';
import { distanceLabel } from './units';
import { nextSunrise, routeDaylight, sunTimes } from './daylight';
import { distanceUnits } from './unit-preferences';

/**
 * The daylight notice below the trip line (`#daylight-alert`, #305): shown
 * only when part of the trip is in the dark, with the distance in the dark
 * as its title and, below it, the departure that avoids it, or that no
 * departure does at this speed; a tap shows the Daylight coloring (main.ts).
 * Text stays in English source form, one text node per phrase, for the DOM
 * translator.
 */
const phrase = (value: string, className: string) => {
  const span = document.createElement('span');
  span.className = className;
  span.textContent = value;
  return span;
};

export function renderDaylight(
  state: State,
  route: Route | null,
  /** The same average speed as time, arrival and weather. */
  speedKmh: number,
): void {
  const alert = $<HTMLButtonElement>('daylight-alert');
  const text = alert.querySelector('.route-alert-text')!;
  alert.hidden = true;
  text.replaceChildren();
  const start = route?.segments.find((segment) => segment.length)?.[0];
  const leaving = departureOf(state);
  const departure = leaving ? Date.parse(leaving) : NaN;
  if (!route || !start || !Number.isFinite(departure)) return;
  const result = routeDaylight(route, departure, speedKmh);
  if (result.nightDistance <= 0) return;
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
  text.append(
    phrase(
      `${distanceLabel(result.nightDistance, distanceUnits(), locale)} in the dark`,
      'route-alert-title',
    ),
  );
  if (advice) text.append(phrase(advice, 'route-alert-detail'));
  alert.hidden = false;
}

/** The notice's fixed parts: its icon, its text and the arrow to the map. */
export function setupDaylightAlert(show: () => void): void {
  const alert = $<HTMLButtonElement>('daylight-alert');
  const text = document.createElement('span');
  text.className = 'route-alert-text';
  alert.replaceChildren(icon('sunset'), text, icon('chevron'));
  alert.onclick = show;
}
