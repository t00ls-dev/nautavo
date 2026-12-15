/**
 * Array helpers for track-sized data. Engines limit how many arguments a call
 * may take (V8 fails between 100,000 and 130,000), so `Math.min(...values)`
 * and `push(...items)` throw on a long track (#450); these loop instead.
 */

/**
 * The lowest and highest of `values`, as `Math.min(...values)` and
 * `Math.max(...values)` give them: `[Infinity, -Infinity]` when empty, NaN
 * when any value is NaN.
 */
export function extent(values: Iterable<number>): [number, number] {
  let low = Infinity,
    high = -Infinity;
  for (const value of values) {
    if (Number.isNaN(value)) return [NaN, NaN];
    if (value < low) low = value;
    if (value > high) high = value;
  }
  return [low, high];
}

/** Adds `items` at the end of `target`, as `target.push(...items)` does. */
export function append<T>(target: T[], items: Iterable<T>): T[] {
  for (const item of items) target.push(item);
  return target;
}
