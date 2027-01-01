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
  'zh-Hans': [
    {
      question: 'Nautavo 可以规划骑行路线吗？',
      answer:
        '可以。它沿街道和公路规划路线，遵循交通规则，时间根据你设置的平均速度计算。它不沿自行车道或小径规划；如需走这类路线，请导入在别处绘制的 GPX 轨迹，Nautavo 会保持它的形状。',
    },
    {
      question: '如何避开未铺装道路？',
      answer:
        '保持「避开未铺装道路」开启，它初始即为开启。它会请求不含 OpenStreetMap 中标为未铺装道路的路线；如果该路线服务失败，路线可能会经过这些道路，「注意事项」会加以说明。「路面」着色会显示沿途剩余的未铺装路段。',
    },
    {
      question: '如何查看路线上的爬坡？',
      answer:
        '打开「海拔」查看剖面图和爬坡，或在「图层与分析」中选择「坡度」着色，在路线上查看。',
    },
    {
      question: '会显示沿途的风吗？',
      answer:
        '会。每张天气卡片都会将预报的风与你在该地点和该时刻的行进方向比较，并注明逆风、顺风或侧风。',
    },
    {
      question: '可以把路线发送到我的码表吗？',
      answer:
        '可以。导出为在每个转弯处带有路线提示点的 TCX 或 FIT 路线，或导出含完整轨迹的 GPX，然后将文件加载到设备中。',
    },
    {
      question: '可以在手机上沿路线行进吗？',
      answer:
        '可以，使用「导航」。它目前是实验性功能：在浏览器中运行，需要屏幕常亮且标签页保持打开。长途骑行时，请将路线导出到导航应用。',
    },
  ],
  'zh-Hant': [
    {
      question: 'Nautavo 可以規劃自行車路線嗎？',
      answer:
        '可以。它沿街道和公路規劃路線，遵循交通規則，時間根據你設定的平均速度計算。它不沿腳踏車道或小徑規劃；如需走這類路線，請匯入在別處繪製的 GPX 軌跡，Nautavo 會保持它的形狀。',
    },
    {
      question: '如何避開未鋪設道路？',
      answer:
        '保持「避開未鋪設道路」開啟，它初始即為開啟。它會請求不含 OpenStreetMap 中標為未鋪設道路的路線；如果該路線服務失敗，路線可能會經過這些道路，「注意事項」會加以說明。「路面」上色會顯示沿途剩餘的未鋪設路段。',
    },
    {
      question: '如何查看路線上的爬坡？',
      answer:
        '開啟「海拔」查看剖面圖和爬坡，或在「圖層與分析」中選擇「坡度」上色，在路線上查看。',
    },
    {
      question: '會顯示沿途的風嗎？',
      answer:
        '會。每張天氣卡片都會將預報的風與你在該地點和該時刻的行進方向比較，並註明逆風、順風或側風。',
    },
    {
      question: '可以把路線傳送到我的碼錶嗎？',
      answer:
        '可以。匯出為在每個轉彎處帶有路線提示點的 TCX 或 FIT 路線，或匯出含完整軌跡的 GPX，然後將檔案載入到裝置中。',
    },
    {
      question: '可以在手機上沿路線行進嗎？',
      answer:
        '可以，使用「導航」。它目前是實驗性功能：在瀏覽器中執行，需要螢幕保持亮起且分頁保持開啟。長途騎自行車時，請將路線匯出到導航應用程式。',
    },
  ],
};
