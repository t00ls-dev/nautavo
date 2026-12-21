# Contributing to Nautavo

Thanks for your interest in improving Nautavo, a static route planner with GPX export.

## Architecture and boundaries

Nautavo has two parts, both published on Cloudflare Workers:

- **A static interface**: HTML, TypeScript, Vue and MapLibre GL JS built with Vite and served as static files. Route editing, GPX import and export, saved routes and preferences work in the browser.
- **A small backend**, the Worker in [`src/worker.ts`](src/worker.ts). It answers the approximate region of the connection, passes search (Nominatim), routing (OSRM and Valhalla) and terrain tile requests on to their services through proxies that limit and cache requests as each service's terms ask, and serves the optional account. The account signs in with an email code and syncs only saved routes and favorite places, kept in Cloudflare D1, while preferences stay on the device ([`docs/ACCOUNTS.md`](docs/ACCOUNTS.md)). The app works without an account.

[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) says which file is responsible for each part, and [`docs/NETWORK.md`](docs/NETWORK.md) when each request is made.

These limits are fixed. Proposals that break them will not be accepted:

- No paid services, and nothing that asks for a card. Private service credentials stay out of the browser and the repository, and there is no remote AI.
- The site's server keeps only these four kinds of data:
  - **Account data**, only for people who ask for a sign-in code or have an account: the email address, the codes and sessions, and the synced saved routes and favorite places.
  - **Operational limit counters**: how many requests a connection, an email address or an account made in a window of time. Each is named by a keyed hash (HMAC), never by the address, email or IP in clear, so they exist without an account too. The proxies' pace and daily ceiling count requests in all, not per person (`src/rate-limit.ts`, `src/service-pace.ts`, `src/daily-count.ts`).
  - **Cached answers** of the search, routing and terrain services, for a limited time. They can contain the places and routes asked for, with nothing about who asked.
  - **Metrics** of the Worker's proxies, in Workers Analytics Engine (`proxyUsage` in `src/proxy.ts`, `docs/NETWORK.md`): one data point per proxy answer with only the service, the path's fixed name, the result, the pace's wait and the duration, never an IP address, a visitor or route identifier, a search or a coordinate. They count how the proxies answer, not how the site is used, and a new field needs the maintainer's decision.
- The only usage analytics are nautavo.com's cookieless usage counts with PostHog (`src/analytics.ts`), kept by PostHog and not by the site's server: a fixed list of events, never locations, routes, typed text or the account's email; a new event or property needs the maintainer's decision.
- It relies on public services (OSRM, Valhalla, Nominatim, Photon, Open-Meteo and the map tile providers). Changes must respect their usage policies and the existing request spacing, debouncing and caching. Do not add bulk downloads, prefetching or retry loops.
- Routing currently uses a car profile only.

For large or architectural changes, [open an issue](https://github.com/t00ls-dev/nautavo/issues/new/choose) first so the approach can be discussed before you invest time in it.

## Setup and validation

The [Local development](README.md#local-development) and [Validation](README.md#validation) sections of the README list the install and check commands. The supported Node.js versions are set by the `engines` field in [`package.json`](package.json). Before opening a pull request, run the static checks, unit tests, build and the browser specs that cover the change, and report the real results; the pull request's CI runs the complete unit and browser suites. If you also tested by hand, say what was checked and the result; no specific device is required.

## Workflow

1. Fork the repository (or create a branch if you have write access) and keep each pull request focused on one change.
2. `main` is protected. Changes reach it only through pull requests that:
   - pass the `Lint, test and build` CI check;
   - are up to date with `main`;
   - have all review conversations resolved;
   - are merged with squash only.
3. The pull request title becomes the commit title on `main`. Write it in concise, imperative English, matching the existing history (for example, `Keep the chosen language across reloads`).

## Rules for changes

Repository documentation, templates, code comments, commit messages, pull request titles and bodies, and GitHub repository text must be in English. Preserve Portuguese website interface text and tests, localized metadata, user-provided names and required attribution.

- UI text changes update [`src/i18n.ts`](src/i18n.ts) with the English key and the Portuguese translation; check switching languages in both directions.
- User-visible behavior changes update the README ([`README.md`](README.md)) and the help page (its text in [`src/content/HelpContent.vue`](src/content/HelpContent.vue), its metadata in [`help.html`](help.html)).
- User-visible changes add an entry to [`CHANGELOG.md`](CHANGELOG.md) and, in English and Portuguese, to the What's new page (its text in [`src/content/ChangelogContent.vue`](src/content/ChangelogContent.vue)), under the date of the merge, in the matching section (Added, Changed, Deprecated, Removed, Fixed or Security). Write it for site users, not contributors; internal changes (CI, dependencies, tests, repository documentation) have no entry.
- Changes to main features, file formats, external services or public pages, and every change to the help or What's new pages, check the SEO metadata (page titles and descriptions in both languages, [`src/seo.ts`](src/seo.ts), JSON-LD) and update [`public/sitemap.xml`](public/sitemap.xml), including each changed page's `lastmod`; a new public page also needs a Vite build entry and a sitemap entry, which adds it to the Lighthouse audit (`npm run lighthouse`).
- New or changed external services also update the privacy disclosures and credits (see [`docs/SERVICES.md`](docs/SERVICES.md)).
- Do not commit UI screenshots, temporary build output (such as `dist/`) or test reports (such as `playwright-report/`). Screenshots can be attached to issues and pull requests; check that they show no personal location. Official assets that the project generates and versions, such as the code email's logo (`public/email/logo.png`, from [`scripts/generate-brand.mjs`](scripts/generate-brand.mjs)), are committed.
- Do not use emoji as interface icons; use the shared SVG icons in [`src/icons.ts`](src/icons.ts).
- Tests must mock every external HTTP service.

## Publication

Every merge to `main` publishes https://nautavo.com/: CI runs the static checks, unit tests, build and the complete browser suite on the merge commit, and when they pass the Deploy workflow builds that commit, publishes it and checks that the site serves it and that its account answers. There are no releases or release branches.

- **Order:** one deployment runs at a time, and only the current commit of `main` is published, so an older run never replaces a newer one. A commit whose CI fails is not published, and the site keeps the previous one.
- **Which version is live:** the `prod` environment in GitHub lists each deployment with its commit, and each Worker version carries the commit as its tag.
- **Rollback:** revert the commit in a pull request. When that cannot wait, the maintainer runs `npx wrangler rollback <version id> --env prod` (or Deployments in the Cloudflare dashboard) and then reverts it, since the next merge publishes `main` again.
- **Database:** before publishing, Deploy applies the new D1 migrations of the commit to prod. Migrations only go forward and only add, so the version still published keeps working on the new schema, and a rollback of the code leaves the database as it is.
- **Failure:** a failed migration or deployment leaves the published version in place; a failed check of the published page leaves a red run to look into at once.

Changelog entries are listed by the date of their merge, newest first; they are live once merged. There are no versions.

## AI-assisted contributions

Contributions made with AI tools are welcome when the author has reviewed, understood and tested the change. [`AGENTS.md`](AGENTS.md) holds the instructions used by coding agents, with the details in the topic documents of [`docs/`](docs/) it sends to, and is a useful reference for anyone working on the code.

## Community

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security vulnerabilities privately as described in the [security policy](SECURITY.md), never in public issues.
