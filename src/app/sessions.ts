import { flushSync } from 'react-dom';
import { type Coord, meters } from '../core';
import { compactLayout } from '../panel';
import { STYLE_URL } from '../map-services';
import { fetchStyle } from '../map-style';
import { webglSupported } from '../webgl';
import { AnalysesStore } from '../map/analyses-store';
import { ComingMap } from '../map/coming-map';
import { ActivityStore } from '../session/activity-store';
import { DeviceStore } from '../session/device-store';
import { FavoritesStore } from '../session/favorites-store';
import { LibraryStore } from '../session/library-store';
import { PlannerSession } from '../session/planner-session';
import { WeatherSession } from '../session/weather-session';
import { locale } from './locale';
import { PanelStore } from './plan/panel-store';

/**
 * What the app keeps for as long as the document lives, outside React. Made
 * here and nothing more: the page's HTML is drawn from the same, and only
 * main.tsx starts what reads, asks or listens.
 */
export const device = new DeviceStore();
export const planner = new PlannerSession(location.hash);
export const library = new LibraryStore(planner);
export const favorites = new FavoritesStore();
export const weather = new WeatherSession(planner, device);
export const activity = new ActivityStore();
export const panel = new PanelStore();
export const analyses = new AnalysesStore({
  state: () => planner.current.state,
  route: () => planner.current.route,
  speedKmh: () => device.speedKmh,
  locale,
  activity: () => activity.open,
  recorded: (route) => planner.recordedOf(route),
  reveal: () => revealMap(),
});
export const map = new ComingMap(async () => {
  // It needs nothing of the map's file, so it is not asked for after it.
  const style = webglSupported() ? fetchStyle(STYLE_URL) : undefined;
  const { MapLibrePort } = await import('../map/maplibre-port');
  return new MapLibrePort(
    {
      pressed: (coord) => planner.pressMap(coord),
      chosen: (index) => planner.select(index),
      moved: (index, coord) => planner.place(index, coord),
      removed: (index) => planner.remove(index),
      inserted: (index, coord) => planner.insert(index, coord),
      placing: chooseOnMap,
      weatherChosen: (card) => void showWeatherCard(card),
      crowded: () => revealMap(),
    },
    {
      whole: () => activity.open?.segments.flat() ?? planner.whole,
      takesStop: () => planner.takesStop,
      aside: () => activity.open !== null,
    },
    analyses,
    style,
  );
});
planner.favoriteAt = (coord) => favorites.at(coord)?.name;
planner.aside = () => activity.open !== null;

// What shows on the map next is placed clear of the panel, so the panel is
// drawn as it will be first.
/** Closes the sheet that covers the map, for what is about to show on it. */
export const revealMap = (): void => flushSync(() => panel.revealMap());
/** Leaves the whole map to a place looked for on it, on any phone. */
export const clearMap = (): void => flushSync(() => panel.leaveToMap());

/** Sets a point with the crosshair at the middle of the map. */
export function chooseOnMap(index: number): void {
  const { points, locked } = planner.snapshot();
  if (locked) return;
  const { key } = points[index];
  // A place still being adjusted gives the panel its height back first.
  map.cancelPlacing();
  clearMap();
  map.choose(index, (chosen) => {
    // The point may have moved in the route, or left it, meanwhile.
    const at = planner.snapshot().points.findIndex((p) => p.key === key);
    if (at >= 0) planner.place(at, chosen);
  });
}

/** Whether a place can be refined on the map: one is there, and can be drawn. */
export const canAdjust = (): boolean => map.here && webglSupported();
/**
 * Refines a search result without keeping a different panel height. A place
 * confirmed where it was found, or with no map yet to refine it on, comes back
 * as the very `coord`, so it keeps its name.
 */
export function adjustOnMap(
  coord: Coord,
  done: (chosen: Coord | null) => void,
): void {
  if (!canAdjust()) return done(coord);
  map.cancelPlacing();
  const before = panel.size;
  const covered = compactLayout() && before !== 'closed';
  if (covered) flushSync(() => panel.set('closed', false));
  map.pick(coord, (chosen) => {
    if (covered && panel.size === 'closed')
      flushSync(() => panel.set(before, false));
    // The map's middle is some centimeters off what it was centered on.
    done(chosen && meters(chosen, coord) < 1 ? coord : chosen);
  });
}

/** Leaves the map alone on the screen, as its own button does. */
async function leaveFullScreen(): Promise<void> {
  const leave = () => document.getElementById('fullscreen')!.click();
  if (document.fullscreenElement) await document.exitFullscreen().catch(leave);
  else if (document.body.classList.contains('map-fullscreen')) leave();
}
/** Shows a card of Weather, chosen by its marker, and gives it the focus. */
async function showWeatherCard(id: string): Promise<void> {
  await leaveFullScreen();
  panel.choose('weather-section');
  weather.point(id);
  // Once it is drawn, in the panel just opened.
  requestAnimationFrame(() => {
    const card = document.getElementById(id);
    card?.focus({ preventScroll: true });
    card?.scrollIntoView({
      block: 'center',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
  });
}
