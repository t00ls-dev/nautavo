import { PREFERENCE, readPreference, writePreference } from './preferences';

// How a point is moved on the map (src/point-placement.ts), as Settings keeps
// it. Apart from what draws either way, which comes with the map.
export type PlacementMode = 'loupe' | 'crosshair';

export function placementMode(): PlacementMode {
  return readPreference(PREFERENCE.pointPlacement) === 'crosshair'
    ? 'crosshair'
    : 'loupe';
}
export function rememberPlacementMode(mode: PlacementMode): void {
  writePreference(PREFERENCE.pointPlacement, mode === 'loupe' ? null : mode);
}
