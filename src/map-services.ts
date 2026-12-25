import type { ServiceId } from './service-status';
import { TERRAIN_URL } from './terrain-format';

/** OpenFreeMap's public vector style (#140). */
export const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
/** Where EOX serves its satellite imagery. */
export const EOX_URL = 'https://tiles.maps.eox.at/wmts/1.0.0/';

/** The map services and their addresses, for the service diagnostics (#51). */
const MAP_SERVICES: readonly [ServiceId, string][] = [
  ['openfreemap', STYLE_URL],
  ['terrain', TERRAIN_URL],
  ['eox', EOX_URL],
];
/** The address of a map service, or undefined for another service. */
export function mapServiceUrl(id: ServiceId): string | undefined {
  return MAP_SERVICES.find(([service]) => service === id)?.[1];
}
/** The map service at an address, or undefined for another's. */
export function mapService(url: string | undefined): ServiceId | undefined {
  try {
    const host = url && new URL(url).hostname;
    return MAP_SERVICES.find(
      ([, address]) => new URL(address).hostname === host,
    )?.[0];
  } catch {
    return undefined;
  }
}
