-- Counts of a UTC day kept for a daily ceiling (src/daily-count.ts): the
-- terrain proxy's tiles (src/terrain-proxy.ts). One row per name and day,
-- with no address, IP or anything of who asked; the rows of earlier days are
-- deleted by the next count. Migrations only go forward.
create table "daily_count" ("name" text not null, "day" text not null, "count" integer not null, primary key ("name", "day"));
