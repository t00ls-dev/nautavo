// The site's terrain proxy (AGENTS.md, Network behavior and privacy): the
// Terrain Tiles it asks and where the Worker answers for them, shared by the
// page (src/basemap.ts) and the Worker (src/terrain-proxy.ts). Runtime
// imports keep their extension: the Worker's code loads this file.

/** Terrain Tiles on the Registry of Open Data on AWS (Terrarium encoding),
 * the only host the proxy asks, and the page's fallback. */
export const TERRAIN_URL =
  'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
/** Where the Worker answers for a terrain tile: `/{z}/{x}/{y}.png`. */
export const TERRAIN_PATH = '/api/terrain';
/** Highest zoom the terrain tiles hold; beyond it they are enlarged. */
export const TERRAIN_MAXZOOM = 15;
