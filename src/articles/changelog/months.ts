import type { Language } from '../../languages';

/** The months before the one What's new shows, each a page of its own, newest
 * first (docs/INTERFACE.md). */
export const MONTHS: ({ page: string } & Record<Language, string>)[] = [
  {
    page: 'changelog-2026-12',
    'en-US': 'December 2026',
    'pt-BR': 'dezembro de 2026',
    es: 'diciembre de 2026',
    'fr-FR': 'décembre 2026',
    'de-DE': 'Dezember 2026',
    'it-IT': 'dicembre 2026',
    'nl-NL': 'december 2026',
    'ja-JP': '2026年12月',
    'zh-Hans': '2026 年 12 月',
    'zh-Hant': '2026 年 12 月',
    'th-TH': 'ธันวาคม 2026',
    'ru-RU': 'Декабрь 2026',
    'ko-KR': '2026년 12월',
  },
  {
    page: 'changelog-2026-11',
    'en-US': 'November 2026',
    'pt-BR': 'novembro de 2026',
    es: 'noviembre de 2026',
    'fr-FR': 'novembre 2026',
    'de-DE': 'November 2026',
    'it-IT': 'novembre 2026',
    'nl-NL': 'november 2026',
    'ja-JP': '2026年11月',
    'zh-Hans': '2026 年 11 月',
    'zh-Hant': '2026 年 11 月',
    'th-TH': 'พฤศจิกายน 2026',
    'ru-RU': 'Ноябрь 2026',
    'ko-KR': '2026년 11월',
  },
];
export const EARLIER: Record<Language, string> = {
  'en-US': 'Earlier changes:',
  'pt-BR': 'Mudanças anteriores:',
  es: 'Cambios anteriores:',
  'fr-FR': 'Changements précédents\u00a0:',
  'de-DE': 'Frühere Änderungen:',
  'it-IT': 'Cambiamenti precedenti:',
  'nl-NL': 'Eerdere wijzigingen:',
  'ja-JP': '以前の変更：',
  'zh-Hans': '更早的更新：',
  'zh-Hant': '更早的更新：',
  'th-TH': 'การเปลี่ยนแปลงก่อนหน้า:',
  'ru-RU': 'Прошлые изменения:',
  'ko-KR': '이전 변경 사항:',
};
