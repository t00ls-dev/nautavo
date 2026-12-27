/**
 * How long words rest before they are given: one change of the route may bring
 * several, of which only the last counts, and an answer kept from before comes
 * right after the word that it is asked for.
 */
const REST_MS = 100;

/**
 * A live region in `room` for what something there shows and draws again and
 * again, hides or takes away with it: it stays, unseen, and says each words
 * once. `say` takes what they are once they rest, English source text;
 * `counting`, with the seconds of a wait already said going by, is not said.
 */
export function liveRegion(room: HTMLElement) {
  const region = document.createElement('p');
  region.className = 'sr-only';
  region.setAttribute('role', 'status');
  room.append(region);
  let given = '',
    resting: ReturnType<typeof setTimeout> | undefined;
  return {
    say(now: () => { words: string; counting?: boolean | undefined }) {
      clearTimeout(resting);
      resting = setTimeout(() => {
        const { words, counting = false } = now();
        region.setAttribute('aria-busy', String(counting));
        // The page may hold it translated by now.
        if (words !== given) region.textContent = given = words;
      }, REST_MS);
    },
    /** Starts over: the same words, if they come back, are said again. */
    clear() {
      clearTimeout(resting);
      region.textContent = given = '';
    },
  };
}
