// The development mode (#520, docs/HOSTING.md), which the Wrangler profile
// `preview` (wrangler.jsonc) is in and no other: the build takes it from the
// profile CLOUDFLARE_ENV names (`isPreviewProfile`, config/profile.ts) and the
// Worker, whose request limits it turns off, from that profile's own entry
// (src/worker-preview.ts). No variable or request chooses it.
// Runtime imports keep their extension: astro.config.ts loads this file.
import { BRAND_PATH } from './brand-assets.ts';

/** What a Wrangler profile runs and the variables it has. */
export interface Profile {
  /** Its name, or undefined for the top level of wrangler.jsonc. */
  name: string | undefined;
  main: string | undefined;
  vars: Record<string, unknown>;
}

/** The entry of the profile `preview`, and of every other one. */
const PREVIEW_MAIN = 'src/worker-preview.ts';
const SITE_MAIN = 'src/worker.ts';

/** Whether `profile` is the preview. A profile whose name, entry and
 * protection do not agree is an error rather than a guess: only `preview`
 * runs the preview's entry, and only behind Cloudflare Access. */
export function isPreviewProfile({ name, main, vars }: Profile): boolean {
  const preview = name === 'preview';
  if (
    main !== (preview ? PREVIEW_MAIN : SITE_MAIN) ||
    (preview && !behindAccess(vars))
  )
    throw new Error(
      `The profile ${name || 'at the top level'} of wrangler.jsonc does not agree with its main or BEHIND_ACCESS (docs/HOSTING.md).`,
    );
  return preview;
}

/** Whether only the people Cloudflare Access lets in reach the pages. */
export const behindAccess = (vars: { BEHIND_ACCESS?: unknown }): boolean =>
  vars.BEHIND_ACCESS === 'on';

/** The line of a build's `_headers`, a file Cloudflare reads and never serves,
 * that names the profile it was made for: scripts/worker-config.mjs publishes
 * only prod's. */
export const profileLine = (name = 'top level'): string =>
  `# Built for the Wrangler profile: ${name}`;

/** Marks the Worker's environment as in the development mode. A symbol: no
 * variable, secret or binding can have it for a name. */
const DEVELOPMENT = Symbol('development mode');

/** `env` in the development mode, or as it is without Access before it. */
export const inDevelopment = <E extends object>(env: E): E =>
  behindAccess(env) ? { ...env, [DEVELOPMENT]: true } : env;

export const isDevelopment = (env: object): boolean => DEVELOPMENT in env;

/** The site's icons and the development mode's in their place: the same
 * drawings in the Midnight colors (scripts/generate-brand.mjs). */
const DEV_ICONS: Record<string, string> = {
  'icon.svg': 'icon-dev-midnight.svg',
  'icon-32.png': 'icon-dev-midnight-32.png',
  'icon-180.png': 'icon-dev-midnight-180.png',
  'icon-192.png': 'icon-dev-midnight-192.png',
  'icon-512.png': 'icon-dev-midnight-512.png',
  'maskable-512.png': 'maskable-dev-midnight-512.png',
};

/** The brand file a development build uses for `file`. */
export const devBrandFile = (file: string): string => DEV_ICONS[file] ?? file;

/** The text of the manifest with the development icons. */
export const devIcons = (text: string): string =>
  text.replace(
    /\/src\/brand\/([\w.-]+)/g,
    (_, file: string) => BRAND_PATH + devBrandFile(file),
  );
