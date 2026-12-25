import { afterEach, describe, expect, it, vi } from 'vitest';
import { retryIn, countdown } from '../src/open-meteo-budget';
import type { Coord } from '../src/core';
import { importGpx, meters } from '../src/core';
import {
  cumulativeClimb,
  elevationExtremes,
  elevationStats,
  knownSamples,
  gradeRanges,
  levelStructures,
  profileFromTrack,
  samplePlan,
  smoothProfile,
  trackElevations,
} from '../src/elevation';
import {
  elevationUrl,
  fetchElevations,
  parseElevation,
} from '../src/open-meteo';

const east = (n: number, offset = 0): Coord[] =>
  Array.from({ length: n + 1 }, (_, i) => [0, offset + i * 0.01]);

/** Along-track distances of points that are track vertices. */
const legsOf = (track: Coord[], points: Coord[]) => {
  const along = [0];
  for (let i = 1; i < track.length; i++)
    along.push(along[i - 1] + meters(track[i - 1], track[i]));
  return points.map(
    (p) => along[track.findIndex((t) => t[0] === p[0] && t[1] === p[1])],
  );
};

describe('elevation within each segment (#448)', () => {
  // Two flat segments, 100 m and 500 m high, 1 km apart.
  const first = east(1);
  const second = east(1).map(([lat, lon]): Coord => [lat + 0.01, lon]);
  const plan = samplePlan([first, second]);
  const start = plan.findIndex((p) => p.gap);
  const height = (i: number) => (i < start ? 100 : 500);
  const profileOf = (values: (number | null)[]) =>
    smoothProfile(knownSamples(plan, values), 'terrain');
  const breaks = (profile: { gap?: boolean }[]) =>
    profile.filter((p) => p.gap).length;

  it('exports each segment at its own height', () => {
    const profile = profileOf(plan.map((_, i) => height(i)));
    const [a, b] = trackElevations([first, second], profile);
    expect(new Set(a)).toEqual(new Set([100]));
    expect(new Set(b)).toEqual(new Set([500]));
  });
  it('keeps both samples at an unequal third segment boundary', () => {
    // Adding the second segment's length as a group rounds differently from
    // adding its edges in route order. Each side must use its own coordinate.
    const segments: Coord[][] = [
      [
        [0, 0],
        [0, 0.001],
      ],
      [
        [0.01, 0],
        [0.01, 0.001],
        [0.01, 0.003],
      ],
      [
        [0.02, 0],
        [0.02, 0.01],
      ],
    ];
    const plan = samplePlan(segments);
    const height = (coord: Coord) => 100 + coord[0] * 10000;
    const third = plan.findIndex((p) => p.gap && p.at > 200);
    expect.soft(plan[third - 1].coord[0]).toBe(0.01);
    expect.soft(plan[third].coord[0]).toBe(0.02);
    const profile = smoothProfile(
      knownSamples(
        plan,
        plan.map((p) => height(p.coord)),
      ),
      'terrain',
    );
    expect.soft(elevationStats(profile, 'terrain')!.ascent).toBe(0);
    expect(trackElevations(segments, profile)).toEqual([
      [100, 100],
      [200, 200, 200],
      [300, 300],
    ]);
  });

  it('keeps the break when the first sample of a segment has no value', () => {
    const profile = profileOf(
      plan.map((_, i) => (i === start ? null : height(i))),
    );
    expect(breaks(profile)).toBe(1);
    expect.soft(elevationStats(profile, 'terrain')!.ascent).toBe(0);
  });
  it('keeps one break when a whole segment has no value', () => {
    const third = east(1).map(([lat, lon]): Coord => [lat + 0.02, lon]);
    const three = samplePlan([first, second, third]);
    const starts = three.flatMap((p, i) => (p.gap ? [i] : []));
    const profile = smoothProfile(
      knownSamples(
        three,
        three.map((_, i) =>
          i >= starts[0] && i < starts[1] ? null : i < starts[0] ? 100 : 500,
        ),
      ),
      'terrain',
    );
    expect(breaks(profile)).toBe(1);
    expect.soft(elevationStats(profile, 'terrain')!.ascent).toBe(0);
    const [, middle, last] = trackElevations([first, second, third], profile);
    expect(new Set(middle)).toEqual(new Set([null]));
    expect(new Set(last)).toEqual(new Set([500]));
  });
});

describe('sample plan', () => {
  it('samples every 100 m on short routes and caps long ones at about 300', () => {
    const short = samplePlan([east(1)]); // about 1.1 km
    expect(short.length).toBeGreaterThanOrEqual(12);
    expect(short.length).toBeLessThanOrEqual(13);
    expect(short[1].at - short[0].at).toBeCloseTo(100, 6);
    const long = samplePlan([east(100)]); // about 111 km
    expect(long.length).toBeLessThanOrEqual(301);
    expect(long.length).toBeGreaterThan(270);
    // The spacing comes from a fixed ladder: 100 m × 2^(k/8).
    const spacing = long[1].at - long[0].at;
    expect(Math.log2(spacing / 100) * 8).toBeCloseTo(
      Math.round(Math.log2(spacing / 100) * 8),
      6,
    );
  });

  it('keeps the samples of other legs identical after a point edit', () => {
    // Three legs; the edit moves only the middle route point.
    const leg = (from: Coord, to: Coord, n = 40): Coord[] =>
      Array.from({ length: n + 1 }, (_, i) => [
        from[0] + ((to[0] - from[0]) * i) / n,
        from[1] + ((to[1] - from[1]) * i) / n,
      ]);
    const a: Coord = [-22.9, -43.2],
      b: Coord = [-22.88, -43.15],
      c: Coord = [-22.86, -43.12],
      d: Coord = [-22.84, -43.05],
      moved: Coord = [-22.875, -43.16];
    const join = (...legs: Coord[][]) =>
      legs.flatMap((l, i) => (i ? l.slice(1) : l));
    const before = join(leg(a, b), leg(b, c), leg(c, d));
    const after = join(leg(a, moved), leg(moved, c), leg(c, d));
    const key = (p: { coord: Coord }) =>
      `${p.coord[0].toFixed(4)},${p.coord[1].toFixed(4)}`;
    const planBefore = samplePlan([before], legsOf(before, [a, b, c, d]));
    const planAfter = samplePlan([after], legsOf(after, [a, moved, c, d]));
    const old = new Set(planBefore.map(key));
    // First leg (a → …) changed shape too, so compare the untouched ones:
    // the last leg (c → d) keeps every sample.
    const cAt = planAfter.find((p) => key(p) === key({ coord: c }))!.at;
    const lastLeg = planAfter.filter((p) => p.at >= cAt);
    expect(lastLeg.length).toBeGreaterThan(20);
    expect(lastLeg.every((p) => old.has(key(p)))).toBe(true);
  });

  it('keeps both ends of every GPX segment and flags the gap', () => {
    const plan = samplePlan([east(1), east(1, 0.05)]);
    const gaps = plan.filter((p) => p.gap);
    expect(gaps).toHaveLength(1);
    const i = plan.indexOf(gaps[0]);
    expect(plan[i - 1].coord[1]).toBeCloseTo(0.01, 6);
    expect(gaps[0].coord[1]).toBeCloseTo(0.05, 6);
    expect(samplePlan([])).toEqual([]);
  });
});

describe('statistics', () => {
  it('weights the mean by distance and ignores terrain noise below 2 m', () => {
    const stats = elevationStats(
      [
        { at: 0, ele: 100 },
        { at: 100, ele: 101.5 }, // noise
        { at: 200, ele: 100 },
        { at: 1200, ele: 200 },
        { at: 1300, ele: 150 },
      ],
      'terrain',
    )!;
    expect(stats.min).toBe(100);
    expect(stats.max).toBe(200);
    expect(stats.ascent).toBe(100);
    expect(stats.descent).toBe(50);
    // (100.75·100 + 100.75·100 + 150·1000 + 175·100) / 1300 m.
    expect(stats.mean).toBeCloseTo(144.35, 1);
    expect(elevationStats([], 'terrain')).toBeNull();
  });

  it('accumulates ascent and descent along the route, matching the totals', () => {
    const profile = [
      { at: 0, ele: 100 },
      { at: 100, ele: 101.5 },
      { at: 200, ele: 100 },
      { at: 1200, ele: 200 },
      { at: 1300, ele: 150 },
    ];
    expect(cumulativeClimb(profile, 'terrain')).toEqual([
      { ascent: 0, descent: 0 },
      { ascent: 0, descent: 0 },
      { ascent: 0, descent: 0 },
      { ascent: 100, descent: 0 },
      { ascent: 100, descent: 50 },
    ]);
    expect(cumulativeClimb([], 'terrain')).toEqual([]);
  });

  it('never climbs across a GPX segment gap', () => {
    const stats = elevationStats(
      [
        { at: 0, ele: 0 },
        { at: 100, ele: 10 },
        { at: 100, ele: 500, gap: true },
        { at: 200, ele: 510 },
      ],
      'terrain',
    )!;
    expect(stats.ascent).toBe(20);
    expect(stats.descent).toBe(0);
  });

  it('counts small recorded changes that terrain noise would hide', () => {
    const profile = [0, 1, 2, 3].map((i) => ({ at: i * 10, ele: i * 0.5 }));
    expect(elevationStats(profile, 'recorded')!.ascent).toBe(1.5);
    expect.soft(elevationStats(profile, 'terrain')!.ascent).toBe(0);
  });

  it('removes terrain spikes with a distance median, never across gaps', () => {
    const terrain = [0, 1, 2, 3, 4, 5, 6].map((i) => ({
      at: i * 120,
      ele: i === 3 ? 140 : 100, // a tree or building
    }));
    expect(smoothProfile(terrain, 'terrain').map((p) => p.ele)).toEqual(
      Array(7).fill(100),
    );
    // Sparse samples still use their neighbors.
    const sparse = [0, 1, 2].map((i) => ({
      at: i * 1000,
      ele: [100, 140, 100][i],
    }));
    expect(smoothProfile(sparse, 'terrain')[1].ele).toBe(100);
    const split = smoothProfile(
      [
        { at: 0, ele: 0 },
        { at: 100, ele: 0 },
        { at: 100, ele: 500, gap: true },
        { at: 200, ele: 500 },
      ],
      'terrain',
    );
    expect(split.map((p) => p.ele)).toEqual([0, 0, 500, 500]);
    expect(split[2].gap).toBe(true);
  });

  it('removes isolated recorded spikes with a five-point median', () => {
    const recorded = [10, 10, 30, 10, 10].map((ele, i) => ({ at: i * 5, ele }));
    expect(smoothProfile(recorded, 'recorded').map((p) => p.ele)).toEqual([
      10, 10, 10, 10, 10,
    ]);
  });

  it('builds a local profile from recorded elevations, skipping missing ones', () => {
    const profile = profileFromTrack(
      [east(2), east(1, 0.1)],
      [
        [10, null, 30],
        [40, 50],
      ],
    );
    expect(profile.map((p) => p.ele)).toEqual([10, 30, 40, 50]);
    expect(profile[2].gap).toBe(true);
  });
});

describe('GPX elevations', () => {
  const gpx = (eles: (number | null)[]) =>
    `<gpx><trk><trkseg>${eles
      .map(
        (e, i) =>
          `<trkpt lat="0" lon="${i * 0.01}">${e === null ? '' : `<ele>${e}</ele>`}</trkpt>`,
      )
      .join('')}</trkseg></trk></gpx>`;

  it('returns recorded elevations when most points have one', () => {
    expect(importGpx(gpx([10, 20, 30, 40, 50])).elevations).toEqual([
      [10, 20, 30, 40, 50],
    ]);
    expect(importGpx(gpx([10, null, 30, 40, 50])).elevations).toEqual([
      [10, null, 30, 40, 50],
    ]);
  });

  it('ignores sparse or missing elevations', () => {
    expect(importGpx(gpx([10, null, null, 40, 50])).elevations).toBeUndefined();
    expect(importGpx(gpx([null, null])).elevations).toBeUndefined();
  });
});

describe('elevation service', () => {
  afterEach(() => vi.unstubAllGlobals());
  const coords: Coord[] = Array.from({ length: 150 }, (_, i) => [
    -22.9,
    -43.2 + i * 0.001,
  ]);

  it('builds rounded requests of at most 100 coordinates', () => {
    const url = new URL(
      elevationUrl('https://api.open-meteo.com', coords.slice(0, 2)),
    );
    expect(url.pathname).toBe('/v1/elevation');
    expect(url.searchParams.get('latitude')).toBe('-22.9000,-22.9000');
    expect(url.searchParams.get('longitude')).toBe('-43.2000,-43.1990');
    expect(() => elevationUrl('https://api.open-meteo.com', coords)).toThrow();
  });

  it('validates the response', () => {
    expect(parseElevation({ elevation: [1, null] }, 2)).toEqual([1, null]);
    for (const bad of [
      {},
      { elevation: [1] },
      { elevation: [1, 'x'] },
      { elevation: [1, 99999] },
    ])
      expect(() => parseElevation(bad, 2)).toThrow('invalid');
  });

  it('fetches in chunks without credentials and then serves the cache', async () => {
    const fetch = vi.fn(async (url: string, init: RequestInit) => {
      expect(init.credentials).toBe('omit');
      const count = new URL(url).searchParams
        .get('latitude')!
        .split(',').length;
      return new Response(
        JSON.stringify({
          elevation: Array.from({ length: count }, (_, i) => i),
        }),
      );
    });
    vi.stubGlobal('fetch', fetch);
    const controller = new AbortController();
    const values = await fetchElevations(
      'https://api.open-meteo.com',
      coords,
      controller.signal,
      () => true,
    );
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(values).toHaveLength(150);
    expect(values.every((v) => typeof v === 'number')).toBe(true);
    await fetchElevations(
      'https://api.open-meteo.com',
      coords,
      controller.signal,
      () => true,
    );
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('says how long to wait when the shared budget or the server limits use', async () => {
    expect(retryIn(1)).toBe('Try again in 1s.');
    expect(retryIn(40_000)).toBe('Try again in 40s.');
    expect(retryIn(90_000)).toBe('Try again in 90s.');
    expect(retryIn(150_000)).toBe('Try again in 3 min.');
    expect(retryIn(2 * 3_600_000)).toBe('Try again in 2 h.');
    // The server refuses with Retry-After.
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response('', { status: 429, headers: { 'Retry-After': '30' } }),
      ),
    );
    await expect(
      fetchElevations(
        'https://api.open-meteo.com',
        [[10, 10]],
        new AbortController().signal,
        () => true,
      ),
    ).rejects.toMatchObject({ service: 'Elevation', wait: 30_000 });
    // The shared budget (599 coordinates a minute, 150 + 1 used above).
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const count = new URL(url).searchParams
          .get('latitude')!
          .split(',').length;
        return new Response(
          JSON.stringify({ elevation: Array(count).fill(1) }),
        );
      }),
    );
    const many: Coord[] = Array.from({ length: 500 }, (_, i) => [
      10 + i * 0.001,
      20,
    ]);
    await expect(
      fetchElevations(
        'https://api.open-meteo.com',
        many,
        new AbortController().signal,
        () => true,
      ),
    ).rejects.toThrow(
      /^Elevation usage limit reached\. Try again in [1-6]?\ds\.$/,
    );
  }, 15000);

  it('counts down a second at a time, then finishes', () => {
    vi.useFakeTimers();
    const ticks: number[] = [];
    let done = false;
    countdown(
      3000,
      (n) => ticks.push(n),
      () => (done = true),
    );
    vi.advanceTimersByTime(3000);
    expect(ticks).toEqual([3, 2, 1]);
    expect(done).toBe(true);
    const cancel = countdown(
      5000,
      (n) => ticks.push(n),
      () => (done = false),
    );
    cancel();
    vi.advanceTimersByTime(6000);
    expect(done).toBe(true);
    vi.useRealTimers();
  });
});

describe('route coloring by grade', () => {
  // A straight profile at a constant grade, one point every 100 m.
  const slope = (grade: number, length = 3000, from = 0) =>
    Array.from({ length: length / 100 + 1 }, (_, i) => ({
      at: from + i * 100,
      ele: 100 + (grade / 100) * i * 100,
    }));
  const kinds = (grade: number) =>
    gradeRanges(slope(grade), 'terrain').map((r) => r.kind);
  it('classes each grade at the documented limits as one merged range', () => {
    expect(kinds(0)).toEqual(['flat']);
    expect(kinds(2.9)).toEqual(['flat']);
    expect(kinds(3)).toEqual(['up']);
    expect(kinds(7.9)).toEqual(['up']);
    expect(kinds(8)).toEqual(['steep-up']);
    expect(kinds(-3)).toEqual(['down']);
    expect(kinds(-8)).toEqual(['steep-down']);
    const [range] = gradeRanges(slope(5), 'terrain');
    expect(range).toEqual({ from: 0, to: 3000, kind: 'up' });
  });
  it('classes a recorded profile of 100,000 points in linear time (#451)', () => {
    // Rolling hills, one point every 5 m, as a recorded file keeps them.
    const hills = Array.from({ length: 100_000 }, (_, i) => ({
      at: i * 5,
      ele: 100 + 30 * Math.sin(i / 50),
    }));
    const begin = performance.now();
    const ranges = gradeRanges(hills, 'recorded');
    expect(performance.now() - begin).toBeLessThan(2000);
    expect(new Set(ranges.map((r) => r.kind))).toEqual(
      new Set(['flat', 'up', 'down', 'steep-up', 'steep-down']),
    );
    expect(ranges[0].from).toBe(0);
    expect(ranges.at(-1)!.to).toBe(hills.at(-1)!.at);
  });
  it('splits where the grade changes and never spans a segment gap', () => {
    // 3 km climbing at 6 %, then 3 km flat after a GPX segment gap.
    const up = slope(6);
    const flat = slope(0, 3000, 4000).map((p, i) =>
      i ? p : { ...p, gap: true },
    );
    const ranges = gradeRanges([...up, ...flat], 'recorded');
    expect(ranges.map((r) => r.kind)).toEqual(['up', 'flat']);
    expect(ranges[0].to).toBe(3000);
    expect(ranges[1].from).toBe(4000);
  });
  it('measures terrain grades over a longer window than recorded ones', () => {
    // A 200 m ramp of 10 % inside flat ground.
    const profile = Array.from({ length: 31 }, (_, i) => ({
      at: i * 100,
      ele: i < 15 ? 100 : i < 17 ? 100 + (i - 14) * 10 : 120,
    }));
    expect(
      gradeRanges(profile, 'recorded').some((r) => r.kind === 'steep-up'),
    ).toBe(true);
    // Over 500 m the same ramp averages under the steep limit.
    expect(
      gradeRanges(profile, 'terrain').some((r) => r.kind === 'steep-up'),
    ).toBe(false);
  });
});

describe('highest and lowest points', () => {
  it('finds the first highest and lowest points, across segment gaps', () => {
    const profile = [
      { at: 0, ele: 120 },
      { at: 100, ele: 80 },
      { at: 200, ele: 300 },
      { at: 300, ele: 300, gap: true },
      { at: 400, ele: 80 },
    ];
    expect(elevationExtremes(profile)).toEqual({
      highest: { at: 200, ele: 300 },
      lowest: { at: 100, ele: 80 },
    });
  });
  it('has none for an empty or flat profile', () => {
    expect(elevationExtremes([])).toBeNull();
    expect(
      elevationExtremes([
        { at: 0, ele: 50 },
        { at: 100, ele: 50 },
      ]),
    ).toBeNull();
  });
});

describe('track elevations from a profile (#290)', () => {
  // Points every ~111 m along the equator, in two segments.
  const along = (from: number, n: number): Coord[] =>
    Array.from({ length: n }, (_, i) => [0, +(from + i * 0.001).toFixed(3)]);
  const segments = [along(0, 3), along(0.01, 3)];
  const step = meters([0, 0], [0, 0.001]);

  it('takes the value between the samples on either side, by distance', () => {
    const profile = [
      { at: 0, ele: 100 },
      { at: 2 * step, ele: 120 },
      { at: 4 * step, ele: 80, gap: true },
    ];
    const [first, second] = trackElevations(segments, profile);
    expect(first).toEqual([100, 110, 120]);
    // Each segment from its own samples only, never across the gap (#448).
    expect(second).toEqual([80, 80, 80]);
  });
  it('holds the end values beyond the samples, and nothing without them', () => {
    // A segment with no sample of its own has no elevation (#448).
    expect(trackElevations(segments, [{ at: step, ele: 50 }])).toEqual([
      [50, 50, 50],
      [null, null, null],
    ]);
    expect(trackElevations(segments, [])).toEqual([
      [null, null, null],
      [null, null, null],
    ]);
  });
});

describe('tunnels and bridges in a terrain profile (#39)', () => {
  // Every 100 m: 100 m of road, then the hill above a tunnel from 300 to
  // 600 m, then a valley under a bridge from 800 to 1000 m.
  const terrain = [100, 100, 100, 300, 350, 300, 100, 120, 20, 20, 140, 140];
  const profile = terrain.map((ele, i) => ({ at: i * 100, ele }));

  it('runs straight from the entrance to the exit', () => {
    const level = levelStructures(profile, [
      { from: 300, to: 600 },
      { from: 800, to: 1000 },
    ]);
    // Anchored at 200 m (100) and 700 m (120) for the tunnel, 700 m and
    // 1100 m (140) for the bridge: the points at the portals are levelled too.
    expect(level.map((p) => Math.round(p.ele))).toEqual([
      100, 100, 100, 104, 108, 112, 116, 120, 125, 130, 135, 140,
    ]);
    // Distances are kept and the input is untouched.
    expect(level.map((p) => p.at)).toEqual(profile.map((p) => p.at));
    expect(profile[4].ele).toBe(350);
  });

  it('leaves a stretch over a GPX segment gap or at the ends alone', () => {
    const gap = profile.map((p, i) => (i === 4 ? { ...p, gap: true } : p));
    expect(levelStructures(gap, [{ from: 300, to: 600 }])).toEqual(gap);
    expect(levelStructures(profile, [{ from: -50, to: 250 }])).toEqual(profile);
  });
});
