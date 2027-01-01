import { existsSync, readFileSync } from 'node:fs';
import type { Connect, Plugin, ViteDevServer } from 'vite';
import { GEOCODE_PATH } from '../src/geocode-format.ts';
import { languagePage } from '../src/language-pages.ts';
import { REGION_PATH } from '../src/region.ts';
import { OSRM_PATH, VALHALLA_PATH } from '../src/routing-proxy-format.ts';
import { devSecurityHeaders } from '../src/security-headers.ts';
import { TERRAIN_PATH } from '../src/terrain-format.ts';
import { FIRST_SCRIPTS, firstScript } from './pages.ts';
import type { SiteProfile } from './profile.ts';

/** Where the development server has the first script of each page, which a
 * build names by its contents. */
export const DEV_SCRIPTS = { app: '/first.js', text: '/text-first.js' };

/** The rules of public/_redirects, which Cloudflare applies before its files. */
const redirects = () =>
  readFileSync('public/_redirects', 'utf8')
    .split('\n')
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const [from, to, status] = line.split(' ');
      return { from, to, status: Number(status) };
    });

/**
 * `npm run dev` behaves like Cloudflare Workers (wrangler.jsonc) where the app
 * depends on it: /api/region is answered by the Worker's own code (204 without
 * a Cloudflare location, as in production), and so are the proxies,
 * /api/geocode/*, /api/osrm/*, /api/valhalla/* and /api/terrain/* (503 without
 * their bindings, so the page asks the service directly, as it does when a
 * proxy fails), public/_redirects applies, a page comes in the language of its
 * address, and the pages have the published security headers, which allow
 * besides them the <style> elements it injects.
 * For all else, `npm run preview` serves the build on the real Worker.
 */
export function developmentServer(
  { sources }: SiteProfile,
  define: Record<string, string>,
): Plugin {
  const address = (req: Connect.IncomingMessage) =>
    new URL(req.url ?? '/', 'http://localhost');
  const api =
    (server: ViteDevServer): Connect.NextHandleFunction =>
    (req, res, next) => {
      const url = address(req);
      if (
        url.pathname !== REGION_PATH &&
        ![GEOCODE_PATH, OSRM_PATH, VALHALLA_PATH, TERRAIN_PATH].some((path) =>
          url.pathname.startsWith(`${path}/`),
        )
      )
        return next();
      void server
        .ssrLoadModule('/src/worker.ts')
        .then(({ default: worker }) =>
          (worker as { fetch: (request: Request) => Promise<Response> }).fetch(
            new Request(url, { method: req.method ?? 'GET' }),
          ),
        )
        .then(async (response) => {
          res.statusCode = response.status;
          response.headers.forEach((value, name) => res.setHeader(name, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        })
        .catch(next);
    };
  /** Another address, or (200) that page at this one. */
  const redirected: Connect.NextHandleFunction = (req, res, next) => {
    const url = address(req);
    const rule = redirects().find(({ from }) => from === url.pathname);
    if (!rule) return next();
    if (rule.status === 200) {
      req.url = rule.to + url.search;
      return next();
    }
    res.statusCode = rule.status;
    res.setHeader('Location', rule.to + url.search);
    res.end();
  };
  /** A page in the language of its address, as the Worker gives it. */
  const inLanguage: Connect.NextHandleFunction = (req, _, next) => {
    const url = address(req);
    const page = url.pathname === '/' ? '/index' : url.pathname;
    const own = languagePage(
      url,
      new Headers(req.headers as Record<string, string>),
    );
    if (own && existsSync(`src/pages${page}.astro`) && page !== '/plan')
      req.url = own;
    next();
  };
  const first: Connect.NextHandleFunction = (req, res, next) => {
    const { pathname } = address(req);
    const name = (['app', 'text'] as const).find(
      (name) => DEV_SCRIPTS[name] === pathname,
    );
    if (!name) return next();
    firstScript(FIRST_SCRIPTS[name], { define, mode: 'development' }).then(
      ({ code }) => {
        res.setHeader('Content-Type', 'text/javascript');
        res.end(code);
      },
      next,
    );
  };
  const headers: Connect.NextHandleFunction = (_, res, next) => {
    for (const [name, value] of Object.entries(devSecurityHeaders(sources)))
      res.setHeader(name, value);
    next();
  };
  return {
    name: 'development-server',
    apply: 'serve',
    // Before what Astro puts first once every plugin is ready, which refuses
    // an address that ends in a slash.
    configureServer: (server) => () => {
      server.middlewares.stack.unshift(
        ...[headers, api(server), redirected, inLanguage, first].map(
          (handle) => ({
            route: '',
            handle,
          }),
        ),
      );
    },
  };
}

/**
 * The simulation of Settings' snackbar with made-up data (tests/simulation.ts),
 * before the app itself, only in the `simulation` mode (`npm run simulation`):
 * never in the site's build or the browser tests.
 */
export const simulation = (): Plugin => ({
  name: 'simulation',
  enforce: 'pre',
  apply: (_, { mode }) => mode === 'simulation',
  transform: (code, id) =>
    id.endsWith('/src/app/main.tsx')
      ? `import '/tests/simulation.ts';\n${code}`
      : undefined,
});
