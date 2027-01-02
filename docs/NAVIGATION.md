# Agent rules: Guided navigation

Part of the instructions for coding agents. [`AGENTS.md`](../AGENTS.md) holds the rules that always apply and says when to read this document; what this document says is as binding as `AGENTS.md` itself when a task touches its subject.

## Guided navigation (#31)

Guided navigation is experimental (2026-11, the maintainer's decision): planning is Nautavo's purpose, and navigation is never promoted over it. A change to it updates the README, help, privacy disclosures and [Services](SERVICES.md) as needed.

## Screen and map

- Navigate, in the phone route summary, opens a full-screen view (`src/navigation-ui.ts`): next maneuver and the one after, remaining distance and time, arrival and a heading-up map. It follows the direction of travel while moving and the compass when stopped (`isMoving`). Compass readings stay on the device; magnetic heading becomes true north with WMM2025 (`src/declination.ts`, public-domain coefficients checked against NOAA's test values; replace with WMM2030 when published).
- The map is the planner's library, style and loader, adjusted in `src/navigation-style.ts` (local names, roads twice as wide), with the same credits dialog. It uses MapLibre's gestures: a zoom keeps following (the camera eases back after it, `EASE_BACK`); a pan or turn leaves a free view; Re-center returns; the compass button puts north up, kept until Re-center. Browser callout, loupe and selection are blocked on this screen.
- Without tiles or style, route, maneuvers and position draw on a neutral background with a notice; without WebGL, directions only. Navigation never depends on tiles.
- Chips show sunset or sunrise ahead (before the arrival and within the hour, `sunAhead`) and a steep or unpaved Attention stretch already loaded (within 1 km, `attentionAhead`), computed on the device with no request. Weather stays in the planner, where it is current: the navigation has no weather chip.

- Simulate route and Play activity replay positions on this screen with no location, compass, wake lock or request.

## Location

- `watchPosition` starts only after Start navigation (or on the planner map by `src/user-location.ts`: with the page when permission is already granted, else after a tap on Use my location; startup never calls geolocation without permission). It shows an indicator and stops on End or when the page is hidden. The planner's location has no off switch: it pauses while the page is hidden and during navigation, ends when the permission is revoked and never changes the route.
- Positions stay in page memory only: never in links, saved routes, backups, storage or requests, except the reroute request.
- **Which pass** (#191): a live start on a road the route uses more than once (`PASS_GAP`, 500 m) asks Which way are you going?, one button per pass; never within 300 m of the route's start, and a GPS course within 60 degrees of one pass answers by itself. Local only.
- **Continue after a reload** (#138): the route kept in this tab's `navigation` sessionStorage entry shows without routing and asks Continue navigation or Not now; location and compass start only after Continue, from the distance travelled. A different address hash, malformed data or an entry older than 30 minutes is discarded.

## Return to route and rerouting

- Off route: beyond the larger of 50 m and 1.5 times the fix accuracy for 5 s; back within the larger of 25 m and the accuracy; fixes worse than 100 m are ignored (`createOffRouteDetector`). The banner points straight to a rejoin point ahead (`rejoinPoint`, 10 km window), never behind, labeled "Straight line, not by road", with no request and offline.
- Rerouting is online only and leads back to the planned route: one request from the position to 300 m past the rejoin point (never past the next route point), then the new path joined to the rest of the track (`spliceRoute`), in page memory only; route, links, saved routes and GPX never change.
- Automatic while `auto-reroute` is on (default; switched in the start notice, Settings or a chip): online, off route for 15 s, at most once every 60 s and 20 times per navigation; the Recalculate route button shares the 60 s interval and hides offline. It uses `navigationRoute` on the routing queue (OSRM, then Valhalla), no retries.
- The request carries the position at full precision (`gpsPoint`, 6 decimals) and, while moving, the GPS course (within 60 degrees). It is the only position ever sent, never stored: it goes through the routing proxy with `Cache-Control: no-store`, or once directly when the proxy fails. Worst case: one request a minute per device, two when OSRM fails.

## Screen, voice and safety

- Request a Screen Wake Lock while navigating and release it on stop; say that browsers stop tracking with the screen off or the tab hidden (the help and README add that iOS Safari is the strictest).
- Voice (#190) uses `speechSynthesis` only, off by default (`navigation-voice`). It sets the language, in the variant of the device where a local voice has it (`spokenLanguage`), and chooses no voice, and no text may promise on-device or offline speech. `src/navigation-voice.ts` decides what to say (maneuver far, near and at the turn, arrival, off and back on route, recalculation, sunset), each once. Speech starts from the Start or Continue tap and stops on End and while hidden. Do not change the audio session: on iOS every type tried stayed muted in silent mode and paused music.
- The start notice, tagged Experimental, says first that navigation can go wrong, especially without signal, offers the route's export for a navigation app, then recommends safe use in a calm tone. Don't show this notice again is the `navigation-notice` preference. Its close and Escape return to planning and keep nothing changed in it; it never blocks use. The help may name OsmAnd and Organic Maps, never the interface.

## No service worker

(2026-11, the maintainer's decision.) Browsers called pages served by a worker not secure, and an offline copy suggested a navigation a browser cannot keep reliable. Nautavo needs a connection to open; an open page keeps working without one. `src/sw.ts` stays at `/sw.js` only to retire the former app shell: it deletes `nautavo-shell-` caches and unregisters, with no fetch handler; `removeServiceWorker` does the same from every page, only for `/sw.js`, touching no other registration or cache. Keep both while browsers may hold the old worker. Never add a service worker, offline page cache or install prompt without a new decision; the manifest keeps `display: browser`.
