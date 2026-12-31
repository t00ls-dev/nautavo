import type { Faq } from '../../components/schema';

/** The questions of the page, shown in it and told to search engines. */
export const faq: Faq = {
  'en-US': [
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
  'pt-BR': [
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
};
