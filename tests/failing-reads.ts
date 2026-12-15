// Reads of the library that fail as blocked or broken storage would (#453),
// for the browser tests and the backup's simulation (tests/simulation.ts).

/** The library's stores whose reads can fail. */
export type Store = 'routes' | 'favorites';
/** The stores whose reads fail now, in the page (`failReads`). */
export type Failing = Set<string>;

/**
 * Runs in the page: every read of `stores` fails while `window.failing`
 * holds them, and writes still work. Self-contained, so a browser test can
 * pass it to `page.addInitScript`.
 */
export function failReads(stores: Store[]): void {
  const failing: Failing = new Set<string>(stores);
  Object.assign(window, { failing });
  const proto = IDBDatabase.prototype;
  const transaction = Object.getOwnPropertyDescriptor(proto, 'transaction')!
    .value as IDBDatabase['transaction'];
  Object.defineProperty(proto, 'transaction', {
    configurable: true,
    value(
      this: IDBDatabase,
      names: string | string[],
      mode?: IDBTransactionMode,
      options?: IDBTransactionOptions,
    ) {
      if (
        typeof names === 'string' &&
        failing.has(names) &&
        mode !== 'readwrite'
      )
        throw new DOMException('Storage failed', 'UnknownError');
      return Reflect.apply(transaction, this, [names, mode, options]);
    },
  });
}
