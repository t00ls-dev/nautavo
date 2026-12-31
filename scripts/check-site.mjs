// Whether a site serves a build, as it was built:
//   node scripts/check-site.mjs <origin> <folder> [tries]
// Deploy asks it of the version live, before publishing it again, and of each
// one it publishes (CONTRIBUTING.md, Publication). The home page and
// every other page come with their own bytes. Older builds redirect to Plan.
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

const ask = async (address) => {
  const answer = await fetch(new URL(address, origin), {
    redirect: 'manual',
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

/** What to ask of the site: each answers what is wrong, or nothing. */
const checks = {
  '/': async ({ status, to, body }) => {
    if (!names.includes('index.html'))
      return (
        (status !== 302 || new URL(to, origin).pathname !== '/plan') &&
        `${status} ${to}`
      );
    if (status !== 200) return status;
    return !body.equals(await read('index.html')) && 'another page';
  },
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
  checks[`/${path.basename(name, '.html')}`] = async ({ status, body }) => {
    if (status !== 200) return status;
    return !body.equals(await read(name)) && 'another page';
  };

/** What the site does not serve as it should, by address. */
async function problems() {
  const found = [];
  const left = Object.entries(checks);
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let next = left.pop(); next; next = left.pop()) {
        const [address, check] = next;
        const problem = await ask(address).then(check).catch(String);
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
