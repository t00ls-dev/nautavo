import { validCoord, type Coord } from './core';
import { PREFERENCE, readPreference } from './preferences';
import { baseOf } from './languages';

export interface View {
  center: Coord;
  zoom: number;
}
/** Zoom levels are MapLibre's (512 px tiles). */
const view = (lat: number, lon: number, zoom = 5): View => ({
  center: [lat, lon],
  zoom,
});
// Regional centers, intentionally broad; extend with IANA timezone identifiers.
const zones: Record<string, View> = {
  'America/Sao_Paulo': view(-23, -46, 6),
  'America/Fortaleza': view(-5, -39),
  'America/Manaus': view(-3, -60),
  'America/Recife': view(-8, -35),
  'America/New_York': view(40.7, -74, 6),
  'America/Chicago': view(41.9, -87.6, 6),
  'America/Denver': view(39.7, -105, 6),
  'America/Los_Angeles': view(34, -118, 6),
  'America/Toronto': view(43.7, -79.4, 6),
  'America/Vancouver': view(49.3, -123, 6),
  'America/Mexico_City': view(19.4, -99.1, 6),
  'America/Argentina/Buenos_Aires': view(-34.6, -58.4, 6),
  'America/Santiago': view(-33.4, -70.7, 6),
  'America/Bogota': view(4.7, -74.1, 6),
  'Europe/Lisbon': view(39.5, -8),
  'Europe/London': view(53, -2),
  'Europe/Paris': view(47, 2),
  'Europe/Amsterdam': view(52.2, 5.3, 6),
  'Europe/Berlin': view(51, 10),
  'Europe/Madrid': view(40, -4),
  'Europe/Rome': view(43, 12),
  'Europe/Warsaw': view(52, 19),
  'Europe/Moscow': view(55.8, 37.6, 6),
  'Europe/Istanbul': view(39, 35),
  'Asia/Kolkata': view(22, 79, 4),
  'Asia/Calcutta': view(22, 79, 4),
  'Asia/Shanghai': view(35, 105, 4),
  'Asia/Hong_Kong': view(22.35, 114.1, 9),
  'Asia/Macau': view(22.16, 113.56, 11),
  'Asia/Taipei': view(23.7, 121, 6),
  'Asia/Bangkok': view(13.8, 100.5, 6),
  'Asia/Tokyo': view(36, 138),
  'Asia/Seoul': view(36, 128),
  'Asia/Jakarta': view(-6.2, 106.8, 6),
  'Asia/Singapore': view(1.35, 103.8, 9),
  'Asia/Dubai': view(24, 54, 6),
  'Africa/Johannesburg': view(-29, 25),
  'Africa/Cairo': view(27, 30),
  'Africa/Lagos': view(9, 8),
  'Australia/Sydney': view(-33.9, 151.2, 6),
  'Australia/Perth': view(-31.9, 115.9, 6),
  'Pacific/Auckland': view(-41, 174),
};
const countries: Record<string, View> = {
  BR: zones['America/Sao_Paulo'],
  PT: zones['Europe/Lisbon'],
  US: view(39, -98, 3),
  CA: view(56, -106, 3),
  GB: zones['Europe/London'],
  FR: zones['Europe/Paris'],
  DE: zones['Europe/Berlin'],
  ES: zones['Europe/Madrid'],
  IT: zones['Europe/Rome'],
  NL: zones['Europe/Amsterdam'],
  TH: zones['Asia/Bangkok'],
  RU: zones['Europe/Moscow'],
  KR: zones['Asia/Seoul'],
  ID: zones['Asia/Jakarta'],
  IN: zones['Asia/Kolkata'],
  CN: zones['Asia/Shanghai'],
  HK: zones['Asia/Hong_Kong'],
  MO: zones['Asia/Macau'],
  TW: zones['Asia/Taipei'],
  JP: zones['Asia/Tokyo'],
  AU: view(-25, 134, 3),
  MX: zones['America/Mexico_City'],
  AR: zones['America/Argentina/Buenos_Aires'],
};
const languages: Record<string, string> = {
  pt: 'BR',
  en: 'US',
  es: 'ES',
  fr: 'FR',
  de: 'DE',
  it: 'IT',
  nl: 'NL',
  th: 'TH',
  ru: 'RU',
  ko: 'KR',
  id: 'ID',
  ja: 'JP',
  zh: 'CN',
  hi: 'IN',
};
export function defaultView(
  timeZone: string,
  preferredLanguages: readonly string[],
): View {
  if (zones[timeZone]) return zones[timeZone];
  for (const language of preferredLanguages) {
    const parts = language.split('-');
    const country = parts.slice(1).find((p) => /^[A-Z]{2}$/i.test(p));
    const match =
      countries[country?.toUpperCase() ?? languages[baseOf(language)]];
    if (match) return match;
  }
  return view(20, 0, 1);
}

/** Where the map opens with nothing to frame, from the device's own region. */
export const localView = (): View =>
  defaultView(
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    navigator.languages,
  );

/** Open near me, in Settings. */
export const opensNearMe = (): boolean =>
  readPreference(PREFERENCE.detectRegion) !== 'false';

export function serializeView(view: View): string {
  return JSON.stringify({
    center: view.center.map((n) => Number(n.toFixed(5))),
    zoom: Number(view.zoom.toFixed(2)),
  });
}
export function parseView(text: string | null): View | null {
  try {
    const value = JSON.parse(text ?? 'null') as Partial<View> | null;
    if (
      !value ||
      !validCoord(value.center) ||
      typeof value.zoom !== 'number' ||
      !Number.isFinite(value.zoom) ||
      value.zoom < 0 ||
      value.zoom > 22
    )
      return null;
    return { center: [value.center[0], value.center[1]], zoom: value.zoom };
  } catch {
    return null;
  }
}

/**
 * The startup view, never asking for location:
 * - a route: none (it is fitted);
 * - location allowed: none (the device's first fixes frame the map, however
 *   long the GPS takes, and the IP region is never asked);
 * - location denied: the IP region;
 * - unknown (the browser would ask, or cannot tell, as iPhone browsers other
 *   than Safari): where the map was last left on this device, else the IP
 *   region;
 * and the local default when nothing else answers.
 */
export async function initialView(options: {
  hasRoute: boolean;
  permission: () => Promise<PermissionState | null>;
  lastView: () => View | null;
  approximateRegion: () => Promise<View | null>;
  local: () => View;
}): Promise<View | null> {
  if (options.hasRoute) return null;
  const permission = await options.permission();
  if (permission === 'granted') return null;
  return (
    (permission === 'denied' ? null : options.lastView()) ??
    (await options.approximateRegion()) ??
    options.local()
  );
}
