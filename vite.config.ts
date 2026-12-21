import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import ts from 'typescript';
import type { ServerResponse } from 'node:http';
import vue from '@vitejs/plugin-vue';
import {
  createServer,
  type Connect,
  type Plugin,
  type ViteDevServer,
} from 'vite';
import { defineConfig } from 'vitest/config';
import {
  BRAND_PATH,
  hashedBrandUrls,
  UNLINKED_BRAND_FILES,
} from './src/brand-assets.ts';
import { REGION_PATH } from './src/region.ts';
import { GEOCODE_PATH } from './src/geocode-format.ts';
import { OSRM_PATH, VALHALLA_PATH } from './src/routing-proxy-format.ts';
import { TERRAIN_PATH } from './src/terrain-format.ts';
import {
  devSecurityHeaders,
  headersFile,
  NOINDEX,
  securityHeaders,
  withHeadersStamp,
  type BuildSources,
} from './src/security-headers.ts';
import {
  behindAccess,
  devBrandFile,
  devIcons,
  devPage,
  isPreviewProfile,
  profileLine,
  withCookies,
  type Profile,
} from './src/dev-mode.ts';
import { siteUrl, withSite } from './src/site.ts';
import worker from './src/worker.ts';
import { isPageAddress } from './src/not-found-format.ts';

const SW_ENTRY = 'sw';
// The published address (src/site.ts); SITE_URL sets it for another host.
const SITE = siteUrl(process.env.SITE_URL);
// The usage analytics' project key (src/analytics.ts), a build secret of the
// Deploy workflow only: without it the analytics are a no-op, and the
// security headers do not allow their address.
const POSTHOG_KEY = process.env.VITE_PUBLIC_POSTHOG_KEY ?? '';
// The public site key of the maintainer's Turnstile widget (src/turnstile.ts),
// kept out of the repository so a copy of the project never carries it: the
// preview server's environment and the Deploy workflow pass it, and the
// browser tests pass Cloudflare's test key.
const TURNSTILE_KEY = process.env.VITE_PUBLIC_TURNSTILE_SITE_KEY ?? '';

/**
 * The Wrangler profile a page is made for (wrangler.jsonc, whose
 * environments inherit its `main` and not its variables): the one
 * CLOUDFLARE_ENV names, else prod for a build and its preview, as Deploy
 * builds, and the top level for the development server and the tests.
 * TypeScript reads the file's comments and trailing commas; Wrangler itself
 * does not load in the tools that read this configuration.
 */
function workerProfile(built: boolean): Profile {
  const name = process.env.CLOUDFLARE_ENV ?? (built ? 'prod' : undefined);
  const { config, error } = ts.parseConfigFileTextToJson(
    'wrangler.jsonc',
    readFileSync('wrangler.jsonc', 'utf8'),
  ) as {
    config?: Partial<Profile> & { env?: Record<string, Partial<Profile>> };
    error?: unknown;
  };
  const profile = name ? config?.env?.[name] : config;
  if (error || !profile?.vars)
    throw new Error(
      `wrangler.jsonc has no variables for ${name || 'the top level'}.`,
    );
  return { name, main: profile.main ?? config?.main, vars: profile.vars };
}

/**
 * The ID of a development build, which Development in Settings shows: the
 * commit it was made from, whether the checkout had changes of its own
 * (`dirty`), when it was made (UTC) and a random part, so two builds never
 * share one, even of the same commit in the same second. It is written into
 * the page's files: reloading them shows the same ID.
 */
function buildId(): string {
  const git = (...args: string[]) =>
    execFileSync('git', args, { encoding: 'utf8' }).trim();
  const time = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const made = `${time}-${randomBytes(3).toString('hex')}`;
  try {
    const dirty = git('status', '--porcelain') ? '-dirty' : '';
    return `${git('rev-parse', '--short', 'HEAD')}${dirty}-${made}`;
  } catch {
    return `unknown-${made}`;
  }
}

/** Changes the source of every page with `handler`. */
const pages = (name: string, handler: (html: string) => string): Plugin => ({
  name,
  transformIndexHtml: { order: 'pre', handler },
});

/**
 * Puts the main navigation (src/page-nav.html) in each page that asks for it
 * (`<!-- page-nav -->`), with the page itself marked where it has a place
 * there: Help and What's new, which on phones are in More.
 */
const pageNav = () =>
  pages('page-nav', (html) =>
    html.replace('<!-- page-nav -->', () => {
      const nav = readFileSync('src/page-nav.html', 'utf8');
      const page = /<body[^>]* data-page="([a-z]+)"/.exec(html)?.[1];
      return nav.includes(`id="nav-${page}"`)
        ? nav
            .replace(`id="nav-${page}"`, '$& aria-current="page"')
            .replace(`id="more-${page}"`, '$& aria-current="page"')
            .replace('id="nav-more"', '$& aria-current="true"')
        : nav;
    }),
  );

/** Brand files keep their own hashed URLs instead of being inlined. */
const assetsInlineLimit = (file: string) =>
  file.includes(BRAND_PATH) ? false : undefined;

/**
 * Vue's compiler. Brand files in templates (`<img src="/src/brand/...">`)
 * are imported, so the build names them by their hash (docs/BRAND.md); in the
 * prerendered markup they keep their source path, which Vite then reads as
 * any page's link and gives the same name.
 */
const vuePlugin = () =>
  vue({
    template: { transformAssetUrls: { includeAbsolute: true } },
    // Components use the Composition API only, and production builds carry
    // neither the devtools hook nor hydration mismatch details.
    features: {
      optionsAPI: false,
      prodDevtools: false,
      prodHydrationMismatchDetails: false,
    },
  });

/** Where a page asks for its prerendered body: `<!--prerender:name-->`. */
const PRERENDER_MARK = /<!--prerender:([a-z-]+)-->/;

/**
 * Puts each page's body, rendered by Vue from its component
 * (`renderPage` in src/site/render.ts), where the page asks for it, before
 * Vite reads the page's links: the HTML reads without script, the page
 * hydrates it, and its brand files get their hashed names. The development
 * server renders it through its own module graph; a build starts a renderer
 * of its own with the same constants, closed once the build ends.
 */
function prerender(define: Record<string, string>): Plugin {
  let served: ViteDevServer | undefined;
  let renderer: Promise<ViteDevServer> | undefined;
  const server = () =>
    served ??
    (renderer ??= createServer({
      configFile: false,
      root: process.cwd(),
      logLevel: 'error',
      appType: 'custom',
      define,
      plugins: [vuePlugin()],
      build: { assetsInlineLimit },
      server: { middlewareMode: true, hmr: false, watch: null },
    }));
  return {
    name: 'prerender',
    configureServer(dev) {
      served = dev;
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        const name = PRERENDER_MARK.exec(html)?.[1];
        if (!name) return html;
        const { renderPage } = (await (
          await server()
        ).ssrLoadModule(
          '/src/site/render.ts',
        )) as typeof import('./src/site/render.ts');
        const body = await renderPage(name);
        return html.replace(PRERENDER_MARK, () => body);
      },
    },
    async closeBundle() {
      await (await renderer)?.close();
      renderer = undefined;
    },
  };
}

/**
 * A page's public URL, as Cloudflare's `html_handling: auto-trailing-slash`
 * publishes it: `/index.html` is `/`, `/help.html` and `/help/` are `/help`;
 * any other path is itself.
 */
function publicUrl(path: string): string {
  const slash = /^(\/[^/.]+)\/$/.exec(path);
  if (slash) return slash[1];
  if (!/^\/[^/]+\.html$/.test(path)) return path;
  return path === '/index.html' ? '/' : path.slice(0, -'.html'.length);
}

/**
 * Gives the brand files (src/brand/) hashed URLs everywhere: Vite rewrites the
 * pages' links and images itself; this emits the files only the manifest and
 * the sharing metadata name, then points the pages' absolute social image
 * URLs and the manifest's icons at the built files. The manifest keeps its
 * fixed URL: its source in public/ is replaced in the output by this copy.
 * A development build names its own icons instead (src/dev-mode.ts).
 */
function brandAssets(development: boolean): Plugin {
  let root = '';
  const source = (file: string) => resolve(root, BRAND_PATH.slice(1), file);
  return {
    name: 'brand-assets',
    apply: 'build',
    configResolved(config) {
      root = config.root;
    },
    async buildStart() {
      const files = development
        ? UNLINKED_BRAND_FILES.map(devBrandFile)
        : UNLINKED_BRAND_FILES;
      for (const file of files)
        this.emitFile({
          type: 'asset',
          name: file,
          originalFileName: `${BRAND_PATH.slice(1)}${file}`,
          source: await readFile(source(file)),
        });
    },
    generateBundle: {
      order: 'post',
      async handler(_, bundle) {
        const built = new Map<string, string>();
        for (const output of Object.values(bundle))
          if (output.type === 'asset')
            for (const name of output.originalFileNames)
              if (name.startsWith(BRAND_PATH.slice(1)))
                built.set(
                  name.slice(BRAND_PATH.length - 1),
                  `/${output.fileName}`,
                );
        for (const output of Object.values(bundle))
          if (output.type === 'asset' && output.fileName.endsWith('.html'))
            output.source = hashedBrandUrls(String(output.source), built);
        const manifest = await readFile(
          resolve(root, 'public/manifest.webmanifest'),
          'utf8',
        );
        this.emitFile({
          type: 'asset',
          fileName: 'manifest.webmanifest',
          source: hashedBrandUrls(
            development ? devIcons(manifest) : manifest,
            built,
          ),
        });
      },
    },
  };
}

/**
 * Puts the site address (SITE_URL, src/site.ts) in the pages, served or
 * built; `PUBLIC_REWRITES` puts it in the sitemap, robots.txt and llms.txt.
 */
function siteAddress(site: string): Plugin {
  return {
    name: 'site-address',
    transformIndexHtml: (html) => withSite(html, site),
  };
}

/** Stamps the pages with their security headers (`withHeadersStamp`). */
function headersStamp(
  site: string,
  sources: BuildSources,
  noindex: boolean,
): Plugin {
  return {
    name: 'headers-stamp',
    transformIndexHtml: (html) =>
      withHeadersStamp(html, site, sources, noindex),
  };
}

/**
 * The simulation of Settings' snackbar with made-up data
 * (tests/simulation.ts), in the app's page only in the `simulation` mode
 * (`npm run simulation`): never in the site's build or the browser tests.
 */
function simulation(): Plugin {
  return {
    name: 'simulation',
    apply: (_, { mode }) => mode === 'simulation',
    transformIndexHtml: {
      order: 'pre',
      handler: (_, { path }) =>
        path === '/plan.html'
          ? [
              {
                tag: 'script',
                attrs: { type: 'module', src: '/tests/simulation.ts' },
                injectTo: 'head-prepend',
              },
            ]
          : [],
    },
  };
}

/** Files in public/ that the build rewrites: the site address, the security
 * headers and the profile it is made for. */
const publicFiles = (
  sources: BuildSources,
  noindex: boolean,
  profile: string | undefined,
): Record<string, (text: string) => string> => ({
  'sitemap.xml': (text) => withSite(text, SITE),
  'robots.txt': (text) => withSite(text, SITE),
  'llms.txt': (text) => withSite(text, SITE),
  _headers: (text) =>
    `${profileLine(profile)}\n${headersFile(text, SITE, sources, noindex)}`,
});

/**
 * Emits the rewritten copies of `publicFiles`, which replace their sources
 * from public/ in the output, as the manifest's copy does.
 */
function publicRewrites(
  sources: BuildSources,
  noindex: boolean,
  profile: string | undefined,
): Plugin {
  let root = '';
  return {
    name: 'public-rewrites',
    apply: 'build',
    configResolved(config) {
      root = config.root;
    },
    async generateBundle() {
      for (const [file, rewrite] of Object.entries(
        publicFiles(sources, noindex, profile),
      ))
        this.emitFile({
          type: 'asset',
          fileName: file,
          source: rewrite(
            await readFile(resolve(root, 'public', file), 'utf8'),
          ),
        });
    },
  };
}

/** The rules of public/_redirects, which Cloudflare applies before its files. */
const REDIRECTS = readFileSync('public/_redirects', 'utf8')
  .split('\n')
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => {
    const [from, to, status] = line.split(' ');
    return { from, to, status: Number(status) };
  });

/**
 * Local servers behave like Cloudflare Workers (wrangler.jsonc) where the app
 * depends on it: /api/region is answered by the Worker's own code (204
 * without a Cloudflare location, as in production), and so are the
 * proxies, /api/geocode/*, /api/osrm/*, /api/valhalla/* and /api/terrain/*
 * (503 without their bindings, so the page asks the service directly, as it
 * does when a proxy fails), and public/_redirects applies. The preview, a
 * production build, also redirects `.html` page addresses to their public URL
 * as `html_handling: auto-trailing-slash` does, so the preview tests see the
 * same redirects as the published site, and answers a page address no file
 * matches with the Worker's own 404 (404.html), where the published site
 * reaches the Worker.
 */
function workersParity(): Plugin {
  /** Writes the Worker's `response` as the local server's answer. */
  const send = async (res: ServerResponse, response: Response) => {
    res.statusCode = response.status;
    response.headers.forEach((value, name) => res.setHeader(name, value));
    res.end(Buffer.from(await response.arrayBuffer()));
  };
  const region: Connect.NextHandleFunction = (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (
      url.pathname !== REGION_PATH &&
      ![GEOCODE_PATH, OSRM_PATH, VALHALLA_PATH, TERRAIN_PATH].some((path) =>
        url.pathname.startsWith(`${path}/`),
      )
    )
      return next();
    void worker
      .fetch(new Request(url, { method: req.method ?? 'GET' }))
      .then((response) => send(res, response))
      .catch(next);
  };
  /** public/_redirects: another address, or (200) that page at this one. */
  const redirects: Connect.NextHandleFunction = (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const rule = REDIRECTS.find(({ from }) => from === url.pathname);
    if (!rule) return next();
    if (rule.status === 200) {
      req.url = rule.to + url.search;
      return next();
    }
    res.statusCode = rule.status;
    res.setHeader('Location', rule.to + url.search);
    res.end();
  };
  /** A built file at `path`, as Workers static assets would find it. */
  const built = (outDir: string, path: string) => {
    const file = resolve(outDir, `.${path.replace(/\/$/, '')}`);
    return [file, `${file}.html`, resolve(file, 'index.html')].some(
      (candidate) => existsSync(candidate) && statSync(candidate).isFile(),
    );
  };
  const notFound =
    (outDir: string): Connect.NextHandleFunction =>
    (req, res, next) => {
      const url = new URL(req.url ?? '/', 'http://localhost');
      if (!isPageAddress(url.pathname) || built(outDir, url.pathname))
        return next();
      const assets = {
        fetch: async () =>
          new Response(await readFile(resolve(outDir, '404.html'))),
      };
      void worker
        .fetch(new Request(url, { method: req.method ?? 'GET' }), {
          ASSETS: assets,
        })
        .then((response) => send(res, response))
        .catch(next);
    };
  const cleanUrls: Connect.NextHandleFunction = (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const target = publicUrl(url.pathname);
    if (target === url.pathname) return next();
    res.statusCode = 307;
    res.setHeader('Location', target + url.search);
    res.end();
  };
  return {
    name: 'workers-parity',
    configureServer(server) {
      server.middlewares.use(region);
      server.middlewares.use(redirects);
    },
    configurePreviewServer(server) {
      server.middlewares.use(region);
      server.middlewares.use(redirects);
      server.middlewares.use(cleanUrls);
      server.middlewares.use(notFound(server.config.build.outDir));
    },
  };
}

/** The build's entries: every page, and the retired service worker. */
export const BUILD_INPUT: Record<string, string> = {
  main: 'plan.html',
  help: 'help.html',
  changelog: 'changelog.html',
  komoot: 'komoot-alternative.html',
  compare: 'compare-route-planners.html',
  gpx: 'create-a-gpx-file.html',
  cycling: 'plan-a-cycling-route.html',
  privacy: 'privacy.html',
  terms: 'terms.html',
  // The page the Worker serves with status 404 (src/worker.ts), at /404.
  notFound: '404.html',
  // The retired service worker (src/sw.ts) stays at the URL browsers
  // installed it from, unhashed, so their update check finds it.
  [SW_ENTRY]: 'src/sw.ts',
};

export default defineConfig(({ command, isPreview }) => {
  const profile = workerProfile(command === 'build' || isPreview === true);
  const { vars } = profile;
  // The account's section and Turnstile come only with a page made for an
  // environment with accounts and a build with the site key; both are
  // constants in the bundle, so the account's chunk is left out of a build
  // without them, as the analytics' SDK is without its key.
  const accounts = vars.ACCOUNTS === 'on' && TURNSTILE_KEY !== '';
  const development = isPreviewProfile(profile);
  const access = behindAccess(vars);
  // Neither development nor a protected copy counts as use of the site,
  // whatever key it is given.
  const posthogKey = development || access ? '' : POSTHOG_KEY;
  const sources: BuildSources = { analytics: posthogKey !== '', accounts };
  const define = {
    'import.meta.env.SITE_URL': JSON.stringify(SITE),
    'import.meta.env.VITE_PUBLIC_POSTHOG_KEY': JSON.stringify(posthogKey),
    'import.meta.env.PREVIEW': JSON.stringify(development),
    'import.meta.env.BEHIND_ACCESS': JSON.stringify(access ? 'on' : ''),
    'import.meta.env.BUILD_ID': JSON.stringify(development ? buildId() : ''),
    'import.meta.env.ACCOUNTS': JSON.stringify(accounts),
    'import.meta.env.VITE_PUBLIC_TURNSTILE_SITE_KEY': JSON.stringify(
      accounts ? TURNSTILE_KEY : '',
    ),
  };
  return {
    base: '/',
    plugins: [
      vuePlugin(),
      ...(development ? [pages('development-pages', devPage)] : []),
      ...(access ? [pages('access-pages', withCookies)] : []),
      pageNav(),
      prerender(define),
      siteAddress(SITE),
      headersStamp(SITE, sources, development),
      publicRewrites(sources, development, profile.name),
      brandAssets(development),
      workersParity(),
      simulation(),
    ],
    define,
    // The local servers send the published security headers (the development
    // one allowing the <style> elements it injects), so the browser tests run
    // under the same policy.
    server: { headers: devSecurityHeaders(sources) },
    preview: {
      headers: { ...securityHeaders(sources), ...(development && NOINDEX) },
    },
    build: {
      assetsInlineLimit,
      // MapLibre GL JS (about 1,105 kB minified, 300 kB gzipped) is one lazy
      // chunk (src/maplibre-loader.ts), loaded after the page's first painted
      // frame for the planner map and shared by navigation; the default 500 kB
      // limit warned about it on every build. The app's own entry stays far
      // below this, so a new warning still means a chunk worth reviewing.
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        input: BUILD_INPUT,
        output: {
          entryFileNames: (chunk) =>
            chunk.name === SW_ENTRY ? 'sw.js' : 'assets/[name]-[hash].js',
        },
      },
    },
    test: { environment: 'jsdom', include: ['tests/**/*.test.ts'] },
  };
});
