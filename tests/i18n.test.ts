import { afterEach, describe, expect, it, vi } from 'vitest';
import { decodeState, defaults, encodeState } from '../src/core';
import {
  askedLanguage,
  DEFAULT_LANGUAGE,
  detectLanguage,
  ended,
  getLanguage,
  isLanguage,
  KEPT_AHEAD,
  labelled,
  type Language,
  languageQuery,
  languages,
  listed,
  ofShortCode,
  otherParameters,
  pageQuery,
  partId,
  partOf,
  preferredLanguage,
  rememberLanguage,
  setLanguage,
  shortCode,
  space,
  speakLanguage,
  storedLanguage,
  t,
  translate,
  type TranslatedLanguage,
  translatedLanguages,
  translateDocument,
  withLanguage,
} from '../src/i18n';
import { PLACE } from '../src/page-text';
import { home as homeEs } from '../src/translations/es/home';
import { home as homePt } from '../src/translations/pt-BR/home';
import { home as homeFr } from '../src/translations/fr-FR/home';
import { home as homeDe } from '../src/translations/de-DE/home';
import { home as homeIt } from '../src/translations/it-IT/home';
import { home as homeNl } from '../src/translations/nl-NL/home';
import { home as homeJa } from '../src/translations/ja-JP/home';
import { home as homeZhHans } from '../src/translations/zh-Hans/home';
import { home as homeZhHant } from '../src/translations/zh-Hant/home';
import { home as homeTh } from '../src/translations/th-TH/home';
import { home as homeRu } from '../src/translations/ru-RU/home';
import { home as homeKo } from '../src/translations/ko-KR/home';
import { home as homeIdID } from '../src/translations/id-ID/home';
import {
  builtPages,
  pageFile,
  readPage,
  readPageIn,
  readRepoFile as read,
  sourceFiles,
} from './repo-files';
afterEach(() => {
  setLanguage('en-US');
  document.body.replaceChildren();
});
it('translates native UI labels and dynamic messages in both directions', () => {
  setLanguage('pt-BR');
  expect(t('Download GPX')).toBe('Baixar GPX');
  expect(t('7 points')).toBe('7 pontos');
  setLanguage('en-US');
  expect(t('Download GPX')).toBe('Download GPX');
});
it('leaves empty text as it is, whatever part of a message may be missing', () => {
  for (const text of ['', ' ', '\n  '])
    expect(translate(text, 'pt-BR')).toBe(text);
});
it('keeps the no-break space between a number and its unit', () => {
  // Other runs of white space become one space before matching.
  expect(
    translate('Min 100\u00a0m · Max 2,500\u00a0m · Avg 1,308\u00a0m', 'pt-BR'),
  ).toBe('Mín 100\u00a0m · Máx 2,500\u00a0m · Média 1,308\u00a0m');
  expect(translate('  Download\n  GPX ', 'pt-BR')).toBe('Baixar GPX');
});
it('switches existing content and placeholders without overwriting typed place names', () => {
  document.body.innerHTML =
    '<h1>Plan your route</h1><input placeholder="My road trip" value="Postinho do Alto">';
  setLanguage('pt-BR');
  translateDocument();
  expect(document.querySelector('h1')?.textContent).toBe('Criar rota');
  expect(document.querySelector('input')?.value).toBe('Postinho do Alto');
  expect(document.querySelector('input')?.placeholder).toBe('Minha viagem');
  setLanguage('en-US');
  expect(document.querySelector('h1')?.textContent).toBe('Plan your route');
  expect(document.querySelector('input')?.placeholder).toBe('My road trip');
});
it('keeps a label the code sets later and translates it on a language switch', () => {
  document.body.innerHTML =
    '<button aria-label="Calculate route" title="Calculate route"></button>';
  const button = document.querySelector('button')!;
  setLanguage('pt-BR');
  expect(button.getAttribute('aria-label')).toBe('Calcular rota');
  // The code sets a new English label: translating keeps it, in Portuguese.
  button.setAttribute('aria-label', 'Try again');
  button.title = 'Try again';
  translateDocument();
  expect(button.getAttribute('aria-label')).toBe('Tentar novamente');
  expect(button.title).toBe('Tentar novamente');
  setLanguage('en-US');
  expect(button.getAttribute('aria-label')).toBe('Try again');
  expect(button.title).toBe('Try again');
  // Set while in English, it stays and switches the same way.
  button.setAttribute('aria-label', 'Calculate route');
  button.title = 'Calculate route';
  translateDocument();
  expect(button.getAttribute('aria-label')).toBe('Calculate route');
  setLanguage('pt-BR');
  expect(button.getAttribute('aria-label')).toBe('Calcular rota');
  expect(button.title).toBe('Calcular rota');
});

it('translates the weather card rain and an automatic stop by its place', () => {
  setLanguage('pt-BR');
  expect(t('Rain')).toBe('Chuva');
  expect(t('Stop · km 1,2')).toBe('Parada · km 1,2');
  setLanguage('en-US');
  expect(t('Stop · km 1.2')).toBe('Stop · km 1.2');
});
it('translates the map hint for each kind of point', () => {
  setLanguage('pt-BR');
  expect(t('Set the start on the map')).toBe('Defina o início no mapa');
  expect(t('Set the destination on the map')).toBe('Defina o destino no mapa');
  expect(t('Set stop 2 on the map')).toBe('Defina a parada 2 no mapa');
  setLanguage('en-US');
  expect(t('Set stop 2 on the map')).toBe('Set stop 2 on the map');
});

it('translates generated stop names and short status messages', () => {
  setLanguage('pt-BR');
  expect(
    t(
      'Could not calculate the route right now. Check the points or try again.',
    ),
  ).toBe(
    'Não foi possível calcular a rota agora. Confira os pontos ou tente de novo.',
  );
  expect(t('Set point 3.')).toBe('Defina o ponto 3.');
  expect(t('Set your start.')).toBe('Defina o início.');
  expect(t('Stop 2')).toBe('Parada 2');
  expect(t('Return to start')).toBe('Volta ao início');
  expect(
    t('Off the road: point 2 (150 m). The route uses the nearest road.'),
  ).toBe('Fora da via: ponto 2 (150 m). A rota usa a via mais próxima.');
  setLanguage('en-US');
  expect(t('Stop 2')).toBe('Stop 2');
});

describe('the registry of languages', () => {
  it('offers only the languages whose texts are all there', () => {
    expect(languages).toEqual([
      'en-US',
      'pt-BR',
      'es',
      'fr-FR',
      'de-DE',
      'it-IT',
      'nl-NL',
      'ja-JP',
      'zh-Hans',
      'zh-Hant',
      'th-TH',
      'ru-RU',
      'ko-KR',
      'id-ID',
    ]);
    expect(DEFAULT_LANGUAGE).toBe('en-US');
    expect(translatedLanguages).toEqual([
      'pt-BR',
      'es',
      'fr-FR',
      'de-DE',
      'it-IT',
      'nl-NL',
      'ja-JP',
      'zh-Hans',
      'zh-Hant',
      'th-TH',
      'ru-RU',
      'ko-KR',
      'id-ID',
    ]);
    // Planned, or from before the variants, or an object's own names.
    for (const code of [
      'es-ES',
      'es-419',
      'ES',
      'sv-SE',
      'pl-PL',
      'pt',
      'en',
      'PT-BR',
      'toString',
    ])
      expect(isLanguage(code), code).toBe(false);
  });
  it('has every code in the form that Intl and `lang` take', () => {
    expect(Intl.getCanonicalLocales(languages)).toEqual(languages);
  });
  it('reads from the address no code but its own', () => {
    expect(askedLanguage('?lang=pt-BR')).toBe('pt-BR');
    expect(askedLanguage('?a=1&lang=en-US')).toBe('en-US');
    expect(askedLanguage('?lang=es')).toBe('es');
    for (const search of [
      '',
      '?lang=pt',
      '?lang=en',
      '?lang=es-MX',
      '?lang=sv-SE',
      '?lang=',
    ])
      expect(askedLanguage(search), search).toBeUndefined();
  });
  it('changes only the language of a query', () => {
    const pt = languageQuery('pt-BR');
    expect(languageQuery('en-US')).toBe('');
    expect(withLanguage('', pt)).toBe('?lang=pt-BR');
    expect(withLanguage('?lang=pt', pt)).toBe('?lang=pt-BR');
    expect(withLanguage('?lang=pt', '')).toBe('');
    expect(withLanguage('?utm=a%20b&lang=pt-BR&langs=2&x', '')).toBe(
      '?utm=a%20b&langs=2&x',
    );
    expect(withLanguage('?utm=a%20b&x', pt)).toBe('?lang=pt-BR&utm=a%20b&x');
    // Read as `lang` too, so it must not stay beside the new one.
    expect(withLanguage('?l%61ng=pt-BR&%zz=1', '')).toBe('?%zz=1');
  });
  it('carries to the next page all but the language and the section', () => {
    for (const [search, carried] of [
      ['', ''],
      ['?lang=en-US', ''],
      ['?section=gpx', ''],
      ['?lang=en-US&section=gpx&ref=a%20b&x', '?ref=a%20b&x'],
      ['?ref=a&section=gpx', '?ref=a'],
      ['?section=gpx&section=tcx', ''],
      ['?subsection=1&section=gpx&b=2', '?subsection=1&b=2'],
    ])
      expect(otherParameters(search), search).toBe(carried);
  });
  it('keeps the addresses of the parts of a page', () => {
    expect(partId('help', 'pt-BR')).toBe('help-pt');
    expect(partId('help', 'es')).toBe('help-es');
    expect(partOf('#open-source-en')).toBe('open-source');
    expect(partOf('#import-es')).toBe('import');
    // Two texts of one language: the whole code.
    expect(partId('help', 'zh-Hant')).toBe('help-zh-hant');
    expect(partOf('#import-zh-hans')).toBe('import');
    expect(partOf('#import-zh')).toBeUndefined();
    for (const hash of ['', '#help', '#help-sv', '#v2=ab-pt', '#top-xpt'])
      expect(partOf(hash), hash).toBeUndefined();
  });
  it('has different parts of a page in each language', () => {
    const ids = languages.map((language) => partId('help', language));
    expect(new Set(ids).size).toBe(languages.length);
  });
  it('writes and reads the language of a route link as every version did', () => {
    expect(shortCode('pt-BR')).toBe('pt');
    expect(shortCode('en-US')).toBe('en');
    for (const code of ['pt', 'en'] as const) {
      expect(shortCode(ofShortCode(code)!)).toBe(code);
      const link = encodeState({ ...defaults(), language: code });
      expect(decodeState(link).language).toBe(code);
    }
    // One that came later is in no link: an older version would refuse it.
    expect(shortCode('es')).toBeUndefined();
    expect(ofShortCode('es')).toBeUndefined();
    expect(ofShortCode('sv')).toBeUndefined();
    expect(ofShortCode('toString')).toBeUndefined();
  });
  it('brings ahead of need Portuguese alone', () => {
    // Every other language must not weigh on each visit.
    expect(KEPT_AHEAD).toEqual(['pt-BR']);
  });
});

/** Words only some languages share with English. */
const sameInOne: Record<TranslatedLanguage, string[]> = {
  // The saved routes and favorites file.
  'pt-BR': ['Backup', 'Experimental'],
  es: ['General', 'Color', 'Experimental'],
  'fr-FR': [
    'Points',
    '2 points',
    'Destination',
    'Standard',
    'Satellite',
    'Distance',
    'Miles',
    'Navigation',
    'Format',
    'Cadence',
    'Invitation',
  ],
  'de-DE': ['Start', 'Standard', 'Navigation', 'Name', 'Format', 'Route'],
  'it-IT': ['Standard', 'Satellite', 'Backup', 'Privacy', 'Account', 'max'],
  'nl-NL': [
    'Start',
    'Station',
    'Kilometers',
    'Via',
    'Route',
    'Routes',
    'Help',
    'Privacy',
    'Offline',
    'Build',
  ],
  'ja-JP': [],
  'zh-Hans': [],
  'zh-Hant': [],
  'th-TH': [],
  'ru-RU': [],
  'ko-KR': [],
  'id-ID': ['Legal', 'Format', 'Email'],
};

/** The words of a language that the pages beside the app share with English:
 * far fewer than `sameInOne`, and each of them shown by some page. */
const sameOnPages: Record<TranslatedLanguage, string[]> = {
  'pt-BR': [],
  es: [],
  'fr-FR': [],
  'de-DE': ['Route'],
  'it-IT': ['Privacy'],
  'nl-NL': ['Help', 'Privacy', 'Route', 'Station'],
  'ja-JP': [],
  'zh-Hans': [],
  'zh-Hant': [],
  'th-TH': [],
  'ru-RU': [],
  'ko-KR': [],
  'id-ID': ['Legal'],
};

describe('the pages beside the app', () => {
  const pages = builtPages().filter(
    // The app loads its own dictionary, and the page not found needs none.
    (file) => !['plan.html', '404.html'].includes(file),
  );
  /** What the page shows or says beside its article, in order. */
  const words = (file: string, language: Language) => {
    const doc = readPageIn(file, language);
    doc.querySelector('body > main article')?.remove();
    doc.querySelectorAll(`[${PLACE}]`).forEach((place) => place.remove());
    const shown: string[] = [];
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode())
      if (!walker.currentNode.parentElement!.closest('script,style'))
        shown.push(walker.currentNode.nodeValue!);
    for (const e of doc.body.querySelectorAll('*'))
      for (const name of ['alt', 'data-alt', 'aria-label', 'title'])
        shown.push(e.getAttribute(name) ?? '');
    // The names on the home page's drawn map.
    for (const e of doc.body.querySelectorAll<HTMLElement>('[data-names]'))
      shown.push(...(JSON.parse(e.dataset.names!) as string[]));
    return (
      shown
        .map((text) => text.trim().replace(/[^\S\u00a0]+/g, ' '))
        // One character is a word of Japanese, Chinese or Korean, and a word of Thai
        // may have one letter and its marks.
        .filter((text) =>
          /\p{L}{2}|\p{Script=Han}|\p{Script=Thai}|\p{Script=Hangul}/u.test(
            text,
          ),
        )
    );
  };

  it('are whole in every other language, with nothing left in English', () => {
    expect(pages.length).toBeGreaterThan(5);
    const shared = new Set<string>();
    for (const file of pages) {
      const english = words(file, 'en-US');
      expect(english.length, file).toBeGreaterThan(8);
      for (const language of translatedLanguages) {
        const own = words(file, language);
        expect(own, `${file} ${language}`).toHaveLength(english.length);
        const same = own.filter((text, i) => text === english[i]);
        same.forEach((text) => shared.add(`${language} ${text}`));
        expect(
          [...new Set(same)].filter(
            (text) => !sameOnPages[language].includes(text),
          ),
          `${file} ${language}`,
        ).toEqual(['Nautavo']);
      }
    }
    expect(
      [...shared].filter((text) => !text.endsWith(' Nautavo')).sort(),
    ).toEqual(
      translatedLanguages
        .flatMap((language) =>
          sameOnPages[language].map((text) => `${language} ${text}`),
        )
        .sort(),
    );
  });
  it('have no word of the home page that it does not use', () => {
    const english = new Set(words('index.html', 'en-US'));
    for (const home of [
      homePt,
      homeEs,
      homeFr,
      homeDe,
      homeIt,
      homeNl,
      homeJa,
      homeZhHans,
      homeZhHant,
      homeTh,
      homeRu,
      homeKo,
      homeIdID,
    ])
      expect(Object.keys(home).filter((text) => !english.has(text))).toEqual(
        [],
      );
  });
  it('name no file of another language, and ask for its text only where the address names none', () => {
    for (const file of pages)
      for (const language of languages) {
        const html = readPage(pageFile(file, language));
        expect(html.includes('/text-first-'), file).toBe(language === 'en-US');
        for (const other of languages)
          if (other !== language)
            expect(html, file).not.toMatch(
              new RegExp(`-${other}-[\\w-]{8}\\.`),
            );
      }
  });
  it('lead to each other in their language without JavaScript', () => {
    for (const file of pages)
      for (const language of translatedLanguages)
        for (const link of readPageIn(file, language).querySelectorAll('a')) {
          const url = new URL(link.getAttribute('href')!, 'https://x.test/y');
          if (
            url.origin === 'https://x.test' &&
            !['/y', '/THIRD_PARTY_NOTICES.txt'].includes(url.pathname)
          )
            expect(url.search, `${file} ${url.pathname}`).toBe(
              `?lang=${language}`,
            );
        }
  });
});

it('no page loads the words of a language before its first screen, whatever that is', () => {
  const pages = [...builtPages(), 'areas/saved.html', 'areas/settings.html'];
  for (const page of pages) {
    const doc = new DOMParser().parseFromString(readPage(page), 'text/html');
    const files = [...doc.querySelectorAll('link[href], script[src]')].map(
      (e) => e.getAttribute('href') ?? e.getAttribute('src')!,
    );
    expect(files.length, page).toBeGreaterThan(0);
    expect(
      files.filter((file) => file.includes('i18n')),
      page,
    ).toEqual([]);
  }
});

describe('language preference', () => {
  afterEach(() => localStorage.clear());
  it('detects the first supported browser language by prefix', () => {
    expect(detectLanguage(['sv-SE', 'pt-BR'])).toBe('pt-BR');
    expect(detectLanguage(['es-ES', 'pt-BR'])).toBe('es');
    expect(detectLanguage(['pt-BR', 'es-ES'])).toBe('pt-BR');
    expect(detectLanguage(['EN-gb', 'pt-BR'])).toBe('en-US');
  });
  it('falls back to English when no browser language is supported', () => {
    expect(detectLanguage(['sv-SE', 'pl'])).toBe('en-US');
    expect(detectLanguage([])).toBe('en-US');
  });
  it('takes the very variant before another of its language', () => {
    expect(detectLanguage(['pt-PT'])).toBe('pt-BR');
    expect(detectLanguage(['PT'])).toBe('pt-BR');
    for (const code of ['es', 'es-MX', 'es-419', 'es-AR', 'ES-es'])
      expect(detectLanguage([code]), code).toBe('es');
    for (const code of ['fr', 'fr-CA', 'fr-BE', 'FR-fr'])
      expect(detectLanguage([code]), code).toBe('fr-FR');
    for (const code of ['de', 'de-AT', 'de-CH', 'DE-de'])
      expect(detectLanguage([code]), code).toBe('de-DE');
    for (const code of ['it', 'it-CH', 'IT-it'])
      expect(detectLanguage([code]), code).toBe('it-IT');
    for (const code of ['nl', 'nl-BE', 'NL-nl'])
      expect(detectLanguage([code]), code).toBe('nl-NL');
    for (const code of ['ja', 'JA-jp'])
      expect(detectLanguage([code]), code).toBe('ja-JP');
    for (const code of ['zh', 'zh-CN', 'zh-SG', 'zh-Hans-CN', 'ZH-hans'])
      expect(detectLanguage([code]), code).toBe('zh-Hans');
    for (const code of ['zh-TW', 'zh-HK', 'zh-MO', 'zh-Hant-HK', 'ZH-hant'])
      expect(detectLanguage([code]), code).toBe('zh-Hant');
    for (const code of ['th', 'TH-th'])
      expect(detectLanguage([code]), code).toBe('th-TH');
    for (const code of ['ru', 'RU-ru', 'ru-BY'])
      expect(detectLanguage([code]), code).toBe('ru-RU');
    for (const code of ['ko', 'KO-kr'])
      expect(detectLanguage([code]), code).toBe('ko-KR');
    for (const code of ['id', 'ID-id'])
      expect(detectLanguage([code]), code).toBe('id-ID');
    // The old code some devices still send, which no address takes.
    for (const code of ['in', 'in-ID'])
      expect(detectLanguage([code]), code).toBe('id-ID');
    expect(askedLanguage('?lang=in')).toBeUndefined();
    expect(isLanguage('in')).toBe(false);
    expect(partOf('#help-in')).toBeUndefined();
    expect(detectLanguage(['sv-SE', 'pt-PT', 'en-US'])).toBe('pt-BR');
  });
  it('moves a choice from before the variants to its code', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['pt-BR']);
    for (const [before, after] of [
      ['en', 'en-US'],
      ['pt', 'pt-BR'],
    ]) {
      localStorage.setItem('language', before);
      expect(preferredLanguage()).toBe(after);
      expect(localStorage.getItem('language')).toBe(after);
    }
    vi.restoreAllMocks();
  });
  it('prefers the stored choice over the browser languages', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
    rememberLanguage('pt-BR');
    expect(storedLanguage()).toBe('pt-BR');
    expect(preferredLanguage()).toBe('pt-BR');
    vi.restoreAllMocks();
  });
  it('leaves ?lang=en-US out of page links only where the bare URL opens in English', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['pt-BR']);
    expect(pageQuery('en-US')).toBe('?lang=en-US');
    expect(pageQuery('pt-BR')).toBe('?lang=pt-BR');
    rememberLanguage('en-US');
    expect(pageQuery('en-US')).toBe('');
    expect(pageQuery('pt-BR')).toBe('?lang=pt-BR');
    vi.restoreAllMocks();
  });
  it('ignores invalid stored values', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['pt-BR']);
    localStorage.setItem('language', 'xx');
    expect(storedLanguage()).toBeUndefined();
    expect(preferredLanguage()).toBe('pt-BR');
    vi.restoreAllMocks();
  });
});

describe('translation coverage', () => {
  // Product names, units, language codes and licenses stay the same.
  const sameInEveryLanguage = new Set([
    'Nautavo',
    // The format's name, the Settings › Advanced row of the JSON editor.
    'JSON',
    // The route file formats of the Export menu.
    'GPX',
    'TCX',
    'FIT',
    // Required map attribution, kept as written.
    '© OpenStreetMap',
    // Instagram's names for its two image formats (#45).
    'Feed 4:5',
    'Stories 9:16',
    // Each language named in itself in Settings.
    'English (US)',
    'Português (Brasil)',
    'Español',
    'Français',
    'Deutsch',
    'Italiano',
    'Nederlands',
    '日本語',
    '简体中文',
    '繁體中文',
    'ไทย',
    'Русский',
    '한국어',
    'Bahasa Indonesia',
    // Automatic units: the same short word in every language.
    'Auto (km)',
    'Auto (°C)',
    'km',
    'mi',
    'Celsius',
    'Fahrenheit',
    'km/h',
    '1–120 km/h',
    'EOX 2025 · CC BY-NC-SA 4.0',
    'EOX 2016 · CC BY 4.0',
    'Android',
  ]);
  // Thrown only to callers that replace them with a translated message.
  const internalErrors = new Set([
    'Superseded route',
    'Page unavailable',
    'Invalid position',
    'Photon unavailable',
    'Invalid Photon response',
    'Invalid route geometry.',
    'Invalid tile template',
    'Invalid tile URL',
    'Invalid tile configuration',
    'Invalid route backup.',
    'Invalid saved route name.',
    'Invalid saved route points.',
    'Invalid saved route geometry.',
    // Ends a sync exchange, which says it did not finish (src/sync.ts).
    'Signed out.',
    'Another account signed in.',
  ]);
  /** The markup of the dialogs the modules of src/ draw in. */
  const dialogs = ['areas', 'image', 'navigation', 'print'].map(
    (name) => `src/app/dialogs/${name}.html`,
  );
  const untranslated = (texts: Iterable<string>) =>
    translatedLanguages.flatMap((language) =>
      [...new Set(texts)]
        .filter(
          (text) =>
            /[a-z]{2}/i.test(text) &&
            !sameInEveryLanguage.has(text) &&
            !sameInOne[language].includes(text) &&
            !internalErrors.has(text) &&
            translate(text, language) === text,
        )
        .map((text) => `${language}: ${text}`),
    );

  it('translates every interface text and attribute of the app in HTML', () => {
    const texts: string[] = [];
    for (const html of [
      ...['plan', 'areas/saved', 'areas/settings', 'areas/account'].map(
        (page) => readPage(`${page}.html`),
      ),
      ...dialogs.map(read),
    ]) {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode()))
        if (!node.parentElement?.closest('script,style,textarea,noscript'))
          texts.push((node.nodeValue ?? '').trim().replace(/\s+/g, ' '));
      doc
        .querySelectorAll('[placeholder],[aria-label],[title]')
        .forEach((element) =>
          ['placeholder', 'aria-label', 'title'].forEach((attr) => {
            const value = element.getAttribute(attr);
            if (value) texts.push(value);
          }),
        );
    }
    expect(texts.length).toBeGreaterThan(300);
    expect(untranslated(texts)).toEqual([]);
  });

  it('translates every literal text the components show', () => {
    // What `t` is given, and what a component gives another to show with it.
    const texts = sourceFiles().flatMap((file) =>
      Array.from(
        read(file).matchAll(
          /\bt\(\s*(?:'((?:[^'\\]|\\.)+)'|"([^"]+)")|\b(?:label|name|note|title|words)="([A-Z\d][^"]+)"|\bnote: '([^']+)'/g,
        ),
        ([, single, ...others]) =>
          single?.replace(/\\'/g, "'") ?? others.find(Boolean)!,
      ),
    );
    // And the key `tAs` looks up, which names the use of its text.
    const uses = sourceFiles().flatMap((file) =>
      Array.from(
        read(file).matchAll(/\btAs\(\s*'([^']+)',\s*'([^']+)'/g),
        ([, text, use]) => `${text} (${use})`,
      ),
    );
    expect(texts.length).toBeGreaterThan(200);
    expect(uses.length).toBeGreaterThan(0);
    expect(untranslated([...texts, ...uses])).toEqual([]);
  });

  it('translates literal status and error messages shown to users', () => {
    const files = sourceFiles().filter(
      (file) => !file.startsWith('src/translations/'),
    );
    const messages = files.flatMap((file) =>
      Array.from(
        read(file).matchAll(
          /\b(?:new Error|status|libraryMessage|message)\(\s*'((?:[^'\\]|\\.)+)'/g,
        ),
        (match) => match[1].replace(/\\'/g, "'"),
      ),
    );
    expect(messages.length).toBeGreaterThan(50);
    expect(untranslated(messages)).toEqual([]);
  });

  it('uses singular forms', () => {
    setLanguage('pt-BR');
    expect(t('1 local road section · 0.8 km')).toBe(
      '1 trecho em via local · 0.8 km',
    );
    expect(t('3 local road sections · 6,2 km')).toBe(
      '3 trechos em vias locais · 6,2 km',
    );
    expect(t('Imported 1 route. Existing names were kept.')).toBe(
      '1 rota importada. Os nomes existentes foram mantidos.',
    );
  });
});

it('translates the daylight phrases', () => {
  setLanguage('pt-BR');
  expect(t('Sunrise')).toBe('Nascer do sol');
  expect(t('Sunset')).toBe('Pôr do sol');
  expect(t('12 km in the dark')).toBe('12 km no escuro');
  expect(t('Leave by 8 de nov., 17:35 to arrive before sunset.')).toBe(
    'Saia até 8 de nov., 17:35 para chegar antes do pôr do sol.',
  );
  expect(t('Daylight at the start from 05:42.')).toBe(
    'Luz do dia no início a partir de 05:42.',
  );
});

it('translates usage-limit waits for weather and elevation', () => {
  expect(
    translate('Elevation usage limit reached. Try again in 30s.', 'pt-BR'),
  ).toBe('Limite de uso da elevação atingido. Tente em 30s.');
  expect(
    translate('Weather usage limit reached. Try again in 2 min.', 'pt-BR'),
  ).toBe('Limite de uso do clima atingido. Tente em 2 min.');
});
it('calls elevation Elevação in Portuguese, never altitude (#298)', () => {
  const entries = [
    ...read('src/translations/pt-BR/app.ts').matchAll(
      /'([^']*levation[^']*)':\s*'([^']*)'/g,
    ),
  ];
  expect(entries.length).toBeGreaterThan(5);
  expect(
    entries.filter(([, , pt]) => /altitude/i.test(pt)).map(([, en]) => en),
  ).toEqual([]);
});

describe('in Spanish', () => {
  it.each([
    ['7 points', '7 puntos'],
    ['1 local road section · 0.8 km', '1 tramo en vía local · 0.8 km'],
    ['3 local road sections · 6,2 km', '3 tramos en vías locales · 6,2 km'],
    [
      'Imported 1 route. Existing names were kept.',
      '1 ruta importada. Se conservaron los nombres existentes.',
    ],
    ['Stop · km 1,2', 'Parada · km 1,2'],
    ['12 km in the dark', '12 km a oscuras'],
    // The hour has its article, singular at one.
    ['Synced at 14:05', 'Sincronizado a las 14:05'],
    ['Synced at 01:05', 'Sincronizado a la 01:05'],
    ['rain possible around 1:00 PM', 'posible lluvia hacia la 1:00 PM'],
    [
      'Leave by 17:35 to arrive before sunset.',
      'Sal a más tardar a las 17:35 para llegar antes de la puesta de sol.',
    ],
    [
      'Leave by 8 nov, 17:35 to arrive before sunset.',
      'Sal a más tardar el 8 nov, 17:35 para llegar antes de la puesta de sol.',
    ],
    [
      'Daylight at the start from 05:42.',
      'Luz del día en el inicio desde las 05:42.',
    ],
    [
      'Weather usage limit reached. Try again in 30s.',
      'Se alcanzó el límite de uso del clima. Inténtalo de nuevo en 30 s.',
    ],
  ])('writes %j as a person would', (text, spanish) => {
    expect(translate(text, 'es')).toBe(spanish);
  });
  it('translates the page and leaves what was typed in it', () => {
    document.body.innerHTML =
      '<h1>Plan your route</h1><input placeholder="My road trip" value="Save route">';
    setLanguage('es');
    expect(document.querySelector('h1')?.textContent).toBe('Crear ruta');
    expect(document.querySelector('input')?.value).toBe('Save route');
    expect(document.querySelector('input')?.placeholder).toBe('Mi viaje');
  });
});

describe('in French', () => {
  it.each([
    [
      'Off the road: point 3 (1,2 km), point 5 (800 m). The route uses the nearest road.',
      "Hors de la route\u00a0: point 3 (1,2 km), point 5 (800 m). L'itinéraire prend la route la plus proche.",
    ],
    ['7 points', '7 points'],
    ['12,3 km of 1 234,6 km', '12,3 km sur 1 234,6 km'],
    ['1 234,6 km of 2 345,7 km', '1 234,6 km sur 2 345,7 km'],
    ['300 W, max. 1 250', '300\u00a0W, max. 1 250'],
    ['0,8 km unpaved', '0,8 km non revêtu'],
    ['3,3 km unpaved', '3,3 km non revêtus'],
    ['1 234,5 km unpaved', '1 234,5 km non revêtus'],
    ['Weather sampled at 1 of 5 stops.', 'Météo relevée à 1 étape sur 5.'],
    ['1 local road section · 0.8 km', '1 tronçon de route locale · 0.8 km'],
    ['3 local road sections · 6,2 km', '3 tronçons de routes locales · 6,2 km'],
    [
      'Imported 1 route. Existing names were kept.',
      '1 itinéraire importé. Les noms existants ont été conservés.',
    ],
    [
      'Imported 2 routes and 1 favorite. Existing names were kept.',
      '2 itinéraires et 1 favori importés. Les noms existants ont été conservés.',
    ],
    ['Favorite deleted.', 'Favori supprimé.'],
    [
      '2 favorites restored. Could not restore, name in use: Home.',
      '2 favoris rétablis. Non rétabli, nom déjà utilisé\u00a0: Home.',
    ],
    ['Light to moderate headwind', 'Vent de face léger à modéré'],
    [
      'Strong crosswind, direction unavailable',
      'Vent de côté fort, direction indisponible',
    ],
    [
      'Leave by 17:35 to arrive before sunset.',
      'Partez au plus tard à 17:35 pour arriver avant le coucher du soleil.',
    ],
    [
      'Leave by 8 nov., 17:35 to arrive before sunset.',
      'Partez au plus tard le 8 nov., 17:35 pour arriver avant le coucher du soleil.',
    ],
    [
      'Daylight at the start from 05:42.',
      'Lumière du jour au départ à partir de 05:42.',
    ],
    [
      'Daylight at the start from 8 nov., 05:42.',
      'Lumière du jour au départ à partir du 8 nov., 05:42.',
    ],
    [
      'Weather usage limit reached. Try again in 30s.',
      "Limite d'utilisation de la météo atteinte. Réessayez dans 30\u00a0s.",
    ],
    ['Roundabout, exit 1', 'Rond-point, 1re sortie'],
    ['Set stop 2 on the map', "Placez l'étape 2 sur la carte"],
  ])('writes %j as a person would', (text, own) => {
    expect(translate(text, 'fr-FR')).toBe(own);
  });
});

describe('in German', () => {
  it.each([
    ['Steep in 600 m', 'Steil in 600 m'],
    ['4 steep grades', '4 steile Abschnitte'],
    [
      'Weather sampled at 3 of 5 stops.',
      'Wetter an 3 von 5 Routenpunkten geprüft.',
    ],
    [
      'Off the road: point 3 (1,2 km), point 5 (800 m). The route uses the nearest road.',
      'Abseits der Straße: Punkt 3 (1,2 km), Punkt 5 (800 m). Die Route nutzt die nächstgelegene Straße.',
    ],
    ['7 points', '7 Punkte'],
    [
      '1 local road section · 0.8 km',
      '1 Abschnitt auf kleiner Straße · 0.8 km',
    ],
    [
      '3 local road sections · 6,2 km',
      '3 Abschnitte auf kleinen Straßen · 6,2 km',
    ],
    [
      'Imported 1 route. Existing names were kept.',
      '1 Route importiert. Vorhandene Namen wurden beibehalten.',
    ],
    [
      'Imported 2 routes and 1 favorite. Existing names were kept.',
      '2 Routen und 1 Favorit importiert. Vorhandene Namen wurden beibehalten.',
    ],
    ['Favorite deleted.', 'Favorit gelöscht.'],
    ['Light to moderate headwind', 'Leichter bis mäßiger Gegenwind'],
    [
      'Very strong crosswind, direction unavailable',
      'Sehr starker Seitenwind, Richtung nicht verfügbar',
    ],
    ['rain possible around 13:00', 'gegen 13:00 Regen möglich'],
    [
      'Leave by 17:35 to arrive before sunset.',
      'Fahr spätestens um 17:35 los, um vor Sonnenuntergang anzukommen.',
    ],
    [
      'Leave by 8. Nov., 17:35 to arrive before sunset.',
      'Fahr spätestens am 8. Nov., 17:35 los, um vor Sonnenuntergang anzukommen.',
    ],
    ['Daylight at the start from 05:42.', 'Tageslicht am Start ab 05:42.'],
    [
      'Weather usage limit reached. Try again in 30s.',
      'Nutzungslimit für das Wetter erreicht. Versuche es in 30\u00a0s erneut.',
    ],
    ['Roundabout, exit 1', 'Kreisverkehr, 1. Ausfahrt'],
    ['Set stop 2 on the map', 'Zwischenstopp 2 auf der Karte setzen'],
    ['150 bpm and over', 'Ab 150 bpm'],
  ])('writes %j as a person would', (text, own) => {
    expect(translate(text, 'de-DE')).toBe(own);
  });
});

describe('in Italian', () => {
  it.each([
    [
      'Off the road: point 3 (1,2 km), point 5 (800 m). The route uses the nearest road.',
      'Fuori strada: punto 3 (1,2 km), punto 5 (800 m). Il percorso usa la strada più vicina.',
    ],
    ['7 points', '7 punti'],
    ['See the 11 points', 'Vedi gli 11 punti'],
    ['See the 12 points', 'Vedi i 12 punti'],
    ['1 local road section · 0.8 km', '1 tratto su strada locale · 0.8 km'],
    ['3 local road sections · 6,2 km', '3 tratti su strade locali · 6,2 km'],
    [
      'Imported 1 route. Existing names were kept.',
      '1 percorso importato. I nomi esistenti sono stati mantenuti.',
    ],
    [
      'Imported 2 routes and 1 favorite. Existing names were kept.',
      '2 percorsi e 1 preferito importati. I nomi esistenti sono stati mantenuti.',
    ],
    ['Favorite deleted.', 'Preferito eliminato.'],
    ['Light to moderate headwind', 'Vento contrario da debole a moderato'],
    [
      'Strong crosswind, direction unavailable',
      'Vento laterale forte, direzione non disponibile',
    ],
    ['rain possible around 13:00', 'pioggia possibile verso le 13:00'],
    [
      'Leave by 17:35 to arrive before sunset.',
      'Parti entro le 17:35 per arrivare prima del tramonto.',
    ],
    [
      'Leave by 9 nov, 17:35 to arrive before sunset.',
      'Parti entro il 9 nov, 17:35 per arrivare prima del tramonto.',
    ],
    [
      'Daylight at the start from 05:42.',
      'Parti dalle 05:42 in poi per avere luce alla partenza.',
    ],
    [
      'Daylight at the start from 8 nov, 05:42.',
      "Parti dall'8 nov, 05:42 in poi per avere luce alla partenza.",
    ],
    [
      'Weather usage limit reached. Try again in 30s.',
      'Limite di utilizzo del meteo raggiunto. Riprova tra 30\u00a0s.',
    ],
    ['Roundabout, exit 1', 'Rotatoria, 1ª uscita'],
    ['Set stop 2 on the map', 'Imposta la tappa 2 sulla mappa'],
  ])('writes %j as a person would', (text, own) => {
    expect(translate(text, 'it-IT')).toBe(own);
  });
});

describe('in Dutch', () => {
  it.each([
    [
      'Off the road: point 3 (1,2 km), point 5 (800 m). The route uses the nearest road.',
      'Niet aan de weg: punt 3 (1,2 km), punt 5 (800 m). De route gebruikt de dichtstbijzijnde weg.',
    ],
    ['Steep for 1 km', 'Nog 1 km steil'],
    ['Unpaved in 300 m', 'Over 300 m onverhard'],
    [
      'Too many attempts. Try again in 1 h.',
      'Te veel pogingen. Probeer het over 1\u00a0uur opnieuw.',
    ],
    ['7 points', '7 punten'],
    ['1 local road section · 0.8 km', '1 stuk lokale weg · 0.8 km'],
    ['3 local road sections · 6,2 km', '3 stukken lokale weg · 6,2 km'],
    [
      'Imported 1 route. Existing names were kept.',
      '1 route geïmporteerd. Bestaande namen zijn behouden.',
    ],
    [
      'Imported 2 routes and 1 favorite. Existing names were kept.',
      '2 routes en 1 favoriet geïmporteerd. Bestaande namen zijn behouden.',
    ],
    ['Favorite deleted.', 'Favoriet verwijderd.'],
    ['Light to moderate headwind', 'Zwakke tot matige tegenwind'],
    [
      'Very strong crosswind, direction unavailable',
      'Zeer sterke zijwind, richting niet beschikbaar',
    ],
    ['rain possible around 13:00', 'rond 13:00 kans op regen'],
    [
      'Leave by 17:35 to arrive before sunset.',
      'Vertrek uiterlijk om 17:35 om voor zonsondergang aan te komen.',
    ],
    [
      'Leave by 8 nov, 17:35 to arrive before sunset.',
      'Vertrek uiterlijk op 8 nov, 17:35 om voor zonsondergang aan te komen.',
    ],
    ['Daylight at the start from 05:42.', 'Daglicht bij de start vanaf 05:42.'],
    [
      'Weather usage limit reached. Try again in 30s.',
      'Gebruikslimiet voor het weer bereikt. Probeer het over 30\u00a0s opnieuw.',
    ],
    ['Roundabout, exit 1', 'Rotonde, 1e afslag'],
    ['Set stop 2 on the map', 'Zet tussenstop 2 op de kaart'],
  ])('writes %j as a person would', (text, own) => {
    expect(translate(text, 'nl-NL')).toBe(own);
  });
});

describe('in Japanese', () => {
  it.each([
    ['Auto (km)', '自動（km）'],
    ['Auto (°F)', '自動（°F）'],
    [
      'Off the road: point 3 (1,2 km), point 5 (800 m). The route uses the nearest road.',
      '道路から離れています：地点3（1,2 km）、地点5（800 m）。ルートは最寄りの道路を使います。',
    ],
    ['7 points', '7地点'],
    ['18\u00a0min', '18分'],
    ['1h 48\u00a0min', '1時間48分'],
    ['1 local road section · 0.8 km', '生活道路1区間 · 0.8 km'],
    ['3 local road sections · 6.2 km', '生活道路3区間 · 6.2 km'],
    [
      'Imported 1 route. Existing names were kept.',
      'ルート1件をインポートしました。既存の名前はそのまま残しました。',
    ],
    [
      'Imported 2 routes and 1 favorite. Existing names were kept.',
      'ルート2件とお気に入り1件をインポートしました。既存の名前はそのまま残しました。',
    ],
    ['Favorite deleted.', 'お気に入りを削除しました。'],
    ['Light to moderate headwind', '弱い～中程度の向かい風'],
    [
      'Very strong crosswind, direction unavailable',
      '非常に強い横風（風向は不明）',
    ],
    ['rain possible around 13:00', '13:00頃に雨の可能性'],
    [
      'Leave by 17:35 to arrive before sunset.',
      '17:35までに出発すると、日の入り前に到着します。',
    ],
    ['Daylight at the start from 05:42.', '出発地は05:42から明るくなります。'],
    [
      'Weather usage limit reached. Try again in 30s.',
      '天気の利用上限に達しました。30秒後にもう一度お試しください。',
    ],
    [
      'Elevation usage limit reached. Try again in 2 min.',
      '標高の利用上限に達しました。2分後にもう一度お試しください。',
    ],
    ['Roundabout, exit 1', '環状交差点、1番目の出口'],
    ['Set stop 2 on the map', '地図で経由地2を指定'],
    ['2 sheets, 16 pages', '2枚、16ページ'],
  ])('writes %j as a person would', (text, own) => {
    expect(translate(text, 'ja-JP')).toBe(own);
  });
});

describe('in Simplified Chinese', () => {
  it.each([
    ['Auto (km)', '自动（公里）'],
    ['Auto (°F)', '自动（°F）'],
    [
      'Off the road: point 3 (1,2 km), point 5 (800 m). The route uses the nearest road.',
      '不在道路上：地点 3（1,2 km）、地点 5（800 m）。路线使用最近的道路。',
    ],
    ['7 points', '7 个地点'],
    ['18\u00a0min', '18\u00a0分钟'],
    ['1h 48\u00a0min', '1\u00a0小时 48\u00a0分钟'],
    ['1 local road section · 0.8 km', '1 段支路 · 0.8 km'],
    ['3 local road sections · 6.2 km', '3 段支路 · 6.2 km'],
    [
      'Imported 1 route. Existing names were kept.',
      '已导入 1 条路线。已有的名称保持不变。',
    ],
    [
      'Imported 2 routes and 1 favorite. Existing names were kept.',
      '已导入 2 条路线和 1 个收藏。已有的名称保持不变。',
    ],
    ['Favorite deleted.', '已删除收藏。'],
    ['Light to moderate headwind', '微弱至中等的逆风'],
    [
      'Very strong crosswind, direction unavailable',
      '很强的侧风（风向不可用）',
    ],
    ['rain possible around 13:00', '13:00 左右可能有雨'],
    [
      'Leave by 17:35 to arrive before sunset.',
      '在 17:35 前出发，可在日落前到达。',
    ],
    ['Daylight at the start from 05:42.', '从 05:42 起出发，起点已天亮。'],
    [
      'Weather usage limit reached. Try again in 30s.',
      '天气服务已达到使用上限。请在 30 秒后重试。',
    ],
    [
      'Elevation usage limit reached. Try again in 2 min.',
      '海拔服务已达到使用上限。请在 2 分钟后重试。',
    ],
    ['Roundabout, exit 1', '环岛，第 1 个出口'],
    ['Set stop 2 on the map', '在地图上设置途经点 2'],
    ['2 sheets, 16 pages', '2 张纸，16 页'],
  ])('writes %j as a person would', (text, own) => {
    expect(translate(text, 'zh-Hans')).toBe(own);
  });
});

describe('in Traditional Chinese', () => {
  it.each([
    ['Auto (km)', '自動（公里）'],
    ['Auto (°F)', '自動（°F）'],
    [
      'Off the road: point 3 (1,2 km), point 5 (800 m). The route uses the nearest road.',
      '不在道路上：地點 3（1,2 km）、地點 5（800 m）。路線使用最近的道路。',
    ],
    ['7 points', '7 個地點'],
    ['18\u00a0min', '18\u00a0分鐘'],
    ['1h 48\u00a0min', '1\u00a0小時 48\u00a0分鐘'],
    ['1 local road section · 0.8 km', '1 段地方道路 · 0.8 km'],
    ['3 local road sections · 6.2 km', '3 段地方道路 · 6.2 km'],
    [
      'Imported 1 route. Existing names were kept.',
      '已匯入 1 條路線。已有的名稱保持不變。',
    ],
    [
      'Imported 2 routes and 1 favorite. Existing names were kept.',
      '已匯入 2 條路線和 1 個收藏。已有的名稱保持不變。',
    ],
    ['Favorite deleted.', '已刪除收藏。'],
    ['Light to moderate headwind', '微弱至中等的逆風'],
    [
      'Very strong crosswind, direction unavailable',
      '很強的側風（風向不可用）',
    ],
    ['rain possible around 13:00', '13:00 左右可能有雨'],
    [
      'Leave by 17:35 to arrive before sunset.',
      '在 17:35 前出發，可在日落前到達。',
    ],
    ['Daylight at the start from 05:42.', '從 05:42 起出發，起點已天亮。'],
    [
      'Weather usage limit reached. Try again in 30s.',
      '天氣服務已達到使用上限。請在 30 秒後重試。',
    ],
    [
      'Elevation usage limit reached. Try again in 2 min.',
      '海拔服務已達到使用上限。請在 2 分鐘後重試。',
    ],
    ['Roundabout, exit 1', '圓環，第 1 個出口'],
    ['Set stop 2 on the map', '在地圖上設定停靠點 2'],
    ['2 sheets, 16 pages', '2 張紙，16 頁'],
  ])('writes %j as a person would', (text, own) => {
    expect(translate(text, 'zh-Hant')).toBe(own);
  });
});

describe('in Thai', () => {
  it.each([
    ['Auto (km)', 'อัตโนมัติ (km)'],
    ['Auto (°F)', 'อัตโนมัติ (°F)'],
    [
      'Off the road: point 3 (1,2 km), point 5 (800 m). The route uses the nearest road.',
      'อยู่นอกถนน: จุด 3 (1,2 km), จุด 5 (800 m) เส้นทางใช้ถนนที่ใกล้ที่สุด',
    ],
    ['7 points', '7 จุด'],
    ['18\u00a0min', '18\u00a0นาที'],
    ['1h 48\u00a0min', '1\u00a0ชม. 48\u00a0นาที'],
    ['1 local road section · 0.8 km', 'ถนนสายย่อย 1 ช่วง · 0.8 km'],
    ['3 local road sections · 6.2 km', 'ถนนสายย่อย 3 ช่วง · 6.2 km'],
    [
      'Imported 1 route. Existing names were kept.',
      'นำเข้า 1 เส้นทางแล้ว ชื่อที่มีอยู่ยังคงเดิม',
    ],
    [
      'Imported 2 routes and 1 favorite. Existing names were kept.',
      'นำเข้า 2 เส้นทาง และรายการโปรด 1 รายการแล้ว ชื่อที่มีอยู่ยังคงเดิม',
    ],
    ['Favorite deleted.', 'ลบรายการโปรดแล้ว'],
    ['Light to moderate headwind', 'ลมต้านเบาถึงปานกลาง'],
    [
      'Very strong crosswind, direction unavailable',
      'ลมขวางแรงมาก ไม่มีข้อมูลทิศทาง',
    ],
    ['rain possible around 13:00', 'อาจมีฝนราว 13:00'],
    [
      'Leave by 17:35 to arrive before sunset.',
      'ออกเดินทางภายใน 17:35 เพื่อให้ถึงก่อนดวงอาทิตย์ตก',
    ],
    ['Daylight at the start from 05:42.', 'จุดเริ่มต้นเริ่มสว่างตั้งแต่ 05:42'],
    [
      'Weather usage limit reached. Try again in 30s.',
      'ถึงขีดจำกัดการใช้ข้อมูลสภาพอากาศแล้ว ลองอีกครั้งในอีก 30\u00a0วินาที',
    ],
    [
      'Elevation usage limit reached. Try again in 2 min.',
      'ถึงขีดจำกัดการใช้ข้อมูลความสูงแล้ว ลองอีกครั้งในอีก 2\u00a0นาที',
    ],
    ['Roundabout, exit 1', 'วงเวียน ทางออกที่ 1'],
    ['Set stop 2 on the map', 'กำหนดจุดแวะ 2 บนแผนที่'],
    ['2 sheets, 16 pages', 'กระดาษ 2 แผ่น 16 หน้า'],
  ])('writes %j as a person would', (text, own) => {
    expect(translate(text, 'th-TH')).toBe(own);
  });
});

it.each(
  Object.entries({
    'en-US': 'A: B, 2 C.',
    'pt-BR': 'A: B, 2 C.',
    es: 'A: B, 2 C.',
    'fr-FR': 'A\u00a0: B, 2 C.',
    'de-DE': 'A: B, 2 C.',
    'it-IT': 'A: B, 2 C.',
    'nl-NL': 'A: B, 2 C.',
    'ja-JP': 'A：B、2C。',
    'zh-Hans': 'A：B，2C。',
    'zh-Hant': 'A：B，2C。',
    'th-TH': 'A: B, 2 C',
    'ru-RU': 'A: B, 2 C.',
    'ko-KR': 'A: B, 2 C.',
    'id-ID': 'A: B, 2 C.',
  } satisfies Record<Language, string>) as [Language, string][],
)(
  'joins what is already translated with the marks of %s',
  (language, joined) => {
    const before = getLanguage();
    try {
      speakLanguage(language);
      expect(ended(labelled('A', listed(['B', `2${space()}C`])))).toBe(joined);
    } finally {
      speakLanguage(before);
    }
  },
);

describe('in Russian', () => {
  it.each([
    ['Auto (km)', 'Авто (км)'],
    ['Auto (°F)', 'Авто (°F)'],
    [
      'Off the road: point 3 (1,2 km), point 5 (800 m). The route uses the nearest road.',
      'Не на дороге: точка 3 (1,2 km), точка 5 (800 m). Маршрут идёт по ближайшей дороге.',
    ],
    ['7 points', '7 точек'],
    ['18\u00a0min', '18\u00a0мин'],
    ['1h 48\u00a0min', '1\u00a0ч 48\u00a0мин'],
    ['1 local road section · 0.8 km', '1 участок местных дорог · 0.8 km'],
    ['3 local road sections · 6.2 km', '3 участка местных дорог · 6.2 km'],
    [
      'Imported 1 route. Existing names were kept.',
      'Импортировано: 1 маршрут. Существующие названия сохранены.',
    ],
    [
      'Imported 2 routes and 1 favorite. Existing names were kept.',
      'Импортировано: 2 маршрута и 1 избранное место. Существующие названия сохранены.',
    ],
    ['Favorite deleted.', 'Место удалено из избранного.'],
    ['Light to moderate headwind', 'Встречный ветер, слабый до умеренного'],
    [
      'Very strong crosswind, direction unavailable',
      'Боковой ветер, очень сильный, направление неизвестно',
    ],
    ['rain possible around 13:00', 'возможен дождь около 13:00'],
    [
      'Leave by 17:35 to arrive before sunset.',
      'Выезжайте не позже 17:35, чтобы прибыть до заката.',
    ],
    ['Daylight at the start from 05:42.', 'На старте светло с 05:42.'],
    [
      'Weather usage limit reached. Try again in 30s.',
      'Достигнут лимит запросов погоды. Повторите через 30\u00a0с.',
    ],
    [
      'Elevation usage limit reached. Try again in 2 min.',
      'Достигнут лимит запросов высоты. Повторите через 2\u00a0мин.',
    ],
    ['Roundabout, exit 1', 'Круговое движение, 1-й съезд'],
    ['Set stop 2 on the map', 'Укажите остановку 2 на карте'],
    ['2 sheets, 16 pages', '2 листа, 16 страниц'],
  ])('writes %j as a person would', (text, own) => {
    expect(translate(text, 'ru-RU')).toBe(own);
  });
});

describe('in Korean', () => {
  it.each([
    ['Auto (km)', '자동(km)'],
    ['Auto (°F)', '자동(°F)'],
    [
      'Off the road: point 3 (1,2 km), point 5 (800 m). The route uses the nearest road.',
      '도로에서 벗어남: 지점 3 (1,2 km), 지점 5 (800 m). 경로는 가장 가까운 도로를 사용합니다.',
    ],
    ['7 points', '지점 7개'],
    ['18\u00a0min', '18분'],
    ['1h 48\u00a0min', '1시간 48분'],
    ['1 local road section · 0.8 km', '이면도로 1구간 · 0.8 km'],
    ['3 local road sections · 6.2 km', '이면도로 3구간 · 6.2 km'],
    [
      'Imported 1 route. Existing names were kept.',
      '경로 1개를 가져왔습니다. 기존 이름은 그대로 두었습니다.',
    ],
    [
      'Imported 2 routes and 1 favorite. Existing names were kept.',
      '경로 2개와 즐겨찾기 1개를 가져왔습니다. 기존 이름은 그대로 두었습니다.',
    ],
    ['Favorite deleted.', '즐겨찾기를 삭제했습니다.'],
    ['Light to moderate headwind', '맞바람(약함~보통)'],
    [
      'Very strong crosswind, direction unavailable',
      '매우 강한 옆바람, 방향 정보 없음',
    ],
    ['rain possible around 13:00', '13:00경 비 가능성'],
    [
      'Leave by 17:35 to arrive before sunset.',
      '일몰 전에 도착하려면 17:35까지 출발하세요.',
    ],
    ['Daylight at the start from 05:42.', '출발지는 05:42부터 밝습니다.'],
    [
      'Weather usage limit reached. Try again in 30s.',
      '날씨 사용 한도에 도달했습니다. 30초 뒤에 다시 시도하세요.',
    ],
    [
      'Elevation usage limit reached. Try again in 2 min.',
      '고도 사용 한도에 도달했습니다. 2분 뒤에 다시 시도하세요.',
    ],
    ['Roundabout, exit 1', '회전교차로, 1번째 출구'],
    ['Set stop 2 on the map', '지도에서 경유지 2 지정'],
    ['2 sheets, 16 pages', '종이 2장, 16쪽'],
  ])('writes %j as a person would', (text, own) => {
    expect(translate(text, 'ko-KR')).toBe(own);
  });
});

describe('in Indonesian', () => {
  it.each([
    ['Auto (km)', 'Auto (km)'],
    ['Auto (°F)', 'Auto (°F)'],
    [
      'Off the road: point 3 (1,2 km), point 5 (800 m). The route uses the nearest road.',
      'Di luar jalan: titik 3 (1,2 km), titik 5 (800 m). Rute memakai jalan terdekat.',
    ],
    ['7 points', '7 titik'],
    ['18\u00a0min', '18\u00a0mnt'],
    ['1h 48\u00a0min', '1\u00a0jam 48\u00a0mnt'],
    ['1 local road section · 0.8 km', '1 bagian jalan lokal · 0.8 km'],
    ['3 local road sections · 6.2 km', '3 bagian jalan lokal · 6.2 km'],
    [
      'Imported 1 route. Existing names were kept.',
      '1 rute diimpor. Nama yang sudah ada dipertahankan.',
    ],
    [
      'Imported 2 routes and 1 favorite. Existing names were kept.',
      '2 rute dan 1 favorit diimpor. Nama yang sudah ada dipertahankan.',
    ],
    ['Favorite deleted.', 'Favorit dihapus.'],
    ['Light to moderate headwind', 'Angin depan lemah hingga sedang'],
    [
      'Very strong crosswind, direction unavailable',
      'Angin samping sangat kencang, arah tidak tersedia',
    ],
    ['rain possible around 13:00', 'mungkin hujan sekitar 13:00'],
    [
      'Leave by 17:35 to arrive before sunset.',
      'Berangkat paling lambat 17:35 agar tiba sebelum matahari terbenam.',
    ],
    [
      'Daylight at the start from 05:42.',
      'Di titik awal sudah terang mulai 05:42.',
    ],
    [
      'Weather usage limit reached. Try again in 30s.',
      'Batas penggunaan cuaca tercapai. Coba lagi dalam 30\u00a0detik.',
    ],
    [
      'Elevation usage limit reached. Try again in 2 min.',
      'Batas penggunaan ketinggian tercapai. Coba lagi dalam 2\u00a0menit.',
    ],
    ['Roundabout, exit 1', 'Bundaran, jalan keluar ke-1'],
    ['Set stop 2 on the map', 'Tentukan singgahan 2 di peta'],
    ['2 sheets, 16 pages', '2 lembar, 16 halaman'],
  ])('writes %j as a person would', (text, own) => {
    expect(translate(text, 'id-ID')).toBe(own);
  });
});
