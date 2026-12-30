// Security headers of every response: the static files through _headers
// (config/site-files.ts), the Worker's own answers (src/worker.ts) and the
// development server (config/dev-server.ts), so the app always runs under the
// same policy.
// With its extension, like every runtime import of a file the configuration
// loads (config/, src/worker.ts too), which Node.js itself reads.
import { DEFAULT_SITE_URL } from './site.ts';

/** What the app loads, by kind. Services must be https on the published
 * site (an http source costs the policy its grade). */
const CSP: Record<string, string[]> = {
  'default-src': ["'none'"],
  'script-src': ["'self'"],
  'style-src': ["'self'"],
  // Map images; maplibre-contour draws contour tiles from blob: images.
  'img-src': ["'self'", 'data:', 'blob:', 'https:'],
  'font-src': ["'self'"],
  'manifest-src': ["'self'"],
  // MapLibre's worker is a same-origin file; maplibre-contour's is a blob:.
  'worker-src': ["'self'", 'blob:'],
  // The site's own /api/region and proxies, and each service the app asks,
  // by its address in the code (routing and search defaults in src/core.ts
  // and src/search.ts, weather and elevation in src/weather.ts, the map's
  // style, tiles and imagery in src/basemap.ts, the terrain tiles in
  // src/terrain-format.ts, which the proxies' fallbacks ask directly when the
  // Worker fails; tests/security-headers.test.ts
  // checks each one is here). A copy that changes those defaults changes
  // this list too (docs/SELF-HOSTING.md).
  'connect-src': [
    "'self'",
    'https://router.project-osrm.org',
    'https://valhalla1.openstreetmap.de',
    'https://nominatim.openstreetmap.org',
    'https://photon.komoot.io',
    'https://api.open-meteo.com',
    'https://tiles.openfreemap.org',
    'https://s3.amazonaws.com/elevation-tiles-prod/',
    'https://tiles.maps.eox.at',
  ],
  'frame-ancestors': ["'none'"],
  'base-uri': ["'none'"],
  'form-action': ["'self'"],
};

/**
 * Browser features this site may use, its own origin only (geolocation for
 * the location dot and navigation, the screen wake lock and the compass's
 * motion sensors while navigating, full screen, copying a link and Paste code
 * in My account),
 * and powerful ones it never uses, refused for every origin. Only feature
 * names Chromium knows everywhere: an unknown one is logged as a console
 * error (desktop Chromium on Linux does not know `web-share`, which is
 * allowed for this site by default).
 */
const PERMISSIONS: Record<string, string> = {
  geolocation: '(self)',
  'screen-wake-lock': '(self)',
  accelerometer: '(self)',
  gyroscope: '(self)',
  magnetometer: '(self)',
  fullscreen: '(self)',
  'clipboard-read': '(self)',
  'clipboard-write': '(self)',
  camera: '()',
  microphone: '()',
  'display-capture': '()',
  payment: '()',
  usb: '()',
  serial: '()',
  hid: '()',
  midi: '()',
};

/**
 * The usage analytics' address (`ANALYTICS_HOST` in src/analytics.ts), joined
 * to `connect-src` only by a build with the PostHog key: without it the app
 * never connects there, so the policy does not allow it.
 */
const ANALYTICS_SOURCES = ['https://eu.i.posthog.com'];
/**
 * Cloudflare Turnstile (src/turnstile.ts), whose script and frame the
 * account's sign-in loads, allowed only by a build for an environment with
 * accounts (wrangler.jsonc).
 */
const TURNSTILE_SOURCES = ['https://challenges.cloudflare.com'];

/** What a build adds to the app (config/profile.ts): the analytics, with their
 * key, and the account, where its environment has accounts. */
export interface BuildSources {
  analytics?: boolean;
  accounts?: boolean;
}

/** `directives` with what the build adds. */
function withSources(
  directives: Record<string, string[]>,
  sources: BuildSources,
): Record<string, string[]> {
  const added = { ...directives };
  if (sources.analytics)
    added['connect-src'] = [...added['connect-src'], ...ANALYTICS_SOURCES];
  if (sources.accounts) {
    added['script-src'] = [...added['script-src'], ...TURNSTILE_SOURCES];
    added['frame-src'] = TURNSTILE_SOURCES;
  }
  return added;
}

const policy = (directives: Record<string, string[]>) =>
  Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(' ')}`)
    .join('; ');

/** Keeps a page out of search engines: the answers of a development build and
 * the Worker's own carry it. */
export const NOINDEX = { 'X-Robots-Tag': 'noindex' };

/** HTTP Strict Transport Security, as the published site sends it. */
export const HSTS = 'max-age=31536000; includeSubDomains; preload';

const headers = (csp: string): Record<string, string> => ({
  'Content-Security-Policy': csp,
  // The value Cloudflare's HSTS setting sends for the zone, which overrides
  // this header on every response there: change both together
  // (docs/HOSTING.md).
  // One year, subdomains included (all of them are https) and preload, which
  // allows a submission to the browsers' list (not made).
  'Strict-Transport-Security': HSTS,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  // The browser default, stated: the services' terms rely on the Referer.
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // No Cross-Origin-Opener-Policy: with it and headers this long, Chrome and
  // Brave on iOS call a page opened from a new tab or another site not
  // secure (any COOP value, tested on a device in 2026-11).
  'Permissions-Policy': Object.entries(PERMISSIONS)
    .map(([feature, allow]) => `${feature}=${allow}`)
    .join(', '),
});

/** The published security headers, with what the build adds. */
export const securityHeaders = (
  sources: BuildSources = {},
): Record<string, string> => headers(policy(withSources(CSP, sources)));

/** The headers without what a build adds, as the Worker's own answers send
 * them: its 404 and JSON answers run no script. */
export const SECURITY_HEADERS = securityHeaders();

/**
 * The development server injects each stylesheet as a <style> element, and
 * running the app locally is how a service on this machine is used over http
 * (browsers reject IPv6 sources, so `[::1]` is not listed).
 */
export const devSecurityHeaders = (
  sources: BuildSources = {},
): Record<string, string> =>
  headers(
    policy(
      withSources(
        {
          ...CSP,
          'style-src': [...CSP['style-src'], "'unsafe-inline'"],
          'connect-src': [
            ...CSP['connect-src'],
            'http://localhost:*',
            'http://127.0.0.1:*',
          ],
        },
        sources,
      ),
    ),
  );

/**
 * public/_headers with every security header added for all paths, with what
 * the build adds (`securityHeaders`). A copy
 * built for another address (`SITE_URL`, src/site.ts) leaves HSTS out: with
 * `includeSubDomains` and `preload` it would bind every subdomain of that
 * host to https for a year, a choice for its owner (docs/SELF-HOSTING.md).
 * A development build (`noindex`, src/dev-mode.ts) adds
 * `X-Robots-Tag: noindex`.
 */
export function headersFile(
  rules: string,
  site = DEFAULT_SITE_URL,
  sources: BuildSources = {},
  noindex = false,
): string {
  const lines = publishedHeaders(site, sources, noindex).map(
    ([name, value]) => `  ${name}: ${value}`,
  );
  return `${rules.trimEnd()}\n\n# Security headers (src/security-headers.ts).\n/*\n${lines.join('\n')}\n`;
}

/** The security headers a build for `site` publishes, in order. */
const publishedHeaders = (
  site: string,
  sources: BuildSources,
  noindex: boolean,
): [string, string][] => [
  ...Object.entries(securityHeaders(sources)).filter(
    ([name]) =>
      site === DEFAULT_SITE_URL || name !== 'Strict-Transport-Security',
  ),
  ...(noindex ? Object.entries(NOINDEX) : []),
];

/**
 * The stamp of the security headers its build publishes that each page has, as
 * an HTML comment. A page whose text is unchanged is revalidated, and a browser
 * then keeps its stored headers: one a new build removes would stay. The
 * stamp changes the page with its headers, so every browser takes both anew.
 */
export async function headersStamp(
  site = DEFAULT_SITE_URL,
  sources: BuildSources = {},
  noindex = false,
): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(
      JSON.stringify(publishedHeaders(site, sources, noindex)),
    ),
  );
  const stamp = [...new Uint8Array(digest).slice(0, 8)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  return `<!-- Security headers ${stamp} (src/security-headers.ts) -->`;
}
