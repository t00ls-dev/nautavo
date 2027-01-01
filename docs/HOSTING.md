# Agent rules: Hosting and publication

Part of the instructions for coding agents. [`AGENTS.md`](../AGENTS.md) holds the rules that always apply and says when to read this document; what this document says is as binding as `AGENTS.md` itself when a task touches its subject.

## Hosting and publication

Changing the domain, DNS, certificates or Worker settings in the Cloudflare dashboard is a separate authorized infrastructure task. How a publication and a rollback work: [CONTRIBUTING.md](../CONTRIBUTING.md#publication).

### Environments

Cloudflare Workers serves `dist/` as static assets (`wrangler.jsonc`) and runs `src/worker.ts` for `/api/*`, for the home page and the pages of text (`run_worker_first`) and for paths no file matches. Of a page the Worker only chooses the file, by the language of its address ([Internationalization](INTERNATIONALIZATION.md#words-and-files)), and gives it untouched; the app's page and everything else are served without it.

| Environment | What it is                                                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `prod`      | Worker `nautavo-prod` at `nautavo.com`, with the only D1 on Cloudflare; every commit to `main` after CI                                          |
| `preview`   | `wrangler dev` on the maintainer's server for a preview subdomain, with a local D1 and no route; never published, no Cloudflare credential there |
| Top level   | `wrangler dev` and tests only, with a local D1 and `ACCOUNTS` on; never published under a domain                                                 |

Bindings and vars are not inherited, so each environment names its own `DB`, `ACCOUNTS`, `AUTH_URL` (the only trusted origin), `EMAIL_FROM`, `SERVICE_PACE` (class `ServicePace`; Durable Object migrations `v1` and `v2` are kept in order and never edited) and Rate Limiting bindings (`GEOCODE_LIMIT`, `ROUTING_LIMIT`). The `enable_request_signal` flag, at the top level, is inherited. `workers_dev` and preview URLs are off so the site has one public address, and observability is off so no request is logged. Only `prod` has a Cron Trigger (`0 0 * * *`, UTC); the free plan allows 5 per account, so a new one is its own decision.

### Values and secrets

The maintainer's infrastructure values stay out of the repository (2026-12): `wrangler.jsonc` keeps no custom domain, prod D1 ID, `AUTH_URL` or `EMAIL_FROM` for prod or preview. Deploy writes them into an ignored copy (`scripts/worker-config.mjs`, `.deploy.local/wrangler.json`, `--config`). Values are set by the maintainer in a private terminal (`gh secret set NAME --env prod`, `gh variable set NAME --env prod`, `gh variable set SITE_ORIGIN` for the repository), never through chat or the repository.

| Value                                                                            | Where                                                                             |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `SITE_ORIGIN` (domain and `AUTH_URL`)                                            | Repository variable                                                               |
| `EMAIL_FROM`; `D1_DATABASE_ID` (secret only so logs hide it)                     | GitHub environment `prod`                                                         |
| `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `RATE_LIMIT_KEY` | Secrets of `prod`; `.dev.vars.preview` on the preview server; `.dev.vars` locally |
| `VITE_PUBLIC_POSTHOG_KEY`, `VITE_PUBLIC_TURNSTILE_SITE_KEY`                      | Secrets of `prod`, passed only to the build step                                  |
| Cloudflare API token (limited to Workers, D1 Edit and the zone) and account ID   | Secrets of `prod`, passed only to the steps that publish or ask what is live      |

Deploy uploads the Worker's secrets with the version itself (`scripts/worker-secrets.mjs`, `wrangler deploy --secrets-file`, a private temporary file removed also on failure), never `wrangler secret put`, which publishes a version of its own. The preview reads `AUTH_URL` and `EMAIL_FROM` from `.dev.vars.preview`. Keep Cloudflare secrets out of CI.

### Addresses, the 404 and caching

- `html_handling: auto-trailing-slash` serves pages without extension (`/help.html` and `/help/` redirect to `/help`), so links, canonicals, sitemap and manifest use the bare paths. `public/_redirects` serves the app at `/saved`, `/account` and `/settings` (200, from `areas/`); the development server reads it too. The static home page is `index.html`; the publication check verifies it at `/` and still accepts the old redirect for a build without it.
- A new page of text joins `run_worker_first`, `public/_headers` and the sitemap (`tests/language-pages.test.ts` compares the first with the build). Once the account's daily requests are spent, Cloudflare answers these paths with its own error instead of the file ([Services](SERVICES.md#the-worker-and-its-proxies)); the app's addresses go on.
- The Worker's 404 carries `no-store` and `noindex`, since `_headers` does not reach the answers the Worker makes, only the files it passes on. Only a GET or HEAD of a page address (no extension, or `.html`, outside `/api/`) gets the `404.html` page, with status 404 at the address asked, never a redirect. The API, missing files and other methods get plain text.
- `public/_headers` makes `/assets/*` immutable for a year (content hashes). The rest revalidates every request, and each sitemap page adds `no-transform` so Cloudflare never rewrites the HTML (a test checks one rule per page, and one for `/languages/*`, by which the pages in another language are served).
- Self-hosted copies build with `SITE_URL` set to their host root ([Self-hosting](SELF-HOSTING.md)); the site's own builds leave it unset. Keep the `/` base, pages as files (`build.format`) and the app, help and What's new pages. A hosting path change also reviews the manifest `id`, `start_url` and `scope`, canonical and social URLs, sitemap and docs.

### Security headers

From `src/security-headers.ts`: a strict Content-Security-Policy, HSTS (one year, `includeSubDomains`, `preload`), `nosniff`, `X-Frame-Options: DENY`, the default Referrer-Policy stated (the services rely on the Referer) and a Permissions-Policy allowing only features the site uses (naming only those Chromium knows).

- The build adds them to the published `_headers` (no HSTS with `SITE_URL`), the Worker sends them with its own answers, and the development server sends them too (also allowing Vite's `<style>` elements and local http services). Every page carries `headersStamp`, so a removed header does not survive in returning browsers.
- Anything new the app loads (service host in `connect-src`, worker, frame, font, inline code) must fit the policy or change it there, never with `unsafe-inline` or `unsafe-eval` in `script-src`. The analytics address and Turnstile's sources are added only in builds with their keys.
- No Cross-Origin-Opener-Policy: with it, Chrome and Brave on iOS called pages opened from another tab not secure (tested 2026-11); retest before adding it.
- HSTS is also set in the Cloudflare zone, which replaces the header on every response, so `HSTS` in the code changes only with the dashboard. Every subdomain must keep a valid certificate. The domain is not on the browsers' preload list; adding it is a separate decision.

### Workflows

Every action is pinned to a full commit SHA with its version in a comment (Dependabot keeps them current), every checkout uses `persist-credentials: false`, and every job sets `timeout-minutes` to about four to five times its usual duration.

- **CI** (`ci.yml`, pull requests, `main` pushes and manual; `contents: read`): static checks (`npm audit --omit=dev` blocks, the full audit warns), unit tests and build; the browser suite in 8 shards; a publication rehearsal (`npm run test:publish`); and the `Lint, test and build` gate. A new push cancels a pull request's older run, never one on `main`. Chromium is installed without `--with-deps`; if a runner lacks a library, install that library.
- **Deploy** (`deploy.yml`): after a successful CI run of a push to `main`, builds that exact commit and publishes it to prod in two versions. In order: check what is live (`live-version.mjs`; refuses after a rollback unless `PUBLISH_OVER`), build both (`build-versions.mjs`), check the live one (`check-site.mjs`), keep replaced files (`keep-versions.mjs`, `WITHDRAWN_VERSIONS`), require My account, write the configuration (stops on a missing value or a non-prod build), check the secrets, publish the first version, wait and ask again what is live, apply D1 migrations (`npm run migrate -- --remote`), publish the next and check pages, files and `/api/auth/get-session`. Keep its `contents: read`, non-cancelling `deploy-prod` group, current-main guard and checks. Never add a manual trigger or rerun old runs to publish.
- **Lighthouse** (`lighthouse.yml`, manual only): audits the live site, three runs a page, reports as an artifact; not a required check. A failed audit is a regression to investigate, not to rerun.

### Development and preview servers

`config/dev-server.ts` answers `/api/region` with the Worker's code (204 without a Cloudflare location) and the proxies' paths with 503, so the page asks the services directly. `npm run preview` and the browser specs serve a build on the real Worker (`wrangler dev`). The preview's `wrangler dev` gets an empty `request.cf` (`CLOUDFLARE_CF_FETCH_PATH`), so the region answers 204.

## Development mode

The Wrangler profile is the only key: `preview` is in the development mode, prod and the top level are not. No variable, hostname or request chooses it.

- The build takes the profile from `CLOUDFLARE_ENV` (no name is prod's; unknown stops the build). The Worker takes it from the profile's `main`: `preview` runs `src/worker-preview.ts`, which marks the environment with a symbol (`inDevelopment`); other profiles run `src/worker.ts`, which cannot enter the mode.
- An incoherent profile never loosens a limit: `isPreviewProfile` stops build and deployment, and the preview entry keeps every limit unless `BEHIND_ACCESS` is exactly `on`.
- The preview is never published: `scripts/worker-config.mjs` refuses it and any build not made for the profile to publish (the first line of `dist/_headers`).

A development build (`src/dev-mode.ts`):

- uses the [Midnight icons](BRAND.md#development-icon), the only visible difference in titles and header;
- is never indexed (`X-Robots-Tag: noindex` and robots meta);
- has no usage analytics, even with their key;
- has Services in Settings (each external service's requests, last result and published limits) and Development in Settings (the build ID, and Show Turnstile while it checks, which changes only the widget's `appearance`).

A production build has none of these; only translations and that preference's name remain. The preview keeps its own D1, secrets and Turnstile widget. It has no production mode: to check a build as the site will be, run `npm run build` and `npx wrangler dev` without a profile locally.

### Cookies

Behind Cloudflare Access, a build with `BEHIND_ACCESS` sends the site's cookies (`same-origin`) with every request to its own address, the manifest's included (`crossorigin="use-credentials"`). Other builds keep `omit` outside the account.

| Cookie                                            | Set on                        | Sent with                                                   |
| ------------------------------------------------- | ----------------------------- | ----------------------------------------------------------- |
| `CF_Authorization` (Access application)           | Preview host                  | Every request to that host                                  |
| `CF_Binding` (if on) and its CSRF token           | Preview host                  | The same; Cloudflare removes `CF_Binding` before the origin |
| Account session                                   | Preview host, `Path=/api`     | `/api/*` only; the proxies ignore it                        |
| Access sign-in (`CF_Authorization`, `CF_Session`) | `<team>.cloudflareaccess.com` | Access's pages only                                         |
| None                                              |                               | Any other server, direct fallbacks included                 |

The proxies' own requests carry no cookie or Access token (`siteHeaders`).

### Request limits

`preview` turns off Nautavo's own request limits: the proxies' per-connection limits, code limits by address and connection, the minute between codes, sign-in, sync and export. So **this mode is only for a server behind a protection of its own**, never an address open to the public. Every other profile keeps every limit. Its tests can spend quotas shared with prod (Resend counts by team, [Services](SERVICES.md#account)).

The services' worldwide pace, the terrain ceiling, Resend's and Turnstile's answers, the Worker's Turnstile check, a code's 3 tries and 10 minutes and the size limits stay in every mode.

### Protecting the preview

- One self-hosted Access application covers the whole preview hostname, with one Allow policy of testers' emails: no Bypass or Service Auth policy and no other application on a path of it.
- The origin accepts nothing around Access: `wrangler dev` listens on `127.0.0.1`, and the tunnel's ingress requires the token (`originRequest.access`, `required: true`, `teamName`, `audTag`).
- Uptime monitors get no exception.
- The code email's pictures come from the preview's address, so mail clients do not load them.
