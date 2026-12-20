// The account's deletion on the Worker (docs/ACCOUNTS.md): a code of its own,
// which the session's account gets by email, buys one short authorization,
// and only that authorization deletes. Each belongs to the account and the
// session that asked for it, in Better Auth's `verification` table under names
// its sign-in never reads, so a sign-in code deletes nothing and a code from
// here signs nobody in. Each step is one atomic write: repeated or concurrent
// requests spend a code, or delete, once.
import { generateRandomString } from 'better-auth/crypto';
import type { AccountEnv } from './account-env.ts';
import { CODE, emailKeys, exportKey, syncKey } from './auth.ts';
import { forget, limitKey } from './rate-limit.ts';

/** How long a confirmed code lets the final step delete. */
const AUTHORIZATION_SECONDS = 5 * 60;

/** Whose deletion it is: the signed-in account, in one of its sessions. */
export interface Owner {
  account: string;
  email: string;
  session: string;
}

/** Why a code was refused, as Better Auth says it for the sign-in's. */
export type CodeRefusal = 'INVALID_OTP' | 'OTP_EXPIRED' | 'TOO_MANY_ATTEMPTS';

/** The rows of an account's deletion, in any of its sessions. */
const rowsOf = (account: string) => `account-deletion:${account}:`;
const codeRow = ({ account, session }: Owner) =>
  `${rowsOf(account)}${session}:code`;
const authorizationRow = ({ account, session }: Owner) =>
  `${rowsOf(account)}${session}:authorization`;

/** `secret` as its row keeps it: an HMAC that also names the row. */
const kept = (env: AccountEnv, row: string, secret: string) =>
  limitKey(env.BETTER_AUTH_SECRET, `${row}:${secret}`);

const after = (seconds: number) =>
  new Date(Date.now() + seconds * 1000).toISOString();
const now = () => new Date().toISOString();

export const newDeletionCode = () => generateRandomString(CODE.length, '0-9');

/** Keeps `code`, just emailed, in place of the session's last one. */
export async function keepDeletionCode(
  env: AccountEnv,
  owner: Owner,
  code: string,
): Promise<void> {
  const row = codeRow(owner);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM verification WHERE identifier = ?1').bind(row),
    env.DB.prepare(
      `INSERT INTO verification
         (id, identifier, value, expiresAt, createdAt, updatedAt)
       VALUES (?1, ?2, ?3, ?4, ?5, ?5)`,
    ).bind(
      crypto.randomUUID(),
      row,
      // The tries made come after the code, as Better Auth keeps its own.
      `${await kept(env, row, code)}:0`,
      after(CODE.seconds),
      now(),
    ),
  ]);
}

/**
 * Checks `code` and, when it is right, turns its row into the authorization
 * the final step spends; deletes nothing of the account. A try is counted
 * before the code is compared, so requests at once get no more of them.
 */
export async function confirmDeletionCode(
  env: AccountEnv,
  owner: Owner,
  code: string,
): Promise<{ authorization: string } | { refusal: CodeRefusal }> {
  const row = codeRow(owner);
  const hash = await kept(env, row, code);
  const tried = await env.DB.prepare(
    `UPDATE verification SET
       value = substr(value, 1, ?3) || (CAST(substr(value, ?3 + 1) AS INTEGER) + 1),
       updatedAt = ?2
     WHERE identifier = ?1 AND expiresAt > ?2
     RETURNING value`,
  )
    .bind(row, now(), hash.length + 1)
    .first<{ value: string }>();
  if (!tried) return { refusal: 'OTP_EXPIRED' };
  const tries = Number(tried.value.slice(hash.length + 1));
  if (tries > CODE.attempts) return { refusal: 'TOO_MANY_ATTEMPTS' };
  if (!tried.value.startsWith(`${hash}:`))
    return {
      refusal: tries === CODE.attempts ? 'TOO_MANY_ATTEMPTS' : 'INVALID_OTP',
    };
  const authorization = generateRandomString(32);
  const granted = authorizationRow(owner);
  // Only the request that spends the code touches the authorizations: one
  // that comes second finds no code and leaves the first one's as it is.
  const [, spent] = await env.DB.batch<{ id: string }>([
    env.DB.prepare(
      `DELETE FROM verification WHERE identifier = ?1 AND EXISTS (
         SELECT 1 FROM verification
         WHERE identifier = ?2 AND substr(value, 1, ?3) = ?4)`,
    ).bind(granted, row, hash.length, hash),
    // The code's own row, so it is spent and the authorization made at once.
    env.DB.prepare(
      `UPDATE verification SET identifier = ?1, value = ?2, expiresAt = ?3
       WHERE identifier = ?4 AND substr(value, 1, ?5) = ?6
       RETURNING id`,
    ).bind(
      granted,
      await kept(env, granted, authorization),
      after(AUTHORIZATION_SECONDS),
      row,
      hash.length,
      hash,
    ),
  ]);
  return spent.results.length ? { authorization } : { refusal: 'OTP_EXPIRED' };
}

/**
 * Deletes the account when `authorization` is the one its session was given
 * and has not expired; whether it did. The account goes in the same write
 * that checks it, with what hangs from it by its foreign keys (the sessions
 * and the synced entries); then its codes and its limits' rows.
 */
export async function deleteAccount(
  env: AccountEnv,
  owner: Owner,
  authorization: string,
): Promise<boolean> {
  const granted = authorizationRow(owner);
  const [gone] = await env.DB.batch<{ id: string }>([
    env.DB.prepare(
      `DELETE FROM user WHERE id = ?1 AND EXISTS (
         SELECT 1 FROM verification
         WHERE identifier = ?2 AND value = ?3 AND expiresAt > ?4)
       RETURNING id`,
    ).bind(
      owner.account,
      granted,
      await kept(env, granted, authorization),
      now(),
    ),
    // Better Auth names a code `<type>-otp-<address>`; both names are
    // compared exactly, since LIKE would read `_` and `%` as wildcards and
    // could match another address's code.
    env.DB.prepare(
      `DELETE FROM verification
       WHERE NOT EXISTS (SELECT 1 FROM user WHERE id = ?1)
         AND (substr(identifier, 1, length(?2)) = ?2
           OR substr(identifier, -length('-otp-' || ?3)) = '-otp-' || ?3)`,
    ).bind(owner.account, rowsOf(owner.account), owner.email),
  ]);
  if (!gone.results.length) return false;
  // The account is gone whatever happens here: these rows hold no address
  // and go on their own once past the longest window (src/rate-limit.ts).
  await forget(env.DB, env.RATE_LIMIT_KEY, [
    ...emailKeys(owner.email),
    syncKey(owner.account),
    exportKey(owner.account),
  ]).catch(() => undefined);
  return true;
}
