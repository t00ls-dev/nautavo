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
  'zh-Hans': [
    {
      question: '什么是 GPX 文件？',
      answer:
        '一种用于 GPS 数据的开放文件格式。它包含要跟随的轨迹、有名称的航点，通常还有海拔，大多数 GPS 设备、手表和导航应用都能打开。',
    },
    {
      question: '如何用路线创建 GPX 文件？',
      answer:
        '在 Nautavo 的地图上规划路线，选择「导出」，选择 GPX 并下载文件。文件包含完整的轨迹和你的途经点。',
    },
    {
      question: 'GPX 文件包含海拔吗？',
      answer:
        '包含，前提是页面中有海拔：导入文件中记录的海拔，或打开「海拔」时加载的剖面图。如需包含海拔，请在下载前打开「海拔」。',
    },
    {
      question: '可以将 FIT 或 TCX 文件转换为 GPX 吗？',
      answer:
        '可以。导入文件，将其用作路线，然后导出为 GPX。轨迹及其中的点会保留；记录的时间和传感器数据不会保留。',
    },
    {
      question: 'GPX、TCX 还是 FIT：应该用哪一种？',
      answer:
        'GPX 是通用性最广的格式，并保留完整的轨迹。对于会播报转弯的设备，请选择 TCX 或 FIT 路线；对于只能打开 FIT 路线的设备，请选择 FIT。',
    },
    {
      question: '路线链接会保留导入的轨迹吗？',
      answer:
        '不会。链接会保留路线的地点和选项，打开时会重新计算路线。如需保留导入的轨迹，请保存路线或导出文件。',
    },
  ],
  'zh-Hant': [
    {
      question: '什麼是 GPX 檔案？',
      answer:
        '一種用於 GPS 資料的開放檔案格式。它包含要跟隨的軌跡、有名稱的航點，通常還有海拔，大多數 GPS 裝置、手錶和導航應用程式都能開啟。',
    },
    {
      question: '如何用路線建立 GPX 檔案？',
      answer:
        '在 Nautavo 的地圖上規劃路線，選擇「匯出」，選擇 GPX 並下載檔案。檔案包含完整的軌跡和你的停靠點。',
    },
    {
      question: 'GPX 檔案包含海拔嗎？',
      answer:
        '包含，前提是頁面中有海拔：匯入檔案中記錄的海拔，或開啟「海拔」時載入的剖面圖。如需包含海拔，請在下載前開啟「海拔」。',
    },
    {
      question: '可以將 FIT 或 TCX 檔案轉換為 GPX 嗎？',
      answer:
        '可以。匯入檔案，將其用作路線，然後匯出為 GPX。軌跡及其中的點會保留；記錄的時間和感測器資料不會保留。',
    },
    {
      question: 'GPX、TCX 還是 FIT：應該用哪一種？',
      answer:
        'GPX 是通用性最廣的格式，並保留完整的軌跡。對於會播報轉彎的裝置，請選擇 TCX 或 FIT 路線；對於只能開啟 FIT 路線的裝置，請選擇 FIT。',
    },
    {
      question: '路線連結會保留匯入的軌跡嗎？',
      answer:
        '不會。連結會保留路線的地點和選項，開啟時會重新計算路線。如需保留匯入的軌跡，請儲存路線或匯出檔案。',
    },
  ],
};
