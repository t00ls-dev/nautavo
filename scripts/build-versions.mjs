// The two versions of a publication (CONTRIBUTING.md, Publication), for Deploy
// and for the rehearsal of it in CI (`npm run test:publish`):
//   node scripts/build-versions.mjs <commit live>
// It builds the commit live in a checkout of its own and the one checked out
// here, each with its own packages and `npm run build`, and gives each the
// hashed files of both (scripts/join-versions.mjs):
//   .publish.local/previous  the checkout of the commit live, whose dist/ is
//                            its site with the files of the next one too
//   dist/                    the site of this commit with the files of both
//   .publish.local/live      the site of the commit live, as it was built
// Both take the same build keys from the environment.
import { execFileSync } from 'node:child_process';
import { cp, rename, rm } from 'node:fs/promises';
import process from 'node:process';

const commit = process.argv[2];
if (!commit) throw new Error('Name the commit live.');
const PREVIOUS = '.publish.local/previous';
const LIVE = '.publish.local/live';
const NEXT = '.publish.local/next';
const run = (cwd, tool, ...args) =>
  execFileSync(tool, args, { cwd, stdio: 'inherit' });
const join = (served, carried, out) =>
  run('.', process.execPath, 'scripts/join-versions.mjs', served, carried, out);

for (const folder of [PREVIOUS, LIVE, NEXT])
  await rm(folder, { recursive: true, force: true });
// `--force`: over the record of one made here before.
run('.', 'git', 'worktree', 'add', '--force', '--detach', PREVIOUS, commit);
run(PREVIOUS, 'npm', 'ci');
run(PREVIOUS, 'npm', 'run', 'build');
run('.', 'npm', 'run', 'build');
await cp(`${PREVIOUS}/dist`, LIVE, { recursive: true });
await rename('dist', NEXT);
join(LIVE, NEXT, `${PREVIOUS}/dist`);
join(NEXT, LIVE, 'dist');
