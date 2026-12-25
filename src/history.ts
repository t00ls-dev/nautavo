/** In-memory snapshots. No locations are persisted outside the route URL. */
export class UndoHistory<T, A = unknown> {
  private past: { value: T; attachment?: A }[] = [];
  /** Undone snapshots, the next one to redo last; a new change drops them. */
  private future: { value: T; attachment?: A }[] = [];
  private present: { value: T; attachment?: A };
  constructor(
    initial: T,
    private limit = 50,
  ) {
    this.present = { value: structuredClone(initial) };
  }
  get canUndo(): boolean {
    return this.past.length > 0;
  }
  get canRedo(): boolean {
    return this.future.length > 0;
  }
  /** What was attached to the current snapshot, such as the route shown for it. */
  get attachment(): A | undefined {
    return this.present.attachment;
  }
  /** The current snapshot, to tell when undo goes back past it. */
  get mark(): object {
    return this.present;
  }
  /**
   * Another step, unless nothing changed. `always` is for a change the value
   * does not tell, such as another road through the same points.
   */
  record(next: T, always = false): void {
    if (!always && JSON.stringify(next) === JSON.stringify(this.present.value))
      return;
    this.past.push(this.present);
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
    this.present = { value: structuredClone(next) };
  }
  /** Replaces the current snapshot's value, as the same undo step. */
  amend(next: T): void {
    this.present.value = structuredClone(next);
  }
  /** Stores a reference (not a copy) with the current snapshot; it is released with the snapshot. */
  attach(attachment: A): void {
    this.present.attachment = attachment;
  }
  undo(): T | null {
    const previous = this.past.pop();
    if (previous === undefined) return null;
    this.future.push(this.present);
    this.present = previous;
    return structuredClone(previous.value);
  }
  redo(): T | null {
    const next = this.future.pop();
    if (next === undefined) return null;
    this.past.push(this.present);
    this.present = next;
    return structuredClone(next.value);
  }
}
