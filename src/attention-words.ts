import type { AttentionKind } from './attention';
import { distanceLabel } from './units';
import { distanceUnits } from './unit-preferences';

type Stretch = { from: number; to: number };

/**
 * What the Attention row (#43) knows of the route shown: the stretches of
 * the loaded data only (`grades` and `surface` false until the Grade,
 * Surface or Attention coloring, or Show ascent, has loaded them), the dark
 * part of the trip, calculated on the device, and whether the route may use
 * unpaved roads although Avoid unpaved roads is on (OSRM answered after
 * Valhalla failed, #38).
 */
export type AttentionSummary = {
  stretches: Record<AttentionKind, Stretch[]>;
  grades: boolean;
  surface: boolean;
  dark: { distance: number; advice: string | null } | null;
  /** Whether the dark was checked: only with a departure (#449). */
  daylight: boolean;
  mayBeUnpaved: boolean;
};

const length = (list: Stretch[]) => list.reduce((n, r) => n + r.to - r.from, 0);

/** What the row says: its findings, each whole, or a line, then the advice. */
export function attentionWords(summary: AttentionSummary, locale: string) {
  const units = distanceUnits();
  const distance = (meters: number) => distanceLabel(meters, units, locale);
  const { stretches, grades, surface, dark, daylight } = summary;
  const steep = stretches.steep.length;
  const facts = [
    ...(grades && steep
      ? [`${steep} ${steep === 1 ? 'steep grade' : 'steep grades'}`]
      : []),
    ...(surface && stretches.unpaved.length
      ? [`${distance(length(stretches.unpaved))} unpaved`]
      : []),
    ...(surface && stretches['no-data'].length
      ? [`${distance(length(stretches['no-data']))} without surface data`]
      : []),
    ...(dark ? [`${distance(dark.distance)} in the dark`] : []),
  ];
  const mayBeUnpaved = summary.mayBeUnpaved && !surface;
  return {
    facts,
    lines: [
      ...(facts.length
        ? []
        : [
            // Only what was checked: without a departure, nothing of the dark.
            grades && surface
              ? daylight
                ? 'No steep, unpaved or dark stretch on this route.'
                : 'No steep or unpaved stretch on this route.'
              : 'Steep grades, unpaved roads and the dark',
          ]),
      ...(mayBeUnpaved ? ['This route may use unpaved roads.'] : []),
      ...(dark?.advice ? [dark.advice] : []),
    ],
    /** Amber only when there is something to look at. */
    calm: !facts.length && !mayBeUnpaved,
  };
}
