import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { queueSketch } from '../src/app/sketch-queue';
import type { Coord } from '../src/core';
import { sketchPath } from '../src/route-sketch';

// How the drawings of Saved routes take their turns (#465), by a clock of the
// test: a step takes 3 ms, and nothing else takes any.

const STEP_MS = 3;
let now = 0;
/** The time each task spent drawing, ms. */
let tasks: number[] = [];
beforeEach(() => {
  now = 0;
  tasks = [];
  vi.useFakeTimers();
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

/** A drawing of `steps` steps, whose path is its name. */
function* drawing(name: string, steps: number): Generator<undefined, string> {
  for (let i = 1; i < steps; i++) {
    now += STEP_MS;
    yield;
  }
  now += STEP_MS;
  return name;
}
/** Runs the tasks until none is left. */
function runAll() {
  while (vi.getTimerCount()) {
    const from = now;
    vi.advanceTimersToNextTimer();
    tasks.push(now - from);
  }
}

test('a long drawing, and many short ones, are spread over short tasks, in order', () => {
  const done: string[] = [];
  const ask = (name: string, steps: number) =>
    queueSketch(
      () => drawing(name, steps),
      (path) => done.push(path),
    );
  ask('long', 100);
  for (let i = 0; i < 20; i++) ask(`short ${i}`, 1);
  expect(now).toBe(0);
  runAll();
  expect(done).toEqual([
    'long',
    ...Array.from({ length: 20 }, (_, i) => `short ${i}`),
  ]);
  expect(tasks.reduce((sum, time) => sum + time)).toBe(120 * STEP_MS);
  // The last step begins before the 8 ms are over.
  expect(Math.max(...tasks)).toBeLessThan(8 + STEP_MS);
});

test('one taken back is not made, and leaves the others', () => {
  const done: string[] = [];
  const begun: string[] = [];
  const ask = (name: string) =>
    queueSketch(
      () => {
        begun.push(name);
        return drawing(name, 10);
      },
      (path) => done.push(path),
    );
  const [first, second] = ['first', 'second', 'third'].map(ask);
  second();
  vi.advanceTimersToNextTimer();
  // Under way.
  first();
  runAll();
  expect(begun).toEqual(['first', 'third']);
  expect(done).toEqual(['third']);
  // Asked with nothing left, it begins again.
  ask('fourth');
  runAll();
  expect(done).toEqual(['third', 'fourth']);
});

test('one that fails is empty, and holds up no other', () => {
  const done: string[] = [];
  const unread = () => sketchPath([null] as unknown as Coord[][]);
  for (const start of [unread, () => drawing('next', 1)])
    queueSketch(start, (path) => done.push(path));
  runAll();
  expect(done).toEqual(['', 'next']);
});
