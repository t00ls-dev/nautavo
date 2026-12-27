/** A drawing under way: each step a small part of it, the last one its path. */
type Drawing = Iterator<undefined, string>;
interface Asked {
  start: () => Drawing;
  done: (path: string) => void;
  drawing?: Drawing;
}
/** How long a task may go on with the drawings, ms: under a frame, so many
 * rows and long tracks never hold the page. */
const TASK_TIME = 8;

/** The drawings to make, in the order their rows came into view. */
const waiting = new Set<Asked>();
let working = false;
function work() {
  const end = performance.now() + TASK_TIME;
  for (const asked of waiting) {
    let path: string | undefined;
    try {
      asked.drawing ??= asked.start();
      let step = asked.drawing.next();
      while (!step.done && performance.now() < end) step = asked.drawing.next();
      if (step.done) path = step.value;
    } catch {
      // Geometry that cannot be read is none, and holds up no other.
      path = '';
    }
    if (path !== undefined) {
      waiting.delete(asked);
      asked.done(path);
    }
    if (performance.now() >= end) break;
  }
  working = waiting.size > 0;
  if (working) setTimeout(work);
}

/** Makes the drawing `start` gives, in its turn, and hands it to `done`, empty
 * when it fails; the function it returns takes it back. */
export function queueSketch(
  start: Asked['start'],
  done: Asked['done'],
): () => void {
  const asked: Asked = { start, done };
  waiting.add(asked);
  if (!working) setTimeout(work);
  working = true;
  return () => void waiting.delete(asked);
}
