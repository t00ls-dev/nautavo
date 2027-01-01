import { expect, it } from 'vitest';
import { lettersOf, shortened } from '../src/letters';

it('keeps the marks of a letter with it', () => {
  expect(lettersOf('WEATHER 1')).toEqual([...'WEATHER 1']);
  expect(lettersOf('คำเชิญ')).toEqual(['คำ', 'เ', 'ชิ', 'ญ']);
  expect(lettersOf('ทางขึ้น')).toEqual(['ท', 'า', 'ง', 'ขึ้', 'น']);
});

it.each([
  ['Lake loop', 6, 'Lake…'],
  ['ทางขึ้น', 6, 'ทาง…'],
  ['山の上の灯台', 4, '山の上…'],
])('shortens %s to %i characters at a whole letter', (text, most, short) => {
  expect(shortened(text, (shown) => shown.length <= most)).toBe(short);
});
