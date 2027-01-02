import { translate, type Words } from '../../dictionary';

/**
 * The app in Korean, by its English source, with the title and the description
 * of every page, in the polite form (합니다, 하세요). Glossary (one term per
 * concept): 경로 is the route, 트랙 the track of a file, 코스 the TCX and FIT
 * course; 경로 안내 both the directions and the tab that lists them, 길 안내 the
 * navigation and 회전 the turns a device announces. 출발지 / 도착지 / 경유지 are
 * the points, which are 지점, and 출발 시간 the departure. 고도 is the elevation,
 * 상승 고도 its gain, 오르막 the climbs and 경사도 the grade; 노면 the surface,
 * 다리·터널 등 the Crossings coloring (bridges, tunnels, ferries), 갓길 the
 * shoulder, 주의 the Attention notice, 백업 the saved routes and favorites file.
 * What the app shows is quoted in the pages between ' and '.
 */
const ko: Record<string, string> = {
  // The titles and the descriptions of the pages (src/seo.ts).
  'Nautavo: Route Planner & GPX Export': 'Nautavo: 경로 플래너 및 GPX 내보내기',
  'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, then print, share or download GPX.':
    '실제 도로에서 경로를 계획하고 GPX, FIT, TCX를 가져오세요. 활동을 재생하고 날씨, 고도, 노면, 다리와 터널을 확인한 뒤 경로를 인쇄하거나 공유하고 GPX로 내려받을 수 있습니다.',
  'Nautavo: Route Planner': 'Nautavo: 경로 플래너',
  'Nautavo: Saved': 'Nautavo: 저장됨',
  'Nautavo: My account': 'Nautavo: 내 계정',
  'Nautavo: Settings': 'Nautavo: 설정',
  'Nautavo: Route Planning & GPX Help': 'Nautavo: 경로 계획 및 GPX 도움말',
  'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.':
    '경로를 계획하고 편집하는 방법, GPX, FIT, TCX 가져오기, 활동 재생, 날씨, 고도, 노면, 다리와 터널 보기, 인쇄, 길 안내, 경로 공유 방법을 알아보세요.',
  "Nautavo: What's New": 'Nautavo: 새로운 기능',
  'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.':
    'Nautavo에서 최근에 바뀐 점을 확인하세요. 경로 플래너와 GPX 내보내기의 주요 새 기능과 개선 사항을 최신순으로 정리했고 이전 달의 내용도 볼 수 있습니다.',
  "Nautavo: What's New in December 2026": 'Nautavo: 2026년 12월의 새로운 기능',
  'The main changes in Nautavo in December 2026: the new home page, the account with sync, the address search, Attention, and a clearer map and weather.':
    '2026년 12월 Nautavo의 주요 변경 사항: 새 홈페이지, 동기화되는 계정, 주소 검색, 주의, 더 보기 쉬워진 지도와 날씨.',
  "Nautavo: What's New in November 2026": 'Nautavo: 2026년 11월의 새로운 기능',
  'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.':
    '2026년 11월 Nautavo의 주요 변경 사항: 첫 버전, 길 안내, 즐겨찾는 장소, 기록된 활동, 경로 인쇄, 다리와 터널 표시 등.',
  'Nautavo: A Komoot Alternative for Route Planning':
    'Nautavo: 경로 계획을 위한 Komoot 대안',
  'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.':
    'Nautavo와 Komoot를 나란히 비교합니다. 경로 계획, GPX, FIT, TCX 가져오기, 날씨, 고도, 인쇄, 길 안내, 옮겨 오는 방법을 다룹니다.',
  'Nautavo: Route Planners Compared': 'Nautavo: 경로 플래너 비교',
  'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.':
    'Nautavo, Komoot, Strava, Ride with GPS, Plotaroute 비교: 경로 계획, 파일 가져오기와 내보내기, 날씨, 고도, 오프라인 지도, 길 안내.',
  'Nautavo: How to Create a GPX File': 'Nautavo: GPX 파일 만드는 방법',
  'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.':
    '지도에서 계획한 경로로 GPX 파일을 만드세요. 지점을 추가하고 경로를 확인한 뒤 전체 트랙을 GPX로, 또는 회전 안내가 있는 TCX, FIT 코스로 내보냅니다.',
  'Nautavo: How to Plan a Cycling Route': 'Nautavo: 자전거 경로 계획하는 방법',
  'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.':
    '실제 도로에서 자전거 경로를 계획하고 지나는 시간의 날씨, 오르막, 노면, 다리와 터널을 확인한 뒤 내보내거나 인쇄하거나 공유하세요.',
  'Nautavo: Privacy': 'Nautavo: 개인정보 보호',
  'What Nautavo keeps on your device and in your account, what it sends to routing, search, weather and map services, and how visits are counted.':
    'Nautavo가 기기와 계정에 보관하는 것, 경로, 검색, 날씨, 지도 서비스에 보내는 것, 방문을 집계하는 방식을 설명합니다.',
  'Nautavo: Terms of Use': 'Nautavo: 이용약관',
  'The terms for using Nautavo: a route planner offered as it is, the account and its sync, map data and services, and the traffic rules on the way.':
    'Nautavo 이용 조건: 있는 그대로 제공되는 경로 플래너, 계정과 동기화, 지도 데이터와 서비스, 이동 중 교통 법규.',
  Navigate: '길 안내',
  'Start navigation': '길 안내 시작',
  'End navigation': '길 안내 종료',
  End: '종료',
  // A waypoint of a file without a name.
  Stop: '경유지',
  Navigation: '길 안내',
  'Before you go': '출발하기 전에',
  'Navigation is still being tested and can go wrong, especially without signal. For long trips, you can':
    '길 안내는 아직 시험 중이며 특히 신호가 없을 때 잘못될 수 있습니다. 먼 거리를 이동할 때는',
  'export the route': '경로를 내보내',
  'to a navigation app.': '내비게이션 앱에서 사용할 수 있습니다.',
  'Continue navigation?': '길 안내를 계속할까요?',
  'The page reloaded during navigation. Continue on the same route?':
    '길 안내 중에 페이지가 새로 고쳐졌습니다. 같은 경로로 계속할까요?',
  'Continue navigation': '길 안내 계속',
  'Not now': '나중에',
  'Avoid handling the phone while moving: use a mount in view and check the route before you leave.':
    '이동 중에는 휴대전화를 손에 들지 마세요. 잘 보이는 곳에 거치하고 출발 전에 경로를 확인하세요.',
  'Keep this tab open and the screen on, or the browser stops following you.':
    '이 탭을 열어 두고 화면을 켜 두세요. 그러지 않으면 브라우저가 위치 추적을 멈춥니다.',
  "Don't show this notice again": '이 안내를 다시 표시하지 않기',
  'Show the start notice': '시작 안내 표시',
  'Off the route, a way back is recalculated when online; turn it off to follow the planned track exactly.':
    '경로를 벗어나면 온라인일 때 돌아가는 길을 다시 계산합니다. 계획한 트랙을 그대로 따라가려면 끄세요.',
  'Recalculate off route': '경로를 벗어나면 다시 계산',
  'Automatic recalculation on': '자동 재계산 켜짐',
  'Turn off': '끄기',
  Then: '이어서',
  'You have arrived': '도착했습니다',
  'Weak GPS signal': 'GPS 신호 약함',
  'Waiting for GPS': 'GPS 대기 중',
  'Route overview': '전체 경로',
  'Re-center': '내 위치로 돌아가기',
  'North up': '북쪽이 위로',
  'Compass imprecise. Move the phone in a figure 8.':
    '나침반이 정확하지 않습니다. 휴대전화로 8자를 그리세요.',
  'This browser cannot draw the map. The panel still plans and exports the route.':
    '이 브라우저에서는 지도를 그릴 수 없습니다. 패널에서 계속 경로를 계획하고 내보낼 수 있습니다.',
  'The map could not be loaded. The route still shows.':
    '지도를 불러올 수 없습니다. 경로는 계속 표시됩니다.',
  'Terrain Tiles by Mapzen on AWS Open Data':
    'AWS Open Data의 Mapzen Terrain Tiles',
  'Elevation sources: SRTM, GMTED2010, ETOPO1 and others':
    '고도 출처: SRTM, GMTED2010, ETOPO1 등',
  'This browser cannot draw the map. Follow the directions.':
    '이 브라우저에서는 지도를 그릴 수 없습니다. 경로 안내를 따라가세요.',
  'Back to route': '경로로 돌아가기',
  'Which way are you going?': '어느 방향으로 가고 있나요?',
  'Recalculate route': '경로 다시 계산',
  'Recalculating…': '다시 계산하는 중…',
  'Route recalculated': '경로를 다시 계산했습니다',
  'Could not recalculate the route': '경로를 다시 계산하지 못했습니다',
  'Off the route': '경로를 벗어남',
  'You have arrived.': '도착했습니다.',
  'You are off the route.': '경로를 벗어났습니다.',
  'Back on the route.': '경로로 돌아왔습니다.',
  'Route recalculated.': '경로를 다시 계산했습니다.',
  'Navigation started.': '길 안내를 시작했습니다.',
  'Speak the directions': '음성으로 안내',
  Development: '개발',
  Build: '빌드',
  'Show Turnstile while it checks': '확인하는 동안 Turnstile 표시',
  'Voice on': '음성 켜짐',
  'Voice off': '음성 꺼짐',
  'Upcoming turns': '앞으로 나올 회전',
  Now: '지금',
  'Place or coordinates': '장소 또는 좌표',
  'Your location is not available.': '내 위치를 사용할 수 없습니다.',
  'Search is unavailable right now.': '지금은 검색을 사용할 수 없습니다.',
  'Choose the place from the search, or paste coordinates.':
    '검색 결과에서 장소를 선택하거나 좌표를 붙여 넣으세요.',
  Place: '장소',
  'Edit favorite': '즐겨찾기 편집',
  'Shared without elevation.': '고도 없이 공유했습니다.',
  'Favorite saved on this device.': '즐겨찾기를 이 기기에 저장했습니다.',
  'Could not save the favorite on this device.':
    '즐겨찾기를 이 기기에 저장하지 못했습니다.',
  'This point': '이 지점',
  'E.g. Corner bakery': '예: 모퉁이 빵집',
  Icon: '아이콘',
  Home: '집',
  Work: '직장',
  Favorite: '즐겨찾기',
  Save: '저장',
  Name: '이름',
  'Favorite deleted.': '즐겨찾기를 삭제했습니다.',
  'Could not access favorites.': '즐겨찾기에 접근할 수 없습니다.',
  Backup: '백업',
  'Backup not saved': '백업하지 못했습니다',
  'Backup download started.': '백업 다운로드를 시작했습니다.',
  'Account data download started.': '계정 데이터 다운로드를 시작했습니다.',
  'Signed out on this device. Keep this page open: the account ends the session once you are online.':
    '이 기기에서 로그아웃했습니다. 이 페이지를 열어 두세요. 온라인이 되면 계정에서 세션을 종료합니다.',
  'Local route storage is blocked by another tab.':
    '다른 탭이 경로 저장소를 사용하고 있어 막혀 있습니다.',
  'All data was read. Tap Save backup again.':
    "모든 데이터를 읽었습니다. '백업 저장'을 다시 누르세요.",
  'Could not read all data. No backup was saved.':
    '모든 데이터를 읽지 못했습니다. 백업을 저장하지 않았습니다.',
  'No favorites. Add one here.': '즐겨찾기가 없습니다. 여기에서 추가하세요.',
  'Add favorite': '즐겨찾기 추가',
  'Favorite places': '즐겨찾는 장소',
  Favorites: '즐겨찾기',
  'Name the favorite before saving.':
    '저장하기 전에 즐겨찾기의 이름을 입력하세요.',
  'Invalid favorite place.': '즐겨찾는 장소가 올바르지 않습니다.',
  'This favorite was deleted in another tab.':
    '다른 탭에서 이 즐겨찾기를 삭제했습니다.',
  'A favorite with this name already exists.':
    '같은 이름의 즐겨찾기가 이미 있습니다.',
  'A favorite with this name already exists. Replace it or use another name?':
    '같은 이름의 즐겨찾기가 이미 있습니다. 바꿀까요, 아니면 다른 이름을 사용할까요?',
  'Use another name': '다른 이름 사용',
  'Replace favorite': '즐겨찾기 바꾸기',
  'Favorite restored.': '즐겨찾기를 복원했습니다.',
  'A saved route with this name already exists.':
    '같은 이름의 저장된 경로가 이미 있습니다.',
  'Saved route restored.': '저장된 경로를 복원했습니다.',
  'Invalid favorite in the backup.':
    '백업에 올바르지 않은 즐겨찾기가 있습니다.',
  'Straight line, not by road': '도로가 아닌 직선 방향',
  'No map. The route and your position still show.':
    '지도가 없습니다. 경로와 내 위치는 계속 표시됩니다.',
  'Navigation needs location, which this browser does not offer here.':
    '길 안내에는 위치가 필요하지만 이 브라우저는 여기에서 위치를 제공하지 않습니다.',
  'This needs a connection. Try again when you are back online.':
    '인터넷 연결이 필요합니다. 온라인이 되면 다시 시도하세요.',
  'No connection. The route on screen is kept; calculate it again when you are back online.':
    '연결이 없습니다. 화면의 경로는 유지됩니다. 온라인이 되면 다시 계산하세요.',
  'No connection. The route will be calculated when the connection returns.':
    '연결이 없습니다. 연결되면 경로를 계산합니다.',
  'No connection. The weather will load when the connection returns.':
    '연결이 없습니다. 연결되면 날씨를 불러옵니다.',
  'No connection. The elevation will load when the connection returns.':
    '연결이 없습니다. 연결되면 고도를 불러옵니다.',
  'No connection. The surface will load when the connection returns.':
    '연결이 없습니다. 연결되면 노면을 불러옵니다.',
  'No connection. Directions will be added when the connection returns.':
    '연결이 없습니다. 연결되면 경로 안내를 추가합니다.',
  'You are offline. The route on screen and saved routes still work; routing, search, weather, elevation and surface need a connection.':
    '오프라인입니다. 화면의 경로와 저장된 경로는 계속 사용할 수 있지만 경로 계산, 검색, 날씨, 고도, 노면에는 연결이 필요합니다.',
  'View weather': '날씨 보기',
  'Show on map': '지도에서 보기',
  Weather: '날씨',
  'Wind toward': '바람이 불어 가는 방향',
  'Zoom in to see them': '확대하면 볼 수 있습니다',
  'Zoom in to separate them': '확대하면 나누어 볼 수 있습니다',
  North: '북쪽',
  'North-east': '북동쪽',
  East: '동쪽',
  'South-east': '남동쪽',
  South: '남쪽',
  'South-west': '남서쪽',
  West: '서쪽',
  'North-west': '북서쪽',
  'Calm wind': '바람 없음',
  'Wind unavailable': '바람 정보 없음',
  'Departure must be within the last 90 days.':
    '출발은 최근 90일 이내여야 합니다.',
  'No alert': '위험 알림 없음',
  Rain: '비',
  'Weather along the route': '경로의 날씨',
  'Loading weather…': '날씨를 불러오는 중…',
  'Weather data license: CC BY 4.0': '날씨 데이터 라이선스: CC BY 4.0',
  'Try again': '다시 시도',
  'Updating weather…': '날씨를 업데이트하는 중…',
  'Passage times exceed the fetched interval.':
    '통과 시간이 가져온 예보 기간을 벗어납니다.',
  'Weather data by Open-Meteo': '날씨 데이터: Open-Meteo',
  'Passage times and risk summaries calculated by Nautavo.':
    '통과 시간과 위험 요약은 Nautavo가 계산합니다.',
  'Automatic departure': '자동 출발 시간',
  'Choose departure': '출발 시간 선택',
  'Choose a departure to see the weather along the route.':
    '경로의 날씨를 보려면 출발 시간을 선택하세요.',
  'Choose a departure date and time.': '출발 날짜와 시간을 선택하세요.',
  'Departure and arrival, including the weather margin, must fit within the 16-day forecast.':
    '날씨 여유 시간을 포함한 출발과 도착이 16일 예보 안에 있어야 합니다.',
  'Calculate or import a route first.': '먼저 경로를 계산하거나 가져오세요.',
  'Weather service returned an invalid response.':
    '날씨 서비스가 올바르지 않은 응답을 보냈습니다.',
  'Weather usage limit reached.': '날씨 사용 한도에 도달했습니다.',
  'Elevation usage limit reached.': '고도 사용 한도에 도달했습니다.',
  'Weather unavailable. Try again.':
    '날씨를 사용할 수 없습니다. 다시 시도하세요.',
  'Weather request timed out. Try again.':
    '날씨 요청 시간이 초과되었습니다. 다시 시도하세요.',
  'Weather network error. Check your connection and try again.':
    '날씨 네트워크 오류입니다. 연결을 확인하고 다시 시도하세요.',
  Thunderstorm: '뇌우',
  'Heavy rain': '강한 비',
  'Rain risk': '비 올 위험',
  'Light rain likely': '약한 비 가능성 높음',
  'Fog / low visibility': '안개 / 시야 나쁨',
  'Strong wind gusts': '강한 돌풍',
  'Cold / possible ice': '추위 / 결빙 가능',
  'Extreme heat': '극심한 더위',
  'Some weather data unavailable': '일부 날씨 데이터 없음',
  'Clear sky': '맑음',
  'Mainly clear': '대체로 맑음',
  'Partly cloudy': '구름 조금',
  Overcast: '흐림',
  Fog: '안개',
  'Freezing fog': '어는 안개',
  'Light drizzle': '약한 이슬비',
  'Moderate drizzle': '보통 이슬비',
  'Dense drizzle': '강한 이슬비',
  'Freezing drizzle': '어는 이슬비',
  'Light rain': '약한 비',
  'Moderate rain': '보통 비',
  'Freezing rain': '어는 비',
  'Light snow': '약한 눈',
  'Moderate snow': '보통 눈',
  'Heavy snow': '강한 눈',
  'Snow grains': '쌀알눈',
  'Rain showers': '소나기',
  'Heavy rain showers': '강한 소나기',
  'Snow showers': '소낙눈',
  'Thunderstorm with hail': '우박을 동반한 뇌우',
  'Weather unavailable': '날씨 정보 없음',
  'Layers and analyses': '레이어 및 분석',
  'Base map': '기본 지도',
  Itinerary: '경로 안내',
  Language: '언어',
  Route: '경로',
  'Or start from': '다른 방법으로 시작',
  'Import a file': '파일 가져오기',
  'Mark the exact spot': '정확한 지점 표시',
  'Move the map to mark the exact spot':
    '지도를 움직여 정확한 지점을 표시하세요',
  'Address, place or coordinates': '주소, 장소 또는 좌표',
  'Address or place': '주소 또는 장소',
  'Results near the map': '지도 근처 결과',
  'Results near you or the map': '내 주변 또는 지도 근처 결과',
  'Other regions': '다른 지역',
  Results: '결과',
  Coordinates: '좌표',
  'Search in another region': '다른 지역에서 검색',
  'Number not found': '건물 번호를 찾을 수 없음',
  Back: '뒤로',
  'You are offline. The search needs a connection.':
    '오프라인입니다. 검색하려면 연결이 필요합니다.',
  'The search is busy. Wait a moment and try again.':
    '검색이 혼잡합니다. 잠시 기다렸다가 다시 시도하세요.',
  'Place the start with the crosshair': '십자선으로 출발지를 정하세요',
  'Plan a route': '경로 계획하기',
  'GPX, FIT or TCX': 'GPX, FIT 또는 TCX',
  Standard: '일반',
  Topographic: '지형',
  Satellite: '위성',
  'Share GPX': 'GPX 공유',
  'Map point': '지도의 지점',
  'Suggestions unavailable. Press Enter to search addresses.':
    '추천을 사용할 수 없습니다. Enter를 눌러 주소를 검색하세요.',
  'No suggestions found. Press Enter to search addresses.':
    '추천 결과가 없습니다. Enter를 눌러 주소를 검색하세요.',
  'The route already has 50 points.': '경로에 이미 50개의 지점이 있습니다.',
  'Route panel': '경로 패널',
  'Map credits': '지도 출처',
  '© OpenStreetMap contributors': '© OpenStreetMap 기여자',
  Close: '닫기',
  'Open near me': '내 주변에서 열기',
  'Use my location': '내 위치 사용',
  'Full screen': '전체 화면',
  'Location requires HTTPS. Open the secure site or choose a point on the map.':
    '위치를 사용하려면 HTTPS가 필요합니다. 보안 사이트를 열거나 지도에서 지점을 선택하세요.',
  'This browser does not support location. Choose a point on the map.':
    '이 브라우저는 위치를 지원하지 않습니다. 지도에서 지점을 선택하세요.',
  'Finding your location…': '내 위치를 찾는 중…',
  'Location permission denied. Allow location in your browser site settings, then try again. You can still plan routes without GPS.':
    '위치 권한이 거부되었습니다. 브라우저의 사이트 설정에서 위치를 허용한 뒤 다시 시도하세요. GPS 없이도 경로를 계획할 수 있습니다.',
  'Location timed out. Move to an open area and try again, or choose a point on the map.':
    '위치를 찾는 시간이 초과되었습니다. 트인 곳으로 이동해 다시 시도하거나 지도에서 지점을 선택하세요.',
  'Location unavailable. Check your device location settings or choose a point on the map.':
    '위치를 사용할 수 없습니다. 기기의 위치 설정을 확인하거나 지도에서 지점을 선택하세요.',
  Help: '도움말',
  'Terms of use': '이용약관',
  'Save route': '경로 저장',
  'Save route (title)': '경로 저장',
  Export: '내보내기',
  Ascent: '상승 고도',
  Show: '표시',
  'Show ascent': '상승 고도 표시',
  'No departure': '출발 시간 없음',
  'Main roads': '주요 도로',
  'Avoid unpaved': '비포장 피하기',
  'Avoid unpaved roads': '비포장도로 피하기',
  'This route may use unpaved roads.':
    '이 경로는 비포장도로를 지날 수 있습니다.',
  'This route uses a ferry.': '이 경로는 페리를 이용합니다.',
  'Take the ferry': '페리 이용하기',
  'Allow unpaved roads': '비포장도로 허용',
  'Longer than the daylight at this speed.':
    '이 속도로는 낮 시간보다 오래 걸립니다.',
  // Services in Settings (#51), only in a development build.
  Services: '서비스',
  Routes: '경로',
  Search: '검색',
  Failed: '실패',
  Refused: '거부됨',
  'Route too long': '경로가 너무 김',
  'No road near a point': '지점 근처에 도로 없음',
  'No route between the points': '지점 사이에 경로 없음',
  Limit: '한도',
  Offline: '오프라인',
  'Not used': '사용 안 함',
  Fallback: '대체',
  map: '지도',
  relief: '지형 음영',
  satellite: '위성',
  'up to 1 per second': '초당 최대 1회',
  'moderate use': '적당한 사용',
  'no limit': '한도 없음',
  'no published limit': '공개된 한도 없음',
  '1 request': '요청 1회',
  Minute: '분',
  Hour: '시간',
  'Coordinates for weather and elevation on this page, as Open-Meteo counts them; the app stops just below its free limits.':
    '이 페이지에서 날씨와 고도에 사용한 좌표 수이며 Open-Meteo가 세는 방식을 따릅니다. 앱은 무료 한도에 조금 못 미쳐 멈춥니다.',
  to: '→',
  'Name the route to save it.': '경로를 저장하려면 이름을 입력하세요.',
  'Route file': '경로 파일',
  'File format': '파일 형식',
  'For any app or device': '모든 앱과 기기에 사용',
  'Announces the turns on GPS devices': 'GPS 기기에서 회전을 알려 줌',
  'For Garmin, Wahoo and similar devices':
    'Garmin, Wahoo 및 유사한 기기에 사용',
  Send: '보내기',
  'Recalculated when opened': '열 때 다시 계산됨',
  'Update saved route': '저장된 경로 업데이트',
  'Saved routes': '저장된 경로',
  'No saved routes': '저장된 경로 없음',
  'Save a route to find and open it again here.':
    '경로를 저장하면 여기에서 찾아 다시 열 수 있습니다.',
  Open: '열기',
  'Download GPX': 'GPX 다운로드',
  Delete: '삭제',
  'Save backup': '백업 저장',
  'Import backup': '백업 가져오기',
  // The optional account (src/app/account/).
  'My account': '내 계정',
  'Sent to': '받는 주소',
  'Edit email': '이메일 수정',
  Next: '다음',
  'Type DELETE to confirm': "확인하려면 '삭제'라고 입력하세요",
  DELETE: '삭제',
  Email: '이메일',
  'Send code': '코드 보내기',
  'Wait for the check…': '확인을 기다려 주세요…',
  'Enter the code we sent to your email': '이메일로 보낸 코드를 입력하세요',
  'Confirm code': '코드 확인',
  'Check the code and type it again.': '코드를 확인하고 다시 입력하세요.',
  'Could not check the code. Check your connection and type it again.':
    '코드를 확인하지 못했습니다. 연결을 확인하고 다시 입력하세요.',
  'Too many attempts. Try again later.':
    '시도 횟수가 너무 많습니다. 나중에 다시 시도하세요.',
  'Too many codes were requested. Try again later.':
    '코드를 너무 많이 요청했습니다. 나중에 다시 시도하세요.',
  'By signing in you accept the': '로그인하면 다음에 동의하게 됩니다:',
  Terms: '이용약관',
  'and the': '및',
  'Privacy notice': '개인정보 보호 안내',
  'Sign in': '로그인',
  'New code': '새 코드',
  'A code was sent to this email less than a minute ago.':
    '이 이메일로 코드를 보낸 지 1분이 지나지 않았습니다.',
  'Code sent.': '코드를 보냈습니다.',
  'Download my account data': '내 계정 데이터 다운로드',
  'Keep a copy before deleting': '삭제하기 전에 사본 보관',
  'Sign out': '로그아웃',
  'Routes stay on this device': '경로는 이 기기에 남습니다',
  'Sync now': '지금 동기화',
  'Needs a connection': '연결 필요',
  'Did not finish. Try again.': '완료하지 못했습니다. 다시 시도하세요.',
  'Too many requests. Try later.': '요청이 너무 많습니다. 나중에 시도하세요.',
  'Sync active in another tab': '다른 탭에서 동기화 중',
  'Another tab was syncing': '다른 탭에서 동기화하고 있었습니다',
  'Some changes not synced': '일부 변경 사항이 동기화되지 않음',
  'Account space': '계정 공간',
  'Not known yet': '아직 알 수 없음',
  'Delete account': '계정 삭제',
  'Delete account?': '계정을 삭제할까요?',
  'Deletion is permanent. Before you continue, check what changes.':
    '삭제하면 되돌릴 수 없습니다. 계속하기 전에 무엇이 바뀌는지 확인하세요.',
  'On the account': '계정',
  'The account and its synced routes and favorites will be deleted.':
    '계정과 동기화된 경로 및 즐겨찾기가 삭제됩니다.',
  'On this device': '이 기기',
  'The copies already saved in this browser stay.':
    '이 브라우저에 이미 저장된 사본은 남습니다.',
  "Ask for a one-time code to confirm that you have access to the account's email.":
    '계정 이메일에 접근할 수 있는지 확인하기 위해 일회용 코드를 요청하세요.',
  'Account email': '계정 이메일',
  '6-digit code': '6자리 코드',
  'Send a new code': '새 코드 보내기',
  'Checking the code…': '코드를 확인하는 중…',
  'Deletion is permanent. It erases the account and its synced routes and favorites.':
    '삭제하면 되돌릴 수 없습니다. 계정과 동기화된 경로 및 즐겨찾기가 지워집니다.',
  'The confirmation expired. Ask for a new code.':
    '확인 시간이 만료되었습니다. 새 코드를 요청하세요.',
  'Account deleted': '계정을 삭제했습니다',
  'Your session has ended. The routes and favorites already in this browser are still in Saved.':
    "세션이 종료되었습니다. 이 브라우저에 있던 경로와 즐겨찾기는 '저장됨'에 그대로 있습니다.",
  'Go to Saved': "'저장됨'으로 이동",
  Privacy: '개인정보 보호',
  'Could not confirm whether the account was deleted.':
    '계정이 삭제되었는지 확인하지 못했습니다.',
  'Syncing…': '동기화 중…',
  '1 item could not be read here and is in the file as stored.':
    '항목 1개를 여기에서 읽을 수 없어 저장된 그대로 파일에 넣었습니다.',
  '1 item only on this device': '항목 1개가 이 기기에만 있음',
  'To keep a copy, go to Settings and tap Save backup.':
    "사본을 보관하려면 '설정'에서 '백업 저장'을 누르세요.",
  'Over the size limit for a route': '경로의 크기 제한 초과',
  'Over the size limit for a place': '장소의 크기 제한 초과',
  'No room on the account': '계정에 공간 없음',
  'The server has no room for now': '지금은 서버에 공간 없음',
  'The account has reached its item limit': '계정이 항목 수 한도에 도달함',
  'Not everything synced': '일부만 동기화됨',
  'The account has an earlier version.': '계정에는 이전 버전이 있습니다.',
  'This route is only on this device.': '이 경로는 이 기기에만 있습니다.',
  'Could not confirm whether the account has a copy of this route.':
    '계정에 이 경로의 사본이 있는지 확인하지 못했습니다.',
  'No room to sync the changes': '변경 사항을 동기화할 공간 없음',
  'Not synced yet': '아직 동기화되지 않음',
  '1 route only on this device': '경로 1개가 이 기기에만 있음',
  '1 place only on this device': '장소 1개가 이 기기에만 있음',
  '1 route on the account could not be read': '계정의 경로 1개를 읽을 수 없음',
  '1 place on the account could not be read': '계정의 장소 1개를 읽을 수 없음',
  '1 item on the account could not be read': '계정의 항목 1개를 읽을 수 없음',
  "We'll try again when you reopen the app.": '앱을 다시 열면 다시 시도합니다.',
  'See routes': '경로 보기',
  'See places': '장소 보기',
  'See items': '항목 보기',
  Hide: '숨기기',
  'The account refused it': '계정에서 거부함',
  'Sending code…': '코드를 보내는 중…',
  'Signing in…': '로그인하는 중…',
  'Exporting…': '내보내는 중…',
  'Deleting the account…': '계정을 삭제하는 중…',
  'Enter a valid email address.': '올바른 이메일 주소를 입력하세요.',
  'Enter the 6-digit code.': '6자리 코드를 입력하세요.',
  'Your session ended. Sign in again.':
    '세션이 종료되었습니다. 다시 로그인하세요.',
  'Signed out. Your routes stay on this device.':
    '로그아웃했습니다. 경로는 이 기기에 남습니다.',
  'Wrong code. Check it and try again.':
    '코드가 틀렸습니다. 확인하고 다시 시도하세요.',
  'This code has expired. Ask for a new one.':
    '코드가 만료되었습니다. 새 코드를 요청하세요.',
  'Too many tries. Ask for a new code.':
    '시도 횟수가 너무 많습니다. 새 코드를 요청하세요.',
  'The check did not pass. Try again.':
    '확인을 통과하지 못했습니다. 다시 시도하세요.',
  'The code could not be sent. Try again later.':
    '코드를 보내지 못했습니다. 나중에 다시 시도하세요.',
  'Something went wrong. Try again.': '문제가 발생했습니다. 다시 시도하세요.',
  'Saved route opened.': '저장된 경로를 열었습니다.',
  'Saved route deleted.': '저장된 경로를 삭제했습니다.',
  'Could not access saved routes.': '저장된 경로에 접근할 수 없습니다.',
  'Local route storage is unavailable in this browser.':
    '이 브라우저에서는 경로 저장소를 사용할 수 없습니다.',
  'Route saved on this device.': '경로를 이 기기에 저장했습니다.',
  'Could not save locally. Download the GPX to keep it.':
    '기기에 저장하지 못했습니다. 경로를 보관하려면 GPX를 내려받으세요.',
  'Choose a backup smaller than 50 MB.': '50 MB보다 작은 백업을 선택하세요.',
  'Could not import this route backup.': '이 경로 백업을 가져오지 못했습니다.',
  'Route name': '경로 이름',
  'Average speed': '평균 속도',
  General: '일반',
  'Move points': '지점 이동',
  Magnifier: '돋보기',
  Crosshair: '십자선',
  Cancel: '취소',
  'Drag or use the arrow keys to reorder':
    '끌거나 화살표 키를 눌러 순서 바꾸기',
  Confirm: '확인',
  Outbound: '가는 길',
  Return: '돌아오는 길',
  Kilometers: '킬로미터',
  Miles: '마일',
  'Calculate route': '경로 계산',
  Undo: '실행 취소',
  'Change undone.': '변경을 취소했습니다.',
  Redo: '다시 실행',
  'More map tools': '지도 도구 더보기',
  'Change redone.': '변경을 다시 적용했습니다.',
  'Set on map': '지도에서 지정',
  'Set your start.': '출발지를 정하세요.',
  'Set your destination.': '도착지를 정하세요.',
  'Enter a place, or paste coordinates.':
    '장소를 입력하거나 좌표를 붙여 넣으세요.',
  'Enter a place or valid coordinates.': '장소나 올바른 좌표를 입력하세요.',
  'Round trip added. Check stops on divided roads.':
    '왕복 경로를 추가했습니다. 중앙분리대가 있는 도로의 경유지를 확인하세요.',
  'Link not copied. Copy it from your address bar.':
    '링크를 복사하지 못했습니다. 주소 표시줄에서 복사하세요.',
  'Return to start': '출발지로 복귀',
  'Unnamed road': '이름 없는 도로',
  'Zoom in': '확대',
  'Zoom out': '축소',
  'Plan your route': '경로를 계획하세요',
  Points: '지점',
  'Add stop': '경유지 추가',
  Reverse: '방향 반전',
  'Starting point': '출발지',
  'Choose on map': '지도에서 선택',
  'My location': '내 위치',
  'Add a stop': '경유지 추가',
  'Drag to add a stop': '끌어서 경유지 추가',
  'Add a stop here': '여기에 경유지 추가',
  'Remove start': '출발지 제거',
  'Remove stop': '경유지 제거',
  'Remove destination': '도착지 제거',
  'Move point': '지점 이동',
  'Drag here to remove': '여기로 끌어서 제거',
  'Release to remove': '놓으면 제거됩니다',
  'Prefer main roads': '주요 도로 우선',
  Settings: '설정',
  // The main navigation's areas (src/app/AppNav.tsx).
  Main: '주 메뉴',
  Plan: '계획',
  Saved: '저장됨',
  More: '더보기',
  'Loading…': '불러오는 중…',
  // Opening a saved route over unsaved work (src/app/SavedArea.tsx).
  'Open another route?': '다른 경로를 열까요?',
  'The route you are editing is not saved. Opening this one replaces it; Undo brings it back.':
    "편집 중인 경로가 저장되지 않았습니다. 이 경로를 열면 편집 중인 경로를 대체하며 '실행 취소'로 되돌릴 수 있습니다.",
  'Open route': '경로 열기',
  Units: '단위',
  'Map and points': '지도 및 지점',
  'Fit route': '경로 전체 보기',
  'Set your start and destination.': '출발지와 도착지를 정하세요.',
  'Updating…': '업데이트 중…',
  'Calculating…': '계산하는 중…',
  'Still waiting for the server…': '서버 응답을 기다리는 중…',
  'Calculation cancelled.': '계산을 취소했습니다.',
  'Route ready.': '경로가 준비되었습니다.',
  'Searching…': '검색하는 중…',
  'Reading file…': '파일을 읽는 중…',
  'Choose a place.': '장소를 선택하세요.',
  'GPX download started.': 'GPX 다운로드를 시작했습니다.',
  'Download TCX with turns': '회전 안내가 있는 TCX 다운로드',
  'Share TCX with turns': '회전 안내가 있는 TCX 공유',
  'TCX download started.': 'TCX 다운로드를 시작했습니다.',
  'Download FIT with turns': '회전 안내가 있는 FIT 다운로드',
  'Share FIT with turns': '회전 안내가 있는 FIT 공유',
  'FIT download started.': 'FIT 다운로드를 시작했습니다.',
  'Download started, without elevation.': '고도 없이 다운로드를 시작했습니다.',
  'Not exported: the route changed meanwhile. Export it again.':
    '내보내지 못했습니다. 그사이에 경로가 바뀌었습니다. 다시 내보내세요.',
  'Without elevation: open Elevation to include it.':
    "고도가 없습니다. 포함하려면 '고도'를 여세요.",
  'Course exported without turns: directions are not available now.':
    '회전 안내 없이 코스를 내보냈습니다. 지금은 경로 안내를 사용할 수 없습니다.',
  'Link copied.': '링크를 복사했습니다.',
  'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.':
    '링크를 복사했습니다. 링크를 열면 경로를 다시 계산하므로 가져온 트랙과 다를 수 있습니다. 정확한 트랙은 GPX로 공유하세요.',
  '1 point far from the track was not imported.':
    '트랙에서 먼 지점 1개를 가져오지 않았습니다.',
  '1 point past the 50-point limit was not imported.':
    '50개 한도를 넘은 지점 1개를 가져오지 않았습니다.',
  'Track aligned to the roads.': '트랙을 도로에 맞췄습니다.',
  'Keep the recorded track': '기록된 트랙 유지',
  'Recorded track restored.': '기록된 트랙을 복원했습니다.',
  'This route cannot be followed exactly in 1 place:':
    '이 경로는 1곳에서 그대로 따라갈 수 없습니다:',
  'The route could not be calculated along the imported track now. The imported track is kept.':
    '지금은 가져온 트랙을 따라 경로를 계산할 수 없습니다. 가져온 트랙은 유지됩니다.',
  'Route calculated along the imported track.':
    '가져온 트랙을 따라 경로를 계산했습니다.',
  'Route imported. Edits recalculate only the changed sections.':
    '경로를 가져왔습니다. 편집하면 바뀐 구간만 다시 계산합니다.',
  'Finding directions…': '경로 안내를 찾는 중…',
  'Directions not added: the road has changed. Calculate route to update it.':
    '도로가 바뀌어 경로 안내를 추가하지 못했습니다. 업데이트하려면 경로를 계산하세요.',
  'Directions unavailable for this track.':
    '이 트랙에는 경로 안내를 사용할 수 없습니다.',
  'Directions unavailable. Try again later.':
    '경로 안내를 사용할 수 없습니다. 나중에 다시 시도하세요.',
  'Highlighted roads are local sections to review.':
    '강조 표시된 도로는 확인이 필요한 이면도로 구간입니다.',
  'Import GPX, FIT or TCX': 'GPX, FIT 또는 TCX 가져오기',
  'Route points': '경로 지점',
  'Round trip': '왕복',
  'Trip options': '이동 옵션',
  'More actions': '다른 작업',
  'Route summary': '경로 요약',
  'Route details': '경로 상세 정보',
  "What's new": '새로운 기능',
  Import: '가져오기',
  'Copy route link': '경로 링크 복사',
  'Copy link': '링크 복사',
  'My road trip': '나의 여행',
  'Interactive map': '대화형 지도',
  'This route link is invalid. Start a new route below.':
    '경로 링크가 올바르지 않습니다. 아래에서 새 경로를 시작하세요.',
  'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).':
    '좌표가 올바르지 않습니다. 위도, 경도 순으로 입력하세요(예: -22.90, -43.18).',
  'Could not calculate the route right now. Check the points or try again.':
    '지금은 경로를 계산할 수 없습니다. 지점을 확인하거나 다시 시도하세요.',
  'The server did not answer correctly.':
    '서버가 올바르게 응답하지 않았습니다.',
  'Routing server unavailable. Please try again.':
    '경로 서버를 사용할 수 없습니다. 다시 시도하세요.',
  'A round trip would exceed the 50-point limit.':
    '왕복으로 만들면 지점 50개 한도를 넘습니다.',
  'No address found. Try a nearby street, city, or coordinates.':
    '주소를 찾을 수 없습니다. 근처 거리, 도시 또는 좌표로 시도하세요.',
  'Search returned invalid coordinates.':
    '검색에서 올바르지 않은 좌표를 받았습니다.',
  'Address search unavailable. Try again later or paste coordinates.':
    '주소 검색을 사용할 수 없습니다. 나중에 다시 시도하거나 좌표를 붙여 넣으세요.',
  'Choose a GPX smaller than 10 MB.': '10 MB보다 작은 GPX를 선택하세요.',
  'Choose a file smaller than 10 MB.': '10 MB보다 작은 파일을 선택하세요.',
  'This file is not a valid GPX, TCX or FIT file.':
    '올바른 GPX, TCX 또는 FIT 파일이 아닙니다.',
  'No track or route geometry found in this TCX.':
    '이 TCX에 트랙이나 경로 선이 없습니다.',
  'No track or route geometry found in this FIT.':
    '이 FIT에 트랙이나 경로 선이 없습니다.',
  'The TCX contains invalid coordinates.':
    'TCX에 올바르지 않은 좌표가 있습니다.',
  'This ZIP has no GPX, TCX or FIT file.':
    '이 ZIP에 GPX, TCX 또는 FIT 파일이 없습니다.',
  'This file is not a valid FIT.': '올바른 FIT 파일이 아닙니다.',
  'This FIT file is truncated.': '이 FIT 파일은 중간에 잘렸습니다.',
  'This FIT file is damaged (checksum mismatch).':
    '이 FIT 파일은 손상되었습니다(체크섬 불일치).',
  'This file has too many track points.':
    '이 파일에는 트랙 지점이 너무 많습니다.',
  'Invalid route link. Your current route has been kept.':
    '경로 링크가 올바르지 않습니다. 현재 경로를 유지했습니다.',
  'This file is not a valid GPX.': '올바른 GPX 파일이 아닙니다.',
  'No track or route geometry found in this GPX.':
    '이 GPX에 트랙이나 경로 선이 없습니다.',
  'GPX point without coordinates.': '좌표가 없는 GPX 지점이 있습니다.',
  'The GPX contains invalid coordinates.':
    'GPX에 올바르지 않은 좌표가 있습니다.',
  'OSRM returned an invalid route.': 'OSRM이 올바르지 않은 경로를 보냈습니다.',
  'Valhalla returned an invalid route.':
    'Valhalla가 올바르지 않은 경로를 보냈습니다.',
  'No driving route connects these points.':
    '이 지점들을 잇는 자동차 경로가 없습니다.',
  'Use an HTTP(S) server URL without credentials, query or hash.':
    '로그인 정보, 쿼리, 해시가 없는 HTTP(S) 서버 URL을 사용하세요.',
  'Use HTTPS for a server accessed from this site.':
    '이 사이트에서 접근하는 서버에는 HTTPS를 사용하세요.',
  'This route link is invalid or too large.':
    '이 경로 링크가 올바르지 않거나 너무 큽니다.',
  'This route link contains invalid points or options.':
    '이 경로 링크에 올바르지 않은 지점이나 옵션이 있습니다.',
  'No valid route geometry to export.': '내보낼 수 있는 경로 선이 없습니다.',
  'Name your route before saving.': '저장하기 전에 경로 이름을 입력하세요.',
  'Valhalla could not find a route.': 'Valhalla가 경로를 찾지 못했습니다.',
  'The search server returned an invalid response.':
    '검색 서버가 올바르지 않은 응답을 보냈습니다.',
  'Distance and average speed must be valid positive numbers.':
    '거리와 평균 속도는 올바른 양수여야 합니다.',
  'Imported route': '가져온 경로',
  Depart: '출발',
  Arrive: '도착',
  'U-turn': '유턴',
  'Sharp right': '급우회전',
  'Turn right': '우회전',
  'Slight right': '약간 오른쪽',
  Straight: '직진',
  Left: '왼쪽',
  Right: '오른쪽',
  'Slight left': '약간 왼쪽',
  'Turn left': '좌회전',
  'Sharp left': '급좌회전',
  Continue: '계속 진행',
  Roundabout: '회전교차로',
  'Leave roundabout': '회전교차로 진출',
  Ramp: '램프',
  'Ramp left': '왼쪽 램프',
  'Ramp right': '오른쪽 램프',
  Exit: '출구',
  'Exit left': '왼쪽 출구',
  'Exit right': '오른쪽 출구',
  'Keep left': '왼쪽 길 유지',
  'Keep right': '오른쪽 길 유지',
  'Keep straight': '직진 유지',
  Merge: '합류',
  'Merge left': '왼쪽 합류',
  'Merge right': '오른쪽 합류',
  'Lock editing': '편집 잠금',
  'Unlock editing': '편집 잠금 해제',
  'Route locked. Map, export and sharing still work.':
    '경로가 잠겼습니다. 지도, 내보내기, 공유는 계속 사용할 수 있습니다.',
  'Route locked. Unlock editing to change it.':
    '경로가 잠겼습니다. 바꾸려면 편집 잠금을 해제하세요.',
  'Editing unlocked.': '편집 잠금을 해제했습니다.',
  Daylight: '낮과 밤',
  'Route coloring': '경로 색상',
  Elevation: '고도',
  'No significant climbs on this route.':
    '이 경로에는 눈에 띄는 오르막이 없습니다.',
  max: '최대',
  Hardest: '가장 힘든 곳',
  'Check: tunnel or bridge?': '확인 필요: 터널 또는 다리?',
  'Loading elevation…': '고도를 불러오는 중…',
  'Grade loaded.': '경사도를 불러왔습니다.',
  'Surface loaded.': '노면을 불러왔습니다.',
  'Crossings loaded.': '다리·터널 등을 불러왔습니다.',
  'Shoulder loaded.': '갓길을 불러왔습니다.',
  'Attention loaded.': "'주의' 정보를 불러왔습니다.",
  'Elevation unavailable.': '고도를 사용할 수 없습니다.',
  'Elevation unavailable. Try again.':
    '고도를 사용할 수 없습니다. 다시 시도하세요.',
  'Elevation service returned an invalid response.':
    '고도 서비스가 올바르지 않은 응답을 보냈습니다.',
  'No elevation data for this route.': '이 경로에는 고도 데이터가 없습니다.',
  'Elevation estimated from terrain.': '지형으로 추정한 고도입니다.',
  'Recorded in the imported file.': '가져온 파일에 기록된 값입니다.',
  'Elevation here': '이곳의 고도',
  Surface: '노면',
  'Valhalla returned an invalid response.':
    'Valhalla가 올바르지 않은 응답을 보냈습니다.',
  'Loading surface…': '노면을 불러오는 중…',
  'Surface unavailable.': '노면을 사용할 수 없습니다.',
  'Road data usage limit reached. Try again later.':
    '도로 데이터 사용 한도에 도달했습니다. 나중에 다시 시도하세요.',
  Paved: '포장',
  Unpaved: '비포장',
  Unknown: '알 수 없음',
  'No elevation data here.': '여기에는 고도 데이터가 없습니다.',
  'Elevation data: Copernicus DEM GLO-90 via Open-Meteo':
    '고도 데이터: Open-Meteo를 통한 Copernicus DEM GLO-90',
  'Route marks': '경로 표시',
  'Direction arrows': '방향 화살표',
  'Weather on the map': '지도에 날씨 표시',
  Grade: '경사도',
  'Steep descent (8%+)': '급한 내리막 (8%+)',
  'Descent (3–8%)': '내리막 (3–8%)',
  'Flat (under 3%)': '평지 (3% 미만)',
  'Climb (3–8%)': '오르막 (3–8%)',
  'Steep climb (8%+)': '급한 오르막 (8%+)',
  None: '없음',
  Day: '낮',
  Twilight: '어스름',
  Dark: '어두움',
  'Choose a departure date': '출발 날짜 선택',
  'Simulate route': '모의 주행',
  Simulate: '모의 주행',
  'See how the route will go, without using your location.':
    '내 위치를 사용하지 않고 경로가 어떻게 진행되는지 미리 봅니다.',
  Play: '재생',
  Pause: '일시 정지',
  'Playback speed': '재생 속도',
  'Position along the route': '경로에서의 위치',
  'Very high UV': '매우 높은 자외선',
  'Extreme UV': '위험한 자외선',
  Departure: '출발',
  Sunrise: '일출',
  Sunset: '일몰',
  Distance: '거리',
  Time: '시간',
  Arrival: '도착',
  Start: '출발지',
  Destination: '도착지',
  Via: '경유지',
  // Recorded activities (#156).
  'Recorded activity': '기록된 활동',
  // Share image (#45).
  'Route image': '경로 이미지',
  'For messages and social media': '메시지와 소셜 미디어용',
  'Share image': '이미지 공유',
  'Preview of the image': '이미지 미리보기',
  Format: '형식',
  'Day and departure': '날짜와 출발 시간',
  'The departure and the expected arrival': '출발 시간과 예상 도착 시간',
  'Start and destination': '출발지와 도착지',
  'Start and end': '시작과 끝',
  'The meeting point and where the route ends': '만나는 곳과 경로가 끝나는 곳',
  'Hide them to keep 500 m around each private':
    '숨기면 각 지점 주변 500 m가 보이지 않습니다',
  'Weather on the way': '이동 중 날씨',
  'The forecast Weather shows for this departure':
    "'날씨'에서 이 출발 시간에 표시하는 예보",
  'Open Weather with a departure to include it':
    "포함하려면 출발 시간을 정하고 '날씨'를 여세요",
  Climbs: '오르막',
  'Time in each speed band and the top speed': '속도 구간별 시간과 최고 속도',
  'Health data: average, highest and time in each band':
    '건강 데이터: 평균, 최고, 구간별 시간',
  'Average and time in each band': '평균과 구간별 시간',
  'From the elevation profile': '고도 그래프에서 가져옴',
  'This route has no climbs to show': '이 경로에는 표시할 오르막이 없습니다',
  'Open Elevation to include them': "포함하려면 '고도'를 여세요",
  'Message sent with it': '함께 보낼 메시지',
  'This route is too large for the page address. Reloading the page may lose your changes.':
    '경로가 너무 커서 페이지 주소에 담을 수 없습니다. 페이지를 새로 고치면 변경 사항이 사라질 수 있습니다.',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route or export a file.':
    '경로가 너무 커서 페이지 주소에 담을 수 없습니다. 페이지를 새로 고치면 변경 사항이 사라질 수 있으니 경로를 저장하거나 파일로 내보내세요.',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route.':
    '경로가 너무 커서 페이지 주소에 담을 수 없습니다. 페이지를 새로 고치면 변경 사항이 사라질 수 있으니 경로를 저장하세요.',
  'This route is too large for the page address. Reloading the page may lose your changes: export a file.':
    '경로가 너무 커서 페이지 주소에 담을 수 없습니다. 페이지를 새로 고치면 변경 사항이 사라질 수 있으니 파일로 내보내세요.',
  'Reloading may lose this route': '새로 고치면 이 경로가 사라질 수 있음',
  'This route is too long for a link. Share the file instead.':
    '경로가 너무 길어 링크로 만들 수 없습니다. 대신 파일을 공유하세요.',
  'Link not copied: route too long. Share the file instead.':
    '경로가 너무 길어 링크를 복사하지 못했습니다. 대신 파일을 공유하세요.',
  'Dismiss notification': '알림 닫기',
  'The link opens the route with its start and destination.':
    '링크를 열면 출발지와 도착지가 함께 표시됩니다.',
  'With its start and destination hidden, the route is too short to draw.':
    '출발지와 도착지를 숨기면 경로가 너무 짧아 그릴 수 없습니다.',
  'The image is made on this device. Only the map tiles of its view are loaded; nothing else is sent.':
    '이미지는 이 기기에서 만들어집니다. 보이는 부분의 지도 타일만 불러오며 다른 것은 보내지 않습니다.',
  Share: '공유',
  Download: '다운로드',
  'Expected arrival': '예상 도착',
  'On the way': '이동 중',
  Invitation: '초대',
  'no rain expected': '비 예보 없음',
  'Avg. heart rate': '평균 심박수',
  'Avg. power': '평균 파워',
  'Avg. cadence': '평균 케이던스',
  'Avg. temperature': '평균 온도',
  'time in each band': '구간별 시간',
  'Making the image…': '이미지를 만드는 중…',
  'The image could not be made.': '이미지를 만들지 못했습니다.',
  'Image download started.': '이미지 다운로드를 시작했습니다.',
  'Image download started. Its map is missing or incomplete.':
    '이미지 다운로드를 시작했습니다. 지도가 없거나 완전하지 않습니다.',
  'Image shared. Its map is missing or incomplete.':
    '이미지를 공유했습니다. 지도가 없거나 완전하지 않습니다.',
  'Moving time': '이동 시간',
  'Heart rate': '심박수',
  Cadence: '케이던스',
  Power: '파워',
  Temperature: '온도',
  Climb: '오르막',
  'Values shown': '표시할 값',
  HR: '심박',
  'L/R': '좌/우',
  'Grd.': '경사',
  'Power balance': '파워 균형',
  'Spd.': '속도',
  'Cad.': '회전수',
  'Pwr.': '파워',
  'Alt.': '고도',
  Clock: '시계',
  'Time of day': '시각',
  Altitude: '고도',
  'Highest point': '최고 지점',
  'Max. speed': '최고 속도',
  'Max. HR': '최고 심박수',
  'Max. cadence': '최고 케이던스',
  'Max. power': '최고 파워',
  Speed: '속도',
  Charts: '그래프',
  'Not recorded in this activity': '이 활동에 기록되지 않음',
  'Too little variation to color': '색으로 나타내기에는 변화가 너무 적음',
  'Use as route': '경로로 사용',
  'Close activity': '활동 닫기',
  'Play activity': '활동 재생',
  'Times and sensor values are read on this device only and are not saved.':
    '시간과 센서 값은 이 기기에서만 읽으며 저장하지 않습니다.',
  'Activity opened. Its times and values stay on this device.':
    '활동을 열었습니다. 시간과 값은 이 기기에만 남습니다.',
  'Activity closed. The planned route is as you left it.':
    '활동을 닫았습니다. 계획한 경로는 그대로 있습니다.',
  // Print route (#25).
  'Print route': '경로 인쇄',
  Booklet: '소책자',
  Pocket: '포켓판',
  Map: '지도',
  Gray: '회색',
  Line: '선',
  Color: '컬러',
  'Turn by turn': '회전별 안내',
  'Directions are not available for this route':
    '이 경로에는 경로 안내를 사용할 수 없습니다',
  'Loads the directions, as the Itinerary does':
    "'경로 안내'와 같은 안내를 불러옵니다",
  'Drawing the maps…': '지도를 그리는 중…',
  'Loading directions…': '경로 안내를 불러오는 중…',
  'PDF made without turns: directions are not available now.':
    '회전 안내 없이 PDF를 만들었습니다. 지금은 경로 안내를 사용할 수 없습니다.',
  '1 sheet, 8 pages': '종이 1장, 8쪽',
  descent: '하강 고도',
  'Elevation profile': '고도 그래프',
  Point: '지점',
  Passage: '통과',
  Roads: '도로',
  'Times at the average speed of': '다음 평균 속도 기준 시간:',
  'no stops': '정차 제외',
  Instruction: '안내',
  'The directions follow traffic rules.': '경로 안내는 교통 법규를 따릅니다.',
  'The forecast changes: check it again before leaving.':
    '예보는 바뀝니다. 출발 전에 다시 확인하세요.',
  Notes: '메모',
  Printed: '인쇄일',
  'Making the PDF…': 'PDF를 만드는 중…',
  // Crossings (#39).
  Crossings: '다리·터널 등',
  Bridge: '다리',
  Tunnel: '터널',
  Ferry: '페리',
  Toll: '통행료',
  Gate: '차단문',
  Border: '국경',
  bridge: '다리',
  bridges: '다리',
  tunnel: '터널',
  tunnels: '터널',
  ferry: '페리',
  ferries: '페리',
  toll: '통행료',
  tolls: '통행료',
  gate: '차단문',
  gates: '차단문',
  border: '국경',
  borders: '국경',
  'Loading crossings…': '다리·터널 등을 불러오는 중…',
  'Crossings unavailable.': '다리·터널 등을 사용할 수 없습니다.',
  'No connection. The crossings will load when the connection returns.':
    '연결이 없습니다. 연결되면 다리·터널 등을 불러옵니다.',
  'No crossing mapped on this route.':
    '이 경로에는 지도에 표시된 다리나 터널 등이 없습니다.',
  Attention: '주의',
  'Steep grade (8%+)': '급경사 (8%+)',
  'No surface data': '노면 데이터 없음',
  'Grades not checked: elevation unavailable.':
    '고도를 사용할 수 없어 경사도를 확인하지 못했습니다.',
  'Steep grades, unpaved roads and the dark': '급경사, 비포장도로, 어두운 구간',
  'No steep, unpaved or dark stretch on this route.':
    '이 경로에는 급경사, 비포장, 어두운 구간이 없습니다.',
  'No steep or unpaved stretch on this route.':
    '이 경로에는 급경사나 비포장 구간이 없습니다.',
  Shoulder: '갓길',
  'With shoulder': '갓길 있음',
  'Not mapped': '지도에 정보 없음',
  'No shoulder mapped on this route.':
    '이 경로에는 지도에 표시된 갓길이 없습니다.',
  'Loading shoulders…': '갓길을 불러오는 중…',
  'Shoulders unavailable.': '갓길을 사용할 수 없습니다.',
  'Shoulders are not available for a route this long.':
    '경로가 너무 길어 갓길을 사용할 수 없습니다.',
  'Surface is not available for a route this long.':
    '경로가 너무 길어 노면을 사용할 수 없습니다.',
  'Crossings are not available for a route this long.':
    '경로가 너무 길어 다리·터널 등을 사용할 수 없습니다.',
  'No connection. The shoulders will load when the connection returns.':
    '연결이 없습니다. 연결되면 갓길을 불러옵니다.',
  'A booklet or pocket book, as a PDF': '소책자나 포켓판을 PDF로 만들기',
  'Open Elevation to include it': "포함하려면 '고도'를 여세요",
  'Scan to open the route': '스캔하면 경로가 열립니다',
  sunset: '일몰',
  'from North': '북쪽에서',
  'from North-east': '북동쪽에서',
  'from East': '동쪽에서',
  'from South-east': '남동쪽에서',
  'from South': '남쪽에서',
  'from South-west': '남서쪽에서',
  'from West': '서쪽에서',
  'from North-west': '북서쪽에서',
  'Both sides, folded in half.': '양면 인쇄, 반으로 접기.',
  'Front only: fold, cut the middle, fold into a book.':
    '한 면만 인쇄: 접고 가운데를 잘라 책 모양으로 접기.',
  'Arrows: where the wind blows, thicker when stronger.':
    '화살표: 바람이 불어 가는 방향이며 강할수록 굵습니다.',
  'The PDF could not be made.': 'PDF를 만들지 못했습니다.',
  'PDF download started.': 'PDF 다운로드를 시작했습니다.',
  'PDF download started. A map in it is missing or incomplete.':
    'PDF 다운로드를 시작했습니다. 일부 지도가 없거나 완전하지 않습니다.',
  'PDF shared. A map in it is missing or incomplete.':
    'PDF를 공유했습니다. 일부 지도가 없거나 완전하지 않습니다.',
  'more cards: print as Booklet': '카드 더 있음: 소책자로 인쇄',
  'more steps: print as Booklet': '안내 더 있음: 소책자로 인쇄',
  'more stretches: print as Booklet': '구간 더 있음: 소책자로 인쇄',
  Stretch: '구간',
  'Grades and surface not loaded.': '경사도와 노면을 불러오지 않았습니다.',
  'Grades not loaded.': '경사도를 불러오지 않았습니다.',
  'Surface not loaded.': '노면을 불러오지 않았습니다.',
  'Tap Attention in the panel to include it':
    "포함하려면 패널에서 '주의'를 누르세요",
  'Surface, crossings and shoulders are printed once loaded on the map.':
    '노면, 다리·터널 등, 갓길은 지도에 불러온 뒤에 인쇄됩니다.',
  Experimental: '실험적 기능',
  'Auto (km)': '자동(km)',
  'Auto (mi)': '자동(mi)',
  'Auto (°C)': '자동(°C)',
  'Auto (°F)': '자동(°F)',
  Celsius: '섭씨(°C)',
  Fahrenheit: '화씨(°F)',
};
const patterns: Words['patterns'] = [
  [/^Edit favorite: (.+)$/, (name) => `즐겨찾기 편집: ${name}`],
  [/^Delete favorite: (.+)$/, (name) => `즐겨찾기 삭제: ${name}`],
  // The favorites an Undo brings back, and those it could not.
  [
    /^(?:Favorite|(\d+) favorites) deleted\.( Another could not be deleted\.)?$/,
    (n, failed) =>
      `즐겨찾기${n ? ` ${n}개` : ''}를 삭제했습니다.${failed ? ' 다른 1개는 삭제하지 못했습니다.' : ''}`,
  ],
  [
    /^(?=.)(?:(\d+) favorites? restored\.)?(?: ?Could not restore, name in use: (.+?)\.)?(?: ?Could not restore, storage failed: (.+)\.)?$/,
    (n, taken, failed) =>
      [
        n && `즐겨찾기 ${n}개를 복원했습니다.`,
        taken && `이름이 이미 사용 중이라 복원하지 못함: ${taken}.`,
        failed && `저장하지 못해 복원하지 못함: ${failed}.`,
      ]
        .filter(Boolean)
        .join(' '),
  ],
  [
    /^Imported (1 route|\d+ routes)(?: and (1 favorite|\d+ favorites))?\. Existing names were kept\.( Newer changes on your account, deletions included, prevail\.)?$/,
    (routes, favorites, account) => {
      const n = (text: string) => text.split(' ')[0];
      return `경로 ${n(routes)}개${favorites ? `와 즐겨찾기 ${n(favorites)}개` : ''}를 가져왔습니다. 기존 이름은 그대로 두었습니다.${account ? ' 삭제를 포함해 계정의 더 최근 변경 사항이 우선합니다.' : ''}`;
    },
  ],
  [/^Stop (\d+)$/, (n) => `경유지 ${n}`],
  // The share image's weather line (#45).
  [/^rain possible around (.+)$/, (time) => `${time}경 비 가능성`],
  // The wind's strength and relation to the route (`windText`).
  [
    /^(Light|Moderate|Strong|Very strong)(?: to (moderate|strong|very strong))? (headwind|tailwind|crosswind|wind)(, direction unavailable)?$/,
    (low, high, wind, unavailable) => {
      const strength: Record<string, string> = {
        light: '약한',
        moderate: '보통',
        strong: '강한',
        'very strong': '매우 강한',
      };
      const kind: Record<string, string> = {
        headwind: '맞바람',
        tailwind: '뒷바람',
        crosswind: '옆바람',
        wind: '바람',
      };
      const from = strength[low.toLowerCase()];
      const no = unavailable ? ', 방향 정보 없음' : '';
      // A range as what it is, after the wind: "맞바람(약함~보통)".
      const named = (word: string) => word.replace(/한$/, '함');
      return high
        ? `${kind[wind]}(${named(from)}~${named(strength[high])})${no}`
        : `${from} ${kind[wind]}${no}`;
    },
  ],
  [/^headwind around (.+)$/, (time) => `${time}경 맞바람`],
  // The sign at a maneuver (#135): its first destination and exit number.
  [/^toward (.+)$/, (place) => `${place} 방면`],
  [/^Exit ([0-9][0-9A-Za-z-]*)$/, (n) => `${n}번 출구`],
  // Spoken directions (`src/navigation-voice.ts`): distance words and the
  // maneuver's own translation, as a whole sentence.
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you will arrive\.$/,
    (d) => `목적지까지 ${spokenDistance(d)} 남았습니다.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you reach (.+)\.$/,
    (d, stop) =>
      `${spokenDistance(d)} 뒤 ${stop === 'Return to start' ? '출발지' : translate(stop, 'ko-KR').replace(/^경유지 (\d+)$/, '$1번 경유지')}에 도착합니다.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), (.+?)(?: onto (.+))?\.$/,
    (d, instruction, road) =>
      `${spokenDistance(d)} ${spokenInstruction(instruction, road, '앞')}.`,
  ],
  [
    /^(.+?)(?: onto (.+))? now\.$/,
    (instruction, road) => `지금 ${spokenInstruction(instruction, road)}.`,
  ],
  [
    /^Contains modified Copernicus Sentinel data (2016 & 2017|2025)$/,
    (year) =>
      `수정된 Copernicus Sentinel 데이터(${year.replace(' & ', '년, ')}년) 포함`,
  ],
  [/^Open saved route: (.*?)$/, (n) => `저장된 경로 열기: ${n}`],
  [/^Delete saved route: (.*?)$/, (n) => `저장된 경로 삭제: ${n}`],

  [
    // Numbers and units are joined by a no-break space (`withUnit`): \s.
    /^(.*?)\s(km\/h|mph), no stops$/,
    (n, u) => `${n}\u00a0${u}, 정차 제외`,
  ],
  [/^Location of point (\d+)$/, (n) => `지점 ${n}의 위치`],
  [/^Clear location of point (\d+)$/, (n) => `지점 ${n}의 위치 지우기`],
  [/^Results for point (\d+)$/, (n) => `지점 ${n}의 결과`],
  [/^Search of point (\d+)$/, (n) => `지점 ${n} 검색`],
  [
    /^Set (the start|the destination|stop (\d+)) on the map$/,
    (p, n) =>
      `지도에서 ${n ? `경유지 ${n} 지정` : p === 'the start' ? '출발지 지정' : '도착지 지정'}`,
  ],

  [
    /^Avoiding unpaved roads adds (.+)\.$/,
    (distance) => `비포장도로를 피하면 ${distance} 늘어납니다.`,
  ],
  [/^(.+) in the dark$/, (distance) => `어두운 구간 ${distance}`],
  [
    /^(Steep|Unpaved) (in|for) ([\d.,].*)$/,
    (kind, when, distance) => {
      const what = kind === 'Steep' ? '급경사' : '비포장';
      return when === 'in'
        ? `${distance} 앞 ${what}`
        : `${what} ${distance} 계속`;
    },
  ],
  [/^(\d+) steep grades?$/, (n) => `급경사 ${n}곳`],
  [/^([\d.,].*) unpaved$/, (distance) => `비포장 ${distance}`],
  [
    /^([\d.,].*) without surface data$/,
    (distance) => `노면 데이터 없음 ${distance}`,
  ],
  [/^([\d.,\s]+) requests$/, (n) => `요청 ${n}회`],
  [
    /^The last route came from (.+), the fallback\.$/,
    (router) => `마지막 경로는 대체 서비스인 ${router}에서 받았습니다.`,
  ],
  [
    /^The last route came from (.+)\.$/,
    (router) => `마지막 경로는 ${router}에서 받았습니다.`,
  ],
  [
    /^Shoulder: (.+) of the route \((.+)\); the rest not mapped\.$/,
    (share, length) =>
      `갓길: 경로의 ${share}(${length}), 나머지는 지도에 정보가 없습니다.`,
  ],
  [
    /^Leave by (.+) to arrive before sunset\.$/,
    (time) => `일몰 전에 도착하려면 ${time}까지 출발하세요.`,
  ],
  [
    /^Daylight at the start from (.+)\.$/,
    (time) => `출발지는 ${time}부터 밝습니다.`,
  ],
  [
    /^UV (\d+(?:–\d+)?) · (Low|Moderate|High|Very high|Extreme)$/,
    (value, category) =>
      `자외선 ${value} · ${({ Low: '낮음', Moderate: '보통', High: '높음', 'Very high': '매우 높음', Extreme: '위험' } as Record<string, string>)[category]}`,
  ],
  [
    /^(\S+\s(?:km|mi)) of (\S+\s(?:km|mi))$/,
    (done, all) => `${all} 중 ${done}`,
  ],
  // Recorded activities (#156).
  [/^max\. (.+)$/, (value) => `최고 ${value}`],
  [
    /^avg\. (.+) · max\. (.+)$/,
    (average, max) => `평균 ${average} · 최고 ${max}`,
  ],
  [/^Under (.+)$/, (value) => `${value} 미만`],
  [/^(.+) and over$/, (value) => `${value} 이상`],
  [
    /^(\S+)\s(bpm|W), max\. (\S+)$/,
    (n, unit, max) => `${n}\u00a0${unit}, 최고 ${max}`,
  ],
  [/^Stop of (\d+) min skipped$/, (n) => `${n}분 정지 건너뜀`],
  [/^total (.+)$/, (value) => `합계 ${value}`],
  // A duration, as src/units.ts writes it.
  [/^(\d+)\u00a0min$/, (m) => `${m}분`],
  [/^(\d+)h (\d+)\u00a0min$/, (h, m) => `${h}시간 ${m}분`],
  // Sunset and sunrise ahead while navigating, on screen and spoken.
  [/^Sunset in (\d+) min$/, (n) => `일몰까지 ${n}분`],
  [/^Sunrise in (\d+) min$/, (n) => `일출까지 ${n}분`],
  [/^Sunset in (\d+) minutes?\.$/, (n) => `${n}분 뒤에 해가 집니다.`],
  [/^About (-?[\d.,\s]+\s(?:m|ft))$/, (value) => `약 ${value}`],
  [
    /^Min (.+) · Max (.+) · Avg (.+)$/,
    (min, max, avg) => `최저 ${min} · 최고 ${max} · 평균 ${avg}`,
  ],
  [
    /^(.+) · (.+) · Gain so far (.+) · Loss so far (.+)$/,
    (at, ele, up, down) =>
      `${at} · ${ele} · 여기까지 상승 ${up} · 여기까지 하강 ${down}`,
  ],
  [
    /^Elevation gain (.+) · Elevation loss (.+)$/,
    (up, down) => `상승 고도 ${up} · 하강 고도 ${down}`,
  ],
  [
    /^Finding directions… (\d+)\/(\d+)$/,
    (a, b) => `경로 안내를 찾는 중… ${a}/${b}`,
  ],
  [
    /^(Weather|Elevation) usage limit reached\. Try again in (\d+)(s| min| h)\.$/,
    (kind, n, unit) =>
      `${kind === 'Weather' ? '날씨' : '고도'} 사용 한도에 도달했습니다. ${wait(n, unit)} 뒤에 다시 시도하세요.`,
  ],
  [/^Recalculate in (\d+) s$/, (n) => `${n}초 뒤 다시 계산`],
  // The account's last sync and its request limits (src/app/account/).
  [/^Synced at (.+)$/, (time) => `${time}에 동기화됨`],
  [
    /^([\d.,\s]+|< 1) KB of ([\d.,\s]+) KB$/,
    (used, limit) => `${limit}\u00a0KB 중 ${used}\u00a0KB`,
  ],
  [
    /^less than 1 KB of ([\d.,\s]+) KB$/,
    (limit) => `${limit}\u00a0KB 중 1\u00a0KB 미만`,
  ],
  [
    /^(\d+) items could not be read here and are in the file as stored\.$/,
    (n) =>
      `항목 ${n}개를 여기에서 읽을 수 없어 저장된 그대로 파일에 넣었습니다.`,
  ],
  [
    /^(\d+) items only on this device$/,
    (n) => `항목 ${n}개가 이 기기에만 있음`,
  ],
  [
    /^(\d+) routes only on this device$/,
    (n) => `경로 ${n}개가 이 기기에만 있음`,
  ],
  [
    /^(\d+) places only on this device$/,
    (n) => `장소 ${n}개가 이 기기에만 있음`,
  ],
  [
    /^(\d+) routes on the account could not be read$/,
    (n) => `계정의 경로 ${n}개를 읽을 수 없음`,
  ],
  [
    /^(\d+) places on the account could not be read$/,
    (n) => `계정의 장소 ${n}개를 읽을 수 없음`,
  ],
  [
    /^(\d+) items on the account could not be read$/,
    (n) => `계정의 항목 ${n}개를 읽을 수 없음`,
  ],
  [/^Last checked at (.+)$/, (time) => `마지막 확인: ${time}`],
  [
    /^Last checked on (.+) at (.+)$/,
    (date, time) => `마지막 확인: ${date} ${time}`,
  ],
  [/^Sync warning: (.*?)$/, (n) => `동기화 경고: ${n}`],
  [/^Last synced at (.+)$/, (time) => `마지막 동기화: ${time}`],
  [
    /^Last synced on (.+) at (.+)$/,
    (date, time) => `마지막 동기화: ${date} ${time}`,
  ],
  [/^Synced on (.+) at (.+)$/, (date, time) => `${date} ${time}에 동기화됨`],
  // New code's countdown, and its notice, which ends with a period.
  [
    /^New code in (\d+)s(\.?)$/,
    (n, end) => `${n}초 뒤 새 코드 요청 가능${end}`,
  ],
  [
    /^Too many codes were requested\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) =>
      `코드를 너무 많이 요청했습니다. ${wait(n, unit)} 뒤에 다시 시도하세요.`,
  ],
  [
    /^Too many attempts\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) =>
      `시도 횟수가 너무 많습니다. ${wait(n, unit)} 뒤에 다시 시도하세요.`,
  ],
  [/^Step (\d+) of (\d+)$/, (a, b) => `${b}단계 중 ${a}단계`],
  [/^(\d) of (\d)$/, (a, b) => `${a}/${b}`],
  [
    /^We sent a code to (.+)\. It is valid for 10 minutes\.$/,
    (email) => `${email} 주소로 코드를 보냈습니다. 10분 동안 유효합니다.`,
  ],
  [/^Climbs \((\d+)\)$/, (n) => `오르막 (${n})`],
  [/^Roundabout, exit (\d+)$/, (n) => `회전교차로, ${n}번째 출구`],
  [
    /^Weather sampled at (\d+) of (\d+) stops\.$/,
    (a, b) => `지점 ${b}개 중 ${a}개의 날씨입니다.`,
  ],
  [/^Point (\d+)$/, (n) => `지점 ${n}`],
  [
    /^Move the map to place point (\d+)$/,
    (n) => `지도를 움직여 지점 ${n}의 위치를 정하세요`,
  ],
  [
    /^(\d+) more samples? here(, none worse)?$/,
    (n, none) => `여기에 ${n}개 더 있음${none ? ', 더 나쁜 것은 없음' : ''}`,
  ],
  [/^(\d+) of (\d+) with alerts$/, (a, b) => `${b}개 중 ${a}개에 위험 알림`],
  [
    /^(\d+) points far from the track were not imported\.$/,
    (n) => `트랙에서 먼 지점 ${n}개를 가져오지 않았습니다.`,
  ],
  [
    /^(\d+) points past the 50-point limit were not imported\.$/,
    (n) => `50개 한도를 넘은 지점 ${n}개를 가져오지 않았습니다.`,
  ],
  [
    /^(Route ready\. )?Off the road: (.*?)\.( The route uses the nearest road\.)?$/,
    (ready, p, nearest) =>
      `${ready ? '경로가 준비되었습니다. ' : ''}도로에서 벗어남: ${p.replaceAll('point ', '지점 ')}.${nearest ? ' 경로는 가장 가까운 도로를 사용합니다.' : ''}`,
  ],
  [
    /^Route imported, without (\d+) points? of the file\. Edits recalculate only the changed sections\.$/,
    (n) =>
      `파일의 지점 ${n}개를 빼고 경로를 가져왔습니다. 편집하면 바뀐 구간만 다시 계산합니다.`,
  ],

  [/^1 local road section · (.+)$/, (d) => `이면도로 1구간 · ${d}`],
  [
    /^This route cannot be followed exactly in (\d+) places:$/,
    (n) => `이 경로는 ${n}곳에서 그대로 따라갈 수 없습니다:`,
  ],
  [/^(\d+) local road sections · (.+)$/, (n, d) => `이면도로 ${n}구간 · ${d}`],
  [/^Itinerary \((\d+)\)$/, (n) => `경로 안내 (${n})`],

  [/^(\d+) points$/, (n) => `지점 ${n}개`],
  [/^(\d+) points at this place$/, (n) => `이 장소에 지점 ${n}개`],
  [/^(\d+) points close together$/, (n) => `가까이 있는 지점 ${n}개`],
  [/^See the (\d+) points$/, (n) => `지점 ${n}개 보기`],
  // The printed route's counts.
  [
    /^(\d+) (bridge|tunnel|ferry|ferrie|toll|gate|border)s?$/,
    (n, kind) =>
      ({
        bridge: `다리 ${n}개`,
        tunnel: `터널 ${n}개`,
        toll: `요금소 ${n}곳`,
        gate: `차단문 ${n}개`,
        border: `국경 ${n}곳`,
      })[kind] ?? `페리 ${n}개`,
  ],
  [
    /^\+(\d+) more (cards|steps|stretches): print as Booklet$/,
    (n, what) =>
      `${({ cards: '카드', steps: '안내', stretches: '구간' } as Record<string, string>)[what]} ${n}개 더 있음: 소책자로 인쇄`,
  ],
  [/^(\d+) crossings here$/, (n) => `여기에 다리·터널 등 ${n}개`],
  [/^(\d+) instructions$/, (n) => `안내 ${n}개`],
  [
    /^(\d+) stretch(?:es)?(; grades and surface once loaded)?$/,
    (n, partial) =>
      `구간 ${n}개${partial ? ', 경사도와 노면은 불러온 뒤 표시' : ''}`,
  ],
  [
    /^(\d+) (?:sheet|sheets), (\d+) pages$/,
    (n, pages) => `종이 ${n}장, ${pages}쪽`,
  ],
  [/^at ([\d.,]+\s(?:km\/h|mph))$/, (speed) => `${speed} 기준`],
  [/^Set point (\d+)\.$/, (n) => `지점 ${n}의 위치를 정하세요.`],
  [/^Stop · (.+)$/, (at) => `경유지 · ${at}`],
  [/^Select point (\d+)$/, (n) => `지점 ${n} 선택`],
  [/^Remove point (\d+)$/, (n) => `지점 ${n} 제거`],
  [/^Move point (\d+)$/, (n) => `지점 ${n} 이동`],
  [/^(\d+)\. (Start|Destination|Via)$/, (n, kind) => `${n}. ${ko[kind]}`],
];
/** How long to wait. */
const wait = (n: string, unit: string) =>
  `${n}${{ s: '초', min: '분', h: '시간' }[unit.trim()] ?? unit}`;
/** A spoken distance: the unit word translated, next to its number. */
function spokenDistance(distance: string): string {
  const words: Record<string, string> = {
    meters: '미터',
    kilometers: '킬로미터',
    feet: '피트',
    miles: '마일',
  };
  return distance.replace(/\s*([a-z]+)$/, (_, w: string) => `${words[w] ?? w}`);
}
const ORDINALS = [
  '첫',
  '두',
  '세',
  '네',
  '다섯',
  '여섯',
  '일곱',
  '여덟',
  '아홉',
  '열',
];
/**
 * A maneuver instruction to be spoken: what the banner shortens, as a whole
 * sentence, with the road before it: "세종대로 방면으로 우회전하세요".
 */
function spokenInstruction(
  instruction: string,
  road?: string,
  ahead = '',
): string {
  const source = instruction.charAt(0).toUpperCase() + instruction.slice(1);
  const words = translate(source, 'ko-KR')
    .replace(/^([좌우]회전|유턴|직진|합류)$/, '$1하세요')
    .replace(/^급우회전$/, '오른쪽으로 크게 꺾으세요')
    .replace(/^급좌회전$/, '왼쪽으로 크게 꺾으세요')
    .replace(/^((?:약간 )?(?:왼쪽|오른쪽))$/, '$1으로 가세요')
    .replace(/^(왼쪽|오른쪽) 합류$/, '$1으로 합류하세요')
    .replace(/^(왼쪽|오른쪽) 길 유지$/, '$1 길로 계속 가세요')
    .replace(/^직진 유지$/, '계속 직진하세요')
    .replace(/^페리 이용하기$/, '페리를 이용하세요')
    .replace(/^계속 진행$/, '계속 진행하세요')
    .replace(/^((?:왼쪽|오른쪽) )?램프$/, '$1램프로 가세요')
    .replace(/^((?:왼쪽|오른쪽) )?출구$/, '$1출구로 나가세요')
    .replace(/^(.+)번 출구$/, '$1번 출구로 나가세요')
    .replace(/^회전교차로$/, '회전교차로로 들어가세요')
    .replace(/^회전교차로 진출$/, '회전교차로를 빠져나가세요')
    .replace(
      /^회전교차로, (\d+)번째 출구$/,
      (_, n: string) =>
        `회전교차로에서 ${ORDINALS[Number(n) - 1] ?? n}${Number(n) > 10 ? '번째' : ' 번째'} 출구로 나가세요`,
    );
  // "90미터 앞 회전교차로에서 호수길 방면 두 번째 출구로 나가세요".
  if (words.startsWith('회전교차로에서 '))
    return `${ahead && `${ahead} `}${road ? words.replace('에서 ', `에서 ${road} 방면 `) : words}`;
  const way = road
    ? `${road} 방면${/으로|로 /.test(words) ? ',' : '으로'} `
    : '';
  return `${ahead && `${ahead}에서 `}${way}${words}`;
}
export const dictionary: Words = { words: ko, patterns };
