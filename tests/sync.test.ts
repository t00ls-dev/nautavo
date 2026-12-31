import { deflateSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { toBase64Url } from '../src/core';
import type { SavedRoute } from '../src/saved-routes';
import { setLanguage, translate } from '../src/i18n';
import {
  ACCOUNT_BYTES,
  ENTRY_BYTES,
  PUSH_CHANGES,
  readSpace,
} from '../src/sync-format';
import {
  batches,
  compareCursors,
  readSynced,
  rechecks,
  syncEntry,
} from '../src/sync';
import { spaceWords } from '../src/sync-words';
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

describe("the account's space", () => {
  const shown = (used: number) => {
    const words = spaceWords({ used, limit: ACCOUNT_BYTES });
    return [words.text, words.level];
  };

  it('turns orange at 70% and red at 90% of the exact bytes, whatever the kilobytes shown', () => {
    expect(shown(1_300_000)).toEqual(['1,300 KB of 2,000 KB', 'normal']);
    // 69.99% shows 1,399 KB, still green; 70% exactly turns orange.
    expect(shown(1_399_999)).toEqual(['1,399 KB of 2,000 KB', 'normal']);
    expect(shown(1_400_000)).toEqual(['1,400 KB of 2,000 KB', 'high']);
    expect(shown(1_799_999)).toEqual(['1,799 KB of 2,000 KB', 'high']);
    expect(shown(1_800_000)).toEqual(['1,800 KB of 2,000 KB', 'critical']);
    expect(shown(ACCOUNT_BYTES)).toEqual(['2,000 KB of 2,000 KB', 'critical']);
  });

  it('writes whole kilobytes cut down, under one as "< 1 KB" read in words, the limit only once reached', () => {
    const words = (used: number) => spaceWords({ used, limit: ACCOUNT_BYTES });
    expect(
      [0, 1, 999, 1_000, 1_999_999, ACCOUNT_BYTES].map((used) => {
        const { text, spoken, full } = words(used);
        return [text, spoken, full];
      }),
    ).toEqual([
      ['0 KB of 2,000 KB', '0 KB of 2,000 KB', false],
      ['< 1 KB of 2,000 KB', 'less than 1 KB of 2,000 KB', false],
      ['< 1 KB of 2,000 KB', 'less than 1 KB of 2,000 KB', false],
      ['1 KB of 2,000 KB', '1 KB of 2,000 KB', false],
      ['1,999 KB of 2,000 KB', '1,999 KB of 2,000 KB', false],
      ['2,000 KB of 2,000 KB', '2,000 KB of 2,000 KB', true],
    ]);
    expect(words(0).share).toBe(0);
    expect(words(1_300_000).share).toBe(0.65);
    // An account over a lowered limit fills the bar and no more.
    expect(words(2_100_000)).toEqual({
      text: '2,100 KB of 2,000 KB',
      spoken: '2,100 KB of 2,000 KB',
      share: 1,
      level: 'critical',
      full: true,
    });
  });

  it('reads in Portuguese with its thousands dot', () => {
    setLanguage('pt-BR');
    try {
      const pt = (used: number) => {
        const { text, spoken } = spaceWords({ used, limit: ACCOUNT_BYTES });
        return [translate(text, 'pt-BR'), translate(spoken, 'pt-BR')];
      };
      expect(pt(0)).toEqual(['0 KB de 2.000 KB', '0 KB de 2.000 KB']);
      expect(pt(999)).toEqual([
        '< 1 KB de 2.000 KB',
        'menos de 1 KB de 2.000 KB',
      ]);
      expect(pt(100_000)).toEqual(['100 KB de 2.000 KB', '100 KB de 2.000 KB']);
      expect(pt(1_999_999)[0]).toBe('1.999 KB de 2.000 KB');
      expect(pt(ACCOUNT_BYTES)[0]).toBe('2.000 KB de 2.000 KB');
    } finally {
      setLanguage('en-US');
    }
  });

  it('takes from an answer only two whole numbers of bytes', () => {
    expect(readSpace({ used: 10, limit: ACCOUNT_BYTES })).toEqual({
      used: 10,
      limit: ACCOUNT_BYTES,
    });
    for (const value of [
      undefined,
      null,
      {},
      { used: -1, limit: 2 },
      { used: 1, limit: 0 },
      { used: 1.5, limit: 2 },
      { used: '1', limit: 2 },
    ])
      expect(readSpace(value)).toBeUndefined();
  });
});
