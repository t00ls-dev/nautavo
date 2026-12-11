// The account's daily cleanup (docs/agents/ACCOUNTS.md), run by the Worker's
// Cron Trigger in prod (wrangler.jsonc) and loaded on demand by
// src/worker.ts where ACCOUNTS is on: what D1 would otherwise keep until
// someone used the account again. Better Auth deletes an expired code or
// session only when it reads that same row again, and the sync measures the
// database only when it writes (src/sync-server.ts); request limits are
// already deleted as they are counted (`consume` in src/rate-limit.ts).
// Runtime imports keep their extension: the Worker loads this file.
import type { D1Database } from '@cloudflare/workers-types/index.ts';
import { recordSize } from './sync-server.ts';

/** How much one run deletes: `batch` rows a statement, at most `rounds`
 * statements a table, so a run stays far within the 50 queries of a
 * Worker's invocation; whatever is left goes the next day. */
export const CLEANUP = { batch: 500, rounds: 10 } as const;
/** Better Auth's tables with an expiry: sign-in codes and sessions (their
 * `expiresAt` is an ISO time in UTC, so text order is time order). */
const EXPIRING = ['verification', 'session'] as const;

/** What one run did: rows deleted per table and the size D1 gave. */
export interface Cleanup {
  verification: number;
  session: number;
  size: number | null;
}

/**
 * Deletes the codes and sessions expired at `now`, in batches, then stores
 * the database's size for the sync's reserve (`RESERVE_BYTES`), so a
 * database that shrank, by these deletions or deleted accounts, takes new
 * data again without waiting for a sync write.
 */
export async function cleanUp(db: D1Database, now: number): Promise<Cleanup> {
  const done: Cleanup = { verification: 0, session: 0, size: null };
  const expired = new Date(now).toISOString();
  for (const table of EXPIRING)
    for (let round = 0; round < CLEANUP.rounds; round++) {
      const { meta } = await db
        .prepare(
          `DELETE FROM "${table}" WHERE "id" IN
             (SELECT "id" FROM "${table}" WHERE "expiresAt" < ?1 LIMIT ?2)`,
        )
        .bind(expired, CLEANUP.batch)
        .run();
      done[table] += meta.changes;
      if (meta.size_after) done.size = meta.size_after;
      if (meta.changes < CLEANUP.batch) break;
    }
  if (done.size) await recordSize(db, done.size);
  return done;
}
