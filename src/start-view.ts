import {
  initialView,
  localView,
  opensNearMe,
  parseView,
  serializeView,
  type View,
} from './default-view';
import { locationPermission } from './location';
import type { PlannerMap } from './planner-map';
import { PREFERENCE, readPreference, writePreference } from './preferences';
import { approximateRegion } from './search';
import { setupUserLocation } from './user-location';

/** Opens the map at the view of `initialView`, and keeps the one it is left
 * at for the next visit. */
export function startView(
  map: PlannerMap,
  {
    hasRoute,
    covered,
  }: {
    hasRoute: () => boolean;
    /** The height of the bottom of the map that the panel covers. */
    covered: () => number;
  },
): void {
  let interacted = false;
  const interact = () => {
    interacted = true;
  };
  // Input and map gestures supersede startup work, including address edits without coordinates.
  document.addEventListener('input', interact, { once: true });
  for (const type of ['dragstart', 'zoomstart', 'click', 'contextmenu'])
    map.on(type, (event: { originalEvent?: Event }) => {
      if (event.originalEvent) interact();
    });
  // The keyboard on the map too (arrows, the point menu's ContextMenu key or
  // Shift+F10): a startup view arriving late would move the map from under
  // the keys, and close the point menu just opened.
  map.container.addEventListener('keydown', interact);
  const settled = () => interacted || hasRoute();
  /** Show a startup view in the part of the map above the panel. */
  const frame = (view: View) => map.setView(view.center, view.zoom, covered());
  // With location already allowed, the device's fixes open the map on it,
  // again as a fix gets more precise, until the traveler moves the map.
  let framedZoom = 0;
  setupUserLocation(map, interact, (view) => {
    if (settled() || view.zoom <= framedZoom) return;
    framedZoom = view.zoom;
    frame(view);
  });
  // Where the map is left, for the next visit when the browser cannot tell
  // whether location is allowed. On this device only; never sent.
  // The map's own camera, restored exactly as it was (`restored` below): no
  // sheet arithmetic, which the browser's changing toolbars on phones can
  // throw off, moving the place a little on every visit.
  const saveView = () =>
    writePreference(
      PREFERENCE.lastView,
      serializeView({ center: map.getCenter(), zoom: map.getZoom() }),
    );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveView();
  });
  window.addEventListener('pagehide', saveView);
  let restored: View | null = null;
  void initialView({
    hasRoute: hasRoute(),
    permission: async () => (await locationPermission())?.state ?? null,
    lastView: () => (restored = parseView(readPreference(PREFERENCE.lastView))),
    approximateRegion: () =>
      settled() ? Promise.resolve(null) : approximateRegion(opensNearMe()),
    local: localView,
  }).then((view) => {
    if (!view || settled()) return;
    // The last view comes back as it was left; a place is framed above the sheet.
    if (view === restored) map.setView(view.center, view.zoom);
    else frame(view);
  });
}
