# Self-hosting

The build is a static site that runs from the root of any domain. Set `SITE_URL` to that address so the canonical and sharing URLs, the sitemap and robots.txt name it instead of nautavo.com (`src/site.ts`):

```sh
npm ci
SITE_URL=https://routes.example.org/ npm run build   # then serve dist/
```

- The address must be the root of a host: the app is built for the `/` base, and the build stops with an error for a path, query or fragment.
- The host must serve pages without their extension (`/help` from `help.html`), as nginx does with `try_files $uri $uri.html $uri/ =404`; to show the page not found, point the host's 404 at `404.html` (nginx: `error_page 404 /404.html;`).
- The approximate region (`/api/region`) comes from the Cloudflare Worker in [`src/worker.ts`](../src/worker.ts); without it the first map view simply skips that step.
- Security headers come with the build (`_headers`, read by Cloudflare) and the Worker; another host should send the same ones, from [`src/security-headers.ts`](../src/security-headers.ts). Their policy lets the site connect only to itself and the services it uses, listed by address. A build with `SITE_URL` leaves HTTP Strict Transport Security out of `_headers`: nautavo.com's value (`HSTS`, one year with `includeSubDomains` and `preload`) would bind every subdomain of your host to https, so choose your own, and remove it from the Worker's answers if you deploy `src/worker.ts`.
- [`wrangler.jsonc`](../wrangler.jsonc) keeps no domain, database ID or email sender: to deploy the Worker on your own Cloudflare account, create a D1 database and run [`scripts/worker-config.mjs`](../scripts/worker-config.mjs) with `CLOUDFLARE_ENV=prod`, `SITE_ORIGIN` (your https origin), `EMAIL_FROM` and `D1_DATABASE_ID`, then pass the file it writes to Wrangler with `--config`, as the Deploy workflow does for nautavo.com.
- Usage analytics run only in a build with nautavo.com's PostHog key (`VITE_PUBLIC_POSTHOG_KEY`, a Deploy secret); a copy built without it loads and sends nothing, and its security headers leave the analytics' address out.
- The default routing, search, weather and elevation servers are public services with usage policies ([services and privacy](SERVICES.md)); for more than light use, run your own and change the defaults in the source (`defaults` in `src/core.ts`, `src/search.ts` and `src/weather.ts`) and their addresses in `connect-src` (`src/security-headers.ts`), which `npm test` checks.
