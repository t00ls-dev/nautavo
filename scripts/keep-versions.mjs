// The files of the versions replaced in the last 24 hours, for a tab still
// open on one of them (CONTRIBUTING.md, Publication). Deploy runs it on the
// two versions of a publication, as scripts/build-versions.mjs leaves them,
// after it checked that the site is the first one:
//   node scripts/keep-versions.mjs <origin> <commit live> <commit next> [tries]
// Each deployment has a record at /versions.json: the versions whose files it
// has, the one it serves first, when each other one was replaced, and the
// digest of every file. This reads that of the site live, takes from the site
// the files that neither version built has, checks each by its digest and
// size, and adds them, with a record of its own, to both:
//   .publish.local/previous/dist  the version live, with the files of the next
//   dist/                         the next one
// So nothing older is built again, and a rollback, which puts an older record
// back, needs no history. All in the record is public already: commits of a
// public repository, times of its deployments and names of the site's files.
// A site whose version live is of before this script may have no record, and
// starts one. Anything else unexpected (no answer, no record, a
// record that is not one, a file that is not as it was built) stops it before
// anything is written, with the site unchanged; it is asked again first, as it
// may pass, 6 times in all unless another number is given, 10 seconds apart.
// OVER, `true` when the maintainer allows this one publication (PUBLISH_OVER,
// scripts/live-version.mjs), leaves out what cannot be kept and goes on.
// WITHDRAWN, commits of 7 digits or more, are versions to keep no longer, as
// after a fault of security.
import { createHash } from 'node:crypto';
import {
  access,
  appendFile,
  readdir,
  readFile,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { setTimeout as wait } from 'node:timers/promises';
import { URL } from 'node:url';

const [origin, previous, next, tries = '6'] = process.argv.slice(2);
const COMMIT = /^[0-9a-f]{40}$/;
if (!origin || !COMMIT.test(previous) || !COMMIT.test(next))
  throw new Error('Name the site, the commit live and the next one.');
const over = process.env.OVER === 'true';
/** Shown on the run, in a workflow. */
const say = (kind, what) =>
  console.error(`::${kind}::${what.replace(/\s+/g, ' ')}`);
const warn = (what) => say('warning', what);
process.on('uncaughtException', ({ message }) => {
  say(
    'error',
    `Nothing was published: ${message.replace(/\.?$/, '.')} If it goes on, PUBLISH_OVER publishes once without what cannot be kept, and WITHDRAWN_VERSIONS stops keeping a version (CONTRIBUTING.md, Publication).`,
  );
  process.exit(1);
});
const withdrawn = (process.env.WITHDRAWN ?? '').split(/[\s,]+/).filter(Boolean);
if (!withdrawn.every((commit) => /^[0-9a-f]{7,40}$/.test(commit)))
  throw new Error('WITHDRAWN_VERSIONS must be commits, of 7 digits or more.');

/** How long a version replaced keeps its files, in milliseconds: 24 hours, and
 * the minutes the next one takes to go live after this. */
const PERIOD = (24 * 60 + 10) * 60_000;
/** The most a site has in /assets/, far under Cloudflare's 20,000 files. */
const MOST = { files: 2000, bytes: 150_000_000 };
const RECORD = 'versions.json';
const NOTICES = 'THIRD_PARTY_NOTICES.txt';
/** Named by its contents, and no page. */
const FILE = /^[\w.-]+-[\w-]{8}\.(?!html$)\w+$/;
/** Requests at once, as scripts/check-site.mjs makes them. */
const AT_ONCE = 4;
/** One that takes longer, in milliseconds, is a problem of the site. */
const WAIT = 20_000;
/** Between a try and the next, in milliseconds. */
const PAUSE = 10_000;
/** Nothing is asked again after this time, so Deploy ends within its own. */
const END = Date.now() + 3 * 60_000;

const describe = (contents) => ({
  sha256: createHash('sha256').update(contents).digest('hex'),
  bytes: contents.length,
});
const same = (a, b) => a.sha256 === b.sha256 && a.bytes === b.bytes;
const isDescription = (file) =>
  /^[0-9a-f]{64}$/.test(file?.sha256) &&
  Number.isSafeInteger(file.bytes) &&
  file.bytes >= 0;

/** Asks the site until `use` takes the answer, some times; `before` each. */
async function ask(address, use, before = () => {}) {
  for (let left = Number(tries); ; await wait(PAUSE)) {
    before();
    try {
      const answer = await fetch(new URL(address, origin), {
        redirect: 'manual',
        cache: 'no-store',
        signal: AbortSignal.timeout(WAIT),
      });
      return use(answer, Buffer.from(await answer.arrayBuffer()));
    } catch (error) {
      if (--left > 0 && Date.now() < END) continue;
      throw new Error(`${origin}/${address}: ${error.message}`, {
        cause: error,
      });
    }
  }
}

/** The files of `folder`'s /assets/, by name. */
async function filesIn(folder) {
  const files = new Map();
  for (const name of (await readdir(path.join(folder, 'assets'))).sort()) {
    if (!FILE.test(name)) throw new Error(`${folder}/assets/${name}?`);
    files.set(
      name,
      describe(await readFile(path.join(folder, 'assets', name))),
    );
  }
  return files;
}

/** What a record says, checked: it comes from the network. */
function readRecord(text) {
  const { versions, files, notices } = JSON.parse(text);
  const known = new Map(Object.entries(files));
  for (const [name, file] of known)
    if (!FILE.test(name) || !isDescription(file))
      throw new Error(
        `the record has no such file as ${JSON.stringify(name)}.`,
      );
  if (!isDescription(notices)) throw new Error('the record has no notices.');
  if (!Array.isArray(versions) || !versions.length)
    throw new Error('the record has no versions.');
  for (const { commit, replacedAt, files: names } of versions)
    if (
      !COMMIT.test(commit) ||
      (replacedAt !== null && !(Date.parse(replacedAt) > 0)) ||
      !Array.isArray(names) ||
      !names.every((name) => known.has(name))
    )
      throw new Error(`the record of ${JSON.stringify(commit)} is not whole.`);
  return { versions, files: known, notices };
}
/** Whether the version live has this script, and so a record. */
const recorded = await access(
  '.publish.local/previous/scripts/keep-versions.mjs',
).then(
  () => true,
  () => false,
);
/** The record of the version live; null for a site that has none yet. */
async function liveRecord() {
  /** What the last try had. */
  let none = false;
  try {
    return await ask(
      RECORD,
      (answer, body) => {
        // The Worker's answer for what is not there, never a page.
        none =
          answer.status === 404 &&
          !!answer.headers.get('content-type')?.startsWith('text/plain');
        if (answer.status !== 200) throw new Error(`${answer.status}.`);
        const record = readRecord(String(body));
        // A place the last deployment has yet to reach answers with an older one.
        const { commit } = record.versions[0];
        if (commit !== previous) throw new Error(`the record is of ${commit}.`);
        return record;
      },
      () => (none = false),
    );
  } catch (error) {
    if (recorded || !none) throw error;
    warn('The site has no record yet: this one starts it.');
    return null;
  }
}

/** Runs `use` on each of `all`, some at once. */
async function each(all, use) {
  const left = [...all];
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let one = left.pop(); one; one = left.pop()) await use(one);
    }),
  );
}

const NEXT = '.publish.local/next',
  LIVE = '.publish.local/live',
  SITES = { bridge: '.publish.local/previous/dist', next: 'dist' };
const [own, after] = await Promise.all([filesIn(LIVE), filesIn(NEXT)]);
/** Every file the two built have, which join-versions.mjs found to agree. */
const built = new Map([...own, ...after]);

const record = await liveRecord().catch((error) => {
  if (!over) throw error;
  warn(`No version before is kept: ${error.message}`);
  return null;
});
const now = Date.now();
const [served, ...others] = record?.versions ?? [];
// As it is live, when its build is another one, as after a change of a key.
if (served?.files.some((name) => !own.has(name))) others.unshift(served);
const isWithdrawn = ({ commit }) =>
  withdrawn.some((start) => commit.startsWith(start));
for (const start of withdrawn)
  if (!others.some(({ commit }) => commit.startsWith(start)))
    warn(`WITHDRAWN_VERSIONS: ${start} is not of a version kept.`);
let kept = others
  .map((version) => ({
    commit: version.commit,
    // One never replaced by a version that says so, as the next one of a
    // publication that stopped halfway or the one rolled back from: from now.
    replacedAt: Math.min(
      version.replacedAt ? Date.parse(version.replacedAt) : now,
      now,
    ),
    files: version.files,
  }))
  .filter(
    ({ commit, replacedAt, files }) =>
      // Of the two built, only as they were with another key.
      !(commit === previous && files.every((name) => own.has(name))) &&
      !(commit === next && files.every((name) => after.has(name))) &&
      now - replacedAt < PERIOD &&
      !isWithdrawn({ commit }),
  )
  .sort((a, b) => b.replacedAt - a.replacedAt);

/** Their files that neither version built has. */
const missing = () =>
  new Set(
    kept.flatMap(({ files }) => files.filter((name) => !built.has(name))),
  );
const bytesOf = (files) => files.reduce((sum, { bytes }) => sum + bytes, 0);
const fits = () => {
  const files = [
    ...built.values(),
    ...Array.from(missing(), (name) => record.files.get(name)),
  ];
  return files.length <= MOST.files && bytesOf(files) <= MOST.bytes;
};
// The one that ends first; never the version live nor the next one.
while (!fits()) {
  const last = kept.pop();
  if (!last) throw new Error('The two versions alone pass the limit.');
  warn(`${last.commit} passes the limit and is kept no longer.`);
}
/** Leaves out the versions that `whole` refuses, only when that is allowed. */
function keepOnly(whole, problem) {
  kept = kept.filter((version) => {
    if (whole(version)) return true;
    if (!over) throw new Error(`${version.commit} ${problem}`);
    warn(`${version.commit} ${problem} It is kept no longer.`);
    return false;
  });
}
keepOnly(
  ({ files }) =>
    files.every(
      (name) =>
        !built.has(name) || same(built.get(name), record.files.get(name)),
    ),
  'has a file of a name with other contents now.',
);

/** The contents of those files, as the site has them. */
const taken = new Map();
const lost = new Set();
/** Whether a version that lost no file has it. */
const wanted = (name) =>
  kept.some(
    ({ files }) => files.includes(name) && !files.some((one) => lost.has(one)),
  );
await each(missing(), async (name) => {
  if (!wanted(name)) return;
  try {
    await ask(`assets/${name}`, (answer, body) => {
      if (answer.status !== 200) throw new Error(`${answer.status}.`);
      if (!same(describe(body), record.files.get(name)))
        throw new Error('it is not as it was built.');
      taken.set(name, body);
    });
  } catch (error) {
    if (!over) throw error;
    lost.add(name);
    warn(error.message);
  }
});
keepOnly(
  ({ files }) => files.every((name) => built.has(name) || taken.has(name)),
  'has lost files.',
);
const carried = [...missing()].sort();

// The notices are the longest ones, which hold the code of all, as those of
// the two built are (scripts/join-versions.mjs).
let notices = await readFile(path.join(SITES.next, NOTICES));
if (carried.length)
  await ask(NOTICES, (answer, body) => {
    if (answer.status !== 200 || !same(describe(body), record.notices))
      throw new Error('they are not as they were published.');
    if (body.length > notices.length) notices = body;
  }).catch((error) => {
    if (!over) throw error;
    warn(error.message);
  });

const files = new Map([...built]);
for (const name of carried) files.set(name, record.files.get(name));
const before = kept.map(({ commit, replacedAt, files }) => ({
  commit,
  replacedAt: new Date(replacedAt).toISOString(),
  files,
}));
const version = (commit, files, replacedAt = null) => ({
  commit,
  replacedAt,
  files: [...files.keys()],
});
const records = {
  bridge: [version(previous, own), version(next, after), ...before],
  next: [
    version(next, after),
    version(previous, own, new Date(now).toISOString()),
    ...before,
  ],
};
for (const [site, versions] of Object.entries(records)) {
  for (const name of carried)
    await writeFile(path.join(SITES[site], 'assets', name), taken.get(name));
  await writeFile(path.join(SITES[site], NOTICES), notices);
  await writeFile(
    path.join(SITES[site], RECORD),
    `${JSON.stringify({
      versions,
      files: Object.fromEntries(
        [...files].sort(([a], [b]) => (a < b ? -1 : 1)),
      ),
      notices: describe(notices),
    })}\n`,
  );
}
const said = `Kept with the version live and the next one: ${kept.length} replaced in the last 24 hours, ${carried.length} more files (${files.size} in all, ${(bytesOf([...files.values()]) / 1e6).toFixed(1)} MB).`;
console.log(
  [said, ...before.map((one) => `${one.commit} since ${one.replacedAt}`)].join(
    '\n',
  ),
);
if (process.env.GITHUB_STEP_SUMMARY)
  await appendFile(process.env.GITHUB_STEP_SUMMARY, `${said}\n`);
