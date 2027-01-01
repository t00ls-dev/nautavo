import type { Climb } from './climbs';
import { meters, type Coord } from './core';
import type { IconName } from './icons';
import { extent } from './arrays';
import type { WindLevel } from './weather-wind';
import { splitUnit } from './units';

/**
 * What the share image (#45) says about a route, from data the page already
 * has: the weather samples at their passage times and the climbs of the
 * loaded profile. Pure; no DOM, storage or network.
 */

/** One weather sample as the planner's Weather shows it. */
export interface ShareWeather {
  /** Passage time, ms since the epoch. */
  time: number;
  /** Along-track meters. */
  distance: number;
  temperature: number | null;
  icon: IconName;
  /** `windRelation`'s text: Headwind, Tailwind, Crosswind, Calm wind... */
  relation: string;
  /** Mean wind, km/h. */
  wind: number | null;
  /** Rain, drizzle or a thunderstorm is likely within the passage window. */
  rain: boolean;
}

/**
 * A weather card as Weather shows it, in text, for the printed route (#25):
 * the same grouped cards, never a request of its own.
 */
export interface PrintedWeather {
  /** Passage time or range, with the date when the day changes. */
  when: string;
  /** Distance or range along the route, with its pass. */
  place: string;
  sky: string;
  icon: IconName;
  temperature: string;
  rain: string;
  /** The wind's strength, relation to the route and speed. */
  wind: string;
  /** Where the wind comes from, "from North-east", untranslated, or ''. */
  from: string;
  /** The strength of the wind that `flow` draws. */
  strength: WindLevel;
  uv: string;
  alerts: string[];
  /** Where the card's marker sits. */
  coord: Coord;
  /** The direction the wind blows toward, degrees, or null when calm. */
  flow: number | null;
}

/** A headwind weaker than this is not worth a word on the image, km/h. */
const SHARE_HEADWIND_KMH = 15;
/** Samples the image's weather strip shows at most. */
const STRIP_SAMPLES = 4;
/** Climbs the image's profile labels at most. */
const SHARE_CLIMBS = 2;

/**
 * Indices of the samples the strip shows: the first, the last and the ones
 * closest to an even spread in time between them, without repeats.
 */
export function stripIndices(times: number[], count = STRIP_SAMPLES): number[] {
  if (times.length <= count) return times.map((_, i) => i);
  const first = times[0],
    last = times.at(-1)!;
  const picked = new Set<number>([0, times.length - 1]);
  for (let k = 1; k < count - 1; k++) {
    const target = first + ((last - first) * k) / (count - 1);
    let best = -1;
    times.forEach((time, i) => {
      if (picked.has(i)) return;
      if (best < 0 || Math.abs(time - target) < Math.abs(times[best] - target))
        best = i;
    });
    if (best >= 0) picked.add(best);
  }
  return [...picked].sort((a, b) => a - b);
}

/**
 * The weather in one line, as English source parts the interface translates:
 * the temperature range, whether rain is likely and when, and the first
 * headwind worth naming. Empty when no sample is known.
 */
export function weatherSummary(
  samples: ShareWeather[],
  temperature: (celsius: number) => string,
  clock: (time: number) => string,
): string[] {
  if (!samples.length) return [];
  const parts: string[] = [];
  const known = samples
    .map((s) => s.temperature)
    .filter((v): v is number => v !== null);
  if (known.length) {
    const [low, high] = extent(known);
    const top = temperature(high);
    const bottom = temperature(low);
    // "18–27 °C": the number of the lowest, the label of the highest.
    parts.push(bottom === top ? top : `${splitUnit(bottom)[0]}–${top}`);
  }
  const rainy = samples.find((s) => s.rain);
  parts.push(
    rainy ? `rain possible around ${clock(rainy.time)}` : 'no rain expected',
  );
  const headwind = samples.find(
    (s) =>
      s.relation === 'Headwind' &&
      s.wind !== null &&
      s.wind >= SHARE_HEADWIND_KMH,
  );
  if (headwind) parts.push(`headwind around ${clock(headwind.time)}`);
  return parts;
}

/**
 * The climbs the image labels: the hardest ones Elevation lists, in route
 * order (its length and average grade, which a tunnel or bridge distorts
 * less than the steepest grade).
 */
export function shareClimbs(climbs: Climb[], count = SHARE_CLIMBS): Climb[] {
  return [...climbs]
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .sort((a, b) => a.start - b.start);
}

/**
 * Radius hidden around the start and the end of the image's line when they
 * are hidden, meters: an area around each place (often a home), not a length
 * along the route, so a loop or a route passing near them again shows
 * nothing there either.
 */
export const HIDDEN_ENDS = 500;
/** Longest straight piece tested against the hidden areas, meters. */
const HIDDEN_STEP = 25;

/** Whether a coordinate lies outside the hidden area of every one of `ends`. */
export function outsideEnds(
  ends: Coord[],
  radius = HIDDEN_ENDS,
): (coord: Coord) => boolean {
  return (coord) => ends.every((end) => meters(end, coord) > radius);
}

/**
 * The track without anything within `radius` of its first or last point,
 * cut into the pieces left between those areas; empty when nothing is left.
 * An edge that could reach an area is tested every `HIDDEN_STEP` meters, so a
 * sparse track cannot cross one in a single straight line.
 */
export function hideEnds(segments: Coord[][], radius = HIDDEN_ENDS): Coord[][] {
  const flat = segments.flat();
  if (!flat.length) return [];
  const ends = [flat[0], flat.at(-1)!];
  const outside = outsideEnds(ends, radius);
  const out: Coord[][] = [];
  for (const segment of segments) {
    let piece: Coord[] = [];
    const visit = (coord: Coord) => {
      if (outside(coord)) piece.push(coord);
      else {
        if (piece.length > 1) out.push(piece);
        piece = [];
      }
    };
    segment.forEach((coord, i) => {
      const before = segment[i - 1];
      if (before) {
        const length = meters(before, coord);
        const reaches = ends.some(
          (end) =>
            Math.min(meters(end, before), meters(end, coord)) - length <=
            radius,
        );
        const steps = reaches ? Math.ceil(length / HIDDEN_STEP) : 1;
        for (let k = 1; k < steps; k++)
          visit([
            before[0] + ((coord[0] - before[0]) * k) / steps,
            before[1] + ((coord[1] - before[1]) * k) / steps,
          ]);
      }
      visit(coord);
    });
    if (piece.length > 1) out.push(piece);
  }
  return out;
}

/** Radius of an end marker and of a stop's dot on the image, and the gap kept between marks, px. */
export const MAP_MARK = { end: 26, stop: 10, gap: 6 };

type Pixel = readonly [number, number];

/**
 * Where the image draws the route's points (projected to pixels, in order):
 * the start and the destination as markers, one for both when they meet (a
 * loop), and the stops between them as small dots, each left out where it
 * would come closer than `MAP_MARK.gap` to a mark already placed, so no two
 * marks overlap.
 */
export function mapMarks(points: Pixel[]): {
  start: Pixel;
  end: Pixel | null;
  stops: Pixel[];
} | null {
  if (!points.length) return null;
  const start = points[0];
  const last = points[points.length - 1];
  const placed: { at: Pixel; r: number }[] = [{ at: start, r: MAP_MARK.end }];
  const free = (at: Pixel, r: number) =>
    placed.every(
      (m) =>
        Math.hypot(m.at[0] - at[0], m.at[1] - at[1]) >= m.r + r + MAP_MARK.gap,
    );
  const end = points.length > 1 && free(last, MAP_MARK.end) ? last : null;
  if (end) placed.push({ at: end, r: MAP_MARK.end });
  const stops: Pixel[] = [];
  for (const at of points.slice(1, -1)) {
    if (!free(at, MAP_MARK.stop)) continue;
    placed.push({ at, r: MAP_MARK.stop });
    stops.push(at);
  }
  return { start, end, stops };
}

/**
 * A series averaged at each point over the points within `half` meters
 * before and after it along the track (`distances`), readings only; null
 * where none is near. The share image colors its track by this average, so
 * each colored stretch is long enough to see at the image's scale.
 */
export function distanceAverage(
  distances: number[],
  series: (number | null)[],
  half: number,
): (number | null)[] {
  let from = 0,
    to = 0,
    sum = 0,
    count = 0;
  return distances.map((d) => {
    while (to < distances.length && distances[to] <= d + half) {
      if (series[to] !== null) {
        sum += series[to]!;
        count++;
      }
      to++;
    }
    while (distances[from] < d - half) {
      if (series[from] !== null) {
        sum -= series[from]!;
        count--;
      }
      from++;
    }
    return count ? sum / count : null;
  });
}

/**
 * Half the stretch the share image averages its track colors over, meters:
 * about 50 pixels of a map some 900 pixels across the track's larger side,
 * several times the line's width, so no zone shows as a mere dot of color.
 */
export function colorHalfWindow(coords: Coord[]): number {
  if (coords.length < 2) return 0;
  const [south, north] = extent(coords.map((c) => c[0])),
    [west, east] = extent(coords.map((c) => c[1]));
  const mid = (south + north) / 2;
  const tall = meters([south, coords[0][1]], [north, coords[0][1]]);
  const wide = meters([mid, west], [mid, east]);
  return (Math.max(tall, wide) * 50) / 900;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Points every `step` pixels along the lines, to test what a label covers. */
export function linePoints(lines: Pixel[][], step: number): Pixel[] {
  const out: Pixel[] = [];
  for (const line of lines)
    line.forEach((p, i) => {
      if (!i) return void out.push(p);
      const [ax, ay] = line[i - 1];
      const n = Math.max(1, Math.ceil(Math.hypot(p[0] - ax, p[1] - ay) / step));
      for (let k = 1; k <= n; k++)
        out.push([ax + ((p[0] - ax) * k) / n, ay + ((p[1] - ay) * k) / n]);
    });
  return out;
}

/**
 * Track a label may cover and still count as clear, in points of
 * `linePoints` (6 px apart: about 25 px of line), so it keeps its preferred
 * side over a road that only grazes it.
 */
const LABEL_OVERLAP = 4;
/** Sides of its point a label is tried on, preferred first: above, below, right, left. */
const LABEL_SIDES: [number, number][] = [
  [0, -1],
  [0, 1],
  [1, 0],
  [-1, 0],
];

/**
 * Where the share image puts a label of `size` beside the point `at`,
 * `offset` pixels away: inside `box`, clear of the `taken` areas, on the
 * side that covers the least track (`track`, points along it, kept `clear`
 * pixels away; a little, `LABEL_OVERLAP`, counts as none); `side` points
 * from the point to the label. Null when no side fits.
 */
export function labelSpot(
  at: Pixel,
  size: { w: number; h: number },
  box: Rect,
  taken: Rect[],
  track: Pixel[],
  clear: number,
  offset: number,
): { x: number; y: number; side: [number, number] } | null {
  const { w, h } = size;
  const [px, py] = at;
  let best: { x: number; y: number; side: [number, number] } | null = null,
    cost = Infinity;
  LABEL_SIDES.forEach(([dx, dy], order) => {
    const x = dx < 0 ? px - w - offset : dx > 0 ? px + offset : px - w / 2;
    const y = dy < 0 ? py - h - offset : dy > 0 ? py + offset : py - h / 2;
    if (
      x < box.x ||
      y < box.y ||
      x + w > box.x + box.w ||
      y + h > box.y + box.h ||
      taken.some(
        (t) => x < t.x + t.w && x + w > t.x && y < t.y + t.h && y + h > t.y,
      )
    )
      return;
    const covered = track.filter(
      ([tx, ty]) =>
        tx > x - clear &&
        tx < x + w + clear &&
        ty > y - clear &&
        ty < y + h + clear,
    ).length;
    const score =
      Math.max(0, covered - LABEL_OVERLAP) * LABEL_SIDES.length + order;
    if (score < cost) {
      cost = score;
      best = { x, y, side: [dx, dy] };
    }
  });
  return best;
}
