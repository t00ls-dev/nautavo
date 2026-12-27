import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { codeOf, syncedLine, syncNote } from '../src/account-words';
import { translate } from '../src/i18n';
import type { SyncAccount } from '../src/saved-routes';
import type { SyncOutcome, SyncReason } from '../src/sync';

// What My account says of the sync, from the device's record and what the
// page knows of its own syncs (docs/ACCOUNTS.md).

const EARLIER = '2026-12-20T12:00:00.000Z';
const AT = '2026-12-20T12:05:00.000Z';
const LATER = '2026-12-20T12:10:00.000Z';
const account = (lastSync?: string): SyncAccount => ({
  id: 'account',
  active: true,
  cursor: '',
  ...(lastSync ? { lastSync } : {}),
});
const ended = (reason?: SyncReason): SyncOutcome => ({
  state: reason ? 'unconfirmed' : 'done',
  ...(reason ? { reason } : {}),
  at: AT,
  onlyHere: [],
});

beforeAll(() => {
  vi.useFakeTimers({ now: new Date(LATER) });
});
afterAll(() => {
  vi.useRealTimers();
});

describe("the sync's line", () => {
  const line = (known: SyncAccount, outcome: SyncOutcome, syncing = false) =>
    syncedLine(known, outcome, syncing).text;

  it('says it is syncing only while the page is at it', () => {
    expect(line(account(AT), ended(), true)).toBe('Syncing…');
    const none: SyncOutcome = { state: 'pending', onlyHere: [] };
    expect(line(account(), none)).toBe('Not synced yet');
    expect(line(account(AT), none)).toMatch(/^Last synced at /);
  });

  it("confirms only the time of this page's own whole sync", () => {
    expect(line(account(AT), ended())).toMatch(/^Synced at /);
    expect(line(account(LATER), ended())).toMatch(/^Last synced at /);
    for (const reason of ['failed', 'limited', 'other-tab', 'changes'] as const)
      expect(line(account(EARLIER), ended(reason))).toMatch(/^Last synced at /);
  });
});

describe("Sync now's note", () => {
  it('says why a sync left something unconfirmed, in both languages', () => {
    const words = {
      failed: ['Did not finish. Try again.', 'Não terminou. Tente de novo.'],
      limited: [
        'Too many requests. Try later.',
        'Muitos pedidos. Tente depois.',
      ],
      'other-tab': [
        'Another tab was syncing',
        'Outra aba estava sincronizando',
      ],
      changes: ['Some changes not synced', 'Há alterações não sincronizadas'],
    } satisfies Record<SyncReason, [string, string]>;
    for (const [reason, [en, pt]] of Object.entries(words)) {
      const note = syncNote(
        account(EARLIER),
        ended(reason as SyncReason),
        false,
      );
      expect(note).toBe(en);
      expect(translate(en, 'pt')).toBe(pt);
    }
  });

  it('has nothing to say after a whole sync, of this page or a later one', () => {
    expect(syncNote(account(AT), ended(), false)).toBeNull();
    expect(syncNote(account(LATER), ended('other-tab'), false)).toBeNull();
    expect(syncNote(account(), ended('other-tab'), false)).not.toBeNull();
  });

  it('needs a connection first of all', () => {
    expect(syncNote(account(AT), ended(), true)).toBe('Needs a connection');
    expect(syncNote(account(), ended('failed'), true)).toBe(
      'Needs a connection',
    );
  });
});

describe("A code's field keeps", () => {
  it.each([
    ['', ''],
    ['012', '012'],
    ['0123456', '012345'],
    ['012 345', '012345'],
    ['01a 345', '01345'],
    ['no digits', ''],
    ['Expires in 10 minutes.\n012345\n', '012345'],
    ['1234567 012345', '012345'],
  ])('the digits of %j', (typed, code) => {
    expect(codeOf(typed)).toBe(code);
  });
});
