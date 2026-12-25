/**
 * State kept outside React, which the components read as one value that is
 * replaced and never changed in place (`useStore` in react/app/use-store.ts).
 */
export abstract class Store<View extends object> {
  private listeners = new Set<() => void>();
  /**
   * `first` is what the page's HTML shows, made before anyone opened it: React
   * takes that HTML over as it is, and then shows the view of this visit.
   */
  constructor(
    private view: View,
    public first: View = view,
  ) {}
  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  readonly snapshot = (): View => this.view;
  protected show(change: Partial<View>): void {
    this.view = { ...this.view, ...change };
    for (const listener of [...this.listeners]) listener();
  }
}
