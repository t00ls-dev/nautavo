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
  'ko-KR': [
    {
      question: 'GPX 파일은 무엇인가요?',
      answer:
        'GPS 데이터를 위한 개방형 파일 형식입니다. 따라갈 트랙, 이름이 있는 웨이포인트, 그리고 흔히 고도가 들어 있으며 대부분의 GPS 기기, 시계, 내비게이션 앱에서 열 수 있습니다.',
    },
    {
      question: '경로로 GPX 파일을 어떻게 만드나요?',
      answer:
        "Nautavo의 지도에서 경로를 계획하고 '내보내기'를 선택한 뒤 GPX를 골라 파일을 내려받으세요. 전체 트랙과 경유지가 들어 있습니다.",
    },
    {
      question: 'GPX 파일에 고도가 들어가나요?',
      answer:
        "네, 페이지에 고도가 있으면 들어갑니다. 가져온 파일에 기록된 고도나 '고도'를 열 때 불러온 그래프입니다. 포함하려면 내려받기 전에 '고도'를 여세요.",
    },
    {
      question: 'FIT나 TCX 파일을 GPX로 바꿀 수 있나요?',
      answer:
        '네. 파일을 가져와 경로로 사용한 뒤 GPX로 내보내세요. 트랙과 지점은 옮겨지지만 기록된 시간과 센서 데이터는 옮겨지지 않습니다.',
    },
    {
      question: 'GPX, TCX, FIT 중에서 무엇을 써야 하나요?',
      answer:
        'GPX는 가장 널리 읽히는 형식이며 전체 트랙을 담습니다. 회전을 알려 주는 기기에는 TCX나 FIT 코스를, FIT 코스만 여는 기기에는 FIT를 선택하세요.',
    },
    {
      question: '경로 링크에 가져온 트랙이 들어가나요?',
      answer:
        '아니요. 링크에는 경로의 지점과 옵션이 들어가며 열 때 경로를 다시 계산합니다. 가져온 트랙을 보관하려면 경로를 저장하거나 파일로 내보내세요.',
    },
  ],
};
