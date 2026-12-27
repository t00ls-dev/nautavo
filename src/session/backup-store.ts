import {
  exportLibraryBackup,
  importLibraryBackup,
  parseLibraryBackup,
  syncAccount,
} from '../saved-routes';
import type { FavoritesStore } from './favorites-store';
import type { LibraryStore } from './library-store';
import { Store } from './store';

export interface BackupView {
  message: { text: string; error: boolean };
  /** There is something to save, or a failed read to try again. */
  available: boolean;
}
const READ_FAILED = 'Could not read all data. No backup was saved.';
const READ_AGAIN = 'All data was read. Tap Save backup again.';
/** Bytes a backup may have to be read. */
const MAX_BACKUP = 50_000_000;
const count = (n: number, one: string, many: string) =>
  n === 1 ? `1 ${one}` : `${n} ${many}`;

/**
 * The backup of the saved routes and the favorites. It is made only from both
 * lists as just read without error: what shows of one that failed is old
 * (#453).
 */
export class BackupStore extends Store<BackupView> {
  private failed = false;
  /** An import is under way, and its result is what is said. */
  private importing = false;
  constructor(
    private library: LibraryStore,
    private favorites: FavoritesStore,
  ) {
    super({ message: { text: '', error: false }, available: false });
    library.subscribe(() => this.follow());
    favorites.subscribe(() => this.follow());
    // Both may have been read already.
    this.follow();
  }
  private get lists() {
    return {
      routes: this.library.snapshot().routes ?? [],
      favorites: this.favorites.snapshot().all,
    };
  }
  private get reads(): (boolean | undefined)[] {
    return [this.library, this.favorites].map(
      (list) => list.snapshot().wasRead,
    );
  }
  private follow(): void {
    const { reads, lists } = this;
    const failed = reads.includes(false);
    const available =
      failed ||
      (!reads.includes(undefined) &&
        lists.routes.length + lists.favorites.length > 0);
    if (available !== this.snapshot().available) this.show({ available });
    // As it begins, with no tap, and gone once both are read: what an import
    // says meanwhile stays, and Save backup says it as it is tapped.
    if (failed && !this.failed && !this.importing) this.say(READ_FAILED, true);
    else if (!failed && this.snapshot().message.text === READ_FAILED)
      this.say('');
    this.failed = failed;
  }
  /** The same message again is left as it is, so it is not said twice. */
  private say(text: string, error = false): void {
    const { message } = this.snapshot();
    if (message.text !== text || message.error !== error)
      this.show({ message: { text, error } });
  }
  /**
   * The backup's text, made at once, or null: a list was not read. Both are
   * then read again, so that the next tap saves.
   */
  make(): string | null {
    if (this.reads.some((read) => read !== true)) {
      this.say(READ_FAILED, true);
      void Promise.all([this.library.read(), this.favorites.read()]).then(
        () => {
          if (this.reads.every((read) => read === true)) this.say(READ_AGAIN);
        },
      );
      return null;
    }
    if (this.snapshot().message.text === READ_AGAIN) this.say('');
    const { routes, favorites } = this.lists;
    return exportLibraryBackup({
      routes: [...routes],
      favorites: [...favorites],
    });
  }
  /** Adds what a backup has and this device has not. */
  async restore(file: File): Promise<void> {
    if (file.size > MAX_BACKUP) {
      this.say('Choose a backup smaller than 50 MB.', true);
      return;
    }
    this.importing = true;
    try {
      const { routes, favorites } = await importLibraryBackup(
        parseLibraryBackup(await file.text()),
      );
      // With a sign-in, what was added meets the account's copies at the next
      // sync, and their later changes win (#441).
      const synced =
        routes + favorites > 0 &&
        (await syncAccount().catch(() => undefined))?.active === true;
      const added = [
        `Imported ${count(routes, 'route', 'routes')}`,
        favorites ? ` and ${count(favorites, 'favorite', 'favorites')}` : '',
        '. Existing names were kept.',
        synced
          ? ' Newer changes on your account, deletions included, prevail.'
          : '',
      ];
      this.say(added.join(''));
      await Promise.all([this.library.read(), this.favorites.read()]);
    } catch {
      this.say('Could not import this route backup.', true);
    } finally {
      this.importing = false;
    }
  }
}
