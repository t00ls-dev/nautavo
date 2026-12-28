import { afterEach, expect, it, vi } from 'vitest';
import { painted } from '../src/dom';
import { PlannerSession } from '../src/session/planner-session';

// What the status says while a file is read, and the wait for its painting.

afterEach(() => vi.restoreAllMocks());

it('ends what is said while something lasts with what was said before, unheard', () => {
  const planner = new PlannerSession('');
  planner.say('Route ready.');
  const ended = planner.sayWhile('Reading file…');
  expect(planner.snapshot().status).toMatchObject({ text: 'Reading file…' });
  ended();
  expect(planner.snapshot().status).toMatchObject({
    text: 'Route ready.',
    unsaid: true,
  });
});

it('leaves what was said since as it is, the same words included', () => {
  const planner = new PlannerSession('');
  const ended = planner.sayWhile('Reading file…');
  planner.say('Reading file…');
  const { status } = planner.snapshot();
  ended();
  expect(planner.snapshot().status).toBe(status);
});

it('waits for a frame and the task after it, or for the page to be hidden', async () => {
  let frame = () => {};
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((run) => {
    frame = () => run(0);
    return 0;
  });
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const done = vi.fn();
  const turn = () => new Promise((resolve) => setTimeout(resolve, 5));

  void painted().then(done);
  await turn();
  expect(done).not.toHaveBeenCalled();
  frame();
  await Promise.resolve();
  expect(done).not.toHaveBeenCalled();
  await turn();
  expect(done).toHaveBeenCalledTimes(1);

  void painted().then(done);
  hidden.mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  await turn();
  expect(done).toHaveBeenCalledTimes(2);

  void painted().then(done);
  await turn();
  expect(done).toHaveBeenCalledTimes(3);
});
