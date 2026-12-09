// The Worker's secrets for a deployment (AGENTS.md, Hosting and publication),
// kept in Deploy's GitHub environment and uploaded with the Worker's version
// itself (`wrangler deploy --secrets-file`), never by a separate command that
// would publish another version.
//   node scripts/worker-secrets.mjs         checks that each one is set
//   node scripts/worker-secrets.mjs <file>  also writes them to <file>, a new
//                                           JSON file only its owner reads
// A missing one stops it, naming only what is missing. It never prints a
// value; JSON, unlike a dotenv file, expands nothing in them.
import { writeFile } from 'node:fs/promises';

const NAMES = [
  'BETTER_AUTH_SECRET',
  'RESEND_API_KEY',
  'TURNSTILE_SECRET_KEY',
  'RATE_LIMIT_KEY',
];

const missing = NAMES.filter((name) => !process.env[name]);
if (missing.length)
  throw new Error(
    `Set these secrets in Deploy's environment: ${missing.join(', ')}.`,
  );

const out = process.argv[2];
if (out) {
  const secrets = Object.fromEntries(
    NAMES.map((name) => [name, process.env[name]]),
  );
  // `wx`: never over a file that is already there.
  await writeFile(out, JSON.stringify(secrets), { flag: 'wx', mode: 0o600 });
}
console.log(
  out
    ? `Wrote the Worker's ${NAMES.length} secrets.`
    : `The Worker's ${NAMES.length} secrets are set.`,
);
