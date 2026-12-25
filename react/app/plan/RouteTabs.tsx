import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { t } from '../../../src/i18n';
import { COMPACT } from '../../../src/panel';
import { tabKeys } from '../../../src/route-tabs';
import { panel, planner } from '../sessions';
import { useMedia, useStore } from '../use-store';
import { Itinerary } from './Itinerary';
import { TABS, type Tab } from './panel-store';
import { WeatherSection } from './WeatherSection';

const LABELS: Record<Tab, string> = {
  'points-section': 'Points',
  itinerary: 'Itinerary',
  'weather-section': 'Weather',
  elevation: 'Elevation',
};
const idOf = (tab: Tab) => `tab-${tab === 'points-section' ? 'points' : tab}`;

/** What the panel shows of the route, one at a time under its summary. */
export function RouteTabs() {
  const list = useRef<HTMLDivElement>(null);
  const chosen = useStore(panel, (view) => view.tab);
  useEffect(() => {
    const choose = (tab: Tab) => {
      flushSync(() => panel.choose(tab));
      document.getElementById(idOf(tab))!.focus();
    };
    tabKeys(
      list.current!,
      // Elevation is no tab where it has the strip under the map.
      () =>
        TABS.filter((tab) => document.getElementById(idOf(tab))!.offsetParent),
      () => panel.snapshot().tab,
      choose,
    );
  }, []);
  return (
    <div
      ref={list}
      id="route-tabs"
      className="route-tabs"
      role="tablist"
      aria-label={t('Route')}
    >
      {TABS.map((tab) => (
        <button
          key={tab}
          id={idOf(tab)}
          type="button"
          role="tab"
          aria-selected={tab === chosen}
          aria-controls={tab}
          tabIndex={tab === chosen ? 0 : -1}
          onClick={() => panel.choose(tab)}
        >
          {t(LABELS[tab])}
        </button>
      ))}
    </div>
  );
}

/**
 * Elevation is a part of src/elevation-ui.ts, which draws in it, so React
 * only gives it its place: a tab on phones, and on wide screens the strip
 * under the map, where its profile has the map's width.
 */
function useElevationPlace(): void {
  const compact = useMedia(COMPACT);
  const chosen = useStore(panel, (view) => view.tab === 'elevation');
  useEffect(() => {
    const section = document.querySelector<HTMLDetailsElement>('#elevation')!;
    document
      .getElementById(compact ? 'route-details' : 'elevation-strip')!
      .append(section);
    if (!compact) {
      // Its tab is gone: Points shows, and the profile stays as it was.
      if (panel.snapshot().tab === 'elevation') panel.choose('points-section');
      return;
    }
    const follow = () => {
      const { tab } = panel.snapshot();
      if (section.open && tab !== 'elevation') panel.choose('elevation');
      else if (!section.open && tab === 'elevation')
        panel.choose('points-section');
    };
    section.addEventListener('toggle', follow);
    return () => section.removeEventListener('toggle', follow);
  }, [compact]);
  useEffect(() => {
    if (compact)
      document.querySelector<HTMLDetailsElement>('#elevation')!.open = chosen;
  }, [compact, chosen]);
}

export function RouteDetails() {
  const shown = useStore(planner, (view) => view.route !== null);
  useElevationPlace();
  return (
    <section id="route-details" aria-label={t('Route details')} hidden={!shown}>
      <Itinerary />
      <WeatherSection />
    </section>
  );
}
