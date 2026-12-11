// A daily ceiling for what the Worker serves, counted cheaply (AGENTS.md,
// Network behavior and privacy): each isolate adds its own count to D1's
// `daily_count` once every FLUSH_EVERY requests, in the background, and
// reads the day's total from that same write, so a request costs no query of
// its own. An isolate that stops with a few requests not yet written leaves
// them out; the ceiling keeps room for that. Nothing of who asked is counted.
// Runtime imports keep their extension: the Worker loads this file.
import type { D1Database } from '@cloudflare/workers-types/index.ts';

/** How many requests an isolate counts before it writes them. */
export const FLUSH_EVERY = 25;

/** The UTC day of `now`, as the rows name it: `2026-12-11`. */
const utcDay = (now: number) => new Date(now).toISOString().slice(0, 10);

/** Seconds from `now` to the next UTC midnight, when a day's count resets. */
export function untilNextDay(now: number): number {
  const next = new Date(now);
  next.setUTCHours(24, 0, 0, 0);
  return Math.max(1, Math.ceil((next.getTime() - now) / 1000));
}

/** One request counted, or refused past the ceiling, with the write to D1
 * to run in the background when it is due. */
export interface Taken {
  allowed: boolean;
  write?: Promise<void>;
}

/** This isolate's count of `name` for the day, against `cap` a day. */
export class DailyCount {
  private day = '';
  /** Counted here and not yet written. */
  private pending = 0;
  /** The day's total as the last write gave it; null before the first. */
  private total: number | null = null;
  private writing = false;

  constructor(
    readonly name: string,
    readonly cap: number,
  ) {}

  /**
   * Counts one request at `now`, unless the day's count (the total last read
   * and this isolate's own since) has reached the cap. Without a database
   * nothing is counted or refused. An isolate's first request is written at
   * once, to learn the day's total; then one write every FLUSH_EVERY.
   */
  take(db: D1Database | undefined, now: number): Taken {
    if (!db) return { allowed: true };
    const day = utcDay(now);
    if (day !== this.day) {
      this.day = day;
      this.pending = 0;
      this.total = null;
    }
    if (this.total !== null && this.total + this.pending >= this.cap)
      return { allowed: false };
    this.pending++;
    if (this.writing || (this.total !== null && this.pending < FLUSH_EVERY))
      return { allowed: true };
    return { allowed: true, write: this.write(db, day) };
  }

  /** Adds this isolate's pending count to the day's row and reads the
   * total; earlier days' rows go in the same batch. A failed write keeps
   * the count for the next one. */
  private async write(db: D1Database, day: string): Promise<void> {
    const sent = this.pending;
    this.pending = 0;
    this.writing = true;
    try {
      const [counted] = await db.batch<{ count: number }>([
        db
          .prepare(
            `INSERT INTO "daily_count" ("name", "day", "count") VALUES (?1, ?2, ?3)
             ON CONFLICT ("name", "day") DO UPDATE SET "count" = "count" + excluded."count"
             RETURNING "count"`,
          )
          .bind(this.name, day, sent),
        db.prepare('DELETE FROM "daily_count" WHERE "day" < ?1').bind(day),
      ]);
      if (this.day === day) this.total = counted.results[0]?.count ?? null;
    } catch {
      if (this.day === day) this.pending += sent;
    } finally {
      this.writing = false;
    }
  }
}
