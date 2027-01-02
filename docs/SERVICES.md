# Services, terms and limits

[Back to README](../README.md)

The providers Nautavo uses, what each receives, the terms it sets (with the date each was last checked) and the worst-case load against them. When each request is made, its spacing, caches and fallbacks are in [Network](NETWORK.md). Recheck a policy when changing how a service is used.

Every external service is used within its published terms: no bulk use, the browser's User-Agent and Referer (or the site's, from its proxies) and the required attribution. Nautavo has no affiliation with the operators, and the public services give no availability guarantee. The app chooses its servers; Settings has no server fields.

## Providers

| Service                                         | Used for                                                     | Receives                                              | Reached                   |
| ----------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------- | ------------------------- |
| OSRM demo server (`router.project-osrm.org`)    | Routes, directions of imported tracks, navigation's way back | Route points, track points or the traveler's position | Through the routing proxy |
| FOSSGIS Valhalla (`valhalla1.openstreetmap.de`) | Routes, track check, road surface, crossings, shoulders      | Route points or geometry                              | Through the routing proxy |
| Nominatim                                       | Address search, names of moved points                        | Search text, region or point                          | Through the search proxy  |
| Photon (`photon.komoot.io`)                     | Suggestions while typing                                     | Typed text, map center at 0.1 degrees                 | Directly                  |
| Open-Meteo                                      | Weather and elevation                                        | Sampled coordinates                                   | Directly                  |
| OpenFreeMap                                     | Base map                                                     | Visible area                                          | Directly                  |
| Terrain Tiles (AWS)                             | Topographic relief and contours                              | Visible area                                          | Through the terrain proxy |
| EOxCloudless                                    | Satellite imagery                                            | Visible area                                          | Directly                  |
| Resend, Cloudflare Turnstile                    | Account sign-in                                              | Email address and code; browser signals               | Worker and browser        |
| PostHog (EU cloud)                              | Visit and feature counts                                     | A fixed list of events                                | Directly                  |

A service reached directly, including every direct fallback when a proxy fails, also receives the visitor's IP address. A proxy does not pass it on.

## Routing: OSRM and FOSSGIS Valhalla

- [OSRM demo server](https://github.com/Project-OSRM/osrm-backend/wiki/Demo-server): "reasonable, non-commercial use-cases", "Do not exceed 1 request per second". Its [usage policy](https://github.com/Project-OSRM/osrm-backend/wiki/Api-usage-policy) forbids excessive use and requires a valid User-Agent and Referer; it now says its terms applied to the previous demo server, are still good practice, and that external users are welcome to query it. Checked on 2026-12-11.
- [FOSSGIS routing](https://routing.openstreetmap.de/about.html) (also applied to the Valhalla server): "One request per second max", "No scraping, no heavy usage", a valid user agent and referrer; each route request is saved in the server log, which through the proxy holds the site's request and not the visitor's IP address. Checked on 2026-12-11. The terms page on fossgis.de blocks automated reads and is still to be confirmed in a browser.
- Valhalla's [trace API](https://valhalla.github.io/valhalla/api/map-matching/api-reference/) refuses traces over 200 km, which is why tracks and routes go in pieces by POST.

**Worst case (checked on 2026-12-11).** Each server receives at most one request every 1.1 s from the proxy (78,546 a day), plus direct fallbacks while the proxy fails, at most one for each start of a page's routing queue (starts at least 1.5 s apart, 40 a minute). Per page: one route per calculation, plus the fallback router on a failure and one detour comparison; 20 trace requests per Calculate of an imported track; about 40 match requests per imported track's directions; 10 attribute pieces per load; and while navigating one recalculation a minute (two requests when OSRM fails). Only the direct request after a failure of the proxy itself is not spaced by the queue.

## Search: Nominatim and Photon

- Nominatim's [usage policy](https://operations.osmfoundation.org/policies/nominatim/) (checked on 2026-12-28): at most one request per second for the whole application ("the sum of traffic by all your users"), set up a proxy with caching if possible, be able to switch service without an update of the page, and no autocomplete or bulk geocoding.
- Photon suggestions are debounced; each asks for up to 10 places. They start at 3 characters, or at 2 Chinese or Korean ones (checked on 2027-01-02): more texts are asked for, through the same queue, so the worst case stays one request a second from a page, and no quota is raised.

**Worst case (checked on 2026-12-11).** Nominatim receives at most one request every 1.1 s from the proxy (78,546 a day), plus direct fallbacks while the proxy fails, spaced 1.1 s per browser. A connection gets at most 30 searches a minute.

## Open-Meteo

[Open-Meteo](https://open-meteo.com/en/docs) needs no key. Checked on 2026-11-08: the free API is **for non-commercial use only**, without an availability guarantee, and limited to 600 calls a minute, 5,000 an hour, 10,000 a day and 300,000 a month. A request groups coordinates, but **each location counts**; more than 10 variables or more than two weeks counts more. Weather uses eight hourly variables; elevation uses the [elevation API](https://open-meteo.com/en/docs/elevation-api), up to 100 coordinates a request, from the [Copernicus DEM GLO-90](https://doi.org/10.5270/ESA-c5d3d65) (about 90 m). See the [terms](https://open-meteo.com/en/terms), [call accounting](https://open-meteo.com/en/pricing) and [license](https://open-meteo.com/en/licence).

Data is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): the interface shows "Weather data by Open-Meteo", the license link and that passage times and risk summaries are calculated by Nautavo. The data license does not remove the free API's non-commercial restriction.

The budget that keeps a page below these limits is in [Network](NETWORK.md#weather). It cannot control the sum across tabs, devices and visitors: stop or reconfigure use before scaling.

## Maps

Both maps draw OpenFreeMap's vector style (`liberty`) with MapLibre GL JS. No source needs an account or key. Credits are in the **i** button on the map.

| Layer       | Source and terms                                                                                                                                | Native zoom |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Standard    | [OpenFreeMap](https://openfreemap.org/tos/) vector tiles, OpenMapTiles schema, OpenStreetMap data (ODbL); commercial use allowed                | 14          |
| Topographic | Standard plus shading and contours generated on the device from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)                   | 15          |
| Satellite   | [EOxCloudless 2025](https://cloudless.eox.at/license-non-commercial), Sentinel-2 mosaic of about 10 m, CC BY-NC-SA 4.0: non-commercial use only | 14          |

- **OpenFreeMap** (checked on 2026-11-14): no limit on map views or requests, provided as is. Offline downloads are limited, which does not apply: Nautavo asks only for the tiles shown. Credits: OpenFreeMap, © OpenMapTiles, data from OpenStreetMap.
- **Terrain Tiles** (checked on 2026-12-11): open data under its [attribution document](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), which the credits link. Its [documentation](https://github.com/tilezen/joerd/blob/master/docs/use-service.md) says the S3 tiles are "meant for efficient networking with EC2 resources only", suggests a CDN of one's own in front of them and publishes no quota or other terms. The terrain proxy is that cache; only its direct fallback goes around it.
- **EOxCloudless** (checked on 2026-11-14): its public WMTS may be used directly with each year's attribution; 2016 is CC BY 4.0, 2018 to 2025 are non-commercial. No numeric quota; it may throttle spikes. Commercial use needs an EOX license.
- **Ruled out** (checked on 2026-11-14): Esri World Imagery (requires Esri software or a subscription), OpenTopoMap and tile.openstreetmap.org (volunteer servers), and higher-resolution imagery from Stadia Maps, MapTiler or Google (accounts, keys and paid plans for commercial use).

The imagery licenses do not change the MIT license of the code; map pictures keep their terms and credits.

## The Worker and its proxies

Everything here shares Cloudflare's Workers Free plan: 100,000 requests a day for the search, routing and terrain proxies, the region, the account, the home page and the pages of text together (one for each view of a page at an address that names its language, two at a bare address read in another), and the quota belongs to the whole Cloudflare account. When it is spent, Cloudflare answers 1027 until the day ends and the app asks the services directly; the account has no fallback, and neither have the home page and the pages of text, whose paths [run the Worker first](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations) (checked on 2027-01-01). Plan and the other areas are static files, which are not counted. A cache miss in search or routing also costs one Durable Object request and row written (100,000 a day each, 13,000 GB-s). Where an environment lacks a Rate Limiting binding, the per-connection count writes one D1 row per request, from the same 100,000 a day as the account.

### Search proxy

Search and reverse lookups reach Nominatim through the site, as its policy recommends. Triggers, parameters, cache and limits: [Network](NETWORK.md#search).

### Routing proxy

A planning session sends a few dozen routing requests, so about 2,000 sessions a day would reach the Worker's limit. Behavior: [Network](NETWORK.md#routing).

### Terrain proxy

The proxy serves at most 40,000 tiles a UTC day. Measured on 2026-12-11 with Topographic, each new area asks 8 to 28 tiles on a phone and 16 to 65 on a desktop, so the ceiling is about 100 to 200 sessions of ten areas. With what isolates serve before writing their count and one 503 per visit past the ceiling, terrain takes about 45,000 requests at most and leaves at least 55,000 for the rest; the count writes about 2,000 D1 rows a day at the ceiling. S3 receives at most one request per tile and data center a year while the proxy answers. Behavior: [Network](NETWORK.md#terrain-tiles).

## Account

Terms checked on 2026-12-08. Behavior and limits: [Accounts](ACCOUNTS.md).

- **[Resend](https://resend.com/legal/dpa)** sends the codes (`POST https://api.resend.com/emails`) from a sending subdomain, with open and click tracking off: 10 requests a second per team; the free plan sends 100 emails a day and 3,000 a month (then 429, which the Worker reports as 503), keeps them 30 days and processes them in the United States under its Data Processing Addendum. It counts quota by team, and a domain is active on one team at a time, so a preview that sends from prod's domain spends prod's quota (checked on 2026-12-19). Worst case: at most 3 codes an address in 15 minutes and 10 a connection an hour, each after a Turnstile pass.
- **[Turnstile](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)**: a token lasts 300 seconds and serves one check; the free plan has unlimited challenges, 20 widgets and 10 hostnames a widget. Cloudflare receives the IP address and browser signals, also from a person who opens My account signed out and asks for no code.
- **D1** holds accounts, codes and synced entries, in the site's Cloudflare account on the free plan.

## Usage analytics

[PostHog](https://posthog.com/privacy) on its EU cloud, in cookieless mode: PostHog counts visitors with a hash made on its servers from the project, a daily salt, the IP address, the browser and the host, and deletes the salt, so a visitor counts as new each day. The free plan covers 1 million events a month. Checked on 2026-12-05 against its documentation and SDK reference. What is sent: [Network](NETWORK.md#usage-analytics).

## Navigation speech

Spoken directions use the browser's `speechSynthesis`. Some voices are [supplied by a remote service](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) (checked on 2026-12-19), so Nautavo does not guarantee that the text, which names roads ahead, stays on the device or that the voice works offline.

## Running your own servers

See [self-hosting](SELF-HOSTING.md) and the [OSRM](https://github.com/Project-OSRM/osrm-backend#quick-start) and [Nominatim](https://nominatim.org/release-docs/latest/admin/Installation/) documentation.
