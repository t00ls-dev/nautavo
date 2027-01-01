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
  'th-TH': [
    {
      question: 'Nautavo ใช้แทน Komoot ได้ไหม?',
      answer:
        'สำหรับการวางแผน ได้: สร้างเส้นทางบนถนนจริง นำเข้า GPX, FIT และ TCX ส่งออก GPX, TCX และ FIT และแสดงสภาพอากาศ ความสูง พื้นผิว และจุดข้ามตลอดทาง สำหรับการนำทางด้วยเสียงและแผนที่ออฟไลน์ แอป Komoot เป็นตัวเลือกที่ดีกว่า',
    },
    {
      question: 'จะนำเส้นทางจาก Komoot มายัง Nautavo ได้อย่างไร?',
      answer:
        'ดาวน์โหลดแต่ละเส้นทางจาก Komoot เป็นไฟล์ GPX แล้วนำเข้าใน Nautavo แทร็กจะคงรูปเดิม และคุณตั้งชื่อแล้วบันทึกได้',
    },
    {
      question: 'ส่งเส้นทางไปยังอุปกรณ์ GPS ของฉันได้ไหม?',
      answer:
        'ได้ ส่งออกเส้นทางเป็น GPX หรือเป็นคอร์ส TCX หรือ FIT พร้อมจุดบอกทางที่ทุกจุดเลี้ยว แล้วโหลดไฟล์ลงในอุปกรณ์',
    },
    {
      question: 'Nautavo วางแผนเส้นทางแบบใด?',
      answer:
        'เส้นทางบนถนนในเมืองและถนนนอกเมือง คำแนะนำเป็นไปตามกฎจราจร และเวลาคำนวณจากความเร็วเฉลี่ยที่คุณกำหนด แผนจึงตรงกับความเร็วของคุณเอง',
    },
    {
      question: 'Nautavo มีการนำทางด้วยเสียงไหม?',
      answer:
        'มี เป็นฟีเจอร์ทดลองที่ทำงานในเบราว์เซอร์ ต้องเปิดหน้าจอและแท็บไว้ เพราะไม่เช่นนั้นเบราว์เซอร์จะหยุดติดตาม สำหรับการเดินทางไกล ให้ส่งออกเส้นทางไปยังแอปนำทางหรืออุปกรณ์ GPS',
    },
    {
      question: 'Nautavo ใช้แบบออฟไลน์ได้ไหม?',
      answer:
        'ไม่ได้ Nautavo ต้องเชื่อมต่ออินเทอร์เน็ตจึงจะเปิดได้ หน้าที่เปิดอยู่แล้วจะเก็บเส้นทางที่บันทึกไว้ของคุณ และสิ่งที่ต้องใช้เครือข่ายจะโหลดอีกครั้งเมื่อกลับมาเชื่อมต่อ',
    },
  ],
};
