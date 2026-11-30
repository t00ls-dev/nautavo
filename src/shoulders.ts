import {
  edgeKindRanges,
  kindLength,
  type EdgeRange,
  type KindRange,
} from './road-attributes';

/**
 * Road shoulders along the route (#50), from the road attributes Valhalla
 * matched (`src/road-attributes.ts`): stretches with a shoulder mapped in
 * OpenStreetMap, and the rest, where none is mapped. Valhalla cannot tell a
 * road without a shoulder from one whose shoulder was never mapped, so the
 * rest is "not mapped", never "no shoulder". Pure.
 */

/** A mapped shoulder, or the ordinary road (pale, as in Crossings). */
export type ShoulderKind = 'shoulder' | 'road';

/** Display order, with English source labels (translated by the DOM). */
export const SHOULDER_KINDS: { kind: ShoulderKind; label: string }[] = [
  { kind: 'shoulder', label: 'With shoulder' },
  { kind: 'road', label: 'Not mapped' },
];

/** Ranges covering the whole route (`total` meters). */
export const shoulderRanges = (
  edges: EdgeRange[],
  total: number,
): KindRange<ShoulderKind>[] =>
  edgeKindRanges(
    edges,
    total,
    (edge) => (edge.shoulder ? 'shoulder' : 'road'),
    'road',
  );

/** Meters of the route with a mapped shoulder. */
export const shoulderLength = (ranges: KindRange<ShoulderKind>[]): number =>
  kindLength(ranges, 'shoulder');
