import type { Activity } from './activity';
import { listed, t } from './i18n';
import type { IconName } from './icons';
import {
  distanceLabel,
  durationLabel,
  elevationLabel,
  speedLabel,
  temperatureLabel,
  withUnit,
} from './units';
import { distanceUnits, temperatureUnits } from './unit-preferences';

const elapsed = (ms: number) => t(durationLabel(ms / 1000));

/** What the activity view says of a recorded activity, in words. */
export function activitySummary(activity: Activity, locale: string) {
  const units = distanceUnits();
  const speed = (metersPerSecond: number) =>
    speedLabel(metersPerSecond, units, locale);
  const values: [IconName, string, string][] = [];
  const { hr, cadence, power, temperature } = activity.channels;
  const round = (n: number) => Math.round(n).toLocaleString(locale);
  if (hr)
    values.push([
      'heart',
      'Heart rate',
      t(`${withUnit(round(hr.average), 'bpm')}, max. ${round(hr.max)}`),
    ]);
  if (cadence)
    values.push([
      'cadence',
      'Cadence',
      withUnit(round(cadence.average), 'rpm'),
    ]);
  if (power)
    values.push([
      'power',
      'Power',
      t(`${withUnit(round(power.average), 'W')}, max. ${round(power.max)}`),
    ]);
  if (activity.channels.balance) {
    const left = Math.round(activity.channels.balance.average);
    values.push([
      'power',
      'Power balance',
      withUnit(`${left}/${100 - left}`, '%'),
    ]);
  }
  if (temperature)
    values.push([
      'thermometer',
      'Temperature',
      temperatureLabel(temperature.average, temperatureUnits(), locale),
    ]);
  if (activity.climb)
    values.push([
      'up',
      'Climb',
      elevationLabel(activity.climb.ascent, units, locale),
    ]);
  const highest = activity.peaks.find((p) => p.kind === 'altitude');
  if (highest)
    values.push([
      'summit',
      'Highest point',
      elevationLabel(highest.value, units, locale),
    ]);
  const start = new Date(activity.start),
    end = new Date(activity.end);
  const time = { hour: '2-digit', minute: '2-digit' } as const;
  const distance = distanceLabel(activity.distance, units, locale),
    whole = elapsed(activity.end - activity.start);
  return {
    name: activity.name || 'Recorded activity',
    when: listed([
      start.toLocaleDateString(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      `${start.toLocaleTimeString(locale, time)}–${end.toLocaleTimeString(locale, time)}`,
    ]),
    /** On the closed sheet's handle. */
    peek: `${distance} · ${whole}`,
    stats: [
      { label: 'Distance', value: distance },
      {
        label: 'Moving time',
        value: elapsed(activity.moving),
        note: t(`total ${whole}`),
      },
      {
        label: 'Average speed',
        value: speed(activity.averageSpeed),
        note: t(`max. ${speed(activity.maxSpeed)}`),
      },
    ] as { label: string; value: string; note?: string }[],
    values,
  };
}
