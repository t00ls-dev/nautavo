// The languages of the interface, in one place (docs/INTERNATIONALIZATION.md):
// which there are, how one is recognized and what the browser asks for. It
// imports nothing, so the Worker, the build and the scripts read it too.

/**
 * The languages that are ready, by the code each has everywhere: `?lang=`,
 * `lang`, `hreflang`, the stored choice, `Intl` and the names of its files. The
 * first one is the source of every text and what a page falls back to. One is
 * added only once all its texts are there: each `Record` by language in the
 * code then asks for its own.
 */
const LANGUAGES = {
  /** `name` is the language's own, as Settings lists it (with the country
   * only where the text is of one variant among others known), and `social` the
   * form Open Graph has for it. */
  'en-US': { name: 'English (US)', social: 'en_US' },
  'pt-BR': { name: 'Português (Brasil)', social: 'pt_BR' },
  /** Neutral, for every country; `es_LA` is Open Graph's own for that. */
  es: { name: 'Español', social: 'es_LA' },
  'fr-FR': { name: 'Français', social: 'fr_FR' },
  'de-DE': { name: 'Deutsch', social: 'de_DE' },
  'it-IT': { name: 'Italiano', social: 'it_IT' },
  'nl-NL': { name: 'Nederlands', social: 'nl_NL' },
  'ja-JP': { name: '日本語', social: 'ja_JP' },
  'zh-Hans': { name: '简体中文', social: 'zh_CN' },
  'zh-Hant': { name: '繁體中文', social: 'zh_TW' },
  'th-TH': { name: 'ไทย', social: 'th_TH' },
  'ru-RU': { name: 'Русский', social: 'ru_RU' },
  'ko-KR': { name: '한국어', social: 'ko_KR' },
  'id-ID': { name: 'Bahasa Indonesia', social: 'id_ID' },
} as const satisfies Record<string, { name: string; social: string }>;

export type Language = keyof typeof LANGUAGES;
/** What the texts are written in, and any page without another language. */
export const DEFAULT_LANGUAGE = 'en-US' satisfies Language;
/** One whose texts are a translation, a file apart. */
export type TranslatedLanguage = Exclude<Language, typeof DEFAULT_LANGUAGE>;

export const languages = Object.keys(LANGUAGES) as Language[];
export const isTranslated = (
  language: Language,
): language is TranslatedLanguage => language !== DEFAULT_LANGUAGE;
export const translatedLanguages = languages.filter(isTranslated);
export const languageName = (language: Language) => LANGUAGES[language].name;
export const socialLocale = (language: Language) => LANGUAGES[language].social;

/**
 * Those whose words the app brings to every page as it opens, so they can be
 * chosen later without a connection. Any other comes when it is the page's or
 * once it is chosen: they must not all weigh on every visit.
 */
export const KEPT_AHEAD: readonly TranslatedLanguage[] = ['pt-BR'];

/** Whether `value` is exactly the code of one of them. */
export const isLanguage = (value: unknown): value is Language =>
  typeof value === 'string' && Object.hasOwn(LANGUAGES, value);

/**
 * A code's language, without its region: `pt` for `pt-BR`. Some devices still
 * send `in`, the code Indonesian had before `id` (Android and Java kept it).
 */
export const baseOf = (code: string) => {
  const base = code.toLowerCase().split('-')[0];
  return base === 'in' ? 'id' : base;
};

/**
 * A code's language with the script it is written in, which its region tells
 * where the code does not: `zh-Hant` for `zh-TW`, `pt-Latn` for `pt`.
 */
export function writtenIn(code: string): string {
  try {
    const { language, script } = new Intl.Locale(code).maximize();
    return `${language}-${script ?? ''}`;
  } catch {
    return baseOf(code); // No code of a language.
  }
}

/**
 * The first language of `wanted`, a person's own in order, that there is: the
 * very variant, else the one of the same language in the same script
 * (Portuguese for `pt-PT`, Traditional Chinese for `zh-HK`), else any of the
 * same language; without any, the default.
 */
export function detectLanguage(wanted: readonly string[]): Language {
  for (const code of wanted) {
    const found =
      languages.find((own) => own.toLowerCase() === code.toLowerCase()) ??
      languages.find((own) => writtenIn(own) === writtenIn(code)) ??
      languages.find((own) => baseOf(own) === baseOf(code));
    if (found) return found;
  }
  return DEFAULT_LANGUAGE;
}

/** The query of a page's own address in `language`: none for the default. */
export const languageQuery = (language: Language): string =>
  isTranslated(language) ? `?lang=${language}` : '';

/**
 * `search`, a page's query, in the language `query` names (`languageQuery` or
 * `pageQuery`): only `lang` changes, whatever else the address says stays.
 */
export const withLanguage = (search: string, query: string): string =>
  joined([query.slice(1), ...partsBut(search, 'lang')]);
/** What `search`, a page's query, has besides the language and the section it
 * opened at, which is only for that visit: the site's own links keep it. */
export const otherParameters = (search: string): string =>
  joined(partsBut(search, 'lang', 'section'));

/** The parts of a query as they are written, but for those of `names`, by the
 * name the page reads in each (`l%61ng` is `lang`). */
const partsBut = (search: string, ...names: string[]): string[] =>
  search
    .replace(/^\?/, '')
    .split('&')
    .filter(
      (part) =>
        ![...new URLSearchParams(`?${part}`).keys()].some((name) =>
          names.includes(name),
        ),
    );
function joined(parts: string[]): string {
  const query = parts.filter(Boolean).join('&');
  return query && `?${query}`;
}

/**
 * The id of `part` of a page in the text in `language` (`help-pt`). It names
 * the language alone: these are addresses, which links from before the
 * variants still name. Only a language with two texts has the whole code
 * (`help-zh-hant`).
 */
export const partId = (part: string, language: Language) =>
  `${part}-${idOf(language)}`;
const idOf = (language: Language) => {
  const base = baseOf(language);
  return languages.filter((own) => baseOf(own) === base).length > 1
    ? language.toLowerCase()
    : base;
};
/** The part an address names (`#import-en`), in whatever language. */
export function partOf(hash: string): string | undefined {
  const language = languages.find((own) => hash.endsWith(partId('', own)));
  return (
    language &&
    /^#([a-z\d-]{1,40})$/.exec(hash.slice(0, -partId('', language).length))?.[1]
  );
}

/**
 * The codes from before the variants. The stored choice may still have one,
 * and a route's link keeps them for good (`State.language` in src/core.ts),
 * so the links of every version open in any other. No new language joins them.
 */
const SHORT_CODES = {
  en: 'en-US',
  pt: 'pt-BR',
} as const satisfies Record<string, Language>;
type ShortCode = keyof typeof SHORT_CODES;
export const ofShortCode = (code: string): Language | undefined =>
  Object.hasOwn(SHORT_CODES, code) ? SHORT_CODES[code as ShortCode] : undefined;
/** What a route's link says of `language`: nothing of one that came later,
 * which the address alone names (`?lang=`). */
export const shortCode = (language: Language): ShortCode | undefined =>
  (Object.keys(SHORT_CODES) as ShortCode[]).find(
    (code) => SHORT_CODES[code] === language,
  );
