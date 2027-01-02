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
  'fr-FR': [
    {
      question: "Qu'est-ce qu'un fichier GPX\u00a0?",
      answer:
        "Un format de fichier ouvert pour les données GPS. Il contient une trace à suivre, des points de passage nommés et souvent l'altitude, et la plupart des appareils GPS, montres et applications de navigation peuvent l'ouvrir.",
    },
    {
      question: "Comment créer un fichier GPX à partir d'un itinéraire\u00a0?",
      answer:
        "Planifiez l'itinéraire sur la carte dans Nautavo, choisissez Exporter, sélectionnez GPX et téléchargez le fichier. Il contient la trace complète et vos étapes.",
    },
    {
      question: "Le fichier GPX contient-il l'altitude\u00a0?",
      answer:
        "Oui, quand la page l'a\u00a0: l'altitude enregistrée dans un fichier importé, ou le profil chargé quand vous ouvrez Altitude. Ouvrez Altitude avant de télécharger pour l'inclure.",
    },
    {
      question: 'Puis-je convertir un fichier FIT ou TCX en GPX\u00a0?',
      answer:
        'Oui. Importez le fichier, utilisez-le comme itinéraire et exportez-le en GPX. La trace et ses points sont conservés\u00a0; les heures enregistrées et les données des capteurs ne le sont pas.',
    },
    {
      question: 'GPX, TCX ou FIT\u00a0: lequel utiliser\u00a0?',
      answer:
        "GPX est le format le plus répandu et garde la trace complète. Choisissez un parcours TCX ou FIT pour un appareil qui annonce les virages, et FIT pour un appareil qui n'ouvre que les parcours FIT.",
    },
    {
      question: "Le lien d'un itinéraire garde-t-il une trace importée\u00a0?",
      answer:
        "Non. Un lien garde les points et les options de l'itinéraire, qui est recalculé à l'ouverture. Pour garder une trace importée, enregistrez l'itinéraire ou exportez le fichier.",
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
  'it-IT': [
    {
      question: "Cos'è un file GPX?",
      answer:
        "Un formato di file aperto per dati GPS. Contiene una traccia da seguire, waypoint con un nome e spesso l'altitudine, e la maggior parte dei dispositivi GPS, degli orologi e delle app di navigazione può aprirlo.",
    },
    {
      question: 'Come creo un file GPX da un percorso?',
      answer:
        'Pianifica il percorso sulla mappa in Nautavo, scegli Esporta, seleziona GPX e scarica il file. Contiene la traccia completa e le tue tappe.',
    },
    {
      question: "Il file GPX include l'altitudine?",
      answer:
        "Sì, quando la pagina ce l'ha: l'altitudine registrata in un file importato, o il profilo caricato quando apri Altitudine. Apri Altitudine prima di scaricare per includerla.",
    },
    {
      question: 'Posso convertire un file FIT o TCX in GPX?',
      answer:
        'Sì. Importa il file, usalo come percorso ed esportalo in GPX. La traccia e i suoi punti restano; gli orari registrati e i dati dei sensori no.',
    },
    {
      question: 'GPX, TCX o FIT: quale devo usare?',
      answer:
        'GPX è il formato letto da più app e dispositivi e mantiene la traccia completa. Scegli un percorso TCX o FIT per un dispositivo che annuncia le svolte, e FIT per un dispositivo che apre solo percorsi FIT.',
    },
    {
      question: 'Il link di un percorso conserva una traccia importata?',
      answer:
        'No. Un link conserva i punti e le opzioni del percorso, che viene ricalcolato quando si apre. Per conservare una traccia importata, salva il percorso o esporta il file.',
    },
  ],
  'nl-NL': [
    {
      question: 'Wat is een GPX-bestand?',
      answer:
        'Een open bestandsformaat voor gps-gegevens. Het bevat een track om te volgen, benoemde waypoints en vaak de hoogte, en de meeste gps-apparaten, horloges en navigatie-apps kunnen het openen.',
    },
    {
      question: 'Hoe maak ik een GPX-bestand van een route?',
      answer:
        'Plan de route op de kaart in Nautavo, kies Exporteren, selecteer GPX en download het bestand. Het bevat de volledige track en je tussenstops.',
    },
    {
      question: 'Bevat het GPX-bestand de hoogte?',
      answer:
        'Ja, als de pagina die heeft: de hoogte die in een geïmporteerd bestand is opgenomen, of het profiel dat wordt geladen als je Hoogte opent. Open Hoogte voor je downloadt om die mee te nemen.',
    },
    {
      question: 'Kan ik een FIT- of TCX-bestand omzetten naar GPX?',
      answer:
        'Ja. Importeer het bestand, gebruik het als route en exporteer het als GPX. De track en de punten gaan mee; opgenomen tijden en sensorgegevens niet.',
    },
    {
      question: 'GPX, TCX of FIT: welk formaat moet ik gebruiken?',
      answer:
        'GPX wordt het breedst gelezen en houdt de volledige track. Kies een TCX- of FIT-route voor een apparaat dat afslagen aankondigt, en FIT voor een apparaat dat alleen FIT-routes opent.',
    },
    {
      question: 'Bewaart de link van een route een geïmporteerde track?',
      answer:
        'Nee. Een link bewaart de punten en opties van de route, die bij het openen opnieuw wordt berekend. Sla de route op of exporteer het bestand om een geïmporteerde track te bewaren.',
    },
  ],
  'ja-JP': [
    {
      question: 'GPXファイルとは何ですか？',
      answer:
        'GPSデータのための公開されたファイル形式です。たどるためのトラック、名前付きのウェイポイント、多くの場合は標高が入っており、ほとんどのGPS端末、時計、ナビアプリで開けます。',
    },
    {
      question: 'ルートからGPXファイルを作るには？',
      answer:
        'Nautavoの地図でルートを計画し、「エクスポート」で「GPX」を選んでダウンロードします。トラック全体と経由地が入ります。',
    },
    {
      question: 'GPXファイルに標高は入りますか？',
      answer:
        'はい、ページに標高があるときは入ります。インポートしたファイルに記録された標高、または「標高」を開いたときに読み込まれた標高です。含めるには、ダウンロードする前に「標高」を開いてください。',
    },
    {
      question: 'FITやTCXファイルをGPXに変換できますか？',
      answer:
        'はい。ファイルをインポートし、ルートとして使い、GPXでエクスポートします。トラックと地点は引き継がれますが、記録された時刻とセンサーデータは引き継がれません。',
    },
    {
      question: 'GPX、TCX、FITのどれを使えばよいですか？',
      answer:
        'GPXは最も広く対応されている形式で、トラック全体を保てます。右左折を案内する端末にはTCXまたはFITコースを、FITコースしか開けない端末にはFITを選びます。',
    },
    {
      question: 'ルートのリンクに、インポートしたトラックは残りますか？',
      answer:
        'いいえ。リンクにはルートの地点とオプションが入り、開くとルートが再計算されます。インポートしたトラックを残すには、ルートを保存するか、ファイルをエクスポートしてください。',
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
  'th-TH': [
    {
      question: 'ไฟล์ GPX คืออะไร?',
      answer:
        'รูปแบบไฟล์แบบเปิดสำหรับข้อมูล GPS มีแทร็กให้ตาม เวย์พอยต์ที่มีชื่อ และมักมีความสูงด้วย อุปกรณ์ GPS นาฬิกา และแอปนำทางส่วนใหญ่เปิดได้',
    },
    {
      question: 'จะสร้างไฟล์ GPX จากเส้นทางได้อย่างไร?',
      answer:
        'วางแผนเส้นทางบนแผนที่ใน Nautavo เลือก "ส่งออก" เลือก GPX แล้วดาวน์โหลดไฟล์ ไฟล์มีแทร็กทั้งหมดและจุดแวะของคุณ',
    },
    {
      question: 'ไฟล์ GPX มีความสูงด้วยไหม?',
      answer:
        'มี เมื่อหน้ามีข้อมูลนี้: ความสูงที่บันทึกในไฟล์ที่นำเข้า หรือกราฟที่โหลดเมื่อคุณเปิด "ความสูง" หากต้องการรวมไว้ ให้เปิด "ความสูง" ก่อนดาวน์โหลด',
    },
    {
      question: 'แปลงไฟล์ FIT หรือ TCX เป็น GPX ได้ไหม?',
      answer:
        'ได้ นำเข้าไฟล์ ใช้เป็นเส้นทาง แล้วส่งออกเป็น GPX แทร็กและจุดจะติดไปด้วย แต่เวลาที่บันทึกและข้อมูลเซ็นเซอร์จะไม่ติดไป',
    },
    {
      question: 'GPX, TCX หรือ FIT: ควรใช้แบบไหน?',
      answer:
        'GPX เป็นรูปแบบที่อ่านได้แพร่หลายที่สุดและเก็บแทร็กทั้งหมด เลือกคอร์ส TCX หรือ FIT สำหรับอุปกรณ์ที่บอกจุดเลี้ยวได้ และเลือก FIT สำหรับอุปกรณ์ที่เปิดได้เฉพาะคอร์ส FIT',
    },
    {
      question: 'ลิงก์เส้นทางเก็บแทร็กที่นำเข้าไว้ไหม?',
      answer:
        'ไม่ ลิงก์เก็บจุดและตัวเลือกของเส้นทาง และเส้นทางจะคำนวณใหม่เมื่อเปิด หากต้องการเก็บแทร็กที่นำเข้า ให้บันทึกเส้นทางหรือส่งออกไฟล์',
    },
  ],
  'ru-RU': [
    {
      question: 'Что такое файл GPX?',
      answer:
        'Открытый формат файла для данных GPS. В нём есть трек, по которому нужно следовать, путевые точки с названиями и часто высота, и его открывает большинство GPS-устройств, часов и навигационных приложений.',
    },
    {
      question: 'Как создать файл GPX из маршрута?',
      answer:
        'Постройте маршрут на карте в Nautavo, выберите "Экспорт", отметьте GPX и скачайте файл. В нём будут полный трек и ваши остановки.',
    },
    {
      question: 'Есть ли в файле GPX высота?',
      answer:
        'Да, если она есть на странице: высота, записанная в импортированном файле, или профиль, который загружается, когда вы открываете "Высота". Чтобы добавить её, откройте раздел "Высота" до скачивания.',
    },
    {
      question: 'Можно ли преобразовать файл FIT или TCX в GPX?',
      answer:
        'Да. Импортируйте файл, используйте его как маршрут и экспортируйте в GPX. Трек и его точки сохранятся, а записанное время и данные датчиков нет.',
    },
    {
      question: 'GPX, TCX или FIT: что выбрать?',
      answer:
        'GPX читается почти везде и хранит полный трек. Выберите курс TCX или FIT для устройства, которое сообщает о поворотах, и FIT для устройства, которое открывает только курсы FIT.',
    },
    {
      question: 'Сохраняет ли ссылка на маршрут импортированный трек?',
      answer:
        'Нет. В ссылке хранятся точки и параметры маршрута, и при открытии он строится заново. Чтобы сохранить импортированный трек, сохраните маршрут или экспортируйте файл.',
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
  'id-ID': [
    {
      question: 'Apa itu file GPX?',
      answer:
        'Format file terbuka untuk data GPS. Isinya trek untuk diikuti, titik jalan bernama, dan sering kali ketinggian, dan sebagian besar perangkat GPS, jam tangan, dan aplikasi navigasi bisa membukanya.',
    },
    {
      question: 'Bagaimana cara membuat file GPX dari rute?',
      answer:
        'Rencanakan rute di peta di Nautavo, pilih Ekspor, pilih GPX, dan unduh filenya. Isinya trek lengkap dan singgahan Anda.',
    },
    {
      question: 'Apakah file GPX menyertakan ketinggian?',
      answer:
        'Ya, jika halaman memilikinya: ketinggian yang terekam dalam file impor, atau profil yang dimuat saat Anda membuka Ketinggian. Buka Ketinggian sebelum mengunduh untuk menyertakannya.',
    },
    {
      question: 'Bisakah saya mengonversi file FIT atau TCX ke GPX?',
      answer:
        'Ya. Impor filenya, gunakan sebagai rute, dan ekspor sebagai GPX. Trek dan titik-titiknya ikut terbawa; waktu terekam dan data sensor tidak.',
    },
    {
      question: 'GPX, TCX, atau FIT: mana yang sebaiknya saya gunakan?',
      answer:
        'GPX adalah format yang paling banyak didukung dan menyimpan trek lengkap. Pilih course TCX atau FIT untuk perangkat yang mengumumkan belokan, dan FIT untuk perangkat yang hanya membuka course FIT.',
    },
    {
      question: 'Apakah tautan rute menyimpan trek impor?',
      answer:
        'Tidak. Tautan menyimpan titik dan opsi rute, dan rute dihitung ulang saat dibuka. Untuk menyimpan trek impor, simpan rute atau ekspor filenya.',
    },
  ],
};
