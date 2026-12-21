import type { Language } from '../i18n';

export interface Question {
  question: string;
  answer: string;
}

/**
 * The questions of the comparisons and the guides, by the page's name
 * (`data-page`): each page shows them (FaqSection.vue) and describes them in
 * its JSON-LD (`renderPage` in src/site/render.ts) from here.
 */
export const FAQ = {
  komoot: {
    en: [
      {
        question: 'Is Nautavo a Komoot alternative?',
        answer:
          'For planning, yes: it builds routes on real roads, imports GPX, FIT and TCX, exports GPX, TCX and FIT, and shows weather, elevation, surface and crossings along the way. For navigation with voice and offline maps, the Komoot app is the better choice.',
      },
      {
        question: 'How do I bring my routes from Komoot to Nautavo?',
        answer:
          'Download each route from Komoot as a GPX file and import it in Nautavo. The track keeps its shape, and you can save it with a name.',
      },
      {
        question: 'Can I send a route to my GPS device?',
        answer:
          'Yes. Export the route as GPX, or as a TCX or FIT course with a course point at each turn, and load the file on the device.',
      },
      {
        question: 'What kind of routes does Nautavo plan?',
        answer:
          'Routes on streets and roads. The directions follow traffic rules, and times come from the average speed you set, so the plan matches your own pace.',
      },
      {
        question: 'Does Nautavo have voice navigation?',
        answer:
          'Yes, as an experimental feature that runs in the browser. It needs the screen on and the tab open, since browsers stop tracking otherwise. For long trips, export the route to a navigation app or a GPS device.',
      },
      {
        question: 'Does Nautavo work offline?',
        answer:
          'No. Nautavo needs a connection to open. A page that is already open keeps your saved routes, and what needs the network loads again when the connection returns.',
      },
    ],
    pt: [
      {
        question: 'O Nautavo é uma alternativa ao Komoot?',
        answer:
          'Para planejar, sim: ele cria rotas pelas ruas, importa GPX, FIT e TCX, exporta GPX, TCX e FIT e mostra clima, elevação, pavimento e travessias ao longo do caminho. Para navegar com voz e mapas offline, o aplicativo do Komoot é a melhor escolha.',
      },
      {
        question: 'Como levo minhas rotas do Komoot para o Nautavo?',
        answer:
          'Baixe cada rota do Komoot como arquivo GPX e importe no Nautavo. A trilha mantém o traçado, e você pode salvá-la com um nome.',
      },
      {
        question: 'Posso mandar a rota para o meu aparelho GPS?',
        answer:
          'Sim. Exporte a rota em GPX, ou como percurso TCX ou FIT com um ponto em cada curva, e carregue o arquivo no aparelho.',
      },
      {
        question: 'Que tipo de rota o Nautavo planeja?',
        answer:
          'Rotas por ruas e estradas. As instruções seguem as regras de trânsito, e os tempos vêm da velocidade média que você escolhe, para o plano seguir o seu ritmo.',
      },
      {
        question: 'O Nautavo tem navegação por voz?',
        answer:
          'Sim, como recurso experimental que roda no navegador. Ela precisa da tela ligada e da aba aberta, porque os navegadores param de acompanhar a posição fora disso. Para viagens longas, exporte a rota para um aplicativo de navegação ou um aparelho GPS.',
      },
      {
        question: 'O Nautavo funciona sem internet?',
        answer:
          'Não. O Nautavo precisa de conexão para abrir. Uma página já aberta mantém as rotas salvas, e o que depende da rede volta a carregar quando a conexão retorna.',
      },
    ],
  },
  compare: {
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
  },
  gpx: {
    en: [
      {
        question: 'What is a GPX file?',
        answer:
          'An open file format for GPS data. It holds a track to follow, named waypoints and often the elevation, and most GPS devices, watches and navigation apps can open it.',
      },
      {
        question: 'How do I create a GPX file from a route?',
        answer:
          'Plan the route on the map in Nautavo, choose Export, pick GPX and download the file. It holds the full track and your stops.',
      },
      {
        question: 'Does the GPX file include the elevation?',
        answer:
          'Yes, when the page has it: the elevation recorded in an imported file, or the profile loaded when you open Elevation. Open Elevation before you download to include it.',
      },
      {
        question: 'Can I convert a FIT or TCX file to GPX?',
        answer:
          'Yes. Import the file, use it as a route and export it as GPX. The track and its points carry over; recorded times and sensor data do not.',
      },
      {
        question: 'GPX, TCX or FIT: which one should I use?',
        answer:
          'GPX is the most widely read format and keeps the full track. Choose a TCX or FIT course for a device that announces turns, and FIT for a device that opens only FIT courses.',
      },
      {
        question: 'Does a route link keep an imported track?',
        answer:
          'No. A link keeps the route points and options, and the route is calculated again when it opens. To keep an imported track, save the route or export the file.',
      },
    ],
    pt: [
      {
        question: 'O que é um arquivo GPX?',
        answer:
          'Um formato de arquivo aberto para dados de GPS. Ele guarda uma trilha a seguir, pontos de passagem com nome e muitas vezes a elevação, e a maioria dos aparelhos GPS, relógios e aplicativos de navegação abre esse arquivo.',
      },
      {
        question: 'Como crio um arquivo GPX a partir de uma rota?',
        answer:
          'Planeje a rota no mapa do Nautavo, escolha Exportar, marque GPX e baixe o arquivo. Ele guarda a trilha completa e as suas paradas.',
      },
      {
        question: 'O arquivo GPX leva a elevação?',
        answer:
          'Sim, quando a página tem a elevação: a gravada num arquivo importado, ou o perfil carregado quando você abre Elevação. Abra Elevação antes de baixar para incluí-la.',
      },
      {
        question: 'Posso converter um arquivo FIT ou TCX em GPX?',
        answer:
          'Sim. Importe o arquivo, use-o como rota e exporte em GPX. A trilha e os pontos vão junto; os tempos gravados e os dados de sensor não.',
      },
      {
        question: 'GPX, TCX ou FIT: qual usar?',
        answer:
          'O GPX é o formato mais lido e guarda a trilha completa. Escolha um percurso TCX ou FIT para um aparelho que anuncia as curvas, e FIT para um aparelho que só abre percursos FIT.',
      },
      {
        question: 'O link da rota guarda uma trilha importada?',
        answer:
          'Não. O link guarda os pontos e as opções da rota, e a rota é calculada de novo quando ele abre. Para guardar uma trilha importada, salve a rota ou exporte o arquivo.',
      },
    ],
  },
  cycling: {
    en: [
      {
        question: 'Can Nautavo plan a cycling route?',
        answer:
          'Yes. It plans routes on streets and roads, following traffic rules, with times from the average speed you set. It does not plan along cycle paths or trails; for those, import a GPX track drawn elsewhere, and Nautavo keeps its shape.',
      },
      {
        question: 'How do I avoid unpaved roads?',
        answer:
          'Keep Avoid unpaved roads on, as it is to begin with. It asks for a route without the unpaved roads mapped in OpenStreetMap; if that router fails, the route may use them, and the Attention row says so. The Surface coloring shows what remains along the route.',
      },
      {
        question: 'How do I see the climbs on a route?',
        answer:
          'Open Elevation for the profile and the climbs, or choose the Grade coloring in Layers and analyses to see them on the route line.',
      },
      {
        question: 'Does it show the wind along the route?',
        answer:
          'Yes. Each weather card compares the forecast wind with your direction at that place and hour, and says headwind, tailwind or crosswind.',
      },
      {
        question: 'Can I send the route to my bike computer?',
        answer:
          'Yes. Export a TCX or FIT course with a course point at each turn, or GPX with the full track, and load the file on the device.',
      },
      {
        question: 'Can I follow the route on my phone?',
        answer:
          'Yes, with Navigate, which is experimental today: it runs in the browser and needs the screen on and the tab open. For long rides, export the route to a navigation app.',
      },
    ],
    pt: [
      {
        question: 'O Nautavo planeja rotas de ciclismo?',
        answer:
          'Sim. Ele planeja rotas por ruas e estradas, seguindo as regras de trânsito, com tempos pela velocidade média que você escolhe. Ele não planeja por ciclovias nem trilhas; para esses caminhos, importe uma trilha GPX traçada em outro lugar, e o Nautavo mantém o traçado.',
      },
      {
        question: 'Como evito vias sem asfalto?',
        answer:
          'Deixe Evitar vias sem asfalto ligada, como ela começa. Ela pede uma rota sem as vias sem asfalto mapeadas no OpenStreetMap; se esse roteador falhar, a rota pode passar por elas, e a linha Atenção avisa. A coloração Pavimento mostra o que sobra ao longo da rota.',
      },
      {
        question: 'Como vejo as subidas da rota?',
        answer:
          'Abra Elevação para ver o perfil e as subidas, ou escolha a coloração Inclinação em Camadas e análises para vê-las na linha da rota.',
      },
      {
        question: 'Ele mostra o vento ao longo da rota?',
        answer:
          'Sim. Cada cartão de clima compara o vento previsto com o seu sentido naquele lugar e hora, e diz vento contra, a favor ou lateral.',
      },
      {
        question: 'Posso mandar a rota para o meu ciclocomputador?',
        answer:
          'Sim. Exporte um percurso TCX ou FIT com um ponto em cada curva, ou GPX com a trilha completa, e carregue o arquivo no aparelho.',
      },
      {
        question: 'Posso seguir a rota no celular?',
        answer:
          'Sim, com Navegar, que hoje é experimental: roda no navegador e precisa da tela ligada e da aba aberta. Para pedais longos, exporte a rota para um aplicativo de navegação.',
      },
    ],
  },
} satisfies Record<string, Record<Language, Question[]>>;
