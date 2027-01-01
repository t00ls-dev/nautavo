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
};
