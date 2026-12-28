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
  remove(id: string): Promise<void> {
    const shown = this.snapshot().all.find((favorite) => favorite.id === id);
    return this.take(deleteFavorite(id, shown?.changedAt), restoreFavorite, {
      deleted: 'Favorite deleted.',
      restored: 'Favorite restored.',
      taken: FAVORITE_NAME_TAKEN,
    });
  }
}
