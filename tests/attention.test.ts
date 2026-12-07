import { describe, expect, it } from 'vitest';
import { attentionRanges, attentionStretches } from '../src/attention';

describe('the stretches worth a look before leaving (#43)', () => {
  it('reads each kind from the ranges of Grade, Surface and Daylight, joined in route order', () => {
    expect(
      attentionStretches({
        grade: [
          { from: 500, to: 700, kind: 'steep-up' },
          { from: 0, to: 100, kind: 'steep-down' },
          { from: 100, to: 200, kind: 'steep-up' },
          { from: 200, to: 500, kind: 'up' },
          { from: 650, to: 900, kind: 'steep-down' },
          { from: 300, to: 300, kind: 'steep-up' },
        ],
        surface: [
          { from: 0, to: 400, kind: 'paved' },
          { from: 400, to: 600, kind: 'unpaved' },
          { from: 600, to: 900, kind: 'unknown' },
        ],
        daylight: null,
      }),
    ).toEqual({
      steep: [
        { from: 0, to: 200 },
        { from: 500, to: 900 },
      ],
      unpaved: [{ from: 400, to: 600 }],
      night: [],
      'no-data': [{ from: 600, to: 900 }],
    });
  });

  it('draws the first kind in legend order where stretches overlap, the rest as road', () => {
    expect(
      attentionRanges(
        {
          night: [{ from: 0, to: 600 }],
          steep: [{ from: 200, to: 300 }],
          unpaved: [{ from: 250, to: 800 }],
        },
        1000,
      ),
    ).toEqual([
      { from: 0, to: 200, kind: 'night' },
      { from: 200, to: 300, kind: 'steep' },
      { from: 300, to: 800, kind: 'unpaved' },
      { from: 800, to: 1000, kind: 'road' },
    ]);
  });

  it('keeps the whole route as road when nothing needs attention', () => {
    expect(attentionRanges({ steep: [], night: [] }, 1500)).toEqual([
      { from: 0, to: 1500, kind: 'road' },
    ]);
  });

  it('shows stretches without surface data, below every other kind', () => {
    expect(
      attentionRanges(
        {
          'no-data': [{ from: 0, to: 400 }],
          night: [{ from: 300, to: 500 }],
        },
        500,
      ),
    ).toEqual([
      { from: 0, to: 300, kind: 'no-data' },
      { from: 300, to: 500, kind: 'night' },
    ]);
  });
});
