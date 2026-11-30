import { describe, expect, it } from 'vitest';
import { qrCode } from '../src/qr';

/** Rows of a grid, dark modules as #. */
const rows = (grid: boolean[][]) =>
  grid.map((row) => row.map((dark) => (dark ? '#' : '.')).join(''));

describe('QR code (#25)', () => {
  it('encodes a link as a reference encoder does (version 2, level M, mask 1)', () => {
    // From segno 1.6.6 with spec padding, kept as the expected grid.
    expect(rows(qrCode('https://nautavo.com/', 1)!)).toEqual([
      '#######.###.#.#...#######',
      '#.....#...#####.#.#.....#',
      '#.###.#.#.##.#..#.#.###.#',
      '#.###.#..###.##...#.###.#',
      '#.###.#....##.#...#.###.#',
      '#.....#.##..#.#...#.....#',
      '#######.#.#.#.#.#.#######',
      '..............###........',
      '#.#...##..#.#.#.#..#..#.#',
      '#.#.#..##..###.#..##.#.##',
      '###.###..###...#.###.##.#',
      '.#.#...##.###.####.###...',
      '.#..#.#.#.#..##.#.##....#',
      '..#..#.##.#..#.#####...##',
      '########.###...##.#..##.#',
      '...##........#.###.###...',
      '##.#.####.####.######..#.',
      '........#...#..##...#...#',
      '#######.###.###.#.#.#...#',
      '#.....#..####.###...#....',
      '#.###.#...#..########...#',
      '#.###.#......###.#..#.##.',
      '#.###.#.#.##...##..###.##',
      '#.....#...#..#..##.##....',
      '#######.#..###..###..#..#',
    ]);
  });

  it('grows to the version a long link needs', () => {
    const long = `https://nautavo.com/#v2=${'x'.repeat(560)}`;
    const grid = qrCode(long)!;
    // 584 bytes need version 19 at level M (as the reference encoder
    // chooses): 19 × 4 + 17 modules a side.
    expect(grid).toHaveLength(93);
    expect(grid.every((row) => row.length === 93)).toBe(true);
  });

  it('gives up past version 40', () => {
    expect(qrCode('x'.repeat(2400))).toBeNull();
  });
});
