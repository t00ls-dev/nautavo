import type { IconName } from './icons';
import type { Range } from './route-overlays';

/**
 * Attention (#43): the stretches of a route worth a look before leaving,
 * a summary of the Grade, Surface and Daylight colorings: it reads the
 * ranges they already have, from the same requests and caches, with no
 * request or classification of its own: steep grades (Grade's 8% class),
 * unpaved roads and stretches with no surface data (Surface) and the dark
 * (Daylight). Pure; no DOM or network.
 */

export type AttentionKind = 'steep' | 'unpaved' | 'night' | 'no-data';

/**
 * Legend order, which is also the drawing priority where stretches overlap:
 * a steep unpaved road in the dark is drawn steep, and still counted in all
 * three. English source labels, translated by the DOM.
 */
export const ATTENTION_KINDS: {
  kind: AttentionKind;
  label: string;
  /** Its icon where the stretches are listed (the printed route). */
  icon: IconName;
}[] = [
  { kind: 'steep', label: 'Steep grade (8%+)', icon: 'slope-up' },
  { kind: 'unpaved', label: 'Unpaved', icon: 'surface' },
  { kind: 'night', label: 'Dark', icon: 'sunset' },
  { kind: 'no-data', label: 'No surface data', icon: 'help' },
];

/** The rest of the route, drawn pale under the stretches. */
const ROAD = 'road';

export type Stretch = { from: number; to: number };

/** Ranges joined where they touch, in route order. */
function joinStretches(ranges: Stretch[]): Stretch[] {
  const sorted = [...ranges]
    .filter((r) => r.to > r.from)
    .sort((a, b) => a.from - b.from);
  const out: Stretch[] = [];
  for (const r of sorted) {
    const last = out.at(-1);
    if (last && r.from <= last.to) last.to = Math.max(last.to, r.to);
    else out.push({ from: r.from, to: r.to });
  }
  return out;
}

/** Along-track ranges with a kind, as the Grade, Surface and Daylight colorings draw them. */
type KindRanges = { from: number; to: number; kind: string }[];

/**
 * The stretches of each kind, read from the ranges the Grade, Surface and
 * Daylight colorings already have (null while one is not loaded): no
 * threshold or class of its own.
 */
export function attentionStretches(sources: {
  grade: KindRanges | null;
  surface: KindRanges | null;
  daylight: KindRanges | null;
}): Record<AttentionKind, Stretch[]> {
  const of = (ranges: KindRanges | null, ...kinds: string[]) =>
    joinStretches((ranges ?? []).filter((r) => kinds.includes(r.kind)));
  return {
    steep: of(sources.grade, 'steep-up', 'steep-down'),
    unpaved: of(sources.surface, 'unpaved'),
    night: of(sources.daylight, 'night'),
    'no-data': of(sources.surface, 'unknown'),
  };
}

/**
 * The coloring's ranges over a route `total` meters long: each piece takes
 * the first kind of `ATTENTION_KINDS` that covers it, and the rest is road.
 */
export function attentionRanges(
  stretches: Partial<Record<AttentionKind, Stretch[]>>,
  total: number,
): Range[] {
  const kinds = ATTENTION_KINDS.map(({ kind }) => kind).filter(
    (kind) => stretches[kind]?.length,
  );
  const cuts = [
    ...new Set([
      0,
      total,
      ...kinds.flatMap((kind) =>
        stretches[kind]!.flatMap((r) => [r.from, r.to]),
      ),
    ]),
  ]
    .filter((x) => x >= 0 && x <= total)
    .sort((a, b) => a - b);
  const out: Range[] = [];
  for (let i = 1; i < cuts.length; i++) {
    const from = cuts[i - 1],
      to = cuts[i],
      middle = (from + to) / 2;
    if (to <= from) continue;
    const kind =
      kinds.find((k) =>
        stretches[k]!.some((r) => r.from <= middle && middle < r.to),
      ) ?? ROAD;
    const last = out.at(-1);
    if (last && last.kind === kind && last.to === from) last.to = to;
    else out.push({ from, to, kind });
  }
  return out;
}

/** How far ahead navigation names the next stretch, meters. */
export const ATTENTION_AHEAD = 1000;

/**
 * The stretch navigation names (#43): the steep or unpaved stretch the
 * traveler is on, with what is left of it, else the nearest that starts
 * within `ATTENTION_AHEAD`, with the distance to it; null otherwise. The
 * dark has its own chip (the sunset ahead) and missing surface data is no
 * warning on the way, so neither is named. `progress` is along the planned
 * route, in meters.
 */
export function attentionAhead(
  stretches: Partial<Record<AttentionKind, Stretch[]>>,
  progress: number,
): { kind: 'steep' | 'unpaved'; inside: boolean; distance: number } | null {
  let best: {
    kind: 'steep' | 'unpaved';
    inside: boolean;
    distance: number;
  } | null = null;
  for (const kind of ['steep', 'unpaved'] as const)
    for (const r of stretches[kind] ?? []) {
      const inside = r.from <= progress && progress < r.to;
      const distance = inside ? r.to - progress : r.from - progress;
      if (!inside && (distance < 0 || distance > ATTENTION_AHEAD)) continue;
      // On a stretch beats one ahead; then the nearest, in legend order.
      if (
        !best ||
        (inside && !best.inside) ||
        (inside === best.inside && !inside && distance < best.distance)
      )
        best = { kind, inside, distance };
    }
  return best;
}
