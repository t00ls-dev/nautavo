import { describe, expect, it } from 'vitest';
import { append, extent } from '../src/arrays';

// Past the argument limit of engines: V8 fails between 100,000 and 130,000.
const LARGE = 250_000;

describe('array helpers for track-sized data (#450)', () => {
  it('find the extremes as Math.min and Math.max do, at any size', () => {
    const values = Array.from({ length: LARGE }, (_, i) => Math.sin(i) * i);
    expect(() => Math.max(...values)).toThrow(RangeError);
    const [low, high] = extent(values);
    expect(low).toBe(values.reduce((a, b) => Math.min(a, b)));
    expect(high).toBe(values.reduce((a, b) => Math.max(a, b)));
    expect(extent([])).toEqual([Math.min(), Math.max()]);
    expect(extent([3, NaN, 1])).toEqual([NaN, NaN]);
    expect(extent([-0, 2])).toEqual([-0, 2]);
  });
  it('append every item at the end, at any size', () => {
    const target = [-1];
    const items = Array.from({ length: LARGE }, (_, i) => i);
    expect(append(target, items)).toBe(target);
    expect(target).toHaveLength(LARGE + 1);
    expect(target.at(-1)).toBe(LARGE - 1);
  });
});
