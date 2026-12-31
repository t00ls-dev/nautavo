/** Said by src/app/first.ts once the page's HTML is in its language. */
export const FIRST_WORDS = 'first-words';
/** Said by the app (src/app/runs.ts) as it starts to run: its first work
 * then holds the page, and with it whatever else would ask for a file. */
export const APP_RUNS = 'app-runs';

/** What a field of the page's HTML holds: a list's value, a switch, a file. */
export type Chosen = string | boolean | File;
/** What a press in the page's HTML did before React, or left to it. */
export interface Early {
  /** Gives React the page's HTML as it was made: More's menu, opened from it,
   * closes, for AppNav to open its own in the same instant. */
  leave: () => void;
  /** Whether that menu was open. */
  more: boolean;
  /** Takes a point field's submit once, if its text has not changed. */
  takePointSubmit: (field: HTMLInputElement) => boolean;
  /** Gives the focus back, if the page was drawn anew, and presses the button
   * last pressed. */
  press: () => void;
}
declare global {
  interface Window {
    /** What was chosen in the page's HTML before React listens, by the id of
     * its field (src/app/first.ts), until that takes it (`takeChosen`). */
    chosen?: Map<string, Chosen>;
    /** What was pressed there (src/app/first.ts). */
    early?: Early;
  }
}
/** What was chosen in the field `id` before React, told once. */
export function takeChosen(id: string): Chosen | undefined {
  const value = window.chosen?.get(id);
  window.chosen?.delete(id);
  return value;
}

/** Resolves once it is: at once, but for a page in another language than the
 * one of its HTML. */
export const firstWords = (): Promise<void> =>
  new Promise((resolve) => {
    if (!document.documentElement.dataset.first) resolve();
    else
      document.addEventListener(FIRST_WORDS, () => resolve(), { once: true });
  });

/** Said by src/app/first.ts once what the app does without a connection
 * from its first instant on came, or did not: the words of the languages kept
 * ahead and the other areas. */
export const KEPT = 'kept';
/** Milliseconds the app waits for them, asked for well before it runs. */
export const KEPT_WAIT = 200;
/** Resolves once they did, or that long has passed. */
export const kept = (): Promise<void> =>
  new Promise((resolve) => {
    if (KEPT in document.documentElement.dataset) resolve();
    else {
      document.addEventListener(KEPT, () => resolve(), { once: true });
      setTimeout(resolve, KEPT_WAIT);
    }
  });
