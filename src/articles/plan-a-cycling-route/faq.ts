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
  'fr-FR': [
    {
      question: 'Nautavo peut-il planifier un itinéraire à vélo\u00a0?',
      answer:
        'Oui. Il planifie des itinéraires sur les rues et les routes, en suivant le code de la route, avec des heures calculées à partir de la vitesse moyenne que vous indiquez. Il ne planifie pas sur les pistes cyclables ni les sentiers\u00a0; pour ceux-ci, importez une trace GPX dessinée ailleurs, et Nautavo garde sa forme.',
    },
    {
      question: 'Comment éviter les routes non revêtues\u00a0?',
      answer:
        "Laissez Éviter les routes non revêtues activée, comme par défaut. L'option demande un itinéraire sans les routes qu'OpenStreetMap indique comme non revêtues\u00a0; si le serveur d'itinéraires échoue, l'itinéraire peut les emprunter, et la ligne Vigilance le signale. La couleur Revêtement montre ce qu'il en reste le long de l'itinéraire.",
    },
    {
      question: "Comment voir les montées d'un itinéraire\u00a0?",
      answer:
        "Ouvrez Altitude pour voir le profil et les montées, ou choisissez la couleur Pente dans Calques et analyses pour les voir sur la ligne de l'itinéraire.",
    },
    {
      question: "Le vent est-il indiqué le long de l'itinéraire\u00a0?",
      answer:
        'Oui. Chaque fiche météo compare le vent prévu à votre direction à cet endroit et à cette heure, et indique vent de face, vent arrière ou vent de côté.',
    },
    {
      question: "Puis-je envoyer l'itinéraire à mon compteur de vélo\u00a0?",
      answer:
        "Oui. Exportez un parcours TCX ou FIT avec un point à chaque virage, ou un GPX avec la trace complète, et chargez le fichier sur l'appareil.",
    },
    {
      question: "Puis-je suivre l'itinéraire sur mon téléphone\u00a0?",
      answer:
        "Oui, avec Naviguer, une fonction expérimentale aujourd'hui\u00a0: elle s'exécute dans le navigateur et a besoin que l'écran soit allumé et l'onglet ouvert. Pour les longues sorties, exportez l'itinéraire vers une application de navigation.",
    },
  ],
  'de-DE': [
    {
      question: 'Kann Nautavo eine Radroute planen?',
      answer:
        'Ja. Es plant Routen auf Straßen nach den Verkehrsregeln, mit Zeiten nach dem eingestellten Durchschnittstempo. Auf Radwegen oder Pfaden plant es nicht; dafür importiere einen anderswo gezeichneten GPX-Track, und Nautavo behält seine Form.',
    },
    {
      question: 'Wie vermeide ich unbefestigte Straßen?',
      answer:
        'Lass Unbefestigte Straßen meiden eingeschaltet, wie es anfangs ist. Es fordert eine Route ohne die in OpenStreetMap eingetragenen unbefestigten Straßen an; wenn dieser Router ausfällt, kann die Route sie nutzen, und die Zeile Achtung sagt es. Belag unter Routenfarbe zeigt, was entlang der Route übrig bleibt.',
    },
    {
      question: 'Wie sehe ich die Anstiege einer Route?',
      answer:
        'Öffne Höhe für das Profil und die Anstiege oder wähle Steigung unter Routenfarbe, in Ebenen und Analysen, um sie auf der Linie der Route zu sehen.',
    },
    {
      question: 'Zeigt es den Wind entlang der Route?',
      answer:
        'Ja. Jede Karte unter Wetter vergleicht den vorhergesagten Wind mit deiner Richtung an diesem Ort und zu dieser Stunde und nennt Gegenwind, Rückenwind oder Seitenwind.',
    },
    {
      question: 'Kann ich die Route an meinen Fahrradcomputer senden?',
      answer:
        'Ja. Exportiere eine TCX- oder FIT-Strecke mit einem Streckenpunkt an jeder Abbiegung oder GPX mit dem vollständigen Track und lade die Datei auf das Gerät.',
    },
    {
      question: 'Kann ich der Route auf dem Handy folgen?',
      answer:
        'Ja, mit Navigieren, das derzeit experimentell ist: Es läuft im Browser, und der Bildschirm muss an und der Tab offen sein. Für lange Fahrten exportiere die Route in eine Navigations-App.',
    },
  ],
  'it-IT': [
    {
      question: 'Nautavo può pianificare un percorso in bici?',
      answer:
        'Sì. Pianifica percorsi su vie e strade, seguendo le regole stradali, con orari dalla velocità media che imposti. Non pianifica lungo piste ciclabili o sentieri; per quelli, importa una traccia GPX disegnata altrove, e Nautavo ne mantiene la forma.',
    },
    {
      question: 'Come evito le strade non asfaltate?',
      answer:
        "Lascia attiva Evita le strade non asfaltate, com'è all'inizio. Chiede un percorso senza le strade non asfaltate mappate in OpenStreetMap; se quel calcolo non riesce, il percorso può usarle, e la riga Attenzione lo dice. Il colore Fondo mostra ciò che resta lungo il percorso.",
    },
    {
      question: 'Come vedo le salite di un percorso?',
      answer:
        'Apri Altitudine per il profilo e le salite, o scegli il colore Pendenza in Livelli e analisi per vederle sulla linea del percorso.',
    },
    {
      question: 'Mostra il vento lungo il percorso?',
      answer:
        "Sì. Ogni scheda del meteo confronta il vento previsto con la tua direzione in quel luogo e a quell'ora, e dice se è contrario, a favore o laterale.",
    },
    {
      question: 'Posso inviare il percorso al mio ciclocomputer?',
      answer:
        'Sì. Esporta un percorso TCX o FIT con un punto di avviso a ogni svolta, o il GPX con la traccia completa, e carica il file sul dispositivo.',
    },
    {
      question: 'Posso seguire il percorso sul telefono?',
      answer:
        "Sì, con Naviga, che oggi è sperimentale: funziona nel browser e richiede lo schermo acceso e la scheda aperta. Per giri lunghi, esporta il percorso in un'app di navigazione.",
    },
  ],
  'nl-NL': [
    {
      question: 'Kan Nautavo een fietsroute plannen?',
      answer:
        'Ja. Het plant routes over straten en wegen, volgens de verkeersregels, met tijden op basis van de gemiddelde snelheid die je instelt. Het plant niet over fietspaden of onverharde paden; importeer daarvoor een GPX-track die ergens anders is getekend, en Nautavo houdt de vorm ervan.',
    },
    {
      question: 'Hoe vermijd ik onverharde wegen?',
      answer:
        'Laat Onverharde wegen vermijden aan; dat is de standaardinstelling. Het vraagt om een route zonder de wegen die in OpenStreetMap als onverhard staan; als die berekening mislukt, kan de route er toch over gaan, en dat zegt de regel Let op. De kleur Wegdek toont wat er langs de route overblijft.',
    },
    {
      question: 'Hoe zie ik de klimmen van een route?',
      answer:
        'Open Hoogte voor het profiel en de klimmen, of kies de kleur Helling in Lagen en analyses om ze op de lijn van de route te zien.',
    },
    {
      question: 'Toont het de wind langs de route?',
      answer:
        'Ja. Elke weerkaart vergelijkt de verwachte wind met je richting op die plek en dat uur, en zegt of je wind tegen, mee of van opzij hebt.',
    },
    {
      question: 'Kan ik de route naar mijn fietscomputer sturen?',
      answer:
        'Ja. Exporteer een TCX- of FIT-route met een waarschuwingspunt bij elke afslag, of GPX met de volledige track, en zet het bestand op het apparaat.',
    },
    {
      question: 'Kan ik de route op mijn telefoon volgen?',
      answer:
        'Ja, met Navigeren, dat nu experimenteel is: het draait in de browser, met het scherm aan en het tabblad open. Exporteer de route voor lange ritten naar een navigatie-app.',
    },
  ],
  'ja-JP': [
    {
      question: 'Nautavoでサイクリングルートを計画できますか？',
      answer:
        'はい。街路と道路のルートを、交通ルールに従い、設定した平均速度による時刻付きで計画します。自転車道やトレイルに沿った計画はできません。そうした道には、ほかで描いたGPXトラックをインポートすれば、Nautavoがその形を保ちます。',
    },
    {
      question: '未舗装路を避けるには？',
      answer:
        '「未舗装路を避ける」を、最初のままオンにしておきます。OpenStreetMapで未舗装とされている道路を除いたルートを求めます。そのルートサーバーが失敗すると未舗装路を通る可能性があり、「注意」に表示されます。「路面」の色分けで、ルートに残った区間がわかります。',
    },
    {
      question: 'ルートの上り坂を見るには？',
      answer:
        '「標高」を開くと標高グラフと上り坂が表示されます。「レイヤーと分析」で「勾配」を選ぶと、ルートの線で確認できます。',
    },
    {
      question: 'ルート沿いの風は表示されますか？',
      answer:
        'はい。天気の各カードは、予報の風をその場所と時刻での進行方向と比べ、向かい風、追い風、横風を示します。',
    },
    {
      question: 'ルートをサイクルコンピューターに送れますか？',
      answer:
        'はい。右左折ごとにコースポイントの入ったTCXまたはFITコース、あるいはトラック全体のGPXをエクスポートし、ファイルを端末に入れます。',
    },
    {
      question: 'スマートフォンでルートをたどれますか？',
      answer:
        'はい、「ナビ」で使えます。現在は試験的な機能で、ブラウザで動作し、画面をつけてタブを開いたままにする必要があります。長距離を走るときは、ルートをナビアプリにエクスポートしてください。',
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
  'th-TH': [
    {
      question: 'Nautavo วางแผนเส้นทางปั่นจักรยานได้ไหม?',
      answer:
        'ได้ วางแผนเส้นทางบนถนนในเมืองและถนนนอกเมืองตามกฎจราจร โดยเวลาคำนวณจากความเร็วเฉลี่ยที่คุณกำหนด แต่ไม่ได้วางแผนตามทางจักรยานหรือเส้นทางเดินป่า สำหรับทางเหล่านั้น ให้นำเข้าแทร็ก GPX ที่วาดจากที่อื่น แล้ว Nautavo จะคงรูปของแทร็กไว้',
    },
    {
      question: 'จะเลี่ยงถนนไม่ลาดยางได้อย่างไร?',
      answer:
        'เปิด "เลี่ยงถนนไม่ลาดยาง" ไว้ ซึ่งเปิดอยู่ตั้งแต่แรก ตัวเลือกนี้จะขอเส้นทางที่ไม่มีถนนไม่ลาดยางที่ระบุใน OpenStreetMap หากบริการเส้นทางนั้นขัดข้อง เส้นทางอาจใช้ถนนเหล่านั้น และแถว "ข้อควรระวัง" จะบอกไว้ การระบายสี "พื้นผิว" แสดงช่วงที่ยังเหลืออยู่ตลอดเส้นทาง',
    },
    {
      question: 'จะดูทางขึ้นเขาบนเส้นทางได้อย่างไร?',
      answer:
        'เปิด "ความสูง" เพื่อดูกราฟและทางขึ้นเขา หรือเลือกการระบายสี "ความชัน" ใน "ชั้นข้อมูลและการวิเคราะห์" เพื่อดูบนเส้นของเส้นทาง',
    },
    {
      question: 'แสดงลมตลอดเส้นทางไหม?',
      answer:
        'แสดง การ์ดสภาพอากาศแต่ละใบเทียบลมในพยากรณ์กับทิศทางของคุณ ณ ที่และชั่วโมงนั้น และบอกว่าเป็นลมต้าน ลมส่ง หรือลมขวาง',
    },
    {
      question: 'ส่งเส้นทางไปยังไมล์จักรยานของฉันได้ไหม?',
      answer:
        'ได้ ส่งออกคอร์ส TCX หรือ FIT พร้อมจุดบอกทางที่ทุกจุดเลี้ยว หรือ GPX ที่มีแทร็กเต็ม แล้วโหลดไฟล์ลงในอุปกรณ์',
    },
    {
      question: 'ตามเส้นทางบนโทรศัพท์ได้ไหม?',
      answer:
        'ได้ ด้วย "นำทาง" ซึ่งขณะนี้เป็นฟีเจอร์ทดลอง: ทำงานในเบราว์เซอร์และต้องเปิดหน้าจอและแท็บไว้ สำหรับการปั่นระยะไกล ให้ส่งออกเส้นทางไปยังแอปนำทาง',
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
  'id-ID': [
    {
      question: 'Bisakah Nautavo merencanakan rute sepeda?',
      answer:
        'Ya. Nautavo merencanakan rute di jalan kota dan jalan raya, mengikuti aturan lalu lintas, dengan waktu dari kecepatan rata-rata yang Anda tetapkan. Nautavo tidak merencanakan di jalur sepeda atau jalur setapak; untuk itu, impor trek GPX yang dibuat di tempat lain, dan Nautavo mempertahankan bentuknya.',
    },
    {
      question: 'Bagaimana cara menghindari jalan tak beraspal?',
      answer:
        'Biarkan Hindari jalan tak beraspal aktif, seperti sejak awal. Opsi ini meminta rute tanpa jalan yang tercatat tak beraspal di OpenStreetMap; jika server rute itu gagal, rute mungkin melewatinya, dan baris Perhatian menyebutkannya. Pewarnaan Permukaan menunjukkan apa yang tersisa sepanjang rute.',
    },
    {
      question: 'Bagaimana cara melihat tanjakan pada rute?',
      answer:
        'Buka Ketinggian untuk profil dan tanjakan, atau pilih pewarnaan Kemiringan di Lapisan dan analisis untuk melihatnya pada garis rute.',
    },
    {
      question: 'Apakah angin sepanjang rute ditampilkan?',
      answer:
        'Ya. Setiap kartu cuaca membandingkan prakiraan angin dengan arah Anda di tempat dan jam itu, dan menyebutkan angin depan, angin belakang, atau angin samping.',
    },
    {
      question: 'Bisakah saya mengirim rute ke komputer sepeda?',
      answer:
        'Ya. Ekspor course TCX atau FIT dengan titik course di setiap belokan, atau GPX dengan trek lengkap, lalu muat file itu di perangkat.',
    },
    {
      question: 'Bisakah saya mengikuti rute di ponsel?',
      answer:
        'Ya, dengan Navigasi, yang saat ini masih eksperimental: berjalan di browser dan memerlukan layar menyala serta tab terbuka. Untuk perjalanan jauh, ekspor rute ke aplikasi navigasi.',
    },
  ],
};
