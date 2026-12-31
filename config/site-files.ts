import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Plugin } from 'vite';
import {
  BRAND_PATH,
  brandFiles,
  hashedBrandUrls,
} from '../src/brand-assets.ts';
import { devBrandFile, devIcons, profileLine } from '../src/dev-mode.ts';
import { headersFile } from '../src/security-headers.ts';
import { withSite } from '../src/site.ts';
import { inEveryLanguage } from '../src/sitemap.ts';
import type { SiteProfile } from './profile.ts';

// The site's files besides its pages and what they load. They are written once,
// with the files of the pages (`client`), not where Astro makes their HTML.
const once = ({ name }: { name: string }) => name === 'client';

const inPublic = (file: string) => readFile(path.join('public', file), 'utf8');

/**
 * The files of public/ that the build changes, whose copies replace them: the
 * site's address (SITE_URL, src/site.ts), and in `_headers` the security
 * headers and the profile the build is made for. A build for the browser specs
 * names none, so scripts/worker-config.mjs makes no configuration for it.
 */
export function publicFiles(profile: SiteProfile, tested: boolean): Plugin {
  const { name, site, sources, development } = profile;
  const address = (text: string) => withSite(text, site);
  const files: Record<string, (text: string) => string> = {
    'sitemap.xml': (text) => address(inEveryLanguage(text)),
    'robots.txt': address,
    'llms.txt': address,
    _headers: (text) =>
      [
        tested
          ? '# Built for the browser specs: not to be published.'
          : profileLine(name),
        headersFile(text, site, sources, development),
      ].join('\n'),
  };
  return {
    name: 'public-files',
    applyToEnvironment: once,
    async generateBundle() {
      for (const [file, changed] of Object.entries(files))
        this.emitFile({
          type: 'asset',
          fileName: file,
          source: changed(await inPublic(file)),
        });
    },
  };
}

/**
 * The manifest with its icons at their built addresses. It keeps its fixed URL:
 * its source in public/ is replaced by this copy. A development build names
 * its own icons instead (src/dev-mode.ts).
 */
export function manifest({ development }: SiteProfile): Plugin {
  const FILE = 'manifest.webmanifest';
  let text = '';
  const emitted = new Map<string, string>();
  return {
    name: 'manifest',
    applyToEnvironment: once,
    async buildStart() {
      text = await inPublic(FILE);
      if (development) text = devIcons(text);
      for (const file of brandFiles(text)) {
        const source = `${BRAND_PATH.slice(1)}${file}`;
        emitted.set(
          file,
          this.emitFile({
            type: 'asset',
            name: file,
            originalFileName: source,
            source: await readFile(source),
          }),
        );
      }
    },
    generateBundle() {
      const built = new Map(
        Array.from(emitted, ([file, id]) => [file, `/${this.getFileName(id)}`]),
      );
      this.emitFile({
        type: 'asset',
        fileName: FILE,
        source: hashedBrandUrls(text, built),
      });
    },
  };
}

/** The retired service worker (src/sw.ts), at the URL browsers installed it
 * from, unhashed, so their update check finds it. */
export const retiredWorker = (): Plugin => ({
  name: 'retired-worker',
  applyToEnvironment: once,
  buildStart() {
    this.emitFile({
      type: 'chunk',
      id: path.resolve('src/sw.ts'),
      fileName: 'sw.js',
    });
  },
});

/** The development mode's icons in the place of the site's, in the pages and
 * the app's interface. A route shared as an image or printed keeps the site's. */
export const developmentIcons = (): Plugin => ({
  name: 'development-icons',
  enforce: 'pre',
  resolveId(id, importer, options) {
    if (!/\.(?:astro|tsx)$/.test(importer ?? '')) return undefined;
    const [, folder, file] = /^(.*\/brand\/)([^/]+)\?url$/.exec(id) ?? [];
    const icon = file && devBrandFile(file);
    return icon && icon !== file
      ? this.resolve(`${folder}${icon}?url`, importer, {
          ...options,
          skipSelf: true,
        })
      : undefined;
  },
});
