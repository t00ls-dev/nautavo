import { type Activity } from './activity';
import { setupActivityCharts } from './activity-charts';
import { ACTIVITY_GROUP, setupActivityMap } from './activity-map';
import { activitySummary } from './activity-summary';
import type { Coord } from './core';
import { byId as $, text } from './dom';
import { icon } from './icons';
import { type PlannerMap } from './planner-map';

/**
 * The activity view (#156): a recorded activity opened from Import, apart
 * from the route planner. The panel shows its summary, the map its recorded
 * track; the planned route, its points and weather step aside on the map
 * (`PlannerMap.solo`) and are left untouched, so closing the view shows the
 * planner as it was. Times and sensor values stay in page memory: nothing is
 * stored, linked or sent.
 */

export function setupActivityView(deps: {
  map: PlannerMap;
  /** Route coloring, which colors the recorded track while it is open. */
  overlays: { activityChanged(): void; refresh(): void };
  locale: () => string;
  /** Frames the map on the open activity (or the route once closed). */
  fit: () => void;
  replay: (activity: Activity, back: HTMLElement) => void;
  /** Imports the same file as a route, as Import did before activities. */
  useAsRoute: () => void;
  /** The planner's summary and status, shown again on close. */
  restore: () => void;
  status: (message: string) => void;
}) {
  const { map } = deps;
  const drawn = setupActivityMap(map, deps.locale);
  let open: Activity | null = null;
  const play = $<HTMLButtonElement>('activity-replay');
  const charts = setupActivityCharts({
    map,
    locale: deps.locale,
    group: ACTIVITY_GROUP,
  });

  function summary(activity: Activity) {
    const { name, when, peek, stats, values } = activitySummary(
      activity,
      deps.locale(),
    );
    $('activity-stats').replaceChildren(
      ...stats.map(({ label, value, note }) => {
        const item = document.createElement('div');
        const detail = document.createElement('dd');
        detail.append(text('strong', value));
        if (note) detail.append(text('span', note));
        item.append(text('dt', label), detail);
        return item;
      }),
    );
    $('activity-values').replaceChildren(
      ...values.map(([name, label, value]) => {
        const item = document.createElement('li');
        item.append(icon(name), text('span', label), text('b', value));
        return item;
      }),
    );
    $('activity-title').textContent = name;
    $('activity-when').textContent = when;
    $('peek-main').textContent = peek;
    $('peek-name').textContent = name;
  }

  /** Opens an activity; `fileName` names it when the file has no name. */
  function show(activity: Activity, fileName = '') {
    close(false);
    open =
      fileName && !activity.name ? { ...activity, name: fileName } : activity;
    document.body.classList.add('activity-open');
    $('activity').hidden = false;
    play.hidden = false;
    summary(open);
    drawn.show(open);
    deps.overlays.activityChanged();
    charts.open(open);
    drawn.placePeaks();
    deps.status('Activity opened. Its times and values stay on this device.');
    deps.fit();
  }
  function close(restore = true) {
    if (!open) return;
    open = null;
    document.body.classList.remove('activity-open');
    $('activity').hidden = true;
    play.hidden = true;
    drawn.clear();
    charts.clear();
    deps.overlays.activityChanged();
    if (restore) {
      deps.restore();
      deps.fit();
    }
  }

  play.onclick = () => {
    if (open) deps.replay(open, play);
  };
  $('activity-route').onclick = () => {
    close(false);
    deps.useAsRoute();
  };
  $('activity-close').onclick = () => close();
  return {
    show,
    close,
    /** The open activity, or null. */
    current: () => open,
    /** The recorded track to frame while the view is open. */
    coords: (): Coord[] | null => open?.segments.flat() ?? null,
    /** The summary again, after a change of units or language. */
    refresh: () => {
      if (!open) return;
      summary(open);
      drawn.refresh(open);
      charts.refresh(open);
      deps.overlays.refresh();
    },
  };
}
