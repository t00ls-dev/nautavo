import { describe, expect, it } from 'vitest';
import {
  clusterOf,
  compareSeverity,
  type ForecastRank,
} from '../src/weather-clusters';

const item = (extra: Partial<ForecastRank> = {}): ForecastRank => ({
  severity: 0,
  condition: 'weather-sun',
  headwind: false,
  wind: 10,
  point: false,
  ...extra,
});

describe('compareSeverity', () => {
  it('ranks alerts, condition, the band of the wind, headwind, then speed', () => {
    const sun = item(),
      storm = item({ condition: 'weather-thunderstorm' }),
      alert = item({ severity: 1 }),
      head = item({ headwind: true, wind: 5 }),
      strong = item({ wind: 39 }),
      moderate = item({ headwind: true, wind: 38.9 }),
      light = item({ wind: 19.9 }),
      calm = item({ wind: 0.9 }),
      unknown = item({ wind: null });
    expect(compareSeverity(alert, storm)).toBeGreaterThan(0);
    expect(compareSeverity(storm, strong)).toBeGreaterThan(0);
    // A stronger band wins over a headwind; in one band the headwind does.
    expect(compareSeverity(strong, moderate)).toBeGreaterThan(0);
    expect(compareSeverity(moderate, light)).toBeGreaterThan(0);
    expect(compareSeverity(head, light)).toBeGreaterThan(0);
    expect(compareSeverity(light, sun)).toBeGreaterThan(0);
    expect(compareSeverity(sun, calm)).toBeGreaterThan(0);
    expect(compareSeverity(calm, unknown)).toBeGreaterThan(0);
    expect(compareSeverity(sun, sun)).toBe(0);
  });
});

describe('clusterOf', () => {
  it('says whether a hidden sample is worse, and counts the alerts', () => {
    const items = [
      item({ point: true }),
      item({ condition: 'weather-rain' }),
      item({ severity: 1, condition: 'weather-rain' }),
      item({ severity: 3, condition: 'weather-thunderstorm' }),
    ];
    expect(clusterOf(items, [3, 0, 2])).toEqual({
      noneWorse: true,
      alerts: 2,
      hiddenAlerts: 1,
    });
    expect(clusterOf(items, [0, 1])).toEqual({
      noneWorse: false,
      alerts: 0,
      hiddenAlerts: 0,
    });
  });
});
