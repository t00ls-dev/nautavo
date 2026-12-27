import { describe, expect, it } from 'vitest';
import type { Coord } from '../src/core';
import { SKETCH_SIZE } from '../src/route-sketch';
import { random } from './random';
import { apart, distance, draw, lineOf, type Place } from './sketch-lines';

// The small drawing of a saved route's line (#465), against the geometry it
// is made from.

const spiral = (points: number, laps: number, wide = 0.05): Coord[] =>
  Array.from({ length: points }, (_, i) => {
    const t = i / (points - 1),
      turn = 2 * Math.PI * laps * t;
    return [
      -22.9 + wide * (0.4 + 0.6 * t) * Math.sin(turn),
      -43.2 + 1.7 * wide * (0.4 + 0.6 * t) * Math.cos(turn),
    ];
  }); /** A road with two corners. */
const CORNERS: Coord[] = [
  [0, 0],
  [0, 1],
  [1, 1],
  [1, 2],
];
/** A straight road of the points `at` gives, each with a way out and back. */
const spurs = (at: (i: number) => Coord, [north, east]: Coord): Coord[] =>
  Array.from({ length: 31 }, (_, i) => at(i)).flatMap(([lat, lon]) => [
    [lat, lon],
    [lat + north, lon + east],
    [lat, lon],
  ]);

describe('the drawing of a saved route', () => {
  for (const [what, track] of [
    ['a spiral', [spiral(4000, 3)]],
    ['a road far north', [spiral(500, 1).map(([a, b]): Coord => [a + 90, b])]],
    [
      'two segments',
      [spiral(300, 1), spiral(300, 1).map(([a, b]): Coord => [a, b + 0.4])],
    ],
    // Each bend under 2 px tall in the drawing.
    [
      'a road of sharp bends',
      [Array.from({ length: 90 }, (_, i): Coord => [(i % 2) * 0.04, i / 90])],
    ],
    // What is left out, as drawn already, ends far from where it began.
    [
      'a road taken out, back and then left',
      [[...CORNERS, ...[...CORNERS].reverse(), [-1, 0], [-1, 2]]],
    ],
    [
      'laps and a way out from the far side',
      [
        [
          ...Array.from({ length: 1050 }, (_, i): Coord => [
            Math.sin((Math.PI * i) / 150),
            2 * Math.cos((Math.PI * i) / 150),
          ]),
          [-2, -2],
          [-2, 2],
        ],
      ],
    ],
    // Straight out and back, a little over a pixel, by the same way.
    ['spurs to the east', [spurs((i) => [i / 30, 0], [0, 0.033])]],
    ['spurs to the north', [spurs((i) => [80, i / 30], [0.0056, 0])]],
    ['100,000 points', [spiral(100_000, 5)]],
  ] as [string, Coord[][]][])
    it(`keeps the shape of ${what}, to a pixel`, () => {
      // A long track is compared by some of its points, and its ends.
      const some = track.map((segment) => {
        const every = Math.ceil(segment.length / 4000);
        return segment.filter(
          (_, i) => !(i % every) || i === segment.length - 1,
        );
      });
      const { missing, added } = apart(draw(track), some);
      expect(missing).toBeLessThan(1);
      expect(added).toBeLessThan(1);
    });

  it('keeps the proportion a map has: as wide as tall only when the ground is', () => {
    const box = (lat: number, tall: number) => {
      const places = lineOf(
        draw([
          [
            [lat, 10],
            [lat, 11],
            [lat + tall, 11],
          ],
        ]),
      ).flat();
      const [xs, ys] = [0, 1].map((axis) => places.map((p) => p[axis]));
      return (
        (Math.max(...xs) - Math.min(...xs)) /
        (Math.max(...ys) - Math.min(...ys))
      );
    };
    expect(box(0, 1)).toBeCloseTo(1, 1);
    // At 60° a degree of longitude is half one of latitude.
    expect(box(60, 0.5)).toBeCloseTo(1, 1);
  });

  it('has north up and east on the right', () => {
    const [[from, to]] = lineOf(
      draw([
        [
          [10, 10],
          [11, 11],
        ],
      ]),
    );
    expect(to[0]).toBeGreaterThan(from[0]);
    expect(to[1]).toBeLessThan(from[1]);
  });

  it('never joins two segments, and closes a loop', () => {
    const west: Coord[] = [
        [0, 0],
        [1, 0],
      ],
      east: Coord[] = [
        [0, 1],
        [1, 1],
      ];
    const apartLines = lineOf(draw([west, east]));
    expect(apartLines).toHaveLength(2);
    // The middle, where a line between them would go.
    const middle: Place = [SKETCH_SIZE / 2, SKETCH_SIZE / 2];
    expect(distance(middle, apartLines)).toBeGreaterThan(15);

    const loop = [...west, ...[...east].reverse(), west[0]];
    const [closed] = lineOf(draw([loop]));
    expect(closed.at(-1)).toEqual(closed[0]);
    // Each side is there, the last one too.
    expect(apart(draw([loop]), [loop]).missing).toBeLessThan(1);
    expect(distance([SKETCH_SIZE / 2, SKETCH_SIZE - 5], [closed])).toBeLessThan(
      1,
    );
  });

  it('draws a straight, a very short and a single-place track inside its box', () => {
    const inside = (segments: Coord[][]) => {
      const places = lineOf(draw(segments)).flat();
      expect(places.length).toBeGreaterThan(0);
      for (const place of places.flat()) {
        expect(place).toBeGreaterThanOrEqual(4.9);
        expect(place).toBeLessThanOrEqual(SKETCH_SIZE - 4.9);
      }
      return places;
    };
    const straight = inside([
      [
        [5, 5],
        [5, 6],
      ],
    ]);
    expect(new Set(straight.map((p) => p[1]))).toEqual(
      new Set([SKETCH_SIZE / 2]),
    );
    // Ten metres: seen as short, not filling the box.
    const short = inside([
      [
        [5, 5],
        [5, 5.0001],
      ],
    ]);
    expect(Math.abs(short.at(-1)![0] - short[0][0])).toBeLessThan(12);
    for (const place of [
      [[5, 5]],
      [
        [5, 5],
        [5, 5],
      ],
    ] as Coord[][])
      expect(draw([place])).toBe(
        `M${SKETCH_SIZE / 2}.0 ${SKETCH_SIZE / 2}.0h0`,
      );
  });

  it('draws nothing without geometry', () => {
    expect(draw([])).toBe('');
    expect(draw([[]])).toBe('');
  });

  it('draws a track over the antimeridian as the same one elsewhere', () => {
    const track = [spiral(500, 2), spiral(500, 1).slice(0, 200)];
    const moved = (by: number) =>
      track.map((segment) =>
        segment.map(([lat, lon]): Coord => {
          const to = lon + by;
          return [lat, to > 180 ? to - 360 : to];
        }),
      );
    const over = moved(43.2 + 180);
    const lons = over.flat().map(([, lon]) => lon);
    expect(Math.max(...lons)).toBeGreaterThan(179);
    expect(Math.min(...lons)).toBeLessThan(-179);
    const [here, there] = [track, over].map((it) => lineOf(draw(it)));
    expect(there).toHaveLength(here.length);
    for (const place of there.flat())
      expect(distance(place, here)).toBeLessThan(0.2);
  });

  it('stays short however many points, laps or turns there are', () => {
    const next = random(1);
    const jitter = () => (next() - 0.5) * 0.004;
    const laps = spiral(100_000, 80).map(([lat, lon]): Coord => [
      lat + jitter(),
      lon + jitter(),
    ]);
    const scribble = Array.from({ length: 100_000 }, (): Coord => [
      next(),
      next(),
    ]);
    // Each stretch drawn enters a new place, and there are so many of them.
    for (const track of [laps, scribble])
      expect(draw([track]).length).toBeLessThan(150_000);
    // Laps of one road are one line, nearly.
    const lap = Array.from({ length: 999 }, (_, i): Coord => [
      Math.sin((2 * Math.PI * i) / 999),
      Math.cos((2 * Math.PI * i) / 999),
    ]);
    const laps50 = Array.from({ length: 50 }, () => lap).flat();
    expect(draw([laps50]).length).toBeLessThan(3 * draw([lap]).length);
  });

  it('pauses often in a long track, and in one that goes over the box each time', () => {
    const next = random(2);
    const scribble = Array.from({ length: 5000 }, (): Coord => [
      next(),
      next(),
    ]);
    for (const [track, least] of [
      [spiral(100_000, 5), 90],
      // Few points, each a long way from the one before.
      [scribble, 300],
    ] as const) {
      let pauses = 0;
      draw([track], () => pauses++);
      expect(pauses).toBeGreaterThan(least);
    }
  });

  it('only reads the geometry', () => {
    const track = [spiral(100, 1), spiral(100, 2)];
    const before = structuredClone(track);
    for (const segment of track) {
      for (const point of segment) Object.freeze(point);
      Object.freeze(segment);
    }
    Object.freeze(track);
    draw(track);
    expect(track).toEqual(before);
  });
});
