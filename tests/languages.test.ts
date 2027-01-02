import { describe, expect, it } from 'vitest';
import { languageControls } from './language-controls';
import { builtPages, readPage } from './repo-files';

const controls = (html: string) =>
  languageControls(false, new DOMParser().parseFromString(html, 'text/html'));

describe('the control of the language', () => {
  it('is in no page as it is built but in Settings, what does not show included', () => {
    const pages = builtPages();
    expect(pages).toContain('404.html');
    for (const page of [...pages, 'areas/saved.html', 'areas/account.html'])
      expect(
        controls(readPage(page)).filter(({ inSettings }) => !inSettings),
        page,
      ).toEqual([]);
    expect(controls(readPage('areas/settings.html'))).toEqual([
      { what: 'select language', inSettings: true },
    ]);
  });

  it.each([
    // The two there were, and other ways to offer the same.
    '<select><option>EN</option><option>PT</option></select>',
    '<a href="#help-pt" lang="pt-BR" hreflang="pt-BR">Português</a>',
    '<a href="./help?lang=pt-BR">Read this page</a>',
    '<article lang="pt-BR"><a href="./help#help-en">Ajuda</a></article>',
    '<button aria-label="Idioma">A</button>',
    '<label>Portuguese <input type="radio"></label>',
    '<button>Read in Portuguese</button>',
    '<button>Mudar idioma</button>',
    '<button>PT / EN</button>',
    '<button>Change language</button>',
    '<a href="./help">Ver em português</a>',
    '<a href="./help">Leer en español</a>',
    '<a href="./help">Lire en français</a>',
    '<a href="./help">Auf Deutsch lesen</a>',
    '<a href="./help">Leggi in italiano</a>',
    '<a href="./help">Lees in het Nederlands</a>',
    '<a href="./help">日本語で読む</a>',
    '<a href="./help">閱讀中文版</a>',
    '<a href="./help">阅读中文版</a>',
    '<a href="./help">อ่านฉบับภาษาไทย</a>',
    '<a href="./help">Читать на русском</a>',
    '<a href="./help">한국어로 읽기</a>',
    '<a href="./help">Baca dalam bahasa Indonesia</a>',
    '<button>Cambiar idioma</button>',
    '<button>EN / PT / ES</button>',
    '<button>zh-Hant</button>',
    '<button>EN / zh-Hans</button>',
    '<article lang="zh-Hans"><a href="./help?lang=zh-Hant">A</a></article>',
    '<article lang="zh-Hans"><a href="./help#help-zh-hant">A</a></article>',
    '<a href="./help#help-es">Ayuda</a>',
    '<select aria-label="Language"><option>Auto</option></select>',
  ])('is found in %s', (html) => {
    expect(controls(html)).toHaveLength(1);
  });

  it.each([
    '<a href="./help">Help</a>',
    '<a href="#import-en">Import a file</a>',
    '<button>Center on Portugal</button>',
    '<article lang="pt-BR"><a href="./help#help-pt">Ajuda</a></article>',
    '<article lang="es"><a href="./help#help-es">Ayuda</a></article>',
    '<article lang="fr-FR"><a href="./help#help-fr">Aide</a></article>',
    '<article lang="de-DE"><a href="./help#help-de">Hilfe</a></article>',
    '<article lang="it-IT"><a href="./help#help-it">Guida</a></article>',
    '<article lang="nl-NL"><a href="./help#help-nl">Help</a></article>',
    '<article lang="ja-JP"><a href="./help#help-ja">ヘルプ</a></article>',
    '<article lang="zh-Hans"><a href="./help#help-zh-hans">帮助</a></article>',
    '<article lang="zh-Hant"><a href="./help#help-zh-hant">說明</a></article>',
    '<article lang="th-TH"><a href="./help#help-th">ความช่วยเหลือ</a></article>',
    '<article lang="ru-RU"><a href="./help#help-ru">Справка</a></article>',
    '<article lang="ko-KR"><a href="./help#help-ko">도움말</a></article>',
    '<article lang="id-ID"><a href="./help#help-id">Bantuan</a></article>',
    '<select><option>Kilometers</option><option>Miles</option></select>',
  ])('is not taken for %s', (html) => {
    expect(controls(html)).toEqual([]);
  });
});
