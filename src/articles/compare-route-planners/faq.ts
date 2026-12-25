import type { Faq } from '../../components/schema';

/** The questions of the page, shown in it and told to search engines. */
export const faq: Faq = {
  en: [
    {
      question: 'Which route planner is best?',
      answer:
        'It depends on what you need. To plan in the browser, see the weather, elevation, surface and crossings along the route and take it as a file, a printout or a link, Nautavo. For navigation with voice and offline maps, Komoot or Ride with GPS. For training and a social feed, Strava. For many editing tools on a website, Plotaroute.',
    },
    {
      question: 'Which ones show the weather along the route?',
      answer:
        'Nautavo shows the forecast at the time you pass each place, and Komoot shows the weather along the route. Ride with GPS shows wind forecasts and weather alerts for a route, and Plotaroute shows a forecast for a place.',
    },
    {
      question: 'Which route planners export GPX?',
      answer:
        'All five. Nautavo exports the full track as GPX, plus TCX and FIT courses with turns when available. Ride with GPS also exports TCX and FIT courses, Strava and Plotaroute export TCX, and Komoot exports GPX only.',
    },
    {
      question: 'Which ones work without installing an app?',
      answer:
        'All five plan routes on a website. Nautavo runs entirely in the browser, navigation included; the others navigate in their mobile apps.',
    },
    {
      question: 'Is Nautavo open source?',
      answer:
        'Yes. Its code is open source under the MIT license and published on GitHub.',
    },
    {
      question: 'Which route planners have voice navigation?',
      answer:
        'Komoot, Ride with GPS and Plotaroute (in beta) in their apps, and Strava for runs, walks and hikes. In Nautavo it is experimental and runs in the browser.',
    },
  ],
  pt: [
    {
      question: 'Qual é o melhor planejador de rotas?',
      answer:
        'Depende do que você precisa. Para planejar no navegador, ver clima, elevação, pavimento e travessias ao longo da rota e levá-la como arquivo, impressão ou link, Nautavo. Para navegar com voz e mapas offline, Komoot ou Ride with GPS. Para treinos e uma rede social, Strava. Para muitas ferramentas de edição num site, Plotaroute.',
    },
    {
      question: 'Quais mostram o clima ao longo da rota?',
      answer:
        'O Nautavo mostra a previsão na hora em que você passa por cada lugar, e o Komoot mostra o clima ao longo da rota. O Ride with GPS mostra previsão de vento e alertas de tempo para uma rota, e o Plotaroute mostra a previsão de um lugar.',
    },
    {
      question: 'Quais planejadores exportam GPX?',
      answer:
        'Os cinco. O Nautavo exporta a trilha completa em GPX, além de percursos TCX e FIT com as curvas, quando disponíveis. O Ride with GPS também exporta percursos TCX e FIT, Strava e Plotaroute exportam TCX, e o Komoot exporta só GPX.',
    },
    {
      question: 'Quais funcionam sem instalar aplicativo?',
      answer:
        'Os cinco planejam rotas num site. O Nautavo roda inteiro no navegador, inclusive a navegação; os outros navegam nos aplicativos para celular.',
    },
    {
      question: 'O Nautavo tem código aberto?',
      answer:
        'Sim. O código é aberto, sob a licença MIT, e publicado no GitHub.',
    },
    {
      question: 'Quais planejadores têm navegação por voz?',
      answer:
        'Komoot, Ride with GPS e Plotaroute (em teste) nos aplicativos, e o Strava para corrida, caminhada e trilha. No Nautavo ela é experimental e roda no navegador.',
    },
  ],
};
