/** Meteorological direction is where wind comes FROM, clockwise from north. */
const WIND_DIRECTION_THRESHOLDS = {
  calmKmh: 1,
  alignedDegrees: 45,
} as const;

export function windRelation(
  speedKmh: number | null,
  windFrom: number | null,
  heading: number | null | undefined,
): string {
  if (speedKmh === null || !Number.isFinite(speedKmh) || speedKmh < 0)
    return 'Wind unavailable';
  if (speedKmh < WIND_DIRECTION_THRESHOLDS.calmKmh) return 'Calm wind';
  if (
    windFrom === null ||
    !Number.isFinite(windFrom) ||
    windFrom < 0 ||
    windFrom > 360 ||
    heading == null ||
    !Number.isFinite(heading)
  )
    return 'Wind direction unavailable';
  const difference = Math.abs(((windFrom - heading + 540) % 360) - 180);
  if (difference <= WIND_DIRECTION_THRESHOLDS.alignedDegrees) return 'Headwind';
  if (difference >= 180 - WIND_DIRECTION_THRESHOLDS.alignedDegrees)
    return 'Tailwind';
  return 'Crosswind';
}

/** Simplified display bands using Beaufort boundaries; not official warnings. SI: km/h. */
const WIND_STRENGTH_THRESHOLDS = {
  moderate: 20,
  strong: 39,
  veryStrong: 62,
} as const;
/** Strength bands of the mean wind, from none known to the strongest. */
const WIND_LEVELS = [
  'unknown',
  'calm',
  'light',
  'moderate',
  'strong',
  'very-strong',
] as const;
export type WindLevel = (typeof WIND_LEVELS)[number];

/** The band of a speed in km/h, before any unit or rounding of the interface. */
export function windStrength(speedKmh: number | null): WindLevel {
  if (speedKmh === null || !Number.isFinite(speedKmh) || speedKmh < 0)
    return 'unknown';
  if (speedKmh < WIND_DIRECTION_THRESHOLDS.calmKmh) return 'calm';
  if (speedKmh < WIND_STRENGTH_THRESHOLDS.moderate) return 'light';
  if (speedKmh < WIND_STRENGTH_THRESHOLDS.strong) return 'moderate';
  if (speedKmh < WIND_STRENGTH_THRESHOLDS.veryStrong) return 'strong';
  return 'very-strong';
}
/** Positive when `a` is in a stronger band than `b`; both in km/h. */
export const compareStrength = (a: number | null, b: number | null) =>
  WIND_LEVELS.indexOf(windStrength(a)) - WIND_LEVELS.indexOf(windStrength(b));

/**
 * Strength and relation in words, as English source text: "Light headwind",
 * "Moderate to strong tailwind" for speeds of more than one band, "Strong
 * wind, direction unavailable". Calm or unknown wind has only its relation's
 * text. `speeds` are those of samples of one relation, in km/h.
 */
export function windText(speeds: (number | null)[], relation: string): string {
  if (relation === 'Calm wind' || relation === 'Wind unavailable')
    return relation;
  const known = speeds.filter((v): v is number => v !== null);
  const low = windStrength(Math.min(...known)).replace('-', ' '),
    high = windStrength(Math.max(...known)).replace('-', ' ');
  const strength = `${low[0].toUpperCase()}${low.slice(1)}${low === high ? '' : ` to ${high}`}`;
  return relation === 'Wind direction unavailable'
    ? `${strength} wind, direction unavailable`
    : `${strength} ${relation.toLowerCase()}`;
}
/** The nearest of eight compass points to a bearing, in English. */
export function compassPoint(degrees: number): string {
  return [
    'North',
    'North-east',
    'East',
    'South-east',
    'South',
    'South-west',
    'West',
    'North-west',
  ][Math.round((((degrees % 360) + 360) % 360) / 45) % 8];
}
export function windFlowDirection(
  windFrom: number | null,
): { degrees: number; compass: string } | null {
  if (
    windFrom === null ||
    !Number.isFinite(windFrom) ||
    windFrom < 0 ||
    windFrom > 360
  )
    return null;
  const degrees = (windFrom + 180) % 360;
  return { degrees, compass: compassPoint(degrees) };
}
