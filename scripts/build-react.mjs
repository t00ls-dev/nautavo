// The build of the React app (react/):
//   npm run build                   the site, as it is published, in dist/
//   npm run build:react [folder]    a build to test
// It writes the whole site to an ignored *.local/ folder (by default
// .react-build.local/site), all of it made by Astro (react/astro.config.ts):
// the app's pages at /plan, /saved, /settings and /account, and the pages of
// text and the 404 from the same sources as the current build, which this
// neither runs nor changes.
//
// With --trial it is the copy a person tries (docs/TESTING.md): made-up saved
// routes, search, routing and weather, a storage of its own, no account, no
// analytics, never indexed, ready for Cloudflare Access in front of it.
// With --tested it is a build for the browser specs (tests/react.config.ts):
// --accounts has My account and --development is as the preview's own.
//
// With --publish it is the site's own, `npm run build`, in dist/ unless
// another folder is named, for the Wrangler profile CLOUDFLARE_ENV names or
// else prod's (vite.config.ts). No other is ever published: only this one
// writes dist/, and only its _headers name the profile without which
// scripts/worker-config.mjs makes no configuration to publish with.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    trial: { type: 'boolean', default: false },
    tested: { type: 'boolean', default: false },
    accounts: { type: 'boolean', default: false },
    development: { type: 'boolean', default: false },
    publish: { type: 'boolean', default: false },
  },
});
const { trial, tested, accounts, development, publish } = values;
if (trial && (tested || accounts || development))
  throw new Error('The trial is a build of its own, not the one tested.');
if (publish && (trial || tested || accounts || development))
  throw new Error("The site's own build is no other.");
const out = positionals[0] ?? (publish ? 'dist' : '.react-build.local/site');
const [root] = path.relative('.', out).split(path.sep);
if (!root.endsWith('.local') && !(publish && out === 'dist'))
  throw new Error(
    `This build goes to an ignored *.local/ folder, not to ${out}.`,
  );
if (process.env.CLOUDFLARE_ENV && !publish)
  throw new Error(
    'The options say what it is built for: unset CLOUDFLARE_ENV.',
  );

const entry = path.resolve(
  out === 'dist' ? '.react-build.local/dist-entry' : `${out}-entry`,
);
/** Which files each page loads (react/astro.config.ts). */
const FILES = 'page-files.json';
const inSite = (file) => path.join(out, file);
const run = (tool, args, env = {}) =>
  execFileSync('npx', [tool, ...args], {
    stdio: 'inherit',
    env: {
      ...process.env,
      // Without these keys a build has neither analytics nor accounts.
      ...(trial && {
        VITE_PUBLIC_POSTHOG_KEY: '',
        VITE_PUBLIC_TURNSTILE_SITE_KEY: '',
      }),
      // Cloudflare's test widget, which always passes (playwright.config.ts),
      // so My account is there.
      ...(accounts && {
        VITE_PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
      }),
      // The preview's own mode (src/dev-mode.ts), which its profile chooses.
      ...(development && { CLOUDFLARE_ENV: 'preview' }),
      // For the specs to see that mode leave it out (dev-mode.spec.ts).
      ...(development &&
        tested && { VITE_PUBLIC_POSTHOG_KEY: 'phc_never_in_development' }),
      ASTRO_TELEMETRY_DISABLED: '1',
      ...env,
    },
  });
const rewrite = async (file, change) =>
  writeFile(inSite(file), change(await readFile(inSite(file), 'utf8')));

for (const folder of [out, entry])
  await rm(folder, { recursive: true, force: true });
const mode = {
  REACT_TRIAL: trial ? 'on' : '',
  REACT_TESTED: tested ? 'on' : '',
  // The build at the address of the current app's development server.
  REACT_READABLE: tested && accounts && !development ? 'on' : '',
};
/** Makes one of react/html/, classic scripts: Astro makes only modules. */
const pageScript = async (name) => {
  const made = `${entry}-${name}`;
  run('vite', ['build', '--config', 'react/scripts.config.ts'], {
    REACT_ENTRY: made,
    REACT_SCRIPT: name,
    ...mode,
  });
  await cp(path.join(made, 'assets'), inSite('assets'), { recursive: true });
  const [script] = await readdir(path.join(made, 'assets'));
  return `/assets/${script}`;
};
const first = await pageScript('first');
run('astro', ['build', '--config', 'react/astro.config.ts'], {
  REACT_ENTRY: entry,
  REACT_FIRST: first,
  ...mode,
});

// All but what is made of the rest below.
const AREAS = ['saved', 'settings', 'account'];
const APART = 'areas';
const parts = [FILES, ...AREAS.map((area) => `${area}.html`)];
await cp(entry, out, {
  recursive: true,
  filter: (file) => !parts.includes(path.relative(entry, file)),
});

/** Keeps a file named by its contents: its address, less the extension. */
const keep = async (name, extension, contents) => {
  const hash = createHash('sha256').update(contents).digest('hex');
  const file = `assets/${name}-${hash.slice(0, 8)}`;
  await writeFile(inSite(`${file}.${extension}`), contents);
  return `/${file}`;
};
const files = JSON.parse(await readFile(path.join(entry, FILES), 'utf8'));
const [app, ...imported] = files.app;
/** The app's large files, in the order they end (react/html/first.ts). */
const own = ['start', 'core', 'library'].map((name) =>
  imported.find((file) => file.startsWith(`assets/react-${name}-`)),
);
const addresses = (names) => names.map((name) => `/${name}`).join(' ');
/**
 * A page Astro made, with what makes it load sooner: the app's files named
 * together, not found one inside the other, those of what follows it, for
 * react/html/first.ts to ask for in time, and the words in Portuguese in a
 * file of their own, which is sent compressed, as the pages are not
 * (`no-transform`, public/_headers), and only to who reads them.
 */
const finished = async (area) => {
  const html = await readFile(path.join(entry, `${area}.html`), 'utf8');
  const words = /<template id="words-pt".*?<\/template>/s.exec(html)?.[0];
  const scripts = html.split(`<script src="${first}">`);
  if (!words || !html.includes(`src="/${app}"`) || scripts.length !== 3)
    throw new Error(`The page of ${area} is not as react/html/ made it.`);
  const file = await keep(
    'react-words',
    'js',
    `document.head.insertAdjacentHTML('beforeend',${JSON.stringify(words)})`,
  );
  // A page that opens on another area shows what those have.
  const needed = [...imported, ...(area === 'plan' ? [] : files.next)];
  const imports = needed.map(
    // After the stylesheet and the first text, which they would hold back.
    (name) => `<link rel="modulepreload" href="/${name}" fetchpriority="low">`,
  );
  const [head, body, end] = scripts;
  return [
    head,
    `<script src="${first}" data-words="${file}.js" data-dictionary="${addresses(files.dictionary)}">`,
    body.replace(words, () => imports.join('')),
    `<script src="${first}" data-dictionary="${addresses(files.dictionary)}" data-app="${addresses(own)}" data-next="${addresses(files.next)}" data-navigation="${addresses(files.navigation)}" data-soon="${addresses(files.soon)}" data-map="${addresses(files.map)}" data-later="${addresses(files.later)}">`,
    end,
  ].join('');
};
// Only /plan is a page's own name, as in the current build, so /saved.html is
// still an address of nothing. The others are in a folder that only _redirects
// names, and not in /assets/, whose files are kept without being asked for
// again: no page may be.
await mkdir(inSite(APART));
for (const area of AREAS)
  await writeFile(inSite(`${APART}/${area}.html`), await finished(area));
await writeFile(inSite('plan.html'), await finished('plan'));
// The files of a page of text named together too, as the current build does.
for (const page of (await readdir(out)).filter((file) =>
  /\.html$/.test(file),
)) {
  const [script, ...imports] =
    page === '404.html' ? files.notFound : files.help;
  if (page !== 'plan.html')
    await rewrite(page, (html) =>
      html.replace(
        `<script type="module" src="/${script}"></script>`,
        (tag) =>
          tag +
          imports
            .map((name) => `<link rel="modulepreload" href="/${name}">`)
            .join(''),
      ),
    );
}
await rewrite('_redirects', (rules) =>
  rules.replace(/^\/(\w+) \/plan 200$/gm, (_, area) => {
    if (!AREAS.includes(area))
      throw new Error(`/${area} has no page of its own.`);
    return `/${area} /${APART}/${area} 200`;
  }),
);

/** The trial's services are made up in the page (react/app/simulation.ts): its
 * policy lets it connect to itself and to the map's files, and nothing else. */
const withMapOnly = (headers) =>
  headers.replace(/connect-src [^;]*/g, (sources) => {
    const kept = sources
      .split(' ')
      .filter((source) =>
        /^(connect-src|'self'|https:\/\/(tiles\.openfreemap\.org|tiles\.maps\.eox\.at|s3\.amazonaws\.com\/elevation-tiles-prod\/))$/.test(
          source,
        ),
      );
    if (kept.length !== 5)
      throw new Error('_headers no longer has the addresses of the map.');
    return kept.join(' ');
  });
await rewrite('_headers', (headers) => {
  const [profile, ...rules] = headers.split('\n');
  if (!profile.startsWith('# Built for the Wrangler profile: '))
    throw new Error(
      '_headers no longer starts with the profile it is made for.',
    );
  const page = rules[rules.indexOf('/plan') + 1];
  if (!page.includes('no-transform'))
    throw new Error("_headers no longer has /plan's own rule.");
  const kept = [
    publish ? profile : '# The React app: not to be published.',
    ...rules.toSpliced(
      rules.indexOf('/plan'),
      0,
      `/${APART}/*`,
      page,
      '  X-Robots-Tag: noindex',
    ),
  ];
  if (!trial) return kept.join('\n');
  const all = kept.indexOf('/*');
  if (all < 0) throw new Error('_headers no longer has rules for every file.');
  return withMapOnly(
    kept.toSpliced(all + 1, 0, '  X-Robots-Tag: noindex').join('\n'),
  );
});
if (trial) {
  // What its server says of where a visitor is, as the preview's: nothing.
  await writeFile(`${out}-cf.json`, '{}');
  for (const file of await readdir(out, { recursive: true }))
    // As a build behind Cloudflare Access does (`withCookies`, src/dev-mode.ts).
    if (file.endsWith('.html'))
      await rewrite(file, (html) =>
        html.replace(
          '<link rel="manifest"',
          '<link rel="manifest" crossorigin="use-credentials"',
        ),
      );
}
