# Contributing to Nautavo

Thanks for your interest in improving Nautavo, a static route planner with GPX export.

## Architecture and boundaries

Nautavo has two parts, both published on Cloudflare Workers:

- **A static interface**: HTML, TypeScript, React and MapLibre GL JS built with Astro and Vite and served as static files. Route editing, GPX import and export, saved routes and preferences work in the browser.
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
- User-visible behavior changes update the README ([`README.md`](README.md)) and the help page ([`src/articles/help/`](src/articles/help/)).
- User-visible changes add an entry to [`CHANGELOG.md`](CHANGELOG.md), the complete record, under the date of the merge, in the matching section (Added, Changed, Deprecated, Removed, Fixed or Security); internal changes (CI, dependencies, tests, repository documentation) have no entry.
- Only new features and improvements that significantly change how the site is used also go, shorter and in English and Portuguese, to the What's new page ([`src/articles/changelog/`](src/articles/changelog/)). [What the public site says](docs/INTERFACE.md#what-the-public-site-says) has the criteria for it, the help and the other public pages.
- Changes to main features, file formats, external services or public pages, and every change to the help or What's new pages, check the SEO metadata (page titles and descriptions in both languages, [`src/seo.ts`](src/seo.ts), JSON-LD) and update [`public/sitemap.xml`](public/sitemap.xml), including each changed page's `lastmod`; a new public page also needs its page in [`src/pages/`](src/pages/) and a sitemap entry, which adds it to the Lighthouse audit (`npm run lighthouse`).
- New or changed external services also update the privacy disclosures and credits (see [`docs/SERVICES.md`](docs/SERVICES.md)).
- Do not commit UI screenshots, temporary build output (such as `dist/`) or test reports (such as `playwright-report/`). Screenshots can be attached to issues and pull requests; check that they show no personal location. Official assets that the project generates and versions, such as the code email's logo (`public/email/logo.png`, from [`scripts/generate-brand.mjs`](scripts/generate-brand.mjs)), are committed.
- Do not use emoji as interface icons; use the shared SVG icons in [`src/icons.ts`](src/icons.ts).
- Tests must mock every external HTTP service.

## Publication

Every merge to `main` publishes https://nautavo.com/: CI runs the static checks, unit tests, build, the complete browser suite and a rehearsal of the publication on the merge commit, and when they pass the Deploy workflow builds that commit, publishes it and checks that the site serves it, every page and file, and that its account answers. There are no releases or release branches.

- **Order:** one deployment runs at a time, and only the current commit of `main` is published, so an older run never replaces a newer one. A commit whose CI fails is not published, and the site keeps the previous one.
- **Two versions each time:** a page asks for its files as they are needed, and each Worker version has only its own, so while a new one reaches every place, and for a tab opened before it, a file of the other would be missing. So Deploy first publishes the version live again, its own Worker and pages, with the hashed files of the next one too: nothing a person sees changes. A minute after the site has them all, it publishes the next one, with the files of both. The next deployment starts from whatever is live by then, so no publication needs a step of its own, whatever it changes.
- **Tabs of an earlier version:** the hashed files of a version stay for 24 hours after another replaced it, however many come since, so a tab left open on it finds the parts it had not loaded yet, as the printed route. Older tabs may miss one: they say so and keep the route, and a reload opens the version live with the same edit. Files leave only with a publication, so they often stay longer.
- **How they are kept:** each deployment has a record at `/versions.json` of the versions whose files it has, when each was replaced and the size and SHA-256 of every file: commits, times and names that are public already, nothing of who visits. Deploy reads the record live, takes from the site itself the files that neither version it built has, checks each one and gives them to both versions it publishes (`scripts/keep-versions.mjs`), so no older version is built again. A missing or changed file, a record that is missing or malformed or a site that does not answer is asked for again, for some 3 minutes at most, and then stops it with the site unchanged and names the two ways on for the publication after: `PUBLISH_OVER` (below), which leaves out only the versions that lost a file, or withdrawing them. At most 2,000 files and 150 MB go up: past that the version replaced first gives way, with a warning on the run, never one of the two of the publication.
- **Taking a version's files out early**, as after a fault of security: `gh variable set WITHDRAWN_VERSIONS --env prod --body "<commit> <commit>"`, 7 digits or more of each. It counts from the next publication on, which warns of a commit that is not of a version kept, and cannot take out the version live or the next one, which leave with the publication after. A file that another version kept has too stays.
- **What Deploy checks first:** it builds the commit live again, and stops with the site unchanged unless what it built is the site, every page and file byte by byte (`scripts/check-site.mjs`). The build is the same in any folder, so only a change of the build keys or of what is live tells them apart.
- **Which version is live:** the `prod` environment in GitHub lists each deployment with its commit, and each Worker version carries the commit as its tag; of the two with the same tag, the message of the first says whose files it has too.
- **Rollback:** revert the commit in a pull request. When that cannot wait, the maintainer first cancels a Deploy still running (`gh run cancel <id>`), which would publish over a rollback made after its last look at the version live, and runs `npx wrangler rollback <version id> --env prod` with the ID in the summary of the Deploy run (or Deployments in the Cloudflare dashboard): the version before, with the files of both and of those kept, so tabs left open keep working, and the publication after it goes on keeping them, the version taken out included. An older ID, of another publication, brings only the files that one had. From then on Deploy publishes nothing, neither an older run started again nor another change merged, which would both bring back what was taken out: it stops and names the version live. Before merging the correction, allow it over that version, once: `gh variable set PUBLISH_OVER --env prod --body <version id live>`. The variable stops counting as soon as another version is live.
- **When Deploy refuses the version live** though nobody rolled back, as after a change of a build key, the same variable turns the check of its files into a warning, and leaves out of those kept what cannot be read or is not as it was built. Tabs left open then may miss a file, as they would with a single version.
- **Database:** before publishing, Deploy applies the new D1 migrations of the commit to prod. Migrations only go forward and only add, so the version still published keeps working on the new schema, and a rollback of the code leaves the database as it is.
- **Failure:** a failure before the next version is published, a migration's included, leaves the site as it was, at most with files that no page asks for; a failed check of the published page leaves a red run to look into at once.

Changelog entries are listed by the date of their merge, newest first; they are live once merged. There are no versions.

## AI-assisted contributions

Contributions made with AI tools are welcome when the author has reviewed, understood and tested the change. [`AGENTS.md`](AGENTS.md) holds the instructions used by coding agents, with the details in the topic documents of [`docs/`](docs/) it sends to, and is a useful reference for anyone working on the code.

## Community

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security vulnerabilities privately as described in the [security policy](SECURITY.md), never in public issues.
