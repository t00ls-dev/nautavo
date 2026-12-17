import { meters, type Coord } from './core';
import { indexTrack, pointAtDistance } from './track-position';

/**
 * Elevation profile along the route: sampling plan for the elevation service,
 * a local profile from recorded GPX elevations, and statistics. Pure; no DOM
 * or network.
 */

export interface ProfilePoint {
  /** Along-track distance in meters (GPX segment gaps excluded). */
  at: number;
  ele: number;
  /** Original segment, so either side of a gap can have the same distance. */
  segment?: number;
  /** Starts a new GPX segment: never draw or climb across the gap. */
  gap?: boolean;
}
export interface ElevationStats {
  min: number;
  max: number;
  mean: number;
  ascent: number;
  descent: number;
}

/** Terrain model samples or recorded GPS elevations: they need different filtering. */
export type ElevationSource = 'terrain' | 'recorded';
/**
 * Window for grades, meters (steepest climb grade, route coloring). The 90 m
 * terrain model inflates short grades (slopes beside the road, viaducts), so
 * it uses a longer one.
 */
export const GRADE_WINDOW: Record<ElevationSource, number> = {
  terrain: 500,
  recorded: 100,
};

const MAX_SAMPLES = 300,
  /**
   * Median window for terrain samples, in meters. The 90 m surface model adds
   * trees, buildings and cell steps that look like short climbs; this window
   * was calibrated against recorded activities on hilly and rolling routes.
   */
  TERRAIN_WINDOW = 850,
  /** Median window for recorded GPS elevations, in points. */
  RECORDED_POINTS = 5;
/** Ascent/descent ignore changes smaller than this (noise), in meters. */
const THRESHOLD: Record<ElevationSource, number> = {
  terrain: 2,
  recorded: 0.3,
};

/** Smallest sample spacing, meters; larger ones grow by 2^(1/8) (about 9%). */
const MIN_SPACING = 100;

/**
 * Points to query: evenly spaced within each leg between route points, plus
 * leg and segment ends, at most about 300. The spacing comes from a fixed
 * ladder (100 m × 2^(k/8)), so a small edit keeps it; spacing restarts at each
 * route point, so editing one point leaves the samples of the other legs
 * identical and they come from the cache.
 *
 * `legs` are along-track distances of the route points (leg boundaries).
 */
export function samplePlan(
  segments: Coord[][],
  legs: number[] = [],
): { at: number; coord: Coord; segment: number; gap: boolean }[] {
  const index = indexTrack(segments);
  if (!index.edges.length) return [];
  // Use the track index's cumulative edge distances. Summing each segment
  // separately first can round a break to the wrong side of the gap.
  const breaks = new Map<number, { coord: Coord; segment: number }>();
  index.edges.forEach((edge, i) => {
    const previous = index.edges[i - 1];
    if (previous && previous.segment !== edge.segment)
      breaks.set(edge.from, { coord: previous.b, segment: previous.segment });
  });
  const bounds = [
    ...new Set(
      [0, ...legs, ...breaks.keys(), index.total]
        .filter((d) => d >= 0 && d <= index.total)
        .sort((a, b) => a - b),
    ),
  ];
  let spacing = MIN_SPACING;
  const count = (step: number) =>
    bounds
      .slice(1)
      .reduce((n, end, i) => n + Math.ceil((end - bounds[i]) / step), 1);
  for (let k = 1; count(spacing) > MAX_SAMPLES; k++)
    spacing = MIN_SPACING * 2 ** (k / 8);
  const marks = new Set<number>(bounds);
  bounds.slice(1).forEach((end, i) => {
    for (let at = bounds[i] + spacing; at < end - 1; at += spacing)
      marks.add(at);
  });
  // A break has two real samples at the same distance, ordered as travelled.
  return [...marks]
    .sort((a, b) => a - b)
    .flatMap((at) => {
      const previous = breaks.get(at);
      const { coord, segment } = pointAtDistance(index, at)!;
      const next = { at, coord, segment, gap: !!previous };
      return previous ? [{ at, ...previous, gap: false }, next] : [next];
    });
}

/**
 * The samples with a value, as profile points. A dropped sample that starts
 * a segment passes its break to the next kept one, so the profile never
 * joins two segments (#448).
 */
export function knownSamples(
  plan: { at: number; segment: number; gap: boolean }[],
  values: (number | null)[],
): ProfilePoint[] {
  let gap = false;
  return plan.flatMap((p, i) => {
    gap ||= p.gap;
    const ele = values[i];
    if (ele === null || ele === undefined) return [];
    const point = {
      at: p.at,
      ele,
      segment: p.segment,
      ...(gap ? { gap: true } : {}),
    };
    gap = false;
    return [point];
  });
}

/**
 * The elevation of every track point, from a profile sampled along it: each
 * point takes the value between the samples on either side, by distance, and
 * points before the first or after the last sample take its value. Only the
 * samples of the point's own segment count, so a segment never takes the
 * next one's height across a gap (#448); a segment with none has no
 * elevation. Used by the exports (GPX `<ele>`, TCX `AltitudeMeters`) with no
 * request.
 */
export function trackElevations(
  segments: Coord[][],
  profile: ProfilePoint[],
): (number | null)[][] {
  // The profile in parts, one per run of samples between breaks, each with
  // the segment it starts in. Untagged profiles use the start distance.
  const parts: ProfilePoint[][] = [];
  for (const p of profile)
    if (p.gap || !parts.length) parts.push([p]);
    else parts.at(-1)!.push(p);
  let total = 0;
  return segments.map((segment, s) => {
    const from = total;
    const length = segment
      .slice(1)
      .reduce((n, coord, i) => n + meters(segment[i], coord), 0);
    total += length;
    // A part belongs to the segment it starts in; one starting where the
    // next segment starts is the next one's.
    const last = s === segments.length - 1;
    const part = parts.filter(([first]) => {
      return first.segment !== undefined
        ? first.segment === s
        : first.at >= from && (first.at < from + length || last);
    });
    const own = part.flat();
    let along = from,
      k = 0;
    return segment.map((coord, i) => {
      if (i) along += meters(segment[i - 1], coord);
      if (!own.length) return null;
      while (k < own.length - 1 && own[k + 1].at <= along) k++;
      const a = own[k],
        b = own[Math.min(k + 1, own.length - 1)];
      if (along <= a.at || b.at <= a.at) return round(a.ele);
      if (along >= b.at) return round(b.ele);
      return round(a.ele + ((b.ele - a.ele) * (along - a.at)) / (b.at - a.at));
    });
  });
}
const round = (ele: number) => Math.round(ele * 10) / 10;

/** The profile in parts, one per GPX segment: each `gap` starts a new one. */
export function profileParts(profile: ProfilePoint[]): ProfilePoint[][] {
  const parts: ProfilePoint[][] = [];
  for (const p of profile)
    if (p.gap || !parts.length) parts.push([p]);
    else parts.at(-1)!.push(p);
  return parts;
}

/** Profile from recorded vertex elevations (GPX `<ele>`), skipping gaps in data. */
export function profileFromTrack(
  segments: Coord[][],
  elevations: (number | null)[][],
): ProfilePoint[] {
  const out: ProfilePoint[] = [];
  let total = 0;
  segments.forEach((segment, s) => {
    let first = true;
    segment.forEach((coord, i) => {
      if (i) total += meters(segment[i - 1], coord);
      const ele = elevations[s]?.[i];
      if (ele === null || ele === undefined) return;
      out.push({
        at: total,
        ele,
        segment: s,
        ...(first && s > 0 ? { gap: true } : {}),
      });
      first = false;
    });
  });
  return out;
}

/**
 * Median filter that removes isolated spikes, never across GPX segment gaps.
 * Terrain samples use a distance window (always including the neighbors);
 * recorded elevations use a window of points. Windows are symmetric and
 * shrink at segment ends, which keep their value.
 */
export function smoothProfile(
  profile: ProfilePoint[],
  source: ElevationSource,
): ProfilePoint[] {
  const out: ProfilePoint[] = [];
  let start = 0;
  for (let end = 1; end <= profile.length; end++) {
    if (end < profile.length && !profile[end].gap) continue;
    const part = profile.slice(start, end);
    part.forEach((p, i) => {
      // Window in points on each side, symmetric so the ends keep their value.
      let k: number;
      if (source === 'recorded') k = RECORDED_POINTS >> 1;
      else {
        let before = 0,
          after = 0;
        while (
          i - before > 0 &&
          p.at - part[i - before - 1].at <= TERRAIN_WINDOW / 2
        )
          before++;
        while (
          i + after < part.length - 1 &&
          part[i + after + 1].at - p.at <= TERRAIN_WINDOW / 2
        )
          after++;
        k = Math.max(1, Math.min(before, after));
      }
      k = Math.min(k, i, part.length - 1 - i);
      const from = i - k,
        to = i + k;
      const values = part
        .slice(from, to + 1)
        .map((q) => q.ele)
        .sort((a, b) => a - b);
      out.push({ ...p, ele: values[k] });
    });
    start = end;
  }
  return out;
}

/**
 * Ascent and descent accumulated up to each profile point, with the
 * source's hysteresis threshold and never across GPX segment gaps.
 */
export function cumulativeClimb(
  profile: ProfilePoint[],
  source: ElevationSource,
): { ascent: number; descent: number }[] {
  const threshold = THRESHOLD[source];
  let ascent = 0,
    descent = 0,
    anchor = profile[0]?.ele ?? 0;
  return profile.map((p, i) => {
    if (i === 0 || p.gap) anchor = p.ele;
    else if (p.ele - anchor >= threshold) {
      ascent += p.ele - anchor;
      anchor = p.ele;
    } else if (anchor - p.ele >= threshold) {
      descent += anchor - p.ele;
      anchor = p.ele;
    }
    return { ascent, descent };
  });
}

/** Statistics of a profile already passed through `smoothProfile`. */
export function elevationStats(
  profile: ProfilePoint[],
  source: ElevationSource,
): ElevationStats | null {
  if (!profile.length) return null;
  let min = Infinity,
    max = -Infinity,
    weighted = 0,
    length = 0;
  profile.forEach((p, i) => {
    min = Math.min(min, p.ele);
    max = Math.max(max, p.ele);
    if (i === 0 || p.gap) return;
    const prev = profile[i - 1];
    const d = p.at - prev.at;
    if (d > 0) {
      weighted += ((p.ele + prev.ele) / 2) * d;
      length += d;
    }
  });
  // Hysteresis: a climb or drop counts only once it exceeds the threshold.
  const { ascent, descent } = cumulativeClimb(profile, source).at(-1)!;
  return {
    min,
    max,
    mean: length ? weighted / length : profile[0].ele,
    ascent,
    descent,
  };
}

/** Route coloring by grade: class limits in percent, symmetric. */
const GRADE_CLASSES = { gentle: 3, steep: 8 } as const;
export type GradeClass = 'steep-down' | 'down' | 'flat' | 'up' | 'steep-up';
const gradeClass = (grade: number): GradeClass =>
  grade >= GRADE_CLASSES.steep
    ? 'steep-up'
    : grade >= GRADE_CLASSES.gentle
      ? 'up'
      : grade <= -GRADE_CLASSES.steep
        ? 'steep-down'
        : grade <= -GRADE_CLASSES.gentle
          ? 'down'
          : 'flat';

/**
 * Along-track ranges of a smoothed profile classified by grade, measured over
 * `GRADE_WINDOW` centred on each stretch (the whole part when shorter).
 * Adjacent stretches of one class merge; nothing spans a GPX segment gap.
 */
export function gradeRanges(
  profile: ProfilePoint[],
  source: ElevationSource,
): { from: number; to: number; kind: GradeClass }[] {
  const ranges: { from: number; to: number; kind: GradeClass }[] = [];
  const half = GRADE_WINDOW[source] / 2;
  let start = 0;
  for (let end = 1; end <= profile.length; end++) {
    if (end < profile.length && !profile[end].gap) continue;
    const part = profile.slice(start, end);
    start = end;
    if (part.length < 2) continue;
    const first = part[0].at,
      last = part.at(-1)!.at;
    // Linear elevation at a distance inside the part. Both window ends only
    // move forward, so each keeps its own cursor: linear, not quadratic (#451).
    const cursor = () => {
      let i = 1;
      return (x: number) => {
        while (i < part.length - 1 && part[i].at < x) i++;
        const a = part[i - 1],
          b = part[i];
        return b.at === a.at
          ? b.ele
          : a.ele + ((b.ele - a.ele) * (x - a.at)) / (b.at - a.at);
      };
    };
    const lowAt = cursor(),
      highAt = cursor();
    let previous: (typeof ranges)[number] | undefined;
    for (let i = 1; i < part.length; i++) {
      const from = part[i - 1].at,
        to = part[i].at;
      if (to <= from) continue;
      const middle = (from + to) / 2;
      const low = Math.max(first, middle - half),
        high = Math.min(last, middle + half);
      // Rounded to 0.1 % so floating-point noise cannot flip a class at a limit.
      const grade =
        high > low ? ((highAt(high) - lowAt(low)) / (high - low)) * 100 : 0;
      const kind = gradeClass(Math.round(grade * 10) / 10);
      if (previous && previous.kind === kind && previous.to === from)
        previous.to = to;
      else ranges.push((previous = { from, to, kind }));
    }
  }
  return ranges;
}

/**
 * Highest and lowest points of a profile already passed through
 * `smoothProfile`, so they match the Min and Max statistics. The first one
 * wins on a tie; null for an empty or flat profile.
 */
export function elevationExtremes(
  profile: ProfilePoint[],
): { highest: ProfilePoint; lowest: ProfilePoint } | null {
  if (!profile.length) return null;
  let highest = profile[0],
    lowest = profile[0];
  for (const p of profile) {
    if (p.ele > highest.ele) highest = p;
    if (p.ele < lowest.ele) lowest = p;
  }
  return highest.ele > lowest.ele ? { highest, lowest } : null;
}

/**
 * A terrain profile with tunnels and bridges levelled (#39): the terrain
 * model reads the hill above a tunnel and the valley under a bridge, so
 * inside each stretch (along-track meters, its ends included) the elevation
 * runs straight from the last point before it to the first point after it,
 * as the road does.
 * Points and distances are kept; a stretch across a GPX segment gap, or
 * without a point on both sides, is left as it is.
 */
export function levelStructures(
  profile: ProfilePoint[],
  stretches: { from: number; to: number }[],
): ProfilePoint[] {
  if (!stretches.length) return profile;
  const out = profile.map((p) => ({ ...p }));
  for (const { from, to } of stretches) {
    let before = -1,
      after = -1;
    // Anchored outside the stretch: a point at a portal reads the hill.
    for (let i = 0; i < out.length; i++) {
      if (out[i].at < from) before = i;
      if (out[i].at > to) {
        after = i;
        break;
      }
    }
    if (before < 0 || after < 0 || after - before < 2) continue;
    if (out.slice(before + 1, after + 1).some((p) => p.gap)) continue;
    const a = out[before],
      b = out[after];
    for (let i = before + 1; i < after; i++)
      out[i].ele =
        a.ele + ((b.ele - a.ele) * (out[i].at - a.at)) / (b.at - a.at);
  }
  return out;
}
