import type { Language } from '../../src/i18n';

const importWords = () => import('../../src/i18n');

/**
 * The words in Portuguese (src/i18n.ts), a file apart: only a page in
 * Portuguese waits for them. Any other has them right after its first screen
 * (`prepareParts`), before the language can be chosen without a connection.
 */
let there = false;
let loading: Promise<void> | null = null;
export function loadWords(): Promise<void> {
  return (loading ??= importWords().then(
    () => {
      there = true;
    },
    (error: unknown) => {
      loading = null;
      throw error;
    },
  ));
}
/** Whether a text can be written in `language` now. */
export const speaks = (language: Language): boolean =>
  language === 'en' || there;
