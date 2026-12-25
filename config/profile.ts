import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import ts from 'typescript';
import {
  behindAccess,
  isPreviewProfile,
  type Profile,
} from '../src/dev-mode.ts';
import { headersStamp, type BuildSources } from '../src/security-headers.ts';
import { siteUrl } from '../src/site.ts';

// What a build of the site is for, from the Wrangler profile and the build's
// own variables: read by astro.config.ts and vitest.config.ts.

/**
 * The Wrangler profile a page is made for (wrangler.jsonc, whose
 * environments inherit its `main` and not its variables): the one
 * CLOUDFLARE_ENV names, else prod for a build, as Deploy builds, and the top
 * level for the development server and the unit tests.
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

/** What a build is for, and the constants its code has of it
 * (`import.meta.env`, src/env.d.ts). */
export interface SiteProfile {
  /** The Wrangler profile's name, or undefined for the top level. */
  name: string | undefined;
  /** The published address (src/site.ts); SITE_URL sets it for another host. */
  site: string;
  /** Whether it is the preview's, in the development mode (src/dev-mode.ts). */
  development: boolean;
  accounts: boolean;
  /** What its security headers allow besides the site's own. */
  sources: BuildSources;
  constants: Record<string, string>;
}

export async function siteProfile(built: boolean): Promise<SiteProfile> {
  const profile = workerProfile(built);
  const { vars } = profile;
  const site = siteUrl(process.env.SITE_URL);
  // The public site key of the maintainer's Turnstile widget
  // (src/turnstile.ts), kept out of the repository so a copy of the project
  // never carries it: the preview server's environment and the Deploy workflow
  // pass it, and the browser tests pass Cloudflare's test key.
  const turnstileKey = process.env.VITE_PUBLIC_TURNSTILE_SITE_KEY ?? '';
  // The account's section and Turnstile come only with a page made for an
  // environment with accounts and a build with the site key; both are
  // constants in the bundle, so the account's chunk is left out of a build
  // without them, as the analytics' SDK is without its key.
  const accounts = vars.ACCOUNTS === 'on' && turnstileKey !== '';
  const development = isPreviewProfile(profile);
  const access = behindAccess(vars);
  // The usage analytics' project key (src/analytics.ts), a build secret of the
  // Deploy workflow only: without it the analytics are a no-op, and the
  // security headers do not allow their address. Neither development nor a
  // protected copy counts as use of the site, whatever key it is given.
  const posthogKey =
    development || access ? '' : (process.env.VITE_PUBLIC_POSTHOG_KEY ?? '');
  const sources: BuildSources = { analytics: posthogKey !== '', accounts };
  const constants = {
    SITE_URL: site,
    VITE_PUBLIC_POSTHOG_KEY: posthogKey,
    PREVIEW: development,
    BEHIND_ACCESS: access ? 'on' : '',
    BUILD_ID: development ? buildId() : '',
    ACCOUNTS: accounts,
    VITE_PUBLIC_TURNSTILE_SITE_KEY: accounts ? turnstileKey : '',
    HEADERS_STAMP: await headersStamp(site, sources, development),
  };
  return {
    name: profile.name,
    site,
    development,
    accounts,
    sources,
    constants: Object.fromEntries(
      Object.entries(constants).map(([name, value]) => [
        `import.meta.env.${name}`,
        JSON.stringify(value),
      ]),
    ),
  };
}
