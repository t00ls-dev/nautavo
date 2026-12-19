import { meters, type Coord, type Route } from './core';
import { byId as $ } from './dom';
import { indexTrack, pointAtDistance, type TrackIndex } from './track-position';
import type { SymbolLayerSpecification } from 'maplibre-gl';
import { sliceInOrder, type Range } from './route-overlays';
import {
  lineFeature,
  pointFeature,
  RANK,
  type PlannerMap,
} from './planner-map';
import {
  PREFERENCE,
  readPreference,
  writePreference,
  type PreferenceKey,
} from './preferences';

/**
 * Route marks: direction arrows, roads used twice in opposite directions
 * (out-and-back) and the switch for weather icons on the map. Visual only:
 * the route, links, GPX and weather requests are untouched.
 */

const SAMPLE = 20,
  NEAR = 20,
  MIN_APART = 200,
  OPPOSITE = 120,
  MIN_RANGE = 100,
  CELL = 30;

const angleBetween = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

interface Sample {
  at: number;
  coord: Coord;
  bearing: number | null;
}

/** Another part of the track running near a sample the opposite way. */
interface Match {
  other: Sample;
  /** Meters from the sample to the other part. */
  distance: number;
}

/**
 * Samples of the track every `SAMPLE` meters, each with the other parts of
 * the track, at least `MIN_APART` meters away along it, that run within
 * `within` meters of it in the opposite direction, as `distance` measures
 * from the sample to the other sample and the samples around that one.
 */
function oppositeMatches(
  segments: Coord[][],
  within: number,
  distance: (s: Sample, other: Sample, around: Sample[]) => number,
): { samples: Sample[]; matches: Match[][]; total: number } | null {
  const index = indexTrack(segments);
  if (!index.edges.length) return null;
  const samples: Sample[] = [];
  for (let at = 0; at <= index.total; at += SAMPLE) {
    const point = pointAtDistance(index, at)!;
    samples.push({ at, coord: point.coord, bearing: point.bearing });
  }
  const cell = Math.max(CELL, within);
  const scale = Math.cos((samples[0].coord[0] * Math.PI) / 180);
  const key = ([lat, lon]: Coord) =>
    `${Math.floor((lat * 111195) / cell)},${Math.floor((lon * 111195 * scale) / cell)}`;
  const grid = new Map<string, number[]>();
  samples.forEach((s, i) => {
    const k = key(s.coord);
    const bucket = grid.get(k);
    if (bucket) bucket.push(i);
    else grid.set(k, [i]);
  });
  const matches = samples.map((s) => {
    const found: Match[] = [];
    if (s.bearing === null) return found;
    const [y, x] = key(s.coord).split(',').map(Number);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        for (const j of grid.get(`${y + dy},${x + dx}`) ?? []) {
          const other = samples[j];
          if (
            other.bearing === null ||
            Math.abs(other.at - s.at) < MIN_APART ||
            angleBetween(other.bearing, s.bearing) <= OPPOSITE
          )
            continue;
          const d = distance(
            s,
            other,
            [samples[j - 1], samples[j + 1]].filter(
              (a): a is Sample => a !== undefined,
            ),
          );
          if (d <= within) found.push({ other, distance: d });
        }
    return found;
  });
  return { samples, matches, total: index.total };
}

/** The along-track range a sample stands for. */
const sampleRange = (s: Sample, total: number) => ({
  from: Math.max(0, s.at - SAMPLE / 2),
  to: Math.min(total, s.at + SAMPLE / 2),
});

/**
 * Along-track ranges where the track runs over another part of itself in the
 * opposite direction. Crossings and bends are too short to count; parallel
 * roads more than about 20 m apart are not merged.
 */
export function repeatedRanges(segments: Coord[][]): Range[] {
  const found = oppositeMatches(segments, NEAR, (s, other) =>
    meters(other.coord, s.coord),
  );
  if (!found) return [];
  const ranges: Range[] = [];
  found.samples.forEach((s, i) => {
    if (!found.matches[i].length) return;
    const { from, to } = sampleRange(s, found.total);
    const last = ranges.at(-1);
    if (last && from <= last.to + 1e-6) last.to = to;
    else ranges.push({ from, to, kind: 'repeated', repeated: true });
  });
  return ranges.filter((r) => r.to - r.from >= MIN_RANGE);
}

/**
 * How far apart (meters) two opposite passes may be and still be the same
 * road (#467): routers put both ways of an undivided road on the same
 * points and recorded tracks stay within a few meters. The planner map
 * draws the same road as one line at every zoom.
 */
const SAME_ROAD = 8;
/**
 * How far apart (meters) the planner map looks for an opposite pass: the
 * carriageways of a divided road, or a parallel street, cover each other on
 * screen when zoomed out, and the map then draws them as one line used both
 * ways until they part on screen (`passPixels`).
 */
const NEAR_ROAD = 100;
/** Samples on each side of one whose distances are smoothed with it. */
const SMOOTH = 5;

/** Distance in meters from `p` to the segment from `a` to `b`, on a local plane. */
function toSegment(p: Coord, a: Coord, b: Coord): number {
  const scale = Math.cos((p[0] * Math.PI) / 180) * 111195;
  const ax = (a[1] - p[1]) * scale,
    ay = (a[0] - p[0]) * 111195,
    bx = (b[1] - p[1]) * scale,
    by = (b[0] - p[0]) * 111195;
  const dx = bx - ax,
    dy = by - ay,
    length = dx * dx + dy * dy;
  const t = length
    ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / length))
    : 0;
  return Math.hypot(ax + t * dx, ay + t * dy);
}

/** 1 when `to` lies left of a heading of `bearing` degrees from `from`, else -1. */
function sideOf(from: Coord, bearing: number, to: Coord): 1 | -1 {
  const east = (to[1] - from[1]) * Math.cos((from[0] * Math.PI) / 180),
    north = to[0] - from[0],
    b = (bearing * Math.PI) / 180;
  return Math.sin(b) * north - Math.cos(b) * east > 0 ? 1 : -1;
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

/**
 * The planner map's roads used both ways (#467): the ranges within
 * `NEAR_ROAD` meters of an opposite pass, `first` on the earliest pass and
 * `later` on the passes after it, each with how far apart the passes are
 * (`separation`: 0 on the same road, within `SAME_ROAD` meters, otherwise
 * rounded to a quarter of a doubling) and on which side of its own direction
 * the pass lies away from the other (`side`: 1 right, -1 left).
 */
/**
 * The runs of samples within `NEAR_ROAD` meters of an opposite pass, at
 * least `MIN_RANGE` long (crossings are too short), each sample with its
 * nearest opposite match and the median distance to the other pass around
 * it, smoothed so a carriageway's wobble does not cut it into pieces.
 */
function passRuns(segments: Coord[][]) {
  const found = oppositeMatches(segments, NEAR_ROAD, (s, other, around) =>
    Math.min(
      meters(s.coord, other.coord),
      ...around.map((a) => toSegment(s.coord, other.coord, a.coord)),
    ),
  );
  if (!found) return null;
  const { samples, matches, total } = found;
  const runs: number[][] = [];
  matches.forEach((list, i) => {
    if (!list.length) return;
    const run = runs.at(-1);
    if (run && run.at(-1) === i - 1) run.push(i);
    else runs.push([i]);
  });
  return {
    samples,
    matches,
    total,
    runs: runs
      .filter(
        (run) =>
          sampleRange(samples[run.at(-1)!], total).to -
            sampleRange(samples[run[0]], total).from >=
          MIN_RANGE,
      )
      .map((run) => {
        const nearest = run.map((i) =>
          matches[i].reduce((a, b) => (b.distance < a.distance ? b : a)),
        );
        const distances = run.map((_, k) =>
          median(
            nearest
              .slice(Math.max(0, k - SMOOTH), k + SMOOTH + 1)
              .map((m) => m.distance),
          ),
        );
        return { run, nearest, distances };
      }),
  };
}

export function passRangesOf(segments: Coord[][]): Range[] {
  const found = passRuns(segments);
  if (!found) return [];
  const { samples, matches, total } = found;
  const out: Range[] = [];
  for (const { run, nearest, distances } of found.runs) {
    const pieces: Range[] = [];
    run.forEach((i, k) => {
      const s = samples[i];
      const window = nearest.slice(Math.max(0, k - SMOOTH), k + SMOOTH + 1);
      const distance = distances[k];
      const separation =
        distance <= SAME_ROAD
          ? 0
          : 2 ** (Math.round(Math.log2(distance) * 4) / 4);
      const side: 1 | -1 =
        separation === 0 ||
        window.reduce(
          (n, m, j) =>
            n +
            sideOf(
              samples[run[Math.max(0, k - SMOOTH) + j]].coord,
              samples[run[Math.max(0, k - SMOOTH) + j]].bearing!,
              m.other.coord,
            ),
          0,
        ) > 0
          ? 1
          : -1;
      const kind = matches[i].some((m) => m.other.at < s.at)
        ? 'later'
        : 'first';
      const { from, to } = sampleRange(s, total);
      const previous = pieces.at(-1);
      if (
        previous &&
        previous.kind === kind &&
        previous.separation === separation &&
        previous.side === side
      )
        previous.to = to;
      else pieces.push({ from, to, kind, repeated: true, separation, side });
    });
    // A piece too short to read joins the one before it (or after it).
    const joined: Range[] = [];
    for (const piece of pieces) {
      const previous = joined.at(-1);
      if (previous && piece.to - piece.from < MIN_RANGE) previous.to = piece.to;
      else if (previous && previous.to - previous.from < MIN_RANGE)
        joined[joined.length - 1] = { ...piece, from: previous.from };
      else joined.push(piece);
    }
    out.push(...joined);
  }
  return out;
}

/**
 * How close (meters) two opposite passes must stay for the planner map to
 * say they are one road used both ways, with its two-way arrows: the points
 * of one lie on the line of the other, as a router puts both ways of an
 * undivided road, wherever each pass has its points (#467). Passes farther
 * apart, a tight bend of a one-way road or a return recorded a few meters
 * off by GPS among them, keep each its own arrows rather than claim to be
 * the same road; the colorings still treat them as one (`SAME_ROAD`).
 */
const COINCIDENT = 1;

/**
 * The stretches where a route runs back over its own line, within
 * `COINCIDENT` meters of an opposite pass (the median around each sample,
 * as `passRangesOf` measures it), at least `MIN_RANGE` long.
 */
export function coincidentRangesOf(segments: Coord[][]): Range[] {
  const found = passRuns(segments);
  if (!found) return [];
  const out: Range[] = [];
  for (const { run, distances } of found.runs) {
    let open: Range | null = null;
    run.forEach((i, k) => {
      const { from, to } = sampleRange(found.samples[i], found.total);
      if (distances[k] > COINCIDENT) open = null;
      else if (open) open.to = to;
      else out.push((open = { from, to, kind: 'coincident', repeated: true }));
    });
  }
  return out.filter((r) => r.to - r.from >= MIN_RANGE);
}

/** How far apart two passes of the same road may be for weather labels. */
const PASS_NEAR = 50;
export type Pass = 'outbound' | 'return';

/**
 * Which pass over a road used both ways a point belongs to: `return` when an
 * earlier part of the track (at least 200 m before) runs within 50 m of it in
 * the opposite direction, `outbound` when a later part does, otherwise null.
 * Uses the same direction rule as the out-and-back lines.
 */
export function passOf(
  index: TrackIndex,
  distance: number,
  coord: Coord,
  bearing: number | null | undefined,
): Pass | null {
  if (bearing === null || bearing === undefined || !index.edges.length)
    return null;
  let later = false;
  for (let at = 0; at <= index.total; at += SAMPLE) {
    if (Math.abs(at - distance) < MIN_APART) continue;
    const point = pointAtDistance(index, at)!;
    if (
      point.bearing !== null &&
      angleBetween(point.bearing, bearing) > OPPOSITE &&
      meters(point.coord, coord) <= PASS_NEAR
    ) {
      if (at < distance) return 'return';
      later = true;
    }
  }
  return later ? 'outbound' : null;
}

const passCache = new WeakMap<Route, Map<string, Pass | null>>();
/** Passes of weather samples on a route, computed once per route and sample. */
export function weatherPasses(
  route: Route,
  samples: { distance: number; coord: Coord; bearing?: number | null }[],
): (Pass | null)[] {
  let known = passCache.get(route);
  if (!known) {
    known = new Map();
    passCache.set(route, known);
  }
  let index: TrackIndex | null = null;
  return samples.map((s) => {
    const key = `${s.distance}|${s.bearing}`;
    if (!known.has(key)) {
      index ??= indexTrack(route.segments);
      known.set(key, passOf(index, s.distance, s.coord, s.bearing));
    }
    return known.get(key)!;
  });
}

const cache = new WeakMap<Route, Range[]>();
/** Repeated ranges of a route, computed once per route object. */
function repeatsFor(route: Route): Range[] {
  let ranges = cache.get(route);
  if (!ranges) {
    ranges = repeatedRanges(route.segments);
    cache.set(route, ranges);
  }
  return ranges;
}

const passes = new WeakMap<Route, Range[]>();
/** The planner map's passes of a route (`passRangesOf`), once per route object. */
export function passesFor(route: Route): Range[] {
  let ranges = passes.get(route);
  if (!ranges) {
    ranges = passRangesOf(route.segments);
    passes.set(route, ranges);
  }
  return ranges;
}

/** Splits ranges at repeated-stretch boundaries, flagging the repeated parts. */
export function splitByRepeat(ranges: Range[], repeated: Range[]): Range[] {
  const out: Range[] = [];
  for (const range of ranges) {
    let position = range.from;
    for (const r of repeated) {
      if (r.to <= position || r.from >= range.to) continue;
      if (r.from > position)
        out.push({ ...range, from: position, to: r.from, repeated: false });
      const end = Math.min(range.to, r.to);
      out.push({
        ...range,
        from: Math.max(position, r.from),
        to: end,
        repeated: true,
        ...(r.separation !== undefined && {
          separation: r.separation,
          side: r.side,
        }),
      });
      position = end;
    }
    if (position < range.to)
      out.push({ ...range, from: position, to: range.to, repeated: false });
  }
  return out;
}

/** Distance between direction arrows on screen (CSS pixels). */
const ARROW_SPACING = 90;
const ARROW = 'route-arrow',
  TWO_WAY = 'route-arrow-two-way';

const lengths = new WeakMap<Route, number>();
/** The route's length along its segments, meters, once per route object. */
function lengthOf(route: Route): number {
  let total = lengths.get(route);
  if (total === undefined) {
    total = route.segments.reduce(
      (sum, s) => sum + s.slice(1).reduce((n, c, i) => n + meters(s[i], c), 0),
      0,
    );
    lengths.set(route, total);
  }
  return total;
}

/**
 * The route as drawn, from `from` to `to` meters along it (the whole route
 * by default): one piece per stretch, those travelled twice in opposite
 * directions flagged, so they draw as offset parallel lines.
 */
export function routePieces(
  route: Route,
  from = 0,
  to = Infinity,
): { repeated: boolean; coords: Coord[] }[] {
  const repeated = repeatsFor(route);
  const total = lengthOf(route);
  if (!repeated.length && from <= 0 && to >= total)
    return route.segments.map((coords) => ({ repeated: false, coords }));
  const end = Math.min(to, total);
  if (end <= from) return [];
  return sliceInOrder(
    route.segments,
    splitByRepeat([{ from, to: end, kind: 'route' }], repeated),
  ).map(({ repeated, coords }) => ({ repeated, coords }));
}

const coincident = new WeakMap<Route, Range[]>();
/** A route's `coincidentRangesOf`, once per route object. */
function coincidentFor(route: Route): Range[] {
  let ranges = coincident.get(route);
  if (!ranges) {
    ranges = coincidentRangesOf(route.segments);
    coincident.set(route, ranges);
  }
  return ranges;
}

/**
 * The route for the planner map's arrows, as runs that each carry one kind
 * of arrow: `two` (two-way) on the first pass over a road the route takes
 * back over its own line (`coincidentRangesOf`), none on its later pass,
 * and every other stretch its own one-way arrows: distinct carriageways,
 * roads that only come near on screen and passes a few meters apart that
 * the colorings draw as one road included. Being close changes how the
 * colorings draw, never what the arrows say (#467).
 */
export function arrowRuns(route: Route): { two: boolean; coords: Coord[] }[] {
  const ranges = passesFor(route);
  const kinds = splitByRepeat(
    splitByRepeat([{ from: 0, to: lengthOf(route), kind: 'one' }], ranges).map(
      (piece): Range => {
        if (!piece.repeated || piece.separation)
          return { from: piece.from, to: piece.to, kind: 'one' };
        const pass = ranges.find(
          (r) => r.from <= piece.from && piece.to <= r.to,
        )!;
        return {
          from: piece.from,
          to: piece.to,
          kind: pass.kind === 'first' ? 'two' : 'none',
        };
      },
    ),
    coincidentFor(route),
  ).map((piece): Range =>
    piece.repeated || piece.kind === 'one' ? piece : { ...piece, kind: 'one' },
  );
  // One run per kind, so arrows keep their spacing across the pieces the
  // colorings cut.
  const runs: Range[] = [];
  for (const piece of kinds) {
    const last = runs.at(-1);
    if (last && last.kind === piece.kind) last.to = piece.to;
    else runs.push({ from: piece.from, to: piece.to, kind: piece.kind });
  }
  return sliceInOrder(route.segments, runs)
    .filter(({ kind }) => kind !== 'none')
    .map(({ kind, coords }) => ({ two: kind === 'two', coords }));
}

/**
 * Closest two arrows come on screen, CSS pixels: the diagonal of the widest
 * arrow image (20 x 14), so no two ever cover each other, however turned.
 */
const ARROW_APART = Math.hypot(20, 14);
/** How far an arrow may move along its line to keep clear of the others. */
const ARROW_SHIFTS = Array.from({ length: ARROW_SPACING + 1 }, (_, i) =>
  i % 2 ? (i + 1) / 2 : -i / 2,
);
/** Highest zoom whose arrows `placeArrows` places; MapLibre places the rest. */
const PLACED_ZOOM = 15;

/** Web Mercator pixels of a coordinate at `scale` pixels around the world. */
function project([lat, lon]: Coord, scale: number): [number, number] {
  const sin = Math.sin((lat * Math.PI) / 180);
  return [
    ((lon + 180) / 360) * scale,
    (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  ];
}

/**
 * Where the arrows of `runs` sit at a zoom: every `ARROW_SPACING` pixels
 * along each run, none closer than `ARROW_APART` to another on screen. An
 * arrow that would come too close, in a tight bend or beside another pass,
 * moves along its own line to the nearest clear spot, and only where none
 * is left within half the spacing is it dropped. The spacing leaves room
 * for another pass's arrow between two of one (`ARROW_SPACING` is more than
 * twice `ARROW_APART`), so a pass beside another keeps its arrows, taking
 * the gaps; only where three or more lines cover each other do some go.
 * `rotate` turns the image (pointing right) along the route, in degrees
 * clockwise.
 */
export function placeArrows(
  runs: { two: boolean; coords: Coord[] }[],
  zoom: number,
): { two: boolean; coord: Coord; rotate: number }[] {
  const scale = 512 * 2 ** zoom;
  const lines = runs.map(({ two, coords }) => {
    const points = coords.map((c) => project(c, scale));
    const along = [0];
    for (let i = 1; i < points.length; i++)
      along.push(
        along[i - 1] +
          Math.hypot(
            points[i][0] - points[i - 1][0],
            points[i][1] - points[i - 1][1],
          ),
      );
    return { two, coords, points, along };
  });
  const wanted: { line: number; at: number }[] = [];
  lines.forEach(({ along }, line) => {
    for (let at = ARROW_SPACING / 2; at < along.at(-1)!; at += ARROW_SPACING)
      wanted.push({ line, at });
  });
  const cells = new Map<string, [number, number][]>();
  const cellOf = (x: number, y: number) =>
    `${Math.floor(x / ARROW_APART)} ${Math.floor(y / ARROW_APART)}`;
  const clear = ([x, y]: [number, number]) => {
    const cx = Math.floor(x / ARROW_APART),
      cy = Math.floor(y / ARROW_APART);
    for (let i = cx - 1; i <= cx + 1; i++)
      for (let j = cy - 1; j <= cy + 1; j++)
        for (const [px, py] of cells.get(`${i} ${j}`) ?? [])
          if (Math.hypot(px - x, py - y) < ARROW_APART) return false;
    return true;
  };
  const out: { two: boolean; coord: Coord; rotate: number }[] = [];
  for (const { line, at } of wanted) {
    const { two, coords, points, along } = lines[line];
    const length = along.at(-1)!;
    for (const shift of ARROW_SHIFTS) {
      const spot = at + shift;
      if (spot < 0 || spot > length) continue;
      // The first point at or past the spot ends its stretch of the line.
      let low = 1,
        high = along.length - 1;
      while (low < high) {
        const middle = (low + high) >> 1;
        if (along[middle] < spot) low = middle + 1;
        else high = middle;
      }
      const i = low,
        [a, b] = [points[i - 1], points[i]],
        span = along[i] - along[i - 1];
      if (!(span > 0)) continue;
      const t = (spot - along[i - 1]) / span;
      const point: [number, number] = [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
      ];
      if (!clear(point)) continue;
      const key = cellOf(...point);
      cells.set(key, [...(cells.get(key) ?? []), point]);
      const [c, d] = [coords[i - 1], coords[i]];
      out.push({
        two,
        coord: [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t],
        rotate: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
      });
      break;
    }
  }
  return out;
}

/**
 * The whole route as `routePieces` draws it, cut every `length` meters, each
 * piece tagged with the index of its stretch (`chunk`), so a map can show
 * the stretches behind and ahead by filtering instead of sending the track
 * again.
 */
export function routeChunks(
  route: Route,
  length: number,
): { chunk: number; repeated: boolean; coords: Coord[] }[] {
  const chunks = [];
  for (let chunk = 0; chunk * length < lengthOf(route); chunk++)
    for (const piece of routePieces(
      route,
      chunk * length,
      (chunk + 1) * length,
    ))
      chunks.push({ chunk, ...piece });
  return chunks;
}

/** A white chevron pointing along the line (right), with a dark halo. */
function arrowImage(): ImageData {
  const size = 28;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.lineCap = ctx.lineJoin = 'round';
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(11, 7);
    ctx.lineTo(18, 14);
    ctx.lineTo(11, 21);
    ctx.stroke();
  };
  ctx.strokeStyle = '#0b2f27';
  ctx.lineWidth = 7;
  path();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3.5;
  path();
  return ctx.getImageData(0, 0, size, size);
}
/**
 * Two white chevrons pointing away from each other along the line, with a
 * dark halo: a road used both ways.
 */
function twoWayImage(): ImageData {
  const width = 40,
    height = 28;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.lineCap = ctx.lineJoin = 'round';
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(14, 7);
    ctx.lineTo(7, 14);
    ctx.lineTo(14, 21);
    ctx.moveTo(26, 7);
    ctx.lineTo(33, 14);
    ctx.lineTo(26, 21);
    ctx.stroke();
  };
  ctx.strokeStyle = '#0b2f27';
  ctx.lineWidth = 7;
  path();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3.5;
  path();
  return ctx.getImageData(0, 0, width, height);
}
const isOn = (key: PreferenceKey, fallback: boolean) => {
  const value = readPreference(key);
  return value === null ? fallback : value === 'true';
};

export function setupRouteMarks(
  map: PlannerMap,
  deps: { route: () => Route | null },
) {
  map.image(ARROW, arrowImage);
  map.image(TWO_WAY, twoWayImage);
  // Arrows along the route: placed here up to PLACED_ZOOM, each zoom's set
  // shown until the next, so none crowd another in a bend or beside another
  // pass; MapLibre spaces them along the line above. A road the route takes
  // back the same way carries two-way arrows on its first pass and none on
  // the later; every other stretch its own (#467).
  const layout = {
    'icon-image': ['case', ['get', 'two'], TWO_WAY, ARROW],
    'icon-size': 1,
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
    'icon-rotation-alignment': 'map',
  } satisfies SymbolLayerSpecification['layout'];
  const setLines = map.overlay('rg-marks', RANK.marks, () => [
    ...Array.from(
      { length: PLACED_ZOOM + 1 },
      (_, zoom): Omit<SymbolLayerSpecification, 'source'> => ({
        id: `rg-arrows-${zoom}`,
        type: 'symbol',
        ...(zoom > 0 && { minzoom: zoom }),
        maxzoom: zoom + 1,
        filter: ['==', ['get', 'zoom'], zoom],
        layout: { ...layout, 'icon-rotate': ['get', 'rotate'] },
      }),
    ),
    {
      id: 'rg-arrows',
      type: 'symbol',
      minzoom: PLACED_ZOOM + 1,
      filter: ['==', ['geometry-type'], 'LineString'],
      layout: {
        ...layout,
        'symbol-placement': 'line',
        'symbol-spacing': ARROW_SPACING,
      },
    } satisfies Omit<SymbolLayerSpecification, 'source'>,
  ]);
  const settings = {
    arrows: isOn(PREFERENCE.routeArrows, true),
    weather: isOn(PREFERENCE.weatherMarkers, true),
  };
  // Hiding weather icons keeps the cards and the forecast, and takes the
  // markers out of focus and screen readers too.
  const showWeather = () =>
    map.container.classList.toggle('hide-weather', !settings.weather);
  showWeather();

  const group = document.createElement('div');
  group.className = 'marks-group';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-labelledby', 'marks-heading');
  const heading = document.createElement('p');
  heading.id = 'marks-heading';
  heading.className = 'coloring-heading';
  heading.textContent = 'Route marks';
  group.append(heading);
  for (const [id, key, label] of [
    ['arrows', PREFERENCE.routeArrows, 'Direction arrows'],
    ['weather', PREFERENCE.weatherMarkers, 'Weather on the map'],
  ] as const) {
    const wrapper = document.createElement('label');
    wrapper.className = 'check switch-row';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = `marks-${id}`;
    input.setAttribute('role', 'menuitemcheckbox');
    input.checked = settings[id];
    input.setAttribute('aria-checked', String(input.checked));
    const text = document.createElement('span');
    text.textContent = label;
    input.onchange = () => {
      settings[id] = input.checked;
      input.setAttribute('aria-checked', String(input.checked));
      writePreference(key, String(input.checked));
      showWeather();
      draw();
    };
    // Drawn as a switch beside the name (#308); the checkbox stays the
    // control, hidden from sight.
    const knob = document.createElement('span');
    knob.className = 'switch';
    knob.setAttribute('aria-hidden', 'true');
    wrapper.append(input, text, knob);
    group.append(wrapper);
  }
  $('layers-menu').append(group);

  function draw() {
    const route = deps.route();
    if (!route || !settings.arrows) return setLines([]);
    const runs = arrowRuns(route);
    setLines([
      ...runs.map(({ two, coords }) => lineFeature(coords, { two })),
      ...Array.from({ length: PLACED_ZOOM + 1 }, (_, zoom) =>
        placeArrows(runs, zoom).map(({ two, coord, rotate }) =>
          pointFeature(coord, { zoom, two, rotate }),
        ),
      ).flat(),
    ]);
  }
  return { refresh: draw };
}
