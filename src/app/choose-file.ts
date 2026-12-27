import { byId } from '../dom';
import { focusQuietly } from '../focus-ring';

/** Import in the empty planner, `#start-import`: opens the field of Import in
 * the action bar. */
export function chooseFile(): void {
  const field = byId('import');
  // Import stays: the focus is there when the route has taken the place of
  // the button pressed.
  focusQuietly(field);
  field.click();
}
