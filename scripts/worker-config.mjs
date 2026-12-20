// The Worker's configuration for a deployment: wrangler.jsonc with the values
// of the maintainer's own infrastructure, which the repository does not keep
// (docs/HOSTING.md), filled in from the environment.
// Deploy runs it before applying the migrations and publishing; a copy of the
// project runs it with its own values.
//   CLOUDFLARE_ENV  the Wrangler environment to fill (Deploy: prod)
//   SITE_ORIGIN     the site's https origin: its custom domain and AUTH_URL
//   EMAIL_FROM      the sender of the account's code email, "Name <address>"
//   D1_DATABASE_ID  the ID of the environment's D1 database on Cloudflare
// Run it after the build: only one made for that same environment, never the
// preview's, gets a configuration to be published with.
// Writes .deploy.local/wrangler.json (ignored), or the file its argument
// names, with its paths resolved from that file's folder; pass it to Wrangler
// with --config.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { URL } from 'node:url';
import ts from 'typescript';
import { isPreviewProfile, profileLine } from '../src/dev-mode.ts';

const OUT = process.argv[2] ?? '.deploy.local/wrangler.json';

/** The value of `name` in the environment, or an error naming it. */
function required(name, valid, format) {
  const value = process.env[name]?.trim() ?? '';
  if (!valid(value))
    throw new Error(
      `${name} must be ${format}${value ? '' : ' (it is not set)'}.`,
    );
  return value;
}

const env = required(
  'CLOUDFLARE_ENV',
  (v) => v !== '',
  'a Wrangler environment',
);
const origin = required(
  'SITE_ORIGIN',
  (v) =>
    URL.canParse(v) &&
    new URL(v).protocol === 'https:' &&
    new URL(v).origin === v,
  'an https origin, such as https://example.com',
);
const emailFrom = required(
  'EMAIL_FROM',
  (v) => /^[^<>]+ <[^<>\s@]+@[^<>\s@]+>$/.test(v),
  'a sender, such as "Name <no-reply@example.com>"',
);
const databaseId = required(
  'D1_DATABASE_ID',
  (v) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v),
  'a D1 database ID (a UUID)',
);

const { config, error } = ts.parseConfigFileTextToJson(
  'wrangler.jsonc',
  await readFile('wrangler.jsonc', 'utf8'),
);
if (error) throw new Error('wrangler.jsonc does not parse.');
const target = config.env?.[env];
if (!target) throw new Error(`wrangler.jsonc has no environment ${env}.`);
// The preview, in the development mode (src/dev-mode.ts), is never published,
// nor is its entry under another name.
const main = target.main ?? config.main;
if (isPreviewProfile({ name: env, main, vars: target.vars ?? {} }))
  throw new Error(`The environment ${env} is never published.`);
const headers = path.join(config.assets.directory, '_headers');
const built = await readFile(headers, 'utf8').catch(() => '');
if (!built.split('\n').includes(profileLine(env)))
  throw new Error(
    `${headers} is not of a build for the environment ${env}: run npm run build with CLOUDFLARE_ENV=${env}.`,
  );
if (target.d1_databases?.length !== 1)
  throw new Error(`The environment ${env} must name one D1 database.`);

target.routes = [{ pattern: new URL(origin).host, custom_domain: true }];
target.d1_databases[0].database_id = databaseId;
target.vars = { ...target.vars, AUTH_URL: origin, EMAIL_FROM: emailFrom };

// Wrangler resolves paths from the configuration's own folder.
const fromOut = (file) =>
  path.relative(path.dirname(path.resolve(OUT)), path.resolve(file));
config.$schema = fromOut(config.$schema);
config.assets.directory = fromOut(config.assets.directory);
for (const scope of [config, ...Object.values(config.env)]) {
  if (scope.main) scope.main = fromOut(scope.main);
  for (const database of scope.d1_databases ?? [])
    database.migrations_dir = fromOut(database.migrations_dir);
}

await mkdir(path.dirname(OUT), { recursive: true });
await writeFile(OUT, `${JSON.stringify(config, null, 2)}\n`);
console.log(`Wrote ${OUT} for the environment ${env}.`);
