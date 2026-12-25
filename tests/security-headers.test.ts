import { describe, expect, it } from 'vitest';
import { DEFAULT_WEATHER_URL } from '../src/open-meteo-budget';
import { SATELLITE_URL } from '../src/basemap';
import { STYLE_URL } from '../src/map-services';
import { TERRAIN_URL } from '../src/terrain-format';
import { defaults } from '../src/core';
import { defaultPhotonUrl } from '../src/search';
import { TURNSTILE_SCRIPT } from '../src/account-format';
import { ANALYTICS_HOST } from '../src/analytics';
import {
  devSecurityHeaders,
  headersFile,
  HSTS,
  SECURITY_HEADERS,
  securityHeaders,
  headersStamp,
} from '../src/security-headers';
import worker from '../src/worker';
import { builtPages, readPage, readRepoFile } from './repo-files';

const CSP = 'Content-Security-Policy';
const directives = (policy: string) =>
  Object.fromEntries(
    policy.split('; ').map((directive) => {
      const [name, ...sources] = directive.split(' ');
      return [name, sources];
    }),
  );

describe('security headers', () => {
  it('allow scripts only from the site and refuse framing', () => {
    const policy = directives(SECURITY_HEADERS[CSP]);
    expect(policy['default-src']).toEqual(["'none'"]);
    expect(policy['script-src']).toEqual(["'self'"]);
    expect(policy['frame-ancestors']).toEqual(["'none'"]);
    expect(SECURITY_HEADERS['X-Frame-Options']).toBe('DENY');
    // The services' terms rely on the browser's own Referer.
    expect(SECURITY_HEADERS['Referrer-Policy']).toBe(
      'strict-origin-when-cross-origin',
    );
  });

  it('require https as the Cloudflare zone does, preload-ready', () => {
    // The zone's HSTS setting replaces this header at the edge; both stay
    // the same value (docs/HOSTING.md).
    expect(SECURITY_HEADERS['Strict-Transport-Security']).toBe(HSTS);
    expect(HSTS).toBe('max-age=31536000; includeSubDomains; preload');
    // hstspreload.org's requirements: at least a year, subdomains, preload.
    const [age, ...flags] = HSTS.split('; ');
    expect(Number(age.replace('max-age=', ''))).toBeGreaterThanOrEqual(
      31536000,
    );
    expect(flags).toEqual(['includeSubDomains', 'preload']);
  });

  it('connect the published site only to itself and the services it asks', () => {
    const allowed: string[] = directives(SECURITY_HEADERS[CSP])['connect-src'];
    expect(allowed[0]).toBe("'self'");
    expect(SECURITY_HEADERS[CSP]).not.toMatch(/\bhttp:/);
    // As a browser matches a source: the same origin, and the path when the
    // source has one.
    const allows = (source: string, url: string) => {
      const a = new URL(source),
        b = new URL(url.replace(/\{[a-z]+\}/g, '0'));
      return a.origin === b.origin && b.pathname.startsWith(a.pathname);
    };
    const state = defaults();
    const services = [
      state.osrm,
      state.valhalla,
      state.nominatim,
      defaultPhotonUrl,
      DEFAULT_WEATHER_URL,
      STYLE_URL,
      TERRAIN_URL,
      SATELLITE_URL,
    ];
    // Each service is allowed, and nothing else is.
    for (const url of services)
      expect(
        allowed.slice(1).some((s) => allows(s, url)),
        url,
      ).toBe(true);
    for (const source of allowed.slice(1))
      expect(
        services.some((url) => allows(source, url)),
        source,
      ).toBe(true);
  });

  it("allow the analytics' address only in a build with the key", () => {
    const connect = (headers: Record<string, string>): string[] =>
      directives(headers[CSP])['connect-src'];
    const without = connect(SECURITY_HEADERS);
    expect(without.join(' ')).not.toContain('posthog');
    expect(connect(securityHeaders({ analytics: false }))).toEqual(without);
    // The key adds the EU cloud's address, and only that.
    expect(connect(securityHeaders({ analytics: true }))).toEqual([
      ...without,
      ANALYTICS_HOST,
    ]);
    expect(connect(devSecurityHeaders({ analytics: true }))).toEqual([
      ...connect(devSecurityHeaders()),
      ANALYTICS_HOST,
    ]);
    expect({ ...securityHeaders({ analytics: true }), [CSP]: '' }).toEqual({
      ...SECURITY_HEADERS,
      [CSP]: '',
    });
    const rules = readRepoFile('public/_headers');
    expect(headersFile(rules)).not.toContain(ANALYTICS_HOST);
    expect(headersFile(rules, undefined, { analytics: true })).toContain(
      `connect-src ${connect(securityHeaders({ analytics: true })).join(' ')};`,
    );
  });

  it("allow Turnstile's script and frame only in a build with accounts", () => {
    const without = directives(SECURITY_HEADERS[CSP]);
    expect(without['frame-src']).toBeUndefined();
    const turnstile = new URL(TURNSTILE_SCRIPT).origin;
    const accounts = directives(securityHeaders({ accounts: true })[CSP]);
    expect(accounts['script-src']).toEqual([
      ...without['script-src'],
      turnstile,
    ]);
    expect(accounts['frame-src']).toEqual([turnstile]);
    expect(accounts['connect-src']).toEqual(without['connect-src']);
    expect(
      directives(devSecurityHeaders({ accounts: true })[CSP])['frame-src'],
    ).toEqual([turnstile]);
  });

  it('stamp the pages anew when the analytics are added', async () => {
    expect(await headersStamp(undefined, { analytics: true })).not.toBe(
      await headersStamp(),
    );
  });

  it('differ on the development server only by its styles and local servers', () => {
    const published = directives(SECURITY_HEADERS[CSP]);
    const devHeaders = devSecurityHeaders();
    const dev = directives(devHeaders[CSP]);
    expect(dev['style-src']).toEqual([
      ...published['style-src'],
      "'unsafe-inline'",
    ]);
    expect(dev['connect-src']).toEqual([
      ...published['connect-src'],
      'http://localhost:*',
      'http://127.0.0.1:*',
    ]);
    expect({
      ...dev,
      'style-src': published['style-src'],
      'connect-src': published['connect-src'],
    }).toEqual(published);
    expect({ ...devHeaders, [CSP]: '' }).toEqual({
      ...SECURITY_HEADERS,
      [CSP]: '',
    });
  });

  it('are added for every path to the published _headers rules', () => {
    const rules = readRepoFile('public/_headers');
    const file = headersFile(rules);
    expect(file.startsWith(rules.trimEnd())).toBe(true);
    const block = file.slice(file.lastIndexOf('/*\n'));
    for (const [name, value] of Object.entries(SECURITY_HEADERS))
      expect(block).toContain(`\n  ${name}: ${value}\n`);
  });

  it("leave HSTS to the owner of another site's address", () => {
    const rules = readRepoFile('public/_headers');
    const file = headersFile(rules, 'https://routes.example.org/');
    expect(file).not.toContain('Strict-Transport-Security');
    for (const [name, value] of Object.entries(SECURITY_HEADERS))
      if (name !== 'Strict-Transport-Security')
        expect(file).toContain(`\n  ${name}: ${value}`);
  });

  it('keep only the preview out of search engines', async () => {
    const rules = readRepoFile('public/_headers');
    const everyPath = (file: string) => file.slice(file.lastIndexOf('/*\n'));
    expect(everyPath(headersFile(rules))).not.toContain('X-Robots-Tag');
    expect(everyPath(headersFile(rules, undefined, {}, true))).toContain(
      '\n  X-Robots-Tag: noindex\n',
    );
    // On the site, only the areas' own pages, whose address is another.
    const lines = rules.split('\n');
    expect(lines.filter((line) => line.includes('X-Robots-Tag'))).toHaveLength(
      1,
    );
    expect(lines.slice(lines.indexOf('/areas/*') + 1).slice(0, 2)).toContain(
      '  X-Robots-Tag: noindex',
    );
    expect(await headersStamp(undefined, {}, true)).not.toBe(
      await headersStamp(),
    );
  });

  it('leave out COOP, which Chrome on iOS reads as not secure', () => {
    // With it and headers this long, a page opened from a new tab or another
    // site is called not secure there (tested on a device in 2026-11).
    for (const headers of [SECURITY_HEADERS, devSecurityHeaders()])
      expect(Object.keys(headers)).not.toContain('Cross-Origin-Opener-Policy');
  });

  it('are stamped in every page, so a change to them reaches stored pages', async () => {
    const ours = await headersStamp();
    expect(ours).toMatch(/^<!-- Security headers [0-9a-f]{16} /);
    for (const page of builtPages())
      expect(readPage(page).split('</head>')[0], page).toContain(ours);
    // The same headers, the same stamp; others (no HSTS) change it.
    expect(await headersStamp()).toBe(ours);
    expect(await headersStamp('https://routes.example.org/')).not.toBe(ours);
  });

  it('keep Cloudflare from rewriting every page in the sitemap and every area', () => {
    const rules = readRepoFile('public/_headers').split('\n');
    const paths = [
      ...readRepoFile('public/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g),
    ].map(([, loc]) => new URL(loc).pathname);
    expect(paths.length).toBeGreaterThan(0);
    for (const path of new Set([...paths, '/saved', '/account', '/settings']))
      expect(rules[rules.indexOf(path) + 1], path).toBe(
        '  Cache-Control: public, max-age=0, must-revalidate, no-transform',
      );
  });

  it("are sent with the Worker's own answers", async () => {
    for (const path of ['/api/region', '/missing']) {
      const response = await worker.fetch(
        new Request(`https://nautavo.com${path}`),
      );
      for (const [name, value] of Object.entries(SECURITY_HEADERS))
        expect(response.headers.get(name), `${path} ${name}`).toBe(value);
    }
  });
});
