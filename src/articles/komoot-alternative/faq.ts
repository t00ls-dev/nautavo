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
  es: [
    {
      question: '¿Nautavo es una alternativa a Komoot?',
      answer:
        'Para planificar, sí: crea rutas por vías reales, importa GPX, FIT y TCX, exporta GPX, TCX y FIT, y muestra el clima, la elevación, la superficie y los puntos de cruce a lo largo del camino. Para navegar con voz y mapas sin conexión, la app de Komoot es la mejor opción.',
    },
    {
      question: '¿Cómo llevo mis rutas de Komoot a Nautavo?',
      answer:
        'Descarga cada ruta de Komoot como archivo GPX e impórtala en Nautavo. El trazado conserva su forma, y puedes guardarlo con un nombre.',
    },
    {
      question: '¿Puedo enviar una ruta a mi dispositivo GPS?',
      answer:
        'Sí. Exporta la ruta en GPX, o como recorrido TCX o FIT con un punto en cada giro, y carga el archivo en el dispositivo.',
    },
    {
      question: '¿Qué tipo de rutas planifica Nautavo?',
      answer:
        'Rutas por calles y carreteras. Las indicaciones siguen las normas de tránsito, y los tiempos se calculan con la velocidad media que eliges, para que el plan se ajuste a tu ritmo.',
    },
    {
      question: '¿Nautavo tiene navegación por voz?',
      answer:
        'Sí, como función experimental que se usa en el navegador. Necesita la pantalla encendida y la pestaña abierta, porque de lo contrario los navegadores dejan de seguir la posición. Para viajes largos, exporta la ruta a una app de navegación o a un dispositivo GPS.',
    },
    {
      question: '¿Nautavo funciona sin conexión?',
      answer:
        'No. Nautavo necesita conexión para abrirse. Una página que ya está abierta conserva tus rutas guardadas, y lo que necesita la red se carga de nuevo cuando vuelve la conexión.',
    },
  ],
  'ko-KR': [
    {
      question: 'Nautavo는 Komoot의 대안이 되나요?',
      answer:
        '계획용으로는 그렇습니다. 실제 도로에서 경로를 만들고 GPX, FIT, TCX를 가져오고 GPX, TCX, FIT로 내보내며 그 길의 날씨, 고도, 노면, 다리와 터널을 보여 줍니다. 음성과 오프라인 지도로 길 안내를 받으려면 Komoot 앱이 더 낫습니다.',
    },
    {
      question: 'Komoot의 경로를 Nautavo로 어떻게 가져오나요?',
      answer:
        'Komoot에서 각 경로를 GPX 파일로 내려받아 Nautavo에서 가져오세요. 트랙의 모양은 그대로 유지되며 이름을 붙여 저장할 수 있습니다.',
    },
    {
      question: '경로를 GPS 기기로 보낼 수 있나요?',
      answer:
        '네. 경로를 GPX로, 또는 회전마다 코스 포인트가 있는 TCX나 FIT 코스로 내보낸 뒤 파일을 기기에 넣으세요.',
    },
    {
      question: 'Nautavo는 어떤 경로를 계획하나요?',
      answer:
        '시내 도로와 일반 도로를 지나는 경로입니다. 안내는 교통 법규를 따르고 시간은 설정한 평균 속도로 계산하므로 계획이 내 속도에 맞습니다.',
    },
    {
      question: 'Nautavo에 음성 길 안내가 있나요?',
      answer:
        '네, 브라우저에서 실행되는 실험적 기능으로 제공합니다. 화면을 켜고 탭을 열어 두지 않으면 브라우저가 추적을 멈춥니다. 먼 거리를 이동할 때는 경로를 내비게이션 앱이나 GPS 기기로 내보내세요.',
    },
    {
      question: 'Nautavo를 오프라인에서 쓸 수 있나요?',
      answer:
        '아니요. Nautavo를 열려면 인터넷 연결이 필요합니다. 이미 열린 페이지에서는 저장된 경로를 계속 쓸 수 있고 네트워크가 필요한 것은 연결이 돌아오면 다시 불러옵니다.',
    },
  ],
};
