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
  es: [
    {
      question: '¿Qué es un archivo GPX?',
      answer:
        'Un formato de archivo abierto para datos de GPS. Contiene un trazado que seguir, puntos de paso con nombre y, a menudo, la elevación, y la mayoría de los dispositivos GPS, relojes y apps de navegación pueden abrirlo.',
    },
    {
      question: '¿Cómo creo un archivo GPX a partir de una ruta?',
      answer:
        'Planifica la ruta en el mapa de Nautavo, elige Exportar, selecciona GPX y descarga el archivo. Contiene el trazado completo y tus paradas.',
    },
    {
      question: '¿El archivo GPX incluye la elevación?',
      answer:
        'Sí, cuando la página la tiene: la elevación grabada en un archivo importado o el perfil que se carga al abrir Elevación. Abre Elevación antes de descargar para incluirla.',
    },
    {
      question: '¿Puedo convertir un archivo FIT o TCX a GPX?',
      answer:
        'Sí. Importa el archivo, úsalo como ruta y expórtalo en GPX. El trazado y sus puntos se conservan; las horas grabadas y los datos de los sensores, no.',
    },
    {
      question: 'GPX, TCX o FIT: ¿cuál conviene usar?',
      answer:
        'GPX es el formato más compatible y conserva el trazado completo. Elige un recorrido TCX o FIT para un dispositivo que anuncia los giros, y FIT para uno que solo abre recorridos FIT.',
    },
    {
      question: '¿El enlace de una ruta conserva un trazado importado?',
      answer:
        'No. El enlace conserva los puntos y las opciones de la ruta, y la ruta se calcula de nuevo al abrirlo. Para conservar un trazado importado, guarda la ruta o exporta el archivo.',
    },
  ],
  'de-DE': [
    {
      question: 'Was ist eine GPX-Datei?',
      answer:
        'Ein offenes Dateiformat für GPS-Daten. Es enthält einen Track zum Folgen, benannte Wegpunkte und oft die Höhe, und die meisten GPS-Geräte, Uhren und Navigations-Apps können es öffnen.',
    },
    {
      question: 'Wie erstelle ich eine GPX-Datei aus einer Route?',
      answer:
        'Plane die Route in Nautavo auf der Karte, wähle Exportieren, dann GPX, und lade die Datei herunter. Sie enthält den vollständigen Track und deine Zwischenstopps.',
    },
    {
      question: 'Enthält die GPX-Datei die Höhe?',
      answer:
        'Ja, wenn die Seite sie hat: die in einer importierten Datei aufgezeichnete Höhe oder das Profil, das geladen wird, wenn du Höhe öffnest. Öffne Höhe vor dem Download, um sie aufzunehmen.',
    },
    {
      question: 'Kann ich eine FIT- oder TCX-Datei in GPX umwandeln?',
      answer:
        'Ja. Importiere die Datei, verwende sie als Route und exportiere sie als GPX. Der Track und seine Punkte werden übernommen; aufgezeichnete Zeiten und Sensordaten nicht.',
    },
    {
      question: 'GPX, TCX oder FIT: Was soll ich nehmen?',
      answer:
        'GPX ist das am weitesten verbreitete Format und behält den vollständigen Track. Wähle eine TCX- oder FIT-Strecke für ein Gerät, das Abbiegungen ankündigt, und FIT für ein Gerät, das nur FIT-Strecken öffnet.',
    },
    {
      question: 'Behält ein Routenlink einen importierten Track?',
      answer:
        'Nein. Ein Link behält die Punkte und Optionen der Route, und die Route wird beim Öffnen neu berechnet. Um einen importierten Track zu behalten, speichere die Route oder exportiere die Datei.',
    },
  ],
};
