import {
  isTranslated,
  setWords,
  type Language,
  type TranslatedLanguage,
  type Words,
} from '../i18n';

/**
 * The words of each language (src/translations/), a file apart: only a page in
 * that language waits for them. Those of KEPT_AHEAD come to any other right
 * after its first screen (`prepareParts`), before the language can be chosen
 * without a connection.
 */
const FILES: Record<TranslatedLanguage, () => Promise<{ dictionary: Words }>> =
  {
    'pt-BR': () => import('../translations/pt-BR/app'),
    es: () => import('../translations/es/app'),
    'fr-FR': () => import('../translations/fr-FR/app'),
    'de-DE': () => import('../translations/de-DE/app'),
    'it-IT': () => import('../translations/it-IT/app'),
    'nl-NL': () => import('../translations/nl-NL/app'),
    'ja-JP': () => import('../translations/ja-JP/app'),
    'zh-Hans': () => import('../translations/zh-Hans/app'),
    'zh-Hant': () => import('../translations/zh-Hant/app'),
    'th-TH': () => import('../translations/th-TH/app'),
    'ru-RU': () => import('../translations/ru-RU/app'),
    'ko-KR': () => import('../translations/ko-KR/app'),
    'id-ID': () => import('../translations/id-ID/app'),
  };

const loading = new Map<TranslatedLanguage, Promise<void>>();
/** Brings the words of `language`, once; one that failed is asked for again. */
export async function loadWords(language: Language): Promise<void> {
  if (!isTranslated(language)) return;
  const asked =
    loading.get(language) ??
    FILES[language]().then(({ dictionary }) => setWords(language, dictionary));
  loading.set(language, asked);
  try {
    await asked;
  } catch (error) {
    loading.delete(language);
    throw error;
  }
}
