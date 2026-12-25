import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { promisify } from 'node:util';
import { beforeAll, expect, it } from 'vitest';
import { readRepoFile, repoPath } from './repo-files';

// Each entry: "<Name> <version>", "Source: <url naming the version>",
// "License reproduced from the installed <package>/<file>." and the text;
// entries with the same text stand together above it. Code a package copied
// from another is named inside its entry: "Contains code from <name> ...".
//
// What passing proves: every package the bundles and source maps name has an
// entry with its version, source and license as installed, and no declared
// origin of code is new. It does not prove that the notices are complete, nor
// that a copied fragment's notice is the right one: that is read by hand
// (docs/INTERFACE.md, Third-party notices).
const notices = readRepoFile('public/THIRD_PARTY_NOTICES.txt');
const headers = [
  ...notices.matchAll(
    /^(.+) (\d+\.\d+\.\d+)\nSource: (\S+)\nLicense reproduced from the installed ((?:@[^/\s]+\/)?[^/\s]+)\/([^/\s]+)\.\n(?:(?:Bundled by|In the Worker's|Only the helpers|Loaded only by) .+\n)?/gm,
  ),
];
const entries = headers.map(([, name, version, source, pkg, file], i) => {
  const texts = headers
    .slice(i)
    .map((header, j) =>
      notices.slice(
        header.index + header[0].length,
        headers[i + j + 1]?.index ?? notices.length,
      ),
    );
  return {
    name,
    version,
    source,
    pkg,
    file,
    text: texts.find((text) => text.trim()) ?? '',
  };
});
const entryOf = (pkg: string) => entries.find((entry) => entry.pkg === pkg);

/** The version of `pkg` installed, as `owner` finds it when it has its own. */
const installed = (pkg: string, owner = '') => {
  const own = `node_modules/${owner}/node_modules/${pkg}/package.json`;
  return (
    JSON.parse(
      readRepoFile(
        owner && existsSync(repoPath(own))
          ? own
          : `node_modules/${pkg}/package.json`,
      ),
    ) as { version: string }
  ).version;
};
const words = (text: string) =>
  text
    .replace(/^[-=]+$/gm, '')
    .split(/\s+/)
    .filter(Boolean)
    .join(' ');

/** The license in an installed file: the whole file, but for the two that
 * hold more than the license of the code bundled. */
function licenseText(pkg: string, file: string): string {
  const text = readRepoFile(`node_modules/${pkg}/${file}`);
  if (file === 'README.md') return text.split(/^## License.*$/m)[1];
  // Vite's own license; the rest is for what only its package carries.
  if (pkg === 'vite')
    return text
      .split('# Licenses of bundled dependencies')[0]
      .split('released under the MIT license:')[1];
  return text;
}

/**
 * What the browser's packages without a source map carry inside, read by
 * hand at that version: a new version fails here until it is read again.
 */
const READ_BY_HAND: Record<string, string[]> = {
  'fflate 0.8.4': [],
  'maplibre-contour 0.2.0': ['d3-contour', 'vt-pbf', 'pbf', 'tslib'],
  'react 19.3.1': [],
  'react-dom 19.3.1': [],
  'react-router 8.5.5': [],
  'scheduler 0.28.0': [],
};

/**
 * Every comment of the bundled packages that says code came from elsewhere,
 * as known: a new or changed one fails here until someone reads it. Being
 * listed does not settle it: docs/INTERFACE.md (Third-party notices) says
 * which were traced to their source and which are still open.
 */
const DECLARED_ORIGINS = [
  '@maplibre/mlt: Inspired by https://github.com/lemire/JavaFastPFOR/blob/master/src/main/java/me/lemire/integercompression/differential/Delta.java',
  '@maplibre/mlt: Ported from https://github.com/lemire/JavaFastPFOR/blob/master/src/main/java/me/lemire/integercompression/IntWrapper.java',
  '@maplibre/mlt: Ported from the Java reference implementation (`MapPropertyDecoder`).',
  '@maplibre/mlt: Source: https://github.com/bazelbuild/bazel/blob/master/src/main/java/com/google/devtools/build/lib/util/VarInt.java',
  '@maplibre/mlt: Source: https://github.com/mapbox/pbf/issues/106',
  '@maplibre/mlt: based on https://github.com/mapbox/pbf/blob/main/index.js',
  '@maplibre/mlt: bitwise operators only keep 32 bits. Based on https://github.com/mapbox/pbf/blob/main/index.js',
  '@noble/ciphers: Based on public-domain {@link https://github.com/floodyberry/poly1305-donna | poly1305-donna}.',
  'better-call: Inspired by https://github.com/unjs/cookie-es/blob/main/src/cookie/parse.ts',
  "earcut: indexing into `coords`. Adapted from delaunator's edge legalization.",
  'maplibre-contour: 64-bit int handling is based on github.com/dpw/node-buffer-more-ints (MIT-licensed)',
  'maplibre-contour: Adapted from d3-contour https://github.com/d3/d3-contour',
  'maplibre-contour: Adapted from vt-pbf https://github.com/mapbox/vt-pbf',
  'maplibre-contour: Buffer code below from https://github.com/feross/buffer, MIT-licensed',
  'maplibre-gl: @see [Fly to a location based on scroll position](https://maplibre.org/maplibre-gl-js/docs/examples/fly-to-a-location-based-on-scroll-position/)',
  'maplibre-gl: Based on results from A/B testing: https://github.com/maplibre/maplibre-gl-js/pull/2354',
  'maplibre-gl: Copied from https://github.com/mapbox/vector-tile-js/blob/f1457ee47d0a261e6246d68c959fbd12bf56aeeb/index.js',
  'maplibre-gl: Taken from [Wreck](https://github.com/hapijs/wreck)',
  'maplibre-gl: The EPSG:3857 form of this formula was inlined from the archived \\@mapbox/whoots-js (ISC, Copyright (c) 2017 Mapbox).',
  'maplibre-gl: The source types the spec has a schema for, and therefore the only ones it can judge. Taken from',
  'maplibre-gl: These coordinates are based on the [WGS84 (EPSG:4326) standard](https://en.wikipedia.org/wiki/World_Geodetic_System#WGS84).',
  'maplibre-gl: This file was copied from https://github.com/mapbox/grid-index and was',
  'pbf: 64-bit int handling is based on github.com/dpw/node-buffer-more-ints (MIT-licensed)',
  'zod: Adapted from https://stackoverflow.com/a/3143231',
  'zod: Equivalent to the HTML5 input[type=email] validation implemented by browsers. Source: https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/email',
  'zod: Luhn checksum on a digit-only string. Adapted from valibot (MIT).',
  'zod: based on https://stackoverflow.com/questions/106179/regular-expression-to-match-dns-hostname-or-ip-address',
];

/** Where the code of each fragment traced by hand is in the bundles; an
 * empty list is code that is only mentioned in a comment of its package. */
const FRAGMENTS: Record<string, string[]> = {
  Wreck: ['browser assets/maplibre-gl.js', 'react assets/react-maplibre-gl.js'],
  'JavaFastPFOR IntWrapper': [
    'browser assets/maplibre-gl-worker.mjs',
    'browser assets/maplibre-gl.js',
    'react assets/maplibre-gl-worker.mjs',
    'react assets/react-maplibre-gl.js',
  ],
  'FastPFOR codec': [
    'browser assets/maplibre-gl-worker.mjs',
    'browser assets/maplibre-gl.js',
    'react assets/maplibre-gl-worker.mjs',
    'react assets/react-maplibre-gl.js',
  ],
  'Bazel VarInt': [
    'browser assets/maplibre-gl-worker.mjs',
    'browser assets/maplibre-gl.js',
    'react assets/maplibre-gl-worker.mjs',
    'react assets/react-maplibre-gl.js',
  ],
  Valibot: [],
  'node-buffer-more-ints': [
    'browser assets/dist.js',
    'browser assets/maplibre-gl-worker.mjs',
    'browser assets/maplibre-gl.js',
    'react assets/maplibre-gl-worker.mjs',
    'react assets/react-dist.js',
    'react assets/react-maplibre-gl.js',
  ],
  'feross/buffer encoding': [
    'browser assets/dist.js',
    'browser assets/maplibre-gl-worker.mjs',
    'react assets/maplibre-gl-worker.mjs',
    'react assets/react-dist.js',
  ],
  'feross/buffer decoding': [
    'browser assets/dist.js',
    'browser assets/maplibre-gl-worker.mjs',
    'browser assets/maplibre-gl.js',
    'react assets/maplibre-gl-worker.mjs',
    'react assets/react-dist.js',
    'react assets/react-maplibre-gl.js',
  ],
};

/** The fragments' notices: the entry that holds them, and the origin. */
const FRAGMENT_NOTICES: [string, string][] = [
  ['maplibre-gl', 'Wreck'],
  ['@maplibre/mlt', 'JavaFastPFOR'],
  ['@maplibre/mlt', 'Bazel'],
  ['@maplibre/mlt', 'feross/buffer'],
  ['pbf', 'node-buffer-more-ints'],
  ['pbf', 'feross/buffer'],
  ['maplibre-contour', 'node-buffer-more-ints'],
  ['maplibre-contour', 'feross/buffer'],
];

interface Bundled {
  browser: string[];
  worker: string[];
  embedded: Record<string, string[]>;
  unmapped: { browser: string[]; worker: string[] };
  copyrights: string[];
  attributions: string[];
  snippets: Record<string, string[]>;
}
let bundled: Bundled;
beforeAll(async () => {
  // The two real bundles, built without vitest's own environment.
  const { stdout } = await promisify(execFile)(
    process.execPath,
    ['scripts/bundled-packages.mjs'],
    {
      cwd: repoPath('.'),
      env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '' },
    },
  );
  bundled = JSON.parse(stdout) as Bundled;
}, 120_000);

/** Whether the entry of `owner` names code it copied from `name`. Only the
 * name: not that the notice under it is the right one. */
const contains = (owner: string, name: string) =>
  new RegExp(
    `^Contains (?:code from|a portion of) ${name.replace(/[/.]/g, '\\$&')}(?: |$)`,
    'm',
  ).test(entryOf(owner)?.text ?? '');

it('lists every package in the browser and Worker bundles, and no other', () => {
  const embedded = Object.entries(bundled.embedded).flatMap(([owner, names]) =>
    names.filter((name) => !contains(owner, name)),
  );
  // Both bundles were really read.
  expect(bundled.browser).toContain('maplibre-gl');
  expect(bundled.browser).toContain('posthog-js');
  expect(bundled.worker).toContain('better-auth');
  expect(entries.map((entry) => entry.pkg).sort()).toEqual(
    [...new Set([...bundled.browser, ...bundled.worker, ...embedded])].sort(),
  );
});
it('names the installed version and its source', () => {
  for (const entry of entries) {
    expect(entry.version, entry.name).toBe(installed(entry.pkg));
    expect(entry.source, entry.name).toContain(entry.version);
  }
  // A package carried inside another may be of another version, with a
  // license text of its own.
  for (const [owner, names] of Object.entries(bundled.embedded))
    for (const name of names)
      if (!contains(owner, name))
        expect(entryOf(name)?.version, `${name} in ${owner}`).toBe(
          installed(name, owner),
        );
});
it('reproduces each installed license text in its own entry', () => {
  for (const entry of entries) {
    const license = words(licenseText(entry.pkg, entry.file));
    expect(license, entry.name).toMatch(/copyright/i);
    expect(words(entry.text), entry.name).toContain(license);
  }
});
it("names what the browser's packages without a source map carry", () => {
  expect(
    bundled.unmapped.browser.map((pkg) => `${pkg} ${installed(pkg)}`),
  ).toEqual(Object.keys(READ_BY_HAND));
  for (const [read, names] of Object.entries(READ_BY_HAND))
    for (const name of names)
      expect(contains(read.split(' ')[0], name), `${name} in ${read}`).toBe(
        true,
      );
});
it("keeps every copyright line of the bundled code's comments", () => {
  const plain = (text: string) => words(text.replaceAll(',', ''));
  expect(bundled.copyrights).not.toEqual([]);
  for (const line of bundled.copyrights)
    expect(plain(notices)).toContain(plain(line));
});
it('finds no declared origin of code that is not in the known list', () => {
  expect(bundled.attributions).toEqual(DECLARED_ORIGINS);
});
it('finds the traced fragments only where they were read, and named', () => {
  expect(bundled.snippets).toEqual(FRAGMENTS);
  for (const [owner, name] of FRAGMENT_NOTICES)
    expect(contains(owner, name), `${name} in ${owner}`).toBe(true);
});
