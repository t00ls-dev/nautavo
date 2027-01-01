import { setWords, type Words } from './dictionary';
import { translatedLanguages, type TranslatedLanguage } from './languages';
import { dictionary as es } from './translations/es/app';
import { dictionary as ptBR } from './translations/pt-BR/app';
import { dictionary as zhHans } from './translations/zh-Hans/app';
import { dictionary as zhHant } from './translations/zh-Hant/app';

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
  'zh-Hans': zhHans,
  'zh-Hant': zhHant,
};
for (const language of translatedLanguages)
  setWords(language, DICTIONARIES[language]);
