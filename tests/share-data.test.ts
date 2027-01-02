import { describe, expect, it } from 'vitest';
import type { Climb } from '../src/climbs';
import { meters, type Coord } from '../src/core';
import {
  colorHalfWindow,
  labelSpot,
  linePoints,
  distanceAverage,
  MAP_MARK,
  mapMarks,
  shareClimbs,
  stripIndices,
  hideEnds,
  HIDDEN_ENDS,
  weatherSummary,
  type ShareWeather,
} from '../src/share-data';
import { frameView } from '../src/track-frame';

const HOUR = 3_600_000;
const sample = (
  hour: number,
  temperature: number | null,
  extra: Partial<ShareWeather> = {},
): ShareWeather => ({
  time: hour * HOUR,
  distance: hour * 20_000,
  temperature,
  icon: 'weather-sun',
  relation: 'Crosswind',
  wind: 10,
  rain: false,
  ...extra,
});
const celsius = (c: number) => `${c}\u00a0°C`;
const clock = (time: number) => `${time / HOUR}:00`;

describe('share image data (#45)', () => {
  it('keeps grouped thousands whole in a temperature range', () => {
    for (const space of ['\u202f', '\u00a0']) {
      const label = (value: number) => `1${space}${value}\u00a0°C`;
      expect(
        weatherSummary([sample(7, 200), sample(9, 250)], label, clock)[0],
      ).toBe(`1${space}200–1${space}250\u00a0°C`);
    }
  });

  it('keeps the first and last weather samples and spreads the rest in time', () => {
    expect(stripIndices([0, 1, 2])).toEqual([0, 1, 2]);
    const times = [0, 1, 2, 3, 4, 5, 6, 9].map((h) => h * HOUR);
    expect(stripIndices(times)).toEqual([0, 3, 6, 7]);
  });

  it('sums up the weather: range, rain and the first strong headwind', () => {
    expect(weatherSummary([], celsius, clock)).toEqual([]);
    expect(
      weatherSummary([sample(7, 18), sample(9, 27)], celsius, clock),
    ).toEqual(['18–27 °C', 'no rain expected']);
    expect(
      weatherSummary(
        [
          sample(7, 20),
          sample(8, 20, { relation: 'Headwind', wind: 10 }),
          sample(9, 20, { rain: true }),
          sample(11, 20, { relation: 'Headwind', wind: 22 }),
        ],
        celsius,
        clock,
      ),
    ).toEqual(['20 °C', 'rain possible around 9:00', 'headwind around 11:00']);
  });

  it('labels the hardest climbs in route order', () => {
    const climb = (start: number, score: number) =>
      ({ start, end: start + 1000, score }) as Climb;
    const picked = shareClimbs([
      climb(0, 5),
      climb(5000, 30),
      climb(9000, 25),
      climb(12000, 20),
    ]);
    expect(picked.map((c) => c.start)).toEqual([5000, 9000]);
  });

  describe('hidden ends (#438)', () => {
    /** The closest any shown point comes to `place`, meters. */
    const closest = (pieces: Coord[][], place: Coord) =>
      Math.min(Infinity, ...pieces.flat().map((c) => meters(c, place)));
    // About 111 m per thousandth of a degree of latitude.
    const line: Coord[] = Array.from({ length: 31 }, (_, i) => [i * 0.001, 0]);

    it('hides the area around each end of a dense track', () => {
      const shown = hideEnds([line]);
      expect(shown).toHaveLength(1);
      expect(shown[0][0][0]).toBeCloseTo(0.005, 3);
      expect(shown[0].at(-1)![0]).toBeCloseTo(0.025, 3);
      expect(closest(shown, line[0])).toBeGreaterThan(HIDDEN_ENDS);
      expect(closest(shown, line.at(-1)!)).toBeGreaterThan(HIDDEN_ENDS);
    });

    it('shows no line at all for a short route, never the whole one', () => {
      expect(hideEnds([line.slice(0, 8)])).toEqual([]);
      expect(
        hideEnds([
          [
            [0, 0],
            [0.004, 0],
          ],
        ]),
      ).toEqual([]);
    });

    it('keeps a sparse track out of the areas between its far-apart points', () => {
      // Two points 2.2 km apart: the middle stays, the ends' areas do not.
      const shown = hideEnds([
        [
          [0, 0],
          [0.02, 0],
        ],
      ]);
      expect(shown.flat().length).toBeGreaterThan(1);
      expect(closest(shown, [0, 0])).toBeGreaterThan(HIDDEN_ENDS);
      expect(closest(shown, [0.02, 0])).toBeGreaterThan(HIDDEN_ENDS);
      // A long edge passing the start again is cut around it too.
      const passing = hideEnds([
        [
          [0, 0],
          [0.02, 0],
          [0.02, 0.02],
          [-0.02, 0.0001],
        ],
      ]);
      expect(closest(passing, [0, 0])).toBeGreaterThan(HIDDEN_ENDS);
      expect(closest(passing, [-0.02, 0.0001])).toBeGreaterThan(HIDDEN_ENDS);
    });

    it('hides a loop where it comes back near its start, not just 500 m of line', () => {
      // A loop from home that passes 200 m from it halfway, then returns.
      const loop: Coord[] = [
        ...Array.from({ length: 21 }, (_, i): Coord => [i * 0.001, 0]),
        ...Array.from({ length: 21 }, (_, i): Coord => [0.02, i * 0.001]),
        ...Array.from({ length: 19 }, (_, i): Coord => [
          0.019 - i * 0.001,
          0.02 - i * 0.001,
        ]),
        ...Array.from({ length: 21 }, (_, i): Coord => [
          0.0018,
          0.002 + i * 0.001,
        ]),
        ...Array.from({ length: 21 }, (_, i): Coord => [
          0.0018 - i * 0.00009,
          0.022 - i * 0.0011,
        ]),
      ];
      loop.push([0, 0]);
      const shown = hideEnds([loop]);
      expect(shown.length).toBeGreaterThan(1);
      expect(closest(shown, [0, 0])).toBeGreaterThan(HIDDEN_ENDS);
    });

    it('keeps the segments of a track apart', () => {
      const shown = hideEnds([line.slice(0, 16), line.slice(16)]);
      expect(shown).toHaveLength(2);
    });
  });

  it('frames a track of 200,000 points (#450)', () => {
    const track = Array.from({ length: 200_000 }, (_, i): Coord => [
      Math.sin(i / 1000),
      i / 100_000,
    ]);
    const view = frameView(track, 400, 400, { top: 20, side: 20, bottom: 20 });
    expect(view.lon).toBeCloseTo(1, 1);
    expect(Number.isFinite(view.zoom)).toBe(true);
  });

  it('frames a track in the free part of the map', () => {
    const view = frameView(
      [
        [-1, -1],
        [1, 1],
      ],
      400,
      400,
      { top: 100, side: 20, bottom: 20 },
    );
    expect(view.lon).toBeCloseTo(0, 6);
    // The larger top padding moves the track down: the center is north of it.
    expect(view.lat).toBeGreaterThan(0);
    expect(view.zoom).toBeGreaterThan(4);
    expect(view.zoom).toBeLessThan(8);
  });
});

describe('mapMarks', () => {
  const apart = MAP_MARK.end * 2 + MAP_MARK.gap;
  it('marks the start and the destination, with the stops between them', () => {
    expect(
      mapMarks([
        [0, 0],
        [100, 0],
        [200, 0],
        [300, 0],
      ]),
    ).toEqual({
      start: [0, 0],
      end: [300, 0],
      stops: [
        [100, 0],
        [200, 0],
      ],
    });
  });
  it("gives a loop's ends one marker, the start's", () => {
    expect(
      mapMarks([
        [0, 0],
        [200, 0],
        [apart - 1, 0],
      ]),
    ).toEqual({ start: [0, 0], end: null, stops: [[200, 0]] });
    expect(mapMarks([[0, 0]])).toEqual({ start: [0, 0], end: null, stops: [] });
    expect(
      mapMarks([
        [0, 0],
        [apart, 0],
      ])?.end,
    ).toEqual([apart, 0]);
  });
  it('leaves out a stop that would cover a mark already placed', () => {
    const near = MAP_MARK.stop * 2 + MAP_MARK.gap;
    const marks = mapMarks([
      [0, 0],
      [MAP_MARK.end + MAP_MARK.stop, 0], // on the start
      [200, 0],
      [200 + near - 1, 0], // on the stop before it
      [200 + near, 0], // just clear of it
      [400 - MAP_MARK.end, 5], // on the destination
      [400, 0],
    ]);
    expect(marks?.stops).toEqual([
      [200, 0],
      [200 + near, 0],
    ]);
    // No two marks overlap.
    const all = [
      { at: marks!.start, r: MAP_MARK.end },
      { at: marks!.end!, r: MAP_MARK.end },
      ...marks!.stops.map((at) => ({ at, r: MAP_MARK.stop })),
    ];
    for (const a of all)
      for (const b of all)
        if (a !== b)
          expect(
            Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]),
          ).toBeGreaterThanOrEqual(a.r + b.r);
  });
  it('draws nothing without points', () => {
    expect(mapMarks([])).toBeNull();
  });
});

describe('distanceAverage', () => {
  it('averages the readings within half the window before and after', () => {
    expect(distanceAverage([0, 10, 20, 30, 40], [1, 3, 5, 7, 9], 10)).toEqual([
      2, 3, 5, 7, 8,
    ]);
  });
  it('skips points without a reading and leaves null where none is near', () => {
    expect(
      distanceAverage([0, 10, 100, 110], [4, null, null, null], 15),
    ).toEqual([4, 4, null, null]);
  });
  it('turns a speed that crosses a zone limit back and forth into one stretch', () => {
    const distances = Array.from({ length: 100 }, (_, i) => i * 10);
    const noisy = distances.map((_, i) => (i % 2 ? 33 : 29));
    const zone = (v: number | null) => (v !== null && v >= 30 ? 1 : 0);
    const changes = (series: (number | null)[]) =>
      series.filter((v, i) => i && zone(v) !== zone(series[i - 1])).length;
    expect(changes(noisy)).toBe(99);
    expect(changes(distanceAverage(distances, noisy, 50))).toBe(0);
  });
});

describe('colorHalfWindow', () => {
  it('grows with the track, a thirtieth of its larger side or so', () => {
    // About 11.1 km north to south.
    const half = colorHalfWindow([
      [0, 0],
      [0.1, 0.01],
    ]);
    expect(half).toBeGreaterThan(550);
    expect(half).toBeLessThan(650);
    expect(colorHalfWindow([[0, 0]])).toBe(0);
  });
});

describe('labelSpot', () => {
  const box = { x: 0, y: 0, w: 1000, h: 1000 };
  const size = { w: 200, h: 40 };
  const spot = (track: [number, number][][], taken = [] as (typeof box)[]) =>
    labelSpot([500, 500], size, box, taken, linePoints(track, 6), 8, 20);
  it('puts the label right above its point when nothing is there', () => {
    expect(spot([])).toEqual({ x: 400, y: 440, side: [0, -1] });
  });
  it('takes the side clear of a road through the point', () => {
    // A road going up and down through the point: the label goes right.
    expect(
      spot([
        [
          [500, 0],
          [500, 1000],
        ],
      ]),
    ).toEqual({ x: 520, y: 480, side: [1, 0] });
  });
  it('keeps the preferred side over a road that only grazes it', () => {
    // A road crossing the label's corner, under 25 px of it.
    expect(
      spot([
        [
          [380, 470],
          [400, 450],
        ],
      ]),
    ).toEqual({ x: 400, y: 440, side: [0, -1] });
  });
  it('takes the side covering the least road when all cover some', () => {
    const cross: [number, number][][] = [
      [
        [0, 500],
        [1000, 500],
      ],
      [
        [500, 0],
        [500, 1000],
      ],
    ];
    // Beside the point the label would lie along the horizontal road;
    // above, it only crosses the vertical one.
    expect(spot(cross)?.side).toEqual([0, -1]);
  });
  it('keeps clear of the areas taken and inside the box, else gives up', () => {
    expect(spot([], [{ x: 0, y: 0, w: 1000, h: 490 }])).toEqual({
      x: 400,
      y: 520,
      side: [0, 1],
    });
    expect(
      labelSpot(
        [500, 500],
        size,
        { x: 0, y: 0, w: 100, h: 100 },
        [],
        [],
        8,
        20,
      ),
    ).toBeNull();
  });
});
