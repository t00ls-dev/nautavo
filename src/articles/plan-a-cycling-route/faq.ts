import type { Faq } from '../../components/schema';

/** The questions of the page, shown in it and told to search engines. */
export const faq: Faq = {
  'en-US': [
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
  'pt-BR': [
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
};
