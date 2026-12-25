/**
 * The hours a departure can have, and how its field writes them: apart from
 * src/weather.ts, so the page that has no route yet needs none of that.
 */
const FORECAST_DAYS = 16;
const PAST_WEATHER_DAYS = 90;
export const HOUR = 3_600_000;
/** UTC calendar days: today through day 15, inclusive. */
export function forecastBounds(now = Date.now()): {
  start: number;
  end: number;
} {
  const day = new Date(now).setUTCHours(0, 0, 0, 0);
  return { start: day, end: day + FORECAST_DAYS * 24 * HOUR - HOUR };
}
export function departureError(value: string, now = Date.now()): string | null {
  const time = Date.parse(value);
  if (!value || !Number.isFinite(time))
    return 'Choose a departure date and time.';
  if (time < forecastBounds(now).start - PAST_WEATHER_DAYS * 24 * HOUR)
    return 'Departure must be within the last 90 days.';
  if (time + HOUR > forecastBounds(now).end)
    return 'Departure and arrival, including the weather margin, must fit within the 16-day forecast.';
  return null;
}
/**
 * Suggested departure: the next :00 or :30 at or after `now`, in the device's
 * local time (10:07 → 10:30, 10:40 → 11:00, 10:30:00 stays). Counted on the
 * instant, in the local offset at `now`, so it is always within 30 minutes,
 * also in the hour that repeats when daylight saving time ends (#460).
 */
export function nextDepartureSlot(now = Date.now()): number {
  const SLOT = 30 * 60_000;
  const offset = -new Date(now).getTimezoneOffset() * 60_000;
  return Math.ceil((now + offset) / SLOT) * SLOT - offset;
}
export function localDateTime(value: string): string {
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
