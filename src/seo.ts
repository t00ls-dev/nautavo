/** Plan's page, which the app's other areas are too. */
const app = {
  en: [
    'Nautavo: Route Planner & GPX Export',
    'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, print and download GPX. Optional account.',
  ],
  pt: [
    'Nautavo: Planejador de rotas e exportação GPX',
    'Crie rotas pelas ruas, importe GPX, FIT ou TCX, reveja atividades, veja clima, elevação, pavimento e travessias, imprima e baixe em GPX. Conta opcional.',
  ],
} as const;
/** An area beside Plan: its own title, Plan's description and canonical. */
const area = (en: string, pt: string) =>
  ({
    en: [`Nautavo: ${en}`, app.en[1]],
    pt: [`Nautavo: ${pt}`, app.pt[1]],
  }) as const;
/** The title and the description of each page, by language. */
export const texts = {
  app,
  home: {
    en: ['Nautavo: Route Planner', app.en[1]],
    pt: ['Nautavo: Planejador de rotas', app.pt[1]],
  },
  saved: area('Saved', 'Salvos'),
  account: area('My account', 'Minha conta'),
  settings: area('Settings', 'Ajustes'),
  help: {
    en: [
      'Nautavo: Route Planning & GPX Help',
      'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.',
    ],
    pt: [
      'Nautavo: Ajuda para criar e exportar rotas',
      'Aprenda a criar e editar rotas, importar GPX, FIT e TCX, rever atividades, ver clima, elevação, pavimento e travessias, imprimir, navegar e compartilhar.',
    ],
  },
  changelog: {
    en: [
      "Nautavo: What's New",
      'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.',
    ],
    pt: [
      'Nautavo: Novidades',
      'Veja o que mudou há pouco no Nautavo: os principais recursos novos e melhorias no planejador de rotas e na exportação GPX, com os meses anteriores.',
    ],
  },
  'changelog-2026-11': {
    en: [
      "Nautavo: What's New in November 2026",
      'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.',
    ],
    pt: [
      'Nautavo: Novidades de novembro de 2026',
      'As principais mudanças no Nautavo em novembro de 2026: a primeira versão, navegação, lugares favoritos, atividades gravadas, rota impressa, travessias e mais.',
    ],
  },
  komoot: {
    en: [
      'Nautavo: A Komoot Alternative for Route Planning',
      'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.',
    ],
    pt: [
      'Nautavo: Alternativa ao Komoot para planejar rotas',
      'Compare Nautavo e Komoot lado a lado: planejamento, importação de GPX, FIT e TCX, clima, elevação, impressão, navegação e como mudar de um para o outro.',
    ],
  },
  compare: {
    en: [
      'Nautavo: Route Planners Compared',
      'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.',
    ],
    pt: [
      'Nautavo: Comparativo de planejadores de rotas',
      'Nautavo, Komoot, Strava, Ride with GPS e Plotaroute comparados: planejamento, importação e exportação de arquivos, clima, elevação, mapas offline e navegação.',
    ],
  },
  gpx: {
    en: [
      'Nautavo: How to Create a GPX File',
      'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.',
    ],
    pt: [
      'Nautavo: Como criar um arquivo GPX',
      'Crie um arquivo GPX de uma rota planejada no mapa: marque os pontos, confira a rota e exporte a trilha completa em GPX, ou percursos TCX e FIT com curvas.',
    ],
  },
  cycling: {
    en: [
      'Nautavo: How to Plan a Cycling Route',
      'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.',
    ],
    pt: [
      'Nautavo: Como planejar uma rota de ciclismo',
      'Planeje uma rota de ciclismo pelas ruas, confira o clima na hora de passagem, as subidas, o pavimento e as travessias, e depois exporte, imprima ou compartilhe.',
    ],
  },
  privacy: {
    en: [
      'Nautavo: Privacy',
      'What Nautavo keeps on your device and in the optional account, what it sends to routing, search, weather and map services, and how visits are counted.',
    ],
    pt: [
      'Nautavo: Privacidade',
      'O que o Nautavo guarda no aparelho e na conta opcional, o que envia aos serviços de rotas, busca, clima e mapa, e como as visitas são contadas.',
    ],
  },
  terms: {
    en: [
      'Nautavo: Terms of Use',
      'The terms for using Nautavo: a route planner offered as it is, an optional account for adults, map data and services, and the traffic rules on the way.',
    ],
    pt: [
      'Nautavo: Termos de uso',
      'Os termos de uso do Nautavo: oferecido como está, uma conta opcional para adultos, os dados do mapa e serviços, e as regras de trânsito no caminho.',
    ],
  },
} as const;
export type SeoPage = keyof typeof texts;

const SITE = import.meta.env.SITE_URL;
/**
 * Every page has one indexable URL per language: English at the bare path (also
 * x-default) and Portuguese with `?lang=pt`, matching the hreflang alternates
 * in the HTML (src/components/Head.astro) and the sitemap. The canonical is set
 * only here, so the raw HTML never names the English URL as canonical of the
 * Portuguese one. The app's areas are one page, whose URL is Plan's.
 */
const PATHS = {
  app: 'plan',
  home: '',
  saved: 'plan',
  account: 'plan',
  settings: 'plan',
  help: 'help',
  changelog: 'changelog',
  'changelog-2026-11': 'changelog-2026-11',
  komoot: 'komoot-alternative',
  compare: 'compare-route-planners',
  gpx: 'create-a-gpx-file',
  cycling: 'plan-a-cycling-route',
  privacy: 'privacy',
  terms: 'terms',
} as const;

/** `?lang=pt` for Portuguese, nothing for English (the bare URL). */
export function languageQuery(language: 'en' | 'pt'): string {
  return language === 'pt' ? '?lang=pt' : '';
}

export function canonicalUrl(
  language: 'en' | 'pt',
  page: SeoPage = 'app',
): string {
  return SITE + PATHS[page] + languageQuery(language);
}

/** The page the metadata is of, kept when only the language changes. */
let shown: SeoPage = 'app';
export function updateSeo(language: 'en' | 'pt', page: SeoPage = shown): void {
  shown = page;
  const pt = language === 'pt';
  const [title, description] = texts[page][language];
  document.title = title;
  for (const selector of [
    'meta[name="description"]',
    'meta[property="og:description"]',
    'meta[name="twitter:description"]',
  ])
    document.querySelector(selector)?.setAttribute('content', description);
  for (const selector of [
    'meta[property="og:title"]',
    'meta[name="twitter:title"]',
  ])
    document.querySelector(selector)?.setAttribute('content', title);
  document
    .querySelector('meta[property="og:locale"]')
    ?.setAttribute('content', pt ? 'pt_BR' : 'en_US');
  const url = canonicalUrl(language, page);
  let canonical = document.querySelector<HTMLLinkElement>(
    'link[rel=canonical]',
  );
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.append(canonical);
  }
  canonical.href = url;
  document
    .querySelector('meta[property="og:url"]')
    ?.setAttribute('content', url);
}
