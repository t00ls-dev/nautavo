import { expect, type Page } from '@playwright/test';
import { isPhone, type Screen, type View } from './screens';

// The accessibility problems this version is known to have, with what each one
// means to a person. page-accessibility.spec.ts and keyboard.spec.ts, which found
// them, fail on any other: another rule, control, name, reason or screen. They
// fail as well on an entry they no longer find, so what is solved leaves this
// list in the same change. An entry only records what was already published; a
// new problem is solved, not added here.

interface Expected {
  /** What is found, as the tests' report names it. */
  problem: string;
  /** The axe-core rule that finds it, or the check of keyboard.spec.ts. */
  rule: string;
  /** A selector of the elements that have it, and no other. */
  control: string;
  /** Their accessible name in each language, where the name is what is wrong. */
  name?: RegExp;
  /** What the check says of it, where the rule alone says too little. */
  why?: RegExp;
  /** The screens that show it, where not all may. */
  screens?: readonly Screen[];
  /** Who meets it, how, and what would solve it. */
  context: string;
}
export interface KnownProblem extends Expected {
  /** Its success criterion in WCAG 2.2. */
  criterion: string;
  /** Every screen that shows it, on phones alone with `phones`. */
  screens: readonly Screen[];
  phones?: true;
}

/** Found by axe-core (page-accessibility.spec.ts). */
export const AXE_PROBLEMS: readonly KnownProblem[] = [
  {
    problem: 'a row of Saved leaves its second line out of its name',
    rule: 'label-content-name-mismatch',
    criterion: '2.5.3 Label in Name (A)',
    control: '.library-open',
    name: /^(Open saved route|Abrir rota salva|Abrir ruta guardada|Ouvrir l'itinéraire enregistré\s|Gespeicherte Route öffnen|Apri percorso salvato|Opgeslagen route openen|保存済みルートを開く|打开已保存的路线|開啟已儲存的路線|เปิดเส้นทางที่บันทึกไว้|Открыть сохранённый маршрут|저장된 경로 열기|Buka rute tersimpan)(?:: |：)Coast loop$|^(Show on map|Mostrar no mapa|Mostrar en el mapa|Afficher sur la carte\s|Auf der Karte zeigen|Mostra sulla mappa|Op de kaart tonen|地図に表示|在地图上显示|在地圖上顯示|แสดงบนแผนที่|Показать на карте|지도에서 보기|Tampilkan di peta)(?:: |：)Bakery$/,
    screens: ['Saved routes', 'Favorite places'],
    context:
      'A route shows "Coast loop 42 km" and is named "Open saved route: Coast loop"; a favorite shows its place and is named "Show on map: Bakery". A screen reader says neither the distance nor the place, and a voice command with all the row shows does not open it. The second line should be in the name too.',
  },
  {
    problem: 'an action of Export leaves its second line out of its name',
    rule: 'label-content-name-mismatch',
    criterion: '2.5.3 Label in Name (A)',
    control: '#share, #share-image, #print-route',
    name: /^(Copy link|Route image|Print route|Copiar link|Imagem da rota|Imprimir rota|Copiar enlace|Imagen de la ruta|Imprimir ruta|Copier le lien|Image de l'itinéraire|Imprimer l'itinéraire|Link kopieren|Bild der Route|Route drucken|Copia link|Immagine del percorso|Stampa percorso|Link kopiëren|Routeafbeelding|Route printen|リンクをコピー|ルート画像|ルートを印刷|复制链接|路线图片|打印路线|複製連結|路線圖片|列印路線|คัดลอกลิงก์|ภาพเส้นทาง|พิมพ์เส้นทาง|Скопировать ссылку|Картинка маршрута|Распечатать маршрут|링크 복사|경로 이미지|경로 인쇄|Salin tautan|Gambar rute|Cetak rute)$/,
    screens: ['Export'],
    context:
      'Under "Copy link" the button shows "Recalculated when opened", which only who sees it gets to know. The second line should describe the button (aria-describedby) or be in its name.',
  },
  {
    problem: "a weather card's name puts other words among those it shows",
    rule: 'label-content-name-mismatch',
    criterion: '2.5.3 Label in Name (A)',
    control: '.weather-card',
    name: /(Show on map|Mostrar no mapa|Mostrar en el mapa|Afficher sur la carte|Auf der Karte zeigen|Mostra sulla mappa|Op de kaart tonen|地図に表示|在地图上显示|在地圖上顯示|แสดงบนแผนที่|Показать на карте|지도에서 보기|Tampilkan di peta).*(Rain|Chuva|Lluvia|Pluie|Regen|Pioggia|雨|ฝน|Дождь|비|Hujan) 80%/,
    screens: ['Weather'],
    context:
      'All the card shows is in its name, with "Show on map", the date and "Rain" in between, so a voice command has to say it as the name does. Those words belong before or after what the card shows.',
  },
  {
    problem: "a step's name says the road's number twice",
    rule: 'label-content-name-mismatch',
    criterion: '2.5.3 Label in Name (A)',
    control: '.step-item',
    name: /· RJ-071 · Coast road \/ RJ-071 ·/,
    screens: ['Itinerary'],
    context:
      'For a road with a name and a number, which routers give together: the step shows "Coast road / RJ-071" and is named "RJ-071 · Coast road / RJ-071". The number should be in the name once.',
  },
  {
    problem: "the map's weather marks have no space before km/h",
    rule: 'label-content-name-mismatch',
    criterion: '2.5.3 Label in Name (A)',
    control: '.weather-marker',
    name: /^20\s(?:km\/h|км\/ч) · (View weather|Ver clima|Voir la météo\s|Wetter ansehen|Vedi il meteo|Weer bekijken|天気を見る|查看天气|查看天氣|ดูสภาพอากาศ|Смотреть погоду|날씨 보기|Lihat cuaca)(?:: |：)/,
    screens: [
      'Plan with a route',
      'Itinerary',
      'Weather',
      'Elevation',
      'Trip options',
      'A point of the map',
      'Points at one place',
      'A point chosen at that place',
      'Export',
    ],
    context:
      'A false alarm to a person, as the mark shows "20 km/h" and its name starts with it. The number and the unit are two elements with no space between them in the text, which the rule reads as "20km/h". A space there would end it.',
  },
  {
    problem: 'a place found has no space between its lines',
    rule: 'label-content-name-mismatch',
    criterion: '2.5.3 Label in Name (A)',
    control: '.suggestion-place',
    name: /^Coast road(?:, |、|，)Rio de Janeiro(?:, |、|，)Brazil(?:, |、|，)(Number not found|Número não localizado|Número no encontrado|Numéro introuvable|Hausnummer nicht gefunden|Numero civico non trovato|Nummer niet gevonden|番地が見つかりません|未找到门牌号|找不到門牌號碼|ไม่พบบ้านเลขที่|Номер дома не найден|건물 번호를 찾을 수 없음|Nomor tidak ditemukan)$/,
    screens: ['Places found for a point'],
    context:
      'A false alarm to a person, as each line shown is in the name, in order. The lines are elements of a grid with no space between them in the text, which the rule reads as "Coast roadRio de Janeiro".',
  },
  {
    problem: 'a button that counts down to another code is named without it',
    rule: 'label-content-name-mismatch',
    criterion: '2.5.3 Label in Name (A)',
    control: '#account-resend, #account-delete-resend',
    name: /^(New code|Novo código|Send a new code|Enviar novo código|Nuevo código|Enviar un nuevo código|Nouveau code|Envoyer un nouveau code|Neuer Code|Neuen Code senden|Nuovo codice|Invia un nuovo codice|Nieuwe code|Nieuwe code versturen|新しいコード|新しいコードを送信|重新发送|发送新验证码|重新傳送|寄送新驗證碼|รหัสใหม่|ส่งรหัสใหม่|Новый код|Отправить новый код|새 코드|새 코드 보내기|Kode baru|Kirim kode baru)$/,
    screens: ['My account, its code', 'Delete account, step 3'],
    context:
      'A choice of the code (waitWords in src/app/account/): the button shows "New code in 58s" and keeps the plain name, so a screen reader is not told each second. A voice command finds it by "New code". The time left could describe the button instead.',
  },
];

/** Found by going through the site with a keyboard (keyboard.spec.ts). */
export const KEYBOARD_PROBLEMS: readonly KnownProblem[] = [
  {
    problem: 'the open Export menu covers what Tab reaches after it',
    rule: 'focus-hidden',
    criterion: '2.4.11 Focus Not Obscured (Minimum) (AA)',
    control: ':not(#export-menu, #export-menu *)',
    why: /^under export-menu$/,
    screens: ['Export'],
    context:
      'Tab goes on from the last action to the page behind, with the menu still open over it: over the points on a computer and over nearly everything on a phone, where Escape no longer closes it either, as the menu hears that key only with the focus inside (popupMenu in src/popup-menu.ts). Leaving it should close it, or the page behind should be out of reach, as with More.',
  },
  {
    problem: 'an action of Export leaves the focus nowhere',
    rule: 'focus-lost',
    criterion: '2.4.3 Focus Order (A)',
    control: '#download, #share-image, #print-route, #close-export',
    why: /^to the page$/,
    screens: ['Export'],
    context:
      'The menu closes with the focus on the action chosen, which goes with it, so the focus falls to the page: after a download, after Close and once the sheets of Share image and Print route close. The next Tab starts far from Export. The focus should go back to the Export button, as it does with Escape.',
  },
  {
    problem: "a point's menu covers the marks under it",
    rule: 'focus-hidden',
    criterion: '2.4.11 Focus Not Obscured (Minimum) (AA)',
    control: '.route-marker, .weather-marker',
    why: /^under map-popup point-popup$/,
    screens: ['A point of the map'],
    phones: true,
    context:
      'Tab goes from the menu of a point to the points and weather marks, with the menu still open over the ones beside it. Escape no longer closes it either, as it hears that key only with the focus inside (createPointPopup in src/point-removal.ts). The route of these checks shows it on a phone; on a computer it takes points as close on the screen. Leaving the menu should close it.',
  },
];

/** What axe-core leaves for a person to decide (docs/ACCESSIBILITY.md). */
export const FOR_A_PERSON: readonly Expected[] = [
  {
    problem: 'contrast over the map, a picture, a gradient or a sheet',
    rule: 'color-contrast',
    control: '*',
    // Not the ones it leaves for their own colors, as text on its same color.
    why: /background color could not be determined|too short to determine|only non-text characters|has no value/,
    context:
      'axe-core cannot tell the color behind the text, or whether one letter, a sign or an empty field is text.',
  },
  {
    problem: 'an empty list of suggestions',
    rule: 'aria-required-children',
    control: '[role="listbox"]:empty',
    context: 'The list is in the page, with no height, before any suggestion.',
  },
  {
    problem: 'the zoom buttons show a sign',
    rule: 'label-content-name-mismatch',
    control: '.map-zoom-in, .map-zoom-out',
    context: '"+" and "−" are named "Zoom in" and "Zoom out".',
  },
  {
    problem: "a chosen point's marker is larger than its box",
    rule: 'target-size',
    control: '.route-marker.active',
    context: 'Its size is drawn past the 30 by 38 px it takes.',
  },
  {
    problem: 'the speed of a navigation has a name on a paragraph',
    rule: 'aria-prohibited-attr',
    control: '#nav-speed',
    context: 'Screen readers differ on the name of a paragraph.',
  },
  {
    problem: 'nothing to skip to while More is open',
    rule: 'bypass',
    control: 'html',
    screens: ['More'],
    context: 'More leaves the rest of the page out of reach, titles included.',
  },
];

/** The problems of `all` that `screen` has. */
export const knownOn = (
  screen: Screen,
  view: View,
  all: readonly KnownProblem[],
): KnownProblem[] =>
  all.filter(
    ({ screens, phones }) =>
      screens.includes(screen) && (!phones || isPhone(view)),
  );

/** A problem as a check found it. */
export interface Finding {
  rule: string;
  /** A selector of the element that has it. */
  target: string;
  /** What the check says of it. */
  why: string;
}
/**
 * Splits what was found in `page` into the entries of `expected` it is, by
 * name, and what is none of them, as whoever has to solve it needs it.
 */
export async function sorted(
  page: Page,
  found: readonly Finding[],
  expected: readonly Expected[],
): Promise<{ known: string[]; others: string[] }> {
  const elements = await page.evaluate(
    ([targets, controls]) =>
      targets.map((target) => {
        const element = document.querySelector(target);
        return {
          name:
            element?.getAttribute('aria-label') ??
            element?.textContent.replace(/\s+/g, ' ').trim().slice(0, 60),
          shown:
            element instanceof HTMLElement
              ? element.innerText.replace(/\s+/g, ' ').trim()
              : '',
          is: controls.map((control) => !!element?.matches(control)),
        };
      }),
    [
      found.map(({ target }) => target),
      expected.map(({ control }) => control),
    ] as const,
  );
  const known = new Set<string>();
  const others = new Set<string>();
  found.forEach(({ rule, target, why }, i) => {
    const { name, shown, is } = elements[i];
    // axe-core takes the marks over and under Thai letters for spaces, so it
    // does not find there a text that the name has as it shows.
    if (
      rule === 'label-content-name-mismatch' &&
      shown &&
      /\p{M}/u.test(shown + name) &&
      name?.includes(shown)
    )
      return;
    const entry = expected.find(
      (e, n) =>
        e.rule === rule &&
        is[n] &&
        (!e.name || e.name.test(name ?? '')) &&
        (!e.why || e.why.test(why)),
    );
    if (entry) known.add(entry.problem);
    else others.add(`${rule}: ${target} "${name}" ${why}`);
  });
  return { known: [...known], others: [...others] };
}
/**
 * Fails on what is new in `where` and on what it no longer has of `expected`,
 * and lets the test go on to the next screen, whatever this one had.
 */
export function expectOnly(
  expected: readonly KnownProblem[],
  { known, others }: Awaited<ReturnType<typeof sorted>>,
  where: string,
) {
  expect.soft(others, `new in ${where}`).toEqual([]);
  const solved = expected
    .map(({ problem }) => problem)
    .filter((problem) => !known.includes(problem));
  expect
    .soft(solved, `not in ${where} any more: update accessibility-problems.ts`)
    .toEqual([]);
}
