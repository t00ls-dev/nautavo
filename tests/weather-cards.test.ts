import { afterEach, expect, it } from 'vitest';
import type { Route } from '../src/core';
import type { WeatherHour, WeatherPoint } from '../src/weather';
import { weatherCards } from '../src/weather-cards';
import { rememberDistanceUnits } from '../src/unit-preferences';

const DEPARTURE = Date.UTC(2026, 10, 8, 10);
const HOUR = 3600000;
const route: Route = {
  segments: [
    [
      [0, 0],
      [0, 1],
    ],
  ],
  distance: 111195,
  duration: null,
  provider: 'GPX',
  steps: [],
};
/** The cards of points an hour apart on a road east, with these winds. */
function cards(
  winds: { speed: number | null; from?: number | null; gusts?: number }[],
) {
  const points: WeatherPoint[] = winds.map((_, i) => ({
    coord: [0, i / 10],
    distance: i * 11000,
    bearing: 90,
  }));
  const hours = winds.map(({ speed, from = 90, gusts = 10 }, i) => [
    {
      time: DEPARTURE + i * HOUR,
      temperature: 20,
      probability: 0,
      precipitation: 0,
      code: 0,
      wind: speed,
      windDirection: from,
      gusts,
      visibility: 20000,
      uv: 0,
    } satisfies WeatherHour,
  ]);
  return weatherCards(
    {
      route,
      points,
      passage: winds.map((_, i) => DEPARTURE + i * HOUR),
      departure: DEPARTURE,
      forecast: {
        hours,
        start: DEPARTURE,
        end: DEPARTURE + HOUR * hours.length,
      },
    },
    'en-US',
  ).cards;
}
afterEach(() => localStorage.clear());

it('takes the strength of the forecast speed, whatever the units and the rounding', () => {
  for (const [speed, strength, kmh, mph] of [
    [0.9, 'calm', '0.9', '0.6'],
    [1, 'light', '1', '0.6'],
    [19.6, 'light', '19.6', '12.2'],
    [19.9, 'light', '19.9', '12.4'],
    [20, 'moderate', '20', '12.4'],
    [38.9, 'moderate', '38.9', '24.2'],
    [39, 'strong', '39', '24.2'],
    [61.9, 'strong', '61.9', '38.5'],
    [62, 'very-strong', '62', '38.5'],
  ] as const)
    for (const [units, shown] of [
      ['metric', kmh],
      ['imperial', mph],
    ] as const) {
      rememberDistanceUnits(units);
      const [{ mark, printed }] = cards([{ speed }]);
      expect(mark.speed, `${speed} ${units}`).toBe(shown);
      expect(mark.strength).toBe(strength);
      expect(printed.strength).toBe(strength);
    }
});

it('names every strength of a grouped card and marks one of its samples', () => {
  rememberDistanceUnits('metric');
  const [card, ...others] = cards([
    { speed: 15 },
    { speed: 19 },
    { speed: 22 },
  ]);
  expect(others).toEqual([]);
  expect(card.wind).toEqual({
    words: 'Light to moderate headwind',
    speed: '15–22\u00a0km/h',
  });
  const line = 'Light to moderate headwind · 15–22\u00a0km/h';
  expect(card.printed.wind).toBe(line);
  expect(card.label).toContain(line);
  // The sample in the middle: its speed, arrow, strength and words.
  expect(card.mark).toMatchObject({
    speed: '19',
    strength: 'light',
    flow: 270,
  });
  expect(card.mark.label).toContain('· Light headwind · Wind toward West');
});

it('keeps a light wind apart from its strong gusts', () => {
  const [card] = cards([{ speed: 12, from: 0, gusts: 65 }]);
  expect(card.wind.words).toBe('Light crosswind');
  expect(card.mark.strength).toBe('light');
  expect(card.badge).toBe('Strong wind gusts');
  expect(card.severity).toBe(2);
});

it('keeps grouped thousands whole in a range of distances', () => {
  const points: WeatherPoint[] = [1_200_000, 1_250_000].map((distance, i) => ({
    coord: [0, i / 10],
    distance,
    bearing: 90,
  }));
  const hour = {
    time: DEPARTURE,
    temperature: 20,
    probability: 0,
    precipitation: 0,
    code: 0,
    wind: 5,
    windDirection: 90,
    gusts: 10,
    visibility: 20000,
    uv: 0,
  } satisfies WeatherHour;
  const input = {
    route,
    points,
    passage: [DEPARTURE, DEPARTURE],
    departure: DEPARTURE,
    forecast: {
      hours: [[hour], [hour]],
      start: DEPARTURE,
      end: DEPARTURE + HOUR,
    },
  };
  rememberDistanceUnits('metric');
  for (const [locale, space] of [
    ['fr-FR', '\u202f'],
    ['ru-RU', '\u00a0'],
  ] as const)
    expect(weatherCards(input, locale).cards[0].printed.place).toBe(
      `1${space}200–1${space}250\u00a0km`,
    );
});
