import { describe, expect, it } from 'vitest';
import type { Coord, Route } from '../src/core';
import { meters } from '../src/core';
import { metersPerPixel } from '../src/planner-map';
import {
  arrowRuns,
  coincidentRangesOf,
  passRangesOf,
  placeArrows,
  repeatedRanges,
  routeChunks,
  routePieces,
  splitByRepeat,
} from '../src/route-marks';
import { PASS_LINE, passPixels } from '../src/route-overlays';
import { passOf } from '../src/route-passes';
import { indexTrack, pointAtDistance } from '../src/track-position';

// About 111.2 m per 0.001°; tracks along the equator or the prime meridian.
const line = (from: number, to: number, step = 0.0005): Coord[] => {
  const n = Math.round(Math.abs(to - from) / step);
  return Array.from({ length: n + 1 }, (_, i) => [
    0,
    from + ((to - from) * i) / n,
  ]);
};

describe('repeated stretches', () => {
  it('marks both passes of an out-and-back, from the start to the turn', () => {
    // 2 km east, then back west on the same road.
    const track = [...line(0, 0.018), ...line(0.018, 0).slice(1)];
    const ranges = repeatedRanges([track]);
    expect(ranges.length).toBe(2);
    const [outbound, back] = ranges;
    expect(outbound.from).toBeLessThan(50);
    expect(outbound.to).toBeGreaterThan(1700);
    expect(back.to).toBeGreaterThan(3900);
    // Near the turn the passes are within 200 m of each other along the track.
    expect(outbound.to).toBeLessThan(2000);
  });

  it('ignores a square loop and a figure-eight crossing', () => {
    const d = 0.009; // about 1 km
    const square: Coord[] = [
      [0, 0],
      [0, d],
      [d, d],
      [d, 0],
      [0, 0],
    ];
    expect(repeatedRanges([square])).toEqual([]);
    const eight: Coord[] = [
      [0, 0],
      [d, d],
      [d, 0],
      [0, d],
      [0, 0],
    ];
    expect(repeatedRanges([eight])).toEqual([]);
  });

  it('keeps parallel roads more than 20 m apart separate', () => {
    // 40 m apart (0.00036°), opposite directions.
    const there = line(0, 0.018);
    const back = line(0.018, 0).map(([, lon]): Coord => [0.00036, lon]);
    expect(repeatedRanges([[...there, ...back]])).toEqual([]);
  });

  it('handles separate GPX segments and empty input', () => {
    const ranges = repeatedRanges([line(0, 0.018), line(0.018, 0)]);
    expect(ranges.length).toBe(2);
    expect(repeatedRanges([])).toEqual([]);
  });
});

describe('roads used both ways on the planner map (#467)', () => {
  // A track `apart` meters north of the equator: 0.0000089932° a meter.
  const north = (coords: Coord[], apart: number) =>
    coords.map(([, lon]): Coord => [apart * 0.0000089932, lon]);
  const route = (segments: Coord[][]) => ({ segments }) as Route;
  const outAndBack = (apart: number) => [
    ...line(0, 0.018),
    ...north(line(0.018, 0), apart),
  ];
  /** The zoom from which passes `separation` m apart no longer cover each other. */
  const partsAt = (separation: number) =>
    9 + Math.log2(PASS_LINE / passPixels(separation, 0));

  it('draws a coincident out-and-back as one line, two-way arrows on the outbound pass', () => {
    const track = [...line(0, 0.018), ...line(0.018, 0).slice(1)];
    expect(
      passRangesOf([track]).map((r) => [r.kind, r.separation, r.side]),
    ).toEqual([
      ['first', 0, 1],
      ['later', 0, 1],
    ]);
    // Two-way arrows on the way out, its own past the turn, none back.
    const runs = arrowRuns(route([track]));
    expect(runs.map(({ two }) => two)).toEqual([true, false]);
    // The runs keep the track's own points: no offset.
    expect(runs.flatMap((r) => r.coords).every(([lat]) => lat === 0)).toBe(
      true,
    );
  });

  it('keeps a returning track within a few meters on the same road', () => {
    // A recorded return 5 m off, its points halfway between the outbound's.
    const back = north(line(0.01775, 0.00025), 5);
    expect(
      passRangesOf([[...line(0, 0.018), ...back]]).map((r) => [
        r.kind,
        r.separation,
      ]),
    ).toEqual([
      ['first', 0],
      ['later', 0],
    ]);
  });

  it('keeps the carriageways of a divided road on their own points, parting on screen by their distance', () => {
    const parts: number[] = [];
    for (const apart of [15, 25, 48]) {
      const ranges = passRangesOf([outAndBack(apart)]);
      expect(ranges.map((r) => r.kind)).toEqual(['first', 'later']);
      for (const r of ranges) {
        // Rounded to a quarter of a doubling, about 9 %.
        expect(Math.abs(Math.log2(r.separation! / apart))).toBeLessThan(0.13);
        // Each colors the side away from the other: right of east for the
        // southern pass, right of west for the northern one.
        expect(r.side).toBe(1);
      }
      // Each carriageway its own arrows, on its own points.
      const runs = arrowRuns(route([outAndBack(apart)]));
      expect(runs.map(({ two }) => two)).toEqual([false]);
      expect(runs[0].coords.at(-2)![0]).toBeGreaterThan(0);
      parts.push(partsAt(ranges[0].separation!));
    }
    // Closer carriageways part later: 15 m from about zoom 14.3, 25 m
    // from 13.6 and 48 m from 12.7 (the separation is rounded), so the
    // BR-101's 44 to 53 m are one line at zoom 9 and 12 and apart at 15.
    [14.3, 13.6, 12.7].forEach((zoom, i) =>
      expect(Math.abs(parts[i] - zoom)).toBeLessThan(0.15),
    );
    expect(parts[2]).toBeGreaterThan(12);
    expect(parts[2]).toBeLessThan(15);
    // Before #467 the 15 m pair was one road drawn as two offset lines.
    expect(repeatedRanges([outAndBack(15)]).length).toBe(2);
    // Roads farther apart are two roads.
    expect(passRangesOf([outAndBack(150)])).toEqual([]);
  });

  it('puts the side away from the other pass, wherever it lies', () => {
    // The return 25 m south of the outbound: left of west and of east.
    const [first, later] = passRangesOf([outAndBack(-25)]);
    expect([first.side, later.side]).toEqual([-1, -1]);
  });

  it('splits where the road divides and joins again where it is one', () => {
    // 6 km out and back; from 2 to 4 km the return runs 25 m north.
    const back = line(0.054, 0).map(([, lon]): Coord => [
      lon > 0.018 && lon < 0.036 ? 25 * 0.0000089932 : 0,
      lon,
    ]);
    const track = [...line(0, 0.054), ...back.slice(1)];
    const km = (r: { from: number; to: number }) => [
      Math.round(r.from / 1000),
      Math.round(r.to / 1000),
    ];
    expect(
      passRangesOf([track]).map((r) => [r.kind, r.separation! > 0, ...km(r)]),
    ).toEqual([
      ['first', false, 0, 2],
      ['first', true, 2, 4],
      ['first', false, 4, 6],
      ['later', false, 6, 8],
      ['later', true, 8, 10],
      ['later', false, 10, 12],
    ]);
  });
});

describe('arrows on the planner map (#467)', () => {
  const route = (segments: Coord[][]) => ({ segments }) as Route;
  const lat = (m: number) => m * 0.0000089932;
  // Legs of 20 km, about 65 px at zoom 9: long enough for arrows there.
  const LEG = 0.18;
  /** A one-way zigzag: `legs` legs, each `apart` m north of the last. */
  const zigzag = (legs: number, apart: number) =>
    Array.from({ length: legs }, (_, i) =>
      (i % 2 ? line(LEG, 0) : line(0, LEG)).map(([, lon]): Coord => [
        lat(i * apart),
        lon,
      ]),
    ).flat();
  /** Out and back, the return `apart` m north (0: the same points). */
  const outAndBack = (apart: number) => [
    ...line(0, LEG),
    ...line(LEG, 0).map(([, lon]): Coord => [lat(apart), lon]),
  ];
  /** Smallest distance between two arrows on screen, CSS pixels. */
  const closest = (arrows: { coord: Coord }[], zoom: number) => {
    let near = Infinity;
    arrows.forEach((a, i) =>
      arrows
        .slice(i + 1)
        .forEach(
          (b) =>
            (near = Math.min(
              near,
              meters(a.coord, b.coord) / metersPerPixel(0, zoom),
            )),
        ),
    );
    return near;
  };
  /** East (0°) or west (180°) to the nearest degree, as the arrows point. */
  const heading = ({ rotate }: { rotate: number }) =>
    Math.round(((rotate % 360) + 360) % 360);
  const ZOOMS = [9, 12, 15];

  it('points a one-way zigzag the way it goes, however near its legs come', () => {
    const track = zigzag(5, 60);
    // The legs are close enough to pair as passes for the colorings...
    expect(passRangesOf([track]).length).toBeGreaterThan(0);
    // ...but their arrows stay one-way, each along its own leg.
    const runs = arrowRuns(route([track]));
    expect(runs.every(({ two }) => !two)).toBe(true);
    for (const zoom of ZOOMS) {
      const arrows = placeArrows(runs, zoom);
      expect(arrows.length).toBeGreaterThan(0);
      for (const arrow of arrows) {
        expect(arrow.two).toBe(false);
        const leg = Math.round(arrow.coord[0] / lat(60));
        if (Math.abs(arrow.coord[0] - lat(leg * 60)) < lat(1))
          expect(heading(arrow)).toBe(leg % 2 ? 180 : 0);
      }
      expect(closest(arrows, zoom)).toBeGreaterThanOrEqual(
        Math.hypot(20, 14) - 1e-6,
      );
    }
    // Where the legs part on screen, every leg keeps its arrows.
    const legs = new Set(
      placeArrows(runs, 15).map((a) => Math.round(a.coord[0] / lat(60))),
    );
    expect(legs.size).toBe(5);
  });

  it('marks a road taken back the same way with two-way arrows at every zoom', () => {
    const runs = arrowRuns(route([outAndBack(0)]));
    for (const zoom of ZOOMS) {
      const arrows = placeArrows(runs, zoom);
      expect(arrows.some((a) => a.two)).toBe(true);
      // None back the same way on top of them.
      expect(arrows.filter((a) => !a.two && a.coord[1] < LEG - 0.001)).toEqual(
        [],
      );
    }
  });

  it('keeps both directions of a divided road, the passes taking turns where they cover each other', () => {
    const runs = arrowRuns(route([outAndBack(15)]));
    for (const zoom of ZOOMS) {
      const arrows = placeArrows(runs, zoom);
      const ways = arrows.map(heading);
      expect(ways.filter((w) => w === 0).length).toBeGreaterThan(0);
      expect(ways.filter((w) => w === 180).length).toBeGreaterThan(0);
      expect(arrows.every((a) => !a.two)).toBe(true);
      expect(closest(arrows, zoom)).toBeGreaterThanOrEqual(
        Math.hypot(20, 14) - 1e-6,
      );
    }
  });

  it('says one road used both ways only where the passes run on one line', () => {
    // A tight one-way bend, its legs 5 to 7 m apart: one road for the
    // colorings, but its arrows each its own way.
    for (const apart of [5, 6, 7]) {
      const track = [
        ...line(0, LEG),
        ...line(LEG, 0).map(([, lon]): Coord => [lat(apart), lon]),
      ];
      expect(passRangesOf([track]).map((r) => r.separation)).toEqual([0, 0]);
      expect(arrowRuns(route([track])).some(({ two }) => two)).toBe(false);
    }
    // Back over the same line, each point halfway between two of the way
    // out: two-way arrows out, none back.
    const back = line(LEG - 0.00025, 0.00025);
    expect(
      arrowRuns(route([[...line(0, LEG), ...back]])).map(({ two }) => two),
    ).toEqual([true, false]);
    expect(coincidentRangesOf([[...line(0, LEG), ...back]]).length).toBe(2);
    // A return 2 m off, as GPS may record the same road: the arrows do not
    // claim it, each pass keeps its own.
    const near = [
      ...line(0, LEG),
      ...line(LEG, 0).map(([, lon]): Coord => [lat(2), lon]),
    ];
    expect(arrowRuns(route([near])).some(({ two }) => two)).toBe(false);
  });

  it('keeps every arrow one spacing apart along a plain line', () => {
    const arrows = placeArrows(arrowRuns(route([line(0, 0.05)])), 12);
    const gaps = arrows
      .slice(1)
      .map((a, i) =>
        Math.round(meters(arrows[i].coord, a.coord) / metersPerPixel(0, 12)),
      );
    expect(new Set(gaps)).toEqual(new Set([90]));
    expect(arrows.every((a) => heading(a) === 0)).toBe(true);
  });
});

describe('drawing helpers', () => {
  it('splits coloring ranges at repeated boundaries', () => {
    expect(
      splitByRepeat(
        [{ from: 0, to: 100, kind: 'day' }],
        [{ from: 30, to: 60, kind: 'repeated', repeated: true }],
      ),
    ).toEqual([
      { from: 0, to: 30, kind: 'day', repeated: false },
      { from: 30, to: 60, kind: 'day', repeated: true },
      { from: 60, to: 100, kind: 'day', repeated: false },
    ]);
  });
});

describe('route pieces between two distances', () => {
  const route = (segments: Coord[][]): Route => ({
    segments,
    steps: [],
    distance: 0,
    duration: 0,
    provider: 'OSRM',
  });
  const length = (coords: Coord[]) =>
    coords
      .slice(1)
      .reduce((sum, c, i) => sum + Math.abs(c[1] - coords[i][1]), 0);

  it('cuts an out-and-back at the progress, flagging the passes', () => {
    // 2 km east and back: the way travelled and the way ahead.
    const outAndBack = route([[...line(0, 0.018), ...line(0.018, 0).slice(1)]]);
    const total = routePieces(outAndBack).reduce(
      (sum, p) => sum + length(p.coords),
      0,
    );
    const travelled = routePieces(outAndBack, 0, 3000),
      ahead = routePieces(outAndBack, 3000);
    expect(travelled.some((p) => p.repeated)).toBe(true);
    expect(ahead.every((p) => p.repeated)).toBe(true);
    const sum = (pieces: { coords: Coord[] }[]) =>
      pieces.reduce((n, p) => n + length(p.coords), 0);
    expect(sum(travelled) + sum(ahead)).toBeCloseTo(total, 9);
    // The way ahead starts at the progress, on the way back.
    expect(ahead[0].coords[0][1]).toBeCloseTo(
      0.018 - (3000 - 2002) / 111195,
      3,
    );
  });

  it('returns a road used once whole, or nothing past its end', () => {
    const once = route([line(0, 0.018)]);
    expect(routePieces(once)).toEqual([
      { repeated: false, coords: once.segments[0] },
    ]);
    expect(routePieces(once, 5000)).toEqual([]);
    const [half] = routePieces(once, 0, 1000);
    expect(half.repeated).toBe(false);
    expect(half.coords.at(-1)![1]).toBeCloseTo(1000 / 111195, 4);
  });

  it('cuts the whole route into stretches that draw the same as its pieces', () => {
    // 2 km east and back, in 700 m stretches: six, the last one short.
    const outAndBack = route([[...line(0, 0.018), ...line(0.018, 0).slice(1)]]);
    const chunks = routeChunks(outAndBack, 700);
    expect([...new Set(chunks.map((c) => c.chunk))]).toEqual([
      0, 1, 2, 3, 4, 5,
    ]);
    // Each stretch is the route's pieces between its ends, flags included.
    for (let k = 0; k < 6; k++)
      expect(
        chunks
          .filter((c) => c.chunk === k)
          .map(({ repeated, coords }) => ({ repeated, coords })),
      ).toEqual(routePieces(outAndBack, k * 700, (k + 1) * 700));
    const sum = (pieces: { coords: Coord[] }[]) =>
      pieces.reduce((n, p) => n + length(p.coords), 0);
    expect(sum(chunks)).toBeCloseTo(sum(routePieces(outAndBack)), 9);
  });
});

describe('weather passes on a road used both ways', () => {
  const passAt = (segments: Coord[][], distance: number) => {
    const index = indexTrack(segments);
    const point = pointAtDistance(index, distance)!;
    return passOf(index, distance, point.coord, point.bearing);
  };
  it('names the outbound and the return of an out-and-back', () => {
    // 2 km east, then back west on the same road.
    const track = [...line(0, 0.018), ...line(0.018, 0).slice(1)];
    expect(passAt([track], 0)).toBe('outbound');
    expect(passAt([track], 500)).toBe('outbound');
    expect(passAt([track], 3500)).toBe('return');
    // The destination of the round trip, arriving westward.
    const end = indexTrack([track]).total;
    expect(passAt([track], end)).toBe('return');
  });
  it('leaves one-way roads and parallel roads unlabelled', () => {
    expect(passAt([line(0, 0.018)], 900)).toBeNull();
    // Back on a parallel road about 100 m north.
    const north = line(0.018, 0).map(([, lon]): Coord => [0.0009, lon]);
    const track = [...line(0, 0.018), ...north];
    expect(passAt([track], 500)).toBeNull();
  });
  it('ignores a point without a direction', () => {
    const track = [...line(0, 0.018), ...line(0.018, 0).slice(1)];
    const index = indexTrack([track]);
    expect(passOf(index, 500, [0, 0.0045], null)).toBeNull();
  });
});
