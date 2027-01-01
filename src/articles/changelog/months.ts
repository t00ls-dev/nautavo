import type { Language } from '../../languages';

/** The months before the one What's new shows, each a page of its own, newest
 * first (docs/INTERFACE.md). */
export const MONTHS: ({ page: string } & Record<Language, string>)[] = [
  {
    page: 'changelog-2026-12',
    'en-US': 'December 2026',
    'pt-BR': 'dezembro de 2026',
    es: 'diciembre de 2026',
    'zh-Hans': '2026 年 12 月',
    'zh-Hant': '2026 年 12 月',
  },
  {
    page: 'changelog-2026-11',
    'en-US': 'November 2026',
    'pt-BR': 'novembro de 2026',
    es: 'noviembre de 2026',
    'zh-Hans': '2026 年 11 月',
    'zh-Hant': '2026 年 11 月',
  },
];
export const EARLIER: Record<Language, string> = {
  'en-US': 'Earlier changes:',
  'pt-BR': 'Mudanças anteriores:',
  es: 'Cambios anteriores:',
  'zh-Hans': '更早的更新：',
  'zh-Hant': '更早的更新：',
};
