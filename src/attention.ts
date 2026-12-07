import type { Range } from './route-overlays';

/**
 * Attention (#43): the stretches of a route worth a look before leaving,
 * gathered from analyses the page already makes, with no request or
 * classification of its own: steep grades (the Grade coloring's 8% class),
 * unpaved roads and stretches with no surface data (Surface), and the dark
 * (Daylight). Pure; no DOM or network.
 */

export type AttentionKind = 'steep' | 'unpaved' | 'night' | 'no-data';

/**
 * Legend order, which is also the drawing priority where stretches overlap:
 * a steep unpaved road in the dark is drawn steep, and still counted in all
 * three. English source labels, translated by the DOM.
 */
export const ATTENTION_KINDS: { kind: AttentionKind; label: string }[] = [
  { kind: 'steep', label: 'Steep grade (8%+)' },
  { kind: 'unpaved', label: 'Unpaved' },
  { kind: 'night', label: 'Dark' },
  { kind: 'no-data', label: 'No surface data' },
];

/** The rest of the route, drawn pale under the stretches. */
const ROAD = 'road';

type Stretch = { from: number; to: number };

/** Ranges joined where they touch, in route order. */
export function joinStretches(ranges: Stretch[]): Stretch[] {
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
