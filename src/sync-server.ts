// The Worker's side of the sync (docs/ACCOUNTS.md; src/sync-format.ts):
// the changes of a signed-in account since a cursor, and the changes a
// device sends, the latest write of each entry winning. Entries are kept as
// the device compressed them, in base64url text parts, never read: D1 returns
// a BLOB as an array of numbers, which would cost the Worker's CPU time.
import type { D1Database } from '@cloudflare/workers-types/index.ts';
import { cappedText } from './request-body.ts';
import {
  ACCOUNT_BYTES,
  ACCOUNT_ROWS,
  type AccountSpace,
  base64Bytes,
  CLOCK_SLACK_MS,
  ENTRY_BYTES,
  isEntryId,
  PAGE_BYTES,
  PUSH_CHANGES,
  SYNC_KINDS,
  type SyncEntry,
  type SyncKind,
  type SyncPage,
  type SyncReply,
  type SyncResult,
} from './sync-format.ts';

/** Above this database size (D1's free limit is 500 MB), new data is refused;
 * deletions and entries that shrink still pass. */
export const RESERVE_BYTES = 450_000_000;
/** A part of an entry's base64url text, well within a D1 row's 2 MB. */
const PART_CHARS = 500_000;
/** The longest request: one entry at its limit, in base64url, and the rest. */
const REQUEST_BYTES = Math.ceil((ENTRY_BYTES * 4) / 3) + 100_000;
/** The most rows one answer lists (deletion marks weigh nothing). */
const PAGE_ROWS = 500;
/** An entry's body: base64url text, never empty, since an entry that is not
 * deleted has its JSON to keep (an empty one would replace the account's copy
 * with one no device can read). */
const BASE64URL = /^[A-Za-z0-9_-]+$/;

const json = (body: unknown, status = 200) => Response.json(body, { status });

/** The bytes the account's quota counts: its entries that are not
 * deletion marks, as compressed on the device. */
const USED_BYTES = `COALESCE(SUM(CASE WHEN "deleted" = 0 THEN "size" END), 0)`;
/** The account's space, read as one statement of a batch. */
const spaceOf = (db: D1Database, account: string) =>
  db
    .prepare(
      `SELECT ${USED_BYTES} AS "used" FROM "sync_entry" WHERE "userId" = ?1`,
    )
    .bind(account);
/** The space a statement of `spaceOf` read. */
const spaceRead = (rows: unknown[]): AccountSpace => ({
  used: (rows[0] as { used: number } | undefined)?.used ?? 0,
  limit: ACCOUNT_BYTES,
});

/** A cursor: the revision and id of the last entry a device applied. */
function readCursor(text: string): [number, string] | null {
  if (!text) return [0, ''];
  const [revision, id] = text.split(':');
  const number = Number(revision);
  return Number.isSafeInteger(number) && number >= 0 && isEntryId(id)
    ? [number, id]
    : null;
}

/** An entry's index as D1 keeps it. */
interface EntryRow {
  id: string;
  kind: SyncKind;
  changedAt: string;
  deleted: number;
}

/** The entries of `rows` with their bodies, put together from their parts. */
async function withBodies(
  db: D1Database,
  account: string,
  rows: EntryRow[],
): Promise<SyncEntry[]> {
  const parts = rows.some((row) => !row.deleted)
    ? await db
        .prepare(
          `SELECT "id", "data" FROM "sync_part"
           WHERE "userId" = ?1 AND "id" IN (SELECT "value" FROM json_each(?2))
           ORDER BY "id", "part"`,
        )
        .bind(account, JSON.stringify(rows.map((row) => row.id)))
        .all<{ id: string; data: string }>()
    : { results: [] };
  const bodies = new Map<string, string>();
  for (const part of parts.results)
    bodies.set(part.id, (bodies.get(part.id) ?? '') + part.data);
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    changedAt: row.changedAt,
    deleted: !!row.deleted,
    ...(row.deleted ? {} : { body: bodies.get(row.id) ?? '' }),
  }));
}

/** Everything the account has synced, for its export. */
export async function syncedEntries(
  db: D1Database,
  account: string,
): Promise<SyncEntry[]> {
  const rows = await db
    .prepare(
      `SELECT "id", "kind", "changedAt", "deleted" FROM "sync_entry"
       WHERE "userId" = ?1 ORDER BY "revision", "id"`,
    )
    .bind(account)
    .all<EntryRow>();
  return withBodies(db, account, rows.results);
}

/** The account's changes after the cursor in `?after=`, one page. */
export async function syncPage(
  db: D1Database,
  account: string,
  url: URL,
): Promise<Response> {
  const cursor = readCursor(url.searchParams.get('after') ?? '');
  if (!cursor) return json({ message: 'Invalid cursor.' }, 400);
  const [revision, id] = cursor;
  // Entries in order up to the page's bytes, the first one always; the
  // window counts what is left, so the device knows whether to ask again.
  // The account's space is read in the same batch, as the page found it.
  const [rows, space] = await db.batch<Record<string, unknown>>([
    db
      .prepare(
        `SELECT "id", "kind", "changedAt", "deleted", "revision", "left" FROM (
           SELECT *, SUM("size") OVER (ORDER BY "revision", "id") AS "total",
             COUNT(*) OVER () AS "left"
           FROM "sync_entry"
           WHERE "userId" = ?1 AND ("revision" > ?2 OR ("revision" = ?2 AND "id" > ?3))
         ) WHERE "total" - "size" < ?4 ORDER BY "revision", "id" LIMIT ?5`,
      )
      .bind(account, revision, id, PAGE_BYTES, PAGE_ROWS),
    spaceOf(db, account),
  ]);
  const listed = rows.results as unknown as (EntryRow & {
    revision: number;
    left: number;
  })[];
  const entries = await withBodies(db, account, listed);
  const last = listed.at(-1);
  const page: SyncPage = {
    account,
    entries,
    cursor: last
      ? `${last.revision}:${last.id}`
      : (url.searchParams.get('after') ?? ''),
    more: listed.length < (listed[0]?.left ?? 0),
    space: spaceRead(space.results),
  };
  return json(page);
}

/** A change as the device sent it, checked, with its time cut to `limit`. */
function readChange(value: unknown, limit: number): SyncEntry | null {
  const change = (value ?? {}) as Partial<SyncEntry>;
  const time = Date.parse(String(change.changedAt));
  if (
    !isEntryId(change.id) ||
    !SYNC_KINDS.includes(change.kind as SyncKind) ||
    !Number.isFinite(time) ||
    typeof change.deleted !== 'boolean' ||
    (change.deleted
      ? change.body !== undefined
      : typeof change.body !== 'string' || !BASE64URL.test(change.body))
  )
    return null;
  return {
    id: change.id,
    kind: change.kind as SyncKind,
    changedAt: new Date(Math.min(time, limit)).toISOString(),
    deleted: change.deleted,
    ...(change.deleted ? {} : { body: change.body }),
  };
}

/** The base64url text in parts that each fit a row. */
function partsOf(body: string): string[] {
  const parts: string[] = [];
  for (let start = 0; start < body.length; start += PART_CHARS)
    parts.push(body.slice(start, start + PART_CHARS));
  return parts;
}

/**
 * Takes the changes a device sent: each one is kept when it is newer than
 * the server's copy and fits the limits, all in one transaction that gives
 * them the account's next revision.
 */
export async function syncChanges(
  db: D1Database,
  account: string,
  request: Request,
  now = Date.now(),
): Promise<Response> {
  // The body is JSON around base64url text, one byte a character.
  const text = await cappedText(request, REQUEST_BYTES);
  if (text === null) return json({ message: 'Too much at once.' }, 413);
  let sent: unknown;
  try {
    sent = (JSON.parse(text) as { changes?: unknown }).changes;
  } catch {
    sent = undefined;
  }
  if (!Array.isArray(sent) || !sent.length || sent.length > PUSH_CHANGES)
    return json({ message: 'Send the changes.' }, 400);
  const changes = sent.map((value) => readChange(value, now + CLOCK_SLACK_MS));
  const ids = changes.flatMap((change) => (change ? [change.id] : []));
  if (new Set(ids).size !== ids.length)
    return json({ message: 'Send each entry once.' }, 400);

  const [stored, totals, size] = await db.batch<Record<string, unknown>>([
    db
      .prepare(
        `SELECT "id", "kind", "changedAt", "deleted", "size" FROM "sync_entry"
         WHERE "userId" = ?1 AND "id" IN (SELECT "value" FROM json_each(?2))`,
      )
      .bind(account, JSON.stringify(ids)),
    db
      .prepare(
        `SELECT ${USED_BYTES} AS "bytes", COUNT(*) AS "rows"
         FROM "sync_entry" WHERE "userId" = ?1`,
      )
      .bind(account),
    db.prepare(`SELECT "value" FROM "sync_meta" WHERE "name" = 'size'`),
  ]);
  const before = new Map(
    (
      stored.results as {
        id: string;
        kind: string;
        changedAt: string;
        deleted: number;
        size: number;
      }[]
    ).map((row) => [row.id, row]),
  );
  let { bytes, rows } = totals.results[0] as { bytes: number; rows: number };
  /** The account's space before any write of this request. */
  const space: AccountSpace = { used: bytes, limit: ACCOUNT_BYTES };
  const full =
    ((size.results[0] as { value: number } | undefined)?.value ?? 0) >
    RESERVE_BYTES;

  const results: SyncResult[] = [];
  const kept: SyncEntry[] = [];
  changes.forEach((change, index) => {
    if (!change) {
      const id = (sent[index] as { id?: unknown } | null)?.id;
      results.push({ id: typeof id === 'string' ? id : '', status: 'invalid' });
      return;
    }
    const old = before.get(change.id);
    const status = ((): SyncResult['status'] => {
      if (old && old.kind !== change.kind) return 'invalid';
      if (old && old.changedAt >= change.changedAt) return 'stale';
      const held = old && !old.deleted ? old.size : 0;
      const size = change.body ? base64Bytes(change.body) : 0;
      if (size > ENTRY_BYTES) return 'too-large';
      if (bytes - held + size > ACCOUNT_BYTES) return 'quota';
      if (full && size > held) return 'full';
      if (!old && rows >= ACCOUNT_ROWS) return 'limit';
      bytes += size - held;
      if (!old) rows++;
      return 'accepted';
    })();
    results.push({ id: change.id, status });
    if (status === 'accepted') kept.push(change);
  });
  // A refused change says whether the account holds a copy that is not a
  // deletion; read with the writes below when there are any, so it is how
  // the account stands after them.
  const refused = results.filter(
    (result) =>
      result.id && result.status !== 'accepted' && result.status !== 'stale',
  );
  const holds = (held: Set<string>) => {
    for (const result of refused) result.held = held.has(result.id);
  };
  if (!kept.length) {
    holds(
      new Set(
        [...before.values()].flatMap((row) => (row.deleted ? [] : [row.id])),
      ),
    );
    return json({ results, space } satisfies SyncReply);
  }

  // The entry is written only when newer than what the server has by now
  // (another device may have written meanwhile); its parts follow it only
  // when it was, which the revision and time it now has tell.
  const written = `EXISTS (SELECT 1 FROM "sync_entry" WHERE "userId" = ?1 AND "id" = ?2
    AND "changedAt" = ?3 AND "revision" = (SELECT "revision" FROM "sync_state" WHERE "userId" = ?1))`;
  const statements = [
    db
      .prepare(
        `INSERT INTO "sync_state" ("userId", "revision") VALUES (?1, 1)
         ON CONFLICT ("userId") DO UPDATE SET "revision" = "revision" + 1`,
      )
      .bind(account),
    ...kept.flatMap((change) => {
      const body = change.body ?? '';
      return [
        db
          .prepare(
            `INSERT INTO "sync_entry" ("userId", "id", "kind", "changedAt", "deleted", "size", "revision")
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, (SELECT "revision" FROM "sync_state" WHERE "userId" = ?1))
             ON CONFLICT ("userId", "id") DO UPDATE SET
               "changedAt" = excluded."changedAt", "deleted" = excluded."deleted",
               "size" = excluded."size", "revision" = excluded."revision"
             WHERE excluded."changedAt" > "sync_entry"."changedAt"
               AND excluded."kind" = "sync_entry"."kind"`,
          )
          .bind(
            account,
            change.id,
            change.kind,
            change.changedAt,
            change.deleted ? 1 : 0,
            base64Bytes(body),
          ),
        db
          .prepare(
            `DELETE FROM "sync_part" WHERE "userId" = ?1 AND "id" = ?2 AND ${written}`,
          )
          .bind(account, change.id, change.changedAt),
        db
          .prepare(
            `INSERT INTO "sync_part" ("userId", "id", "part", "data")
             SELECT ?1, ?2, "key", "value" FROM json_each(?4) WHERE ${written}`,
          )
          .bind(
            account,
            change.id,
            change.changedAt,
            JSON.stringify(change.deleted ? [] : partsOf(body)),
          ),
      ];
    }),
  ];
  // The space once the writes are done, a write that lost the race to
  // another device's included as the account now has it.
  statements.push(spaceOf(db, account));
  if (refused.length)
    statements.push(
      db
        .prepare(
          `SELECT "id" FROM "sync_entry" WHERE "userId" = ?1 AND "deleted" = 0
           AND "id" IN (SELECT "value" FROM json_each(?2))`,
        )
        .bind(account, JSON.stringify(refused.map((result) => result.id))),
    );
  const outcome = await db.batch<Record<string, unknown>>(statements);
  if (refused.length)
    holds(
      new Set(
        (outcome.at(-1)!.results as { id: string }[]).map((row) => row.id),
      ),
    );
  kept.forEach((change, index) => {
    const result = results.find((r) => r.id === change.id)!;
    if (outcome[1 + index * 3].meta.changes)
      result.changedAt = change.changedAt;
    else result.status = 'stale';
  });
  const after = outcome[kept.length * 3].meta.size_after;
  if (after) await recordSize(db, after);
  return json({
    results,
    space: spaceRead(outcome[kept.length * 3 + 1].results),
  } satisfies SyncReply);
}

/** Keeps the database's size as D1 last gave it, for the reserve
 * (`RESERVE_BYTES`): after a sync write and after the daily cleanup
 * (src/account-cleanup.ts). */
export async function recordSize(db: D1Database, size: number): Promise<void> {
  await db
    .prepare(
      `INSERT INTO "sync_meta" ("name", "value") VALUES ('size', ?1)
       ON CONFLICT ("name") DO UPDATE SET "value" = excluded."value"`,
    )
    .bind(size)
    .run();
}
