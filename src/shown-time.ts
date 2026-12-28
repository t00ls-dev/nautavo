/**
 * Runs `done` once the page has been shown for `ms`: the time stops while the
 * page is hidden (another tab or app in front, the screen off) and goes on
 * with what was left as it shows again. Returns what ends the wait before.
 */
export function afterShown(ms: number, done: () => void): () => void {
  let left = ms;
  let since = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const follow = () => {
    if (document.hidden === (timer === undefined)) return;
    if (document.hidden) {
      clearTimeout(timer);
      timer = undefined;
      left = Math.max(0, left - (performance.now() - since));
    } else {
      since = performance.now();
      timer = setTimeout(() => {
        end();
        done();
      }, left);
    }
  };
  const end = () => {
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', follow);
  };
  document.addEventListener('visibilitychange', follow);
  follow();
  return end;
}
