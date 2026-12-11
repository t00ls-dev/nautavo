-- The sync of saved routes and favorites (docs/agents/ACCOUNTS.md): one row per
-- entry with its index, which never holds a name, place or coordinate, and
-- the entry as the device compressed it, kept as opaque text (base64url) in
-- parts, since a D1 row holds at most 2 MB. Deletion marks stay until the
-- account is deleted, and everything goes with the user. Migrations only go
-- forward and only add (src/sync-server.ts).

create table "sync_entry" ("userId" text not null references "user" ("id") on delete cascade, "id" text not null, "kind" text not null, "changedAt" text not null, "deleted" integer not null, "size" integer not null, "revision" integer not null, primary key ("userId", "id"));

create index "sync_entry_revision_idx" on "sync_entry" ("userId", "revision", "id");

-- The entry's compressed bytes as base64url, in order; none for a deletion mark.
create table "sync_part" ("userId" text not null, "id" text not null, "part" integer not null, "data" text not null, primary key ("userId", "id", "part"), foreign key ("userId", "id") references "sync_entry" ("userId", "id") on delete cascade);

-- Each account's latest revision: the cursor a device asks from.
create table "sync_state" ("userId" text not null primary key references "user" ("id") on delete cascade, "revision" integer not null);

-- The database's size as the last sync write measured it, for the reserve
-- that keeps the free 500 MB from filling for everyone.
create table "sync_meta" ("name" text not null primary key, "value" integer not null);
