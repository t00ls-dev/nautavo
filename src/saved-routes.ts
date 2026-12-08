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
/**
 * What every saved route and favorite carries so it can be synced later:
 * an `id` that stays through renames, its normalized name `key`, unique
 * among the entries that exist, and `changedAt`, the time of its last
 * write on this device of any kind (`updatedAt` is the date shown).
 */
interface LibraryEntry {
  id: string;
  key: string;
  changedAt: string;
}
/**
 * What a deleted entry leaves: its id and when it was deleted, with no name,
 * place or route. It has no `key`, so its name is free at once.
 */
interface Deleted {
  id: string;
  deleted: true;
  changedAt: string;
}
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
/** The index of the entries by normalized name (`key`). */
const BY_KEY = 'key';
/** A new entry's id. */
const newId = () => crypto.randomUUID();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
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
      const request = indexedDB.open(LIBRARY_DATABASE, 2);
      request.onupgradeneeded = (event) => {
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
 * Runs `work` in one readwrite transaction: what it reads and what it writes
 * cannot be split by another tab's write (#205). An error thrown by `work`
 * aborts the transaction and is the one reported.
 */
async function readWrite<T>(
  names: Store | Store[],
  work: (tx: IDBTransaction, fail: (error: unknown) => void) => () => T,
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
    tx.oncomplete = () => resolve(result());
    tx.onabort = () => reject(storageError(failure ?? tx.error));
    tx.onerror = () => reject(storageError(failure ?? tx.error));
  });
}
/**
 * Reads an entry and writes what `change` makes of it, in one transaction;
 * `change` returns undefined to write nothing, and is never given a deleted
 * entry. Resolves with what was written.
 */
function update<T extends LibraryEntry>(
  name: Store,
  id: string,
  change: (old: T | undefined) => T | undefined,
): Promise<T | undefined> {
  return readWrite(name, (tx, fail) => {
    const store = tx.objectStore(name);
    let written: T | undefined;
    const read = store.get(id);
    read.onsuccess = () => {
      try {
        const next = change(live(read.result as T | Deleted | undefined));
        if (next) {
          written = { ...next, changedAt: new Date().toISOString() };
          store.put(written);
        }
      } catch (error) {
        fail(error);
      }
    };
    return () => written;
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
 * Deletes an entry and returns it as it was, in one transaction; only the
 * mark of its deletion stays (`Deleted`).
 */
function take<T extends LibraryEntry>(
  name: Store,
  id: string,
): Promise<T | undefined> {
  return readWrite(name, (tx) => {
    const store = tx.objectStore(name);
    let taken: T | undefined;
    const read = store.get(id);
    read.onsuccess = () => {
      taken = live(read.result as T | Deleted | undefined);
      if (taken)
        store.put({
          id,
          deleted: true,
          changedAt: new Date().toISOString(),
        } satisfies Deleted);
    };
    return () => taken;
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
 * was taken meanwhile; says whether it did.
 */
function putBack(name: Store, record: LibraryEntry): Promise<boolean> {
  return readWrite(name, (tx) => {
    const store = tx.objectStore(name);
    let restored = false;
    const holder = store.index(BY_KEY).getKey(record.key);
    holder.onsuccess = () => {
      restored = canRestore(holder.result);
      if (restored)
        store.put({ ...record, changedAt: new Date().toISOString() });
    };
    return () => restored;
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
 * `ROUTE_NAME_TAKEN`.
 */
export async function saveNamedRoute(
  state: State,
  route: Route,
  replaces?: string,
): Promise<SavedRoute> {
  const name = state.name.trim();
  if (!validName(name)) throw new Error('Name your route before saving.');
  const key = libraryKey(name);
  const now = new Date().toISOString();
  return readWrite('routes', (tx, fail) => {
    const store = tx.objectStore('routes');
    let written: SavedRoute | undefined;
    const write = (old: SavedRoute | undefined) => {
      written = {
        id: old?.id ?? newId(),
        key,
        name,
        state: structuredClone({ ...state, name }),
        route: structuredClone(route),
        createdAt: old?.createdAt ?? now,
        updatedAt: now,
        changedAt: now,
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
    return () => written!;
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
  );
}

/** Remembers that directions could not be added, changing nothing else. */
export async function markDirectionsChecked(id: string): Promise<void> {
  await update<SavedRoute>('routes', id, (record) =>
    record ? { ...record, directionsChecked: true } : undefined,
  );
}

/** Deletes a saved route and returns it, so it can be restored. */
export const deleteSavedRoute = (id: string) => take<SavedRoute>('routes', id);
export const restoreSavedRoute = (record: SavedRoute) =>
  putBack('routes', record);
export async function listFavorites(): Promise<Favorite[]> {
  const rows = await entries<Favorite>('favorites');
  const rank = (f: Favorite) => FAVORITE_KINDS.indexOf(f.kind ?? 'place');
  return rows.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}
/** Saves a favorite; one with the same name is replaced, keeping its id. */
export async function saveFavorite(
  name: string,
  coord: Coord,
  kind: FavoriteKind = 'place',
  place?: string,
): Promise<Favorite> {
  const clean = name.trim();
  if (!validName(clean)) throw new Error('Name the favorite before saving.');
  if (!validCoord(coord)) throw new Error('Invalid favorite place.');
  const key = libraryKey(clean);
  const now = new Date().toISOString();
  return readWrite('favorites', (tx) => {
    const store = tx.objectStore('favorites');
    let written: Favorite | undefined;
    const named = byKey(store, key);
    named.onsuccess = () => {
      const old = named.result as Favorite | undefined;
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
/**
 * Changes a favorite's name, kind or place, keeping its id; refused when the
 * name is taken by another one.
 */
export async function editFavorite(
  id: string,
  name: string,
  kind: FavoriteKind,
  coord: Coord,
  place?: string,
): Promise<void> {
  const clean = name.trim();
  if (!validName(clean)) throw new Error('Name the favorite before saving.');
  if (!validCoord(coord)) throw new Error('Invalid favorite place.');
  const key = libraryKey(clean);
  await readWrite('favorites', (tx, fail) => {
    const store = tx.objectStore('favorites');
    const read = store.get(id);
    read.onsuccess = () => {
      const old = live(read.result as Favorite | Deleted | undefined);
      if (!old) return;
      const holder = store.index(BY_KEY).getKey(key);
      holder.onsuccess = () => {
        if (holder.result !== undefined && holder.result !== id) {
          fail(new Error('A favorite with this name already exists.'));
          return;
        }
        const now = new Date().toISOString();
        store.put({
          id,
          key,
          name: clean,
          coord: [coord[0], coord[1]],
          kind,
          ...placeOf(place),
          createdAt: old.createdAt,
          updatedAt: now,
          changedAt: now,
        } satisfies Favorite);
      };
    };
    return () => undefined;
  });
}
/** Deletes a favorite and returns it, so it can be restored. */
export const deleteFavorite = (id: string) => take<Favorite>('favorites', id);
export const restoreFavorite = (record: Favorite) =>
  putBack('favorites', record);

/** A backup's contents: saved routes and favorites. */
export interface Library {
  routes: SavedRoute[];
  favorites: Favorite[];
}
/**
 * An entry as a backup keeps it: the name gives its key again, and when it
 * last changed on this device is not part of it.
 */
function portable<T extends LibraryEntry>(entry: T) {
  const copy: Partial<T> = { ...entry };
  delete copy.key;
  delete copy.changedAt;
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
  const date = (value: unknown) =>
    typeof value === 'string' && Number.isFinite(Date.parse(value))
      ? value
      : now;
  const idOf = (value: unknown) =>
    typeof value === 'string' && UUID.test(value) ? value : newId();
  const routes = backup.routes.map((item) => {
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
    const updatedAt = date(row.updatedAt);
    return {
      id: idOf(row.id),
      key: libraryKey(name),
      name,
      state,
      route,
      createdAt: date(row.createdAt),
      updatedAt,
      changedAt: updatedAt,
    };
  });
  const favorites = (backup.favorites ?? []).map((item) => {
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
    const updatedAt = date(row.updatedAt);
    return {
      id: idOf(row.id),
      key: libraryKey(name),
      name,
      coord: [row.coord[0], row.coord[1]] as Coord,
      kind: row.kind ?? 'place',
      ...placeOf(row.place),
      createdAt: date(row.createdAt),
      updatedAt,
      changedAt: updatedAt,
    };
  });
  return { routes, favorites };
}
/**
 * Adds what the backup has and this device does not; entries whose names
 * already exist are kept as they are. An entry keeps its id unless this
 * device has another entry with it; one deleted here comes back. Returns
 * how many of each were added.
 */
export async function importLibraryBackup(
  library: Library,
): Promise<{ routes: number; favorites: number }> {
  // Entries are added in one transaction: a name already taken, by this
  // device's library or by another tab meanwhile, keeps its entry.
  const now = new Date().toISOString();
  return readWrite(['routes', 'favorites'], (tx) => {
    const added = { routes: 0, favorites: 0 };
    for (const name of STORES) {
      const store = tx.objectStore(name);
      for (const record of library[name]) {
        const here = store.get(record.id);
        here.onsuccess = () => {
          const row = here.result as LibraryEntry | Deleted | undefined;
          const entry = {
            ...record,
            id: live(row) ? newId() : record.id,
            changedAt: now,
          };
          const request =
            row && !live(row) ? store.put(entry) : store.add(entry);
          request.onsuccess = () => added[name]++;
          request.onerror = (event) => {
            // The name exists: skip it and keep the transaction. Any other
            // error aborts the whole import, so nothing is lost silently.
            if (request.error?.name !== 'ConstraintError') return;
            event.preventDefault();
            event.stopPropagation();
          };
        };
      }
    }
    return () => added;
  });
}
