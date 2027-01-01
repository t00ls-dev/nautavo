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
  es: [
    {
      question: '¿Nautavo puede planificar una ruta en bicicleta?',
      answer:
        'Sí. Planifica rutas por calles y carreteras, según las normas de tránsito, con tiempos basados en la velocidad media que eliges. No planifica por ciclovías ni senderos; para esos caminos, importa un trazado GPX hecho en otro sitio, y Nautavo conserva su forma.',
    },
    {
      question: '¿Cómo evito las vías sin pavimentar?',
      answer:
        'Deja activada la opción Evitar vías sin pavimentar, como viene de forma predeterminada. Pide una ruta sin las vías sin pavimentar registradas en OpenStreetMap; si ese servicio de rutas falla, la ruta puede pasar por ellas, y la fila Atención lo indica. El color Superficie muestra las que quedan a lo largo de la ruta.',
    },
    {
      question: '¿Cómo veo las subidas de una ruta?',
      answer:
        'Abre Elevación para ver el perfil y las subidas, o elige el color Pendiente en Capas y análisis para verlas sobre la línea de la ruta.',
    },
    {
      question: '¿Muestra el viento a lo largo de la ruta?',
      answer:
        'Sí. Cada tarjeta del clima compara el viento previsto con tu dirección en ese lugar y a esa hora, e indica viento en contra, a favor o lateral.',
    },
    {
      question: '¿Puedo enviar la ruta a mi ciclocomputador?',
      answer:
        'Sí. Exporta un recorrido TCX o FIT con un punto en cada giro, o un GPX con el trazado completo, y carga el archivo en el dispositivo.',
    },
    {
      question: '¿Puedo seguir la ruta en el teléfono?',
      answer:
        'Sí, con Navegar, que por ahora es experimental: funciona en el navegador y necesita la pantalla encendida y la pestaña abierta. Para recorridos largos, exporta la ruta a una app de navegación.',
    },
  ],
  'ko-KR': [
    {
      question: 'Nautavo로 자전거 경로를 계획할 수 있나요?',
      answer:
        '네. 교통 법규에 따라 시내 도로와 일반 도로에서 경로를 계획하며 시간은 설정한 평균 속도로 계산합니다. 자전거 도로나 산길을 따라 계획하지는 않습니다. 그런 길은 다른 곳에서 그린 GPX 트랙을 가져오면 Nautavo가 모양을 그대로 유지합니다.',
    },
    {
      question: '비포장도로는 어떻게 피하나요?',
      answer:
        "처음에 켜져 있는 '비포장도로 피하기'를 그대로 켜 두세요. OpenStreetMap에 비포장으로 표시된 도로를 뺀 경로를 요청합니다. 해당 경로 서비스가 실패하면 그런 도로를 지날 수 있으며 '주의' 줄에서 알려 줍니다. '노면' 색상에서 경로에 남은 비포장 구간을 볼 수 있습니다.",
    },
    {
      question: '경로의 오르막은 어떻게 보나요?',
      answer:
        "'고도'를 열어 고도 그래프와 오르막을 보거나 '레이어 및 분석'에서 '경사도' 색상을 선택해 경로의 선에서 확인하세요.",
    },
    {
      question: '경로의 바람을 보여 주나요?',
      answer:
        '네. 각 날씨 카드는 예보된 바람을 그 장소와 시각에 내가 가는 방향과 비교해 맞바람, 뒷바람, 옆바람인지 알려 줍니다.',
    },
    {
      question: '경로를 자전거 컴퓨터로 보낼 수 있나요?',
      answer:
        '네. 회전마다 코스 포인트가 있는 TCX나 FIT 코스 또는 전체 트랙이 담긴 GPX로 내보낸 뒤 파일을 기기에 넣으세요.',
    },
    {
      question: '휴대전화에서 경로를 따라갈 수 있나요?',
      answer:
        "네, '길 안내'로 할 수 있으며 현재는 실험적 기능입니다. 브라우저에서 실행되며 화면을 켜고 탭을 열어 두어야 합니다. 먼 거리를 탈 때는 경로를 내비게이션 앱으로 내보내세요.",
    },
  ],
};
