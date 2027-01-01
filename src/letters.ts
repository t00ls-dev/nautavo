/**
 * The letters of `text`, each with the marks written over, under or after it,
 * as the vowels and tones of Thai.
 */
export const lettersOf = (text: string): string[] =>
  text.match(/.[\p{M}\u0e33]*/gsu) ?? [];

/** `text` with an ellipsis for the letters at its end that do not `fit`. */
export function shortened(
  text: string,
  fits: (shown: string) => boolean,
): string {
  const letters = lettersOf(text);
  while (letters.length && !fits(`${letters.join('')}…`)) letters.pop();
  return `${letters.join('').trimEnd()}…`;
}
