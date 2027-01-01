import {
  avoidsUnpaved,
  meters,
  type Coord,
  type Route,
  type State,
} from './core';
import { distanceLabel, durationLabel, withUnit } from './units';
import { t } from './i18n';
import { distanceUnits } from './unit-preferences';
import { calendarDays, speedFromKmh, travelTimeSeconds } from './travel-time';

// The route summary and the closed Trip options, in words.

/** Meters from a point to its road, above which it is off the road. */
const OFF_ROAD = 100;
/** The points a road does not reach, by their number, and how far each is from
 * its own, in meters. */
export function pointsOffRoad(
  route: Route | null,
  points: readonly { coord: Coord | null }[],
): { number: number; away: number }[] {
  return (route?.snapped ?? [])
    .map((on, i) => {
      const coord = points[i]?.coord;
      return { number: i + 1, away: coord ? meters(on, coord) : 0 };
    })
    .filter(({ away }) => away > OFF_ROAD);
}

/** The summary's numbers, in words: `day` only when it is another one. */
export function summaryFigures(
  route: Route,
  speedKmh: number,
  departure: number,
  locale: string,
): {
  distance: string;
  time: string;
  arrival: { time: string; day: string | null } | null;
} {
  const duration = travelTimeSeconds(route.distance, speedKmh);
  const arrival = new Date(departure + duration * 1000);
  return {
    distance: distanceLabel(route.distance, distanceUnits(), locale),
    time: t(durationLabel(duration)),
    arrival: Number.isFinite(departure)
      ? {
          time: arrival.toLocaleTimeString(locale, {
            hour: '2-digit',
            minute: '2-digit',
          }),
          day:
            arrival.toDateString() === new Date(departure).toDateString()
              ? null
              : arrival.toLocaleDateString(locale, {
                  month: 'short',
                  day: 'numeric',
                }),
        }
      : null,
  };
}

/**
 * The closed Trip options' lines (#303): departure and speed, then the road
 * options that are on (#38), each part its own text so the interface
 * translates it.
 */
export function tripLine(
  departure: number,
  speedKmh: number,
  roads: Pick<State, 'prefer' | 'avoidUnpaved'>,
  locale: string,
): string[][] {
  const speed = speedFromKmh(speedKmh, distanceUnits()).toLocaleString(locale, {
    maximumFractionDigits: 1,
  });
  // Short and never ambiguous: the time alone today, with the weekday in
  // the next six days, else after the day and month in numbers (16/12 15:30).
  const days = Number.isFinite(departure)
    ? calendarDays(Date.now(), departure)
    : 0;
  const time = (options: Intl.DateTimeFormatOptions) =>
    new Date(departure).toLocaleString(locale, {
      ...options,
      hour: '2-digit',
      minute: '2-digit',
    });
  return [
    [
      !Number.isFinite(departure)
        ? 'No departure'
        : days === 0
          ? time({})
          : days > 0 && days < 7
            ? time({ weekday: 'short' })
            : `${new Date(departure).toLocaleDateString(locale, { day: '2-digit', month: '2-digit' })} ${time({})}`,
      // The basis of the time estimate (#305): the speed, without stops.
      `${withUnit(speed, distanceUnits() === 'imperial' ? 'mph' : 'km/h')}, no stops`,
    ],
    // The road options on a line of their own (#38), when any is on.
    [
      ...(roads.prefer ? ['Main roads'] : []),
      ...(avoidsUnpaved(roads) ? ['Avoid unpaved'] : []),
    ],
  ].filter((line) => line.length);
}
