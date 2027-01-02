import { setWords, type Words } from './dictionary';
import { translatedLanguages, type TranslatedLanguage } from './languages';
import { dictionary as deDE } from './translations/de-DE/app';
import { dictionary as es } from './translations/es/app';
import { dictionary as frFR } from './translations/fr-FR/app';
import { dictionary as itIT } from './translations/it-IT/app';
import { dictionary as nlNL } from './translations/nl-NL/app';
import { dictionary as jaJP } from './translations/ja-JP/app';
import { dictionary as ko } from './translations/ko-KR/app';
import { dictionary as idID } from './translations/id-ID/app';
import { dictionary as ptBR } from './translations/pt-BR/app';
import { dictionary as zhHans } from './translations/zh-Hans/app';
import { dictionary as zhHant } from './translations/zh-Hant/app';
import { dictionary as th } from './translations/th-TH/app';
import { dictionary as ru } from './translations/ru-RU/app';

export * from './language';

/**
 * What the code imports for the language and its texts. Here every dictionary
 * is at hand, for the build, which draws the pages in each language, the
 * development server and the unit tests. In the site's files this module is
 * src/language.ts alone (`wordsApart`, config/app-files.ts), and the words come
 * one language at a time (src/app/words.ts).
 */
const DICTIONARIES: Record<TranslatedLanguage, Words> = {
  'pt-BR': ptBR,
  es,
  'fr-FR': frFR,
  'de-DE': deDE,
  'it-IT': itIT,
  'nl-NL': nlNL,
  'ja-JP': jaJP,
  'zh-Hans': zhHans,
  'zh-Hant': zhHant,
  'th-TH': th,
  'ru-RU': ru,
  'ko-KR': ko,
  'id-ID': idID,
};
for (const language of translatedLanguages)
  setWords(language, DICTIONARIES[language]);
