import { activityOf } from '../activity';
import { track } from '../analytics';
import {
  importParsed,
  MAX_IMPORT_BYTES,
  readTrackFile,
  type ParsedTrack,
} from '../core';
import { notify } from '../snackbar';
import { activity, library, planner } from './sessions';

/** The file chosen last: one read slower does not come after it. */
let latest: File | undefined;
/** Takes away the last import's notice, once another import says otherwise. */
let outcome: () => void = () => undefined;

async function read(file: File): Promise<ParsedTrack> {
  // Before it is in memory, which the reader's own limit is too late for.
  if (file.size > MAX_IMPORT_BYTES)
    throw new Error('Choose a file smaller than 10 MB.');
  const bytes = await file.arrayBuffer().catch((cause: unknown) => {
    // Moved, deleted or not downloaded: the browser's words are its own.
    throw new Error('Something went wrong. Try again.', { cause });
  });
  return readTrackFile(new Uint8Array(bytes));
}
/** The file's track becomes the route, just as it is in the file. */
function adopt(parsed: ParsedTrack): void {
  const imported = importParsed(parsed);
  if (!planner.openTrack(imported)) return;
  library.forget();
  outcome();
  // Why each was left out is in the route's summary.
  const { far, overLimit } = imported.leftWaypoints;
  const left = far + overLimit;
  const without = left
    ? `, without ${left} ${left === 1 ? 'point' : 'points'} of the file`
    : '';
  outcome = notify({
    kind: 'info',
    message: `Route imported${without}. Edits recalculate only the changed sections.`,
  });
}

/**
 * Opens a GPX, FIT or TCX file: a recording with times as an activity, apart
 * from the route being edited, and any other as the route. It is read whole
 * first, so a file that is not good changes neither.
 */
export async function importFile(file: File): Promise<void> {
  latest = file;
  try {
    const parsed = await read(file);
    if (latest !== file) return;
    const { format } = parsed;
    const name = file.name.replace(/\.(gpx|fit|tcx)(\.gz)?$/i, '');
    const recording = activityOf(parsed);
    if (recording) {
      activity.take(recording, parsed, name);
      outcome();
      planner.say('Activity opened. Its times and values stay on this device.');
    } else {
      // Locked while the file was read: the route stays, and that is said.
      const { route } = planner.current;
      adopt(parsed);
      if (planner.current.route === route) return;
    }
    track('track_imported', {
      format: format.toLowerCase() as Lowercase<typeof format>,
    });
  } catch (error) {
    if (latest !== file) return;
    outcome();
    planner.say((error as Error).message, true);
  }
}
/** Use as route: the open activity's own file, without its times. */
export function importAsRoute(): void {
  const file = activity.close();
  try {
    if (file) adopt(file);
  } catch (error) {
    planner.say((error as Error).message, true);
  }
}
