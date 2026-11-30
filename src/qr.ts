/**
 * QR codes for the printed route's link (#25): byte mode, error correction
 * level M, the smallest version (1 to 40) that holds the text and the mask
 * with the lowest penalty, as ISO/IEC 18004 specifies. Pure: the result is
 * the grid of dark modules, drawn by the caller.
 */

/** Error correction codewords per block, level M, by version (index 0 unused). */
const ECC_PER_BLOCK = [
  -1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26,
  26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
  28, 28, 28,
];
/** Error correction blocks, level M, by version (index 0 unused). */
const BLOCKS = [
  -1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17,
  18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
];
/** Level M's two format bits. */
const LEVEL_M = 0;

/** Modules of a version that hold data and error correction bits. */
function rawModules(version: number): number {
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const align = Math.floor(version / 7) + 2;
    result -= (25 * align - 10) * align - 55;
    if (version >= 7) result -= 36;
  }
  return result;
}

/** Data codewords a version holds at level M. */
const dataCodewords = (version: number) =>
  Math.floor(rawModules(version) / 8) -
  ECC_PER_BLOCK[version] * BLOCKS[version];

/** Product of two GF(256) elements, modulo x^8 + x^4 + x^3 + x^2 + 1. */
function multiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function rsDivisor(degree: number): number[] {
  const result = new Array<number>(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = multiply(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = multiply(root, 0x02);
  }
  return result;
}

function rsRemainder(data: number[], divisor: number[]): number[] {
  const result = divisor.map(() => 0);
  for (const b of data) {
    const factor = b ^ result.shift()!;
    result.push(0);
    divisor.forEach((coef, i) => (result[i] ^= multiply(coef, factor)));
  }
  return result;
}

/** Positions of a version's alignment patterns along each axis. */
function alignmentPositions(version: number, size: number): number[] {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const step =
    version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const result = [6];
  for (let pos = size - 7; result.length < count; pos -= step)
    result.splice(1, 0, pos);
  return result;
}

/**
 * The QR code of `text` (UTF-8) as rows of dark (true) and light modules,
 * without the quiet zone, or null when it is too long for version 40.
 */
export function qrCode(text: string, forcedMask?: number): boolean[][] | null {
  const bytes = new TextEncoder().encode(text);
  let version = 1;
  const bitsFor = (v: number) => 4 + (v < 10 ? 8 : 16) + bytes.length * 8;
  while (version <= 40 && bitsFor(version) > dataCodewords(version) * 8)
    version++;
  if (version > 40) return null;
  const capacity = dataCodewords(version) * 8;

  // The data bits: byte mode, the count, the bytes, terminator and padding.
  const bits: number[] = [];
  const append = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  append(0b0100, 4);
  append(bytes.length, version < 10 ? 8 : 16);
  for (const b of bytes) append(b, 8);
  append(0, Math.min(4, capacity - bits.length));
  append(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11)
    append(pad, 8);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8)
    data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

  // Split into blocks, add error correction and interleave.
  const blocks = BLOCKS[version],
    ecLength = ECC_PER_BLOCK[version];
  const total = Math.floor(rawModules(version) / 8);
  const shortBlocks = blocks - (total % blocks);
  const shortLength = Math.floor(total / blocks);
  const divisor = rsDivisor(ecLength);
  const parts: number[][] = [];
  for (let i = 0, k = 0; i < blocks; i++) {
    const size = shortLength - ecLength + (i < shortBlocks ? 0 : 1);
    const block = data.slice(k, k + size);
    k += size;
    const ecc = rsRemainder(block, divisor);
    if (i < shortBlocks) block.push(0);
    parts.push([...block, ...ecc]);
  }
  const codewords: number[] = [];
  for (let i = 0; i < parts[0].length; i++)
    parts.forEach((block, j) => {
      // Short blocks have no codeword at the padded position.
      if (i !== shortLength - ecLength || j >= shortBlocks)
        codewords.push(block[i]);
    });

  // The grid: function patterns first, marked so data skips them.
  const size = version * 4 + 17;
  const modules = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false),
  );
  const fixed = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false),
  );
  const set = (x: number, y: number, dark: boolean) => {
    modules[y][x] = dark;
    fixed[y][x] = true;
  };
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  const finder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx,
          y = cy + dy;
        if (x < 0 || x >= size || y < 0 || y >= size) continue;
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        set(x, y, d !== 2 && d !== 4);
      }
  };
  finder(3, 3);
  finder(size - 4, 3);
  finder(3, size - 4);
  const align = alignmentPositions(version, size);
  for (const [i, ax] of align.entries())
    for (const [j, ay] of align.entries()) {
      // Not over the three finders.
      if (
        (i === 0 && j === 0) ||
        (i === 0 && j === align.length - 1) ||
        (i === align.length - 1 && j === 0)
      )
        continue;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++)
          set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  const drawFormat = (mask: number) => {
    const value = (LEVEL_M << 3) | mask;
    let rem = value;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const format = ((value << 10) | rem) ^ 0x5412;
    const bit = (i: number) => ((format >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  drawFormat(0);
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const value = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const dark = ((value >>> i) & 1) !== 0;
      const a = size - 11 + (i % 3),
        b = Math.floor(i / 3);
      set(a, b, dark);
      set(b, a, dark);
    }
  }

  // The codewords, in the zigzag of two-module columns from the bottom right.
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++)
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (fixed[y][x] || i >= codewords.length * 8) continue;
        modules[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0;
        i++;
      }
  }

  const masked = (mask: number) => {
    const grid = modules.map((row) => [...row]);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        if (fixed[y][x]) continue;
        const invert = [
          (x + y) % 2 === 0,
          y % 2 === 0,
          x % 3 === 0,
          (x + y) % 3 === 0,
          (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
          ((x * y) % 2) + ((x * y) % 3) === 0,
          (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
          (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
        ][mask];
        if (invert) grid[y][x] = !grid[y][x];
      }
    return grid;
  };
  const withFormat = (mask: number) => {
    drawFormat(mask);
    const grid = masked(mask);
    return grid;
  };
  if (forcedMask !== undefined) return withFormat(forcedMask);
  let best: boolean[][] | null = null,
    lowest = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const grid = withFormat(mask);
    const score = penalty(grid);
    if (score < lowest) {
      lowest = score;
      best = grid;
    }
  }
  return best;
}

/** The mask penalty of a grid (ISO/IEC 18004, 7.8.3). */
function penalty(grid: boolean[][]): number {
  const size = grid.length;
  let result = 0;
  const line = (get: (i: number, j: number) => boolean) => {
    for (let i = 0; i < size; i++) {
      let run = 1;
      for (let j = 1; j <= size; j++) {
        if (j < size && get(i, j) === get(i, j - 1)) run++;
        else {
          if (run >= 5) result += run - 2;
          run = 1;
        }
      }
      // Finder-like patterns: 1011101 with four light modules on a side,
      // the quiet zone around the symbol counting as light.
      const row = [
        ...new Array<boolean>(4).fill(false),
        ...Array.from({ length: size }, (_, j) => get(i, j)),
        ...new Array<boolean>(4).fill(false),
      ];
      const core = [true, false, true, true, true, false, true];
      for (let j = 0; j + 11 <= row.length; j++) {
        const seq = row.slice(j, j + 11);
        const matches = (offset: number) =>
          core.every((v, k) => seq[offset + k] === v);
        if (
          (matches(0) && seq.slice(7).every((v) => !v)) ||
          (matches(4) && seq.slice(0, 4).every((v) => !v))
        )
          result += 40;
      }
    }
  };
  line((i, j) => grid[i][j]);
  line((i, j) => grid[j][i]);
  let dark = 0;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if (grid[y][x]) dark++;
      if (
        x + 1 < size &&
        y + 1 < size &&
        grid[y][x] === grid[y][x + 1] &&
        grid[y][x] === grid[y + 1][x] &&
        grid[y][x] === grid[y + 1][x + 1]
      )
        result += 3;
    }
  const k =
    Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1;
  return result + k * 10;
}
