import { translate, type Words } from '../../dictionary';

/**
 * The app in Japanese, by its English source, with the title and the
 * description of every page, in the polite form (です, ます). Glossary (one term
 * per concept): ルート is the route, トラック the track of a file, コース the TCX
 * and FIT course; 道順 both the directions and the tab that lists them, 右左折
 * the turns a device announces. 出発地 / 目的地 / 経由地 are the points, which
 * are 地点, and 出発時刻 the departure. 標高 is the elevation, 獲得標高 its gain,
 * 上り坂 the climbs and 勾配 the grade; 路面 the surface, 橋・トンネル等 the
 * Crossings coloring (bridges, tunnels, ferries), 路肩 the shoulder, 注意 the
 * Attention notice, バックアップ the saved routes and favorites file. What the
 * app shows is quoted in the pages between 「 and 」. No space goes between
 * Japanese and Latin letters or digits, but between a number and its unit.
 */
const ja: Record<string, string> = {
  // The titles and the descriptions of the pages (src/seo.ts).
  'Nautavo: Route Planner & GPX Export': 'Nautavo: ルート計画とGPXエクスポート',
  'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, then print, share or download GPX.':
    '実際の道路でルートを計画し、GPX・FIT・TCXをインポート。アクティビティの再生、天気、標高、路面、橋やトンネルの確認、印刷、共有、GPXのダウンロードができます。',
  'Nautavo: Route Planner': 'Nautavo: ルートプランナー',
  'Nautavo: Saved': 'Nautavo: 保存済み',
  'Nautavo: My account': 'Nautavo: アカウント',
  'Nautavo: Settings': 'Nautavo: 設定',
  'Nautavo: Route Planning & GPX Help': 'Nautavo: ルート計画とGPXのヘルプ',
  'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.':
    'ルートの計画と編集、GPX・FIT・TCXのインポート、アクティビティの再生、天気・標高・路面・橋やトンネルの見方、印刷、ナビ、共有の方法を説明します。',
  "Nautavo: What's New": 'Nautavo: 新着情報',
  'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.':
    'Nautavoの最近の変更点です。ルートプランナーとGPXエクスポートの主な新機能と改善を新しい順に、過去の月の分とあわせて紹介します。',
  "Nautavo: What's New in December 2026": 'Nautavo: 2026年12月の新着情報',
  'The main changes in Nautavo in December 2026: the new home page, the account with sync, the address search, Attention, and a clearer map and weather.':
    '2026年12月のNautavoの主な変更点：新しいホームページ、同期できるアカウント、住所検索、「注意」、見やすくなった地図と天気。',
  "Nautavo: What's New in November 2026": 'Nautavo: 2026年11月の新着情報',
  'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.':
    '2026年11月のNautavoの主な変更点：最初のバージョン、ナビ、お気に入りの場所、記録したアクティビティ、ルートの印刷、橋やトンネルの表示など。',
  'Nautavo: A Komoot Alternative for Route Planning':
    'Nautavo: ルート計画に使えるKomootの代替サービス',
  'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.':
    'NautavoとKomootを並べて比較します。ルート計画、GPX・FIT・TCXのインポート、天気、標高、印刷、ナビ、そして乗り換えの方法。',
  'Nautavo: Route Planners Compared': 'Nautavo: ルートプランナーの比較',
  'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.':
    'Nautavo、Komoot、Strava、Ride with GPS、Plotarouteの比較：ルート計画、ファイルのインポートとエクスポート、天気、標高、オフライン地図、ナビ。',
  'Nautavo: How to Create a GPX File': 'Nautavo: GPXファイルの作り方',
  'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.':
    '地図で計画したルートからGPXファイルを作成します。地点を追加し、ルートを確認して、トラック全体をGPXで、または右左折付きのTCX・FITコースとしてエクスポートします。',
  'Nautavo: How to Plan a Cycling Route':
    'Nautavo: サイクリングルートの計画方法',
  'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.':
    '実際の道路でサイクリングルートを計画し、通過時刻の天気、上り坂、路面、橋やトンネルを確認してから、エクスポート、印刷、共有する方法です。',
  'Nautavo: Privacy': 'Nautavo: プライバシー',
  'What Nautavo keeps on your device and in your account, what it sends to routing, search, weather and map services, and how visits are counted.':
    'Nautavoが端末とアカウントに保存する内容、ルート・検索・天気・地図のサービスに送信する内容、訪問の集計方法について説明します。',
  'Nautavo: Terms of Use': 'Nautavo: 利用規約',
  'The terms for using Nautavo: a route planner offered as it is, the account and its sync, map data and services, and the traffic rules on the way.':
    'Nautavoの利用規約：現状のまま提供されるルートプランナー、アカウントと同期、地図データとサービス、移動中の交通ルールについて。',
  Navigate: 'ナビ',
  'Start navigation': 'ナビを開始',
  'End navigation': 'ナビを終了',
  End: '終了',
  // A waypoint of a file without a name.
  Stop: '経由地',
  Navigation: 'ナビ',
  'Before you go': '出発の前に',
  'Navigation is still being tested and can go wrong, especially without signal. For long trips, you can':
    'ナビはまだテスト中で、特に電波の届かない場所では誤ることがあります。長距離の移動では、',
  'export the route': 'ルートをエクスポート',
  'to a navigation app.': 'してナビアプリで使うこともできます。',
  'Continue navigation?': 'ナビを続けますか？',
  'The page reloaded during navigation. Continue on the same route?':
    'ナビ中にページが再読み込みされました。同じルートで続けますか？',
  'Continue navigation': 'ナビを続ける',
  'Not now': '今はしない',
  'Avoid handling the phone while moving: use a mount in view and check the route before you leave.':
    '移動中はスマートフォンを操作しないでください。見やすいホルダーに固定し、出発前にルートを確認しましょう。',
  'Keep this tab open and the screen on, or the browser stops following you.':
    'このタブを開いたまま、画面をつけたままにしてください。そうしないと、ブラウザが現在地を取得できなくなります。',
  "Don't show this notice again": 'このお知らせを今後表示しない',
  'Show the start notice': '開始時のお知らせを表示',
  'Off the route, a way back is recalculated when online; turn it off to follow the planned track exactly.':
    'ルートを外れると、オンラインのときは戻る道を再計算します。計画したトラックを正確にたどるにはオフにしてください。',
  'Recalculate off route': 'ルートを外れたら再計算',
  'Automatic recalculation on': '自動再計算はオンです',
  'Turn off': 'オフにする',
  Then: 'その次',
  'You have arrived': '到着しました',
  'Weak GPS signal': 'GPSの信号が弱いです',
  'Waiting for GPS': 'GPSを待っています',
  'Route overview': 'ルート全体',
  'Re-center': '現在地に戻す',
  'North up': '北を上にする',
  'Compass imprecise. Move the phone in a figure 8.':
    'コンパスが不正確です。スマートフォンを8の字に動かしてください。',
  'This browser cannot draw the map. The panel still plans and exports the route.':
    'このブラウザでは地図を描画できません。パネルでのルートの計画とエクスポートは使えます。',
  'The map could not be loaded. The route still shows.':
    '地図を読み込めませんでした。ルートは表示されます。',
  'Terrain Tiles by Mapzen on AWS Open Data':
    'Terrain Tiles（Mapzen、AWS Open Data）',
  'Elevation sources: SRTM, GMTED2010, ETOPO1 and others':
    '標高の出典：SRTM、GMTED2010、ETOPO1ほか',
  'This browser cannot draw the map. Follow the directions.':
    'このブラウザでは地図を描画できません。道順に従ってください。',
  'Back to route': 'ルートに戻る',
  'Which way are you going?': 'どちらの方向へ進みますか？',
  'Recalculate route': 'ルートを再計算',
  'Recalculating…': '再計算中…',
  'Route recalculated': 'ルートを再計算しました',
  'Could not recalculate the route': 'ルートを再計算できませんでした',
  'Off the route': 'ルートを外れています',
  'You have arrived.': '到着しました。',
  'You are off the route.': 'ルートを外れました。',
  'Back on the route.': 'ルートに戻りました。',
  'Route recalculated.': 'ルートを再計算しました。',
  'Navigation started.': 'ナビを開始しました。',
  'Speak the directions': '道順を読み上げる',
  Development: '開発',
  Build: 'ビルド',
  'Show Turnstile while it checks': '確認中のTurnstileを表示',
  'Voice on': '音声オン',
  'Voice off': '音声オフ',
  'Upcoming turns': 'この先の右左折',
  Now: '現在',
  'Place or coordinates': '場所または座標',
  'Your location is not available.': '位置情報を利用できません。',
  'Search is unavailable right now.': '現在、検索を利用できません。',
  'Choose the place from the search, or paste coordinates.':
    '検索結果から場所を選ぶか、座標を貼り付けてください。',
  Place: '場所',
  'Edit favorite': 'お気に入りを編集',
  'Shared without elevation.': '標高なしで共有しました。',
  'Favorite saved on this device.': 'お気に入りをこの端末に保存しました。',
  'Could not save the favorite on this device.':
    'お気に入りをこの端末に保存できませんでした。',
  'This point': 'この地点',
  'E.g. Corner bakery': '例：角のパン屋',
  Icon: 'アイコン',
  Home: '自宅',
  Work: '職場',
  Favorite: 'お気に入り',
  Save: '保存',
  Name: '名前',
  'Favorite deleted.': 'お気に入りを削除しました。',
  'Could not access favorites.': 'お気に入りにアクセスできませんでした。',
  Backup: 'バックアップ',
  'Backup not saved': 'バックアップは未保存です',
  'Backup download started.': 'バックアップのダウンロードを開始しました。',
  'Account data download started.':
    'アカウントデータのダウンロードを開始しました。',
  'Signed out on this device. Keep this page open: the account ends the session once you are online.':
    'この端末でログアウトしました。このページを開いたままにしてください。オンラインになると、アカウント側でセッションが終了します。',
  'Local route storage is blocked by another tab.':
    '別のタブがルートの保存領域を使用しているため、アクセスできません。',
  'All data was read. Tap Save backup again.':
    'すべてのデータを読み取りました。もう一度「バックアップを保存」をタップしてください。',
  'Could not read all data. No backup was saved.':
    '一部のデータを読み取れませんでした。バックアップは保存されていません。',
  'No favorites. Add one here.': 'お気に入りはありません。ここで追加できます。',
  'Add favorite': 'お気に入りを追加',
  'Favorite places': 'お気に入りの場所',
  Favorites: 'お気に入り',
  'Name the favorite before saving.':
    '保存する前に、お気に入りに名前を付けてください。',
  'Invalid favorite place.': 'お気に入りの場所が無効です。',
  'This favorite was deleted in another tab.':
    'このお気に入りは別のタブで削除されました。',
  'A favorite with this name already exists.':
    '同じ名前のお気に入りがすでにあります。',
  'A favorite with this name already exists. Replace it or use another name?':
    '同じ名前のお気に入りがすでにあります。置き換えますか、それとも別の名前にしますか？',
  'Use another name': '別の名前にする',
  'Replace favorite': 'お気に入りを置き換える',
  'Favorite restored.': 'お気に入りを元に戻しました。',
  'A saved route with this name already exists.':
    '同じ名前の保存済みルートがすでにあります。',
  'Saved route restored.': '保存済みルートを元に戻しました。',
  'Invalid favorite in the backup.':
    'バックアップに無効なお気に入りがあります。',
  'Straight line, not by road': '道路ではなく直線距離です',
  'No map. The route and your position still show.':
    '地図はありません。ルートと現在地は表示されます。',
  'Navigation needs location, which this browser does not offer here.':
    'ナビには位置情報が必要ですが、このブラウザでは利用できません。',
  'This needs a connection. Try again when you are back online.':
    '接続が必要です。オンラインに戻ってからもう一度お試しください。',
  'No connection. The route on screen is kept; calculate it again when you are back online.':
    '接続がありません。画面のルートはそのまま残ります。オンラインに戻ってからもう一度計算してください。',
  'No connection. The route will be calculated when the connection returns.':
    '接続がありません。接続が戻るとルートを計算します。',
  'No connection. The weather will load when the connection returns.':
    '接続がありません。接続が戻ると天気を読み込みます。',
  'No connection. The elevation will load when the connection returns.':
    '接続がありません。接続が戻ると標高を読み込みます。',
  'No connection. The surface will load when the connection returns.':
    '接続がありません。接続が戻ると路面を読み込みます。',
  'No connection. Directions will be added when the connection returns.':
    '接続がありません。接続が戻ると道順を追加します。',
  'You are offline. The route on screen and saved routes still work; routing, search, weather, elevation and surface need a connection.':
    'オフラインです。画面のルートと保存済みルートは引き続き使えます。ルート計算、検索、天気、標高、路面には接続が必要です。',
  'View weather': '天気を見る',
  'Show on map': '地図に表示',
  Weather: '天気',
  'Wind toward': '風の向かう方向',
  'Zoom in to see them': '拡大すると表示されます',
  'Zoom in to separate them': '拡大すると分かれて表示されます',
  North: '北',
  'North-east': '北東',
  East: '東',
  'South-east': '南東',
  South: '南',
  'South-west': '南西',
  West: '西',
  'North-west': '北西',
  'Calm wind': 'ほぼ無風',
  'Wind unavailable': '風のデータなし',
  'Departure must be within the last 90 days.':
    '出発時刻は過去90日以内にしてください。',
  'No alert': '警告なし',
  Rain: '雨',
  'Weather along the route': 'ルート沿いの天気',
  'Loading weather…': '天気を読み込み中…',
  'Weather data license: CC BY 4.0': '天気データのライセンス：CC BY 4.0',
  'Try again': 'もう一度試す',
  'Updating weather…': '天気を更新中…',
  'Passage times exceed the fetched interval.':
    '通過時刻が取得した期間を超えています。',
  'Weather data by Open-Meteo': '天気データ：Open-Meteo',
  'Passage times and risk summaries calculated by Nautavo.':
    '通過時刻とリスクの要約はNautavoが計算しています。',
  'Automatic departure': '出発時刻を自動設定',
  'Choose departure': '出発時刻を選ぶ',
  'Choose a departure to see the weather along the route.':
    '出発時刻を選ぶと、ルート沿いの天気が表示されます。',
  'Choose a departure date and time.': '出発の日付と時刻を選んでください。',
  'Departure and arrival, including the weather margin, must fit within the 16-day forecast.':
    '出発と到着は、天気の余裕時間を含めて16日間の予報に収まる必要があります。',
  'Calculate or import a route first.':
    '先にルートを計算するか、インポートしてください。',
  'Weather service returned an invalid response.':
    '天気サービスから無効な応答が返されました。',
  'Weather usage limit reached.': '天気の利用上限に達しました。',
  'Elevation usage limit reached.': '標高の利用上限に達しました。',
  'Weather unavailable. Try again.':
    '天気を利用できません。もう一度お試しください。',
  'Weather request timed out. Try again.':
    '天気の取得がタイムアウトしました。もう一度お試しください。',
  'Weather network error. Check your connection and try again.':
    '天気の取得中にネットワークエラーが発生しました。接続を確認して、もう一度お試しください。',
  Thunderstorm: '雷雨',
  'Heavy rain': '大雨',
  'Rain risk': '雨のおそれ',
  'Light rain likely': '小雨の可能性が高い',
  'Fog / low visibility': '霧・視界不良',
  'Strong wind gusts': '突風',
  'Cold / possible ice': '寒さ・凍結のおそれ',
  'Extreme heat': '猛暑',
  'Some weather data unavailable': '一部の天気データがありません',
  'Clear sky': '快晴',
  'Mainly clear': 'おおむね晴れ',
  'Partly cloudy': '一部曇り',
  Overcast: '曇り',
  Fog: '霧',
  'Freezing fog': '着氷性の霧',
  'Light drizzle': '弱い霧雨',
  'Moderate drizzle': '霧雨',
  'Dense drizzle': '強い霧雨',
  'Freezing drizzle': '着氷性の霧雨',
  'Light rain': '弱い雨',
  'Moderate rain': '雨',
  'Freezing rain': '着氷性の雨',
  'Light snow': '弱い雪',
  'Moderate snow': '雪',
  'Heavy snow': '大雪',
  'Snow grains': '霧雪',
  'Rain showers': 'にわか雨',
  'Heavy rain showers': '激しいにわか雨',
  'Snow showers': 'にわか雪',
  'Thunderstorm with hail': 'ひょうを伴う雷雨',
  'Weather unavailable': '天気を利用できません',
  'Layers and analyses': 'レイヤーと分析',
  'Base map': 'ベースマップ',
  Itinerary: '道順',
  Language: '言語',
  Route: 'ルート',
  'Or start from': 'または、ここから始める',
  'Import a file': 'ファイルをインポート',
  'Mark the exact spot': '正確な位置を指定',
  'Move the map to mark the exact spot': '地図を動かして正確な位置を指定',
  'Address, place or coordinates': '住所、場所、座標',
  'Address or place': '住所または場所',
  'Results near the map': '地図周辺の結果',
  'Results near you or the map': '現在地または地図周辺の結果',
  'Other regions': 'ほかの地域',
  Results: '検索結果',
  Coordinates: '座標',
  'Search in another region': '別の地域で検索',
  'Number not found': '番地が見つかりません',
  Back: '戻る',
  'You are offline. The search needs a connection.':
    'オフラインです。検索には接続が必要です。',
  'The search is busy. Wait a moment and try again.':
    '検索が混み合っています。少し待ってからもう一度お試しください。',
  'Place the start with the crosshair': '十字マークで出発地を指定',
  'Plan a route': 'ルートを計画',
  'GPX, FIT or TCX': 'GPX、FIT、TCX',
  Standard: '標準',
  Topographic: '地形図',
  Satellite: '衛星写真',
  'Share GPX': 'GPXを共有',
  'Map point': '地図上の地点',
  'Suggestions unavailable. Press Enter to search addresses.':
    '候補を表示できません。Enterキーを押すと住所を検索します。',
  'No suggestions found. Press Enter to search addresses.':
    '候補が見つかりません。Enterキーを押すと住所を検索します。',
  'The route already has 50 points.': 'ルートにはすでに50地点あります。',
  'Route panel': 'ルートパネル',
  'Map credits': '地図のクレジット',
  '© OpenStreetMap contributors': '© OpenStreetMap contributors',
  Close: '閉じる',
  'Open near me': '現在地の近くで開く',
  'Use my location': '現在地を使う',
  'Full screen': '全画面',
  'Location requires HTTPS. Open the secure site or choose a point on the map.':
    '位置情報にはHTTPSが必要です。安全なサイトを開くか、地図上の地点を選んでください。',
  'This browser does not support location. Choose a point on the map.':
    'このブラウザは位置情報に対応していません。地図上の地点を選んでください。',
  'Finding your location…': '現在地を取得中…',
  'Location permission denied. Allow location in your browser site settings, then try again. You can still plan routes without GPS.':
    '位置情報が許可されていません。ブラウザのサイト設定で位置情報を許可してから、もう一度お試しください。GPSがなくてもルートは計画できます。',
  'Location timed out. Move to an open area and try again, or choose a point on the map.':
    '位置情報の取得がタイムアウトしました。開けた場所に移動してもう一度試すか、地図上の地点を選んでください。',
  'Location unavailable. Check your device location settings or choose a point on the map.':
    '位置情報を利用できません。端末の位置情報の設定を確認するか、地図上の地点を選んでください。',
  Help: 'ヘルプ',
  'Terms of use': '利用規約',
  'Save route': '保存',
  Export: 'エクスポート',
  Ascent: '獲得標高',
  Show: '表示',
  'Show ascent': '獲得標高を表示',
  'No departure': '出発時刻なし',
  'Main roads': '幹線道路',
  'Avoid unpaved': '未舗装を避ける',
  'Avoid unpaved roads': '未舗装路を避ける',
  'This route may use unpaved roads.':
    'このルートは未舗装路を通る可能性があります。',
  'This route uses a ferry.': 'このルートはフェリーを利用します。',
  'Take the ferry': 'フェリーに乗る',
  'Allow unpaved roads': '未舗装路を許可',
  'Longer than the daylight at this speed.':
    'この速度では、明るい時間内に終わりません。',
  // Services in Settings (#51), only in a development build.
  Services: 'サービス',
  Routes: 'ルート',
  Search: '検索',
  Failed: '失敗',
  Refused: '拒否',
  'Route too long': 'ルートが長すぎます',
  'No road near a point': '地点の近くに道路がありません',
  'No route between the points': '地点の間にルートがありません',
  Limit: '上限',
  Offline: 'オフライン',
  'Not used': '未使用',
  Fallback: '予備',
  map: '地図',
  relief: '起伏',
  satellite: '衛星写真',
  'up to 1 per second': '1秒に1回まで',
  'moderate use': '適度な利用',
  'no limit': '上限なし',
  'no published limit': '公開された上限なし',
  '1 request': '1件のリクエスト',
  Minute: '分',
  Hour: '時間',
  'Coordinates for weather and elevation on this page, as Open-Meteo counts them; the app stops just below its free limits.':
    'このページの天気と標高に使った座標の数です（Open-Meteoの数え方）。アプリは無料枠の上限の手前で止まります。',
  to: '→',
  'Name the route to save it.': 'ルートに名前を付けて保存します。',
  'Route file': 'ルートファイル',
  'File format': 'ファイル形式',
  'For any app or device': 'あらゆるアプリや端末向け',
  'Announces the turns on GPS devices': 'GPS端末で右左折を案内',
  'For Garmin, Wahoo and similar devices': 'Garmin、Wahooなどの端末向け',
  Send: '送信',
  'Recalculated when opened': '開いたときに再計算されます',
  'Update saved route': '更新',
  'Saved routes': '保存済みルート',
  'No saved routes': '保存済みルートはありません',
  'Save a route to find and open it again here.':
    'ルートを保存すると、ここから見つけて開き直せます。',
  Open: '開く',
  'Download GPX': 'GPXをダウンロード',
  Delete: '削除',
  'Save backup': 'バックアップを保存',
  'Import backup': 'バックアップをインポート',
  // The optional account (src/app/account/).
  'My account': 'アカウント',
  'Sent to': '送信先',
  'Edit email': 'メールアドレスを変更',
  Next: '次へ',
  'Type DELETE to confirm': '確認のため「削除」と入力してください',
  DELETE: '削除',
  Email: 'メールアドレス',
  'Send code': 'コードを送信',
  'Wait for the check…': '確認をお待ちください…',
  'Enter the code we sent to your email':
    'メールで届いたコードを入力してください',
  'Confirm code': 'コードを確認',
  'Check the code and type it again.':
    'コードを確かめて、もう一度入力してください。',
  'Could not check the code. Check your connection and type it again.':
    'コードを確認できませんでした。接続を確認して、もう一度入力してください。',
  'Too many attempts. Try again later.':
    '試行回数が多すぎます。しばらくしてからもう一度お試しください。',
  'Too many codes were requested. Try again later.':
    'コードの送信回数が多すぎます。しばらくしてからもう一度お試しください。',
  'By signing in you accept the':
    'ログインすると、次の内容に同意したことになります：',
  Terms: '利用規約',
  'and the': 'と',
  'Privacy notice': 'プライバシーポリシー',
  'Sign in': 'ログイン',
  'New code': '新しいコード',
  'A code was sent to this email less than a minute ago.':
    'このメールアドレスにコードを送信してから、まだ1分たっていません。',
  'Code sent.': 'コードを送信しました。',
  'Download my account data': 'アカウントデータをダウンロード',
  'Keep a copy before deleting': '削除する前に控えを残せます',
  'Sign out': 'ログアウト',
  'Routes stay on this device': 'ルートはこの端末に残ります',
  'Sync now': '今すぐ同期',
  'Needs a connection': '接続が必要です',
  'Did not finish. Try again.': '完了しませんでした。もう一度お試しください。',
  'Too many requests. Try later.':
    'リクエストが多すぎます。しばらくしてからお試しください。',
  'Sync active in another tab': '別のタブで同期中です',
  'Another tab was syncing': '別のタブが同期していました',
  'Some changes not synced': '一部の変更が同期されていません',
  'Account space': 'アカウントの容量',
  'Not known yet': 'まだ不明です',
  'Delete account': 'アカウントを削除',
  'Delete account?': 'アカウントを削除しますか？',
  'Deletion is permanent. Before you continue, check what changes.':
    '削除すると元に戻せません。続ける前に、何が変わるかを確認してください。',
  'On the account': 'アカウント上',
  'The account and its synced routes and favorites will be deleted.':
    'アカウントと、同期されたルートとお気に入りが削除されます。',
  'On this device': 'この端末上',
  'The copies already saved in this browser stay.':
    'このブラウザに保存済みのコピーは残ります。',
  "Ask for a one-time code to confirm that you have access to the account's email.":
    'アカウントのメールを受け取れることを確認するため、1回限りのコードを送信します。',
  'Account email': 'アカウントのメールアドレス',
  '6-digit code': '6桁のコード',
  'Send a new code': '新しいコードを送信',
  'Checking the code…': 'コードを確認中…',
  'Deletion is permanent. It erases the account and its synced routes and favorites.':
    '削除すると元に戻せません。アカウントと、同期されたルートとお気に入りが消去されます。',
  'The confirmation expired. Ask for a new code.':
    '確認の有効期限が切れました。新しいコードをリクエストしてください。',
  'Account deleted': 'アカウントを削除しました',
  'Your session has ended. The routes and favorites already in this browser are still in Saved.':
    'セッションが終了しました。このブラウザにあるルートとお気に入りは、「保存済み」に残っています。',
  'Go to Saved': '「保存済み」へ',
  Privacy: 'プライバシー',
  'Could not confirm whether the account was deleted.':
    'アカウントが削除されたかどうか確認できませんでした。',
  'Syncing…': '同期中…',
  '1 item could not be read here and is in the file as stored.':
    '1件の項目をここで読み取れませんでした。ファイルには保存時のまま入っています。',
  '1 item only on this device': 'この端末だけにある項目：1件',
  'To keep a copy, go to Settings and tap Save backup.':
    '控えを残すには、「設定」で「バックアップを保存」をタップしてください。',
  'Over the size limit for a route': 'ルートのサイズ上限を超えています',
  'Over the size limit for a place': '場所のサイズ上限を超えています',
  'No room on the account': 'アカウントに空きがありません',
  'The server has no room for now': '現在、サーバーに空きがありません',
  'The account has reached its item limit':
    'アカウントの項目数が上限に達しました',
  'Not everything synced': '一部が同期されていません',
  'The account has an earlier version.':
    'アカウントには以前のバージョンがあります。',
  'This route is only on this device.': 'このルートはこの端末だけにあります。',
  'Could not confirm whether the account has a copy of this route.':
    'アカウントにこのルートのコピーがあるかどうか確認できませんでした。',
  'No room to sync the changes': '変更を同期する空きがありません',
  'Not synced yet': 'まだ同期されていません',
  '1 route only on this device': 'この端末だけにあるルート：1件',
  '1 place only on this device': 'この端末だけにある場所：1件',
  '1 route on the account could not be read':
    'アカウントの読み取れないルート：1件',
  '1 place on the account could not be read':
    'アカウントの読み取れない場所：1件',
  '1 item on the account could not be read':
    'アカウントの読み取れない項目：1件',
  "We'll try again when you reopen the app.":
    '次にアプリを開いたときに、もう一度試します。',
  'See routes': 'ルートを見る',
  'See places': '場所を見る',
  'See items': '項目を見る',
  Hide: '隠す',
  'The account refused it': 'アカウントに拒否されました',
  'Sending code…': 'コードを送信中…',
  'Signing in…': 'ログイン中…',
  'Exporting…': 'エクスポート中…',
  'Deleting the account…': 'アカウントを削除中…',
  'Enter a valid email address.': '有効なメールアドレスを入力してください。',
  'Enter the 6-digit code.': '6桁のコードを入力してください。',
  'Your session ended. Sign in again.':
    'セッションが終了しました。もう一度ログインしてください。',
  'Signed out. Your routes stay on this device.':
    'ログアウトしました。ルートはこの端末に残ります。',
  'Wrong code. Check it and try again.':
    'コードが違います。確かめて、もう一度お試しください。',
  'This code has expired. Ask for a new one.':
    'このコードは有効期限が切れています。新しいコードをリクエストしてください。',
  'Too many tries. Ask for a new code.':
    '試行回数が多すぎます。新しいコードをリクエストしてください。',
  'The check did not pass. Try again.':
    '確認を通過できませんでした。もう一度お試しください。',
  'The code could not be sent. Try again later.':
    'コードを送信できませんでした。しばらくしてからもう一度お試しください。',
  'Something went wrong. Try again.':
    '問題が発生しました。もう一度お試しください。',
  'Saved route opened.': '保存済みルートを開きました。',
  'Saved route deleted.': '保存済みルートを削除しました。',
  'Could not access saved routes.':
    '保存済みルートにアクセスできませんでした。',
  'Local route storage is unavailable in this browser.':
    'このブラウザではルートの保存領域を利用できません。',
  'Route saved on this device.': 'ルートをこの端末に保存しました。',
  'Could not save locally. Download the GPX to keep it.':
    '端末に保存できませんでした。残すにはGPXをダウンロードしてください。',
  'Choose a backup smaller than 50 MB.':
    '50 MB未満のバックアップを選んでください。',
  'Could not import this route backup.':
    'このルートのバックアップをインポートできませんでした。',
  'Route name': 'ルート名',
  'Average speed': '平均速度',
  General: '全般',
  'Move points': '地点の動かし方',
  Magnifier: '拡大鏡',
  Crosshair: '十字マーク',
  Cancel: 'キャンセル',
  'Drag or use the arrow keys to reorder': 'ドラッグまたは矢印キーで並べ替え',
  Confirm: '決定',
  Outbound: '往路',
  Return: '復路',
  Kilometers: 'キロメートル',
  Miles: 'マイル',
  'Calculate route': 'ルートを計算',
  Undo: '元に戻す',
  'Change undone.': '変更を元に戻しました。',
  Redo: 'やり直す',
  'More map tools': 'その他の地図ツール',
  'Change redone.': '変更をやり直しました。',
  'Set on map': '地図で指定',
  'Set your start.': '出発地を指定してください。',
  'Set your destination.': '目的地を指定してください。',
  'Enter a place, or paste coordinates.':
    '場所を入力するか、座標を貼り付けてください。',
  'Enter a place or valid coordinates.':
    '場所または有効な座標を入力してください。',
  'Round trip added. Check stops on divided roads.':
    '復路を追加しました。上下線が分かれた道路では経由地を確認してください。',
  'Link not copied. Copy it from your address bar.':
    'リンクをコピーできませんでした。アドレスバーからコピーしてください。',
  'Return to start': '出発地に戻る',
  'Unnamed road': '名前のない道路',
  'Zoom in': '拡大',
  'Zoom out': '縮小',
  'Plan your route': 'ルートを計画しましょう',
  Points: '地点',
  'Add stop': '経由地を追加',
  Reverse: '逆順にする',
  'Starting point': '出発地点',
  'Choose on map': '地図で選ぶ',
  'My location': '現在地',
  'Add a stop': '経由地を追加',
  'Drag to add a stop': 'ドラッグして経由地を追加',
  'Add a stop here': 'ここに経由地を追加',
  'Remove start': '出発地を削除',
  'Remove stop': '経由地を削除',
  'Remove destination': '目的地を削除',
  'Move point': '地点を移動',
  'Drag here to remove': 'ここにドラッグして削除',
  'Release to remove': '指を離すと削除',
  'Prefer main roads': '幹線道路を優先',
  Settings: '設定',
  // The main navigation's areas (src/app/AppNav.tsx).
  Main: 'メイン',
  Plan: '計画',
  Saved: '保存済み',
  More: 'その他',
  'Loading…': '読み込み中…',
  // Opening a saved route over unsaved work (src/app/SavedArea.tsx).
  'Open another route?': '別のルートを開きますか？',
  'The route you are editing is not saved. Opening this one replaces it; Undo brings it back.':
    '編集中のルートは保存されていません。このルートを開くと置き換わりますが、「元に戻す」で取り戻せます。',
  'Open route': 'ルートを開く',
  Units: '単位',
  'Map and points': '地図と地点',
  'Fit route': 'ルート全体を表示',
  'Set your start and destination.': '出発地と目的地を指定してください。',
  'Updating…': '更新中…',
  'Calculating…': '計算中…',
  'Still waiting for the server…': 'サーバーの応答を待っています…',
  'Calculation cancelled.': '計算をキャンセルしました。',
  'Route ready.': 'ルートの準備ができました。',
  'Searching…': '検索中…',
  'Reading file…': 'ファイルを読み込み中…',
  'Choose a place.': '場所を選んでください。',
  'GPX download started.': 'GPXのダウンロードを開始しました。',
  'Download TCX with turns': '右左折付きのTCXをダウンロード',
  'Share TCX with turns': '右左折付きのTCXを共有',
  'TCX download started.': 'TCXのダウンロードを開始しました。',
  'Download FIT with turns': '右左折付きのFITをダウンロード',
  'Share FIT with turns': '右左折付きのFITを共有',
  'FIT download started.': 'FITのダウンロードを開始しました。',
  'Download started, without elevation.':
    '標高なしでダウンロードを開始しました。',
  'Not exported: the route changed meanwhile. Export it again.':
    'エクスポートしていません。途中でルートが変わりました。もう一度エクスポートしてください。',
  'Without elevation: open Elevation to include it.':
    '標高は含まれません。含めるには「標高」を開いてください。',
  'Course exported without turns: directions are not available now.':
    '右左折なしのコースをエクスポートしました。現在、道順を利用できません。',
  'Link copied.': 'リンクをコピーしました。',
  'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.':
    'リンクをコピーしました。開くとルートが再計算されるため、インポートしたトラックと異なる場合があります。正確なトラックを渡すにはGPXを共有してください。',
  '1 point far from the track was not imported.':
    'トラックから遠い1地点はインポートされませんでした。',
  '1 point past the 50-point limit was not imported.':
    '上限の50地点を超えた1地点はインポートされませんでした。',
  'Track aligned to the roads.': 'トラックを道路に合わせました。',
  'Keep the recorded track': '記録したトラックのままにする',
  'Recorded track restored.': '記録したトラックに戻しました。',
  'This route cannot be followed exactly in 1 place:':
    'このルートには、正確にたどれない場所が1か所あります：',
  'The route could not be calculated along the imported track now. The imported track is kept.':
    '現在、インポートしたトラックに沿ってルートを計算できません。インポートしたトラックはそのまま残ります。',
  'Route calculated along the imported track.':
    'インポートしたトラックに沿ってルートを計算しました。',
  'Route imported. Edits recalculate only the changed sections.':
    'ルートをインポートしました。編集すると、変更した区間だけが再計算されます。',
  'Finding directions…': '道順を検索中…',
  'Directions not added: the road has changed. Calculate route to update it.':
    '道順を追加できませんでした。道路が変わっています。更新するには「ルートを計算」をタップしてください。',
  'Directions unavailable for this track.':
    'このトラックでは道順を利用できません。',
  'Directions unavailable. Try again later.':
    '道順を利用できません。しばらくしてからもう一度お試しください。',
  'Highlighted roads are local sections to review.':
    '強調表示された道路は、確認が必要な生活道路の区間です。',
  'Import GPX, FIT or TCX': 'GPX・FIT・TCXをインポート',
  'Route points': 'ルートの地点',
  'Round trip': '往復',
  'Trip options': '移動オプション',
  'More actions': 'その他の操作',
  'Route summary': 'ルートの概要',
  'Route details': 'ルートの詳細',
  "What's new": '新着情報',
  Import: 'インポート',
  'Copy route link': 'ルートのリンクをコピー',
  'Copy link': 'リンクをコピー',
  'My road trip': 'マイルート',
  'Interactive map': '操作できる地図',
  'This route link is invalid. Start a new route below.':
    'このルートのリンクは無効です。下で新しいルートを始めてください。',
  'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).':
    '座標が無効です。緯度、経度の順に入力してください（例：-22.90, -43.18）。',
  'Could not calculate the route right now. Check the points or try again.':
    '現在、ルートを計算できません。地点を確認するか、もう一度お試しください。',
  'The server did not answer correctly.':
    'サーバーから正しい応答がありませんでした。',
  'Routing server unavailable. Please try again.':
    'ルートサーバーを利用できません。もう一度お試しください。',
  'A round trip would exceed the 50-point limit.':
    '往復にすると、上限の50地点を超えます。',
  'No address found. Try a nearby street, city, or coordinates.':
    '住所が見つかりません。近くの通り、市区町村、または座標をお試しください。',
  'Search returned invalid coordinates.': '検索から無効な座標が返されました。',
  'Address search unavailable. Try again later or paste coordinates.':
    '住所検索を利用できません。しばらくしてからもう一度試すか、座標を貼り付けてください。',
  'Choose a GPX smaller than 10 MB.': '10 MB未満のGPXを選んでください。',
  'Choose a file smaller than 10 MB.': '10 MB未満のファイルを選んでください。',
  'This file is not a valid GPX, TCX or FIT file.':
    'このファイルは有効なGPX、TCX、FITファイルではありません。',
  'No track or route geometry found in this TCX.':
    'このTCXにはトラックもルートもありません。',
  'No track or route geometry found in this FIT.':
    'このFITにはトラックもルートもありません。',
  'The TCX contains invalid coordinates.': 'このTCXには無効な座標があります。',
  'This ZIP has no GPX, TCX or FIT file.':
    'このZIPにはGPX、TCX、FITファイルがありません。',
  'This file is not a valid FIT.': 'このファイルは有効なFITではありません。',
  'This FIT file is truncated.': 'このFITファイルは途中で切れています。',
  'This FIT file is damaged (checksum mismatch).':
    'このFITファイルは破損しています（チェックサムが一致しません）。',
  'This file has too many track points.':
    'このファイルはトラックの点が多すぎます。',
  'Invalid route link. Your current route has been kept.':
    'ルートのリンクが無効です。現在のルートはそのまま残しました。',
  'This file is not a valid GPX.': 'このファイルは有効なGPXではありません。',
  'No track or route geometry found in this GPX.':
    'このGPXにはトラックもルートもありません。',
  'GPX point without coordinates.': '座標のないGPXの点があります。',
  'The GPX contains invalid coordinates.': 'このGPXには無効な座標があります。',
  'OSRM returned an invalid route.': 'OSRMから無効なルートが返されました。',
  'Valhalla returned an invalid route.':
    'Valhallaから無効なルートが返されました。',
  'No driving route connects these points.':
    'これらの地点を結ぶ車のルートがありません。',
  'Use an HTTP(S) server URL without credentials, query or hash.':
    '認証情報、クエリ、ハッシュを含まないHTTP(S)のサーバーURLを使ってください。',
  'Use HTTPS for a server accessed from this site.':
    'このサイトからアクセスするサーバーにはHTTPSを使ってください。',
  'This route link is invalid or too large.':
    'このルートのリンクは無効か、大きすぎます。',
  'This route link contains invalid points or options.':
    'このルートのリンクには無効な地点またはオプションがあります。',
  'No valid route geometry to export.':
    'エクスポートできる有効なルートがありません。',
  'Name your route before saving.':
    '保存する前に、ルートに名前を付けてください。',
  'Valhalla could not find a route.':
    'Valhallaでルートが見つかりませんでした。',
  'The search server returned an invalid response.':
    '検索サーバーから無効な応答が返されました。',
  'Distance and average speed must be valid positive numbers.':
    '距離と平均速度には、有効な正の数を入力してください。',
  'Imported route': 'インポートしたルート',
  Depart: '出発',
  Arrive: '到着',
  'U-turn': 'Uターン',
  'Sharp right': '大きく右折',
  'Turn right': '右折',
  'Slight right': '斜め右方向',
  Straight: '直進',
  Left: '左折',
  Right: '右折',
  'Slight left': '斜め左方向',
  'Turn left': '左折',
  'Sharp left': '大きく左折',
  Continue: '道なりに進む',
  Roundabout: '環状交差点',
  'Leave roundabout': '環状交差点を出る',
  Ramp: 'ランプ',
  'Ramp left': '左のランプ',
  'Ramp right': '右のランプ',
  Exit: '出口',
  'Exit left': '左の出口',
  'Exit right': '右の出口',
  'Keep left': '左方向に進む',
  'Keep right': '右方向に進む',
  'Keep straight': 'そのまま直進',
  Merge: '合流',
  'Merge left': '左に合流',
  'Merge right': '右に合流',
  'Lock editing': '編集をロック',
  'Unlock editing': '編集のロックを解除',
  'Route locked. Map, export and sharing still work.':
    'ルートをロックしました。地図、エクスポート、共有は引き続き使えます。',
  'Route locked. Unlock editing to change it.':
    'ルートはロックされています。変更するには編集のロックを解除してください。',
  'Editing unlocked.': '編集のロックを解除しました。',
  Daylight: '明るさ',
  'Route coloring': 'ルートの色分け',
  Elevation: '標高',
  'No significant climbs on this route.':
    'このルートに目立った上り坂はありません。',
  max: '最大',
  Hardest: '最もきつい',
  'Check: tunnel or bridge?': '要確認：トンネルか橋の可能性',
  'Loading elevation…': '標高を読み込み中…',
  'Grade loaded.': '勾配を読み込みました。',
  'Surface loaded.': '路面を読み込みました。',
  'Crossings loaded.': '橋・トンネル等を読み込みました。',
  'Shoulder loaded.': '路肩を読み込みました。',
  'Attention loaded.': '「注意」を読み込みました。',
  'Elevation unavailable.': '標高を利用できません。',
  'Elevation unavailable. Try again.':
    '標高を利用できません。もう一度お試しください。',
  'Elevation service returned an invalid response.':
    '標高サービスから無効な応答が返されました。',
  'No elevation data for this route.': 'このルートの標高データはありません。',
  'Elevation estimated from terrain.': '地形から推定した標高です。',
  'Recorded in the imported file.':
    'インポートしたファイルに記録された標高です。',
  'Elevation here': 'ここの標高',
  Surface: '路面',
  'Valhalla returned an invalid response.':
    'Valhallaから無効な応答が返されました。',
  'Loading surface…': '路面を読み込み中…',
  'Surface unavailable.': '路面を利用できません。',
  'Road data usage limit reached. Try again later.':
    '道路データの利用上限に達しました。しばらくしてからもう一度お試しください。',
  Paved: '舗装',
  Unpaved: '未舗装',
  Unknown: '不明',
  'No elevation data here.': 'ここには標高データがありません。',
  'Elevation data: Copernicus DEM GLO-90 via Open-Meteo':
    '標高データ：Copernicus DEM GLO-90（Open-Meteo経由）',
  'Route marks': 'ルート上の表示',
  'Direction arrows': '進行方向の矢印',
  'Weather on the map': '地図上の天気',
  Grade: '勾配',
  'Steep descent (8%+)': '急な下り（8%以上）',
  'Descent (3–8%)': '下り（3–8%）',
  'Flat (under 3%)': '平坦（3%未満）',
  'Climb (3–8%)': '上り（3–8%）',
  'Steep climb (8%+)': '急な上り（8%以上）',
  None: 'なし',
  Day: '日中',
  Twilight: '薄明',
  Dark: '暗い時間',
  'Choose a departure date': '出発日を選ぶ',
  'Simulate route': 'ルートをシミュレーション',
  Simulate: 'シミュレーション',
  'See how the route will go, without using your location.':
    '現在地を使わずに、ルートの進み方を確認できます。',
  Play: '再生',
  Pause: '一時停止',
  'Playback speed': '再生速度',
  'Position along the route': 'ルート上の位置',
  'Very high UV': '非常に強いUV',
  'Extreme UV': '極端に強いUV',
  Departure: '出発時刻',
  Sunrise: '日の出',
  Sunset: '日の入り',
  Distance: '距離',
  Time: '時間',
  Arrival: '到着',
  Start: '出発地',
  Destination: '目的地',
  Via: '経由地',
  // Recorded activities (#156).
  'Recorded activity': '記録したアクティビティ',
  // Share image (#45).
  'Route image': 'ルート画像',
  'For messages and social media': 'メッセージやSNS向け',
  'Share image': '画像を共有',
  'Preview of the image': '画像のプレビュー',
  Format: '形式',
  'Day and departure': '日付と出発時刻',
  'The departure and the expected arrival': '出発時刻と到着予定時刻',
  'Start and destination': '出発地と目的地',
  'Start and end': '開始と終了',
  'The meeting point and where the route ends': '集合場所とルートの終点',
  'Hide them to keep 500 m around each private':
    '隠すと、それぞれの周囲500 mが非公開になります',
  'Weather on the way': '途中の天気',
  'The forecast Weather shows for this departure':
    'この出発時刻について「天気」に表示される予報',
  'Open Weather with a departure to include it':
    '含めるには、出発時刻を指定して「天気」を開いてください',
  Climbs: '上り坂',
  'Time in each speed band and the top speed': '各速度帯の時間と最高速度',
  'Health data: average, highest and time in each band':
    '健康データ：平均、最高、各範囲の時間',
  'Average and time in each band': '平均と各範囲の時間',
  'From the elevation profile': '標高グラフから',
  'This route has no climbs to show':
    'このルートに表示できる上り坂はありません',
  'Open Elevation to include them': '含めるには「標高」を開いてください',
  'Message sent with it': '一緒に送るメッセージ',
  'This route is too large for the page address. Reloading the page may lose your changes.':
    'このルートは大きすぎて、ページのアドレスに入りません。再読み込みすると変更が失われることがあります。',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route or export a file.':
    'このルートは大きすぎて、ページのアドレスに入りません。再読み込みすると変更が失われることがあります。ルートを保存するか、ファイルをエクスポートしてください。',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route.':
    'このルートは大きすぎて、ページのアドレスに入りません。再読み込みすると変更が失われることがあります。ルートを保存してください。',
  'This route is too large for the page address. Reloading the page may lose your changes: export a file.':
    'このルートは大きすぎて、ページのアドレスに入りません。再読み込みすると変更が失われることがあります。ファイルをエクスポートしてください。',
  'Reloading may lose this route':
    '再読み込みするとルートが失われることがあります',
  'This route is too long for a link. Share the file instead.':
    'このルートはリンクにするには長すぎます。代わりにファイルを共有してください。',
  'Link not copied: route too long. Share the file instead.':
    'リンクをコピーできません。ルートが長すぎます。代わりにファイルを共有してください。',
  'Dismiss notification': '通知を閉じる',
  'The link opens the route with its start and destination.':
    'リンクを開くと、出発地と目的地を含むルートが表示されます。',
  'With its start and destination hidden, the route is too short to draw.':
    '出発地と目的地を隠すと、ルートが短すぎて描画できません。',
  'The image is made on this device. Only the map tiles of its view are loaded; nothing else is sent.':
    '画像はこの端末で作成されます。表示範囲の地図タイルだけを読み込み、ほかには何も送信しません。',
  Share: '共有',
  Download: 'ダウンロード',
  'Expected arrival': '到着予定',
  'On the way': '途中',
  Invitation: 'お誘い',
  'no rain expected': '雨の予報なし',
  'Avg. heart rate': '平均心拍数',
  'Avg. power': '平均パワー',
  'Avg. cadence': '平均ケイデンス',
  'Avg. temperature': '平均気温',
  'time in each band': '各範囲の時間',
  'Making the image…': '画像を作成中…',
  'The image could not be made.': '画像を作成できませんでした。',
  'Image download started.': '画像のダウンロードを開始しました。',
  'Image download started. Its map is missing or incomplete.':
    '画像のダウンロードを開始しました。地図がないか、不完全です。',
  'Image shared. Its map is missing or incomplete.':
    '画像を共有しました。地図がないか、不完全です。',
  'Moving time': '移動時間',
  'Heart rate': '心拍数',
  Cadence: 'ケイデンス',
  Power: 'パワー',
  Temperature: '気温',
  Climb: '上り',
  'Values shown': '表示する値',
  HR: '心拍',
  'L/R': '左/右',
  'Grd.': '勾配',
  'Power balance': 'パワーバランス',
  'Spd.': '速度',
  'Cad.': '回転',
  'Pwr.': '出力',
  'Alt.': '標高',
  Clock: '時刻',
  'Time of day': '時刻',
  Altitude: '標高',
  'Highest point': '最高地点',
  'Max. speed': '最高速度',
  'Max. HR': '最大心拍数',
  'Max. cadence': '最大ケイデンス',
  'Max. power': '最大パワー',
  Speed: '速度',
  Charts: 'グラフ',
  'Not recorded in this activity': 'このアクティビティには記録されていません',
  'Too little variation to color': '変化が小さいため色分けできません',
  'Use as route': 'ルートとして使う',
  'Close activity': 'アクティビティを閉じる',
  'Play activity': 'アクティビティを再生',
  'Times and sensor values are read on this device only and are not saved.':
    '時刻とセンサーの値はこの端末だけで読み取られ、保存されません。',
  'Activity opened. Its times and values stay on this device.':
    'アクティビティを開きました。時刻と値はこの端末だけで扱われます。',
  'Activity closed. The planned route is as you left it.':
    'アクティビティを閉じました。計画中のルートは元のままです。',
  // Print route (#25).
  'Print route': 'ルートを印刷',
  Booklet: '冊子',
  Pocket: 'ポケット判',
  Map: '地図',
  Gray: 'グレー',
  Line: '線',
  Color: 'カラー',
  'Turn by turn': '詳しい道順',
  'Directions are not available for this route':
    'このルートでは道順を利用できません',
  'Loads the directions, as the Itinerary does':
    '「道順」と同じように道順を読み込みます',
  'Drawing the maps…': '地図を描画中…',
  'Loading directions…': '道順を読み込み中…',
  'PDF made without turns: directions are not available now.':
    '右左折なしのPDFを作成しました。現在、道順を利用できません。',
  '1 sheet, 8 pages': '1枚、8ページ',
  descent: '下り',
  'Elevation profile': '標高グラフ',
  Point: '地点',
  Passage: '通過',
  Roads: '道路',
  'Times at the average speed of': '時刻の計算に使った平均速度：',
  'no stops': '休憩なし',
  Instruction: '案内',
  'The directions follow traffic rules.': '道順は交通ルールに従っています。',
  'The forecast changes: check it again before leaving.':
    '予報は変わります。出発前にもう一度確認してください。',
  Notes: 'メモ',
  Printed: '印刷日',
  'Making the PDF…': 'PDFを作成中…',
  // Crossings (#39).
  Crossings: '橋・トンネル等',
  Bridge: '橋',
  Tunnel: 'トンネル',
  Ferry: 'フェリー',
  Toll: '料金所',
  Gate: 'ゲート',
  Border: '国境',
  bridge: 'か所の橋',
  bridges: 'か所の橋',
  tunnel: 'か所のトンネル',
  tunnels: 'か所のトンネル',
  ferry: 'か所のフェリー',
  ferries: 'か所のフェリー',
  toll: 'か所の料金所',
  tolls: 'か所の料金所',
  gate: 'か所のゲート',
  gates: 'か所のゲート',
  border: 'か所の国境',
  borders: 'か所の国境',
  'Loading crossings…': '橋・トンネル等を読み込み中…',
  'Crossings unavailable.': '橋・トンネル等を利用できません。',
  'No connection. The crossings will load when the connection returns.':
    '接続がありません。接続が戻ると橋・トンネル等を読み込みます。',
  'No crossing mapped on this route.':
    'このルートの地図データに橋・トンネル等はありません。',
  Attention: '注意',
  'Steep grade (8%+)': '急勾配（8%以上）',
  'No surface data': '路面データなし',
  'Grades not checked: elevation unavailable.':
    '勾配は未確認です。標高を利用できません。',
  'Steep grades, unpaved roads and the dark': '急勾配、未舗装路、暗い時間',
  'No steep, unpaved or dark stretch on this route.':
    'このルートに急勾配、未舗装、暗い時間の区間はありません。',
  'No steep or unpaved stretch on this route.':
    'このルートに急勾配や未舗装の区間はありません。',
  Shoulder: '路肩',
  'With shoulder': '路肩あり',
  'Not mapped': 'データなし',
  'No shoulder mapped on this route.':
    'このルートの地図データに路肩はありません。',
  'Loading shoulders…': '路肩を読み込み中…',
  'Shoulders unavailable.': '路肩を利用できません。',
  'Shoulders are not available for a route this long.':
    'これほど長いルートでは路肩を利用できません。',
  'Surface is not available for a route this long.':
    'これほど長いルートでは路面を利用できません。',
  'Crossings are not available for a route this long.':
    'これほど長いルートでは橋・トンネル等を利用できません。',
  'No connection. The shoulders will load when the connection returns.':
    '接続がありません。接続が戻ると路肩を読み込みます。',
  'A booklet or pocket book, as a PDF': '冊子またはポケット判のPDF',
  'Open Elevation to include it': '含めるには「標高」を開いてください',
  'Scan to open the route': '読み取るとルートが開きます',
  sunset: '日の入り',
  'from North': '北から',
  'from North-east': '北東から',
  'from East': '東から',
  'from South-east': '南東から',
  'from South': '南から',
  'from South-west': '南西から',
  'from West': '西から',
  'from North-west': '北西から',
  'Both sides, folded in half.': '両面印刷して半分に折ります。',
  'Front only: fold, cut the middle, fold into a book.':
    '片面のみ：折って中央を切り、本の形に折ります。',
  'Arrows: where the wind blows, thicker when stronger.':
    '矢印：風の向かう方向。強いほど太くなります。',
  'The PDF could not be made.': 'PDFを作成できませんでした。',
  'PDF download started.': 'PDFのダウンロードを開始しました。',
  'PDF download started. A map in it is missing or incomplete.':
    'PDFのダウンロードを開始しました。地図の一部がないか、不完全です。',
  'PDF shared. A map in it is missing or incomplete.':
    'PDFを共有しました。地図の一部がないか、不完全です。',
  'more cards: print as Booklet': '件の天気カード：「冊子」で印刷してください',
  'more steps: print as Booklet': '件の案内：「冊子」で印刷してください',
  'more stretches: print as Booklet': '件の区間：「冊子」で印刷してください',
  Stretch: '区間',
  'Grades and surface not loaded.': '勾配と路面は読み込まれていません。',
  'Grades not loaded.': '勾配は読み込まれていません。',
  'Surface not loaded.': '路面は読み込まれていません。',
  'Tap Attention in the panel to include it':
    '含めるには、パネルの「注意」をタップしてください',
  'Surface, crossings and shoulders are printed once loaded on the map.':
    '路面、橋・トンネル等、路肩は、地図に読み込むと印刷されます。',
  Experimental: '試験的',
  'Auto (km)': '自動（km）',
  'Auto (mi)': '自動（mi）',
  'Auto (°C)': '自動（°C）',
  'Auto (°F)': '自動（°F）',
  Celsius: '摂氏（°C）',
  Fahrenheit: '華氏（°F）',
};
const patterns: Words['patterns'] = [
  [/^Edit favorite: (.+)$/, (name) => `お気に入りを編集：${name}`],
  [/^Delete favorite: (.+)$/, (name) => `お気に入りを削除：${name}`],
  // The favorites an Undo brings back, and those it could not.
  [
    /^(?:Favorite|(\d+) favorites) deleted\.( Another could not be deleted\.)?$/,
    (n, failed) =>
      `${n ? `お気に入りを${n}件削除しました` : 'お気に入りを削除しました'}。${failed ? '別の1件は削除できませんでした。' : ''}`,
  ],
  [
    /^(?=.)(?:(\d+) favorites? restored\.)?(?: ?Could not restore, name in use: (.+?)\.)?(?: ?Could not restore, storage failed: (.+)\.)?$/,
    (n, taken, failed) =>
      [
        n && `お気に入りを${n}件元に戻しました。`,
        taken &&
          `元に戻せません。名前が使用中です：${taken.replaceAll(', ', '、')}。`,
        failed &&
          `元に戻せません。保存に失敗しました：${failed.replaceAll(', ', '、')}。`,
      ]
        .filter(Boolean)
        .join(''),
  ],
  [
    /^Imported (1 route|\d+ routes)(?: and (1 favorite|\d+ favorites))?\. Existing names were kept\.( Newer changes on your account, deletions included, prevail\.)?$/,
    (routes, favorites, account) => {
      const n = (text: string) => text.split(' ')[0];
      return `ルート${n(routes)}件${favorites ? `とお気に入り${n(favorites)}件` : ''}をインポートしました。既存の名前はそのまま残しました。${account ? 'アカウントの新しい変更（削除を含む）が優先されます。' : ''}`;
    },
  ],
  [/^Stop (\d+)$/, (n) => `経由地${n}`],
  // The share image's weather line (#45).
  [/^rain possible around (.+)$/, (time) => `${time}頃に雨の可能性`],
  // The wind's strength and relation to the route (`windText`).
  [
    /^(Light|Moderate|Strong|Very strong)(?: to (moderate|strong|very strong))? (headwind|tailwind|crosswind|wind)(, direction unavailable)?$/,
    (low, high, wind, unavailable) => {
      const strength: Record<string, string> = {
        light: '弱い',
        moderate: '中程度の',
        strong: '強い',
        'very strong': '非常に強い',
      };
      const kind: Record<string, string> = {
        headwind: '向かい風',
        tailwind: '追い風',
        crosswind: '横風',
        wind: '風',
      };
      return `${high ? `${strength[low.toLowerCase()].replace(/の$/, '')}～${strength[high]}` : strength[low.toLowerCase()]}${kind[wind]}${unavailable ? '（風向は不明）' : ''}`;
    },
  ],
  [/^headwind around (.+)$/, (time) => `${time}頃に向かい風`],
  // The sign at a maneuver (#135): its first destination and exit number.
  [/^toward (.+)$/, (place) => `${place}方面`],
  [/^Exit ([0-9][0-9A-Za-z-]*)$/, (n) => `出口${n}`],
  // Spoken directions (`src/navigation-voice.ts`): distance words and the
  // maneuver's own translation, as a polite sentence.
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you will arrive\.$/,
    (d) => `${spokenDistance(d)}先、目的地に到着します。`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you reach (.+)\.$/,
    (d, stop) =>
      `${spokenDistance(d)}先、${stop === 'Return to start' ? '出発地に戻ります' : `${translate(stop, 'ja-JP')}に到着します`}。`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), (.+?)(?: onto (.+))?\.$/,
    (d, instruction, road) =>
      `${spokenDistance(d)}先、${spokenInstruction(instruction, road)}。`,
  ],
  [
    /^(.+?)(?: onto (.+))? now\.$/,
    (instruction, road) => `ここで、${spokenInstruction(instruction, road)}。`,
  ],
  [
    /^Contains modified Copernicus Sentinel data (2016 & 2017|2025)$/,
    (year) =>
      `${year.replace(' & ', '年・')}年の改変されたCopernicus Sentinelデータを含みます`,
  ],
  [/^Open saved route: (.*?)$/, (n) => `保存済みルートを開く：${n}`],
  [/^Delete saved route: (.*?)$/, (n) => `保存済みルートを削除：${n}`],

  [
    // Numbers and units are joined by a no-break space (`withUnit`): \s.
    /^(.*?)\s(km\/h|mph), no stops$/,
    (n, u) => `${n}\u00a0${u}、休憩なし`,
  ],
  [/^Location of point (\d+)$/, (n) => `地点${n}の場所`],
  [/^Clear location of point (\d+)$/, (n) => `地点${n}の場所を消去`],
  [/^Results for point (\d+)$/, (n) => `地点${n}の検索結果`],
  [/^Search of point (\d+)$/, (n) => `地点${n}の検索`],
  [
    /^Set (the start|the destination|stop (\d+)) on the map$/,
    (p, n) =>
      `地図で${n ? `経由地${n}` : p === 'the start' ? '出発地' : '目的地'}を指定`,
  ],

  [
    /^Avoiding unpaved roads adds (.+)\.$/,
    (distance) => `未舗装路を避けると${distance}長くなります。`,
  ],
  [/^(.+) in the dark$/, (distance) => `${distance}は暗い時間`],
  [
    /^(Steep|Unpaved) (in|for) ([\d.,].*)$/,
    (kind, when, distance) =>
      `${when === 'in' ? `${distance}先、` : `この先${distance}、`}${kind === 'Steep' ? '急勾配' : '未舗装'}`,
  ],
  [/^(\d+) steep grades?$/, (n) => `急勾配${n}か所`],
  [/^([\d.,].*) unpaved$/, (distance) => `未舗装${distance}`],
  [
    /^([\d.,].*) without surface data$/,
    (distance) => `路面データなし${distance}`,
  ],
  [/^([\d.,\s]+) requests$/, (n) => `${n}件のリクエスト`],
  [
    /^The last route came from (.+), the fallback\.$/,
    (router) => `前回のルートは、予備の${router}が計算しました。`,
  ],
  [
    /^The last route came from (.+)\.$/,
    (router) => `前回のルートは${router}が計算しました。`,
  ],
  [
    /^Shoulder: (.+) of the route \((.+)\); the rest not mapped\.$/,
    (share, length) =>
      `路肩：ルートの${share}（${length}）。残りはデータがありません。`,
  ],
  [
    /^Leave by (.+) to arrive before sunset\.$/,
    (time) => `${time}までに出発すると、日の入り前に到着します。`,
  ],
  [
    /^Daylight at the start from (.+)\.$/,
    (time) => `出発地は${time}から明るくなります。`,
  ],
  [
    /^UV (\d+(?:–\d+)?) · (Low|Moderate|High|Very high|Extreme)$/,
    (value, category) =>
      `UV ${value} · ${({ Low: '弱い', Moderate: '中程度', High: '強い', 'Very high': '非常に強い', Extreme: '極端に強い' } as Record<string, string>)[category]}`,
  ],
  [/^(\S+\s(?:km|mi)) of (\S+\s(?:km|mi))$/, (done, all) => `${all}中${done}`],
  // Recorded activities (#156).
  [/^max\. (.+)$/, (value) => `最大${value}`],
  [
    /^avg\. (.+) · max\. (.+)$/,
    (average, max) => `平均${average} · 最大${max}`,
  ],
  [/^Under (.+)$/, (value) => `${value}未満`],
  [/^(.+) and over$/, (value) => `${value}以上`],
  [
    /^(\S+)\s(bpm|W), max\. (\S+)$/,
    (n, unit, max) => `${n}\u00a0${unit}、最大${max}`,
  ],
  [/^Stop of (\d+) min skipped$/, (n) => `${n}分の停止を省略`],
  [/^total (.+)$/, (value) => `合計${value}`],
  // Sunset and sunrise ahead while navigating, on screen and spoken.
  // A duration, as src/units.ts writes it.
  [/^(\d+)\u00a0min$/, (m) => `${m}分`],
  [/^(\d+)h (\d+)\u00a0min$/, (h, m) => `${h}時間${m}分`],
  [/^Sunset in (\d+) min$/, (n) => `日の入りまで${n}分`],
  [/^Sunrise in (\d+) min$/, (n) => `日の出まで${n}分`],
  [/^Sunset in (\d+) minutes?\.$/, (n) => `あと${n}分で日の入りです。`],
  [/^About (-?[\d.,\s]+\s(?:m|ft))$/, (value) => `約${value}`],
  [
    /^Min (.+) · Max (.+) · Avg (.+)$/,
    (min, max, avg) => `最低${min} · 最高${max} · 平均${avg}`,
  ],
  [
    /^(.+) · (.+) · Gain so far (.+) · Loss so far (.+)$/,
    (at, ele, up, down) =>
      `${at} · ${ele} · ここまでの上り${up} · ここまでの下り${down}`,
  ],
  [
    /^Elevation gain (.+) · Elevation loss (.+)$/,
    (up, down) => `獲得標高${up} · 下り${down}`,
  ],
  [/^Finding directions… (\d+)\/(\d+)$/, (a, b) => `道順を検索中… ${a}/${b}`],
  [
    /^(Weather|Elevation) usage limit reached\. Try again in (\d+)(s| min| h)\.$/,
    (kind, n, unit) =>
      `${kind === 'Weather' ? '天気' : '標高'}の利用上限に達しました。${wait(n, unit)}後にもう一度お試しください。`,
  ],
  [/^Recalculate in (\d+) s$/, (n) => `${n}秒後に再計算`],
  // The account's last sync and its request limits (src/app/account/).
  [/^Synced at (.+)$/, (time) => `${time}に同期しました`],
  [
    /^([\d.,\s]+|< 1) KB of ([\d.,\s]+) KB$/,
    (used, limit) => `${limit}\u00a0KB中${used}\u00a0KB`,
  ],
  [
    /^less than 1 KB of ([\d.,\s]+) KB$/,
    (limit) => `${limit}\u00a0KB中1\u00a0KB未満`,
  ],
  [
    /^(\d+) items could not be read here and are in the file as stored\.$/,
    (n) =>
      `${n}件の項目をここで読み取れませんでした。ファイルには保存時のまま入っています。`,
  ],
  [
    /^(\d+) items only on this device$/,
    (n) => `この端末だけにある項目：${n}件`,
  ],
  [
    /^(\d+) routes only on this device$/,
    (n) => `この端末だけにあるルート：${n}件`,
  ],
  [
    /^(\d+) places only on this device$/,
    (n) => `この端末だけにある場所：${n}件`,
  ],
  [
    /^(\d+) routes on the account could not be read$/,
    (n) => `アカウントの読み取れないルート：${n}件`,
  ],
  [
    /^(\d+) places on the account could not be read$/,
    (n) => `アカウントの読み取れない場所：${n}件`,
  ],
  [
    /^(\d+) items on the account could not be read$/,
    (n) => `アカウントの読み取れない項目：${n}件`,
  ],
  [/^Last checked at (.+)$/, (time) => `最終確認：${time}`],
  [
    /^Last checked on (.+) at (.+)$/,
    (date, time) => `最終確認：${date} ${time}`,
  ],
  [/^Sync warning: (.*?)$/, (n) => `同期の警告：${n}`],
  [/^Last synced at (.+)$/, (time) => `最終同期：${time}`],
  [
    /^Last synced on (.+) at (.+)$/,
    (date, time) => `最終同期：${date} ${time}`,
  ],
  [/^Synced on (.+) at (.+)$/, (date, time) => `${date} ${time}に同期しました`],
  // New code's countdown, and its notice, which ends with a period.
  [
    /^New code in (\d+)s(\.?)$/,
    (n, end) => `新しいコードまで${n}秒${end && '。'}`,
  ],
  [
    /^Too many codes were requested\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) =>
      `コードの送信回数が多すぎます。${wait(n, unit)}後にもう一度お試しください。`,
  ],
  [
    /^Too many attempts\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) =>
      `試行回数が多すぎます。${wait(n, unit)}後にもう一度お試しください。`,
  ],
  [/^Step (\d+) of (\d+)$/, (a, b) => `ステップ${a}/${b}`],
  [/^(\d) of (\d)$/, (a, b) => `${a}/${b}`],
  [
    /^We sent a code to (.+)\. It is valid for 10 minutes\.$/,
    (email) => `${email}にコードを送信しました。有効期間は10分です。`,
  ],
  [/^Climbs \((\d+)\)$/, (n) => `上り坂（${n}）`],
  [/^Roundabout, exit (\d+)$/, (n) => `環状交差点、${n}番目の出口`],
  [
    /^Weather sampled at (\d+) of (\d+) stops\.$/,
    (a, b) => `${b}か所の地点のうち${a}か所の天気です。`,
  ],
  [/^Point (\d+)$/, (n) => `地点${n}`],
  [
    /^Move the map to place point (\d+)$/,
    (n) => `地図を動かして地点${n}の位置を決めます`,
  ],
  [
    /^(\d+) more samples? here(, none worse)?$/,
    (n, none) => `ここにほか${n}件${none ? '（これより悪いものはなし）' : ''}`,
  ],
  [/^(\d+) of (\d+) with alerts$/, (a, b) => `${b}件中${a}件に警告`],
  [
    /^(\d+) points far from the track were not imported\.$/,
    (n) => `トラックから遠い${n}地点はインポートされませんでした。`,
  ],
  [
    /^(\d+) points past the 50-point limit were not imported\.$/,
    (n) => `上限の50地点を超えた${n}地点はインポートされませんでした。`,
  ],
  [
    /^(Route ready\. )?Off the road: (.*?)\.( The route uses the nearest road\.)?$/,
    (ready, p, nearest) =>
      `${ready ? 'ルートの準備ができました。' : ''}道路から離れています：${p
        .replaceAll('point ', '地点')
        .replace(/ \(([^)]*)\)/g, '（$1）')
        .replaceAll(
          ', ',
          '、',
        )}。${nearest ? 'ルートは最寄りの道路を使います。' : ''}`,
  ],
  [
    /^Route imported, without (\d+) points? of the file\. Edits recalculate only the changed sections\.$/,
    (n) =>
      `ファイルの${n}地点を除いて、ルートをインポートしました。編集すると、変更した区間だけが再計算されます。`,
  ],

  [/^1 local road section · (.+)$/, (d) => `生活道路1区間 · ${d}`],
  [
    /^This route cannot be followed exactly in (\d+) places:$/,
    (n) => `このルートには、正確にたどれない場所が${n}か所あります：`,
  ],
  [/^(\d+) local road sections · (.+)$/, (n, d) => `生活道路${n}区間 · ${d}`],
  [/^Itinerary \((\d+)\)$/, (n) => `道順（${n}）`],

  [/^(\d+) points$/, (n) => `${n}地点`],
  [/^(\d+) points at this place$/, (n) => `この場所に${n}地点`],
  [/^(\d+) points close together$/, (n) => `近くにある${n}地点`],
  [/^See the (\d+) points$/, (n) => `${n}地点を見る`],
  [/^(\d+) crossings here$/, (n) => `ここに${n}件`],
  [/^(\d+) instructions$/, (n) => `${n}件の案内`],
  [
    /^(\d+) stretch(?:es)?(; grades and surface once loaded)?$/,
    (n, partial) => `${n}区間${partial ? '（勾配と路面は読み込み後）' : ''}`,
  ],
  [
    /^(\d+) (?:sheet|sheets), (\d+) pages$/,
    (n, pages) => `${n}枚、${pages}ページ`,
  ],
  [/^at ([\d.,]+\s(?:km\/h|mph))$/, (speed) => `${speed}で走行`],
  [/^Set point (\d+)\.$/, (n) => `地点${n}を指定してください。`],
  [/^Stop · (.+)$/, (at) => `経由地 · ${at}`],
  [/^Select point (\d+)$/, (n) => `地点${n}を選択`],
  [/^Remove point (\d+)$/, (n) => `地点${n}を削除`],
  [/^Move point (\d+)$/, (n) => `地点${n}を移動`],
  [/^(\d+)\. (Start|Destination|Via)$/, (n, kind) => `${n}. ${ja[kind]}`],
];
/** How long to wait. */
const wait = (n: string, unit: string) =>
  `${n}${{ s: '秒', min: '分', h: '時間' }[unit.trim()] ?? unit}`;
/** A spoken distance: the unit word translated, next to its number. */
function spokenDistance(distance: string): string {
  const words: Record<string, string> = {
    meters: 'メートル',
    kilometers: 'キロメートル',
    feet: 'フィート',
    miles: 'マイル',
  };
  return distance.replace(/\s*([a-z]+)$/, (_, w: string) => words[w] ?? w);
}
/**
 * A maneuver instruction to be spoken: what the banner shortens, as a polite
 * sentence, with the road before it: "中央通りへ、右折します".
 */
function spokenInstruction(instruction: string, road?: string): string {
  const source = instruction.charAt(0).toUpperCase() + instruction.slice(1);
  const words = translate(source, 'ja-JP')
    .replace(/(右折|左折|直進|合流|Uターン)$/, '$1します')
    .replace(/(斜め[左右]方向|ランプ|出口|出口[0-9A-Za-z-]+)$/, '$1に進みます')
    .replace(/(進む|出る|乗る)$/, (verb) =>
      verb === '進む' ? '進みます' : verb === '出る' ? '出ます' : '乗ります',
    )
    .replace(/^環状交差点$/, '環状交差点に入ります')
    .replace(/^環状交差点、/, '環状交差点で');
  return road ? `${road}へ、${words}` : words;
}
export const dictionary: Words = { words: ja, patterns };
