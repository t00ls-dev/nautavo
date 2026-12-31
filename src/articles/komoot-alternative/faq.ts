import type { Faq } from '../../components/schema';

/** The questions of the page, shown in it and told to search engines. */
export const faq: Faq = {
  'en-US': [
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
  'pt-BR': [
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
};
