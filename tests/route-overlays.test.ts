import { expect, it } from 'vitest';
import { meters, type Coord } from '../src/core';
import { attentionRanges, attentionStretches } from '../src/attention';
import { sliceByRanges, sliceInOrder, type Range } from '../src/route-slices';
import { passRangesOf, splitByRepeat } from '../src/route-marks';
import { random } from './random';

// About 111.2 m per 0.001° along the equator.
const east = (n: number, offset = 0): Coord[] =>
  Array.from({ length: n + 1 }, (_, i) => [0, offset + i * 0.001]);
const length = (coords: Coord[]) =>
  coords.slice(1).reduce((sum, c, i) => sum + meters(coords[i], c), 0);

it('splits the track at range boundaries, in route order', () => {
  const track = [east(10)];
  const total = length(track[0]);
  const slices = sliceByRanges(track, [
    { from: 0, to: 300, kind: 'day' },
    { from: 300, to: 700, kind: 'twilight' },
    { from: 700, to: total, kind: 'night' },
  ]);
  expect(slices.map((s) => s.kind)).toEqual(['day', 'twilight', 'night']);
  expect(length(slices[0].coords)).toBeCloseTo(300, 3);
  expect(length(slices[1].coords)).toBeCloseTo(400, 3);
  expect(length(slices[2].coords)).toBeCloseTo(total - 700, 3);
  // Boundaries are interpolated inside edges, and slices meet there.
  expect(slices[0].coords.at(-1)).toEqual(slices[1].coords[0]);
  expect(slices[0].coords.at(-1)![1]).toBeCloseTo(300 / 111195, 6);
});

it('keeps one slice for contiguous ranges of the same kind', () => {
  const slices = sliceByRanges(
    [east(4)],
    [
      { from: 0, to: 100, kind: 'day' },
      { from: 100, to: 300, kind: 'day' },
    ],
  );
  expect(slices).toHaveLength(1);
  expect(length(slices[0].coords)).toBeCloseTo(300, 3);
});

it('never draws across a GPX segment gap', () => {
  // Two 556 m segments 500 m apart; the gap adds no distance.
  const first = east(5),
    second = east(5, 0.01);
  const total = length(first) + length(second);
  const slices = sliceByRanges(
    [first, second],
    [{ from: 0, to: total, kind: 'night' }],
  );
  expect(slices).toHaveLength(2);
  expect(slices[0].coords.at(-1)![1]).toBeCloseTo(0.005, 9);
  expect(slices[1].coords[0][1]).toBeCloseTo(0.01, 9);
});

it('returns nothing without ranges or geometry', () => {
  expect(sliceByRanges([east(3)], [])).toEqual([]);
  expect(sliceByRanges([], [{ from: 0, to: 1, kind: 'day' }])).toEqual([]);
});

it('cuts ranges in order as a walk over every edge does, on generated tracks', () => {
  let withRepeats = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const rnd = random(seed);
    // One to three segments: turns, repeated points and out-and-back spurs.
    const segments: Coord[][] = Array.from(
      { length: 1 + Math.floor(rnd() * 3) },
      () => {
        const points: Coord[] = [[rnd() * 0.01, rnd() * 0.01]];
        for (let n = 0; n < 20 + rnd() * 200; n++) {
          const [lat, lon] = points.at(-1)!;
          const kind = rnd();
          if (kind < 0.05) points.push([lat, lon]);
          else if (kind < 0.1 && points.length > 10)
            points.push(...points.slice(-10, -1).reverse());
          else points.push([lat + (rnd() - 0.5) * 0.002, lon + rnd() * 0.002]);
        }
        return points;
      },
    );
    const total = segments.reduce((sum, s) => sum + length(s), 0);
    const repeated = passRangesOf(segments);
    if (repeated.length) withRepeats++;
    const cuts = [rnd() * total, rnd() * total].sort((a, b) => a - b);
    for (const [from, to] of [
      [0, total],
      [0, cuts[0]],
      [cuts[0], total],
      cuts,
    ]) {
      // Each pass a kind of its own, so touching pieces stay apart.
      const ranges = splitByRepeat([{ from, to, kind: 'one' }], repeated).map(
        (r): Range => ({
          from: r.from,
          to: r.to,
          kind: r.repeated ? 'both' : 'one',
        }),
      );
      const walked = sliceByRanges(segments, ranges);
      const cut = sliceInOrder(segments, ranges);
      expect(
        cut.map((p) => [p.kind, p.coords.length]),
        `seed ${seed}`,
      ).toEqual(walked.map((p) => [p.kind, p.coords.length]));
      // One check for each cut: as many as there are points take seconds.
      let apart = 0;
      cut.forEach((piece, i) =>
        piece.coords.forEach(([lat, lon], k) => {
          const [wlat, wlon] = walked[i].coords[k];
          apart = Math.max(apart, Math.abs(lat - wlat), Math.abs(lon - wlon));
        }),
      );
      expect(apart, `seed ${seed}`).toBeLessThan(1e-9);
    }
  }
  // Most cases cut around stretches travelled both ways.
  expect(withRepeats).toBeGreaterThan(150);
});

it('draws the same Attention stretches, and as many, however a road used both ways is drawn (#467)', () => {
  // 6 km east and back, the return 25 m north from 2 to 4 km.
  const out = east(54);
  const back = east(54)
    .reverse()
    .map(([, lon]): Coord => [lon > 0.018 && lon < 0.036 ? 0.000225 : 0, lon]);
  const segments = [[...out, ...back.slice(1)]];
  const total = length(segments[0]);
  // Edges that cross the pieces a drawing cuts: a climb from the same road
  // into the divided one, unpaved road over the turn, the dark from the
  // divided return onto the same road.
  const stretches = attentionStretches({
    grade: [
      { from: 1500, to: 2500, kind: 'steep-up' },
      { from: total - 2500, to: total - 1500, kind: 'steep-down' },
    ],
    surface: [{ from: 5800, to: 6200, kind: 'unpaved' }],
    daylight: [{ from: 9000, to: total, kind: 'night' }],
  });
  const ranges = attentionRanges(stretches, total);
  /** The stretches of each kind back from the pieces a drawing sends to the map. */
  const drawn = (passes: Range[]) => {
    const found: Record<string, { from: number; to: number }[]> = {};
    let at = 0;
    for (const piece of sliceByRanges(
      segments,
      splitByRepeat(ranges, passes),
    )) {
      const from = at;
      at += length(piece.coords);
      const list = (found[piece.kind] ??= []);
      const last = list.at(-1);
      if (last && Math.abs(last.to - from) < 1e-6) last.to = at;
      else list.push({ from, to: at });
    }
    return Object.fromEntries(
      Object.entries(found)
        .filter(([kind]) => kind !== 'road')
        .map(([kind, list]) => [
          kind,
          list.map((r) => [Math.round(r.from), Math.round(r.to)]),
        ]),
    );
  };
  // The legend's events, as the map draws them along the route.
  const expected: Record<string, number[][]> = {};
  for (const r of ranges)
    if (r.kind !== 'road')
      (expected[r.kind] ??= []).push([Math.round(r.from), Math.round(r.to)]);
  const after = drawn(passRangesOf(segments));
  // The drawing cuts the stretches into more pieces, never into more stretches.
  expect(
    sliceByRanges(segments, splitByRepeat(ranges, passRangesOf(segments)))
      .length,
  ).toBeGreaterThan(Object.values(after).flat().length);
  // The night cut around the climb that shows over it.
  expect(expected).toEqual({
    steep: [
      [1500, 2500],
      [9515, 10515],
    ],
    unpaved: [[5800, 6200]],
    night: [
      [9000, 9515],
      [10515, 12015],
    ],
  });
  expect(after).toEqual(expected);
  const count = (found: Record<string, unknown[]>) =>
    Object.values(found).reduce((n, list) => n + list.length, 0);
  expect(count(after)).toBe(5);
});
