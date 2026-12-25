import { BackupStore } from '../session/backup-store';
import { favorites, library } from './sessions';

/** The backup of what is saved, which only Settings and My account show. */
export const backup = new BackupStore(library, favorites);
