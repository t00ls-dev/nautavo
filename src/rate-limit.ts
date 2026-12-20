// Request limits of the account routes and the proxies, kept in D1
// (docs/ACCOUNTS.md): one row per key and fixed window, named by an HMAC
// so no row holds an IP or an email address, counted by a single atomic
// statement.
import type { D1Database } from '@cloudflare/workers-types/index.ts';

/** A limit: at most `max` requests in `window` seconds. */
export interface Rule {
  window: number;
  max: number;
}
/** The limits of the sign-in code, the sync and the proxies (the
 * maintainer's decisions, 2026-12). */
export const LIMITS = {
  /** Codes sent to one address. */
  codeEmail: { window: 15 * 60, max: 3 },
  /** The wait between two codes sent to one address for the same purpose,
   * the sign-in's or the deletion's (#522). */
  codeWait: { window: 60, max: 1 },
  /** Codes asked from one connection. */
  codeIp: { window: 60 * 60, max: 10 },
  /** Requests to each path of the code sign-in from one connection, sign-in
   * attempts included (3 per code besides); Better Auth counts these. */
  signInIp: { window: 60 * 60, max: 20 },
  /** Sync requests of one account (src/sync-server.ts). */
  sync: { window: 60 * 60, max: 120 },
  /** Exports of one account's data (src/account.ts). */
  export: { window: 60 * 60, max: 10 },
  /** Searches of one connection through the Nominatim proxy, where the
   * environment has no Rate Limiting binding (src/geocode.ts). */
  geocode: { window: 60, max: 30 },
  /** Requests of one connection through the routing proxy, where the
   * environment has no Rate Limiting binding (src/routing-proxy.ts): the
   * page starts at most one every 1.5 s (40 a minute) per tab. */
  routing: { window: 60, max: 60 },
} satisfies Record<string, Rule>;
/** Rows older than this are deleted as limits are counted. */
const LONGEST = Math.max(...Object.values(LIMITS).map((rule) => rule.window));

export interface Verdict {
  allowed: boolean;
  /** Seconds until the window ends, when refused. */
  retryAfter: number | null;
}

/** The row name of `key`: an HMAC-SHA-256 under `secret`, in hex. */
export async function limitKey(secret: string, key: string): Promise<string> {
  const encoder = new TextEncoder();
  const hmac = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', hmac, encoder.encode(key));
  return [...new Uint8Array(mac)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Counts one request against `rule` for `key` and says whether it is
 * allowed; the window starts at the first request and resets after it.
 */
export async function consume(
  db: D1Database,
  secret: string,
  key: string,
  rule: Rule,
  now = Date.now(),
): Promise<Verdict> {
  const name = await limitKey(secret, key);
  const windowMs = rule.window * 1000;
  const [counted] = await db.batch<{ count: number; started: number }>([
    db
      .prepare(
        `INSERT INTO rate_limit (key, count, started) VALUES (?1, 1, ?2)
         ON CONFLICT (key) DO UPDATE SET
           count = CASE WHEN started <= ?2 - ?3 THEN 1 ELSE count + 1 END,
           started = CASE WHEN started <= ?2 - ?3 THEN ?2 ELSE started END
         RETURNING count, started`,
      )
      .bind(name, now, windowMs),
    db
      .prepare('DELETE FROM rate_limit WHERE started < ?1')
      .bind(now - LONGEST * 1000),
  ]);
  const row = counted.results[0];
  if (!row || row.count <= rule.max) return { allowed: true, retryAfter: null };
  return {
    allowed: false,
    retryAfter: Math.max(1, Math.ceil((row.started + windowMs - now) / 1000)),
  };
}

/** Starts the window of `key`, already counted, again from `now`. */
export async function restart(
  db: D1Database,
  secret: string,
  key: string,
  now = Date.now(),
): Promise<void> {
  await db
    .prepare('UPDATE rate_limit SET started = ?2 WHERE key = ?1')
    .bind(await limitKey(secret, key), now)
    .run();
}

/** Deletes the rows of `keys`, as an account is deleted or a code's email
 * fails. */
export async function forget(
  db: D1Database,
  secret: string,
  keys: string[],
): Promise<void> {
  if (!keys.length) return;
  const names = await Promise.all(keys.map((key) => limitKey(secret, key)));
  await db
    .prepare(
      `DELETE FROM rate_limit WHERE key IN (${names.map(() => '?').join(', ')})`,
    )
    .bind(...names)
    .run();
}
