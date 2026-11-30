import { describe, expect, it } from 'vitest';
import { crossingRanges, crossings, crossingTotals } from '../src/crossings';
import type { EdgeRange } from '../src/road-attributes';

const edge = (from: number, to: number, extra: object = {}): EdgeRange => ({
  from,
  to,
  edge: { length: to - from, ...extra },
});

describe('crossings along the route (#39)', () => {
  const edges = [
    edge(0, 100),
    // A bridge in two edges is one bridge.
    edge(100, 150, { crossing: 'bridge' }),
    edge(150, 220, { crossing: 'bridge', node: 'toll' }),
    // Booths on both carriageways, a few meters apart, are one toll.
    edge(220, 230, { node: 'toll' }),
    edge(230, 300),
    edge(1000, 1400, { crossing: 'tunnel' }),
    edge(2000, 2600, { crossing: 'ferry', node: 'border' }),
    edge(2600, 2700, { node: 'gate' }),
  ];
  const list = crossings(edges);

  it('joins the edges of one crossing and keeps places apart', () => {
    expect(list).toEqual([
      { kind: 'bridge', from: 100, to: 220 },
      { kind: 'toll', from: 220, to: 220 },
      { kind: 'tunnel', from: 1000, to: 1400 },
      { kind: 'ferry', from: 2000, to: 2600 },
      { kind: 'border', from: 2600, to: 2600 },
      { kind: 'gate', from: 2700, to: 2700 },
    ]);
  });

  it('counts each kind in display order with its length', () => {
    expect(crossingTotals(list)).toEqual([
      { kind: 'bridge', label: 'Bridge', count: 1, length: 120 },
      { kind: 'tunnel', label: 'Tunnel', count: 1, length: 400 },
      { kind: 'ferry', label: 'Ferry', count: 1, length: 600 },
      { kind: 'toll', label: 'Toll', count: 1, length: 0 },
      { kind: 'gate', label: 'Gate', count: 1, length: 0 },
      { kind: 'border', label: 'Border', count: 1, length: 0 },
    ]);
  });

  it('colors the stretches and the rest of the route as road', () => {
    expect(crossingRanges(list, 3000)).toEqual([
      { from: 0, to: 100, kind: 'road' },
      { from: 100, to: 220, kind: 'bridge' },
      { from: 220, to: 1000, kind: 'road' },
      { from: 1000, to: 1400, kind: 'tunnel' },
      { from: 1400, to: 2000, kind: 'road' },
      { from: 2000, to: 2600, kind: 'ferry' },
      { from: 2600, to: 3000, kind: 'road' },
    ]);
  });

  it('finds nothing where nothing is mapped', () => {
    expect(crossings([edge(0, 500)])).toEqual([]);
    expect(crossingRanges([], 500)).toEqual([
      { from: 0, to: 500, kind: 'road' },
    ]);
  });
});
