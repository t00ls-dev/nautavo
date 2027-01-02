<h1>
  <a href="https://nautavo.com/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="src/brand/logo-dark.png">
      <img src="public/email/logo.png" width="249" height="48" alt="Nautavo">
    </picture>
  </a>
</h1>

Plan routes and export the complete track as GPX.

Nautavo turns addresses, coordinates and map points into a GPX 1.1 file with the complete track and named waypoints, and shows the weather, elevation and road surface along the way. It runs in the browser, in English, Portuguese, Spanish, French, German, Italian, Dutch, Japanese, Simplified Chinese, Traditional Chinese, Thai, Russian, Korean and Indonesian.

## Main features

- **Plan and edit** routes with addresses, coordinates, map points or your location: add, move, remove and reorder stops, reverse, add the return trip, undo and redo.
- **Review** distance, time at your own average speed, turn directions, elevation and climbs, road surface, crossings, daylight and the weather for your departure.
- **Import** GPX, FIT and TCX tracks as recorded, align them to the roads when you ask, and **export** GPX, or TCX and FIT courses with turns.
- **Save and share:** saved routes and favorite places, synced between devices with an account, route links, backups, an image of the route and a printed PDF booklet.
- **Replay** recorded activities with their speed, heart rate, cadence and power.
- **Navigate** on a phone, an experimental feature that needs the tab open and the screen on (iOS Safari is the strictest).

Routing uses a car profile, so check that a route suits how you travel. Weather and road data are a review aid, not an official warning. The app needs a connection to open.

Route, search, map, weather and elevation requests send the locations they need to the providers, an account keeps the email address and the synced saved routes and favorite places on the site's server, and nautavo.com counts visits and feature use without cookies. The [privacy page](https://nautavo.com/privacy) says what is sent and kept.

## Development

The exact Node.js version that CI and Deploy use is in [`.nvmrc`](.nvmrc), now 26.15.1. The supported versions are Node.js 22.23.4 or newer in the 22 line, 24.15 or newer in the 24 line, and 26 or newer (`engines` in [`package.json`](package.json)).

```sh
npm ci            # install
npm run dev       # serve at http://localhost:5173/
npm run build     # type-check and build the production version
npm run preview   # serve that build with its Worker at http://localhost:4173/
```

The checks to run before a pull request are in [Local validation](docs/TESTING.md#local-validation). Changes reach `main` only through pull requests that pass CI, and each merge publishes nautavo.com.

## Documentation

| Subject                      | Document                                                                                       |
| ---------------------------- | ---------------------------------------------------------------------------------------------- |
| Contributing and publication | [CONTRIBUTING.md](CONTRIBUTING.md)                                                             |
| Structure of the code        | [Architecture](docs/ARCHITECTURE.md)                                                           |
| Stored data and link formats | [Contracts](docs/CONTRACTS.md)                                                                 |
| Requests, caches and privacy | [Network](docs/NETWORK.md), [Services, terms and limits](docs/SERVICES.md)                     |
| Account and sync             | [Accounts](docs/ACCOUNTS.md)                                                                   |
| Navigation                   | [Navigation](docs/NAVIGATION.md)                                                               |
| Interface, text and brand    | [Interface](docs/INTERFACE.md), [Brand](docs/BRAND.md), [Accessibility](docs/ACCESSIBILITY.md) |
| Tests                        | [Testing](docs/TESTING.md)                                                                     |
| Cloudflare and your own copy | [Hosting](docs/HOSTING.md), [Self-hosting](docs/SELF-HOSTING.md)                               |
| Changes                      | [CHANGELOG.md](CHANGELOG.md)                                                                   |
| Coding agents                | [AGENTS.md](AGENTS.md)                                                                         |

[Code of Conduct](CODE_OF_CONDUCT.md) and [security policy](SECURITY.md).

## Credits and license

Built with [MapLibre GL JS](https://maplibre.org/), [maplibre-contour](https://github.com/onthegomap/maplibre-contour), [OSRM](https://project-osrm.org/), [Valhalla](https://valhalla.github.io/valhalla/), [Nominatim](https://nominatim.org/), [Photon](https://github.com/komoot/photon), [Vite](https://vite.dev/) and [Vitest](https://vitest.dev/). The map by [OpenFreeMap](https://openfreemap.org/), © [OpenMapTiles](https://www.openmaptiles.org/); relief from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen, AWS Open Data); satellite imagery by [EOxCloudless](https://cloudless.eox.at/). Weather data by [Open-Meteo](https://open-meteo.com/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with passage times and risk summaries calculated here; elevation from the [Copernicus DEM GLO-90](https://doi.org/10.5270/ESA-c5d3d65) via Open-Meteo. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The Nautavo wordmark is drawn from the [Sora](https://github.com/sora-xor/sora-font) typeface ([SIL Open Font License 1.1](https://openfontlicense.org/)). Compass headings are corrected to true north with the [World Magnetic Model](https://www.ncei.noaa.gov/products/world-magnetic-model) (NOAA NCEI and BGS, public domain).

The bundled MapLibre GL JS and maplibre-contour libraries use the BSD 3-Clause license, [fflate](https://github.com/101arrowz/fflate) (route-link compression) the MIT license and [posthog-js](https://github.com/PostHog/posthog-js) (visit counts) the Apache License 2.0; the Worker bundles [Hono](https://hono.dev/) and [Better Auth](https://better-auth.com/), under the MIT license. The complete notices of these and of the libraries they bring are included in [third-party notices](public/THIRD_PARTY_NOTICES.txt) and copied into the production build.

Application code is licensed under [MIT](LICENSE). Data and dependencies retain their own licenses. No affiliation with the public service operators.

[Report a bug or contact the maintainer](https://github.com/t00ls-dev/nautavo/issues/new/choose) · [Report a security vulnerability privately](https://github.com/t00ls-dev/nautavo/security/advisories/new) · [Report a map issue](https://www.openstreetmap.org/fixthemap)
