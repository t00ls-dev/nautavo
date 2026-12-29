import type { EdgeCrossing, EdgeRange, NodeCrossing } from './road-attributes';

/**
 * Crossings along the route (#39): bridges, tunnels and ferries the route
 * runs on, and the toll booths, gates and border controls it passes, from
 * the road attributes Valhalla matched (`src/road-attributes.ts`). Pure; only
 * what OpenStreetMap maps, never inferred.
 */

export type CrossingKind = EdgeCrossing | NodeCrossing;

/** Display order, with English source labels (translated by the DOM). */
const CROSSING_KINDS: { kind: CrossingKind; label: string }[] = [
  { kind: 'bridge', label: 'Bridge' },
  { kind: 'tunnel', label: 'Tunnel' },
  { kind: 'ferry', label: 'Ferry' },
  { kind: 'toll', label: 'Toll' },
  { kind: 'gate', label: 'Gate' },
  { kind: 'border', label: 'Border' },
];

/** A kind's name, English source text. */
export const crossingLabel = (kind: CrossingKind): string =>
  CROSSING_KINDS.find((known) => known.kind === kind)!.label;

/** A stretch (bridge, tunnel, ferry) or a place (`from` = `to`). */
export interface Crossing {
  kind: CrossingKind;
  /** Along-track meters. */
  from: number;
  to: number;
}

/** Stretches closer than this are one crossing (a bridge split in edges). */
const JOIN = 1;
/** Places of one kind closer than this are one (both directions' booths). */
const SAME_PLACE = 50;

/** The crossings of matched edges, in route order. */
export function crossings(edges: EdgeRange[]): Crossing[] {
  const out: Crossing[] = [];
  const sorted = [...edges].sort((a, b) => a.from - b.from);
  for (const { from, to, edge } of sorted) {
    if (edge.crossing) {
      const last = [...out].reverse().find((c) => c.kind === edge.crossing);
      if (last && from - last.to < JOIN) last.to = Math.max(last.to, to);
      else out.push({ kind: edge.crossing, from, to });
    }
    if (edge.node) {
      const near = out.some(
        (c) =>
          c.kind === edge.node &&
          c.from === c.to &&
          Math.abs(c.from - to) < SAME_PLACE,
      );
      if (!near) out.push({ kind: edge.node, from: to, to });
    }
  }
  return out.sort((a, b) => a.from - b.from);
}

/**
 * Along-track ranges for the route coloring, covering the route (`total`
 * meters): the stretches by kind and the rest as ordinary road ('road', pale,
 * left out of the legend), so the crossings stand out.
 */
export function crossingRanges(
  list: Crossing[],
  total: number,
): { from: number; to: number; kind: string }[] {
  const out: { from: number; to: number; kind: string }[] = [];
  let cursor = 0;
  for (const { from, to, kind } of list) {
    if (to <= from || to <= cursor) continue;
    if (from > cursor) out.push({ from: cursor, to: from, kind: 'road' });
    out.push({ from: Math.max(from, cursor), to, kind });
    cursor = to;
  }
  if (total > cursor) out.push({ from: cursor, to: total, kind: 'road' });
  return out;
}

/** Count and length of each kind present, in display order. */
export function crossingTotals(
  list: Crossing[],
): { kind: CrossingKind; label: string; count: number; length: number }[] {
  return CROSSING_KINDS.flatMap(({ kind, label }) => {
    const found = list.filter((c) => c.kind === kind);
    return found.length
      ? [
          {
            kind,
            label,
            count: found.length,
            length: found.reduce((sum, c) => sum + c.to - c.from, 0),
          },
        ]
      : [];
  });
}

/** Whether a kind is a stretch (with a length) rather than a place. */
export const isStretch = (kind: CrossingKind) =>
  kind === 'bridge' || kind === 'tunnel' || kind === 'ferry';
