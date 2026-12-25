import { meters, type Coord } from '../../src/core';
import {
  deleteFavorite,
  editFavorite,
  libraryChanges,
  libraryKey,
  listFavorites,
  restoreFavorite,
  saveFavorite,
  type Favorite,
  type FavoriteKind,
} from '../../src/saved-routes';
import { KeptStore, type KeptView } from './kept-store';

/** Meters within which a point is that favorite, as in src/library-ui.ts. */
const FAVORITE_HERE = 30;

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
  /** Keeps a place; a rejection says why it was not. */
  async add(
    name: string,
    kind: FavoriteKind,
    coord: Coord,
    place?: string,
  ): Promise<void> {
    await saveFavorite(name, coord, kind, place);
    await this.read();
  }
  /** Changes a favorite, unless it is gone meanwhile, which it says. */
  async change(
    id: string,
    name: string,
    kind: FavoriteKind,
    coord: Coord,
    place?: string,
  ): Promise<void> {
    const saved = await editFavorite(id, name, kind, coord, place);
    await this.read();
    if (!saved) throw new Error('This favorite was deleted in another tab.');
  }
  remove(id: string): Promise<void> {
    return this.take(deleteFavorite(id), restoreFavorite, {
      deleted: 'Favorite deleted.',
      restored: 'Favorite restored.',
      taken: 'A favorite with this name already exists.',
    });
  }
}
