import type { Activity } from '../../src/activity';
import type { ParsedTrack } from '../../src/core';
import { Store } from './store';

export interface ActivityView {
  open: Activity | null;
}

/**
 * The recorded activity open for viewing (#156), apart from the route being
 * edited, which stays as it is: its times and values are in this page's memory
 * alone, never stored, linked or sent.
 */
export class ActivityStore extends Store<ActivityView> {
  /** The file it came from, for Use as route. */
  private file: ParsedTrack | null = null;
  constructor() {
    super({ open: null });
  }
  get open(): Activity | null {
    return this.snapshot().open;
  }
  /** Shows the recording of a file. */
  take(activity: Activity, file: ParsedTrack, fileName: string): void {
    this.file = file;
    this.show({
      open: activity.name ? activity : { ...activity, name: fileName },
    });
  }
  /** Closes it, and answers the file it came from. */
  close(): ParsedTrack | null {
    const { file } = this;
    this.file = null;
    this.show({ open: null });
    return file;
  }
}
