import type { PlannerMap } from './planner-map';
import { compactLayout } from './panel';
import { byId as $ } from './dom';
import { PREFERENCE, writePreference } from './preferences';
import { opensNearMe } from './default-view';
import { startView } from './start-view';

export function setupMapView(
  map: PlannerMap,
  route: {
    hasRoute: () => boolean;
  },
): void {
  const near = $<HTMLInputElement>('detect-region');
  near.checked = opensNearMe();
  // Changing it is input like any other: a startup view arriving late, no
  // longer asked for, leaves the map where it is.
  near.onchange = () =>
    writePreference(PREFERENCE.detectRegion, String(near.checked));
  const layout = () => {
    $('fullscreen').setAttribute(
      'aria-pressed',
      String(document.body.classList.contains('map-fullscreen')),
    );
    requestAnimationFrame(() => map.resize());
  };
  layout();
  document.addEventListener('fullscreenchange', () => {
    document.body.classList.toggle(
      'map-fullscreen',
      !!document.fullscreenElement,
    );
    layout();
  });
  $('fullscreen').onclick = () => {
    const container = document.querySelector<HTMLElement>('.map-container')!;
    const fallback = () => {
      document.body.classList.toggle('map-fullscreen');
      layout();
    };
    if (document.fullscreenElement)
      void document.exitFullscreen().catch(fallback);
    else if (document.body.classList.contains('map-fullscreen')) fallback();
    else if (container.requestFullscreen)
      void container.requestFullscreen().catch(fallback);
    else fallback();
  };
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !document.fullscreenElement) {
      document.body.classList.remove('map-fullscreen');
      layout();
    }
  });
  startView(map, {
    hasRoute: route.hasRoute,
    /** On phones, the height of the open sheet covering the bottom of the map. */
    covered: () =>
      compactLayout() && !$('route-panel').hidden
        ? $('sheet').getBoundingClientRect().height
        : 0,
  });
}
