// The proxies' result counts (docs/NETWORK.md, `proxyUsage` in src/proxy.ts),
// read from Workers Analytics Engine: one row per UTC day and service, with
// the answers passed on, those from the cache and the refusals and failures
// apart. These count the answers of the search, routing and terrain proxies
// only, not every request of the Worker (the account, the region and its 404
// are not counted). A manual check, run on the maintainer's machine:
//   CLOUDFLARE_ACCOUNT_ID       the Cloudflare account's ID
//   CLOUDFLARE_ANALYTICS_TOKEN  an API token with Account Analytics: Read only
//   node scripts/proxy-usage.mjs [--days 7] [--dataset nautavo_proxy_usage_prod]
// It reads only those two variables, never Wrangler's or any other stored
// credential, and prints neither.

const API = 'https://api.cloudflare.com/client/v4/accounts';
/** The dataset prod writes (wrangler.jsonc). */
const DATASET = 'nautavo_proxy_usage_prod';
/** Analytics Engine keeps data points for 3 months. */
const MOST_DAYS = 90;

/** Each column of the table and the outcomes it sums (src/proxy.ts). */
const COLUMNS = {
  passed_on: ['ok'],
  cached: ['cached'],
  pace: ['pace_busy'],
  connection: ['connection_limit'],
  daily: ['daily_limit'],
  request: ['invalid', 'too_large', 'method', 'not_found'],
  upstream: [
    'upstream_refused',
    'upstream_missing',
    'upstream_busy',
    'upstream_failed',
  ],
  network: ['upstream_timeout', 'upstream_unreachable'],
  cancelled: ['cancelled'],
  worker: ['worker_error', 'not_configured'],
};

/** The value after `name` on the command line, else `fallback`. */
function option(name, fallback) {
  const at = process.argv.indexOf(name);
  return at === -1 ? fallback : (process.argv[at + 1] ?? '');
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

const account = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() ?? '';
const token = process.env.CLOUDFLARE_ANALYTICS_TOKEN?.trim() ?? '';
if (!/^[0-9a-f]{32}$/.test(account) || !token)
  fail(
    'Set CLOUDFLARE_ACCOUNT_ID (32 hexadecimal characters) and ' +
      'CLOUDFLARE_ANALYTICS_TOKEN (Account Analytics: Read) in this terminal.',
  );
const days = Number(option('--days', '7'));
if (!Number.isInteger(days) || days < 1 || days > MOST_DAYS)
  fail(`--days must be a whole number from 1 to ${MOST_DAYS}.`);
const dataset = option('--dataset', DATASET);
if (!/^[a-z0-9_]{1,64}$/.test(dataset))
  fail('--dataset must be a dataset name: lowercase letters, digits and _.');

// From the UTC midnight `days - 1` days before today's.
const start = new Date();
start.setUTCHours(0, 0, 0, 0);
start.setUTCDate(start.getUTCDate() - (days - 1));
const since = start.toISOString().slice(0, 19).replace('T', ' ');

// blob1 is the service, blob2 the outcome, blob4 the pace's wait; each data
// point stands for _sample_interval answers when Analytics Engine samples.
const sql = `SELECT
  toStartOfInterval(timestamp, INTERVAL '1' DAY, 'UTC') AS day,
  blob1 AS service,
  blob2 AS outcome,
  blob4 AS pace,
  SUM(_sample_interval) AS answers
FROM ${dataset}
WHERE timestamp >= toDateTime('${since}', 'UTC')
GROUP BY day, service, outcome, pace
ORDER BY day, service
FORMAT JSON`;

const response = await fetch(`${API}/${account}/analytics_engine/sql`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}` },
  body: sql,
});
const text = await response.text();
if (!response.ok)
  fail(
    `Analytics Engine answered ${response.status}: ${text.slice(0, 300)}` +
      (response.status === 403
        ? '\nThe token needs Account Analytics: Read on this account.'
        : ''),
  );
const { data = [] } = JSON.parse(text);

/** One row per UTC day and service. */
const rows = new Map();
for (const { day, service, outcome, pace, answers } of data) {
  const key = `${String(day).slice(0, 10)} ${service}`;
  if (!rows.has(key))
    rows.set(key, {
      day: String(day).slice(0, 10),
      service,
      total: 0,
      waited: 0,
      ...Object.fromEntries(Object.keys(COLUMNS).map((name) => [name, 0])),
      other: 0,
    });
  const row = rows.get(key);
  const count = Number(answers);
  row.total += count;
  if (pace === 'waited') row.waited += count;
  const column = Object.keys(COLUMNS).find((name) =>
    COLUMNS[name].includes(outcome),
  );
  row[column ?? 'other'] += count;
}

console.log(
  `Answers of the search, routing and terrain proxies by UTC day, since ${since} UTC ` +
    `(${dataset}; sampled rows counted by _sample_interval). Not every request ` +
    'of the Worker: the account, the region and its 404 are not counted.',
);
console.log(
  'passed_on: from the service; cached: from the cache; waited: answers ' +
    'whose start waited for the pace, whatever their result (failures after ' +
    "the wait included); pace, connection, daily: refused by the pace, the connection's limit, " +
    'the daily ceiling; request: refused as malformed; upstream: the service ' +
    'refused or failed; network: no answer from it; worker: its own failure ' +
    'or a missing binding.',
);
if (!rows.size) console.log('No answers counted.');
else console.table([...rows.values()]);
