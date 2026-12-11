// The site's routing proxy (AGENTS.md, Network behavior and privacy): the one
// OSRM and the one Valhalla server it asks and where the Worker answers for
// each, shared by the page (src/http.ts) and the Worker
// (src/routing-proxy.ts). Runtime imports keep their extension: the Worker's
// code loads this file.

/** The public OSRM server, the only one the proxy asks. */
export const OSRM_URL = 'https://router.project-osrm.org';
/** The public Valhalla server (FOSSGIS), the only one the proxy asks. */
export const VALHALLA_URL = 'https://valhalla1.openstreetmap.de';
/** Where the Worker answers for OSRM: `/route/v1/…` and `/match/v1/…`. */
export const OSRM_PATH = '/api/osrm';
/** Where the Worker answers for Valhalla: `/route`, `/trace_route` and
 * `/trace_attributes`. */
export const VALHALLA_PATH = '/api/valhalla';
/** What a request says to the proxy so it neither reads nor keeps it in the
 * cache: a navigation recalculation, which starts from the traveler's
 * position, never stored (HTTP's `no-store` request directive). */
export const UNKEPT = { 'Cache-Control': 'no-store' } as const;
