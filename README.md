# <img src="src/brand/icon.svg" width="48" height="48" alt="" align="absmiddle" /> Nautavo

Plan routes and export the complete track as GPX.

A static web tool that turns addresses, coordinates and map points into a GPX 1.1 file with the complete track and named waypoints, and shows the weather, elevation and road surface along the way. An account syncs saved routes and favorite places between devices.

Open the [home page](https://nautavo.com/) for an example, or go straight to [Plan](https://nautavo.com/plan).

## Features

- **Plan** with addresses, coordinates, map points or your location, on a map that turns.
- **Edit:** add a stop by dragging the route line, move, remove and reorder points on the map or in the list, reverse, add a return trip, undo, redo and lock the route.
- **Review** distance, time from your own average speed, an itinerary with turn directions, elevation and climbs, road surface and daylight.
- **Weather** along the route for the departure time, with wind relative to the route and risk alerts.
- **Import** GPX, FIT and TCX tracks as they were recorded, aligned to the roads actually taken when you ask, and **export** GPX 1.1 with the complete track and named waypoints, or a TCX or FIT course with the turns for GPS devices and watches, all with the elevation already loaded.
- **Navigate** on a phone (experimental) with turn directions, a heading-up map, a way back to the route and optional spoken directions.
- **Replay** recorded activities at their own pace, with moving time, speeds, heart rate, cadence, power and temperature, charts with a shared cursor and the track colored by speed, heart rate, power or grade, apart from the route you are planning.
- **Layers and analyses:** standard, topographic and satellite, with route coloring by daylight, grade, surface, crossings (bridges, tunnels, ferries, tolls, gates and borders), mapped shoulders or attention (steep, unpaved and dark stretches in one view).
- **Share an image** of a route as a boarding pass (departure, arrival, weather on the way and climbs) or of a recorded activity with its zones, for messages and social media.
- **Print a route** as a PDF made on the device: an A5 booklet from A4 sheets folded in half, or an 8-page pocket book from one sheet, with the map, numbers, profile, turn by turn, weather on the way and a QR code of the route's link.
- **Save and share:** route links, saved routes and favorite places in this browser, in **Saved**, synced between devices with an account, and backups.
- Available in English and Portuguese.

## Quick start

1. Open [nautavo.com](https://nautavo.com/).
2. Enter addresses or `latitude, longitude` in **Start** and **Destination**, or pick points on the map; the empty planner groups **Choose on map** and **Import a file** below the two fields. On phones, the collapsed planner keeps **Import a file** below its prompt. You can also start from a favorite place in a point's menu or a route in **Saved**.
3. Add stops, adjust the points and review the calculated route in its tabs: **Itinerary**, **Weather** and **Elevation** (under the map on a computer); Layers and analyses colors it by surface, crossings, shoulder, grade, daylight or the stretches that need attention.
4. Press **Export**, then **Download GPX** (**Share GPX** on a phone or tablet that can share files, which keeps the file name in browsers such as Firefox on iPhone); TCX and FIT courses with the turns, the route link, **Route image** and **Print route** are in the same menu. **Save route** asks for the route's name and keeps it in this browser.

The app has four areas: **Plan**, **Saved** (Routes and Favorite places), **Settings** and **My account** (where accounts are offered). Phones have a bar at the bottom with Plan, Saved, My account and **More**, whose menu holds Settings, Help and What's new; wide screens have a rail on the left with all of them. Help and What's new open over the planner, which keeps the route being edited, and every area has its own address (`/plan`, `/saved`, `/account`, `/settings`, `/help`, `/changelog`), which a reload, a bookmark or a new tab opens.

Choose an approximate address result in **Plan** or **Favorite places** to adjust its location on the map before confirming.

In **My account**, tap the email row to sync saved routes and favorite places now. The row indicates when another tab is syncing.

The [Help page](https://nautavo.com/help) says how to use each part. [What's new](https://nautavo.com/changelog) has the main new features and improvements, and the [changelog](CHANGELOG.md) every change.

## Good to know

- Nothing is saved automatically: **Save route** keeps the route in this browser; export backups, since clearing browser data removes saved routes and favorite places.
- On phones, Undo and Redo appear when available between **Layers and analyses** and **More map tools**. The compass appears last on a turned map.
- Points too close together for the map to show apart share one pin with their numbers; tap it to choose one.
- Routing uses a car profile; **Prefer main roads** favors highways and **Avoid unpaved roads** avoids the unpaved roads OpenStreetMap maps, neither guaranteed, and estimates exclude stops and traffic.
- Share links store points and options, not an imported track's geometry: share the GPX for the exact track. A route whose link would be too long to share (many points with long names) leaves the link out and is shared as a GPX, TCX or FIT file.
- Nautavo needs a connection to open. A page already open keeps working without one: saved routes open and download, but map tiles, routing, search, weather, elevation and surface need a connection; what could not load is fetched once when it returns.
- Navigation is experimental: before a reload, a recalculation keeps a stop passed only during a deviation. It needs the tab open and the screen on (iOS Safari is the strictest) and can lose the route without signal; for long trips, export the route to a navigation app. Weather risks are a review aid, not an official warning.

The [Help page](https://nautavo.com/help) says how to use them.

## Privacy

- Without an account, no cookies and no saved route stored on the site's own server (route and search requests stay only in Cloudflare's cache, as below); besides the files, it only answers the approximate region by IP, which can be turned off.
- The account (18 or older, sign-in by email code) keeps the email address and the synced saved routes and favorite places on the site's server (Cloudflare D1, not end-to-end encrypted), with one session cookie; Resend sends the code and Cloudflare Turnstile checks the browser when My account shows its sign-in or sends a code. My account exports or deletes the account at any time; privacy requests go to privacy@nautavo.com.
- Visits and how often each feature is used are counted with PostHog (EU cloud) without cookies or browser storage and without identifying anyone: a fixed list of events, page addresses without the route, never places, routes, typed text or the account's email. Builds without the project key (local and self-hosted ones) send nothing. The [privacy page](https://nautavo.com/privacy) lists what is counted.
- Routing, search, map, weather, elevation and surface providers receive the locations each request needs, and those the page asks directly your IP address. Moving a point that has a place's name asks Nominatim for the name of its new place. Address searches (on Enter, with the region of the map in whole degrees, or by Search in another region) and those names go through the site's server, which asks Nominatim without your IP address and keeps each answer up to 7 days in Cloudflare's cache, with nothing about who asked; if that server fails, the page asks Nominatim directly once. Route requests to OSRM and Valhalla (routes, imported tracks, road data and navigation's way back) go through it the same way, kept up to 6 hours, except the way back from your position, which is never kept. The Topographic map's terrain tiles go through it too, kept in Cloudflare's cache, and the page asks Amazon S3 directly for the rest of the visit when that server fails or has served its daily share of tiles. Weather is asked for the route's departure (by default the next half hour, which can be turned off); elevation only when you open it or choose its route coloring or Attention, and surface, crossings and shoulders only when you choose their route colorings or Attention, or open Elevation (to level its profile through tunnels and over bridges). A track imported as a route goes to the Valhalla server only when you tap Calculate route, to align it to the roads; a recorded activity is opened on the device only.
- Your location is used only after the browser allows it and stays on the device, except when you add it as a route point or a navigation recalculation sends the current position.
- Saved routes, favorite places and preferences stay in this browser, unless an account syncs the routes and places.
- Spoken directions, off by default, use the browser's speech synthesis. The browser and the system choose the voice, and some voices are processed by a remote service, so Nautavo does not guarantee that the speech is processed on the device.
- A recorded activity's times, heart rate and other sensor values are read on the device, kept only while the page is open and never saved or sent.

The [Help page](https://nautavo.com/help) says what each service receives and when, and [services and privacy](docs/SERVICES.md) has each request, provider, limit and term.

## Local development

```sh
npm ci            # install with Node.js 22.23.4+ (.nvmrc; Node 24.15+ and 26+ also supported)
npm run dev       # serve at http://localhost:5173/
npm run build     # type-check and build the production version
npm run preview   # serve that build with its Worker at http://localhost:4173/
```

## Validation

```sh
npx playwright install chromium              # once, for browser tests
npm run lint                                 # ESLint
npm run format:check                         # Prettier
npm run knip                                 # unused files, exports and dependencies
npx vitest run tests/<name>.test.ts          # each unit test file the change affects (public services mocked)
npm run test:browser -- tests/<name>.spec.ts # each browser spec the change affects
npm run build                                # TypeScript check and production build
```

Locally, run only the test files the change affects, named on the command line. The complete unit and browser suites (`npm test`, `npm run test:browser`) run only in GitHub Actions, in every pull request's CI. Opt-in checks that use real services, local files or the real Worker (`npm run test:integration`, `npm run test:tracks`, `npm run test:worker`, `npm run measure`, `npm run lighthouse`, `node scripts/browser-check.mjs`) are described in [docs/TESTING.md](docs/TESTING.md#local-validation).

## Deployment

GitHub Actions runs checks on pull requests and pushes to `main`, and successful builds of the current `main` commit deploy to Cloudflare Workers, as static assets, at `https://nautavo.com/`. A Lighthouse workflow, run on demand, audits the live site. Changes reach `main` only through pull requests that pass CI. The site uses `/` as its base path; see the [brand and hosting notes](docs/BRAND.md) before changing the hosting path. To publish your own copy at another domain, see [self-hosting](docs/SELF-HOSTING.md).

## Contributing

See the [contributing guide](CONTRIBUTING.md) before opening a pull request. Participation follows the [Code of Conduct](CODE_OF_CONDUCT.md), and security vulnerabilities are reported privately as described in the [security policy](SECURITY.md).

## Credits and license

Built with [MapLibre GL JS](https://maplibre.org/), [maplibre-contour](https://github.com/onthegomap/maplibre-contour), [OSRM](https://project-osrm.org/), [Valhalla](https://valhalla.github.io/valhalla/), [Nominatim](https://nominatim.org/), [Photon](https://github.com/komoot/photon), [Vite](https://vite.dev/) and [Vitest](https://vitest.dev/). The map by [OpenFreeMap](https://openfreemap.org/), © [OpenMapTiles](https://www.openmaptiles.org/); relief from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen, AWS Open Data); satellite imagery by [EOxCloudless](https://cloudless.eox.at/). Weather data by [Open-Meteo](https://open-meteo.com/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with passage times and risk summaries calculated here; elevation from the [Copernicus DEM GLO-90](https://doi.org/10.5270/ESA-c5d3d65) via Open-Meteo. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The Nautavo wordmark is drawn from the [Sora](https://github.com/sora-xor/sora-font) typeface ([SIL Open Font License 1.1](https://openfontlicense.org/)). Compass headings are corrected to true north with the [World Magnetic Model](https://www.ncei.noaa.gov/products/world-magnetic-model) (NOAA NCEI and BGS, public domain).

The bundled MapLibre GL JS and maplibre-contour libraries use the BSD 3-Clause license, [fflate](https://github.com/101arrowz/fflate) (route-link compression) the MIT license and [posthog-js](https://github.com/PostHog/posthog-js) (visit counts) the Apache License 2.0; the Worker bundles [Hono](https://hono.dev/) and [Better Auth](https://better-auth.com/), under the MIT license. The complete notices of these and of the libraries they bring are included in [third-party notices](public/THIRD_PARTY_NOTICES.txt) and copied into the production build.

Application code is licensed under [MIT](LICENSE). Data and dependencies retain their own licenses. No affiliation with the public service operators.

[Report a bug or contact the maintainer](https://github.com/t00ls-dev/nautavo/issues/new/choose) · [Report a security vulnerability privately](https://github.com/t00ls-dev/nautavo/security/advisories/new) · [Report a map issue](https://www.openstreetmap.org/fixthemap)
