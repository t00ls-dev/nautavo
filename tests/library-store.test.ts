import { beforeEach, expect, test, vi } from 'vitest';
import type { PlannerSession } from '../react/session/planner-session';
import { LibraryStore } from '../react/session/library-store';
import {
  libraryChanges,
  listSavedRoutes,
  syncAccount,
  type SavedRoute,
  type SyncAccount,
} from '../src/saved-routes';
import { record } from './library-fixture';

// The list of saved routes in the React app, which reads every point of every
// route: how often it does so while the account syncs.

vi.mock('../src/saved-routes', async (original) => ({
  ...(await original<typeof import('../src/saved-routes')>()),
  listSavedRoutes: vi.fn(),
  syncAccount: vi.fn(),
}));
const reads = vi.mocked(listSavedRoutes);
const account = vi.mocked(syncAccount);

/** The reads of the routes under way, each to be answered. */
let waiting: ((routes: SavedRoute[]) => void)[] = [];
const answer = (...names: string[]) =>
  waiting.shift()!(names.map((name) => ({ ...record(), name })));
const names = (library: LibraryStore) =>
  library.snapshot().rows?.map(({ name }) => name);

beforeEach(() => {
  waiting = [];
  reads.mockReset();
  reads.mockImplementation(
    () => new Promise((resolve) => waiting.push(resolve)),
  );
  account.mockReset();
  account.mockResolvedValue(undefined);
});

test('changes while the library is read are read once, after it, and what was read before is not shown', async () => {
  const library = new LibraryStore({} as PlannerSession);
  void library.start();
  for (let change = 0; change < 3; change++)
    libraryChanges.dispatchEvent(new Event('synced'));
  expect(reads).toHaveBeenCalledTimes(1);
  answer('Before');
  await vi.waitFor(() => expect(reads).toHaveBeenCalledTimes(2));
  expect(names(library)).toBeUndefined();
  answer('After');
  await vi.waitFor(() => expect(names(library)).toEqual(['After']));
  expect(reads).toHaveBeenCalledTimes(2);
});

test("the account's answer is shown without reading the routes again", async () => {
  const library = new LibraryStore({} as PlannerSession);
  void library.start();
  answer('Weekend');
  await vi.waitFor(() => expect(names(library)).toEqual(['Weekend']));
  const { id, changedAt } = record();
  account.mockResolvedValue({
    active: true,
    refused: [{ kind: 'route', id, changedAt, reason: 'quota' }],
  } as unknown as SyncAccount);
  libraryChanges.dispatchEvent(new Event('account'));
  await vi.waitFor(() =>
    expect([...library.snapshot().refusals.keys()]).toEqual([id]),
  );
  expect(reads).toHaveBeenCalledTimes(1);
});
