import { meters, type Coord } from '../core';
import {
  deleteFavorite,
  editFavorite,
  FAVORITE_NAME_TAKEN,
  libraryChanges,
  libraryKey,
  listFavorites,
  restoreFavorite,
  saveFavorite,
  type Favorite,
  type FavoriteKind,
  type SeenFavorite,
} from '../saved-routes';
import { count } from './count';
import { KeptStore, type KeptView } from './kept-store';

/** Meters within which a point is that favorite. */
const FAVORITE_HERE = 30;

/**
 * What a refused write says: why, when Nautavo knows; the browser's own words
 * for a failed storage (a DOMException) say it in no language of the page.
 */
function refusal(error: unknown): never {
  throw error instanceof DOMException
    ? new Error('Could not save the favorite on this device.', { cause: error })
    : error;
}

/** What an Undo did: how many came back, and the names of those that did not,
 * as another favorite has the name or as the storage failed. */
interface Undone {
  restored: number;
  taken: string[];
  failed: string[];
}
const deletedWords = (n: number) =>
  n === 1 ? 'Favorite deleted.' : `${n} favorites deleted.`;
const undoneWords = ({ restored, taken, failed }: Undone) =>
  [
    restored && `${count(restored, 'favorite', 'favorites')} restored.`,
    taken.length && `Could not restore, name in use: ${taken.join(', ')}.`,
    failed.length && `Could not restore, storage failed: ${failed.join(', ')}.`,
  ]
    .filter(Boolean)
    .join(' ');

export interface FavoritesView extends KeptView {
  all: readonly Favorite[];
}

/**
 * The favorite places kept on this device, as Saved lists them and the fields
 * of the points offer them.
 */
export class FavoritesStore extends KeptStore<FavoritesView> {
  protected readonly unreadable = 'Could not access favorites.';
  protected readonly refused = 'Could not access favorites.';
  /** What the Undo showing brings back, the last deleted first. */
  private deleted: readonly Favorite[] = [];
  /** Ends once the last Undo pressed did what it could. */
  private restoring = Promise.resolve();
  constructor() {
    super({
      all: [],
      message: { text: '', error: false },
      wasRead: undefined,
    });
  }
  start(): void {
    libraryChanges.addEventListener('synced', () => void this.read());
    void this.read();
  }
  protected async load(): Promise<Partial<FavoritesView>> {
    return { all: await listFavorites() };
  }
  at(coord: Coord): Favorite | undefined {
    return this.snapshot().all.find(
      (favorite) => meters(favorite.coord, coord) <= FAVORITE_HERE,
    );
  }
  /** Those whose name has what is typed. */
  matching(typed: string): readonly Favorite[] {
    const key = libraryKey(typed);
    return this.snapshot().all.filter((favorite) => favorite.key.includes(key));
  }
  /** Keeps a place, over `replaces` when it has the name; a rejection says why
   * it was not. */
  async add(
    name: string,
    kind: FavoriteKind,
    coord: Coord,
    place?: string,
    replaces?: SeenFavorite,
  ): Promise<void> {
    try {
      await saveFavorite(name, coord, kind, place, replaces).catch(refusal);
    } finally {
      // Refused, it may be for one that another tab saved: the list shows it.
      await this.read();
    }
  }
  /** Changes a favorite from what it was when its edit opened, unless it is
   * gone meanwhile, which it says. */
  async change(
    { id, changedAt }: SeenFavorite,
    name: string,
    kind: FavoriteKind,
    coord: Coord,
    place?: string,
  ): Promise<void> {
    const saved = await editFavorite(
      id,
      name,
      kind,
      coord,
      place,
      changedAt,
    ).catch(refusal);
    await this.read();
    if (!saved) throw new Error('This favorite was deleted in another tab.');
  }
  /** Deletes a favorite. Those deleted while an Undo shows join it. */
  async remove(id: string): Promise<void> {
    const shown = this.snapshot().all.find((favorite) => favorite.id === id);
    try {
      const favorite = await deleteFavorite(id, shown?.changedAt);
      // What an Undo pressed meanwhile did is said first, not over this one.
      await this.restoring;
      if (favorite) {
        const joined = this.snapshot().message.undo ? this.deleted : [];
        // One the account brought back and deleted again counts once.
        const others = joined.filter(({ id }) => id !== favorite.id);
        const deleted = [favorite, ...others];
        this.deleted = deleted;
        this.offerUndo(deletedWords(deleted.length), () => {
          this.restoring = this.restore(deleted);
        });
      }
      await this.read();
    } catch {
      const { message } = this.snapshot();
      if (!message.undo) return this.say(this.refused, true);
      // The Undo of the others stays, with the time it has left.
      const text = `${deletedWords(this.deleted.length)} Another could not be deleted.`;
      this.show({ message: { ...message, text } });
    }
  }
  /** Puts back each of `deleted` that can be, and says which could not. The
   * last deleted comes first: of two with one name, it is the one to stay. */
  private async restore(deleted: readonly Favorite[]): Promise<void> {
    const undone: Undone = { restored: 0, taken: [], failed: [] };
    for (const favorite of deleted)
      try {
        if (await restoreFavorite(favorite)) undone.restored++;
        else undone.taken.push(favorite.name);
      } catch {
        undone.failed.push(favorite.name);
      }
    const { restored, taken } = undone;
    if (deleted.length > 1)
      this.say(undoneWords(undone), restored < deleted.length);
    else if (restored) this.say('Favorite restored.');
    else this.say(taken.length ? FAVORITE_NAME_TAKEN : this.refused, true);
    await this.read();
  }
}
