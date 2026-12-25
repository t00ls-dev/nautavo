import { HOUR } from './departure-time';
import { reportResult } from './service-status';

/**
 * What the page may ask of Open-Meteo and what a limit reached says, apart
 * from the requests (src/open-meteo.ts): Settings shows it with none made.
 */
export const DEFAULT_WEATHER_URL = 'https://api.open-meteo.com';
const weatherUsage: { time: number; cost: number }[] = [];
/**
 * The page budget of Open-Meteo coordinates, one below each published limit
 * of the free API (600 a minute, 5,000 an hour, 10,000 a day, 300,000 a
 * month), with the window each counts over.
 */
const OPEN_METEO_BUDGET = [
  { window: 60000, limit: 599, label: 'Minute' },
  { window: HOUR, limit: 4999, label: 'Hour' },
  { window: 24 * HOUR, limit: 9999, label: 'Day' },
  { window: 31 * 24 * HOUR, limit: 299999, label: '31 days' },
] as const;
/**
 * The coordinates this page used in the budget windows it can reach (#51):
 * the minute and the hour. The budget lives in page memory and starts again
 * on a reload, so the day and month windows only guard a tab left open.
 */
export function openMeteoUsage(
  now = Date.now(),
): { label: string; used: number; limit: number }[] {
  return OPEN_METEO_BUDGET.filter(({ window }) => window <= HOUR).map(
    ({ window, limit, label }) => ({
      label,
      limit,
      used: weatherUsage
        .filter((u) => now - u.time < window)
        .reduce((n, u) => n + u.cost, 0),
    }),
  );
}
/**
 * Open-Meteo counts each location as one call (600 per minute and larger
 * hourly, daily and monthly budgets), and weather and elevation share this
 * page budget. Reserves `cost` coordinates in it: returns 0 when reserved,
 * otherwise the milliseconds until enough of the budget frees up, reserving
 * nothing.
 */
export function reserveOpenMeteo(cost: number): number {
  const now = Date.now();
  let wait = 0;
  for (const { window, limit } of OPEN_METEO_BUDGET) {
    const recent = weatherUsage.filter((u) => now - u.time < window);
    let used = recent.reduce((n, u) => n + u.cost, cost);
    if (used <= limit) continue;
    // Oldest first: wait until enough entries leave this window.
    for (const u of recent) {
      used -= u.cost;
      if (used <= limit) {
        wait = Math.max(wait, u.time + window - now);
        break;
      }
    }
    if (used > limit) wait = Math.max(wait, window);
  }
  if (wait) {
    reportResult('open-meteo', 'limit', { until: now + wait });
    return wait;
  }
  weatherUsage.push({ time: now, cost });
  while (weatherUsage.length && now - weatherUsage[0].time >= 31 * 24 * HOUR)
    weatherUsage.shift();
  return 0;
}
/**
 * The Open-Meteo usage limit (the shared budget or HTTP 429), with the
 * milliseconds until it frees up. The interface counts down and retries once.
 */
export class UsageLimitError extends Error {
  constructor(
    readonly service: 'Weather' | 'Elevation',
    readonly wait: number,
  ) {
    super(`${service} usage limit reached. ${retryIn(wait)}`);
    this.name = 'UsageLimitError';
  }
}
/**
 * Calls `tick` with the seconds left, once a second, then `done`. Counted by
 * timer ticks, not the clock. Returns a function that cancels it.
 */
export function countdown(
  wait: number,
  tick: (seconds: number) => void,
  done: () => void,
): () => void {
  let left = Math.max(1, Math.ceil(wait / 1000));
  let timer: ReturnType<typeof setTimeout>;
  const step = () => {
    if (left <= 0) return done();
    tick(left--);
    timer = setTimeout(step, 1000);
  };
  step();
  return () => clearTimeout(timer);
}
/** "Try again in 30s." (or minutes, hours) for a usage-limit message. */
export function retryIn(ms: number): string {
  if (ms < 120_000)
    return `Try again in ${Math.max(1, Math.ceil(ms / 1000))}s.`;
  if (ms < HOUR) return `Try again in ${Math.ceil(ms / 60000)} min.`;
  return `Try again in ${Math.ceil(ms / HOUR)} h.`;
}
