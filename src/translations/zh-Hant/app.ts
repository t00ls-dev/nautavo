import { translate, type Words } from '../../dictionary';

/**
 * The app in Traditional Chinese, by its English source, with the title and the
 * description of every page, addressing the reader as 你, in the words of Taiwan
 * (檔案, 匯入, 儲存, 設定, 螢幕, 公尺). Glossary (one term per concept): 路線 is the
 * route and the TCX and FIT course, 軌跡 the track of a file; 路線指示 both the
 * directions and the tab that lists them, 轉彎 the turns a device announces.
 * 起點 / 終點 / 停靠點 are the points, which are 地點, and 出發時間 the departure.
 * 海拔 is the elevation, 爬升 its gain, 爬坡 the climbs and 坡度 the grade; 路面
 * the surface, 橋隧渡口 the Crossings coloring (bridges, tunnels, ferries), 路肩
 * the shoulder, 注意事項 the Attention notice, 備份 the saved routes and favorites
 * file. What the app shows is quoted in the pages between 「 and 」. A space goes
 * between Chinese and Latin letters or digits, and none beside a full-width mark.
 */
const zhHant: Record<string, string> = {
  // The titles and the descriptions of the pages (src/seo.ts).
  'Nautavo: Route Planner & GPX Export': 'Nautavo: 路線規劃與 GPX 匯出',
  'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, then print, share or download GPX.':
    '沿真實道路規劃路線，匯入 GPX、FIT 或 TCX，重播活動，查看天氣、海拔、路面和橋隧渡口，然後列印、分享或下載 GPX。',
  'Nautavo: Route Planner': 'Nautavo: 路線規劃',
  'Nautavo: Saved': 'Nautavo: 已儲存',
  'Nautavo: My account': 'Nautavo: 我的帳號',
  'Nautavo: Settings': 'Nautavo: 設定',
  'Nautavo: Route Planning & GPX Help': 'Nautavo: 路線規劃與 GPX 說明',
  'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.':
    '了解如何規劃和編輯路線，匯入 GPX、FIT 和 TCX，重播活動，查看天氣、海拔、路面和橋隧渡口，以及列印、導航和分享路線。',
  "Nautavo: What's New": 'Nautavo: 新功能',
  'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.':
    '看看 Nautavo 最近的變化：路線規劃和 GPX 匯出的主要新功能與改進，依時間從新到舊排列，並可查看更早的月份。',
  "Nautavo: What's New in December 2026": 'Nautavo: 2026 年 12 月的新功能',
  'The main changes in Nautavo in December 2026: the new home page, the account with sync, the address search, Attention, and a clearer map and weather.':
    'Nautavo 在 2026 年 12 月的主要變化：新首頁、可同步的帳號、地址搜尋、注意事項，以及更清晰的地圖和天氣。',
  "Nautavo: What's New in November 2026": 'Nautavo: 2026 年 11 月的新功能',
  'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.':
    'Nautavo 在 2026 年 11 月的主要變化：首個版本、導航、收藏地點、已記錄的活動、列印路線、橋隧渡口等。',
  'Nautavo: A Komoot Alternative for Route Planning':
    'Nautavo: 規劃路線的 Komoot 替代選擇',
  'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.':
    '並排比較 Nautavo 與 Komoot：路線規劃，GPX、FIT 和 TCX 匯入，天氣、海拔、列印、導航，以及如何換用。',
  'Nautavo: Route Planners Compared': 'Nautavo: 路線規劃工具比較',
  'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.':
    '比較 Nautavo、Komoot、Strava、Ride with GPS 和 Plotaroute：路線規劃、檔案匯入與匯出、天氣、海拔、離線地圖和導航。',
  'Nautavo: How to Create a GPX File': 'Nautavo: 如何建立 GPX 檔案',
  'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.':
    '用你在地圖上規劃的路線建立 GPX 檔案：新增地點，檢查路線，將完整軌跡匯出為 GPX，或匯出帶轉彎提示的 TCX 和 FIT 路線。',
  'Nautavo: How to Plan a Cycling Route': 'Nautavo: 如何規劃自行車路線',
  'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.':
    '沿真實道路規劃自行車路線，查看途經時的天氣、爬坡、路面和橋隧渡口，然後匯出、列印或分享。',
  'Nautavo: Privacy': 'Nautavo: 隱私權',
  'What Nautavo keeps on your device and in your account, what it sends to routing, search, weather and map services, and how visits are counted.':
    'Nautavo 在你的裝置和帳號中儲存什麼，向路線、搜尋、天氣和地圖服務傳送什麼，以及如何統計造訪。',
  'Nautavo: Terms of Use': 'Nautavo: 使用條款',
  'The terms for using Nautavo: a route planner offered as it is, the account and its sync, map data and services, and the traffic rules on the way.':
    'Nautavo 的使用條款：依現狀提供的路線規劃工具、帳號及其同步、地圖資料與服務，以及途中的交通規則。',
  Navigate: '導航',
  'Start navigation': '開始導航',
  'End navigation': '結束導航',
  End: '結束',
  // A waypoint of a file without a name.
  Stop: '停靠點',
  Navigation: '導航',
  'Before you go': '出發前',
  'Navigation is still being tested and can go wrong, especially without signal. For long trips, you can':
    '導航仍在測試中，可能會出錯，尤其是在沒有訊號時。長途旅程中，你可以',
  'export the route': '匯出路線',
  'to a navigation app.': '，用導航應用程式開啟。',
  'Continue navigation?': '繼續導航？',
  'The page reloaded during navigation. Continue on the same route?':
    '導航過程中頁面重新載入了。要繼續同一條路線嗎？',
  'Continue navigation': '繼續導航',
  'Not now': '暫不',
  'Avoid handling the phone while moving: use a mount in view and check the route before you leave.':
    '移動時請勿手持手機：把手機固定在視線範圍內的支架上，並在出發前檢查路線。',
  'Keep this tab open and the screen on, or the browser stops following you.':
    '請保持此分頁開啟、螢幕亮起，否則瀏覽器會停止追蹤你的位置。',
  "Don't show this notice again": '不再顯示此提示',
  'Show the start notice': '顯示開始提示',
  'Off the route, a way back is recalculated when online; turn it off to follow the planned track exactly.':
    '偏離路線時，連上網路後會重新計算返回的路；如需嚴格依規劃的軌跡行進，請關閉此項。',
  'Recalculate off route': '偏離路線時重新計算',
  'Automatic recalculation on': '自動重新計算已開啟',
  'Turn off': '關閉',
  Then: '然後',
  'You have arrived': '你已到達',
  'Weak GPS signal': 'GPS 訊號弱',
  'Waiting for GPS': '正在等待 GPS',
  'Route overview': '路線全覽',
  'Re-center': '回到目前位置',
  'North up': '正北朝上',
  'Compass imprecise. Move the phone in a figure 8.':
    '指南針不準。請拿著手機畫「8」字。',
  'This browser cannot draw the map. The panel still plans and exports the route.':
    '此瀏覽器無法繪製地圖。面板仍可規劃和匯出路線。',
  'The map could not be loaded. The route still shows.':
    '無法載入地圖。路線仍會顯示。',
  'Terrain Tiles by Mapzen on AWS Open Data':
    'Mapzen 的 Terrain Tiles，來自 AWS Open Data',
  'Elevation sources: SRTM, GMTED2010, ETOPO1 and others':
    '海拔資料來源：SRTM、GMTED2010、ETOPO1 等',
  'This browser cannot draw the map. Follow the directions.':
    '此瀏覽器無法繪製地圖。請依路線指示行進。',
  'Back to route': '返回路線',
  'Which way are you going?': '你要往哪個方向走？',
  'Recalculate route': '重新計算路線',
  'Recalculating…': '正在重新計算…',
  'Route recalculated': '已重新計算路線',
  'Could not recalculate the route': '無法重新計算路線',
  'Off the route': '偏離路線',
  'You have arrived.': '你已到達。',
  'You are off the route.': '你已偏離路線。',
  'Back on the route.': '已回到路線。',
  'Route recalculated.': '已重新計算路線。',
  'Navigation started.': '導航已開始。',
  'Speak the directions': '語音播報路線指示',
  Development: '開發',
  Build: '建置',
  'Show Turnstile while it checks': '驗證時顯示 Turnstile',
  'Voice on': '語音已開啟',
  'Voice off': '語音已關閉',
  'Upcoming turns': '接下來的轉彎',
  Now: '現在',
  'Place or coordinates': '地點或座標',
  'Your location is not available.': '無法取得你的位置。',
  'Search is unavailable right now.': '搜尋暫時不可用。',
  'Choose the place from the search, or paste coordinates.':
    '請從搜尋結果中選擇地點，或貼上座標。',
  Place: '地點',
  'Edit favorite': '編輯收藏',
  'Shared without elevation.': '已分享，不含海拔。',
  'Favorite saved on this device.': '收藏已儲存到此裝置。',
  'Could not save the favorite on this device.': '無法將收藏儲存到此裝置。',
  'This point': '此地點',
  'E.g. Corner bakery': '例如：街角麵包店',
  Icon: '圖示',
  Home: '家',
  Work: '公司',
  Favorite: '收藏',
  Save: '儲存',
  Name: '名稱',
  'Favorite deleted.': '已刪除收藏。',
  'Could not access favorites.': '無法存取收藏。',
  Backup: '備份',
  'Backup not saved': '備份未儲存',
  'Backup download started.': '已開始下載備份。',
  'Account data download started.': '已開始下載帳號資料。',
  'Signed out on this device. Keep this page open: the account ends the session once you are online.':
    '已在此裝置上登出。請保持此頁面開啟：連上網路後帳號會結束此次登入。',
  'Local route storage is blocked by another tab.':
    '本地路線儲存被另一個分頁佔用。',
  'All data was read. Tap Save backup again.':
    '所有資料均已讀取。請再點一下「儲存備份」。',
  'Could not read all data. No backup was saved.':
    '無法讀取所有資料。未儲存備份。',
  'No favorites. Add one here.': '沒有收藏。在這裡新增一個吧。',
  'Add favorite': '新增收藏',
  'Favorite places': '收藏地點',
  Favorites: '收藏',
  'Name the favorite before saving.': '請先為收藏命名再儲存。',
  'Invalid favorite place.': '收藏地點無效。',
  'This favorite was deleted in another tab.': '此收藏已在另一個分頁中刪除。',
  'A favorite with this name already exists.': '已有同名的收藏。',
  'A favorite with this name already exists. Replace it or use another name?':
    '已有同名的收藏。要替換它，還是使用其他名稱？',
  'Use another name': '使用其他名稱',
  'Replace favorite': '替換收藏',
  'Favorite restored.': '已恢復收藏。',
  'A saved route with this name already exists.': '已有同名的已儲存路線。',
  'Saved route restored.': '已恢復儲存的路線。',
  'Invalid favorite in the backup.': '備份中有無效的收藏。',
  'Straight line, not by road': '直線距離，非道路距離',
  'No map. The route and your position still show.':
    '沒有地圖。路線和你的位置仍會顯示。',
  'Navigation needs location, which this browser does not offer here.':
    '導航需要位置資訊，而此瀏覽器在這裡不提供。',
  'This needs a connection. Try again when you are back online.':
    '此操作需要連上網路。請在恢復連線後重試。',
  'No connection. The route on screen is kept; calculate it again when you are back online.':
    '沒有網路連線。螢幕上的路線已保留；恢復連線後請重新計算。',
  'No connection. The route will be calculated when the connection returns.':
    '沒有網路連線。恢復連線後將計算路線。',
  'No connection. The weather will load when the connection returns.':
    '沒有網路連線。恢復連線後將載入天氣。',
  'No connection. The elevation will load when the connection returns.':
    '沒有網路連線。恢復連線後將載入海拔。',
  'No connection. The surface will load when the connection returns.':
    '沒有網路連線。恢復連線後將載入路面。',
  'No connection. Directions will be added when the connection returns.':
    '沒有網路連線。恢復連線後將新增路線指示。',
  'You are offline. The route on screen and saved routes still work; routing, search, weather, elevation and surface need a connection.':
    '你處於離線狀態。螢幕上的路線和已儲存的路線仍可使用；路線計算、搜尋、天氣、海拔和路面需要連上網路。',
  'View weather': '查看天氣',
  'Show on map': '在地圖上顯示',
  Weather: '天氣',
  'Wind toward': '風吹向',
  'Zoom in to see them': '放大即可查看',
  'Zoom in to separate them': '放大即可分開顯示',
  North: '北',
  'North-east': '東北',
  East: '東',
  'South-east': '東南',
  South: '南',
  'South-west': '西南',
  West: '西',
  'North-west': '西北',
  'Calm wind': '無風',
  'Wind unavailable': '風力資料不可用',
  'Departure must be within the last 90 days.': '出發時間必須在最近 90 天內。',
  'No alert': '無警示',
  Rain: '雨',
  'Weather along the route': '沿途天氣',
  'Loading weather…': '正在載入天氣…',
  'Weather data license: CC BY 4.0': '天氣資料授權：CC BY 4.0',
  'Try again': '重試',
  'Updating weather…': '正在更新天氣…',
  'Passage times exceed the fetched interval.': '途經時間超出已取得的時段。',
  'Weather data by Open-Meteo': '天氣資料來自 Open-Meteo',
  'Passage times and risk summaries calculated by Nautavo.':
    '途經時間和風險摘要由 Nautavo 計算。',
  'Automatic departure': '自動設定出發時間',
  'Choose departure': '選擇出發時間',
  'Choose a departure to see the weather along the route.':
    '選擇出發時間即可查看沿途天氣。',
  'Choose a departure date and time.': '請選擇出發日期和時間。',
  'Departure and arrival, including the weather margin, must fit within the 16-day forecast.':
    '出發和到達時間（含天氣餘量）必須在 16 天預報範圍內。',
  'Calculate or import a route first.': '請先計算或匯入路線。',
  'Weather service returned an invalid response.': '天氣服務傳回無效的回應。',
  'Weather usage limit reached.': '天氣服務已達到使用上限。',
  'Elevation usage limit reached.': '海拔服務已達到使用上限。',
  'Weather unavailable. Try again.': '無法取得天氣。請重試。',
  'Weather request timed out. Try again.': '天氣請求逾時。請重試。',
  'Weather network error. Check your connection and try again.':
    '天氣請求出現網路錯誤。請檢查連線後重試。',
  Thunderstorm: '雷雨',
  'Heavy rain': '大雨',
  'Rain risk': '有雨風險',
  'Light rain likely': '可能有小雨',
  'Fog / low visibility': '霧／能見度低',
  'Strong wind gusts': '強陣風',
  'Cold / possible ice': '寒冷／可能結冰',
  'Extreme heat': '酷熱',
  'Some weather data unavailable': '部分天氣資料不可用',
  'Clear sky': '晴',
  'Mainly clear': '大致晴朗',
  'Partly cloudy': '局部多雲',
  Overcast: '陰',
  Fog: '霧',
  'Freezing fog': '凍霧',
  'Light drizzle': '小毛毛雨',
  'Moderate drizzle': '中等毛毛雨',
  'Dense drizzle': '密集毛毛雨',
  'Freezing drizzle': '凍毛毛雨',
  'Light rain': '小雨',
  'Moderate rain': '中雨',
  'Freezing rain': '凍雨',
  'Light snow': '小雪',
  'Moderate snow': '中雪',
  'Heavy snow': '大雪',
  'Snow grains': '米雪',
  'Rain showers': '陣雨',
  'Heavy rain showers': '強陣雨',
  'Snow showers': '陣雪',
  'Thunderstorm with hail': '雷雨伴冰雹',
  'Weather unavailable': '無法取得天氣',
  'Layers and analyses': '圖層與分析',
  'Base map': '底圖',
  Itinerary: '路線指示',
  Language: '語言',
  Route: '路線',
  'Or start from': '或用以下方式開始',
  'Import a file': '匯入檔案',
  'Mark the exact spot': '標記準確位置',
  'Move the map to mark the exact spot': '移動地圖來標記準確位置',
  'Address, place or coordinates': '地址、地點或座標',
  'Address or place': '地址或地點',
  'Results near the map': '地圖附近的結果',
  'Results near you or the map': '你或地圖附近的結果',
  'Other regions': '其他地區',
  Results: '結果',
  Coordinates: '座標',
  'Search in another region': '在其他地區搜尋',
  'Number not found': '找不到門牌號碼',
  Back: '返回',
  'You are offline. The search needs a connection.':
    '你處於離線狀態。搜尋需要連上網路。',
  'The search is busy. Wait a moment and try again.':
    '搜尋服務繁忙。請稍候再試。',
  'Place the start with the crosshair': '用十字準星設定起點',
  'Plan a route': '規劃路線',
  'GPX, FIT or TCX': 'GPX、FIT 或 TCX',
  Standard: '標準',
  Topographic: '地形',
  Satellite: '衛星',
  'Share GPX': '分享 GPX',
  'Map point': '地圖上的點',
  'Suggestions unavailable. Press Enter to search addresses.':
    '搜尋建議不可用。按 Enter 鍵搜尋地址。',
  'No suggestions found. Press Enter to search addresses.':
    '沒有找到建議。按 Enter 鍵搜尋地址。',
  'The route already has 50 points.': '路線已有 50 個地點。',
  'Route panel': '路線面板',
  'Map credits': '地圖資料出處',
  '© OpenStreetMap contributors': '© OpenStreetMap 貢獻者',
  Close: '關閉',
  'Open near me': '在我附近開啟',
  'Use my location': '使用我的位置',
  'Full screen': '全螢幕',
  'Location requires HTTPS. Open the secure site or choose a point on the map.':
    '位置功能需要 HTTPS。請開啟安全網站，或在地圖上選擇一個點。',
  'This browser does not support location. Choose a point on the map.':
    '此瀏覽器不支援位置功能。請在地圖上選擇一個點。',
  'Finding your location…': '正在取得你的位置…',
  'Location permission denied. Allow location in your browser site settings, then try again. You can still plan routes without GPS.':
    '位置權限被拒絕。請在瀏覽器的網站設定中允許存取位置，然後重試。沒有 GPS 也可以規劃路線。',
  'Location timed out. Move to an open area and try again, or choose a point on the map.':
    '取得位置逾時。請移到開闊處重試，或在地圖上選擇一個點。',
  'Location unavailable. Check your device location settings or choose a point on the map.':
    '無法取得位置。請檢查裝置的位置設定，或在地圖上選擇一個點。',
  Help: '說明',
  'Terms of use': '使用條款',
  'Save route': '儲存路線',
  Export: '匯出',
  Ascent: '爬升',
  Show: '顯示',
  'Show ascent': '顯示爬升',
  'No departure': '未設出發時間',
  'Main roads': '主要道路',
  'Avoid unpaved': '避開未鋪設路面',
  'Avoid unpaved roads': '避開未鋪設道路',
  'This route may use unpaved roads.': '此路線可能會經過未鋪設道路。',
  'This route uses a ferry.': '此路線需要搭乘渡輪。',
  'Take the ferry': '搭乘渡輪',
  'Allow unpaved roads': '允許未鋪設道路',
  'Longer than the daylight at this speed.': '依此速度，行程比白晝時間更長。',
  // Services in Settings (#51), only in a development build.
  Services: '服務',
  Routes: '路線',
  Search: '搜尋',
  Failed: '失敗',
  Refused: '被拒絕',
  'Route too long': '路線過長',
  'No road near a point': '某個地點附近沒有道路',
  'No route between the points': '地點之間沒有路線',
  Limit: '上限',
  Offline: '離線',
  'Not used': '未使用',
  Fallback: '備援',
  map: '地圖',
  relief: '地形起伏',
  satellite: '衛星',
  'up to 1 per second': '每秒最多 1 次',
  'moderate use': '適度使用',
  'no limit': '無限制',
  'no published limit': '未公佈限制',
  '1 request': '1 次請求',
  Minute: '每分鐘',
  Hour: '每小時',
  'Coordinates for weather and elevation on this page, as Open-Meteo counts them; the app stops just below its free limits.':
    '此頁面上用於天氣和海拔的座標數，依 Open-Meteo 的方式計算；應用程式會在即將達到其免費上限時停止。',
  to: '至',
  'Name the route to save it.': '請為路線命名以便儲存。',
  'Route file': '路線檔案',
  'File format': '檔案格式',
  'For any app or device': '適用於任何應用程式或裝置',
  'Announces the turns on GPS devices': '在 GPS 裝置上播報轉彎',
  'For Garmin, Wahoo and similar devices': '適用於 Garmin、Wahoo 等裝置',
  Send: '傳送',
  'Recalculated when opened': '開啟時會重新計算',
  'Update saved route': '更新已儲存的路線',
  'Saved routes': '已儲存的路線',
  'No saved routes': '沒有已儲存的路線',
  'Save a route to find and open it again here.':
    '儲存路線後，可以在這裡再次找到並開啟。',
  Open: '開啟',
  'Download GPX': '下載 GPX',
  Delete: '刪除',
  'Save backup': '儲存備份',
  'Import backup': '匯入備份',
  // The optional account (src/app/account/).
  'My account': '我的帳號',
  'Sent to': '已傳送至',
  'Edit email': '修改電子郵件',
  Next: '下一步',
  'Type DELETE to confirm': '輸入「刪除」以確認',
  DELETE: '刪除',
  Email: '電子郵件',
  'Send code': '寄送驗證碼',
  'Wait for the check…': '請等待驗證…',
  'Enter the code we sent to your email': '輸入我們寄到你信箱的驗證碼',
  'Confirm code': '確認驗證碼',
  'Check the code and type it again.': '請檢查驗證碼並重新輸入。',
  'Could not check the code. Check your connection and type it again.':
    '無法核對驗證碼。請檢查連線後重新輸入。',
  'Too many attempts. Try again later.': '嘗試次數過多。請稍後再試。',
  'Too many codes were requested. Try again later.':
    '請求驗證碼的次數過多。請稍後再試。',
  'By signing in you accept the': '登入即表示你接受',
  Terms: '使用條款',
  'and the': '和',
  'Privacy notice': '隱私權聲明',
  'Sign in': '登入',
  'New code': '重新傳送',
  'A code was sent to this email less than a minute ago.':
    '不到一分鐘前已將驗證碼寄到此信箱。',
  'Code sent.': '驗證碼已寄出。',
  'Download my account data': '下載我的帳號資料',
  'Keep a copy before deleting': '刪除前先保留一份副本',
  'Sign out': '登出',
  'Routes stay on this device': '路線會保留在此裝置上',
  'Sync now': '立即同步',
  'Needs a connection': '需要連上網路',
  'Did not finish. Try again.': '未完成。請重試。',
  'Too many requests. Try later.': '請求過多。請稍後再試。',
  'Sync active in another tab': '另一個分頁正在同步',
  'Another tab was syncing': '另一個分頁剛才在同步',
  'Some changes not synced': '部分變更未同步',
  'Account space': '帳號空間',
  'Not known yet': '尚不清楚',
  'Delete account': '刪除帳號',
  'Delete account?': '刪除帳號？',
  'Deletion is permanent. Before you continue, check what changes.':
    '刪除後無法恢復。繼續之前，請先了解會有哪些變化。',
  'On the account': '帳號中',
  'The account and its synced routes and favorites will be deleted.':
    '帳號及其同步的路線和收藏將被刪除。',
  'On this device': '此裝置上',
  'The copies already saved in this browser stay.':
    '已儲存在此瀏覽器中的副本會保留。',
  "Ask for a one-time code to confirm that you have access to the account's email.":
    '請取得一次性驗證碼，以確認你能使用此帳號的電子信箱。',
  'Account email': '帳號電子郵件',
  '6-digit code': '6 位數驗證碼',
  'Send a new code': '寄送新驗證碼',
  'Checking the code…': '正在核對驗證碼…',
  'Deletion is permanent. It erases the account and its synced routes and favorites.':
    '刪除後無法恢復。帳號及其同步的路線和收藏都會被清除。',
  'The confirmation expired. Ask for a new code.':
    '確認已過期。請取得新的驗證碼。',
  'Account deleted': '帳號已刪除',
  'Your session has ended. The routes and favorites already in this browser are still in Saved.':
    '你的登入已結束。此瀏覽器中原有的路線和收藏仍在「已儲存」中。',
  'Go to Saved': '前往「已儲存」',
  Privacy: '隱私權',
  'Could not confirm whether the account was deleted.':
    '無法確認帳號是否已刪除。',
  'Syncing…': '正在同步…',
  '1 item could not be read here and is in the file as stored.':
    '有 1 項無法在此讀取，已依儲存的原樣放入檔案。',
  '1 item only on this device': '有 1 項僅在此裝置上',
  'To keep a copy, go to Settings and tap Save backup.':
    '如需保留副本，請前往「設定」並點一下「儲存備份」。',
  'Over the size limit for a route': '超出單條路線的大小上限',
  'Over the size limit for a place': '超出單個地點的大小上限',
  'No room on the account': '帳號空間不足',
  'The server has no room for now': '伺服器暫時沒有空間',
  'The account has reached its item limit': '帳號已達到項目數量上限',
  'Not everything synced': '未全部同步',
  'The account has an earlier version.': '帳號中是較早的版本。',
  'This route is only on this device.': '此路線僅在此裝置上。',
  'Could not confirm whether the account has a copy of this route.':
    '無法確認帳號中是否有此路線的副本。',
  'No room to sync the changes': '空間不足，無法同步變更',
  'Not synced yet': '尚未同步',
  '1 route only on this device': '有 1 條路線僅在此裝置上',
  '1 place only on this device': '有 1 個地點僅在此裝置上',
  '1 route on the account could not be read': '帳號中有 1 條路線無法讀取',
  '1 place on the account could not be read': '帳號中有 1 個地點無法讀取',
  '1 item on the account could not be read': '帳號中有 1 項無法讀取',
  "We'll try again when you reopen the app.":
    '你下次開啟應用程式時，我們會再試一次。',
  'See routes': '查看路線',
  'See places': '查看地點',
  'See items': '查看項目',
  Hide: '隱藏',
  'The account refused it': '帳號拒絕了此項',
  'Sending code…': '正在寄送驗證碼…',
  'Signing in…': '正在登入…',
  'Exporting…': '正在匯出…',
  'Deleting the account…': '正在刪除帳號…',
  'Enter a valid email address.': '請輸入有效的電子郵件地址。',
  'Enter the 6-digit code.': '請輸入 6 位數驗證碼。',
  'Your session ended. Sign in again.': '登入已過期。請重新登入。',
  'Signed out. Your routes stay on this device.':
    '已登出。你的路線會保留在此裝置上。',
  'Wrong code. Check it and try again.': '驗證碼錯誤。請檢查後重試。',
  'This code has expired. Ask for a new one.':
    '此驗證碼已過期。請取得新的驗證碼。',
  'Too many tries. Ask for a new code.': '嘗試次數過多。請取得新的驗證碼。',
  'The check did not pass. Try again.': '驗證未通過。請重試。',
  'The code could not be sent. Try again later.':
    '無法寄送驗證碼。請稍後再試。',
  'Something went wrong. Try again.': '出了點問題。請重試。',
  'Saved route opened.': '已開啟儲存的路線。',
  'Saved route deleted.': '已刪除儲存的路線。',
  'Could not access saved routes.': '無法存取已儲存的路線。',
  'Local route storage is unavailable in this browser.':
    '此瀏覽器無法使用本地路線儲存。',
  'Route saved on this device.': '路線已儲存到此裝置。',
  'Could not save locally. Download the GPX to keep it.':
    '無法在本地儲存。請下載 GPX 以保留路線。',
  'Choose a backup smaller than 50 MB.': '請選擇小於 50 MB 的備份。',
  'Could not import this route backup.': '無法匯入此路線備份。',
  'Route name': '路線名稱',
  'Average speed': '平均速度',
  General: '一般',
  'Move points': '移動地點的方式',
  Magnifier: '放大鏡',
  Crosshair: '十字準星',
  Cancel: '取消',
  'Drag or use the arrow keys to reorder': '拖曳或使用方向鍵調整順序',
  Confirm: '確認',
  Outbound: '去程',
  Return: '返程',
  Kilometers: '公里',
  Miles: '英里',
  'Calculate route': '計算路線',
  Undo: '復原',
  'Change undone.': '已復原變更。',
  Redo: '重做',
  'More map tools': '更多地圖工具',
  'Change redone.': '已重做變更。',
  'Set on map': '在地圖上設定',
  'Set your start.': '請設定起點。',
  'Set your destination.': '請設定終點。',
  'Enter a place, or paste coordinates.': '請輸入地點，或貼上座標。',
  'Enter a place or valid coordinates.': '請輸入地點或有效的座標。',
  'Round trip added. Check stops on divided roads.':
    '已新增返程。在有中央分隔島的道路上，請檢查停靠點。',
  'Link not copied. Copy it from your address bar.':
    '連結未複製。請從位址列複製。',
  'Return to start': '返回起點',
  'Unnamed road': '無名道路',
  'Zoom in': '放大',
  'Zoom out': '縮小',
  'Plan your route': '規劃你的路線',
  Points: '地點',
  'Add stop': '新增停靠點',
  Reverse: '反向',
  'Starting point': '起始地點',
  'Choose on map': '在地圖上選擇',
  'My location': '我的位置',
  'Add a stop': '新增一個停靠點',
  'Drag to add a stop': '拖曳以新增停靠點',
  'Add a stop here': '在此新增停靠點',
  'Remove start': '移除起點',
  'Remove stop': '移除停靠點',
  'Remove destination': '移除終點',
  'Move point': '移動地點',
  'Drag here to remove': '拖到這裡移除',
  'Release to remove': '鬆開即可移除',
  'Prefer main roads': '優先走主要道路',
  Settings: '設定',
  // The main navigation's areas (src/app/AppNav.tsx).
  Main: '主選單',
  Plan: '規劃',
  Saved: '已儲存',
  More: '更多',
  'Loading…': '正在載入…',
  // Opening a saved route over unsaved work (src/app/SavedArea.tsx).
  'Open another route?': '開啟另一條路線？',
  'The route you are editing is not saved. Opening this one replaces it; Undo brings it back.':
    '你正在編輯的路線尚未儲存。開啟這條路線會替換它；可以用「復原」恢復。',
  'Open route': '開啟路線',
  Units: '單位',
  'Map and points': '地圖與地點',
  'Fit route': '顯示完整路線',
  'Set your start and destination.': '請設定起點和終點。',
  'Updating…': '正在更新…',
  'Calculating…': '正在計算…',
  'Still waiting for the server…': '仍在等待伺服器…',
  'Calculation cancelled.': '已取消計算。',
  'Route ready.': '路線已就緒。',
  'Searching…': '正在搜尋…',
  'Reading file…': '正在讀取檔案…',
  'Choose a place.': '請選擇一個地點。',
  'GPX download started.': '已開始下載 GPX。',
  'Download TCX with turns': '下載帶轉彎提示的 TCX',
  'Share TCX with turns': '分享帶轉彎提示的 TCX',
  'TCX download started.': '已開始下載 TCX。',
  'Download FIT with turns': '下載帶轉彎提示的 FIT',
  'Share FIT with turns': '分享帶轉彎提示的 FIT',
  'FIT download started.': '已開始下載 FIT。',
  'Download started, without elevation.': '已開始下載，不含海拔。',
  'Not exported: the route changed meanwhile. Export it again.':
    '未匯出：路線在此期間有變更。請重新匯出。',
  'Without elevation: open Elevation to include it.':
    '不含海拔：開啟「海拔」即可包含。',
  'Course exported without turns: directions are not available now.':
    '已匯出路線，不含轉彎提示：路線指示暫時不可用。',
  'Link copied.': '連結已複製。',
  'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.':
    '連結已複製。開啟連結時會重新計算路線，可能與匯入的軌跡不同；如需完全一致的軌跡，請分享 GPX。',
  '1 point far from the track was not imported.':
    '有 1 個點離軌跡過遠，未匯入。',
  '1 point past the 50-point limit was not imported.':
    '有 1 個點超出 50 個地點的上限，未匯入。',
  'Track aligned to the roads.': '軌跡已與道路對齊。',
  'Keep the recorded track': '保留記錄的軌跡',
  'Recorded track restored.': '已恢復記錄的軌跡。',
  'This route cannot be followed exactly in 1 place:':
    '此路線有 1 處無法準確跟隨：',
  'The route could not be calculated along the imported track now. The imported track is kept.':
    '暫時無法沿匯入的軌跡計算路線。已保留匯入的軌跡。',
  'Route calculated along the imported track.': '已沿匯入的軌跡計算路線。',
  'Route imported. Edits recalculate only the changed sections.':
    '路線已匯入。編輯時只會重新計算變更的路段。',
  'Finding directions…': '正在取得路線指示…',
  'Directions not added: the road has changed. Calculate route to update it.':
    '未新增路線指示：道路已有變化。請點一下「計算路線」進行更新。',
  'Directions unavailable for this track.': '此軌跡沒有可用的路線指示。',
  'Directions unavailable. Try again later.': '路線指示不可用。請稍後再試。',
  'Highlighted roads are local sections to review.':
    '突出顯示的道路是需要留意的地方道路路段。',
  'Import GPX, FIT or TCX': '匯入 GPX、FIT 或 TCX',
  'Route points': '路線地點',
  'Round trip': '往返',
  'Trip options': '行程選項',
  'More actions': '更多操作',
  'Route summary': '路線摘要',
  'Route details': '路線詳情',
  "What's new": '新功能',
  Import: '匯入',
  'Copy route link': '複製路線連結',
  'Copy link': '複製連結',
  'My road trip': '我的公路之旅',
  'Interactive map': '互動式地圖',
  'This route link is invalid. Start a new route below.':
    '此路線連結無效。請在下方規劃新路線。',
  'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).':
    '座標無效。請使用「緯度, 經度」的格式（例如：-22.90, -43.18）。',
  'Could not calculate the route right now. Check the points or try again.':
    '暫時無法計算路線。請檢查地點或重試。',
  'The server did not answer correctly.': '伺服器沒有正確回應。',
  'Routing server unavailable. Please try again.': '路線伺服器不可用。請重試。',
  'A round trip would exceed the 50-point limit.':
    '新增返程後會超過 50 個地點的上限。',
  'No address found. Try a nearby street, city, or coordinates.':
    '找不到地址。請嘗試附近的街道、城市或座標。',
  'Search returned invalid coordinates.': '搜尋傳回無效的座標。',
  'Address search unavailable. Try again later or paste coordinates.':
    '地址搜尋不可用。請稍後再試，或貼上座標。',
  'Choose a GPX smaller than 10 MB.': '請選擇小於 10 MB 的 GPX。',
  'Choose a file smaller than 10 MB.': '請選擇小於 10 MB 的檔案。',
  'This file is not a valid GPX, TCX or FIT file.':
    '此檔案不是有效的 GPX、TCX 或 FIT 檔案。',
  'No track or route geometry found in this TCX.':
    '此 TCX 中沒有找到軌跡或路線。',
  'No track or route geometry found in this FIT.':
    '此 FIT 中沒有找到軌跡或路線。',
  'The TCX contains invalid coordinates.': '此 TCX 包含無效的座標。',
  'This ZIP has no GPX, TCX or FIT file.':
    '此 ZIP 中沒有 GPX、TCX 或 FIT 檔案。',
  'This file is not a valid FIT.': '此檔案不是有效的 FIT。',
  'This FIT file is truncated.': '此 FIT 檔案不完整。',
  'This FIT file is damaged (checksum mismatch).':
    '此 FIT 檔案已損壞（檢查碼不符）。',
  'This file has too many track points.': '此檔案的軌跡點過多。',
  'Invalid route link. Your current route has been kept.':
    '路線連結無效。已保留你目前的路線。',
  'This file is not a valid GPX.': '此檔案不是有效的 GPX。',
  'No track or route geometry found in this GPX.':
    '此 GPX 中沒有找到軌跡或路線。',
  'GPX point without coordinates.': 'GPX 中有缺少座標的點。',
  'The GPX contains invalid coordinates.': '此 GPX 包含無效的座標。',
  'OSRM returned an invalid route.': 'OSRM 傳回無效的路線。',
  'Valhalla returned an invalid route.': 'Valhalla 傳回無效的路線。',
  'No driving route connects these points.': '這些地點之間沒有可行車的路線。',
  'Use an HTTP(S) server URL without credentials, query or hash.':
    '請使用不含登入資訊、查詢參數或片段的 HTTP(S) 伺服器網址。',
  'Use HTTPS for a server accessed from this site.':
    '從此網站存取的伺服器請使用 HTTPS。',
  'This route link is invalid or too large.': '此路線連結無效或過長。',
  'This route link contains invalid points or options.':
    '此路線連結包含無效的地點或選項。',
  'No valid route geometry to export.': '沒有可匯出的有效路線。',
  'Name your route before saving.': '請先為路線命名再儲存。',
  'Valhalla could not find a route.': 'Valhalla 找不到路線。',
  'The search server returned an invalid response.':
    '搜尋伺服器傳回無效的回應。',
  'Distance and average speed must be valid positive numbers.':
    '距離和平均速度必須是有效的正數。',
  'Imported route': '匯入的路線',
  Depart: '出發',
  Arrive: '到達',
  'U-turn': '迴轉',
  'Sharp right': '向右急轉',
  'Turn right': '右轉',
  'Slight right': '向右前方行駛',
  Straight: '直行',
  Left: '左',
  Right: '右',
  'Slight left': '向左前方行駛',
  'Turn left': '左轉',
  'Sharp left': '向左急轉',
  Continue: '繼續前行',
  Roundabout: '圓環',
  'Leave roundabout': '駛出圓環',
  Ramp: '匝道',
  'Ramp left': '左側匝道',
  'Ramp right': '右側匝道',
  Exit: '出口',
  'Exit left': '左側出口',
  'Exit right': '右側出口',
  'Keep left': '靠左行駛',
  'Keep right': '靠右行駛',
  'Keep straight': '保持直行',
  Merge: '匯入',
  'Merge left': '向左匯入',
  'Merge right': '向右匯入',
  'Lock editing': '鎖定編輯',
  'Unlock editing': '解鎖編輯',
  'Route locked. Map, export and sharing still work.':
    '路線已鎖定。仍可查看地圖、匯出和分享。',
  'Route locked. Unlock editing to change it.':
    '路線已鎖定。如需變更，請解鎖編輯。',
  'Editing unlocked.': '編輯已解鎖。',
  Daylight: '晝夜',
  'Route coloring': '路線上色',
  Elevation: '海拔',
  'No significant climbs on this route.': '此路線沒有明顯的爬坡。',
  max: '最高',
  Hardest: '最難',
  'Check: tunnel or bridge?': '請核實：是隧道還是橋？',
  'Loading elevation…': '正在載入海拔…',
  'Grade loaded.': '坡度已載入。',
  'Surface loaded.': '路面已載入。',
  'Crossings loaded.': '橋隧渡口已載入。',
  'Shoulder loaded.': '路肩已載入。',
  'Attention loaded.': '注意事項已載入。',
  'Elevation unavailable.': '無法取得海拔。',
  'Elevation unavailable. Try again.': '無法取得海拔。請重試。',
  'Elevation service returned an invalid response.': '海拔服務傳回無效的回應。',
  'No elevation data for this route.': '此路線沒有海拔資料。',
  'Elevation estimated from terrain.': '海拔由地形估算。',
  'Recorded in the imported file.': '來自匯入檔案的記錄。',
  'Elevation here': '此處海拔',
  Surface: '路面',
  'Valhalla returned an invalid response.': 'Valhalla 傳回無效的回應。',
  'Loading surface…': '正在載入路面…',
  'Surface unavailable.': '路面資料不可用。',
  'Road data usage limit reached. Try again later.':
    '道路資料已達到使用上限。請稍後再試。',
  Paved: '已鋪設',
  Unpaved: '未鋪設',
  Unknown: '未知',
  'No elevation data here.': '此處沒有海拔資料。',
  'Elevation data: Copernicus DEM GLO-90 via Open-Meteo':
    '海拔資料：Copernicus DEM GLO-90，經由 Open-Meteo',
  'Route marks': '路線標記',
  'Direction arrows': '方向箭頭',
  'Weather on the map': '地圖上的天氣',
  Grade: '坡度',
  'Steep descent (8%+)': '陡下坡（8% 以上）',
  'Descent (3–8%)': '下坡（3–8%）',
  'Flat (under 3%)': '平路（低於 3%）',
  'Climb (3–8%)': '上坡（3–8%）',
  'Steep climb (8%+)': '陡上坡（8% 以上）',
  None: '無',
  Day: '白天',
  Twilight: '晨昏',
  Dark: '黑夜',
  'Choose a departure date': '請選擇出發日期',
  'Simulate route': '模擬路線',
  Simulate: '模擬',
  'See how the route will go, without using your location.':
    '不使用你的位置，預先看看路線會怎麼走。',
  Play: '播放',
  Pause: '暫停',
  'Playback speed': '播放速度',
  'Position along the route': '路線上的位置',
  'Very high UV': '紫外線很強',
  'Extreme UV': '紫外線極強',
  Departure: '出發',
  Sunrise: '日出',
  Sunset: '日落',
  Distance: '距離',
  Time: '時間',
  Arrival: '到達',
  Start: '起點',
  Destination: '終點',
  Via: '停靠點',
  // Recorded activities (#156).
  'Recorded activity': '已記錄的活動',
  // Share image (#45).
  'Route image': '路線圖片',
  'For messages and social media': '用於聊天和社群媒體',
  'Share image': '分享圖片',
  'Preview of the image': '圖片預覽',
  Format: '尺寸',
  'Day and departure': '日期和出發時間',
  'The departure and the expected arrival': '出發時間和預計到達時間',
  'Start and destination': '起點和終點',
  'Start and end': '開始和結束',
  'The meeting point and where the route ends': '集合地點和路線終點',
  'Hide them to keep 500 m around each private':
    '隱藏後，兩端各 500 公尺內的路線不會公開',
  'Weather on the way': '沿途天氣',
  'The forecast Weather shows for this departure': '「天氣」中此出發時間的預報',
  'Open Weather with a departure to include it':
    '設定出發時間並開啟「天氣」即可包含',
  Climbs: '爬坡',
  'Time in each speed band and the top speed': '各速度區間的時間和最高速度',
  'Health data: average, highest and time in each band':
    '健康資料：平均值、最高值和各區間的時間',
  'Average and time in each band': '平均值和各區間的時間',
  'From the elevation profile': '來自海拔剖面圖',
  'This route has no climbs to show': '此路線沒有可顯示的爬坡',
  'Open Elevation to include them': '開啟「海拔」即可包含',
  'Message sent with it': '隨圖片傳送的訊息',
  'This route is too large for the page address. Reloading the page may lose your changes.':
    '此路線過大，無法存入網址。重新載入頁面可能會遺失變更。',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route or export a file.':
    '此路線過大，無法存入網址。重新載入頁面可能會遺失變更：請儲存路線或匯出檔案。',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route.':
    '此路線過大，無法存入網址。重新載入頁面可能會遺失變更：請儲存路線。',
  'This route is too large for the page address. Reloading the page may lose your changes: export a file.':
    '此路線過大，無法存入網址。重新載入頁面可能會遺失變更：請匯出檔案。',
  'Reloading may lose this route': '重新載入可能會遺失此路線',
  'This route is too long for a link. Share the file instead.':
    '此路線過長，無法產生連結。請改為分享檔案。',
  'Link not copied: route too long. Share the file instead.':
    '連結未複製：路線過長。請改為分享檔案。',
  'Dismiss notification': '關閉通知',
  'The link opens the route with its start and destination.':
    '開啟連結會看到路線及其起點和終點。',
  'With its start and destination hidden, the route is too short to draw.':
    '隱藏起點和終點後，路線過短，無法繪製。',
  'The image is made on this device. Only the map tiles of its view are loaded; nothing else is sent.':
    '圖片在此裝置上產生。只會載入圖中所需的地圖圖磚；不會傳送其他內容。',
  Share: '分享',
  Download: '下載',
  'Expected arrival': '預計到達',
  'On the way': '沿途',
  Invitation: '邀請',
  'no rain expected': '預計無雨',
  'Avg. heart rate': '平均心率',
  'Avg. power': '平均功率',
  'Avg. cadence': '平均踏頻',
  'Avg. temperature': '平均溫度',
  'time in each band': '各區間的時間',
  'Making the image…': '正在產生圖片…',
  'The image could not be made.': '無法產生圖片。',
  'Image download started.': '已開始下載圖片。',
  'Image download started. Its map is missing or incomplete.':
    '已開始下載圖片。其中的地圖缺失或不完整。',
  'Image shared. Its map is missing or incomplete.':
    '圖片已分享。其中的地圖缺失或不完整。',
  'Moving time': '移動時間',
  'Heart rate': '心率',
  Cadence: '踏頻',
  Power: '功率',
  Temperature: '溫度',
  Climb: '爬坡',
  'Values shown': '顯示的數值',
  HR: '心率',
  'L/R': '左/右',
  'Grd.': '坡度',
  'Power balance': '左右平衡',
  'Spd.': '速度',
  'Cad.': '踏頻',
  'Pwr.': '功率',
  'Alt.': '海拔',
  Clock: '時刻',
  'Time of day': '當日時刻',
  Altitude: '海拔高度',
  'Highest point': '最高點',
  'Max. speed': '最高速度',
  'Max. HR': '最高心率',
  'Max. cadence': '最高踏頻',
  'Max. power': '最大功率',
  Speed: '速度',
  Charts: '圖表',
  'Not recorded in this activity': '此活動中沒有記錄',
  'Too little variation to color': '變化太小，無法上色',
  'Use as route': '用作路線',
  'Close activity': '關閉活動',
  'Play activity': '播放活動',
  'Times and sensor values are read on this device only and are not saved.':
    '時間和感測器數值僅在此裝置上讀取，不會儲存。',
  'Activity opened. Its times and values stay on this device.':
    '活動已開啟。其時間和數值只留在此裝置上。',
  'Activity closed. The planned route is as you left it.':
    '活動已關閉。規劃的路線保持原樣。',
  // Print route (#25).
  'Print route': '列印路線',
  Booklet: '小冊子',
  Pocket: '口袋書',
  Map: '地圖',
  Gray: '灰階',
  Line: '線條',
  Color: '彩色',
  'Turn by turn': '逐步指示',
  'Directions are not available for this route': '此路線沒有可用的路線指示',
  'Loads the directions, as the Itinerary does': '載入與「路線指示」相同的內容',
  'Drawing the maps…': '正在繪製地圖…',
  'Loading directions…': '正在載入路線指示…',
  'PDF made without turns: directions are not available now.':
    'PDF 已產生，不含轉彎提示：路線指示暫時不可用。',
  '1 sheet, 8 pages': '1 張紙，8 頁',
  descent: '下降',
  'Elevation profile': '海拔剖面圖',
  Point: '地點',
  Passage: '途經',
  Roads: '道路',
  'Times at the average speed of': '計算時間所用的平均速度：',
  'no stops': '不含停留',
  Instruction: '指示',
  'The directions follow traffic rules.': '路線指示遵循交通規則。',
  'The forecast changes: check it again before leaving.':
    '預報會變化：出發前請再次查看。',
  Notes: '備註',
  Printed: '列印日期：',
  'Making the PDF…': '正在產生 PDF…',
  // Crossings (#39).
  Crossings: '橋隧渡口',
  Bridge: '橋梁',
  Tunnel: '隧道',
  Ferry: '渡輪',
  Toll: '收費站',
  Gate: '柵門',
  Border: '邊境關卡',
  bridge: '\u00a0座橋梁',
  bridges: '\u00a0座橋梁',
  tunnel: '\u00a0條隧道',
  tunnels: '\u00a0條隧道',
  ferry: '\u00a0段渡輪',
  ferries: '\u00a0段渡輪',
  toll: '\u00a0個收費站',
  tolls: '\u00a0個收費站',
  gate: '\u00a0處柵門',
  gates: '\u00a0處柵門',
  border: '\u00a0處邊境關卡',
  borders: '\u00a0處邊境關卡',
  'Loading crossings…': '正在載入橋隧渡口…',
  'Crossings unavailable.': '無法取得橋隧渡口資料。',
  'No connection. The crossings will load when the connection returns.':
    '沒有網路連線。恢復連線後將載入橋隧渡口。',
  'No crossing mapped on this route.': '此路線上沒有橋隧渡口的地圖資料。',
  Attention: '注意事項',
  'Steep grade (8%+)': '陡坡（8% 以上）',
  'No surface data': '沒有路面資料',
  'Grades not checked: elevation unavailable.': '未檢查坡度：無法取得海拔。',
  'Steep grades, unpaved roads and the dark': '陡坡、未鋪設道路和黑夜',
  'No steep, unpaved or dark stretch on this route.':
    '此路線沒有陡坡、未鋪設或黑夜路段。',
  'No steep or unpaved stretch on this route.': '此路線沒有陡坡或未鋪設路段。',
  Shoulder: '路肩',
  'With shoulder': '有路肩',
  'Not mapped': '無地圖資料',
  'No shoulder mapped on this route.': '此路線上沒有路肩的地圖資料。',
  'Loading shoulders…': '正在載入路肩…',
  'Shoulders unavailable.': '無法取得路肩資料。',
  'Shoulders are not available for a route this long.':
    '路線過長，無法提供路肩資料。',
  'Surface is not available for a route this long.':
    '路線過長，無法提供路面資料。',
  'Crossings are not available for a route this long.':
    '路線過長，無法提供橋隧渡口資料。',
  'No connection. The shoulders will load when the connection returns.':
    '沒有網路連線。恢復連線後將載入路肩。',
  'A booklet or pocket book, as a PDF': 'PDF 格式的小冊子或口袋書',
  'Open Elevation to include it': '開啟「海拔」即可包含',
  'Scan to open the route': '掃描開啟路線',
  sunset: '日落',
  'from North': '北風',
  'from North-east': '東北風',
  'from East': '東風',
  'from South-east': '東南風',
  'from South': '南風',
  'from South-west': '西南風',
  'from West': '西風',
  'from North-west': '西北風',
  'Both sides, folded in half.': '雙面列印，對折。',
  'Front only: fold, cut the middle, fold into a book.':
    '僅正面：摺疊，沿中間剪開，摺成小書。',
  'Arrows: where the wind blows, thicker when stronger.':
    '箭頭：風吹向的方向，越粗風越強。',
  'The PDF could not be made.': '無法產生 PDF。',
  'PDF download started.': '已開始下載 PDF。',
  'PDF download started. A map in it is missing or incomplete.':
    '已開始下載 PDF。其中有地圖缺失或不完整。',
  'PDF shared. A map in it is missing or incomplete.':
    'PDF 已分享。其中有地圖缺失或不完整。',
  'more cards: print as Booklet': '\u00a0張天氣卡片：請以「小冊子」列印',
  'more steps: print as Booklet': '\u00a0個步驟：請以「小冊子」列印',
  'more stretches: print as Booklet': '\u00a0個路段：請以「小冊子」列印',
  Stretch: '路段',
  'Grades and surface not loaded.': '坡度和路面未載入。',
  'Grades not loaded.': '坡度未載入。',
  'Surface not loaded.': '路面未載入。',
  'Tap Attention in the panel to include it':
    '點一下面板中的「注意事項」即可包含',
  'Surface, crossings and shoulders are printed once loaded on the map.':
    '路面、橋隧渡口和路肩載入到地圖上後即可列印。',
  Experimental: '實驗性',
  'Auto (km)': '自動（公里）',
  'Auto (mi)': '自動（英里）',
  'Auto (°C)': '自動（°C）',
  'Auto (°F)': '自動（°F）',
  Celsius: '攝氏（°C）',
  Fahrenheit: '華氏（°F）',
};
const patterns: Words['patterns'] = [
  [/^Edit favorite: (.+)$/, (name) => `編輯收藏：${name}`],
  [/^Delete favorite: (.+)$/, (name) => `刪除收藏：${name}`],
  // The favorites an Undo brings back, and those it could not.
  [
    /^(?:Favorite|(\d+) favorites) deleted\.( Another could not be deleted\.)?$/,
    (n, failed) =>
      `${n ? `已刪除 ${n} 個收藏` : '已刪除收藏'}。${failed ? '另有 1 個無法刪除。' : ''}`,
  ],
  [
    /^(?=.)(?:(\d+) favorites? restored\.)?(?: ?Could not restore, name in use: (.+?)\.)?(?: ?Could not restore, storage failed: (.+)\.)?$/,
    (n, taken, failed) =>
      [
        n && `已恢復 ${n} 個收藏。`,
        taken && `無法恢復，名稱已被使用：${taken.replaceAll(', ', '、')}。`,
        failed && `無法恢復，儲存失敗：${failed.replaceAll(', ', '、')}。`,
      ]
        .filter(Boolean)
        .join(''),
  ],
  [
    /^Imported (1 route|\d+ routes)(?: and (1 favorite|\d+ favorites))?\. Existing names were kept\.( Newer changes on your account, deletions included, prevail\.)?$/,
    (routes, favorites, account) => {
      const n = (text: string) => text.split(' ')[0];
      return `已匯入 ${n(routes)} 條路線${favorites ? `和 ${n(favorites)} 個收藏` : ''}。已有的名稱保持不變。${account ? '以帳號中較新的變更為準，包括刪除。' : ''}`;
    },
  ],
  [/^Stop (\d+)$/, (n) => `停靠點 ${n}`],
  // The share image's weather line (#45).
  [/^rain possible around (.+)$/, (time) => `${time} 左右可能有雨`],
  // The wind's strength and relation to the route (`windText`).
  [
    /^(Light|Moderate|Strong|Very strong)(?: to (moderate|strong|very strong))? (headwind|tailwind|crosswind|wind)(, direction unavailable)?$/,
    (low, high, wind, unavailable) => {
      const strength: Record<string, string> = {
        light: '微弱',
        moderate: '中等',
        strong: '強',
        'very strong': '很強',
      };
      const kind: Record<string, string> = {
        headwind: '逆風',
        tailwind: '順風',
        crosswind: '側風',
        wind: '風',
      };
      const from = strength[low.toLowerCase()];
      return `${high ? `${from}至${strength[high]}` : from}${high || from !== '強' ? '的' : ''}${kind[wind]}${unavailable ? '（風向不可用）' : ''}`;
    },
  ],
  [/^headwind around (.+)$/, (time) => `${time} 左右有逆風`],
  // The sign at a maneuver (#135): its first destination and exit number.
  [/^toward (.+)$/, (place) => `往${place}方向`],
  [/^Exit ([0-9][0-9A-Za-z-]*)$/, (n) => `${n} 號出口`],
  // Spoken directions (`src/navigation-voice.ts`): distance words and the
  // maneuver's own translation, as a whole sentence.
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you will arrive\.$/,
    (d) => `${spokenDistance(d)}後到達目的地。`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you reach (.+)\.$/,
    (d, stop) =>
      `${spokenDistance(d)}後${stop === 'Return to start' ? '回到起點' : `到達${translate(stop, 'zh-Hant')}`}。`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), (.+?)(?: onto (.+))?\.$/,
    (d, instruction, road) =>
      `${spokenDistance(d)}後${spokenInstruction(instruction, road)}。`,
  ],
  [
    /^(.+?)(?: onto (.+))? now\.$/,
    (instruction, road) => `現在${spokenInstruction(instruction, road)}。`,
  ],
  [
    /^Contains modified Copernicus Sentinel data (2016 & 2017|2025)$/,
    (year) =>
      `包含經修改的 Copernicus Sentinel 資料（${year.replace(' & ', ' 年和 ')} 年）`,
  ],
  [/^Open saved route: (.*?)$/, (n) => `開啟已儲存的路線：${n}`],
  [/^Delete saved route: (.*?)$/, (n) => `刪除已儲存的路線：${n}`],

  [
    // Numbers and units are joined by a no-break space (`withUnit`): \s.
    /^(.*?)\s(km\/h|mph), no stops$/,
    (n, u) => `${n}\u00a0${u}，不含停留`,
  ],
  [/^Location of point (\d+)$/, (n) => `地點 ${n} 的位置`],
  [/^Clear location of point (\d+)$/, (n) => `清除地點 ${n} 的位置`],
  [/^Results for point (\d+)$/, (n) => `地點 ${n} 的搜尋結果`],
  [/^Search of point (\d+)$/, (n) => `搜尋地點 ${n}`],
  [
    /^Set (the start|the destination|stop (\d+)) on the map$/,
    (p, n) =>
      `在地圖上設定${n ? `停靠點 ${n}` : p === 'the start' ? '起點' : '終點'}`,
  ],

  [
    /^Avoiding unpaved roads adds (.+)\.$/,
    (distance) => `避開未鋪設道路會增加 ${distance}。`,
  ],
  [/^(.+) in the dark$/, (distance) => `黑夜路段 ${distance}`],
  [
    /^(Steep|Unpaved) (in|for) ([\d.,].*)$/,
    (kind, when, distance) => {
      const what = kind === 'Steep' ? '陡坡' : '未鋪設路段';
      return when === 'in'
        ? `${distance} 後有${what}`
        : `${what}，持續 ${distance}`;
    },
  ],
  [/^(\d+) steep grades?$/, (n) => `${n} 處陡坡`],
  [/^([\d.,].*) unpaved$/, (distance) => `${distance} 未鋪設`],
  [
    /^([\d.,].*) without surface data$/,
    (distance) => `${distance} 沒有路面資料`,
  ],
  [/^([\d.,\s]+) requests$/, (n) => `${n} 次請求`],
  [
    /^The last route came from (.+), the fallback\.$/,
    (router) => `上一條路線來自備援服務 ${router}。`,
  ],
  [
    /^The last route came from (.+)\.$/,
    (router) => `上一條路線來自 ${router}。`,
  ],
  [
    /^Shoulder: (.+) of the route \((.+)\); the rest not mapped\.$/,
    (share, length) =>
      `路肩：佔路線的 ${share}（${length}）；其餘路段無地圖資料。`,
  ],
  [
    /^Leave by (.+) to arrive before sunset\.$/,
    (time) => `在 ${time} 前出發，可在日落前到達。`,
  ],
  [
    /^Daylight at the start from (.+)\.$/,
    (time) => `從 ${time} 起出發，起點已天亮。`,
  ],
  [
    /^UV (\d+(?:–\d+)?) · (Low|Moderate|High|Very high|Extreme)$/,
    (value, category) =>
      `紫外線 ${value} · ${({ Low: '弱', Moderate: '中等', High: '強', 'Very high': '很強', Extreme: '極強' } as Record<string, string>)[category]}`,
  ],
  [
    /^(\S+\s(?:km|mi)) of (\S+\s(?:km|mi))$/,
    (done, all) => `${done}，共 ${all}`,
  ],
  // Recorded activities (#156).
  [/^max\. (.+)$/, (value) => `最高 ${value}`],
  [
    /^avg\. (.+) · max\. (.+)$/,
    (average, max) => `平均 ${average} · 最高 ${max}`,
  ],
  [/^Under (.+)$/, (value) => `低於 ${value}`],
  [/^(.+) and over$/, (value) => `${value} 及以上`],
  [
    /^(\S+)\s(bpm|W), max\. (\S+)$/,
    (n, unit, max) => `${n}\u00a0${unit}，最高 ${max}`,
  ],
  [/^Stop of (\d+) min skipped$/, (n) => `已跳過 ${n} 分鐘的停留`],
  [/^total (.+)$/, (value) => `總計 ${value}`],
  // A duration, as src/units.ts writes it.
  [/^(\d+)\u00a0min$/, (m) => `${m}\u00a0分鐘`],
  [/^(\d+)h (\d+)\u00a0min$/, (h, m) => `${h}\u00a0小時 ${m}\u00a0分鐘`],
  // Sunset and sunrise ahead while navigating, on screen and spoken.
  [/^Sunset in (\d+) min$/, (n) => `${n} 分鐘後日落`],
  [/^Sunrise in (\d+) min$/, (n) => `${n} 分鐘後日出`],
  [/^Sunset in (\d+) minutes?\.$/, (n) => `${n} 分鐘後日落。`],
  [/^About (-?[\d.,\s]+\s(?:m|ft))$/, (value) => `約 ${value}`],
  [
    /^Min (.+) · Max (.+) · Avg (.+)$/,
    (min, max, avg) => `最低 ${min} · 最高 ${max} · 平均 ${avg}`,
  ],
  [
    /^(.+) · (.+) · Gain so far (.+) · Loss so far (.+)$/,
    (at, ele, up, down) => `${at} · ${ele} · 至此爬升 ${up} · 至此下降 ${down}`,
  ],
  [
    /^Elevation gain (.+) · Elevation loss (.+)$/,
    (up, down) => `累計爬升 ${up} · 累計下降 ${down}`,
  ],
  [
    /^Finding directions… (\d+)\/(\d+)$/,
    (a, b) => `正在取得路線指示… ${a}/${b}`,
  ],
  [
    /^(Weather|Elevation) usage limit reached\. Try again in (\d+)(s| min| h)\.$/,
    (kind, n, unit) =>
      `${kind === 'Weather' ? '天氣' : '海拔'}服務已達到使用上限。請在 ${wait(n, unit)}後重試。`,
  ],
  [/^Recalculate in (\d+) s$/, (n) => `${n} 秒後重新計算`],
  // The account's last sync and its request limits (src/app/account/).
  [/^Synced at (.+)$/, (time) => `已於 ${time} 同步`],
  [
    /^([\d.,\s]+|< 1) KB of ([\d.,\s]+) KB$/,
    (used, limit) => `${used}\u00a0KB，共 ${limit}\u00a0KB`,
  ],
  [
    /^less than 1 KB of ([\d.,\s]+) KB$/,
    (limit) => `不到 1\u00a0KB，共 ${limit}\u00a0KB`,
  ],
  [
    /^(\d+) items could not be read here and are in the file as stored\.$/,
    (n) => `有 ${n} 項無法在此讀取，已依儲存的原樣放入檔案。`,
  ],
  [/^(\d+) items only on this device$/, (n) => `有 ${n} 項僅在此裝置上`],
  [/^(\d+) routes only on this device$/, (n) => `有 ${n} 條路線僅在此裝置上`],
  [/^(\d+) places only on this device$/, (n) => `有 ${n} 個地點僅在此裝置上`],
  [
    /^(\d+) routes on the account could not be read$/,
    (n) => `帳號中有 ${n} 條路線無法讀取`,
  ],
  [
    /^(\d+) places on the account could not be read$/,
    (n) => `帳號中有 ${n} 個地點無法讀取`,
  ],
  [
    /^(\d+) items on the account could not be read$/,
    (n) => `帳號中有 ${n} 項無法讀取`,
  ],
  [/^Last checked at (.+)$/, (time) => `上次檢查：${time}`],
  [
    /^Last checked on (.+) at (.+)$/,
    (date, time) => `上次檢查：${date} ${time}`,
  ],
  [/^Sync warning: (.*?)$/, (n) => `同步警告：${n}`],
  [/^Last synced at (.+)$/, (time) => `上次同步：${time}`],
  [
    /^Last synced on (.+) at (.+)$/,
    (date, time) => `上次同步：${date} ${time}`,
  ],
  [/^Synced on (.+) at (.+)$/, (date, time) => `已於 ${date} ${time} 同步`],
  // New code's countdown, and its notice, which ends with a period.
  [
    /^New code in (\d+)s(\.?)$/,
    (n, end) => `${n} 秒後可重新傳送${end && '。'}`,
  ],
  [
    /^Too many codes were requested\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `請求驗證碼的次數過多。請在 ${wait(n, unit)}後重試。`,
  ],
  [
    /^Too many attempts\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `嘗試次數過多。請在 ${wait(n, unit)}後重試。`,
  ],
  [/^Step (\d+) of (\d+)$/, (a, b) => `第 ${a} 步，共 ${b} 步`],
  [/^(\d) of (\d)$/, (a, b) => `${a}/${b}`],
  [
    /^We sent a code to (.+)\. It is valid for 10 minutes\.$/,
    (email) => `驗證碼已寄出至 ${email}，10 分鐘內有效。`,
  ],
  [/^Climbs \((\d+)\)$/, (n) => `爬坡（${n}）`],
  [/^Roundabout, exit (\d+)$/, (n) => `圓環，第 ${n} 個出口`],
  [
    /^Weather sampled at (\d+) of (\d+) stops\.$/,
    (a, b) => `${b} 個地點中，有 ${a} 個提供天氣。`,
  ],
  [/^Point (\d+)$/, (n) => `地點 ${n}`],
  [/^Move the map to place point (\d+)$/, (n) => `移動地圖來放置地點 ${n}`],
  [
    /^(\d+) more samples? here(, none worse)?$/,
    (n, none) => `此處還有 ${n} 項${none ? '，都不比這項更嚴重' : ''}`,
  ],
  [/^(\d+) of (\d+) with alerts$/, (a, b) => `${b} 項中有 ${a} 項警示`],
  [
    /^(\d+) points far from the track were not imported\.$/,
    (n) => `有 ${n} 個點離軌跡過遠，未匯入。`,
  ],
  [
    /^(\d+) points past the 50-point limit were not imported\.$/,
    (n) => `有 ${n} 個點超出 50 個地點的上限，未匯入。`,
  ],
  [
    /^(Route ready\. )?Off the road: (.*?)\.( The route uses the nearest road\.)?$/,
    (ready, p, nearest) =>
      `${ready ? '路線已就緒。' : ''}不在道路上：${p
        .replaceAll('point ', '地點 ')
        .replace(/ \(([^)]*)\)/g, '（$1）')
        .replaceAll(', ', '、')}。${nearest ? '路線使用最近的道路。' : ''}`,
  ],
  [
    /^Route imported, without (\d+) points? of the file\. Edits recalculate only the changed sections\.$/,
    (n) => `路線已匯入，檔案中有 ${n} 個點除外。編輯時只會重新計算變更的路段。`,
  ],

  [/^1 local road section · (.+)$/, (d) => `1 段地方道路 · ${d}`],
  [
    /^This route cannot be followed exactly in (\d+) places:$/,
    (n) => `此路線有 ${n} 處無法準確跟隨：`,
  ],
  [/^(\d+) local road sections · (.+)$/, (n, d) => `${n} 段地方道路 · ${d}`],
  [/^Itinerary \((\d+)\)$/, (n) => `路線指示（${n}）`],

  [/^(\d+) points$/, (n) => `${n} 個地點`],
  [/^(\d+) points at this place$/, (n) => `此處有 ${n} 個地點`],
  [/^(\d+) points close together$/, (n) => `${n} 個相鄰的地點`],
  [/^See the (\d+) points$/, (n) => `查看 ${n} 個地點`],
  [/^(\d+) crossings here$/, (n) => `此處有 ${n} 項`],
  [/^(\d+) instructions$/, (n) => `${n} 條指示`],
  [
    /^(\d+) stretch(?:es)?(; grades and surface once loaded)?$/,
    (n, partial) => `${n} 個路段${partial ? '（坡度和路面待載入）' : ''}`,
  ],
  [
    /^(\d+) (?:sheet|sheets), (\d+) pages$/,
    (n, pages) => `${n} 張紙，${pages} 頁`,
  ],
  [/^at ([\d.,]+\s(?:km\/h|mph))$/, (speed) => `依 ${speed} 計算`],
  [/^Set point (\d+)\.$/, (n) => `請設定地點 ${n}。`],
  [/^Stop · (.+)$/, (at) => `停靠點 · ${at}`],
  [/^Select point (\d+)$/, (n) => `選擇地點 ${n}`],
  [/^Remove point (\d+)$/, (n) => `移除地點 ${n}`],
  [/^Move point (\d+)$/, (n) => `移動地點 ${n}`],
  [/^(\d+)\. (Start|Destination|Via)$/, (n, kind) => `${n}. ${zhHant[kind]}`],
];
/** How long to wait. */
const wait = (n: string, unit: string) =>
  `${n} ${{ s: '秒', min: '分鐘', h: '小時' }[unit.trim()] ?? unit}`;
/** A spoken distance: the unit word translated, next to its number. */
function spokenDistance(distance: string): string {
  const words: Record<string, string> = {
    meters: '公尺',
    kilometers: '公里',
    feet: '英尺',
    miles: '英里',
  };
  return distance.replace(
    /\s*([a-z]+)$/,
    (_, w: string) => ` ${words[w] ?? w}`,
  );
}
/**
 * A maneuver instruction to be spoken: what the banner shortens, as a whole
 * sentence, with the road after it: "右轉進入中山路".
 */
function spokenInstruction(instruction: string, road?: string): string {
  const source = instruction.charAt(0).toUpperCase() + instruction.slice(1);
  const words = translate(source, 'zh-Hant')
    .replace(/^(左|右)$/, '$1轉')
    .replace(/^(左側|右側)?匝道$/, '駛入$1匝道')
    .replace(/^(左側|右側)?出口$/, '從$1出口駛出')
    .replace(/^(.+) 號出口$/, '從 $1 號出口駛出')
    .replace(/^圓環$/, '進入圓環')
    .replace(/^圓環，第 (\d+) 個出口$/, '進入圓環，從第 $1 個出口駛出');
  return road ? `${words}，進入${road}` : words;
}
export const dictionary: Words = { words: zhHant, patterns };
