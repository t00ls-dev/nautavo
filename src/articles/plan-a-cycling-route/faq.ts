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
  'ru-RU': [
    {
      question: 'Может ли Nautavo построить веломаршрут?',
      answer:
        'Да. Он строит маршруты по улицам и дорогам, следует правилам движения и рассчитывает время по заданной средней скорости. Велодорожки и тропы он не использует; для них импортируйте трек GPX, созданный в другом приложении, и Nautavo сохранит его форму.',
    },
    {
      question: 'Как избежать дорог без покрытия?',
      answer:
        'Оставьте включённым пункт "Избегать дорог без покрытия", каким он был вначале. Он запрашивает маршрут без дорог, отмеченных в OpenStreetMap как дороги без покрытия; если эта служба маршрутов не отвечает, маршрут может пройти по ним, и об этом скажет строка "Внимание". Раскраска "Покрытие" показывает, что осталось на маршруте.',
    },
    {
      question: 'Как увидеть подъёмы на маршруте?',
      answer:
        'Откройте раздел "Высота", чтобы увидеть профиль и подъёмы, или выберите раскраску "Уклон" в разделе "Слои и анализ", чтобы увидеть их на линии маршрута.',
    },
    {
      question: 'Показан ли ветер на маршруте?',
      answer:
        'Да. Каждая карточка погоды сравнивает прогноз ветра с вашим направлением в этом месте и в этот час и говорит, встречный он, попутный или боковой.',
    },
    {
      question: 'Можно ли отправить маршрут на мой велокомпьютер?',
      answer:
        'Да. Экспортируйте курс TCX или FIT с точкой курса на каждом повороте или GPX с полным треком и загрузите файл на устройство.',
    },
    {
      question: 'Можно ли следовать маршруту на телефоне?',
      answer:
        'Да, с помощью навигации. Сейчас она экспериментальная: работает в браузере, экран должен быть включён, а вкладка открыта. Для дальних поездок экспортируйте маршрут в навигационное приложение.',
    },
  ],
};
