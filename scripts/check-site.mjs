// Whether a site serves a build, as it was built:
//   node scripts/check-site.mjs <origin> <folder> [tries]
// Deploy asks it of the version live, before publishing it again, and of each
// one it publishes (CONTRIBUTING.md, Publication). The home page and
// every other page come with their own bytes, in every language, and the
// headers of a page. Older builds redirect to Plan.
// Every hashed file comes with its own bytes,
// its type and kept by the browser; and one that does not exist must be an
// error that is no page. A site that is not so yet is asked again, 6 times in
// all unless another number is given, 10 seconds apart.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { setTimeout as wait } from 'node:timers/promises';
import { URL } from 'node:url';

const [origin, folder, tries = '6'] = process.argv.slice(2);
if (!origin || !folder) throw new Error('Name the site and the build.');
const TYPES = {
  js: 'text/javascript',
  mjs: 'text/javascript',
  css: 'text/css',
  svg: 'image/svg+xml',
  png: 'image/png',
  avif: 'image/avif',
  webp: 'image/webp',
};
/** Requests at once: it is a handful of files, asked for once. */
const AT_ONCE = 4;
/** One that takes longer, in milliseconds, is a problem of the site. */
const WAIT = 20_000;
/** Between a try and the next, in milliseconds. */
const PAUSE = 10_000;

const ask = async (address, headers) => {
  const answer = await fetch(new URL(address, origin), {
    redirect: 'manual',
    headers,
    signal: AbortSignal.timeout(WAIT),
  });
  return {
    status: answer.status,
    type: (answer.headers.get('content-type') ?? '').split(';')[0],
    cache: answer.headers.get('cache-control') ?? '',
    to: answer.headers.get('location') ?? '',
    body: Buffer.from(await answer.arrayBuffer()),
  };
};
const read = (file) => readFile(path.join(folder, file));
const names = await readdir(folder, { recursive: true });

/** A page, as it is in the file `name`. */
const page =
  (name) =>
  async ({ status, cache, body }) => {
    if (status !== 200) return status;
    if (!body.equals(await read(name))) return 'another page';
    return !cache.includes('no-transform') && `Cache-Control: ${cache}`;
  };
/** What to ask of the site: each answers what is wrong, or nothing. */
const checks = {
  '/': names.includes('index.html')
    ? page('index.html')
    : ({ status, to }) =>
        (status !== 302 || new URL(to, origin).pathname !== '/plan') &&
        `${status} ${to}`,
  '/assets/app-none-00000000.js': ({ status, type }) =>
    (status !== 404 || type !== 'text/plain') && `${status} ${type}`,
};
for (const name of names.filter((name) => name.startsWith('assets/')))
  checks[`/${name}`] = async ({ status, type, cache, body }) => {
    if (status !== 200) return status;
    if (!body.equals(await read(name))) return 'other contents';
    if (type !== TYPES[name.split('.').at(-1)]) return type;
    return !cache.includes('immutable') && `Cache-Control: ${cache}`;
  };
// An area with a page of its own has it at its name, as Plan
// (public/_redirects, config/pages.ts).
for (const name of names.filter((name) =>
  /^(areas\/)?(?!404|index)[\w-]+\.html$/.test(name),
))
  checks[`/${path.basename(name, '.html')}`] = page(name);
// One in another language, at the address that names it (src/language-pages.ts).
for (const name of names) {
  const [, language, own = ''] =
    /^languages\/([\w-]+)(?:\/([\w-]+))?\.html$/.exec(name) ?? [];
  if (language && language !== 'all')
    checks[`/${own}?lang=${language}`] = page(name);
}
/** The page with every text, for who asks for it from a script without saying
 * in which: of each check, its headers. */
const headers = {};
for (const name of names.filter((name) =>
  /^languages\/all\/.*\.html$/.test(name),
)) {
  const address = `/${path.basename(name, '.html')}?`;
  checks[address] = page(name);
  headers[address] = { 'Sec-Fetch-Dest': 'empty' };
}

/** What the site does not serve as it should, by address. */
async function problems() {
  const found = [];
  const left = Object.entries(checks);
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let next = left.pop(); next; next = left.pop()) {
        const [address, check] = next;
        const problem = await ask(address, headers[address])
          .then(check)
          .catch(String);
        if (problem) found.push(`${address}: ${problem}`);
      }
    }),
  );
  return found.sort();
}

for (let left = Number(tries); ; await wait(PAUSE)) {
  const found = await problems();
  if (!found.length) break;
  console.error(found.join('\n'));
  if (--left <= 0)
    throw new Error(`${origin} does not serve what was built in ${folder}.`);
}
console.log(
  `${origin} serves ${folder}: ${Object.keys(checks).length} addresses.`,
);
