import { describe, expect, it } from 'vitest';
import { languages, partId, translatedLanguages } from '../src/languages';
import {
  builtPages,
  pageFile,
  readPage,
  readPageIn,
  readRepoFile,
} from './repo-files';

// What the public site says of the project itself (docs/INTERFACE.md, What the
// public site says): the repository and its license are not a subject of it.
// The credits and licenses of others stay, in the help and in
// THIRD_PARTY_NOTICES.txt, which is not read here.

/** Every text the site publishes about itself, by name: the pages with their
 * metadata, structured data and text, in English and as each has them in any
 * other language. */
const texts = [
  ...builtPages().map((file) => [file, readPage(file)]),
  ...builtPages()
    .filter((file) => !['plan.html', '404.html'].includes(file))
    .flatMap((file) =>
      translatedLanguages.map((language) => [
        `${file} in ${language}`,
        readPage(pageFile(file, language)),
      ]),
    ),
  ...[
    'src/seo.ts',
    'public/llms.txt',
    'public/manifest.webmanifest',
    'src/brand/social-card.svg',
  ].map((file) => [file, readRepoFile(file)]),
].map(([name, text]) => [name, text.replace(/\s+/g, ' ')]);

describe('public site', () => {
  it.each(texts)('%s has no link to the repository of Nautavo', (_, text) => {
    expect(text).not.toMatch(/github\.com\/[\w-]+\/nautavo\b/i);
    expect(text).not.toMatch(/t00ls-dev/i);
  });

  it.each(texts)('%s does not present Nautavo as open source', (_, text) => {
    // The apps of others that the help and a guide name are open source.
    expect(text).not.toMatch(
      /open[- ]source(?![ -](apps such as|apps wie|comme|come|zoals|など) OsmAnd|-(en|pt|es|fr|de|it|nl|ja|zh-hans|zh-hant|th|ru|ko|id)\b)|código abierto(?! como OsmAnd)|código aberto(?! como OsmAnd)|código[^.<]{0,20} (é aberto|es abierto)|code (source )?ouvert|quelloffen|offene[rn]? quell(text|code)|codice (sorgente )?aperto|opensource(?!-apps zoals OsmAnd)|open broncode|オープンソース(?!アプリ)|ソースコード|开源(?!应用)|源代码|開源(?!應用)|原始碼|(?<!แอป)โอเพนซอร์ส|ซอร์สโค้ด|(?<!Приложения с )открыт(ый|ым) исходн|오픈소스(?! 앱)|소스 코드|sumber terbuka(?! seperti OsmAnd)|kode sumber/i,
    );
    expect(text).not.toMatch(
      /opensource\.org|(under the|sob a|bajo la|,) (MIT license|licença MIT|licencia MIT)|MIT[- ]licensed|licensed under (the )?MIT|(source code|código-fonte|código fuente) (on|no|en) GitHub|software li[bv]re|Nautavo[^.。<]{0,60}(MITライセンス|MIT 许可|MIT 授權|licence MIT|MIT-Lizenz|licenza MIT|MIT-licentie)|code source sur GitHub|logiciel libre|Quell(text|code) auf GitHub|freie Software|codice (sorgente )?su GitHub|software libero|broncode op GitHub|vrije software|自由ソフトウェア|自由软件|自由軟體|Nautavo[^<]{0,60}สัญญาอนุญาต MIT|ซอฟต์แวร์เสรี|Nautavo[^.<]{0,60}лицензи(я|и|ей) MIT|свободное программное обеспечение|Nautavo[^.<]{0,60}MIT 라이선스|자유 소프트웨어|Nautavo[^.<]{0,60}lisensi MIT|kode (sumber )?di GitHub|perangkat lunak bebas/i,
    );
  });

  it.each(texts)(
    '%s promises no price and no use without account',
    (_, text) => {
      // Facts of the account (what is kept only after signing in) are allowed.
      expect(text).not.toMatch(
        /\bfree (to use|of charge|forever|route|planner|app)\b|\b(for|100%|is|always|completely) free\b|\bat no cost\b|isAccessibleForFree|"price"|priceCurrency|gr[aá]tis|gratuit[oa]|\bde graça\b|\bs(em|in) (custos?|costos?|coste|pagar)\b|\bgratuit(e|ement)?s?\b|\bsans (frais|payer)\b|\bkostenlos(?!en Limit)|\bgratis\b|\bohne (Kosten|Gebühren)\b|\bumsonst\b|\bgratuit[oaie]\b|\bgratuitamente\b|\bsenza (costi|pagare)\b|\bkosteloos\b|\bzonder (kosten|betaling)\b|無料|無償|免费|无偿|免費|ฟรี|ไม่มีค่าใช้จ่าย|ไม่เสียค่า|бесплатн(о|ый|ая)|даром|무료(?! 한도)|공짜|\bgratis\b|\bcuma-cuma\b|\btanpa (biaya|bayar|membayar)\b/i,
      );
      expect(text).not.toMatch(
        /\bno (account|sign-?up|login|registration)\b|\b(works?|use it|usable|plan) without (an account|signing in)|(not|n't) need an account|optional account|account[^.<]{0,20} optional/i,
      );
      expect(text).not.toMatch(
        /(funciona|use|usar|planeje) sem (uma )?conta\b|sem (precisar de |criar )(uma )?conta\b|\bsem (cadastro|login)\b|precis[ao] (de|ter|criar) (uma )?conta|conta[^.<]{0,15} opcional/i,
      );
      expect(text).not.toMatch(
        /(funciona|usa|usar|úsalo|planifica) sin (una )?cuenta\b|sin (necesidad de |necesitar |crear )(una )?cuenta\b|\bsin (registro|registrarte|iniciar sesión)\b|necesit[ao]s? (tener |crear )?(una )?cuenta|cuenta[^.<]{0,15} opcional/i,
      );
      expect(text).not.toMatch(
        /(fonctionne|utiliser|utilisez|planifiez) sans compte\b|sans (avoir besoin de |créer (de |un )?)compte\b|\bsans (inscription|vous inscrire|vous connecter)\b|besoin (de |d'un |de créer un )compte|compte[^.<]{0,15} facultatif/i,
      );
      expect(text).not.toMatch(
        /(funktioniert|nutzbar|nutzen|nutze|plane) ohne (ein )?(Benutzer)?konto\b|\bohne (Anmeldung|Registrierung|dich anzumelden)\b|(kein|brauchst (du )?ein) konto (nötig|erforderlich|notwendig)|konto[^.<]{0,15} (optional|freiwillig)/i,
      );
      expect(text).not.toMatch(
        /(funziona|usalo|usare|usa|pianifica) senza (un )?account\b|\bsenza (registrazione|registrarti|accedere|creare un account)\b|(non serve|senza bisogno di|non hai bisogno di) un account|account[^.<]{0,15} (facoltativo|opzionale)/i,
      );
      expect(text).not.toMatch(
        /(werkt|gebruik|gebruiken|plan) zonder (een )?account\b|\bzonder (registratie|in te loggen|je aan te melden)\b|geen account (nodig|vereist)|account[^.<]{0,15} (optioneel|vrijwillig)/i,
      );
      expect(text).not.toMatch(
        /アカウント(なし|不要|は(必要ありません|いりません))|登録不要|ログイン不要/i,
      );
      expect(text).not.toMatch(
        /(无需|不需要|不用|没有)(账户|注册|登录)|账户[^。<]{0,10}可选/i,
      );
      expect(text).not.toMatch(
        /(無需|不需要|不用|沒有)(帳號|註冊|登入)|帳號[^。<]{0,10}可選/i,
      );
      expect(text).not.toMatch(
        /ไม่(ต้อง|จำเป็นต้อง)(มี|สร้าง|ใช้)?(บัญชี|สมัคร|ลงทะเบียน|เข้าสู่ระบบ)|บัญชี[^<]{0,10}ไม่บังคับ/i,
      );
      expect(text).not.toMatch(
        /без (аккаунта|регистрации)|(аккаунт|регистрация) не (нужен|нужна|требуется)/i,
      );
      expect(text).not.toMatch(
        /(계정|가입|로그인)(이|은)? ?(없이|필요 ?없)|계정[^.<]{0,10}선택 사항/i,
      );
      expect(text).not.toMatch(
        /\btanpa (perlu )?(membuat |mendaftar |punya |memiliki )?(akun|mendaftar|pendaftaran|registrasi|masuk)\b|\btidak (perlu|memerlukan|butuh) akun\b|akun[^.<]{0,15} opsional/i,
      );
    },
  );

  it('keeps the credits, attributions and licenses of others', () => {
    for (const language of languages) {
      const article = readPageIn('help.html', language).getElementById(
        partId('help', language),
      )!;
      const text = article.textContent.replace(/\s+/g, ' ');
      for (const credit of [
        'OpenStreetMap',
        'ODbL',
        'OpenMapTiles',
        'OpenFreeMap',
        'Terrain Tiles (Mapzen)',
        'EOX',
        'CC BY-NC-SA 4.0',
        'Open-Meteo',
        'CC BY 4.0',
        'Copernicus DEM GLO-90',
        'World Magnetic Model',
        'MapLibre GL JS',
        'maplibre-contour',
        'fflate',
        'OSRM',
        'Valhalla',
        'Nominatim',
        'Photon',
      ])
        expect(text, `${language}: ${credit}`).toContain(credit);
      for (const link of [
        './THIRD_PARTY_NOTICES.txt',
        'https://www.openstreetmap.org/copyright',
        'https://open-meteo.com/',
        'https://creativecommons.org/licenses/by/4.0/',
        // The privacy page says the help links to these.
        'https://operations.osmfoundation.org/policies/nominatim/',
        'https://openfreemap.org/tos/',
        'https://open-meteo.com/en/terms',
        'https://routing.openstreetmap.de/about.html',
      ])
        expect(
          article.querySelector(`a[href="${link}"]`),
          `${language}: ${link}`,
        ).not.toBeNull();
    }
  });
});
