import { describe, expect, it } from 'vitest';
import { imagePdf } from '../src/pdf';

describe('image PDF (#25)', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const pdf = imagePdf(
    [
      { jpeg, width: 10, height: 20 },
      { jpeg, width: 10, height: 20 },
    ],
    210,
    297,
  );
  const text = new TextDecoder('latin1').decode(pdf);

  it('has one A4 page per image', () => {
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('/Type /Pages /Kids [3 0 R 6 0 R] /Count 2');
    expect(text.match(/\/MediaBox \[0 0 595\.28 841\.89\]/g)).toHaveLength(2);
    expect(text).toContain('/Width 10 /Height 20');
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
  });

  it('points its cross-reference table at every object', () => {
    const xref = Number(/startxref\n(\d+)/.exec(text)![1]);
    expect(text.slice(xref, xref + 4)).toBe('xref');
    const entries = text
      .slice(xref)
      .split('\n')
      .filter((line) => / 00000 n $/.test(line))
      .map((line) => Number(line.slice(0, 10)));
    expect(entries).toHaveLength(8);
    entries.forEach((offset, i) =>
      expect(text.slice(offset, offset + 8)).toBe(
        `${i + 1} 0 obj\n`.slice(0, 8),
      ),
    );
  });
});
