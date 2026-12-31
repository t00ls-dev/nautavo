import { afterEach, expect, it, vi } from 'vitest';
import { defaults } from '../src/core';
import { tripLine } from '../src/summary-words';

afterEach(() => {
  vi.useRealTimers();
});

it('dates the departure without ambiguity: time today, weekday this week, else day and month', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-02T10:00'));
  const first = (when: string) =>
    tripLine(new Date(when).getTime(), 20, defaults(), 'en-US')[0][0];
  expect(first('2026-12-02T15:30')).toBe('03:30 PM');
  expect(first('2026-12-08T15:30')).toBe('Tue 03:30 PM');
  // Two Wednesdays ahead, and a past day, name the date.
  expect(first('2026-12-16T15:30')).toBe('12/16 03:30 PM');
  expect(first('2026-11-30T15:30')).toBe('11/30 03:30 PM');
  expect(
    tripLine(
      new Date('2026-12-16T15:30').getTime(),
      20,
      defaults(),
      'pt-BR',
    )[0][0],
  ).toBe('16/12 15:30');
});
