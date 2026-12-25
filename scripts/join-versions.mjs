// One site of two versions: the pages of one and the hashed files of both, so
// a page that either gave finds its files whichever is live, as one takes the
// other's place and back (CONTRIBUTING.md, Publication). Deploy runs it with
// two finished builds of the same Wrangler profile:
//   node scripts/join-versions.mjs <served> <carried> [folder]
// It writes the first whole to the folder (by default dist/), and of the
// second only what is missing in /assets/, whose names are of their contents.
// Nothing else of the second goes along: a page, _redirects, _headers, the
// manifest and sw.js are the served version's alone. The third-party notices
// are the longer ones, which hold the code of both.
// It stops at a name with two contents, a file that is not named by its
// contents and a page among them.
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const [served, carried, out = 'dist'] = process.argv.slice(2);
if (!served || !carried)
  throw new Error('Name the version to serve and the one to carry.');
const NOTICES = 'THIRD_PARTY_NOTICES.txt';
const read = (folder, file) => readFile(path.join(folder, file));

/** The files of `folder`'s /assets/, by name. */
async function assetsOf(folder) {
  const files = new Map();
  for (const name of await readdir(path.join(folder, 'assets'))) {
    if (!/-[\w-]{8}\.\w+$/.test(name) || name.endsWith('.html'))
      throw new Error(`${folder}/assets/${name} is not a file to carry.`);
    files.set(name, await read(folder, path.join('assets', name)));
  }
  return files;
}
const [own, others] = await Promise.all([assetsOf(served), assetsOf(carried)]);
const missing = [...others].filter(([name]) => !own.has(name));
for (const [name, contents] of others)
  if (own.has(name) && !own.get(name).equals(contents))
    throw new Error(`/assets/${name} has two contents.`);

const headers = [served, carried].map(async (folder) =>
  String(await read(folder, '_headers')),
);
const [profile, other] = (await Promise.all(headers)).map(
  (text) => text.split('\n')[0],
);
if (profile !== other || !/^# Built for the Wrangler profile: /.test(profile))
  throw new Error('The two versions are not of one Wrangler profile.');

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(served, out, { recursive: true });
for (const [name, contents] of missing)
  await writeFile(path.join(out, 'assets', name), contents);
const notices = await Promise.all(
  [served, carried].map((folder) => read(folder, NOTICES)),
);
await writeFile(
  path.join(out, NOTICES),
  notices.reduce((a, b) => (b.length > a.length ? b : a)),
);
console.log(
  `Wrote ${out}: the pages of ${served}, its ${own.size} files and ${missing.length} of ${carried}.`,
);
