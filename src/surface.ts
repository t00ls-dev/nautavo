import {
  edgeKindRanges,
  kindLength,
  type EdgeRange,
  type KindRange,
  type Surface,
} from './road-attributes';

/**
 * Road surface along the route, from the Valhalla edge attributes: categories,
 * along-track ranges with unknown gaps, totals and the stretches worth
 * checking. Pure; no DOM or network.
 */

/**
 * Two kinds, the question travelers ask (paved or not), plus unknown for
 * stretches no road was matched to.
 */
export type SurfaceKind = 'paved' | 'unpaved' | 'unknown';

/** Display order, with English source labels (translated by the DOM). */
export const SURFACE_KINDS: { kind: SurfaceKind; label: string }[] = [
  { kind: 'paved', label: 'Paved' },
  { kind: 'unpaved', label: 'Unpaved' },
  { kind: 'unknown', label: 'Unknown' },
];

/**
 * Valhalla's surfaces: asphalt, concrete, paving stones and cobblestones are
 * paved; compacted, gravel (also the generic `surface=unpaved`), dirt, path
 * and impassable are not.
 */
const KIND: Record<Surface, SurfaceKind> = {
  paved_smooth: 'paved',
  paved: 'paved',
  paved_rough: 'paved',
  compacted: 'unpaved',
  gravel: 'unpaved',
  dirt: 'unpaved',
  path: 'unpaved',
  impassable: 'unpaved',
};

export type SurfaceRange = KindRange<SurfaceKind>;

/** Ranges covering the whole route (`total` meters), gaps as unknown. */
export const surfaceRanges = (
  edges: EdgeRange[],
  total: number,
): SurfaceRange[] =>
  edgeKindRanges(
    edges,
    total,
    (edge) => (edge.surface ? KIND[edge.surface] : 'unknown'),
    'unknown',
  );

/** Length per kind in display order, only kinds present. */
export function surfaceTotals(
  ranges: SurfaceRange[],
): { kind: SurfaceKind; label: string; length: number }[] {
  return SURFACE_KINDS.map((k) => ({
    ...k,
    length: kindLength(ranges, k.kind),
  })).filter((k) => k.length > 0);
}
