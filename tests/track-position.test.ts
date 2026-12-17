import { describe, expect, it } from 'vitest';
import type { Coord } from '../src/core';
import {
  headingGap,
  indexTrack,
  locateOnTrack,
  passesNear,
  pointAtDistance,
  trackSlice,
} from '../src/track-position';
import { random } from './random';

// About 111.2 m per 0.001° of latitude; along the equator also per 0.001° of longitude.
const M = 111.195;
const east = (n: number, step = 0.001): Coord[] =>
  Array.from({ length: n + 1 }, (_, i) => [0, i * step]);

describe('locate a position on the track', () => {
  const straight = indexTrack([east(10)]); // about 1.1 km along the equator

  it('projects onto the edge, not only the nearest vertex', () => {
    const p = locateOnTrack(straight, [0.001, 0.0045])!;
    expect(p.distance).toBeCloseTo(4.5 * M, 0);
    expect(p.remaining).toBeCloseTo(5.5 * M, 0);
    expect(p.offTrack).toBeCloseTo(M, 0);
    expect(p.bearing).toBeCloseTo(90, 5);
    expect(p.coord[0]).toBeCloseTo(0, 9);
    expect(p.coord[1]).toBeCloseTo(0.0045, 9);
    expect(p.segment).toBe(0);
  });

  it('clamps positions beyond the ends to the start and the destination', () => {
    expect(locateOnTrack(straight, [0, -0.002])).toMatchObject({
      distance: 0,
      coord: [0, 0],
    });
    const after = locateOnTrack(straight, [0, 0.013])!;
    expect(after.remaining).toBe(0);
    expect(after.offTrack).toBeCloseTo(3 * M, 0);
  });

  it('returns null for an empty track', () => {
    expect(locateOnTrack(indexTrack([]), [0, 0])).toBeNull();
    expect(locateOnTrack(indexTrack([[[0, 0]]]), [0, 0])).toBeNull();
  });
});

describe('repeated passes', () => {
  // Out and back along the same road: 1 km east, then 1 km west.
  const out = east(10);
  const back = out.slice(0, -1).reverse();
  const outAndBack = indexTrack([[...out, ...back]]);
  const total = 20 * M;

  it('without progress, picks the first of equally close passes', () => {
    const p = locateOnTrack(outAndBack, [0, 0.003])!;
    expect(p.distance).toBeCloseTo(3 * M, 0);
    expect(p.bearing).toBeCloseTo(90, 5);
  });

  it('with progress past the turn, picks the return pass', () => {
    const p = locateOnTrack(outAndBack, [0, 0.003], { progress: 12 * M })!;
    expect(p.distance).toBeCloseTo(17 * M, 0);
    expect(p.remaining).toBeCloseTo(total - 17 * M, 0);
    expect(p.bearing).toBeCloseTo(270, 5);
  });

  it('tolerates GPS jitter slightly behind the progress', () => {
    const p = locateOnTrack(outAndBack, [0, 0.0029], {
      progress: 3 * M,
      backtrack: 50,
    })!;
    expect(p.distance).toBeCloseTo(2.9 * M, 0);
  });

  it('with progress, takes the position, not the vertex just behind it', () => {
    // 20 m past the vertex at 0.003: the edge that ends there is within the
    // pass slack too, but the position is on the next one.
    const p = locateOnTrack(outAndBack, [0, 0.00318], { progress: 3 * M })!;
    expect(p.distance).toBeCloseTo(3.18 * M, 0);
  });

  it('keeps the closest pass when the one ahead is much farther', () => {
    // A loop: east 1 km, north 1 km, west 1 km, back south to the start.
    const loop = indexTrack([
      [
        ...east(10),
        ...Array.from({ length: 10 }, (_, i): Coord => [(i + 1) * 0.001, 0.01]),
        ...Array.from({ length: 10 }, (_, i): Coord => [
          0.01,
          0.01 - (i + 1) * 0.001,
        ]),
        ...Array.from({ length: 10 }, (_, i): Coord => [
          0.01 - (i + 1) * 0.001,
          0,
        ]),
      ],
    ]);
    // Near the first edge; progress already on the north side of the loop.
    const p = locateOnTrack(loop, [0.0002, 0.005], { progress: 25 * M })!;
    expect(p.distance).toBeCloseTo(5 * M, 0);
    expect(p.offTrack).toBeLessThan(30);
  });
});

describe('passes near a position (#191)', () => {
  const out = east(10);
  const outAndBack = indexTrack([[...out, ...out.slice(0, -1).reverse()]]);

  it('finds both passes of an out-and-back road, with their directions', () => {
    const passes = passesNear(outAndBack, [0, 0.005], 30);
    expect(passes.map((p) => Math.round(p.at))).toEqual(
      [5 * M, 15 * M].map(Math.round),
    );
    expect(passes[0].bearing).toBeCloseTo(90, 5);
    expect(passes[1].bearing).toBeCloseTo(270, 5);
  });

  it('finds one pass on a road used once', () => {
    const passes = passesNear(indexTrack([east(10)]), [0.0001, 0.005], 30);
    expect(passes).toHaveLength(1);
    expect(passes[0].at).toBeCloseTo(5 * M, 0);
  });

  it('counts the two sides of a hairpin as one pass', () => {
    // East 300 m, 25 m north, back west 300 m: the sides are 25 m apart but
    // less than 500 m apart along the road.
    const hairpin = indexTrack([
      [
        [0, 0],
        [0, 0.0027],
        [0.000225, 0.0027],
        [0.000225, 0],
      ],
    ]);
    expect(passesNear(hairpin, [0.0001, 0.00135], 30)).toHaveLength(1);
  });

  it('leaves out a pass farther than the slack', () => {
    // Out 1 km, then back on a road 100 m north of it.
    const apart = indexTrack([
      [...out, ...out.map(([, lon]): Coord => [0.0009, lon]).reverse()],
    ]);
    expect(passesNear(apart, [0, 0.005], 30)).toHaveLength(1);
    expect(passesNear(apart, [0, 0.005], 120)).toHaveLength(2);
  });

  it('measures the smaller angle between two directions', () => {
    expect(headingGap(350, 10)).toBe(20);
    expect(headingGap(90, 270)).toBe(180);
    expect(headingGap(30, 30)).toBe(0);
  });
});

describe('segment gaps', () => {
  // Two segments with a 500 m gap between them that was never travelled.
  const split = indexTrack([
    east(5),
    east(5).map(([, lon]) => [0, lon + 0.01]),
  ]);

  it('measures only travelled distance and never projects onto the gap', () => {
    expect(split.total).toBeCloseTo(10 * M, 0);
    const inGap = locateOnTrack(split, [0, 0.0075])!;
    // Nearest real point is the end of the first segment or the start of the
    // second, both 250 m away; the earlier one wins on a tie.
    expect(inGap.offTrack).toBeCloseTo(2.5 * M, 0);
    expect(inGap.distance).toBeCloseTo(5 * M, 0);
    expect(inGap.segment).toBe(0);
    const second = locateOnTrack(split, [0.0002, 0.012])!;
    expect(second.segment).toBe(1);
    expect(second.distance).toBeCloseTo(7 * M, 0);
  });
});

it('locates on a 10,000-point track fast enough for one update per second', () => {
  const track = indexTrack([
    Array.from({ length: 10_000 }, (_, i): Coord => [
      Math.sin(i / 50) * 0.01,
      i * 0.0005,
    ]),
  ]);
  const started = performance.now();
  let progress = 0;
  for (let i = 0; i < 200; i++)
    progress = locateOnTrack(track, [0.001, i * 0.02], { progress })!.distance;
  const perUpdate = (performance.now() - started) / 200;
  // Generous bound for slow CI machines; a phone needs far less than 1 s.
  expect(perUpdate).toBeLessThan(50);
  expect(progress).toBeGreaterThan(0);
});

describe('point at a distance', () => {
  const straight = indexTrack([east(10)]);

  it('interpolates along the track and clamps beyond the ends', () => {
    const middle = pointAtDistance(straight, 4.5 * M)!;
    expect(middle.coord[0]).toBeCloseTo(0, 9);
    expect(middle.coord[1]).toBeCloseTo(0.0045, 6);
    expect(middle.bearing).toBeCloseTo(90, 5);
    expect(pointAtDistance(straight, -5)!.coord).toEqual([0, 0]);
    expect(pointAtDistance(straight, 1e9)!.coord[1]).toBeCloseTo(0.01, 9);
    expect(pointAtDistance(indexTrack([]), 0)).toBeNull();
  });

  it('round-trips with locateOnTrack', () => {
    for (const d of [0, 123, 555.5, 1000]) {
      const point = pointAtDistance(straight, d)!;
      expect(locateOnTrack(straight, point.coord)!.distance).toBeCloseTo(d, 3);
    }
  });

  it('crosses a GPX gap by jumping to the next segment start', () => {
    const split = indexTrack([
      east(5),
      east(5).map(([, lon]): Coord => [0, lon + 0.01]),
    ]);
    const before = pointAtDistance(split, 5 * M - 1)!;
    expect(before.segment).toBe(0);
    expect(before.coord[1]).toBeLessThan(0.0051);
    const after = pointAtDistance(split, 5 * M + 1)!;
    expect(after.segment).toBe(1);
    expect(after.coord[1]).toBeGreaterThan(0.01);
  });

  it('uses the chosen side of a break and ends a slice on its own segment', () => {
    const first = east(5),
      second = east(5).map(([, lon]): Coord => [0, lon + 0.01]);
    const split = indexTrack([first, second]);
    const at = indexTrack([first]).total;
    expect(pointAtDistance(split, at)?.segment).toBe(1);
    expect(pointAtDistance(split, at, 0)?.coord[1]).toBeCloseTo(0.005, 9);
    expect(pointAtDistance(split, at, 1)?.coord[1]).toBeCloseTo(0.01, 9);
    expect(pointAtDistance(split, at, 2)).toBeNull();
    const slice = trackSlice(split, 0, at);
    expect(slice).toHaveLength(1);
    expect(slice[0].at(-1)![1]).toBeCloseTo(0.005, 9);
    expect(trackSlice(split, at / 2, split.total)).toHaveLength(2);
  });

  it('keeps edges across the antimeridian local', () => {
    const wrap = indexTrack([
      [
        [0, 179.999],
        [0, -179.999],
      ],
    ]);
    const middle = pointAtDistance(wrap, wrap.total / 2)!;
    expect(Math.abs(middle.coord[1])).toBeCloseTo(180, 6);
  });
});

describe('a position known along the track (replay)', () => {
  it('is located as on the whole track, searching only near it', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const rnd = random(seed);
      // Laps, out-and-back spurs and small loops, over a few kilometers.
      const points: Coord[] = [[0, 0]];
      let heading = 0;
      for (let n = 0; n < 300; n++) {
        const [lat, lon] = points.at(-1)!;
        const kind = rnd();
        if (kind < 0.03 && points.length > 30)
          points.push(...points.slice(-30, -1).reverse());
        else {
          heading += (rnd() - 0.5) * (kind < 0.2 ? 3 : 0.4);
          const step = 0.0002 + rnd() * 0.0008;
          points.push([
            lat + Math.cos(heading) * step,
            lon + Math.sin(heading) * step,
          ]);
        }
      }
      const index = indexTrack([points]);
      for (let k = 0; k <= 50; k++) {
        const at = (index.total * k) / 50;
        const coord = pointAtDistance(index, at)!.coord;
        expect(
          locateOnTrack(index, coord, { progress: at, backtrack: 5, near: at }),
          `seed ${seed} at ${at}`,
        ).toEqual(locateOnTrack(index, coord, { progress: at, backtrack: 5 }));
      }
    }
  });
  it('searches the whole track for a distance off it', () =>
    expect(
      locateOnTrack(indexTrack([east(10)]), [0, 0.005], { near: 99999 })
        ?.distance,
    ).toBeCloseTo(5 * M, 0));
});
