import {
  validateState,
  validCoord,
  validRoute,
  type Coord,
  type Route,
  type State,
} from './core';
import {
  LIBRARY_FORMAT,
  LIBRARY_VERSION,
  libraryHeader,
} from './library-format';
import {
  CLOCK_SLACK_MS,
  isEntryId,
  type AccountSpace,
  type SyncKind,
  type SyncResult,
} from './sync-format';
/**
 * What every saved route and favorite carries so it can be synced: an `id`
 * that stays through renames, its normalized name `key`, unique among the
 * entries that exist, and `changedAt`, the time of its last write on this
 * device of any kind (`updatedAt` is the date shown). `syncedAt` is the
 * `changedAt` the account confirmed: an entry whose two times differ waits
 * to be sent (src/sync.ts), and `syncedAt` then names the account's version
 * the change was made on, absent when that is not known (`changedOver`).
 */
interface LibraryEntry {
  id: string;
  key: string;
  changedAt: string;
  syncedAt?: string;
}
/**
 * What a deleted entry leaves: its id and when it was deleted, with no name,
 * place or route. It has no `key`, so its name is free at once. It stays
 * until the account confirms it, or for good on a device with no account.
 */
interface Deleted {
  id: string;
  deleted: true;
  changedAt: string;
  syncedAt?: string;
}
/** An entry of a store as it is kept, deleted or not. */
export type LibraryRow = SavedRoute | Favorite | Deleted;
export interface SavedRoute extends LibraryEntry {
  name: string;
  state: State;
  route: Route;
  createdAt: string;
  updatedAt: string;
  /**
   * Set when adding turn directions was tried and the road had changed, so
   * reopening does not ask the router again. Optional; older entries lack it.
   */
  directionsChecked?: boolean;
}
/** What a favorite is, for its icon and its place in the lists. */
const FAVORITE_KINDS = ['home', 'work', 'place'] as const;
export type FavoriteKind = (typeof FAVORITE_KINDS)[number];
const isKind = (value: unknown): value is FavoriteKind =>
  FAVORITE_KINDS.includes(value as FavoriteKind);
/** A favorite place (#52): a named coordinate kept only on this device. */
export interface Favorite extends LibraryEntry {
  name: string;
  coord: Coord;
  /** Home and work come first; absent means a place. */
  kind?: FavoriteKind;
  /** The place's address as the search gave it, shown under the name. */
  place?: string;
  createdAt: string;
  updatedAt: string;
}
type Store = 'routes' | 'favorites';
const STORES = ['routes', 'favorites'] as const;
/** The store of each kind of entry the account syncs. */
const STORE_OF: Record<SyncKind, Store> = {
  route: 'routes',
  favorite: 'favorites',
};
/** The kind of entry each store holds. */
const KIND_OF: Record<Store, SyncKind> = {
  routes: 'route',
  favorites: 'favorite',
};
/** What the device knows of the account it syncs with, in the `sync` store. */
const SYNC_STORE = 'sync';
/** The index of the entries by normalized name (`key`). */
const BY_KEY = 'key';
/** A new entry's id. */
const newId = () => crypto.randomUUID();
/** The entry itself, or undefined for none or a deleted one. */
const live = <T extends object>(row: T | Deleted | undefined): T | undefined =>
  row && !('deleted' in row) ? row : undefined;
/** Longest address kept for a favorite. */
const PLACE_LIMIT = 240;
/** A favorite's address field, absent when there is none. */
const placeOf = (place: string | undefined) =>
  place?.trim() ? { place: place.trim().slice(0, PLACE_LIMIT) } : {};
/** Longest name for a saved route or a favorite. */
const NAME_LIMIT = 160;
const validName = (value: unknown): value is string =>
  typeof value === 'string' && !!value.trim() && value.length <= NAME_LIMIT;

/** An entry as version 1 of the database kept it: its key was its id. */
interface Version1Entry {
  id: string;
  updatedAt?: string;
}
/** A version 1 entry with an id of its own, for database version 2. */
export function fromVersion1<T extends Version1Entry>(
  row: T,
): T & LibraryEntry {
  return {
    ...row,
    id: newId(),
    key: row.id,
    changedAt: row.updatedAt ?? new Date().toISOString(),
  };
}
/** A failed storage step as an Error; IndexedDB may give no reason (null). */
const storageError = (error: unknown): Error =>
  error instanceof Error
    ? error
    : new Error('Local route storage is unavailable in this browser.');

/** The IndexedDB database of saved routes and favorites. */
export const LIBRARY_DATABASE = 'nautavo';
let connection: Promise<IDBDatabase> | undefined;
function database(): Promise<IDBDatabase> {
  if (!connection)
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(LIBRARY_DATABASE, 3);
      request.onupgradeneeded = (event) => {
        // Version 3 adds what the device knows of the account it syncs with;
        // entries need no change (`syncedAt` is optional).
        if (event.oldVersion < 3)
          request.result.createObjectStore(SYNC_STORE, { keyPath: 'id' });
        for (const name of STORES) {
          const store =
            event.oldVersion < 1
              ? request.result.createObjectStore(name, { keyPath: 'id' })
              : request.transaction!.objectStore(name);
          if (event.oldVersion >= 2) continue;
          store.createIndex(BY_KEY, BY_KEY, { unique: true });
          if (event.oldVersion < 1) continue;
          // Version 1 named its entries by their keys: every one gets an id
          // in the same transaction, so a failure leaves version 1 intact.
          const rows = store.getAll();
          rows.onsuccess = () => {
            store.clear();
            for (const row of rows.result as Version1Entry[])
              store.put(fromVersion1(row));
          };
        }
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => {
          request.result.close();
          connection = undefined;
        };
        resolve(request.result);
      };
      request.onerror = () => reject(storageError(request.error));
      request.onblocked = () =>
        reject(new Error('Local route storage is blocked by another tab.'));
    }).catch((e: unknown) => {
      connection = undefined;
      throw e;
    });
  return connection;
}
/** The entries of a store, deleted ones left out. */
async function entries<T extends object>(name: Store): Promise<T[]> {
  const db = await database();
  return new Promise<T[]>((resolve, reject) => {
    const tx = db.transaction(name, 'readonly');
    const request = tx.objectStore(name).getAll() as IDBRequest<
      (T | Deleted)[]
    >;
    tx.oncomplete = () => resolve(request.result.flatMap((r) => live(r) ?? []));
    tx.onabort = () => reject(storageError(tx.error ?? request.error));
    tx.onerror = () => reject(storageError(tx.error ?? request.error));
  });
}
/**
 * Tells when the library changed: `local` after a write made on this device,
 * `synced` after changes from the account were applied (src/sync.ts),
 * `account` when only what the device knows of the account changed (a
 * sign-in, a sign-out, an ended session or a sync done), and `syncing` when
 * a sync of this page begins or ends (`isSyncing`).
 */
export const libraryChanges = new EventTarget();
/**
 * Runs `work` in one readwrite transaction: what it reads and what it writes
 * cannot be split by another tab's write (#205). An error thrown by `work`
 * aborts the transaction and is the one reported. `source` says who wrote,
 * for `libraryChanges`.
 */
async function readWrite<T>(
  names: Store | (Store | typeof SYNC_STORE)[],
  work: (tx: IDBTransaction, fail: (error: unknown) => void) => () => T,
  source: 'local' | 'synced' | 'account' = 'local',
): Promise<T> {
  const db = await database();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(names, 'readwrite');
    let failure: unknown;
    const fail = (error: unknown) => {
      failure = error;
      tx.abort();
    };
    const result = work(tx, fail);
    tx.oncomplete = () => {
      resolve(result());
      libraryChanges.dispatchEvent(new Event(source));
    };
    tx.onabort = () => reject(storageError(failure ?? tx.error));
    tx.onerror = () => reject(storageError(failure ?? tx.error));
  });
}
/**
 * The change time of a write the app makes on its own (directions added to
 * a saved route): just after the entry's own, so it is sent, but never
 * newer than a change made meanwhile on another device (#441).
 */
const afterOwn = (changedAt: string) => {
  const time = Date.parse(changedAt);
  return new Date(Number.isFinite(time) ? time + 1 : Date.now()).toISOString();
};
/**
 * `changedAt`, or 1 ms later when it is the version `syncedAt` of the
 * account: an entry with both times equal is one the account has, never sent.
 */
const apartFrom = (changedAt: string, syncedAt: string | undefined) =>
  changedAt === syncedAt ? afterOwn(changedAt) : changedAt;
/**
 * What this page made each version of an entry from, in page memory: the
 * version before it, and whether what the person sees stayed the `same`
 * (directions added, a time the account cut). Another tab's writes are not
 * here, so what is made from them is not known.
 */
const madeFrom = new Map<string, { version: string; same: boolean }>();
const versionKey = (id: string, version: string) => `${id} ${version}`;
function noteMade(id: string, version: string, from: string, same = false) {
  if (version !== from)
    madeFrom.set(versionKey(id, version), { version: from, same });
}
/** Whether this page made `version` of an entry from its version `from`, in
 * any number of steps, or is that one; `same`: with nothing edited since. */
function comesFrom(
  id: string,
  version: string,
  from: string,
  same = false,
): boolean {
  const passed = new Set<string>();
  for (let at = version; !passed.has(at);) {
    if (at === from) return true;
    passed.add(at);
    const before = madeFrom.get(versionKey(id, at));
    if (!before || (same && !before.same)) return false;
    at = before.version;
  }
  return false;
}
/** Whether `old` is still what the person had before them as they changed it:
 * the version `seen`, given when it is known. */
const isSeen = (old: LibraryRow | undefined, seen: string | undefined) =>
  old !== undefined &&
  seen !== undefined &&
  comesFrom(old.id, old.changedAt, seen, true);
/**
 * The times of a change made here at `now` over `old`. It keeps the version
 * of the account it was made on (`syncedAt`) only when that is certain, as
 * `old` is the version `seen`: a wrong one would say that the person knew a
 * version they never saw (#559).
 */
function changedOver(
  old: LibraryRow | undefined,
  seen: string | undefined,
  now: string,
): { changedAt: string; syncedAt?: string } {
  const syncedAt = isSeen(old, seen) ? old!.syncedAt : undefined;
  return {
    changedAt: apartFrom(now, syncedAt),
    ...(syncedAt !== undefined ? { syncedAt } : {}),
  };
}
/** Notes that `written` was made from `old`, when the person saw it. */
function noteChange(
  written: LibraryRow | undefined,
  old: LibraryRow | undefined,
  seen: string | undefined,
): void {
  if (written && isSeen(old, seen))
    noteMade(written.id, written.changedAt, old!.changedAt);
}
/**
 * Reads an entry and writes what `change` makes of it, in one transaction;
 * `change` returns undefined to write nothing, and is never given a deleted
 * entry. Resolves with what was written. A write the app makes on its own
 * (`automatic`) takes the time just after the entry's (`afterOwn`).
 */
function update<T extends LibraryEntry>(
  name: Store,
  id: string,
  change: (old: T | undefined) => T | undefined,
  automatic = false,
): Promise<T | undefined> {
  return readWrite(name, (tx, fail) => {
    const store = tx.objectStore(name);
    let written: T | undefined;
    let old: T | undefined;
    const read = store.get(id);
    read.onsuccess = () => {
      try {
        old = live(read.result as T | Deleted | undefined);
        const next = change(old);
        if (next) {
          written = {
            ...next,
            changedAt: apartFrom(
              automatic && old
                ? afterOwn(old.changedAt)
                : new Date().toISOString(),
              next.syncedAt,
            ),
          };
          store.put(written);
        }
      } catch (error) {
        fail(error);
      }
    };
    return () => {
      if (written && old)
        noteMade(id, written.changedAt, old.changedAt, automatic);
      return written;
    };
  });
}
/** Saved routes and favorites have unique normalized names. */
export function libraryKey(name: string): string {
  return name.trim().normalize('NFKC').toLocaleLowerCase('en');
}
/** The entry of `store` named `key`, as a request. */
const byKey = (store: IDBObjectStore, key: string) =>
  store.index(BY_KEY).get(key);
/**
 * Deletes an entry, shown at the version `seen`, and returns it as it was, in
 * one transaction; only the mark of its deletion stays (`Deleted`).
 */
function take<T extends SavedRoute | Favorite>(
  name: Store,
  id: string,
  seen: string | undefined,
): Promise<T | undefined> {
  return readWrite(name, (tx) => {
    const store = tx.objectStore(name);
    let taken: T | undefined;
    let mark: Deleted | undefined;
    const read = store.get(id);
    read.onsuccess = () => {
      taken = live(read.result as T | Deleted | undefined);
      if (!taken) return;
      mark = {
        id,
        deleted: true,
        ...changedOver(taken, seen, new Date().toISOString()),
      };
      store.put(mark);
    };
    return () => {
      noteChange(mark, taken, seen);
      return taken;
    };
  });
}
/**
 * A deleted entry can come back only to a free name: one saved again
 * meanwhile is never overwritten (#205). `holder` is the id of the entry
 * that has the name now, if any.
 */
export const canRestore = (holder: unknown): boolean => holder === undefined;
/**
 * Puts a deleted entry back as it was (undo), with its id, unless its name
 * was taken meanwhile; says whether it did. It is made on the version of the
 * account the mark of its deletion names, while that mark is there; else on
 * none, as the record may be of an account signed out since.
 */
function putBack(name: Store, record: SavedRoute | Favorite): Promise<boolean> {
  return readWrite(name, (tx) => {
    const store = tx.objectStore(name);
    let restored: SavedRoute | Favorite | undefined;
    let mark: Deleted | undefined;
    const read = store.get(record.id);
    read.onsuccess = () => {
      const row = read.result as LibraryRow | undefined;
      if (
        row &&
        'deleted' in row &&
        comesFrom(row.id, row.changedAt, record.changedAt)
      )
        mark = row;
    };
    const holder = store.index(BY_KEY).getKey(record.key);
    holder.onsuccess = () => {
      if (!canRestore(holder.result)) return;
      const syncedAt = mark?.syncedAt;
      restored = {
        ...record,
        changedAt: apartFrom(new Date().toISOString(), syncedAt),
      };
      if (syncedAt === undefined) delete restored.syncedAt;
      else restored.syncedAt = syncedAt;
      store.put(restored);
    };
    return () => {
      noteChange(restored, mark, mark?.changedAt);
      return restored !== undefined;
    };
  });
}
export async function listSavedRoutes(): Promise<SavedRoute[]> {
  const rows = await entries<SavedRoute>('routes');
  return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
/** Refused save: the name belongs to another saved route. */
export const ROUTE_NAME_TAKEN = 'A saved route with this name already exists.';
/**
 * Saves the route under `state.name`, in one transaction: over the entry
 * with the id `replaces`, renamed when the name changed and keeping its id
 * and creation date, or without it over the entry with that name (or as a
 * new one). A rename to the name of another entry writes nothing and throws
 * `ROUTE_NAME_TAKEN`. `seen` is the version of `replaces` the route was
 * opened from or last saved as, when that is known.
 */
export async function saveNamedRoute(
  state: State,
  route: Route,
  replaces?: string,
  seen?: string,
): Promise<SavedRoute> {
  const name = state.name.trim();
  if (!validName(name)) throw new Error('Name your route before saving.');
  const key = libraryKey(name);
  const now = new Date().toISOString();
  return readWrite('routes', (tx, fail) => {
    const store = tx.objectStore('routes');
    let written: SavedRoute | undefined;
    let before: SavedRoute | undefined;
    const write = (old: SavedRoute | undefined) => {
      before = old;
      written = {
        id: old?.id ?? newId(),
        key,
        name,
        state: structuredClone({ ...state, name }),
        route: structuredClone(route),
        createdAt: old?.createdAt ?? now,
        updatedAt: now,
        ...changedOver(old, seen, now),
      };
      store.put(written);
    };
    const named = byKey(store, key);
    named.onsuccess = () => {
      const existing = named.result as SavedRoute | undefined;
      if (!replaces || existing?.id === replaces) return write(existing);
      if (existing) return fail(new Error(ROUTE_NAME_TAKEN));
      const old = store.get(replaces);
      old.onsuccess = () =>
        write(live(old.result as SavedRoute | Deleted | undefined));
    };
    return () => {
      noteChange(written, before, seen);
      return written!;
    };
  });
}
/**
 * The saved record with `route`'s steps, or null when the stored geometry is
 * not exactly the same. Name, state and dates are kept.
 */
export function withUpdatedSteps(
  record: SavedRoute,
  route: Route,
): SavedRoute | null {
  if (JSON.stringify(record.route.segments) !== JSON.stringify(route.segments))
    return null;
  const updated = { ...record.route, steps: structuredClone(route.steps) };
  return validRoute(updated) ? { ...record, route: updated } : null;
}

/** Stores directions added to a saved route, changing nothing else. */
export async function updateSavedSteps(
  id: string,
  route: Route,
): Promise<void> {
  await update<SavedRoute>(
    'routes',
    id,
    (record) => (record && withUpdatedSteps(record, route)) ?? undefined,
    true,
  );
}

/** Remembers that directions could not be added, changing nothing else. */
export async function markDirectionsChecked(id: string): Promise<void> {
  await update<SavedRoute>(
    'routes',
    id,
    (record) => (record ? { ...record, directionsChecked: true } : undefined),
    true,
  );
}

/** Deletes a saved route and returns it, so it can be restored. */
export const deleteSavedRoute = (id: string, seen?: string) =>
  take<SavedRoute>('routes', id, seen);
export const restoreSavedRoute = (record: SavedRoute) =>
  putBack('routes', record);
export async function listFavorites(): Promise<Favorite[]> {
  const rows = await entries<Favorite>('favorites');
  const rank = (f: Favorite) => FAVORITE_KINDS.indexOf(f.kind ?? 'place');
  return rows.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}
/** Refused edit: the name belongs to another favorite. */
export const FAVORITE_NAME_TAKEN = 'A favorite with this name already exists.';
/** The version of a favorite that someone had before them. */
export type SeenFavorite = Pick<Favorite, 'id' | 'changedAt'>;
/** Refused save: the name belongs to `holder`, which was not to be replaced. */
export class FavoriteNameTaken extends Error {
  constructor(readonly holder: SeenFavorite) {
    super(FAVORITE_NAME_TAKEN);
  }
}
/**
 * Saves a new favorite, in one transaction. A name in use writes nothing and
 * throws `FavoriteNameTaken`, unless its favorite is still the version
 * `replaces`, which the person chose to replace: it is written over, keeping
 * its id and creation date. When that one left the name meanwhile, renamed or
 * deleted, the favorite is a new one.
 */
export async function saveFavorite(
  name: string,
  coord: Coord,
  kind: FavoriteKind = 'place',
  place?: string,
  replaces?: SeenFavorite,
): Promise<Favorite> {
  const clean = name.trim();
  if (!validName(clean)) throw new Error('Name the favorite before saving.');
  if (!validCoord(coord)) throw new Error('Invalid favorite place.');
  const key = libraryKey(clean);
  const now = new Date().toISOString();
  return readWrite('favorites', (tx, fail) => {
    const store = tx.objectStore('favorites');
    let written: Favorite | undefined;
    const named = byKey(store, key);
    named.onsuccess = () => {
      const old = named.result as Favorite | undefined;
      if (
        old &&
        !(old.id === replaces?.id && isSeen(old, replaces.changedAt))
      ) {
        fail(new FavoriteNameTaken({ id: old.id, changedAt: old.changedAt }));
        return;
      }
      written = {
        id: old?.id ?? newId(),
        key,
        name: clean,
        coord: [coord[0], coord[1]],
        kind,
        ...placeOf(place),
        createdAt: old?.createdAt ?? now,
        updatedAt: now,
        changedAt: now,
      };
      store.put(written);
    };
    return () => written!;
  });
}
/** Ends the edit of a favorite that is gone, so nothing is written. */
class FavoriteGone extends Error {}
/**
 * Changes a favorite's name, kind or place, keeping its id; refused when the
 * name is taken by another one. Resolves false, with nothing written and no
 * `libraryChanges` event, when the favorite no longer exists or only the
 * mark of its deletion is left (deleted in another tab, #499): it is never
 * recreated. `seen` is the version the edit was opened from.
 */
export async function editFavorite(
  id: string,
  name: string,
  kind: FavoriteKind,
  coord: Coord,
  place?: string,
  seen?: string,
): Promise<boolean> {
  const clean = name.trim();
  if (!validName(clean)) throw new Error('Name the favorite before saving.');
  if (!validCoord(coord)) throw new Error('Invalid favorite place.');
  const key = libraryKey(clean);
  const edited = readWrite('favorites', (tx, fail) => {
    const store = tx.objectStore('favorites');
    let old: Favorite | undefined;
    let written: Favorite | undefined;
    const read = store.get(id);
    read.onsuccess = () => {
      old = live(read.result as Favorite | Deleted | undefined);
      if (!old) {
        fail(new FavoriteGone());
        return;
      }
      const holder = store.index(BY_KEY).getKey(key);
      holder.onsuccess = () => {
        if (holder.result !== undefined && holder.result !== id) {
          fail(new Error(FAVORITE_NAME_TAKEN));
          return;
        }
        const now = new Date().toISOString();
        written = {
          id,
          key,
          name: clean,
          coord: [coord[0], coord[1]],
          kind,
          ...placeOf(place),
          createdAt: old!.createdAt,
          updatedAt: now,
          ...changedOver(old, seen, now),
        };
        store.put(written);
      };
    };
    return () => {
      noteChange(written, old, seen);
      return true;
    };
  });
  return edited.catch((error: unknown) => {
    if (error instanceof FavoriteGone) return false;
    throw error;
  });
}
/** Deletes a favorite and returns it, so it can be restored. */
export const deleteFavorite = (id: string, seen?: string) =>
  take<Favorite>('favorites', id, seen);
export const restoreFavorite = (record: Favorite) =>
  putBack('favorites', record);

/** A backup's contents: saved routes and favorites. */
export interface Library {
  routes: SavedRoute[];
  favorites: Favorite[];
}
/**
 * An entry as a backup keeps it, and as the account receives it: the name
 * gives its key again, and when it last changed on this device and was last
 * confirmed are not part of it. Its `updatedAt` goes only when it is no later
 * than that change: an entry that came with no date of its own shows the
 * time it arrived, which is no edit, and leaves without one, so a copy of it
 * never takes that time as its last change (#441).
 */
export function portable<T extends LibraryEntry & { updatedAt: string }>(
  entry: T,
) {
  const copy: Partial<T> = { ...entry };
  delete copy.key;
  delete copy.changedAt;
  delete copy.syncedAt;
  if (!(Date.parse(entry.updatedAt) <= Date.parse(entry.changedAt)))
    delete copy.updatedAt;
  return copy;
}
export function exportLibraryBackup(library: Library): string {
  return JSON.stringify(
    {
      ...libraryHeader(),
      routes: library.routes.map(portable),
      favorites: library.favorites.map(portable),
    },
    null,
    2,
  );
}
/** A date kept as given when it is one, or `now`. */
const dateOr = (value: unknown, now: string) =>
  typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : now;
/**
 * The last change of an entry with no trustworthy date of its own: before
 * any the account can hold, so the account's copy or deletion of the same
 * entry always wins over it (#441).
 */
export const UNDATED = new Date(0).toISOString();
/** An ISO 8601 date, alone (UTC) or with a time and its zone. */
const ISO_DATE =
  /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2}))?$/;
/**
 * An entry's date from a backup or the account, in UTC, or undefined when
 * it gives none to trust: not ISO 8601, a time with no zone (local to a
 * device unknown), or more than `CLOCK_SLACK_MS` after `now`. One up to
 * that far ahead is cut to `now`.
 */
export function entryDate(value: unknown, now: string): string | undefined {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return undefined;
  const time = Date.parse(value);
  const limit = Date.parse(now);
  if (!Number.isFinite(time) || time > limit + CLOCK_SLACK_MS) return undefined;
  return new Date(Math.min(time, limit)).toISOString();
}
/** An entry's id when it has one of this database's ids, or a new one. */
const idOf = (value: unknown) => (isEntryId(value) ? value : newId());
/**
 * A saved route as a backup or the account holds it, checked; throws when
 * anything is invalid. Its last change is its `updatedAt` (`entryDate`), or
 * `UNDATED` without one, when it shows `now`.
 */
export function readRoute(item: unknown, now: string): SavedRoute {
  if (!item || typeof item !== 'object')
    throw new Error('Invalid route backup.');
  const row = item as SavedRoute;
  if (!validName(row.name)) throw new Error('Invalid saved route name.');
  const state = validateState(row.state);
  if (state.points.some((p) => !p.coord))
    throw new Error('Invalid saved route points.');
  const route = row.route;
  if (!validRoute(route)) throw new Error('Invalid saved route geometry.');
  const name = row.name.trim();
  state.name = name;
  const dated = entryDate(row.updatedAt, now);
  return {
    id: idOf(row.id),
    key: libraryKey(name),
    name,
    state,
    route,
    createdAt: dateOr(row.createdAt, now),
    updatedAt: dated ?? now,
    changedAt: dated ?? UNDATED,
    ...(row.directionsChecked === true ? { directionsChecked: true } : {}),
  };
}
/**
 * A favorite as a backup or the account holds it, checked; throws when
 * invalid. Its last change is read as a saved route's (`readRoute`).
 */
export function readFavorite(item: unknown, now: string): Favorite {
  const row = (item ?? {}) as Favorite;
  if (
    !validName(row.name) ||
    !validCoord(row.coord) ||
    (row.kind !== undefined && !isKind(row.kind)) ||
    (row.place !== undefined &&
      (typeof row.place !== 'string' || row.place.length > PLACE_LIMIT))
  )
    throw new Error('Invalid favorite in the backup.');
  const name = row.name.trim();
  const dated = entryDate(row.updatedAt, now);
  return {
    id: idOf(row.id),
    key: libraryKey(name),
    name,
    coord: [row.coord[0], row.coord[1]],
    kind: row.kind ?? 'place',
    ...placeOf(row.place),
    createdAt: dateOr(row.createdAt, now),
    updatedAt: dated ?? now,
    changedAt: dated ?? UNDATED,
  };
}
/**
 * Reads a backup and validates all of it before anything is written. An
 * entry keeps its id when it has one of this database's ids; one from a
 * backup made before them gets a new one.
 */
export function parseLibraryBackup(text: string): Library {
  if (text.length > 50_000_000)
    throw new Error('Choose a backup smaller than 50 MB.');
  const backup = JSON.parse(text) as {
    format?: string;
    version?: number;
    routes?: unknown[];
    favorites?: unknown[];
  };
  if (
    backup?.format !== LIBRARY_FORMAT ||
    backup.version !== LIBRARY_VERSION ||
    !Array.isArray(backup.routes) ||
    (backup.favorites !== undefined && !Array.isArray(backup.favorites))
  )
    throw new Error('Invalid route backup.');
  const now = new Date().toISOString();
  return {
    routes: backup.routes.map((item) => readRoute(item, now)),
    favorites: (backup.favorites ?? []).map((item) => readFavorite(item, now)),
  };
}
/**
 * Adds what the backup has and this device does not; entries whose names
 * already exist are kept as they are. An entry keeps its id unless this
 * device has another entry with it, and its last change is the backup's
 * date (`readRoute`), so the account's later changes of it, deletions
 * included, win over it (#441). One deleted here comes back, unless this
 * device syncs with an account and deleted it after the backup's copy.
 * When it syncs with one, the account is read again from the start before
 * anything is sent (src/sync.ts), so each added entry meets the account's
 * copy of it. Returns how many of each were added.
 */
export async function importLibraryBackup(
  library: Library,
): Promise<{ routes: number; favorites: number }> {
  // Entries are added in one transaction: a name already taken, by this
  // device's library or by another tab meanwhile, keeps its entry.
  return readWrite([...STORES, SYNC_STORE], (tx) => {
    const added = { routes: 0, favorites: 0 };
    const sync = tx.objectStore(SYNC_STORE);
    const known = sync.get('account');
    known.onsuccess = () => {
      const account = known.result as SyncAccount | undefined;
      const synced = account?.account !== undefined;
      let left = library.routes.length + library.favorites.length;
      // Once every entry is done, the account is read again from the start
      // if any was added: the changes already read never met them.
      const done = () => {
        if (--left || !account || !synced) return;
        if (added.routes + added.favorites)
          sync.put({ ...account, cursor: '' });
      };
      for (const name of STORES) {
        const store = tx.objectStore(name);
        for (const record of library[name]) {
          const here = store.get(record.id);
          here.onsuccess = () => {
            const row = here.result as LibraryEntry | Deleted | undefined;
            // A deletion made here after the backup's copy, still to reach
            // the account, stays.
            if (
              synced &&
              row &&
              !live(row) &&
              Date.parse(row.changedAt) >= Date.parse(record.changedAt)
            ) {
              done();
              return;
            }
            const entry = { ...record, id: live(row) ? newId() : record.id };
            const request =
              row && !live(row) ? store.put(entry) : store.add(entry);
            request.onsuccess = () => {
              added[name]++;
              done();
            };
            request.onerror = (event) => {
              // The name exists: skip it and keep the transaction. Any other
              // error aborts the whole import, so nothing is lost silently.
              if (request.error?.name !== 'ConstraintError') return;
              event.preventDefault();
              event.stopPropagation();
              done();
            };
          };
        }
      }
    };
    return () => added;
  });
}

/** What the device knows of the account it syncs with (the `sync` store). */
export interface SyncAccount {
  id: 'account';
  /** Whether a sign-in is current: syncing runs only then. */
  active: boolean;
  /** The account the entries' `syncedAt` belong to. */
  account?: string;
  /** Where the account's next changes start (src/sync-format.ts). */
  cursor: string;
  /** The account's address, shown in Settings and offered again after a
   * sign-out. */
  email?: string;
  /** When the device signed in, until it signs out: a recent one may delete
   * the account without a new code, and one the Worker refuses is told. */
  signedInAt?: string;
  /** When the device last synced with the account. */
  lastSync?: string;
  /** The account's entries this version could not read, kept until one
   * reads, a later version replaces it, or the account takes a newer change
   * of this device (src/sync.ts). */
  unread?: UnreadEntry[];
  /** Where the last page read again for them started, so the next page load
   * goes on from the page after it. */
  recheckAfter?: string;
  /** This device's entries the account last refused, each for the version
   * refused and why, kept until the account answers that entry again, so a
   * page opened offline still shows them (src/sync.ts). */
  refused?: Refusal[];
  /** The account's space as the server last answered it, after the
   * operations it confirmed (src/sync.ts), so a sync under way or a page
   * opened offline shows it; never counted here. */
  space?: AccountSpace;
}
/** Why the account did not take an entry of this device: over the entry
 * limit (never sent), the account full, the server near its limit, the
 * account's count of entries reached, or refused as invalid. */
export type NotOnAccount = Exclude<SyncResult['status'], 'accepted' | 'stale'>;
/** An entry the account refused: the version refused (`changedAt`), why,
 * whether the account then held a copy that is not a deletion (`held`,
 * absent when the server did not say), and when it answered (`at`). Never
 * a name or a place. */
export interface Refusal {
  kind: SyncKind;
  id: string;
  changedAt: string;
  reason: NotOnAccount;
  held?: boolean;
  at: string;
}
/** What the account answered for a version of an entry sent from here, or
 * of one never sent (over the entry limit): its refusal, or none when the
 * account took it or had a newer copy. */
export interface SyncAnswer {
  kind: SyncKind;
  id: string;
  changedAt: string;
  refusal?: Pick<Refusal, 'reason' | 'held'>;
}
/** An entry of the account this version could not read: the version that
 * did not read, and where the page that brought it started (`from`), so it
 * can be read again without moving the cursor. Never a name or a place. */
export interface UnreadEntry {
  kind: SyncKind;
  id: string;
  changedAt: string;
  from: string;
}
/** One key for an entry of either kind. */
const unreadKey = (entry: { kind: SyncKind; id: string }) =>
  `${entry.kind} ${entry.id}`;
/** A change from the account, read by the device (src/sync.ts). */
export interface SyncedChange {
  kind: SyncKind;
  id: string;
  changedAt: string;
  /** The entry, checked; absent for a deletion or one that did not read. */
  entry?: SavedRoute | Favorite;
  deleted: boolean;
}
/** Whether an entry or deletion mark waits to be sent to the account. */
export const isPending = (row: LibraryRow): boolean =>
  !('syncedAt' in row) || row.syncedAt !== row.changedAt;
/**
 * Whether the device takes the account's copy of an entry: it has none, or
 * the account's is newer, or the same time it never confirmed (the answer
 * to its own send was lost). A local change made later wins and is sent.
 */
export function takesSynced(
  local: LibraryRow | undefined,
  synced: { changedAt: string },
): boolean {
  if (!local || synced.changedAt > local.changedAt) return true;
  return synced.changedAt === local.changedAt && isPending(local);
}
/**
 * `name`, or when its key is taken, the first of "name (2)", "name (3)"...
 * that is free, cut to fit the name limit: two devices saved entries under
 * one name, and both stay (the maintainer's decision, 2026-12).
 */
export function freeName(name: string, taken: (key: string) => boolean) {
  if (!taken(libraryKey(name))) return name;
  for (let n = 2; ; n++) {
    const suffix = ` (${n})`;
    const next = name.slice(0, NAME_LIMIT - suffix.length).trimEnd() + suffix;
    if (!taken(libraryKey(next))) return next;
  }
}
/** Reads what a request gives, as a promise. */
const result = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(storageError(request.error));
  });
/** The account the device syncs with, if any. */
export async function syncAccount(): Promise<SyncAccount | undefined> {
  const db = await database();
  return result(
    db
      .transaction(SYNC_STORE)
      .objectStore(SYNC_STORE)
      .get('account') as IDBRequest<SyncAccount | undefined>,
  );
}
/** Changes what the device knows of the account; entries stay as they are. */
function changeSyncAccount(
  change: (old: SyncAccount) => SyncAccount,
): Promise<void> {
  return readWrite(
    [SYNC_STORE],
    (tx) => {
      const store = tx.objectStore(SYNC_STORE);
      const read = store.get('account');
      read.onsuccess = () => {
        const old = read.result as SyncAccount | undefined;
        store.put(change({ id: 'account', active: false, cursor: '', ...old }));
      };
      return () => undefined;
    },
    'account',
  );
}
/**
 * Keeps whether syncing runs: off when the Worker refuses the session, which
 * keeps the sign-in's time, so Settings can say the session ended.
 */
export const setSyncActive = (active: boolean): Promise<void> =>
  changeSyncAccount((old) => ({ ...old, active }));

/** Whether the device still has the current sign-in `known` was read from:
 * no sign-out, ended session or sign-in since. */
export const sameSignIn = (
  old: SyncAccount | undefined,
  known: SyncAccount | undefined,
): boolean =>
  old?.active === true &&
  old.account === known?.account &&
  old.signedInAt === known?.signedInAt;

/** Turns syncing off after the Worker refused a request made for the sign-in
 * `asked`: a late refusal never ends a later one. */
export const endSyncSession = (asked: SyncAccount | undefined): Promise<void> =>
  changeSyncAccount((old) =>
    sameSignIn(old, asked) ? { ...old, active: false } : old,
  );
/**
 * Stops syncing after a sign-out, or after the account's deletion, which
 * also forgets its address; the entries and their confirmations stay.
 */
export const stopSync = (deleted = false): Promise<void> =>
  changeSyncAccount((old) => {
    const next: SyncAccount = { ...old, active: false };
    delete next.signedInAt;
    delete next.lastSync;
    if (deleted) {
      delete next.email;
      delete next.space;
    }
    return next;
  });
/**
 * Keeps the space `account` answered with; nothing is written, and no view
 * told, when the device now syncs with another account (a late answer to
 * the last sign-in), or the space is the one kept.
 */
export async function recordSpace(
  account: string,
  space: AccountSpace,
): Promise<void> {
  const takes = (old: SyncAccount | undefined): old is SyncAccount =>
    old?.account === account &&
    (old.space?.used !== space.used || old.space.limit !== space.limit);
  if (!takes(await syncAccount())) return;
  return readWrite(
    [SYNC_STORE],
    (tx) => {
      const store = tx.objectStore(SYNC_STORE);
      const read = store.get('account');
      read.onsuccess = () => {
        const old = read.result as SyncAccount | undefined;
        // Checked again in the transaction: a sign-in may have come since.
        if (takes(old)) store.put({ ...old, space });
      };
      return () => undefined;
    },
    'account',
  );
}
/** A deletion made here that the account refused, for the version sent. */
export interface AbsentEntry {
  kind: SyncKind;
  id: string;
  changedAt: string;
}
/**
 * Whether the account lacks nothing of an entry here: it does not wait to be
 * sent, or it is a deletion refused of an entry the account does not hold
 * (`absent`), which leaves nothing to do there, though its mark stays.
 */
const isSettled = (
  kind: SyncKind,
  row: LibraryRow,
  absent: readonly AbsentEntry[],
): boolean =>
  !isPending(row) ||
  ('deleted' in row &&
    absent.some(
      (entry) =>
        entry.kind === kind &&
        entry.id === row.id &&
        entry.changedAt === row.changedAt,
    ));
/** Whether the account lacks nothing of this device, as `markSynced` asks. */
export const nothingWaits = async (
  absent: readonly AbsentEntry[],
): Promise<boolean> =>
  (await pendingEntries()).pending.every(({ kind, row }) =>
    isSettled(kind, row, absent),
  );
/**
 * Records a sync that ended at `at`, for the sign-in it began with
 * (`signedInAt`), and says whether it did: not while an entry here waits
 * (`isSettled`), as one changed during the sync does, nor with one of the
 * account's unread.
 */
export function markSynced(
  at: string,
  signedInAt: string | undefined,
  absent: readonly AbsentEntry[],
): Promise<boolean> {
  return readWrite(
    [...STORES, SYNC_STORE],
    (tx) => {
      let kept = false;
      const sync = tx.objectStore(SYNC_STORE);
      const all = STORES.map((name) => tx.objectStore(name).getAll());
      const known = sync.get('account');
      // Asked last, so it is answered after the entries.
      known.onsuccess = () => {
        const old = known.result as SyncAccount | undefined;
        kept =
          old?.active === true &&
          old.signedInAt === signedInAt &&
          !old.unread?.length &&
          STORES.every((name, index) =>
            (all[index].result as LibraryRow[]).every((row) =>
              isSettled(KIND_OF[name], row, absent),
            ),
          );
        if (kept) sync.put({ ...old, lastSync: at });
      };
      return () => kept;
    },
    'account',
  );
}
/**
 * Binds the device to `account`, with `fields` (a sign-in's address and
 * time). When it synced with another one before, every entry waits to be
 * sent again and the account's changes are read from the start: the local
 * entries join the new account (mixed in, as at any sign-in).
 */
export const bindSyncAccount = (
  account: string,
  fields: Partial<SyncAccount> = {},
): Promise<SyncAccount> =>
  bindWhen(account, fields, () => true) as Promise<SyncAccount>;

/**
 * The bind a sync makes: only while the device still has the sign-in `known`,
 * read before its request, checked in the same transaction, so it never undoes
 * a sign-out or a later sign-in. Gives undefined when it wrote nothing.
 */
export const bindDuringSync = (
  account: string,
  known: SyncAccount | undefined,
): Promise<SyncAccount | undefined> =>
  bindWhen(account, {}, (old) => sameSignIn(old, known));

function bindWhen(
  account: string,
  fields: Partial<SyncAccount>,
  allows: (old: SyncAccount | undefined) => boolean,
): Promise<SyncAccount | undefined> {
  return readWrite(
    [...STORES, SYNC_STORE],
    (tx) => {
      const sync = tx.objectStore(SYNC_STORE);
      let bound: SyncAccount | undefined;
      const read = sync.get('account');
      read.onsuccess = () => {
        const old = read.result as SyncAccount | undefined;
        if (!allows(old)) return;
        if (old?.account === account) {
          bound = { ...old, ...fields };
          if (Object.keys(fields).length) sync.put(bound);
          return;
        }
        bound = {
          id: 'account',
          active: true,
          account,
          cursor: '',
          ...fields,
        };
        sync.put(bound);
        for (const name of STORES) {
          const store = tx.objectStore(name);
          const rows = store.getAll();
          rows.onsuccess = () => {
            for (const row of rows.result as LibraryRow[])
              if ('syncedAt' in row) {
                const copy = { ...row };
                delete copy.syncedAt;
                store.put(copy);
              }
          };
        }
      };
      return () => bound;
    },
    'synced',
  );
}
/**
 * The entries and deletion marks waiting to be sent, by kind, with the
 * device's cursor read in the same transaction: entries a backup added
 * after that cursor are not among them (#441).
 */
export async function pendingEntries(): Promise<{
  cursor: string;
  pending: { kind: SyncKind; row: LibraryRow }[];
}> {
  const db = await database();
  const tx = db.transaction([...STORES, SYNC_STORE]);
  const known = result(
    tx.objectStore(SYNC_STORE).get('account') as IDBRequest<
      SyncAccount | undefined
    >,
  );
  const [routes, favorites] = await Promise.all(
    STORES.map((name) =>
      result(tx.objectStore(name).getAll() as IDBRequest<LibraryRow[]>),
    ),
  );
  return {
    cursor: (await known)?.cursor ?? '',
    pending: [
      ...routes.map((row) => ({ kind: 'route' as const, row })),
      ...favorites.map((row) => ({ kind: 'favorite' as const, row })),
    ].filter(({ row }) => isPending(row)),
  };
}
/**
 * Records what `from`, the account asked, kept of what was sent: an entry not
 * changed since takes the time the account kept as both its times; a deletion
 * mark is no longer needed. One this page changed from what was sent, while
 * that was on its way, still waits, now made on what the account kept. An
 * entry this version could not read is settled once the account keeps a later
 * change of it from here. Nothing is written when the device now syncs with
 * another account, which has none of it.
 */
export function confirmSent(
  kept: { kind: SyncKind; id: string; sent: string; changedAt: string }[],
  from: string | undefined,
): Promise<void> {
  return readWrite(
    [...STORES, SYNC_STORE],
    (tx) => {
      const sync = tx.objectStore(SYNC_STORE);
      const account = sync.get('account');
      const confirmed: [id: string, version: string, sent: string][] = [];
      account.onsuccess = () => {
        const old = account.result as SyncAccount | undefined;
        if (old?.account !== from) return;
        if (old?.unread?.length) {
          const unread = old.unread.filter(
            (entry) =>
              !kept.some(
                (change) =>
                  unreadKey(change) === unreadKey(entry) &&
                  change.changedAt > entry.changedAt,
              ),
          );
          if (unread.length !== old.unread.length)
            sync.put(withUnread(old, unread));
        }
        for (const { kind, id, sent, changedAt } of kept) {
          const store = tx.objectStore(STORE_OF[kind]);
          const read = store.get(id);
          read.onsuccess = () => {
            const row = read.result as LibraryRow | undefined;
            if (!row) return;
            if (row.changedAt !== sent) {
              if (
                row.changedAt !== changedAt &&
                comesFrom(id, row.changedAt, sent)
              )
                store.put({ ...row, syncedAt: changedAt });
              return;
            }
            if ('deleted' in row) store.delete(id);
            else {
              store.put({ ...row, changedAt, syncedAt: changedAt });
              confirmed.push([id, changedAt, sent]);
            }
          };
        }
      };
      return () => {
        for (const [id, version, sent] of confirmed)
          noteMade(id, version, sent, true);
      };
    },
    'synced',
  );
}
/**
 * Keeps what `account` answered for entries sent from here, as of `at`: a
 * refusal replaces the one kept for that entry, and an answer that is not
 * one takes it away, unless the one kept is for a later version (a late
 * answer never settles a newer refusal). Nothing is written when the device
 * now syncs with another account; refusals of entries gone are dropped.
 */
export function recordAnswers(
  account: string,
  answers: readonly SyncAnswer[],
  at: string,
): Promise<void> {
  return readWrite(
    [...STORES, SYNC_STORE],
    (tx) => {
      const sync = tx.objectStore(SYNC_STORE);
      const all = STORES.map((name) => tx.objectStore(name).getAll());
      const known = sync.get('account');
      let ready = 0;
      const apply = () => {
        const old = known.result as SyncAccount | undefined;
        if (!old || old.account !== account) return;
        const kept = new Map(
          (old.refused ?? []).map((entry) => [unreadKey(entry), entry]),
        );
        for (const answer of answers) {
          const key = unreadKey(answer);
          const before = kept.get(key);
          if (before && before.changedAt > answer.changedAt) continue;
          if (answer.refusal)
            kept.set(key, {
              kind: answer.kind,
              id: answer.id,
              changedAt: answer.changedAt,
              ...answer.refusal,
              at,
            });
          else kept.delete(key);
        }
        const here = new Set(
          STORES.flatMap((name, index) =>
            (all[index].result as LibraryRow[]).flatMap((row) =>
              'deleted' in row ? [] : [`${KIND_OF[name]} ${row.id}`],
            ),
          ),
        );
        const refused = [...kept.values()].filter((entry) =>
          here.has(unreadKey(entry)),
        );
        const next: SyncAccount = { ...old, refused };
        if (!refused.length) delete next.refused;
        sync.put(next);
      };
      for (const request of [...all, known])
        request.onsuccess = () => {
          if (++ready === all.length + 1) apply();
        };
      return () => undefined;
    },
    'account',
  );
}
/** The account's record with `unread`, the field left out when empty. */
function withUnread(account: SyncAccount, unread: UnreadEntry[]): SyncAccount {
  const next: SyncAccount = { ...account, unread };
  if (!unread.length) delete next.unread;
  return next;
}
/**
 * Applies a page of `account`'s changes that started at `from` and keeps
 * its cursor, in one transaction: each change the device takes
 * (`takesSynced`) replaces its copy, or deletes it; an entry arriving under
 * a name another entry here has gets a free one (`freeName`) and is sent
 * back with it, made on the one that arrived. One that does not read keeps
 * the device's copy and is kept as unread in the same transaction. Nothing
 * is written when the device is signed out, its cursor is no longer `from` (a
 * backup restored meanwhile set it back to the start, #441) or it now syncs
 * with another account: the caller reads again from where it is. Says whether
 * anything changed.
 */
export const applySynced = (
  changes: SyncedChange[],
  from: string,
  cursor: string,
  account: string,
): Promise<boolean> =>
  applyChanges(changes, from, (known) =>
    known.account === account && known.cursor === from
      ? { ...known, cursor }
      : null,
  );
/**
 * Applies what a page read again from `from` gives of the entries kept as
 * unread, at the version that did not read or a later one, and keeps
 * `from` as the last page read again; the cursor stays where it is.
 * Nothing is written when the device is signed out or now syncs with another
 * account than `account`.
 */
export const applyRechecked = (
  changes: SyncedChange[],
  from: string,
  account: string,
): Promise<boolean> =>
  applyChanges(
    changes,
    from,
    (known) =>
      known.account === account ? { ...known, recheckAfter: from } : null,
    true,
  );
function applyChanges(
  changes: SyncedChange[],
  from: string,
  next: (account: SyncAccount) => SyncAccount | null,
  rechecking = false,
): Promise<boolean> {
  return readWrite(
    [...STORES, SYNC_STORE],
    (tx) => {
      let changed = false;
      const sync = tx.objectStore(SYNC_STORE);
      const all = STORES.map((name) => tx.objectStore(name).getAll());
      const known = sync.get('account');
      let ready = 0;
      const apply = () => {
        const account: SyncAccount = {
          id: 'account',
          active: true,
          cursor: '',
          ...(known.result as SyncAccount | undefined),
        };
        const written = account.active ? next(account) : null;
        if (!written) return;
        const unread = new Map(
          (account.unread ?? []).map((entry) => [unreadKey(entry), entry]),
        );
        const rows = STORES.map(
          (_, index) =>
            new Map(
              (all[index].result as LibraryRow[]).map((row) => [row.id, row]),
            ),
        );
        for (const change of changes) {
          const index = STORES.indexOf(STORE_OF[change.kind]);
          const store = tx.objectStore(STORES[index]);
          const here = rows[index];
          const local = here.get(change.id);
          const key = unreadKey(change);
          const kept = unread.get(key);
          // Read again, a page gives only the unread entries, at the version
          // that did not read or a later one, never an earlier one; the
          // others came with the cursor. A later version replaces the
          // unread one.
          if (rechecking && (!kept || change.changedAt < kept.changedAt))
            continue;
          if (kept && kept.changedAt !== change.changedAt) unread.delete(key);
          const takes = takesSynced(local, change);
          if (!change.deleted && !change.entry) {
            // An entry that did not read keeps the device's copy and is
            // read again later, unless this device already has it.
            if (takes || (local && isPending(local)))
              unread.set(
                key,
                unread.get(key) ?? {
                  kind: change.kind,
                  id: change.id,
                  changedAt: change.changedAt,
                  from,
                },
              );
            continue;
          }
          // A later change made here wins; an unread entry it replaces is
          // settled only once the account keeps it (`confirmSent`).
          if (!takes) continue;
          unread.delete(key);
          if (change.deleted) {
            if (local) store.delete(change.id);
            here.delete(change.id);
            changed = true;
            continue;
          }
          if (!change.entry) continue;
          const owner = new Map(
            [...here.values()].flatMap((row) =>
              'key' in row ? [[row.key, row.id] as const] : [],
            ),
          );
          const taken = (key: string) =>
            (owner.get(key) ?? change.id) !== change.id;
          const name = freeName(change.entry.name, taken);
          const entry =
            name === change.entry.name
              ? {
                  ...change.entry,
                  changedAt: change.changedAt,
                  syncedAt: change.changedAt,
                }
              : {
                  ...change.entry,
                  name,
                  key: libraryKey(name),
                  ...('state' in change.entry
                    ? { state: { ...change.entry.state, name } }
                    : {}),
                  changedAt: apartFrom(
                    new Date().toISOString(),
                    change.changedAt,
                  ),
                  syncedAt: change.changedAt,
                };
          store.put(entry);
          here.set(change.id, entry);
          changed = true;
        }
        sync.put(withUnread(written, [...unread.values()]));
      };
      for (const request of [...all, known])
        request.onsuccess = () => {
          if (++ready === all.length + 1) apply();
        };
      return () => changed;
    },
    'synced',
  );
}
