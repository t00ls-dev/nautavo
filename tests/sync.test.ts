import { deflateSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { toBase64Url } from '../src/core';
import type { SavedRoute } from '../src/saved-routes';
import { ENTRY_BYTES, PUSH_CHANGES } from '../src/sync-format';
import {
  batches,
  compareCursors,
  readSynced,
  rechecks,
  syncEntry,
} from '../src/sync';
import { bodyOf, favorite, record, uuid } from './library-fixture';

describe('synced entries', () => {
  it('travel compressed and arrive checked as they left', () => {
    const route = { ...record(), syncedAt: record().changedAt };
    const sent = syncEntry('route', route);
    expect(sent).toMatchObject({
      id: route.id,
      kind: 'route',
      changedAt: route.changedAt,
      deleted: false,
    });
    // The device's confirmation does not travel in the body.
    const kept: SavedRoute = { ...route };
    delete kept.syncedAt;
    expect(readSynced(sent).entry).toEqual(kept);
    const place = favorite();
    expect(readSynced(syncEntry('favorite', place)).entry).toEqual(place);
  });

  it('send a deletion as a mark with no entry', () => {
    const mark = {
      id: uuid(1),
      deleted: true as const,
      changedAt: '2026-01-02T00:00:00Z',
    };
    expect(syncEntry('route', mark)).toEqual({
      id: uuid(1),
      kind: 'route',
      changedAt: mark.changedAt,
      deleted: true,
    });
    expect(readSynced(syncEntry('route', mark))).toEqual({
      id: uuid(1),
      kind: 'route',
      changedAt: mark.changedAt,
      deleted: true,
    });
  });

  it('come without their entry when they do not read', () => {
    const sent = syncEntry('route', record());
    const bodies = [
      'not base64url!',
      bodyOf('{"name": 1}'),
      // Another entry's id inside.
      bodyOf(JSON.stringify({ ...record(), id: uuid(9) })),
      // A route body read as a favorite.
      sent.body!,
    ];
    for (const [index, body] of bodies.entries())
      expect(
        readSynced({ ...sent, kind: index === 3 ? 'favorite' : 'route', body })
          .entry,
      ).toBeUndefined();
  });

  it('drop a body that inflates past 50 MB', () => {
    const bomb = toBase64Url(deflateSync(new Uint8Array(50_000_001)));
    expect(
      readSynced({ ...syncEntry('route', record()), body: bomb }).entry,
    ).toBeUndefined();
  });
});

describe('sending', () => {
  const change = (bytes: number) => ({
    entry: {
      id: uuid(bytes),
      kind: 'route' as const,
      changedAt: '2026-01-01T00:00:00Z',
      deleted: false,
      body: 'A'.repeat(Math.ceil((bytes * 4) / 3)),
    },
  });

  it('groups changes within the bytes and count of a request', () => {
    expect(
      batches([change(100_000), change(100_000), change(100_000)]).map(
        (group) => group.length,
      ),
    ).toEqual([2, 1]);
    // An entry larger than a page goes alone.
    expect(
      batches([change(10), change(ENTRY_BYTES), change(10)]).map(
        (group) => group.length,
      ),
    ).toEqual([1, 1, 1]);
    const many = Array.from({ length: PUSH_CHANGES + 1 }, () => change(10));
    expect(batches(many).map((group) => group.length)).toEqual([
      PUSH_CHANGES,
      1,
    ]);
  });
});

describe('reading again', () => {
  const page = (n: number) => `${n}:${uuid(n)}`;
  const unread = (...pages: string[]) => pages.map((from) => ({ from }));

  it('orders cursors as the account orders its changes', () => {
    expect(
      [page(10), '', `2:${uuid(9)}`, `2:${uuid(3)}`].sort(compareCursors),
    ).toEqual(['', `2:${uuid(3)}`, `2:${uuid(9)}`, page(10)]);
  });

  it('reads at most three pages, each once, and goes round from the last', () => {
    const all = unread('', page(1), page(1), page(2), page(3), page(4));
    expect(rechecks(all)).toEqual(['', page(1), page(2)]);
    expect(rechecks(all, page(2))).toEqual([page(3), page(4), '']);
    expect(rechecks(all, page(4))).toEqual(['', page(1), page(2)]);
    // A page read last that has since been settled still sets the turn.
    expect(rechecks(unread(page(1), page(5)), page(3))).toEqual([
      page(5),
      page(1),
    ]);
    expect(rechecks([])).toEqual([]);
  });
});
