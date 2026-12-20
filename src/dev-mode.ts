// The development mode (#520, docs/HOSTING.md): ENV of the Wrangler
// environment (wrangler.jsonc), read by the build (vite.config.ts) and by the
// Worker, whose request limits it turns off. Only the exact value `dev` turns
// it on; a missing or any other value is production.
// Runtime imports keep their extension: vite.config.ts loads this file.
import { BRAND_PATH } from './brand-assets.ts';

export const isDevelopment = (env: unknown): boolean => env === 'dev';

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

/** The text of a page or of the manifest with the development icons. */
export const devIcons = (text: string): string =>
  text.replace(
    /\/src\/brand\/([\w.-]+)/g,
    (_, file: string) => BRAND_PATH + devBrandFile(file),
  );

/**
 * A page of a development build: the site's, with the development icons and
 * no indexing. Its name, title and header stay the site's, so the preview
 * shows what is to be published and only the icon tells it apart.
 */
export const devPage = (html: string): string =>
  devIcons(html).replace(/(<meta name="robots" content=")[^"]*/, '$1noindex');

/**
 * A page behind Cloudflare Access (BEHIND_ACCESS, wrangler.jsonc), in either
 * mode: its manifest is asked for with the site's cookies, which Access needs
 * and a browser leaves out of a manifest's request by default.
 */
export const withCookies = (html: string): string =>
  html.replace(
    '<link rel="manifest"',
    '<link rel="manifest" crossorigin="use-credentials"',
  );
