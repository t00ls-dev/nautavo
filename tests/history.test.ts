import { expect, it } from 'vitest';
import { UndoHistory } from '../src/history';
it('restores coordinates and removed points without retaining mutable references', () => {
  const initial = { points: [{ coord: [1, 2] }, { coord: [3, 4] }] };
  const history = new UndoHistory(initial);
  initial.points[0].coord = [5, 6];
  history.record(initial);
  initial.points.pop();
  history.record(initial);
  expect(history.undo()?.points).toHaveLength(2);
  const old = history.undo()!;
  expect(old.points[0].coord).toEqual([1, 2]);
  old.points[0].coord = [9, 9];
  expect(history.canUndo).toBe(false);
  expect(history.undo()).toBeNull();
});
it('does not create extra undo steps when recalculating an unchanged route', () => {
  const h = new UndoHistory({ point: 1 });
  h.record({ point: 1 });
  expect(h.canUndo).toBe(false);
  h.record({ point: 2 });
  h.record({ point: 2 });
  expect(h.undo()).toEqual({ point: 1 });
  expect(h.canUndo).toBe(false);
});
it('bounds the undo history', () => {
  const h = new UndoHistory(0, 2);
  h.record(1);
  h.record(2);
  h.record(3);
  expect(h.undo()).toBe(2);
  expect(h.undo()).toBe(1);
  expect(h.undo()).toBeNull();
});
it('restores the attachment of each step, even when two steps have equal values', () => {
  const routeA = { track: 'A' },
    routeB = { track: 'B' };
  const h = new UndoHistory<{ point: number }, { track: string }>({ point: 1 });
  h.attach(routeA);
  h.record({ point: 2 });
  expect(h.attachment).toBeUndefined();
  h.record({ point: 1 });
  h.attach(routeB);
  expect(h.undo()).toEqual({ point: 2 });
  expect(h.undo()).toEqual({ point: 1 });
  expect(h.attachment).toBe(routeA);
});
it('keeps the attachment when an unchanged value is recorded again', () => {
  const route = { track: 'A' };
  const h = new UndoHistory<number, typeof route>(1);
  h.attach(route);
  h.record(1);
  expect(h.attachment).toBe(route);
});
it('records an equal value as another step when told that something else changed', () => {
  const h = new UndoHistory<number, string>(1);
  h.attach('A');
  h.record(1, true);
  h.attach('B');
  expect(h.undo()).toBe(1);
  expect(h.attachment).toBe('A');
  expect(h.redo()).toBe(1);
  expect(h.attachment).toBe('B');
});
it('marks a step until undo goes back past it', () => {
  const h = new UndoHistory(0);
  h.record(1);
  const mark = h.mark;
  h.record(2);
  expect(h.mark).not.toBe(mark);
  h.undo();
  expect(h.mark).toBe(mark);
  h.undo();
  expect(h.mark).not.toBe(mark);
});
it('redoes undone steps with their attachments until a new change', () => {
  const route = { track: 'B' };
  const h = new UndoHistory<number, typeof route>(0);
  h.record(1);
  h.attach(route);
  const mark = h.mark;
  h.undo();
  expect(h.canRedo).toBe(true);
  // Recording the step shown is no change.
  h.record(0);
  expect(h.redo()).toBe(1);
  expect(h.attachment).toBe(route);
  expect(h.mark).toBe(mark);
  expect(h.redo()).toBeNull();
  h.undo();
  h.record(2);
  expect(h.canRedo).toBe(false);
  expect(h.undo()).toBe(0);
});
