import { expect, it } from 'vitest';
import {
  canRestore,
  freeName,
  isPending,
  takesSynced,
  exportLibraryBackup,
  fromVersion1,
  libraryKey,
  parseLibraryBackup,
  type SavedRoute,
} from '../src/saved-routes';
import { favorite, record, route } from './library-fixture';
/** A backup as plain data, to break on purpose. */
interface EditableBackup {
  routes: { route: { steps: Record<string, unknown>[] } }[];
  favorites: Record<string, unknown>[];
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** Routes back from a backup holding `routes` and no favorites. */
const roundtrip = (routes: SavedRoute[]) =>
  parseLibraryBackup(exportLibraryBackup({ routes, favorites: [] })).routes;
it('roundtrips complete saved geometry, state and names in a portable backup', () => {
  expect(roundtrip([record()])).toEqual([record()]);
});
it('keeps favorites in a backup, and reads one without them', () => {
  const text = exportLibraryBackup({
    routes: [record()],
    favorites: [favorite()],
  });
  expect(JSON.parse(text)).toMatchObject({
    format: 'nautavo-library',
    version: 1,
  });
  expect(parseLibraryBackup(text)).toEqual({
    routes: [record()],
    favorites: [favorite()],
  });
  const routesOnly = JSON.stringify({
    format: 'nautavo-library',
    version: 1,
    routes: [record()],
  });
  expect(parseLibraryBackup(routesOnly)).toEqual({
    routes: [record()],
    favorites: [],
  });
});
it('refuses a backup of another format, the former route-gpx-library included', () => {
  const backup = JSON.parse(
    exportLibraryBackup({ routes: [record()], favorites: [] }),
  ) as { format: string };
  backup.format = 'route-gpx-library';
  expect(() => parseLibraryBackup(JSON.stringify(backup))).toThrow(
    'Invalid route backup.',
  );
});
it('rejects the whole backup when one favorite is malformed', () => {
  const backup = JSON.parse(
    exportLibraryBackup({
      routes: [record()],
      favorites: [favorite(), favorite('Work')],
    }),
  ) as EditableBackup;
  backup.favorites[1].coord = [95, 0];
  expect(() => parseLibraryBackup(JSON.stringify(backup))).toThrow(
    'Invalid favorite in the backup.',
  );
  backup.favorites[1] = { name: ' ', coord: [0, 0] };
  expect(() => parseLibraryBackup(JSON.stringify(backup))).toThrow(
    'Invalid favorite in the backup.',
  );
});
it('imports backups with old steps and with maneuver details, rejecting invalid ones', () => {
  const old = record();
  old.route = {
    ...route,
    steps: [{ name: 'Road', ref: '', distance: 2000, duration: 120 }],
  };
  expect(roundtrip([old])[0].route).toEqual(old.route);
  const current = record();
  current.route = {
    ...route,
    steps: [
      {
        name: 'Road',
        ref: '',
        distance: 2000,
        duration: 120,
        kind: 'turn',
        modifier: 'left',
        at: [-22.9, -43.1],
      },
      {
        name: 'Ring',
        ref: '',
        distance: 0,
        duration: 0,
        kind: 'roundabout',
        exit: 3,
      },
      {
        name: 'Unnamed road',
        ref: '',
        distance: 500,
        duration: 30,
        kind: 'fork',
        branch: 'RJ-071',
        toward: 'Ilha do Governador, Aeroporto Internacional',
      },
    ],
  };
  expect(roundtrip([current])[0].route).toEqual(current.route);
  const broken = JSON.parse(
    exportLibraryBackup({ routes: [old, current], favorites: [] }),
  ) as EditableBackup;
  broken.routes[1].route.steps[0].modifier = 'sideways';
  expect(() => parseLibraryBackup(JSON.stringify(broken))).toThrow(
    'Invalid saved route geometry.',
  );
  const badSign = JSON.parse(
    exportLibraryBackup({ routes: [current], favorites: [] }),
  ) as EditableBackup;
  (badSign.routes[0].route.steps[2] as { toward: unknown }).toward = ['A'];
  expect(() => parseLibraryBackup(JSON.stringify(badSign))).toThrow(
    'Invalid saved route geometry.',
  );
});
it('recognizes matching names without adding case or whitespace duplicates', () => {
  expect(libraryKey(' Weekend ')).toBe(libraryKey('WEEKEND'));
});
it('validates every imported record before allowing a batch import', () => {
  const invalid = {
    ...record(),
    route: {
      ...route,
      segments: [
        [
          [91, 0],
          [0, 0],
        ],
      ],
    },
  };
  expect(() =>
    parseLibraryBackup(
      JSON.stringify({
        format: 'nautavo-library',
        version: 1,
        routes: [record(), invalid],
      }),
    ),
  ).toThrow('geometry');
  expect(() => parseLibraryBackup('{}')).toThrow();
});
it('keeps the kind of a favorite, a place when absent, and rejects others', () => {
  const backup = JSON.parse(
    exportLibraryBackup({
      routes: [],
      favorites: [{ ...favorite(), kind: 'home' }, favorite('Gym')],
    }),
  ) as EditableBackup;
  delete backup.favorites[1].kind;
  expect(
    parseLibraryBackup(JSON.stringify(backup)).favorites.map((f) => f.kind),
  ).toEqual(['home', 'place']);
  backup.favorites[1].kind = 'castle';
  expect(() => parseLibraryBackup(JSON.stringify(backup))).toThrow(
    'Invalid favorite in the backup.',
  );
});
it("keeps a favorite's address, and rejects one too long", () => {
  const backup = JSON.parse(
    exportLibraryBackup({
      routes: [],
      favorites: [{ ...favorite(), place: 'Rua A, 10, Rio de Janeiro' }],
    }),
  ) as EditableBackup;
  expect(parseLibraryBackup(JSON.stringify(backup)).favorites[0].place).toBe(
    'Rua A, 10, Rio de Janeiro',
  );
  backup.favorites[0].place = 'x'.repeat(241);
  expect(() => parseLibraryBackup(JSON.stringify(backup))).toThrow(
    'Invalid favorite in the backup.',
  );
});

it('restores a deleted entry only to a free name (#205)', () => {
  expect(canRestore(undefined)).toBe(true);
  // Saved again under that name meanwhile: Undo leaves it as it is.
  expect(canRestore(record().id)).toBe(false);
});
it('keeps ids in a backup, but not the normalized name or the local change time', () => {
  const backup = JSON.parse(
    exportLibraryBackup({ routes: [record()], favorites: [favorite()] }),
  ) as { routes: object[]; favorites: object[] };
  for (const entry of [...backup.routes, ...backup.favorites]) {
    expect(entry).toHaveProperty('id');
    expect(entry).not.toHaveProperty('key');
    expect(entry).not.toHaveProperty('changedAt');
  }
});
it('gives the entries of a backup made before ids one each', () => {
  const { routes, favorites } = parseLibraryBackup(
    JSON.stringify({
      format: 'nautavo-library',
      version: 1,
      routes: [{ ...record(), id: 'weekend' }],
      favorites: [
        { ...favorite('Home'), id: 'home' },
        { ...favorite('Work'), id: 'work' },
      ],
    }),
  );
  const ids = [...routes, ...favorites].map((e) => e.id);
  for (const id of ids) expect(id).toMatch(UUID);
  expect(new Set(ids).size).toBe(3);
  expect(routes[0]).toMatchObject({
    key: 'weekend',
    changedAt: '2026-01-01T00:00:00Z',
  });
  expect(favorites.map((f) => f.key)).toEqual(['home', 'work']);
});
it('gives each entry of database version 1 an id, keeping everything else', () => {
  const old: Partial<SavedRoute> = { ...record(), id: 'weekend' };
  delete old.key;
  delete old.changedAt;
  const upgraded = fromVersion1(old as { id: string });
  // The key is the former id, and the last change the date it was saved.
  expect(upgraded).toEqual({
    ...record(),
    id: expect.stringMatching(UUID) as unknown,
  });
  expect(fromVersion1(old as { id: string }).id).not.toBe(upgraded.id);
});

it('keeps that directions were tried in a backup', () => {
  const tried = { ...record(), directionsChecked: true };
  expect(roundtrip([tried])).toEqual([tried]);
});
it('sends an entry or deletion mark until the account confirms its last change', () => {
  const saved = record();
  expect(isPending(saved)).toBe(true);
  expect(isPending({ ...saved, syncedAt: saved.changedAt })).toBe(false);
  expect(
    isPending({
      ...saved,
      changedAt: '2026-02-01T00:00:00Z',
      syncedAt: saved.changedAt,
    }),
  ).toBe(true);
  expect(
    isPending({ id: saved.id, deleted: true, changedAt: saved.changedAt }),
  ).toBe(true);
});
it("takes the account's copy unless the device changed it later", () => {
  const local = { ...record(), syncedAt: record().changedAt };
  const at = (changedAt: string) => ({ changedAt });
  expect(takesSynced(undefined, at('2026-01-01T00:00:00Z'))).toBe(true);
  expect(takesSynced(local, at('2026-03-01T00:00:00Z'))).toBe(true);
  // The same time, already confirmed: nothing to do.
  expect(takesSynced(local, at(local.changedAt))).toBe(false);
  // The same time, never confirmed: the answer to the device's send was lost.
  const unconfirmed = record();
  expect(takesSynced(unconfirmed, at(unconfirmed.changedAt))).toBe(true);
  const later = { ...local, changedAt: '2026-04-01T00:00:00Z' };
  expect(takesSynced(later, at('2026-03-01T00:00:00Z'))).toBe(false);
});
it('gives an entry arriving under a taken name the first free one', () => {
  const taken = new Set(['lisbon', 'lisbon (2)']);
  const isTaken = (key: string) => taken.has(key);
  expect(freeName('Porto', isTaken)).toBe('Porto');
  expect(freeName('Lisbon', isTaken)).toBe('Lisbon (3)');
  const long = 'x'.repeat(160);
  const free = freeName(long, (key) => key === long);
  expect(free).toHaveLength(160);
  expect(free.endsWith(' (2)')).toBe(true);
});
