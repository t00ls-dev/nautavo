import type { Coord } from './core';
import type { View } from './default-view';

export function positionView(position: GeolocationPosition): View {
  const { latitude, longitude, accuracy } = position.coords;
  if (
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180 ||
    !Number.isFinite(accuracy) ||
    accuracy < 0
  )
    throw new Error('Invalid position');
  return {
    center: [latitude, longitude],
    zoom: accuracy < 100 ? 15 : accuracy < 1000 ? 13 : 10,
  };
}
/**
 * Where the device was last seen, by Use my location while the site may use
 * location or by My location in a field: read by the search to put what is near first, on the device alone.
 * Forgotten once old, for the device may have moved on. In page memory only,
 * and in no request.
 */
let seen: { at: Coord; time: number } | null = null;
/** How long a position says where the device is (ms). */
const SEEN_FOR = 15 * 60_000;
export const devicePosition = (): Coord | null =>
  seen && Date.now() - seen.time <= SEEN_FOR ? seen.at : null;
export function setDevicePosition(at: Coord | null): void {
  seen = at && { at, time: Date.now() };
}
export function getPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 15000,
    }),
  );
}
/**
 * The site's location permission, or null where it cannot be read (no secure
 * context, geolocation or Permissions API). Reading it never prompts.
 */
export async function locationPermission(): Promise<PermissionStatus | null> {
  try {
    if (
      !window.isSecureContext ||
      !navigator.geolocation ||
      !navigator.permissions
    )
      return null;
    return await navigator.permissions.query({ name: 'geolocation' });
  } catch {
    return null;
  }
}
export function locationError(code: number): string {
  return code === 1
    ? 'Location permission denied. Allow location in your browser site settings, then try again. You can still plan routes without GPS.'
    : code === 3
      ? 'Location timed out. Move to an open area and try again, or choose a point on the map.'
      : 'Location unavailable. Check your device location settings or choose a point on the map.';
}
/**
 * A GPS position used as a route point or sent for a navigation
 * recalculation: full precision, to the 6 decimals (about 10 cm) of links.
 */
export function gpsPoint(coord: Coord): Coord {
  return coord.map((n) => Number(n.toFixed(6))) as Coord;
}
