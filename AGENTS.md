# Working on Nautavo

This file is the entry point of the agent instructions. `CLAUDE.md` only imports it for Claude Code (`@AGENTS.md`); keep every instruction here or in the topic documents of `docs/` that it sends to, none in tool-specific files. Agent tools' own settings and permissions are not versioned: they stay in each user's tool settings, and the `.claude/` directory is ignored.

Keep this file at most 24,576 bytes of UTF-8 (24 KiB), below the 32 KiB some agent tools read of it (Codex by default), so every rule here is always read in full; `tests/agents.test.ts` checks the size and that every document it links exists. This file holds the rules that apply to every task; the detail of a subject lives in its document, with the short rule and a pointer here. When a change would pass the limit, move detail (request counts, thresholds, measured results, history) to the document that covers the subject; never drop a rule to make room. Before changing anything, read the documents that Required reading names for every subject the task touches.

## Git and GitHub operations

Use the local `git` and `gh` executables for Git and GitHub operations. Do not replace them with GitHub APIs or connectors integrated into the harness. Calls through the local `gh api` command are permitted.

Use the existing authentication; do not create parallel credentials. Do not add authorship credits to Codex, Claude Code, OpenAI or Anthropic in commits, pull requests, code or documentation, including `Co-authored-by` trailers. Preserve existing licenses, mandatory legal attribution and repository history.

`main` is protected by the `Protect main` repository ruleset: pull requests are required, merges are squash-only with linear history, the `Lint, test and build` CI check must pass on a branch that is up to date with `main`, and review conversations must be resolved. Force-pushes and deletion are blocked, and the ruleset has no bypass actors. Release tags (`v*`) are protected by the `Protect release tags` ruleset: only repository admins may create, move or delete them. Never push directly to `main` or try to work around these protections. Publication follows `CONTRIBUTING.md`; never create, move or delete tags or GitHub Releases without explicit authorization.

Do not commit, push, create branches or open pull requests without an explicit request. Before changes that touch the state/hash format (`src/core.ts`), IndexedDB storage (`src/saved-routes.ts`), routing, the CI workflow or repository rules and settings, present the plan and wait for approval. Changes reach `main` only through pull requests. Create a focused branch named `<type>/<short-description>` (for example `fix/gpx-import-names`), push it, open the PR with `gh pr create` following `.github/pull_request_template.md`, watch its CI run and merge with `gh pr merge --squash --delete-branch` only when the merge is authorized. The PR title becomes the squash commit title, so write it in the history's concise imperative English style. Dependabot PRs follow it too: before merging, retitle them from `Build(deps): Bump …` to the same style (for example `Update MapLibre GL JS, Prettier, typescript-eslint and Vite`).

The required check is the CI gate job `Lint, test and build`, which depends on the static-check job, every browser shard and the publication rehearsal. Renaming that job breaks the required check; such a change must update the ruleset in the same authorized task. Changing, disabling or bypassing rulesets, merge settings or security features (Dependabot alerts and security updates, private vulnerability reporting) is a separate repository-administration task that needs its own authorization.

## Production and preview

- When publication is part of the task, deliver the change through an authorized pull request as described above; the push to `main` comes from its squash merge and publishes nautavo.com, so a merge authorization is a publication authorization. Then follow the CI run for the merge commit on `main` and the Deploy run it triggers with `gh run watch <id> --exit-status`, and distinguish successful checks from successful deployment. Confirm the requested behavior on nautavo.com; do not infer it from a green build alone.
- Deploy publishes to prod only after a CI run triggered by a push to `main` succeeds. Preserve Deploy's `contents: read`, its non-cancelling `deploy-prod` concurrency group, the current-main guard (an older commit cannot publish over a newer one), its two versions for each publication, the files it keeps of those replaced in the last 24 hours (`scripts/keep-versions.mjs`), the refusal to publish after a rollback (`PUBLISH_OVER` allows one, set by the maintainer) and the check of the published site. Do not add a manual trigger to Deploy. Never rerun old workflow executions to publish; watch only the runs belonging to the authorized new commit. There are no releases; rollback is described in `CONTRIBUTING.md` (Publication).
- Changing the domain, DNS, certificates or the Worker's settings in the Cloudflare dashboard is a separate authorized infrastructure task. A D1 migration only adds and keeps the code still published working (never a rename or drop in the same change); Deploy applies it to prod before publishing the code (see `docs/ACCOUNTS.md`).
- The preview (the Wrangler environment `preview`) is `wrangler dev` on the maintainer's server, with a local D1 kept on that machine, never published and with no Cloudflare credential there. The profile itself is the only key of the mode, for the build (its name) and the Worker (its `main`, `src/worker-preview.ts`), never a variable, the hostname or anything a visitor sends: `preview` is the development mode, never indexed (`X-Robots-Tag: noindex`) and with Nautavo's own request limits off; anything else keeps every limit, and an incoherent profile stops the build. So `preview` runs only behind a protection of its own, as Cloudflare Access is, and its tests can spend quotas shared with prod: see [Development mode](docs/HOSTING.md#development-mode).

## Secrets and infrastructure values

- The values of the maintainer's infrastructure stay out of the repository (2026-12, the maintainer's decision, so a copy of the project never carries them): `wrangler.jsonc` keeps no custom domain, D1 database ID of prod, `AUTH_URL` or `EMAIL_FROM` for prod or preview; Deploy writes them into an ignored copy of the configuration (`scripts/worker-config.mjs`).
- The Worker's secrets (`BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `RATE_LIMIT_KEY`) are set by the maintainer per environment, never through chat or the repository: for prod as secrets of the GitHub environment `prod`, uploaded by Deploy with the Worker's version itself (never `wrangler secret put`, which publishes a version of its own), in an ignored `.dev.vars.preview` on the preview server, or in `.dev.vars` locally.
- Build keys (`VITE_PUBLIC_POSTHOG_KEY`, `VITE_PUBLIC_TURNSTILE_SITE_KEY`) and every value of the GitHub environment `prod` are set by the maintainer in a private terminal (`gh secret set NAME --env prod`, `gh variable set NAME --env prod`, and `gh variable set SITE_ORIGIN` for the repository), never through chat or the repository. Keep Cloudflare secrets out of CI.

## Privacy and network

These are the rules every change keeps; [`docs/NETWORK.md`](docs/NETWORK.md) holds each request pattern's exact triggers, limits, spacing, caches and fallbacks, and none of them may be generalized, loosened or removed without a new decision.

- Use every external service within its published terms: rate limits, no heavy or bulk use, a valid User-Agent and Referer (the browser's own) and the required attribution. `docs/SERVICES.md` records each policy with the date it was checked; recheck it when changing how a service is used, and state the worst-case request rate of any new automatic request pattern against those terms.
- Use the adapters in `src/routing.ts` and `src/search.ts` for routing and search, and `request` in `src/http.ts` for every external request of the page, naming the service (`service`) so Services in Settings counts it. The usage analytics are the exception: they use PostHog's own SDK rather than `request`, and Services in Settings does not list them. Do not introduce retry loops. What fails offline gets the single new attempt on the browser's `online` event that `docs/NETWORK.md` describes (`onlineAttempt`), which is not a retry loop; the one exception is the Open-Meteo usage limit, where weather and elevation show a live countdown with no retry button, then retry once on their own, and refused again count down once more and only then show the button. The fallbacks that document names (such as OSRM to Valhalla) are not retries.
- Keep fetch credentials omitted and service URL validation intact; only the account's own routes on the site send its session cookie (`session` in `request`), but for the preview's build (`BEHIND_ACCESS`), whose requests to its own address all carry the cookies Cloudflare Access needs. Retain visible OpenStreetMap attribution. Do not add tile prefetching, bulk downloads or offline tile caching.
- Locations belong only in the existing explicit route, link and storage flows and the exceptions `docs/NETWORK.md` names (the `last-view` preference and the proxies' caches, which hold nothing about who asked). Navigation positions stay in page memory only: they never enter links, saved routes, backups, storage or requests, except the reroute request, which sends the current position at that moment only, through the routing proxy with `Cache-Control: no-store` (neither read from nor kept in its cache) or once directly when the proxy itself fails; that position is never stored. Recorded times and sensor values stay in page memory only; canonical URLs, social metadata and sitemap entries never contain user route state. Servers carried by a link, a saved route or a backup are never asked.
- Weather, elevation, road attributes, directions for imported tracks and the track check are requested only on the triggers `docs/NETWORK.md` lists; weather is optional (no departure means no Open-Meteo request), and the share image and the printed route request only what that document allows them.
- A Worker function is added only to replace an external service or with an explicit architecture decision, never to store locations outside the account's sync and the proxies' caches as `docs/ARCHITECTURE.md` describes them. The Worker logs no request.
- Usage analytics send only the events and values in `EVENTS` (`src/analytics.ts`), cookieless, with every address cut to origin, path and `?lang=`; a new event or property is a new decision of the maintainer. Keep the privacy page, the help and the README in step with `EVENTS`.
- Anything new the app loads (a new service host, which joins the `connect-src` list beside its address in the code, a worker, frame, font or inline code) must fit the Content-Security-Policy of `src/security-headers.ts` or change it there, never with `unsafe-inline` or `unsafe-eval` in `script-src`. Adding or changing an external service requires updating the README, help, privacy disclosures and required source/license credits.

## Data and storage

[`docs/CONTRACTS.md`](docs/CONTRACTS.md) holds the complete contracts; these always apply:

- `Coord` is `[latitude, longitude]`; OSRM URLs and GeoJSON use longitude first, converted at the adapter boundary. Preserve every full-resolution track point and separate GPX track segments. Escape user-provided XML text.
- `State` uses version 1; links are written as `#v2=` and `#v1=` links remain readable. Keep existing links compatible; validate links and backups with `validateState` rather than trusting parsed JSON. Router responses are untrusted and go through `validRoute`.
- Every Web Storage key is declared in `src/preferences.ts` and read or written only through it; none enters links, saved routes, backups or requests. Key names are stored data: renaming one needs a migration.
- Routes are saved only by an explicit named save, in the IndexedDB library (database version 3); favorites are an explicit location storage flow. Do not silently discard saved data or change persistence formats (IndexedDB, the `nautavo-library` backup, the link format) without handling compatibility. Storage failure must leave ordinary GPX download usable.
- Editing a route invalidates the current result and disables stale downloads; preserve revision checks so late responses never overwrite newer input.

## Validation

Use Node.js as `.nvmrc` and `package.json` (`engines`) set it and `npm ci` for a reproducible install. For application changes, run:

```sh
npm run lint
npm run format:check
npm run knip                                 # unused code check
npx vitest run tests/<name>.test.ts          # each unit test file that covers the change
npm run build
npm run test:browser -- tests/<name>.spec.ts # each spec that covers the change; --last-failed after a fix
```

- Locally, run only the test files that cover the change, named on the command line as above: the unit test files and the browser specs that exercise it. The complete unit and browser suites run only in GitHub Actions, in the pull request's CI (`npm test` in the static-check job, `npm run test:browser` in its 8 shards), which must pass before merging; never run `npm test` or `npm run test:browser` without the files that cover the change, also when CI is unavailable (say so instead).
- For documentation-only edits, run `npm run format:check` and check the documented commands and paths against the repository.
- Regular tests mock every external HTTP service, including tiles and IP lookup; date-sensitive tests fix the clock; tests stay independent of order, shared files and persistent state. Shared mocks and helpers live in `tests/app-helpers.ts` and `tests/map-helpers.ts`, never copied between spec files.
- The opt-in checks (`npm run test:integration`, `npm run test:tracks`, `npm run test:worker`, `npm run measure`, `node scripts/browser-check.mjs`, `npm run lighthouse`) use real services, local files or the real Worker; run them only when `docs/TESTING.md` says they apply (`test:tracks` after any change to the track matching, `test:worker` after a change to addresses, headers or the Worker, `lighthouse` for a new public page) and report whether they actually ran. Recorded tracks hold personal locations and are never committed.
- Before reporting a task as finished, run this validation and report the real results; report the pull request's CI result before asking to merge. Report commands actually executed, failures and skipped/live checks accurately. Do not create tests that merely duplicate prose or implementation details.

## Required reading

Nautavo is a static route planner with GPX import/export, built with HTML, strict TypeScript, React, Astro, Vite and MapLibre GL JS, published as Cloudflare Workers static assets at `https://nautavo.com/` with a small Worker of its own (`src/worker.ts`). Keep changes compatible with its architecture unless the task explicitly changes it.

Before changing anything, read the documents of every subject the task touches; their rules are as binding as this file. If this file and a document seem to disagree, follow the stricter reading and point the conflict out.

- Any code change: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) (purpose, scope, public presentation and the file or module responsible for each part).
- Route state, links, saved routes, favorites, backups, Web Storage keys, imported tracks, units, departure and undo: [`docs/CONTRACTS.md`](docs/CONTRACTS.md).
- Any external request (routing, search, weather, elevation, road attributes, map style and tiles), the Worker's proxies, caches, location, offline behavior and analytics: [`docs/NETWORK.md`](docs/NETWORK.md) and [`docs/SERVICES.md`](docs/SERVICES.md).
- Guided navigation, live location, compass, voice and the retired service worker: [`docs/NAVIGATION.md`](docs/NAVIGATION.md).
- The optional account, its sync, D1 and migrations: [`docs/ACCOUNTS.md`](docs/ACCOUNTS.md) and [`docs/HOSTING.md`](docs/HOSTING.md).
- Interface, text, translations, icons, assets, README, help, What's new, SEO and the GitHub About section: [`docs/INTERFACE.md`](docs/INTERFACE.md) and [`docs/BRAND.md`](docs/BRAND.md).
- Languages, `?lang=`, detection, dictionaries and anything that depends on the language: [`docs/INTERNATIONALIZATION.md`](docs/INTERNATIONALIZATION.md).
- Tests, CI, Lighthouse and the opt-in scripts: [`docs/TESTING.md`](docs/TESTING.md).
- Accessibility: the checks of every screen, the known problems and what only a person or a device can tell: [`docs/ACCESSIBILITY.md`](docs/ACCESSIBILITY.md).
- Deployment, Wrangler, security headers, workflows, Cloudflare and the preview: [`docs/HOSTING.md`](docs/HOSTING.md) and [`CONTRIBUTING.md`](CONTRIBUTING.md) (Publication); self-hosted copies: [`docs/SELF-HOSTING.md`](docs/SELF-HOSTING.md).

[`docs/HISTORY.md`](docs/HISTORY.md) says how the code came to its structure, and [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md) what the audit of December 2026 measured of speed and CI; nothing in them is a rule.

## Decisions that stay

These were decided by the maintainer; changing one needs a new decision, and the document named holds its detail.

- Planning is Nautavo's purpose; guided navigation is experimental and never promoted over planning ([`docs/NAVIGATION.md`](docs/NAVIGATION.md)). Public introductions, SEO and sharing assets stay neutral about transport mode and languages ([`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)).
- No service worker beyond the retired one, no offline page cache, no install prompt and no offline tile caching; the manifest keeps `display: browser`.
- The app chooses its servers: Settings has no server fields; do not restore the route-description interpreter, the search buttons beside a field, the planned-stop field, the forecast button or map-wide weather overlays such as rain radar.
- The account is optional and syncs only saved routes and favorites; no paid service and nothing that asks for a card ([`docs/ACCOUNTS.md`](docs/ACCOUNTS.md)).

## Changes, consistency and review

Before implementing a feature, check where it should appear (the panel, the map, the printed route, navigation, the exports and the help) and what already does something similar, and build on the data, requests and modules that exist rather than adding an isolated feature with its own requests or calculations.

Keep calculation and validation logic in the relevant module rather than adding it to DOM handlers. Follow the existing TypeScript modules and Prettier style; a UI change does not require introducing a framework.

Express the same thing the same way across the repository: one convention per concern (configuration, schedules, naming, storage keys, DOM access, styling tokens, test helpers and documentation wording). Before adding code or configuration, find how the repository already does it and follow that; when a tool offers several formats, use the one its peers use (for example, schedules are cron expressions in UTC: both Dependabot updates and the Check Node.js workflow run at `0 9 * * 1`, and the Worker's prod cleanup at `0 0 * * *`). When a change meets an existing inconsistency in the same concern, align it or point it out instead of adding another variant. Legacy formats kept for compatibility (old links, backups and stored preference names) are deliberate exceptions.

Before a change is reported as done or its PR is opened, review its own diff for consistency, not only the code it started from: no block copied from an existing function (extract a shared helper instead), no identifier, error or constant named after another feature reused for a new one (rename it to what both share), no test helper, fixture or mock defined in more than one test file (move it to the shared helpers), and every new constant, threshold, storage key, color and DOM lookup going through the repository's existing mechanism. List what the review found and what changed in the PR.

## Text, interface and documentation

[`docs/INTERFACE.md`](docs/INTERFACE.md) and [`docs/BRAND.md`](docs/BRAND.md) hold the detail; these always apply:

- All repository documentation, templates, code comments, commit messages, pull request titles and bodies and GitHub repository text are in English only; Portuguese and Spanish are supported only in the website interface (`src/translations/`, help and localized metadata). Keep each translation beside its English source key in `src/translations/<code>/` and check every language direction.
- The languages are the registry in `src/languages.ts`, by one code everywhere (`en-US`, `pt-BR`, `es`), with no aliases in `?lang=`; add one only whole, never load the words of all at once, and never let the language decide units ([`docs/INTERNATIONALIZATION.md`](docs/INTERNATIONALIZATION.md)).
- Write the name as Nautavo and follow `docs/BRAND.md` (Name and writing) in everything the project ships or keeps: no em dash, straight quotes, page titles as `Nautavo: <subject>`, no filler or hype. Never use emoji as interface icons or decoration; use the inline SVG system in `src/icons.ts`. Do not add project UI screenshots to the repository or the README.
- Check every interface change at its extremes before it is called done or offered for approval: 320 px through 360, 390 and 430 px phones to wide desktop, every language, the longest realistic values and fonts wider than the local one (CI renders with DejaVu Sans); fix what wraps, overflows, overlaps or is clipped, then keep the case in a browser test that measures it.
- Update the README and help when user-visible behavior changes, and add the change to `CHANGELOG.md`, the complete record, under the date of the merge; internal changes get no entry. What's new (`src/articles/changelog/`) gets, in every language, only the new features and improvements that significantly change how the site is used.
- The public site follows [What the public site says](docs/INTERFACE.md#what-the-public-site-says): a help of short, practical answers, a selected What's new, and no link to Nautavo's repository nor mention of Nautavo as open source, and no promise that it is free or needs no account, while the credits and licenses of others stay whole. Check whether SEO and the GitHub About section need an update for every change that adds, removes or renames a main feature, external service, supported file format or public page, and say in the report or PR whether SEO was checked and why it did or did not change.
- Keep redistributed dependency notices in `public/THIRD_PARTY_NOTICES.txt` current in the same change as the dependency.
