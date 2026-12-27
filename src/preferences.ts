/**
 * Everything the app keeps in this browser's Web Storage, in one place.
 * Device preferences live in localStorage, page-session layout in
 * sessionStorage; none of it enters links, saved routes, backups or
 * requests. Storage may be disabled or full: reads then return
 * null and writes are dropped, and every caller works with its default.
 *
 * Key names are stored data: never rename one without migrating it.
 */
export const PREFERENCE = {
  language: 'language',
  averageSpeed: 'average-speed',
  distanceUnits: 'distance-units',
  temperatureUnits: 'temperature-units',
  autoDeparture: 'auto-departure',
  detectRegion: 'detect-region',
  mapLayer: 'map-layer',
  routeColoring: 'route-coloring',
  routeArrows: 'route-arrows',
  weatherMarkers: 'weather-markers',
  navigationNotice: 'navigation-notice',
  autoReroute: 'auto-reroute',
  /** Spoken directions while navigating: 'on', or absent for off (#190). */
  navigationVoice: 'navigation-voice',
  pointPlacement: 'point-placement',
  /** The route file format last chosen in the Export menu: gpx, tcx or fit. */
  exportFormat: 'export-format',
  /** Recorded values hidden on the activity replay screen (#156), comma-separated. */
  activityValues: 'activity-values',
  /** Development in Settings, only in a development build: 'on' to show
   * Turnstile while it checks, or absent for off (src/dev-settings.ts). */
  showTurnstile: 'show-turnstile',
  /**
   * The address of the last sign-in by email code that succeeded in this
   * browser, offered again by the email field (src/app/account/sign-in.ts).
   * Only that way of signing in writes it; deleting its account removes it.
   */
  signInEmail: 'sign-in-email',
  /** The planner map's center and zoom when the page was last left. */
  lastView: 'last-view',
  /**
   * When this browser last searched Nominatim, to space searches across tabs
   * (a time, no location). The only prefixed key, kept for compatibility.
   */
  lastSearch: 'nautavo-last-search',
} as const;
export type PreferenceKey = (typeof PREFERENCE)[keyof typeof PREFERENCE];

/** Page-session state in sessionStorage. */
export const SESSION = {
  panelOpen: 'panel-open',
  panelSize: 'panel-size',
  regionAttempted: 'region-attempted',
  /**
   * The route being navigated and the distance travelled along it (never a
   * position), so a reload can continue the navigation (`navigation-resume`).
   */
  navigation: 'navigation',
} as const;
export type SessionKey = (typeof SESSION)[keyof typeof SESSION];

function read(storage: () => Storage, key: string): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}
function write(storage: () => Storage, key: string, value: string | null) {
  try {
    if (value === null) storage().removeItem(key);
    else storage().setItem(key, value);
  } catch {
    /* Without storage the choice lasts for this page only. */
  }
}

export const readPreference = (key: PreferenceKey): string | null =>
  read(() => localStorage, key);
/** Store a device preference; null removes it (back to the default). */
export const writePreference = (key: PreferenceKey, value: string | null) =>
  write(() => localStorage, key, value);
export const readSession = (key: SessionKey): string | null =>
  read(() => sessionStorage, key);
/** Store page-session state; null removes it. */
export const writeSession = (key: SessionKey, value: string | null) =>
  write(() => sessionStorage, key, value);
