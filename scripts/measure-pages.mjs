// Weight, timings and interface code of one or more builds, compared with the
// first (docs/TESTING.md). Opt-in, like the Lighthouse audit: it runs nothing
// against a real service, since tests/pages.measure.ts mocks them all.
//   node scripts/measure-pages.mjs [--public] [ref ...]
// Each ref is a Git commit, built in its own worktree with its own `npm ci`,
// the folder of another checkout, or `.` for the working tree as it is (the
// default). With two or more, the first is the base the others are compared
// with. With --public it only opens the public pages directly
// (tests/public-pages.measure.ts), the builds in turns, served compressed and
// cached as the published site does, and fails when one of them downloads more
// JavaScript than in the first build.
//   MEASURE_RUNS  runs of each timing; the report keeps the median (default 5)
// Writes everything to the ignored .measure.local/ folder.
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import fs from 'node:fs/promises';
import { createServer } from 'node:http';
import { basename, join, relative, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const OUT = resolve('.measure.local');
const PORT = 4177;
const PUBLIC = process.argv.includes('--public');
const refs = process.argv.slice(2).filter((arg) => arg !== '--public');
if (!refs.length) refs.push('.');

const run = (command, args, options = {}) =>
  execFileSync(command, args, { stdio: 'inherit', ...options });
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

/** The folder a ref is built in and its label in the report. */
async function prepare(ref) {
  if (ref === '.') {
    const dirty = git('status', '--porcelain') ? '+changes' : '';
    return {
      label: `${git('rev-parse', '--short', 'HEAD')}${dirty}`,
      root: process.cwd(),
    };
  }
  const folder = existsSync(join(ref, 'package.json'));
  const sha = folder ? '' : git('rev-parse', '--verify', `${ref}^{commit}`);
  const label = folder ? basename(resolve(ref)) : sha.slice(0, 7);
  const root = folder ? resolve(ref) : join(OUT, 'trees', label);
  if (!existsSync(root)) {
    await fs.mkdir(join(OUT, 'trees'), { recursive: true });
    run('git', ['worktree', 'add', '--detach', root, sha]);
  }
  if (!existsSync(join(root, 'node_modules')))
    run('npm', ['ci', '--no-audit', '--no-fund'], { cwd: root });
  return { label, root };
}

/** Lines of each file under `dir` with `extensions`, keyed by path. */
function sources(root, dir, extensions) {
  const found = {};
  const walk = (folder) => {
    if (!existsSync(folder)) return;
    for (const name of readdirSync(folder)) {
      const path = join(folder, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (extensions.some((extension) => name.endsWith(extension)))
        found[relative(root, path)] = readFileSync(path, 'utf8');
    }
  };
  walk(join(root, dir));
  return found;
}
const lines = (text) => text.split('\n').length;

/** The imperative DOM calls the migration replaces (issue #534). */
const DOM_CALLS = {
  createElement: /\bcreateElement(NS)?\(/g,
  replaceChildren: /\.replaceChildren\(/g,
  byId: /(\$|byId|optionalById)(<[^>]*>)?\(/g,
  querySelector: /\.querySelector(All)?(<[^>]*>)?\(/g,
  'hidden =': /\.hidden = /g,
  classList: /\.classList\./g,
  'textContent =': /\.textContent = /g,
  setAttribute: /\.setAttribute\(/g,
  addEventListener: /\.addEventListener\(/g,
  MutationObserver: /new MutationObserver\(/g,
};
/** A module that works on the page's elements. */
const TOUCHES_DOM =
  /\bdocument\.|\bbyId\b|\$\(|\$<|createElement|optionalById|querySelector/;

function codeMetrics(root) {
  const ts = sources(root, 'src', ['.ts']);
  const vue = sources(root, 'src', ['.vue']);
  const css = sources(root, 'src', ['.css']);
  const domModules = Object.entries(ts).filter(([, text]) =>
    TOUCHES_DOM.test(text),
  );
  const calls = Object.fromEntries(
    Object.entries(DOM_CALLS).map(([name, pattern]) => [
      name,
      Object.values(ts).reduce(
        (sum, text) => sum + (text.match(pattern)?.length ?? 0),
        0,
      ),
    ]),
  );
  const pages = readdirSync(root).filter((name) => name.endsWith('.html'));
  const body = (html) =>
    lines(/<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '');
  return {
    'TypeScript modules touching the DOM': domModules.length,
    'lines in them': domModules.reduce((sum, [, text]) => sum + lines(text), 0),
    'src/main.ts lines': ts['src/main.ts'] ? lines(ts['src/main.ts']) : 0,
    'Vue components': Object.keys(vue).length,
    'Vue component lines': Object.values(vue).reduce(
      (sum, text) => sum + lines(text),
      0,
    ),
    'HTML body lines (all entries)': pages.reduce(
      (sum, name) => sum + body(readFileSync(join(root, name), 'utf8')),
      0,
    ),
    'plan.html body lines': body(readFileSync(join(root, 'plan.html'), 'utf8')),
    'global CSS lines': Object.values(css).reduce(
      (sum, text) => sum + lines(text),
      0,
    ),
    ...Object.fromEntries(
      Object.entries(calls).map(([name, count]) => [`calls: ${name}`, count]),
    ),
  };
}

/** Each built chunk's size, raw and compressed. */
function chunks(dist) {
  const assets = join(dist, 'assets');
  return readdirSync(assets)
    .filter((name) => /\.(js|css)$/.test(name))
    .map((name) => {
      const body = readFileSync(join(assets, name));
      return {
        name: name.replace(/-[\w-]{8}(\.\w+)$/, '$1'),
        raw: body.length,
        gzip: gzipSync(body).length,
        brotli: brotliCompressSync(body).length,
      };
    })
    .sort((a, b) => b.gzip - a.gzip);
}

/** Builds a ref as the site is, with Cloudflare's always-passing Turnstile key
 * so My account is in it, as in the browser tests. */
async function build(ref) {
  const { label, root } = await prepare(ref);
  const folder = join(OUT, label);
  const dist = join(folder, 'dist');
  await fs.mkdir(folder, { recursive: true });
  const env = {
    ...process.env,
    VITE_PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
  };
  run('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir'], {
    cwd: root,
    env,
  });
  return { ref, label, root, folder, dist, env };
}

/** Serves a build with `vite preview`; `stop` ends it. */
async function serve({ root, dist, env }, port) {
  const server = spawn(
    'npx',
    [
      ...['vite', 'preview', '--outDir', dist, '--host', '127.0.0.1'],
      ...['--port', String(port), '--strictPort', '--bypass-lock'],
    ],
    { cwd: root, env, stdio: 'ignore', detached: true },
  );
  const stop = () => process.kill(-server.pid);
  const url = `http://127.0.0.1:${port}/`;
  for (let attempt = 0; ; attempt++) {
    try {
      if ((await fetch(url + 'plan')).ok) return { url, stop };
    } catch {
      // Not listening yet.
    }
    if (attempt > 60) {
      stop();
      throw new Error('The preview server did not start.');
    }
    await wait(500);
  }
}

/**
 * A build as the published site sends it: what `vite preview` answers, with
 * the text files compressed with brotli and /assets/ cached as public/_headers
 * says. Each answer is made once, so its cost is in no timing.
 */
async function servePublished(built, port) {
  const preview = await serve(built, port + 100);
  const [, cacheControl] = /^\/assets\/\*\n\s+Cache-Control: (.+)$/m.exec(
    readFileSync(join(built.dist, '_headers'), 'utf8'),
  );
  const answers = new Map();
  const answer = async (path) => {
    const response = await fetch(preview.url + path.slice(1), {
      redirect: 'manual',
    });
    const headers = Object.fromEntries(response.headers);
    for (const name of ['content-length', 'transfer-encoding', 'connection'])
      delete headers[name];
    let body = Buffer.from(await response.arrayBuffer());
    if (/^text\/|javascript|json|svg/.test(headers['content-type'] ?? '')) {
      body = brotliCompressSync(body);
      headers['content-encoding'] = 'br';
    }
    if (path.startsWith('/assets/') && response.ok)
      headers['cache-control'] = cacheControl;
    headers['content-length'] = String(body.length);
    return { status: response.status, headers, body };
  };
  const server = createServer(async (request, response) => {
    try {
      if (!answers.has(request.url))
        answers.set(request.url, answer(request.url));
      const { status, headers, body } = await answers.get(request.url);
      response.writeHead(status, headers).end(body);
    } catch (error) {
      response.writeHead(502).end(String(error));
    }
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return {
    url: `http://127.0.0.1:${port}/`,
    stop: () => {
      server.close();
      preview.stop();
    },
  };
}

/** Runs one measurement spec and reads the report it writes; the servers
 * above answer from this process meanwhile. */
async function playwright(spec, report, env) {
  const child = spawn(
    'npx',
    ['playwright', 'test', '-c', 'playwright.measure.config.ts', spec],
    { stdio: 'inherit', env: { ...process.env, ...env, MEASURE_OUT: report } },
  );
  const [code] = await once(child, 'exit');
  if (code !== 0) throw new Error(`${spec} failed.`);
  return JSON.parse(await fs.readFile(report, 'utf8'));
}

async function measure(ref) {
  const built = await build(ref);
  const { label, root, folder, dist } = built;
  const server = await serve(built, PORT);
  try {
    const result = {
      label,
      ref,
      measured: new Date().toISOString(),
      code: codeMetrics(root),
      chunks: chunks(dist),
      ...(await playwright('/pages.measure.ts', join(folder, 'pages.json'), {
        MEASURE_URL: server.url,
      })),
    };
    await fs.writeFile(
      join(folder, 'report.json'),
      JSON.stringify(result, null, 2),
    );
    return result;
  } finally {
    server.stop();
  }
}

const KB = (bytes) => (bytes / 1024).toFixed(1);
/** Totals of a page's resources: all, before load, and after. */
function totals(page, key) {
  const sum = (filter) =>
    page.resources.filter(filter).reduce((total, r) => total + r[key], 0);
  return {
    html: sum((r) => r.kind === 'html'),
    css: sum((r) => r.kind === 'css'),
    jsBeforeLoad: sum((r) => r.kind === 'js' && r.beforeLoad),
    jsLater: sum((r) => r.kind === 'js' && !r.beforeLoad),
    images: sum((r) => r.kind === 'image'),
    all: sum(() => true),
  };
}

function summary(results) {
  const [base] = results;
  const out = [`# Measurement (${results.map((r) => r.label).join(' vs ')})`];
  const cols = results.map((r) => r.label);
  const delta = (value, first) =>
    results.length > 1 && value !== first
      ? ` (${value > first ? '+' : ''}${typeof value === 'number' && !Number.isInteger(value) ? (value - first).toFixed(1) : value - first})`
      : '';
  const row = (cells) => `| ${cells.join(' | ')} |`;
  const table = (title, header, rows) => {
    out.push('', `## ${title}`, '', row(header), row(header.map(() => '---')));
    for (const cells of rows) out.push(row(cells));
  };
  table(
    'Interface code',
    ['Measure', ...cols],
    Object.keys(base.code).map((name) => [
      name,
      ...results.map(
        (r) => `${r.code[name]}${delta(r.code[name], base.code[name])}`,
      ),
    ]),
  );
  table(
    'Bytes per page, brotli KB (cold cache): HTML, CSS, JS before load, JS later, images, all',
    ['Page', ...cols],
    base.pages.map((page) => [
      `${page.name} (${page.status})`,
      ...results.map((r) => {
        const own = r.pages.find((p) => p.name === page.name);
        if (!own) return 'n/a';
        const t = totals(own, 'brotli');
        return [t.html, t.css, t.jsBeforeLoad, t.jsLater, t.images, t.all]
          .map(KB)
          .join(' / ');
      }),
    ]),
  );
  table(
    'Same, gzip KB',
    ['Page', ...cols],
    base.pages.map((page) => [
      page.name,
      ...results.map((r) => {
        const own = r.pages.find((p) => p.name === page.name);
        if (!own) return 'n/a';
        const t = totals(own, 'gzip');
        return [t.html, t.css, t.jsBeforeLoad, t.jsLater, t.images, t.all]
          .map(KB)
          .join(' / ');
      }),
    ]),
  );
  const refused = results.flatMap((r) =>
    r.pages
      .filter((p) => p.refused.length)
      .map((p) => `${r.label} ${p.name}: ${p.refused.join(', ')}`),
  );
  if (refused.length)
    out.push(
      '',
      'Refused outside the site:',
      ...refused.map((line) => `- ${line}`),
    );
  table(
    `Timings, median ms of ${base.runs} runs, CPU ${base.cpuSlowdown}x slower`,
    ['Timing', ...cols],
    Object.keys(base.timings).map((name) => [
      name,
      ...results.map(
        (r) =>
          `${r.timings[name] ?? 'n/a'}${delta(r.timings[name], base.timings[name])}`,
      ),
    ]),
  );
  table(
    'Chunks, KB raw / gzip / brotli',
    ['Chunk', ...cols],
    base.chunks.map((chunk) => [
      chunk.name,
      ...results.map((r) => {
        const own = r.chunks.find((c) => c.name === chunk.name);
        return own
          ? [own.raw, own.gzip, own.brotli].map(KB).join(' / ')
          : 'none';
      }),
    ]),
  );
  const added = results
    .slice(1)
    .flatMap((r) =>
      r.chunks
        .filter((c) => !base.chunks.some((b) => b.name === c.name))
        .map(
          (c) =>
            `${r.label}: ${c.name} ${[c.raw, c.gzip, c.brotli].map(KB).join(' / ')}`,
        ),
    );
  if (added.length)
    out.push('', 'New chunks:', ...added.map((line) => `- ${line}`));
  return out.join('\n') + '\n';
}

/** The public pages of every build, opened in turns. */
async function measurePublic() {
  const servers = [];
  try {
    for (const ref of refs) {
      const built = await build(ref);
      const server = await servePublished(built, PORT + servers.length);
      servers.push({ label: built.label, ...server });
    }
    return publicSummary(
      await playwright('/public-pages.measure.ts', join(OUT, 'public.json'), {
        MEASURE_BUILDS: JSON.stringify(
          servers.map(({ label, url }) => ({ label, url })),
        ),
      }),
    );
  } finally {
    for (const { stop } of servers) stop();
  }
}

/** The report of the public pages, and those over the first build's
 * JavaScript, which no public page may exceed (docs/ARCHITECTURE.md). */
function publicSummary(report) {
  const { browser, runs, cpuSlowdown, builds, downloaded, cases } = report;
  const row = (cells) => `| ${cells.join(' | ')} |`;
  const [base, ...others] = builds;
  const over = [];
  const out = [
    `# Public pages opened directly (${builds.join(' vs ')})`,
    '',
    'JavaScript downloaded from a cold cache, in bytes (brotli):',
    '',
    row(['Page', ...builds]),
    row(['---', ...builds.map(() => '---')]),
  ];
  for (const [page, bytes] of Object.entries(downloaded)) {
    const more = (label) => bytes[label] - bytes[base];
    for (const label of others)
      if (more(label) > 0) over.push(`${label} ${page}: +${more(label)}`);
    out.push(
      row([
        page,
        bytes[base],
        ...others.map(
          (label) =>
            `${bytes[label]} (${more(label) > 0 ? '+' : ''}${more(label)})`,
        ),
      ]),
    );
  }
  if (others.length)
    out.push(
      '',
      over.length
        ? `Over the first build: ${over.join(', ')}`
        : 'No page downloads more than in the first build.',
    );
  out.push(
    '',
    `Chrome ${browser}, 390x844, CPU ${cpuSlowdown}x slower, median of ${runs} runs. Each cell: JavaScript over the network in KB (brotli, scripts from the cache / asked for); HTML KB; first paint, page in its language and control usable in ms (the last with its lowest and highest run).`,
    '',
    row(['Case', ...builds]),
    row(['---', ...builds.map(() => '---')]),
  );
  for (const [name, measured] of Object.entries(cases))
    out.push(
      row([
        name,
        ...builds.map((label) => {
          const m = measured[label];
          return `JS ${KB(m.js)} (${m.cached}/${m.scripts}); HTML ${KB(m.html)}; ${m.paint} / ${m.language} / **${m.usable}** (${m.usableRange.join('-')})`;
        }),
      ]),
    );
  return { text: out.join('\n') + '\n', over };
}

await fs.mkdir(OUT, { recursive: true });
let text;
if (PUBLIC) {
  const { text: report, over } = await measurePublic();
  text = report;
  if (over.length) process.exitCode = 1;
} else {
  const results = [];
  for (const ref of refs) results.push(await measure(ref));
  text = summary(results);
}
await fs.writeFile(join(OUT, PUBLIC ? 'public.md' : 'summary.md'), text);
process.stdout.write(text);
