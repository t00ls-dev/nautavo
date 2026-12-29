import { byId } from '../dom';
import { focusQuietly } from '../focus-ring';

/** The wait for the last choice asked for here to end. */
let choosing: AbortController | undefined;

/**
 * Import in the empty planner, `#start-import`: opens the field of Import in
 * the action bar. Given up, the choice leaves the focus on the button, which
 * Safari gives none when pressed.
 */
export function chooseFile(): void {
  const input = byId('import');
  choosing?.abort();
  choosing = new AbortController();
  const { signal } = choosing;
  const over = () => choosing?.abort();
  input.addEventListener('change', over, { signal });
  input.addEventListener(
    'cancel',
    () => {
      over();
      focusQuietly(byId('start-import'));
    },
    { signal },
  );
  input.click();
}
