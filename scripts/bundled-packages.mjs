// The npm packages whose code the project redistributes, read from the
// bundles themselves rather than from the lockfile: the site's build, with
// prod's features (the analytics and the account, with made-up public keys),
// and the Worker as `wrangler deploy --dry-run` bundles it. It publishes
// nothing, needs no credential and writes only to an ignored folder it removes,
// in the project's own disk: Astro moves its files from there.
//   node scripts/bundled-packages.mjs
// Prints JSON that tests/third-party-notices.test.ts checks
// public/THIRD_PARTY_NOTICES.txt against:
//   browser, worker  the packages with code in each bundle, by name
//   embedded         the packages a bundled file already carries inside, by
//                    the package that carries them, as its source map tells
//   unmapped         each bundle's packages with a file that has no source
//                    map, so nothing here tells what it carries inside
//   withoutSource    the packages whose source map leaves out the text of
//                    some sources, whose comments are then not seen
//   copyrights       the copyright lines of the bundled files' comments
//   attributions     their comments that say code came from elsewhere, by
//                    package; a file in a bundle may have that part left out.
//                    Those a carried package lost when it was built are read
//                    from its own source map, as installed
//   snippets         the output files that hold the code of each snippet in
//                    SNIPPETS, whatever the comments say
// It finds what is declared. Code copied with no comment is not found.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { promisify } from 'node:util';

const MODULES = 'node_modules/';
/** The package a module's path belongs to, the innermost one; else null. */
function packageOf(id) {
  if (id.startsWith('\0vite/')) return 'vite';
  if (id.startsWith('\0rolldown/')) return 'rolldown';
  const at = id.lastIndexOf(MODULES);
  if (at < 0) return null;
  return /^(@[^/]+\/)?[^/?]+/.exec(id.slice(at + MODULES.length))[0];
}

/** Code copied into a package from elsewhere, by a form that outlives the
 * minifier: where it came from and what each is are in docs/INTERFACE.md. */
const SNIPPETS = {
  Wreck: /\(\?:\\=\(\?:\(\[\^\\x00-\\x20/,
  'cheap-ruler': /pointOnLine\([\s\S]{1,900}\bindex:/,
  'JavaFastPFOR IntWrapper': /increment\(\)\s*\{\s*return this\.\w+\+\+/,
  'FastPFOR codec': /FastPFOR decode: /,
  'Bazel VarInt': /\|=\s*BigInt\(\w+\s*&\s*(?:127|0x7f)\)\s*<<\s*BigInt\(/i,
  Valibot: /\[0,\s*2,\s*4,\s*6,\s*8,\s*1,\s*3,\s*5,\s*7,\s*9\]/,
  'node-buffer-more-ints': /readFixed64\(\)\s*\{/,
  'feross/buffer encoding':
    /\+\+\]\s*=\s*(?:239|0xEF)[,;]\s*\w+\[\w+\+\+\]\s*=\s*(?:191|0xBF)/i,
  'feross/buffer decoding':
    /<=\s*(?:65535|0xFFFF)\s*\|\|\s*\w+\s*>=\s*(?:1114112|0x110000)/i,
};
/** Comments that say where code came from: a sentence that starts with it, or
 * a line that also has a link or a license. */
const ATTRIBUTION =
  /\b(?:Adapted|Ported|Copied|Borrowed|Inlined|Taken) from\b|(?:\b(?:(?:adapted|ported|copied|borrowed|inlined|taken) from|[Bb]ased on|[Ii]nspired by|code below from)\b|[Ss]ource: (?=http)).*(?:https?:|github\.com|\bMIT\b|\bISC\b|\bBSD\b|Apache)/;
/** The text of the sources of `file`, a file of `name` that `owner` carries
 * inside, from the source map of the installed copy `owner` finds. */
async function carriedSources(owner, name, file) {
  const inside = file.slice(file.lastIndexOf(MODULES));
  const map = [path.join(MODULES, owner, inside), inside]
    .map((copy) => `${copy}.map`)
    .find((copy) => existsSync(copy));
  if (!map) return [];
  const { sources, sourcesContent = [] } = JSON.parse(
    await readFile(map, 'utf8'),
  );
  return sourcesContent
    .map((text, i) => [packageOf(sources[i]) ?? name, text])
    .filter(([, text]) => text);
}

/** The site's modules from packages: those with code left in a chunk, stylesheets,
 * and files published whole. */
async function browserModules(folder) {
  Object.assign(process.env, {
    NODE_ENV: 'production',
    CLOUDFLARE_ENV: 'prod',
    VITE_PUBLIC_POSTHOG_KEY: 'phc_made_up',
    VITE_PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
    ASTRO_TELEMETRY_DISABLED: '1',
  });
  const ids = new Set();
  const outputs = [];
  /** Notes what the build has. */
  const packages = {
    name: 'bundled-packages',
    // Not where Astro makes the pages' HTML: that code is not published.
    applyToEnvironment: ({ name }) => name === 'client',
    generateBundle(_, bundle) {
      for (const id of this.getModuleIds())
        if (/\.css($|\?)/.test(id)) ids.add(id);
      for (const output of Object.values(bundle)) {
        if (/\.m?js$/.test(output.fileName))
          outputs.push([
            `browser ${output.fileName.replace(/-[\w-]{8}(?=\.)/, '')}`,
            String(output.code ?? output.source),
          ]);
        if (output.type === 'asset')
          for (const name of output.originalFileNames)
            ids.add(path.resolve(name));
        else
          for (const [id, module] of Object.entries(output.modules))
            if (module.renderedLength > 0) ids.add(id);
      }
    },
  };
  const { build } = await import('astro');
  await build({
    outDir: path.join(folder, 'site'),
    logLevel: 'error',
    vite: { plugins: [packages] },
  });
  return { modules: [...ids].filter(packageOf), outputs };
}

/** The Worker bundle's modules from packages, in wrangler's own metafile. */
async function workerModules(folder) {
  const assets = path.join(folder, 'assets');
  const metafile = path.join(folder, 'meta.json');
  await mkdir(assets);
  await promisify(execFile)(
    process.execPath,
    [
      path.resolve('node_modules/wrangler/bin/wrangler.js'),
      ...['deploy', '--dry-run', '--env', 'prod', '--assets', assets],
      ...['--outdir', path.join(folder, 'worker'), '--metafile', metafile],
    ],
    {
      env: {
        PATH: process.env.PATH,
        HOME: folder,
        CI: 'true',
        WRANGLER_HIDE_BANNER: 'true',
        WRANGLER_SEND_METRICS: 'false',
      },
    },
  );
  const { outputs } = JSON.parse(await readFile(metafile, 'utf8'));
  const modules = Object.values(outputs)
    .flatMap(({ inputs }) => Object.entries(inputs))
    .filter(([id, { bytesInOutput }]) => bytesInOutput > 0 && packageOf(id))
    .map(([id]) => path.resolve(id));
  const code = await readFile(path.join(folder, 'worker', 'worker.js'), 'utf8');
  return { modules, outputs: [['worker worker.js', code]] };
}

const sorted = (names) => [...new Set(names)].sort();

const IGNORED = '.bundled-packages.local';
await mkdir(IGNORED, { recursive: true });
const folder = await mkdtemp(path.resolve(IGNORED, 'run-'));
try {
  const [browser, worker] = await Promise.all([
    browserModules(folder),
    workerModules(folder),
  ]);
  const embedded = {};
  const unmapped = { browser: new Set(), worker: new Set() };
  const withoutSource = new Set();
  const copyrights = new Set();
  const attributions = new Set();
  for (const [bundle, { modules }] of Object.entries({ browser, worker }))
    for (const id of new Set(modules)) {
      const file = id.replace(/\?.*$/, '');
      if (!path.isAbsolute(file) || file.endsWith('.css')) continue;
      const owner = packageOf(file);
      const sources = [[owner, await readFile(file, 'utf8')]];
      if (existsSync(`${file}.map`)) {
        const map = JSON.parse(await readFile(`${file}.map`, 'utf8'));
        for (const [i, source] of map.sources.entries()) {
          const name = packageOf(source) ?? owner;
          if (name !== owner) {
            (embedded[owner] ??= new Set()).add(name);
            sources.push(...(await carriedSources(owner, name, source)));
          }
          const text = map.sourcesContent?.[i];
          if (text && !text.includes('source omitted'))
            sources.push([name, text]);
          else withoutSource.add(owner);
        }
      } else unmapped[bundle].add(owner);
      for (const [name, source] of sources)
        for (const [comment] of source.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g))
          for (const line of comment.split('\n')) {
            const text = line.replace(/^[\s/*]+|[\s/*]+$/g, '');
            const copyright = /\bcopyright (\(c\)|©|\d{4})[^)*]*/i.exec(text);
            if (copyright) copyrights.add(copyright[0].trim());
            // A longer line is minified code that only looks like a comment.
            if (text.length < 300 && ATTRIBUTION.test(text))
              attributions.add(`${name}: ${text}`);
          }
    }
  const outputs = [...browser.outputs, ...worker.outputs];
  console.log(
    JSON.stringify(
      {
        browser: sorted(browser.modules.map(packageOf)),
        worker: sorted(worker.modules.map(packageOf)),
        embedded: Object.fromEntries(
          Object.entries(embedded).map(([name, inside]) => [
            name,
            sorted(inside),
          ]),
        ),
        unmapped: {
          browser: sorted(unmapped.browser),
          worker: sorted(unmapped.worker),
        },
        withoutSource: sorted(withoutSource),
        copyrights: sorted(copyrights),
        attributions: sorted(attributions),
        snippets: Object.fromEntries(
          Object.entries(SNIPPETS).map(([name, pattern]) => [
            name,
            outputs
              .filter(([, code]) => pattern.test(code))
              .map(([file]) => file)
              .sort(),
          ]),
        ),
      },
      null,
      2,
    ),
  );
} finally {
  await rm(folder, { recursive: true });
}
