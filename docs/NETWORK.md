# Agent rules: Network behavior and privacy

Part of the instructions for coding agents. [`AGENTS.md`](../AGENTS.md) holds the rules that always apply and says when to read this document; what this document says is as binding as `AGENTS.md` itself when a task touches its subject.

## Network behavior and privacy

Providers, their terms and the worst-case load are in [Services](SERVICES.md). Recheck a policy when changing how a service is used, and state the worst-case request rate of any new automatic pattern against its terms.

## Every request

- Use the adapters in `src/routing.ts` and `src/search.ts`, and `request` in `src/http.ts` for every external request (`viaProxy` for a service the site proxies). Name the service (`service`) so Services in Settings (only in the [development mode](HOSTING.md#development-mode)) counts it; a new service also gets its group, limit and address there.
- Keep fetch credentials omitted and service URL validation intact. Only the account's routes send its session cookie (`session` in `request`). Only a build behind Cloudflare Access (`BEHIND_ACCESS`) sends the site's cookies with every request to its own address ([Cookies](HOSTING.md#cookies)).
- No retry loops. A fallback named here is not a retry.
- Service records and Services in Settings send no request, store nothing and count only this page.
- Keep visible OpenStreetMap attribution. No tile prefetching, bulk downloads or offline tile caching; the terrain proxy's cache holds only tiles a page showed.
- Locations belong only in the explicit route, link and storage flows, the `last-view` preference (kept on the device, never sent) and the proxies' caches, which hold nothing about who asked. Canonical URLs, social metadata and sitemap entries never contain user route state.

## The proxies

Nominatim, OSRM, Valhalla and Terrain Tiles go through same-origin proxies on the Worker (loaded on demand), which each pass only listed input to a fixed host, never a URL or host from the page, with the site's `User-Agent` (`Nautavo (+<site>)`) and `Referer` (`siteHeaders`) and no cookie, forwarded address or other header of the visitor's. No request is logged. Every answer reaches the browser with `no-store`, except a terrain tile.

- **Fallback:** only when the proxy itself fails (`workerFailed`: its 500 or 503, a Cloudflare error page such as 1027, or no network answer) does the page ask the service directly, once. The proxy's own 429 and 502 are answers and are never gone around. The direct hosts stay in `connect-src` while the fallback exists.
- **Worldwide pace** (search and routing): one Durable Object class with SQLite storage (`ServicePace`, one instance per host in `PACES`) hands out starts at least 1.1 s apart; a request waits up to 5 s for its start, then the Worker answers 429 with `Retry-After`.
- **Per connection:** a Rate Limiting binding under an HMAC of the connection's address, never the address; without the binding, `consume` in D1.

## Search

- Nominatim is asked only by an explicit act: Enter, or Search in another region after an answer (one request each, never autocomplete), and `/reverse` once when a named point is moved. All on one queue, at least 1.1 s apart per browser.
- Proxy (`src/geocode.ts`): `GET /api/geocode/search` and `/api/geocode/reverse`, only the parameters `geocodeQuery` lists, normalized (text trimmed, single-spaced, lower case; coordinates at 6 decimals; the preferred area in whole degrees or refused). Answers are kept 7 days in Cloudflare's cache under the normalized query; a hit asks neither Nominatim nor the pace. 30 searches a minute per connection (`GEOCODE_LIMIT`, else `LIMITS.geocode`).
- Enter sends the region of the map as `viewbox` (never `bounded`): 2 degrees wide on whole degrees round the middle (`areaRound`). Search in another region sends none.
- Photon suggests while typing, biased to the map's middle at 0.1 degrees; up to 10 answers, at most five shown. Both answers go through `rankPlaces` (`src/places.ts`), which asks nothing. Opening or clearing the search, choosing a place and returning to a searched text ask nothing.
- A text is suggested for, or searched with Enter, from 3 characters, or from exactly two that are both Han characters or both whole Hangul syllables (`longEnough`, `src/places.ts`), whatever the interface's language. Two Han characters typed in a composition are asked for when it ends, as a conversion passes through candidates; Hangul is asked for after the usual rest, composing or not, as a Korean keyboard keeps the last syllable in composition. The queues and the spacing are the same: at most one suggestion request a second from a page.
- Keep the 300 ms debounce, the 1.1 s spacing, the in-memory query cache and the cross-tab coordination (Web Locks and a timestamp, which is not a location store). Do not restore the removed search buttons beside the fields.
- The order of results also uses the device's last position (`devicePosition` in `src/location.ts`), from Use my location with permission granted or from My location in a field, forgotten after 15 minutes. It stays in page memory, asks no permission and enters no request.
- A search left behind (other text, point or screen) is dropped while queued, and ended when another is asked; an ended request has no direct fallback.

## Routing

- Proxy (`src/routing-proxy.ts`): `/api/osrm/*` (`/route/v1/driving`, `/match/v1/driving`) and `/api/valhalla/*` (`/route`, `/trace_route`, `/trace_attributes`), only the listed paths, parameters and fields (`osrmTarget`, `valhallaRouteTarget`, `traceBody`): at most 50 points (10 for a match) at 6 decimals, a Valhalla route's `json` at most 20,000 characters and a trace body at most 128 KiB (413); anything else answers 400. A cancellation reaches the Worker's own request (`enable_request_signal`), and the server gets 20 s.
- Successful answers are cached 6 hours (a GET under its normalized address, a POST as a GET named by the SHA-256 of its normalized body), streamed and never parsed. Refusals (400) pass unstored; the server's 429 becomes the proxy's 429 and other failures its 502. A request with `Cache-Control: no-store` (navigation recalculation, `UNKEPT`) neither reads nor fills the cache. 60 requests a minute per connection (`ROUTING_LIMIT`, else `LIMITS.routing`).
- The page serializes routing starts at least 1.5 s apart, the fallback router's request included (`RequestQueue.started`); a direct request after a proxy failure stays inside its queue task and is not a start. Stale queued calculations are dropped and leave their turn to the next.
- A route change waits 900 ms. The one exception is the first calculation of a route opened by a link, asked at once, one per link. Saved routes, imported tracks, Undo and Redo to a step with its route and an interrupted navigation ask no router.
- **Router order** (`calculate`): with Prefer main roads or Avoid unpaved roads on (both default), Valhalla is primary (`use_highways: 1`, `exclude_unpaved`) and OSRM the delayed fallback, after which the Attention row says the route may use unpaved roads (until surface loads); with both off, OSRM is primary. Changing either calculates again. Valhalla gets `use_ferry: 0.9`; a ferry step shows a notice leading to Crossings. Navigation rerouting asks OSRM first; a saved route's step refresh asks first the router that made it.
- **Detour comparison:** a Valhalla route with Avoid unpaved roads at least 1.5 times and 5 km longer than the straight line through its points (`DETOUR_THRESHOLDS`) is compared once, after 2 s, with the route without the option (`unpavedRoute`: no fallback or retry, cached); a detour shows a notice that turns the option off. Never for saved or imported routes.
- **Saved steps:** a route saved before maneuver details gets them from one routing request when its Itinerary is opened. The new steps are kept only if the fresh route follows the saved one (`sameRoad`: length within 2%, every 200 m within 40 m), storing only the steps: geometry, name and dates never change. When the road changed, the entry records `directionsChecked` and is not asked again.
- **HTTP 429:** a 429 for a route, from the proxy or the server, is a failure of that router: the other router is asked once, never the same service again (no direct fallback or retry). Track check and road attribute pieces stop instead.
- **Cancellation:** a calculation is cancelled only by the next edit, an import or opened route, or Cancel (`newRevision`); the fallback is never asked after it. Other queued work is cancelled when replaced (track check, also by the next check or Keep the recorded track; imported directions, detour comparison, step refresh, road attributes, navigation recalculation when navigation ends), with no further piece or bicycle profile after it. Closing a coloring cancels nothing, and a second load for the route shown adopts the one under way. Revision checks drop late answers. Nothing is cancelled for being slow: the deadline is 30 s, and after 8 s (`STILL_WAITING`) the status offers Cancel.
- Route cache: 20 results for 15 minutes; Calculate route bypasses it. Servers carried by links, saved routes or backups are never asked.

## Imported tracks

**Track check.** Only Calculate route (never the import, nor a file that opens as an activity) sends an imported track to Valhalla `/trace_route` (`map_snap`), in the pieces of `attributePlan`, also cut at U-turns (`turnarounds`): at most 190 km and about 4,000 points each, at most 10, by POST on the routing queue; HTTP 429 stops the rest; page cache of 100 pieces for 15 minutes.

- The car profile is asked first; paths after a matcher's discontinuity come as `alternates` with no extra request (`matchedRoute`).
- A piece with less than 90% of its points within 60 m of the answer, or whose paths do not join within 30 m, is asked once more with the bicycle profile (a fallback). Its answer is kept when it covers the piece in one path where the car's did not, or covers more. A piece still uncovered stays as recorded, unflagged, as does a stretch across a discontinuity. Worst case: 20 requests per Calculate.
- Every result passes `safeResult` (every route point and every 100 m of the recording within 60 m, except replaced glitches and the off-road start or end; at most 2% plus 200 m longer) or is discarded. Matching rules: [Contracts](CONTRACTS.md).

**Directions.** Imported tracks get turn directions only when Itinerary is opened, a TCX or FIT course is exported, or Print route has Turn by turn, through OSRM matching (`osrmMatch`): points evenly spaced within each leg (ladder from 300 m, about 40 requests), at most 10 points a request, never across a route point, without retries (after a failure, only the next explicit choice asks again; an export started while a request is in flight waits for it), page cache of 400 requests for 15 minutes. The geometry never changes.

## Road surface, crossings and shoulders

Asked only for the Surface, Crossings, Shoulder or Attention coloring, or when a terrain elevation profile loads (to level it through tunnels and bridges, `levelStructures`); one load serves all. Valhalla `/trace_attributes`, by POST, only the attributes in `EDGE_ATTRIBUTES`, pieces of at most 190 km (whole legs grouped; never across GPX segment gaps) and about 4,000 points, at most 10 pieces (longer routes get none), no retries, a failed piece is unknown, 429 stops the rest, page cache of 100 pieces for 15 minutes. A recalculated route waits 2 s while a coloring is on. Answers are untrusted (`parseTraceAttributes`).

Valhalla assumes a surface from the road class where OpenStreetMap has none (ordinary roads paved, tracks dirt) and does not say so: keep that limitation and its direction stated in the help, and invent no finer classes. A shoulder not mapped is "Not mapped", never "no shoulder". Matching can pick a parallel road.

## Elevation

- Asked only when Elevation is opened, the Grade or Attention coloring is chosen, Show is tapped in the summary's Ascent (which stays on for later routes in the page), or Elevation here is chosen on the map (one coordinate per explicit choice, never on hover or movement).
- At most about 300 points, evenly spaced within each leg from a fixed ladder so an edit asks only for changed legs, plus leg and segment ends; serialized requests of up to 100 coordinates, no retries, page cache of 5,000 locations for ten minutes. A recalculated route waits 2 s.
- Recorded elevation of an imported file (at least 80% of points) is used locally with no request. Exports include only elevation the page already has (`trackElevations`) and never ask for it.
- Terrain values pass a median filter and ignore small gain and loss; climbs (`src/climbs.ts`) come from the same profile with no request. Bridges and tunnels show terrain until levelled.

## Weather

- Optional: no departure, no Open-Meteo request. A valid departure triggers a debounced request. Without a chosen one, the automatic departure (`src/departure.ts`, the next local :00 or :30) applies once the route is ready and moves forward while the page is visible; it stays in page memory and never enters links, saved routes or backups. Weather, daylight, arrival and replay use it through `departureOf`. An edit fixes the departure; unchecking Automatic departure stores `auto-departure` off, and clearing the field turns it off until reload. Without a departure, Weather asks for one. Weather and sampling coordinates stay in page memory; only a chosen departure enters links, saved routes and backups.
- Departures from the last 90 UTC days up to the 16-day forecast. Departure and arrival plus a margin must fit.
- **Sampling** (`src/weather.ts`): about every 20 km (or one hour when slow), evenly within each leg so none lands beside a control, at most 20 points; spare points go to sharp bends (`routeBends`). With more than 20 controls, keep start and destination and the controls closest to an even spread (named before automatic stops) and say how many were sampled.
- **Refinement:** where neighboring samples differ in alerts (`refineSamples`, `REFINE_THRESHOLDS`), one more request adds at most 20 samples at least 2.5 km apart; a failure keeps the first ones. Worst case: two requests per forecast, 40 coordinates.
- Requests are serialized at least 6 s apart. Cache: 200 locations, 100,000 hourly entries, ten minutes; hits do not extend freshness.
- **Budget**, shared with elevation, per page: 599 coordinates a minute, 4,999 an hour, 9,999 a day, 299,999 in 31 days. Spent, or on HTTP 429, weather and elevation count down (`Retry-After`, else 60 s), retry once on their own, count down once more and only then show Try again.
- Slower speed may ask for more points; otherwise times are recalculated locally.
- **Display:** the worst case within 1 hour either side, with the thresholds of `src/weather-risk.ts`; alike consecutive samples share a card (`MERGE_THRESHOLDS`), start, stops and destination keep their own. Wind is meteorological (from), compared with the track bearing (outgoing edge at bends, incoming at the destination, never across segment gaps), shown as head, tail or crosswind at the nearest hour; arrows point where it blows and colors show the mean strength (`windStrength`, from km/h), apart from the gust alert.
- Do not restore the planned-stop field or forecast button, and add no map-wide weather overlay. Attribution stays in the map credits.

## Daylight, colorings and marks

Daylight is calculated locally from the route and the same passage times as weather. Colorings and route marks are visual only and never change the route, links or GPX.

## Maps

One vector base map (OpenFreeMap style, `src/basemap.ts`) serves the planner and navigation; each layer's sources load only while it is active, Satellite draws the Standard labels over EOX imagery, and no service worker caches anything. Without the style, route and markers draw on a plain background with a notice; without WebGL there is no map, and the panel still plans and exports.

## Terrain tiles

- `GET /api/terrain/{z}/{x}/{y}.png` (`src/terrain-proxy.ts`): zoom 0 to 15 and a column and row inside it, without signs or leading zeros (else 400), passed to the fixed S3 host, which gets 8 s. S3's 404 is the proxy's 404 and other failures its 502, neither kept.
- A tile is cached a year and sent with `Cache-Control: public, max-age=31536000, immutable`, the only Worker answer the browser may keep. No pace or per-connection limit.
- **Daily ceiling:** `DAILY_TILES` (40,000) a UTC day, counting every tile served, from the cache or not. Each isolate adds its count to D1's `daily_count` on its first tile and every `FLUSH_EVERY` (25); past the ceiling, 503 with `limit: 'daily'` and `Retry-After` until midnight UTC.
- **Page fallback** (`withTerrainFallback`): the visit's first tile goes to the proxy alone. Once the proxy itself fails (no answer, 500, 503 or a Cloudflare error page), that tile and all later ones come from S3 for the visit, so none costs two requests. A 404, a 502, the 10 s deadline and a cancelled tile keep the proxy.

## Location and the first view

The first view never asks for location: a route is fitted; an allowed location frames the map; a denied one uses the IP region; an unknown one the last view, else the IP region. The region is one same-origin `GET /api/region` per tab session at most, unless Open near me is off: the Worker rounds Cloudflare's request location to 0.1 degrees, answers with `no-store` and logs nothing.

## Pages inside the app

Help, What's new, the privacy page and the terms shown as areas read their page from the site, without the route, once per page load. Each is asked for in one language, which the address names (`./help?lang=es`): the one in use, then, once that one shows, English and those of `KEPT_AHEAD` ([Internationalization](INTERNATIONALIZATION.md)). One that takes more than 15 seconds counts as failed. The area then shows its English text if it is already here, and else says so; it is tried again only when the area is next entered or the language changes. A page of text or the home page opened at its bare address on a device that reads another language makes one such request too, for itself, with the same limit. Each showing counts one page view.

## Share image and printed route

Both are made on the device from data the page already has and request nothing for it, except the OpenFreeMap style and tiles of their own map views (one or two views; none for the printed route's Line map), never kept; print directions are the one case above. An option whose data is missing stays off. They leave the device only through Share or Download (a route's image with a message carrying its link).

## Offline

Without a connection, Calculate route keeps the route on screen and sends nothing. What fails offline (routing, weather, elevation, surface, directions, map style and tiles in view) says so and makes one new attempt on the `online` event if nothing changed (`onlineAttempt`, one waiting attempt per feature; `refetchTilesOnline`). There is no offline mode, service worker (beyond the retired one, [Navigation](NAVIGATION.md)) or install prompt.

## Usage analytics

PostHog on `https://eu.i.posthog.com` through its own SDK (`src/analytics.ts`), not `request`: `cookieless_mode: 'always'`, `person_profiles: 'never'`, never `identify()` or `alias()`, no autocapture, automatic page views, replay, surveys, flags, remote configuration or external scripts. Only the events and values of `EVENTS` are sent:

- `$pageview` (once per page), `route_planned` (`points`: `2`, `3-5`, `6+`), `track_imported` and `file_exported` (`format`; `kind` `track` or `course`), `route_printed`, `route_shared`, `replay_started`, `navigation_started`, `preferences_changed` (`setting`, never its value), `language_changed` (`language`) and `account_used` (`action`: `signed_in`, `signed_out`, `exported`, `deleted`).

`beforeSend` rebuilds every event from those lists and a fixed set of the SDK's properties. Every address is cut to origin, path and `?lang=` (`cleanUrl`). Coordinates, names, addresses, search text, geometry, departure, saved data and emails are never sent, and search has no event. A new event or property is the maintainer's decision; keep the privacy page, help and README in step.

Only a build with `VITE_PUBLIC_POSTHOG_KEY` (passed to Deploy's build step) has analytics, loaded after the page when idle; CI, local, preview and self-hosted builds send nothing, carry no SDK and leave the address out of the security headers.
