import type { Language } from './languages';

/** What the page not found says (src/pages/404.astro), which has every
 * language in its HTML and shows one (src/not-found.ts). */
export const NOT_FOUND: Record<
  Language,
  { title: string; heading: string; text: string; back: string }
> = {
  'en-US': {
    title: 'Nautavo: Page not found',
    heading: 'Page not found',
    text: 'This address does not exist or was mistyped.',
    back: 'Plan a route',
  },
  'pt-BR': {
    title: 'Nautavo: Página não encontrada',
    heading: 'Página não encontrada',
    text: 'Esse endereço não existe ou foi digitado incorretamente.',
    back: 'Planejar uma rota',
  },
  es: {
    title: 'Nautavo: Página no encontrada',
    heading: 'Página no encontrada',
    text: 'Esta dirección no existe o está mal escrita.',
    back: 'Planificar una ruta',
  },
  'fr-FR': {
    title: 'Nautavo: Page introuvable',
    heading: 'Page introuvable',
    text: "Cette adresse n'existe pas ou a été mal saisie.",
    back: 'Planifier un itinéraire',
  },
  'de-DE': {
    title: 'Nautavo: Seite nicht gefunden',
    heading: 'Seite nicht gefunden',
    text: 'Diese Adresse gibt es nicht, oder sie enthält einen Tippfehler.',
    back: 'Route planen',
  },
  'it-IT': {
    title: 'Nautavo: Pagina non trovata',
    heading: 'Pagina non trovata',
    text: 'Questo indirizzo non esiste o contiene un errore di battitura.',
    back: 'Pianifica un percorso',
  },
  'nl-NL': {
    title: 'Nautavo: Pagina niet gevonden',
    heading: 'Pagina niet gevonden',
    text: 'Dit adres bestaat niet of bevat een typefout.',
    back: 'Route plannen',
  },
  'ja-JP': {
    title: 'Nautavo: ページが見つかりません',
    heading: 'ページが見つかりません',
    text: 'このアドレスは存在しないか、入力に誤りがあります。',
    back: 'ルートを計画',
  },
  'zh-Hans': {
    title: 'Nautavo: 找不到页面',
    heading: '找不到页面',
    text: '此网址不存在，或输入有误。',
    back: '规划路线',
  },
  'zh-Hant': {
    title: 'Nautavo: 找不到頁面',
    heading: '找不到頁面',
    text: '此網址不存在，或輸入有誤。',
    back: '規劃路線',
  },
  'th-TH': {
    title: 'Nautavo: ไม่พบหน้านี้',
    heading: 'ไม่พบหน้านี้',
    text: 'ที่อยู่นี้ไม่มีอยู่หรือพิมพ์ไม่ถูกต้อง',
    back: 'วางแผนเส้นทาง',
  },
  'ru-RU': {
    title: 'Nautavo: Страница не найдена',
    heading: 'Страница не найдена',
    text: 'Такого адреса нет, или он введён с ошибкой.',
    back: 'Спланировать маршрут',
  },
  'ko-KR': {
    title: 'Nautavo: 페이지를 찾을 수 없음',
    heading: '페이지를 찾을 수 없습니다',
    text: '이 주소는 없거나 잘못 입력되었습니다.',
    back: '경로 계획하기',
  },
  'id-ID': {
    title: 'Nautavo: Halaman tidak ditemukan',
    heading: 'Halaman tidak ditemukan',
    text: 'Alamat ini tidak ada atau salah ketik.',
    back: 'Rencanakan rute',
  },
};
