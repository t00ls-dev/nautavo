# Self-hosting

There are two ways to run a copy: the static files alone, on any web server, or the Worker too, on your own Cloudflare account, which adds the approximate region, the proxies and the optional account. The planner works with the static files alone.

In both, set `SITE_URL` to your address so the canonical and sharing URLs, the sitemap and robots.txt name it instead of nautavo.com (`src/site.ts`). It must be the root of a host: the app is built for the `/` base, and the build stops with an error for a path, query or fragment.

`SITE_URL` does not change the texts. The privacy page and the terms ([`src/articles/privacy/`](../src/articles/privacy/), [`src/articles/terms/`](../src/articles/terms/)) describe nautavo.com, its services and its contact address, so write your own before publishing a copy.

## Static files only

```sh
npm ci
SITE_URL=https://routes.example.org/ npm run build
```

Then serve `dist/`:

- The host must serve pages without their extension (`/help` from `help.html`), as nginx does with `try_files $uri $uri.html $uri/ =404`; to show the page not found, point the host's 404 at `404.html` (nginx: `error_page 404 /404.html;`).
- The app is at `/plan` (`plan.html`), `/saved`, `/account` and `/settings` (`areas/<name>.html`), and the root goes to `/plan`. Cloudflare reads this from `_redirects`; nginx does it with `location = / { return 302 /plan$is_args$args; }` and `location ~ ^/(saved|account|settings)$ { rewrite ^/(.*)$ /areas/$1.html break; }`.
- Without the Worker there is no `/api`: the first map view skips the approximate region (`/api/region`), and the page asks the search, routing and terrain services directly when their proxies do not answer.
- Do not set `VITE_PUBLIC_TURNSTILE_SITE_KEY`: without it the build has no My account, which needs the Worker.
- Security headers come with the build as `_headers`, a file Cloudflare reads; another host should send the same ones, from [`src/security-headers.ts`](../src/security-headers.ts). Their policy lets the site connect only to itself and the services it uses, listed by address.

## The Worker, with accounts

This is the setup the [Deploy workflow](../.github/workflows/deploy.yml) runs for nautavo.com, with your own values. Every credential below must be yours: nautavo.com's are not in the repository.

### What you need

- **A Cloudflare account with your domain as an active zone.** The configuration publishes the Worker on your host as a [custom domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/). Wrangler signs in with `npx wrangler login`, or with `CLOUDFLARE_ACCOUNT_ID` and a `CLOUDFLARE_API_TOKEN` that may edit Workers and D1.
- **A D1 database**, from `npx wrangler d1 create nautavo-prod`, which prints its ID. Its tables come from [`migrations/`](../migrations/), applied before the code is published, on the first deployment and on every update.
- **Workers Analytics Engine**, for the proxies' result counts: [`wrangler.jsonc`](../wrangler.jsonc) binds a dataset (`PROXY_USAGE`), which Cloudflare [creates on its first write](https://developers.cloudflare.com/analytics/analytics-engine/get-started/). What this project saw: its first deployment with that binding, on 2026-12-12, failed with the API's error 10089 ("You need to enable Analytics Engine"), and the product had to be enabled in the account's dashboard. That is an observation, not a documented requirement: Cloudflare's guide, read on 2026-12-19, does not mention the step. To do without the counts, remove `analytics_engine_datasets` from the `prod` environment: the proxies then count nothing.
- **A Turnstile widget** with your host among its hostnames. Its site key is public and goes into the build; its secret key goes to the Worker, which accepts a check only when it was passed on the host of `AUTH_URL`.
- **A Resend account** with your sending [domain verified](https://resend.com/docs/dashboard/domains/introduction), and an API key. Until a domain is verified, Resend sends only to your own address.
- **Four Worker secrets**: `TURNSTILE_SECRET_KEY` and `RESEND_API_KEY`, from the two services, and `BETTER_AUTH_SECRET` and `RATE_LIMIT_KEY`, two different long random values. The step below generates those two once and keeps the four in an ignored file; a new `BETTER_AUTH_SECRET` ends the sessions, so keep the file for the next deployments.

The Durable Object of the proxies' pace, the Rate Limiting bindings and the daily Cron Trigger are in `wrangler.jsonc` and are created on publishing. The free plans' limits are in [services and privacy](SERVICES.md).

### Publish

HTTP Strict Transport Security first: a build with `SITE_URL` leaves it out of `_headers`, but the Worker's own answers still send nautavo.com's value (`HSTS` in `src/security-headers.ts`, one year with `includeSubDomains` and `preload`), which would bind every subdomain of your host to https. Remove it there or choose your own.

Once, create the file with the secrets. It is ignored by Git and only your user can read it:

```sh
mkdir -p .deploy.local
[ -e .deploy.local/secrets.env ] || (umask 077 && cat > .deploy.local/secrets.env <<EOF
BETTER_AUTH_SECRET='$(openssl rand -base64 32)'
RATE_LIMIT_KEY='$(openssl rand -base64 32)'
RESEND_API_KEY='replace-with-your-resend-api-key'
TURNSTILE_SECRET_KEY='replace-with-your-turnstile-secret-key'
EOF
)
```

Put your Resend and Turnstile keys in it with an editor. Then set your own values in place of the made-up ones; the site key here is Cloudflare's test one, which always passes. `CLOUDFLARE_ENV` is the environment of `wrangler.jsonc` to fill and publish, so leave it as it is; the build takes it too, and the configuration is written only for a build made for that environment:

```sh
export CLOUDFLARE_ENV='prod'
export SITE_ORIGIN='https://routes.example.org'
export EMAIL_FROM='Example Routes <no-reply@mail.example.org>'
export D1_DATABASE_ID='00000000-0000-4000-8000-000000000000'
export VITE_PUBLIC_TURNSTILE_SITE_KEY='1x00000000000000000000AA'
```

In the same shell, build and publish. The steps, in order, stopping at the first that fails:

1. The build, with My account because the site key is set.
2. The configuration with your values, in the ignored `.deploy.local/`.
3. The migrations, always before the code.
4. The Worker, the static files and the secrets in one version. The secrets' temporary file is removed at the end.

```sh
(
  set -e
  npm ci

  SITE_URL="$SITE_ORIGIN/" npm run build

  node scripts/worker-config.mjs

  npm run migrate -- --remote --config .deploy.local/wrangler.json

  set -a
  . ./.deploy.local/secrets.env
  set +a
  trap 'rm -f .deploy.local/secrets.json' EXIT
  node scripts/worker-secrets.mjs .deploy.local/secrets.json
  npm run deploy -- --config .deploy.local/wrangler.json --secrets-file .deploy.local/secrets.json
)
```

`SITE_ORIGIN` has no trailing slash; it becomes the custom domain and `AUTH_URL`, the only origin the account accepts. The code email names Nautavo and takes its pictures from that origin (`src/account-email.ts`).

### Without accounts

To run the region and the proxies only, set `ACCOUNTS` to `off` in the `prod` variables of `wrangler.jsonc` and leave `VITE_PUBLIC_TURNSTILE_SITE_KEY` unset: the account's routes then answer 404, and Turnstile, Resend and `BETTER_AUTH_SECRET` are not used. The search and routing proxies still need `AUTH_URL` and `RATE_LIMIT_KEY` (without them the page asks the services directly), and the terrain proxy counts its day in D1. `scripts/worker-config.mjs` still asks for `EMAIL_FROM` and `scripts/worker-secrets.mjs` for all four secrets, so leave the unused ones with the example values.

## In both

- Usage analytics run only in a build with a PostHog key (`VITE_PUBLIC_POSTHOG_KEY`; nautavo.com's is a Deploy secret); a copy built without it loads and sends nothing, and its security headers leave the analytics' address out.
- The default routing, search, weather and elevation servers are public services with usage policies ([services and privacy](SERVICES.md)); for more than light use, run your own and change the defaults in the source (`defaults` in `src/core.ts`, `src/search.ts` and `src/weather.ts`) and their addresses in `connect-src` (`src/security-headers.ts`), which `npm test` checks.
