import type { AttentionKind } from './attention';
import { byId as $, text } from './dom';
import { icon } from './icons';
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

/**
 * The Attention row below the trip line (#43), shown with every route: what
 * is known of its steep grades, unpaved roads, stretches with no surface data
 * and the dark, or what it would check. A tap shows the Attention coloring,
 * the explicit choice that loads the elevation profile and the road
 * attributes; the row itself asks for nothing. It replaces the daylight
 * notice (#305) and the unpaved one (#38), whose advice it keeps. English
 * source text, one text node per phrase, for the DOM translator.
 */
export function setupAttentionRow(show: () => void): void {
  const row = $<HTMLButtonElement>('attention-alert');
  const body = document.createElement('span');
  body.className = 'route-alert-text';
  row.replaceChildren(icon('alert'), body, icon('chevron'));
  row.onclick = show;
}

export function renderAttentionRow(
  summary: AttentionSummary | null,
  locale: string,
): void {
  const row = $<HTMLButtonElement>('attention-alert');
  row.hidden = !summary;
  if (!summary) return;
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
  const lines: HTMLElement[] = [];
  if (facts.length) {
    const list = document.createElement('span');
    list.className = 'route-alert-detail attention-facts';
    // A space between findings, where a line may break; each stays whole.
    facts.forEach((fact, i) =>
      list.append(...(i ? [' '] : []), text('span', fact)),
    );
    lines.push(list);
  } else
    lines.push(
      text(
        'span',
        // Only what was checked: without a departure, nothing of the dark.
        grades && surface
          ? daylight
            ? 'No steep, unpaved or dark stretch on this route.'
            : 'No steep or unpaved stretch on this route.'
          : 'Steep grades, unpaved roads and the dark',
        'route-alert-detail',
      ),
    );
  if (summary.mayBeUnpaved && !surface)
    lines.push(
      text('span', 'This route may use unpaved roads.', 'route-alert-detail'),
    );
  if (dark?.advice) lines.push(text('span', dark.advice, 'route-alert-detail'));
  // Amber only when there is something to look at.
  row.classList.toggle(
    'route-alert-calm',
    !facts.length && !(summary.mayBeUnpaved && !surface),
  );
  row
    .querySelector('.route-alert-text')!
    .replaceChildren(text('span', 'Attention', 'route-alert-title'), ...lines);
}
