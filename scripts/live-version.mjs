// Which commit is live, for Deploy to publish another after it, and whether it
// may (CONTRIBUTING.md, Publication):
//   node scripts/live-version.mjs <commit to publish> [commit expected live]
// Cloudflare tells the version that answers now and those published, each
// tagged with its commit by Deploy itself. It stops, with the site unchanged:
// - After a rollback, when a version made after the one live was live before
//   it. Any run would put back what was taken out: one of before the rollback
//   run again, or of another change merged after it.
// - When the version live has no commit, or one the commit to publish does not
//   come after, so nothing published by other means is undone.
// PUBLISH_OVER, a variable of Deploy's environment, allows one version to be
// published over whatever this and the check of its files say: the ID of the
// version live. The next one has another ID, so it allows that once.
// It reads Cloudflare with Wrangler, whose answers also name who published:
// nothing of them but IDs and commits is printed. In a workflow it writes the
// outputs `publish`, `previous` (the commit live) and `over`.
import { execFile } from 'node:child_process';
import { appendFile } from 'node:fs/promises';
import process from 'node:process';
import { promisify } from 'node:util';

const [next, expected] = process.argv.slice(2);
if (!next) throw new Error('Name the commit to publish.');
const run = async (tool, ...args) =>
  (await promisify(execFile)(tool, args)).stdout.trim();
const wrangler = async (...args) => {
  const answer = await run('npx', 'wrangler', ...args, '--json').catch(() => {
    // Its own message holds the whole answer.
    throw new Error(`Cloudflare did not answer wrangler ${args.join(' ')}.`);
  });
  return JSON.parse(answer);
};
/** Ends here, with a message that Actions shows on the run. */
function stop(reason) {
  console.log(`::error::Nothing was published: ${reason}`);
  process.exit(1);
}

const byDate = (a, b) => Date.parse(a.created_on) - Date.parse(b.created_on);
/** The last 10, a rollback too, from the first to the one now. */
const deployments = (await wrangler('deployments', 'list')).sort(byDate);
const serving = deployments.at(-1)?.versions ?? [];
if (serving.length !== 1)
  stop('the requests are divided between versions. Leave one of them.');
const id = serving[0].version_id;
const over = process.env.PUBLISH_OVER?.trim() === id;

const versions = await wrangler('versions', 'list');
const live =
  versions.find((version) => version.id === id) ??
  (await wrangler('versions', 'view', id));
// Only of those that were live: a version may go up and be refused its place.
const were = new Set(
  deployments.flatMap(({ versions }) =>
    versions.map(({ version_id }) => version_id),
  ),
);
const newer = versions.find(
  (version) =>
    were.has(version.id) && byDate(live.metadata, version.metadata) < 0,
);
if (newer && !over)
  stop(
    `the site was rolled back from the version ${newer.id} to ${id}. To publish over it once, set the variable PUBLISH_OVER of the environment prod to ${id}.`,
  );

const tag = live.annotations?.['workers/tag'] ?? '';
const previous = /^[0-9a-f]{12}$/.test(tag)
  ? await run('git', 'rev-parse', '--verify', `${tag}^{commit}`).catch(() => '')
  : '';
if (!previous)
  stop(
    `the version live, ${id}, was not published by Deploy from a commit of main. Roll back to one that was.`,
  );
if (expected && previous !== expected)
  stop(`the version live is of ${previous}, no longer of ${expected}.`);
const after = await run(
  'git',
  ...['merge-base', '--is-ancestor', previous, next],
).then(
  () => true,
  () => false,
);
if (!after) stop(`${next} does not come after ${previous}, which is live.`);

const publish = previous !== next;
console.log(
  publish
    ? `The version live, ${id}, is of ${previous}; ${next} comes after it.`
    : `${next} is live already: nothing to publish.`,
);
if (over)
  console.log(`::warning::PUBLISH_OVER allows publishing over ${id}, once.`);
if (process.env.GITHUB_OUTPUT)
  await appendFile(
    process.env.GITHUB_OUTPUT,
    `publish=${publish}\nprevious=${previous}\nover=${over}\n`,
  );
