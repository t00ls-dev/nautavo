import { byId } from '../dom';

/** Import in the empty planner, `#start-import`: opens the field of Import in
 * the action bar. */
export function chooseFile(): void {
  byId('import').click();
}
