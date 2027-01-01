import type { Language } from '../../languages';

/** The months before the one What's new shows, each a page of its own, newest
 * first (docs/INTERFACE.md). */
export const MONTHS: ({ page: string } & Record<Language, string>)[] = [
  {
    page: 'changelog-2026-12',
    'en-US': 'December 2026',
    'pt-BR': 'dezembro de 2026',
    es: 'diciembre de 2026',
    'ja-JP': '2026年12月',
  },
  {
    page: 'changelog-2026-11',
    'en-US': 'November 2026',
    'pt-BR': 'novembro de 2026',
    es: 'noviembre de 2026',
    'ja-JP': '2026年11月',
  },
];
export const EARLIER: Record<Language, string> = {
  'en-US': 'Earlier changes:',
  'pt-BR': 'Mudanças anteriores:',
  es: 'Cambios anteriores:',
  'ja-JP': '以前の変更：',
};
