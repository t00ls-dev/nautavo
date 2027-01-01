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
  'nl-NL': {
    title: 'Nautavo: Pagina niet gevonden',
    heading: 'Pagina niet gevonden',
    text: 'Dit adres bestaat niet of bevat een typefout.',
    back: 'Route plannen',
  },
};
