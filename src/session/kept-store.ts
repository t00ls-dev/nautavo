import { afterShown } from '../shown-time';
import { Store } from './store';

/** What a list says of the last thing done to it. */
interface ListMessage {
  text: string;
  error: boolean;
  /** Takes a deletion back, for as long as the message is there. */
  undo?: () => void;
}
export interface KeptView {
  message: ListMessage;
  /** Whether the last read went well; undefined until the first one ends. */
  wasRead: boolean | undefined;
}
/** Milliseconds Undo stays after a deletion, those the page is shown for. */
const UNDO_TIME = 8000;

/**
 * A list kept in this device's library: read again as it changes, where a
 * failed read keeps what was read before, and with an Undo for deletions.
 */
export abstract class KeptStore<View extends KeptView> extends Store<View> {
  /** The read under way, and whether the list changed since it began. */
  private reading: Promise<void> | undefined;
  private changed = false;
  /** Ends the wait of the Undo showing. */
  private endUndo: () => void = () => undefined;
  /** Reads what is kept now, as a change of the view. */
  protected abstract load(): Promise<Partial<View>>;
  /** What is said while the list cannot be read, and of what fails in it. */
  protected abstract readonly unreadable: string;
  protected abstract readonly refused: string;

  /**
   * Reads the list, one read at a time: a change meanwhile is read right
   * after, and what was read before it is not shown.
   */
  read(): Promise<void> {
    this.changed = true;
    return (this.reading ??= this.readAll());
  }
  /** Once no read is under way. */
  protected async settled(): Promise<void> {
    while (this.reading) await this.reading;
  }
  private async readAll(): Promise<void> {
    let change: Partial<View> | undefined;
    while (this.changed) {
      this.changed = false;
      change = await this.load().catch(() => undefined);
    }
    this.reading = undefined;
    const failed = this.snapshot().wasRead === false;
    if (change) {
      this.show({ ...change, wasRead: true });
      // Only its own message goes: what was done meanwhile stays said.
      if (failed && this.snapshot().message.text === this.unreadable)
        this.say('');
    } else {
      this.show({ wasRead: false } as Partial<View>);
      // An Undo is not taken away: this is said once it leaves.
      if (!this.snapshot().message.undo) this.say(this.unreadable, true);
    }
  }
  say(text: string, error = false, undo?: () => void): void {
    this.endUndo();
    const message = { text, error, ...(undo ? { undo } : {}) };
    this.show({ message } as Partial<View>);
  }
  /** Says what was deleted, with an Undo for its time, pressed once. */
  protected offerUndo(text: string, undo: () => void): void {
    const press = () => {
      // Once: the button goes with the message, which a second press may beat.
      if (this.snapshot().message.undo !== press) return;
      this.say('');
      undo();
    };
    this.say(text, false, press);
    this.endUndo = afterShown(UNDO_TIME, () => {
      const unread = this.snapshot().wasRead === false;
      this.say(unread ? this.unreadable : '', unread);
    });
  }
  /** Deletes an entry, and offers to put it back. */
  protected async take<Entry>(
    deletion: Promise<Entry | undefined>,
    restore: (entry: Entry) => Promise<boolean>,
    words: { deleted: string; restored: string; taken: string },
  ): Promise<void> {
    try {
      const deleted = await deletion;
      if (deleted) {
        const undo = async () => {
          const restored = await restore(deleted);
          this.say(restored ? words.restored : words.taken, !restored);
          await this.read();
        };
        this.offerUndo(words.deleted, () => {
          undo().catch(() => this.say(this.refused, true));
        });
      }
      await this.read();
    } catch {
      this.say(this.refused, true);
    }
  }
}
