import { translate, type Words } from '../../dictionary';

/**
 * The app in Simplified Chinese, by its English source, with the title and the
 * description of every page, addressing the reader as 你. Glossary (one term per
 * concept): 路线 is the route, 轨迹 the track of a file, 路线 also the TCX
 * and FIT course; 路线指示 both the directions and the tab that lists them, 转弯
 * the turns a device announces. 起点 / 终点 / 途经点 are the points, which are
 * 地点, and 出发时间 the departure. 海拔 is the elevation, 爬升 its gain, 爬坡 the
 * climbs and 坡度 the grade; 路面 the surface, 桥隧渡口 the Crossings coloring
 * (bridges, tunnels, ferries), 路肩 the shoulder, 注意事项 the Attention notice,
 * 备份 the saved routes and favorites file. What the app shows is quoted in the
 * pages between 「 and 」, as in Traditional Chinese. A space goes between Chinese
 * and Latin letters or digits, and none beside a full-width mark.
 */
const zhHans: Record<string, string> = {
  // The titles and the descriptions of the pages (src/seo.ts).
  'Nautavo: Route Planner & GPX Export': 'Nautavo: 路线规划与 GPX 导出',
  'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, then print, share or download GPX.':
    '沿真实道路规划路线，导入 GPX、FIT 或 TCX，回放活动，查看天气、海拔、路面和桥隧渡口，然后打印、分享或下载 GPX。',
  'Nautavo: Route Planner': 'Nautavo: 路线规划',
  'Nautavo: Saved': 'Nautavo: 已保存',
  'Nautavo: My account': 'Nautavo: 我的账户',
  'Nautavo: Settings': 'Nautavo: 设置',
  'Nautavo: Route Planning & GPX Help': 'Nautavo: 路线规划与 GPX 帮助',
  'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.':
    '了解如何规划和编辑路线，导入 GPX、FIT 和 TCX，回放活动，查看天气、海拔、路面和桥隧渡口，以及打印、导航和分享路线。',
  "Nautavo: What's New": 'Nautavo: 新功能',
  'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.':
    '看看 Nautavo 最近的变化：路线规划和 GPX 导出的主要新功能与改进，按时间从新到旧排列，并可查看更早的月份。',
  "Nautavo: What's New in December 2026": 'Nautavo: 2026 年 12 月的新功能',
  'The main changes in Nautavo in December 2026: the new home page, the account with sync, the address search, Attention, and a clearer map and weather.':
    'Nautavo 在 2026 年 12 月的主要变化：新首页、可同步的账户、地址搜索、注意事项，以及更清晰的地图和天气。',
  "Nautavo: What's New in November 2026": 'Nautavo: 2026 年 11 月的新功能',
  'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.':
    'Nautavo 在 2026 年 11 月的主要变化：首个版本、导航、收藏地点、已记录的活动、打印路线、桥隧渡口等。',
  'Nautavo: A Komoot Alternative for Route Planning':
    'Nautavo: 规划路线的 Komoot 替代选择',
  'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.':
    '并排比较 Nautavo 与 Komoot：路线规划，GPX、FIT 和 TCX 导入，天气、海拔、打印、导航，以及如何换用。',
  'Nautavo: Route Planners Compared': 'Nautavo: 路线规划工具对比',
  'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.':
    '对比 Nautavo、Komoot、Strava、Ride with GPS 和 Plotaroute：路线规划、文件导入与导出、天气、海拔、离线地图和导航。',
  'Nautavo: How to Create a GPX File': 'Nautavo: 如何创建 GPX 文件',
  'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.':
    '用你在地图上规划的路线创建 GPX 文件：添加地点，检查路线，将完整轨迹导出为 GPX，或导出带转弯提示的 TCX 和 FIT 路线。',
  'Nautavo: How to Plan a Cycling Route': 'Nautavo: 如何规划骑行路线',
  'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.':
    '沿真实道路规划骑行路线，查看途经时的天气、爬坡、路面和桥隧渡口，然后导出、打印或分享。',
  'Nautavo: Privacy': 'Nautavo: 隐私',
  'What Nautavo keeps on your device and in your account, what it sends to routing, search, weather and map services, and how visits are counted.':
    'Nautavo 在你的设备和账户中保存什么，向路线、搜索、天气和地图服务发送什么，以及如何统计访问。',
  'Nautavo: Terms of Use': 'Nautavo: 使用条款',
  'The terms for using Nautavo: a route planner offered as it is, the account and its sync, map data and services, and the traffic rules on the way.':
    'Nautavo 的使用条款：按现状提供的路线规划工具、账户及其同步、地图数据与服务，以及途中的交通规则。',
  Navigate: '导航',
  'Start navigation': '开始导航',
  'End navigation': '结束导航',
  End: '结束',
  // A waypoint of a file without a name.
  Stop: '途经点',
  Navigation: '导航',
  'Before you go': '出发前',
  'Navigation is still being tested and can go wrong, especially without signal. For long trips, you can':
    '导航仍在测试中，可能会出错，尤其是在没有信号时。长途出行时，你可以',
  'export the route': '导出路线',
  'to a navigation app.': '，用导航应用打开。',
  'Continue navigation?': '继续导航？',
  'The page reloaded during navigation. Continue on the same route?':
    '导航过程中页面重新加载了。要继续同一条路线吗？',
  'Continue navigation': '继续导航',
  'Not now': '暂不',
  'Avoid handling the phone while moving: use a mount in view and check the route before you leave.':
    '移动时请勿手持手机：把手机固定在视线范围内的支架上，并在出发前检查路线。',
  'Keep this tab open and the screen on, or the browser stops following you.':
    '请保持此标签页打开、屏幕常亮，否则浏览器会停止跟踪你的位置。',
  "Don't show this notice again": '不再显示此提示',
  'Show the start notice': '显示开始提示',
  'Off the route, a way back is recalculated when online; turn it off to follow the planned track exactly.':
    '偏离路线时，联网后会重新计算返回的路；如需严格按规划的轨迹行进，请关闭此项。',
  'Recalculate off route': '偏离路线时重新计算',
  'Automatic recalculation on': '自动重新计算已开启',
  'Turn off': '关闭',
  Then: '然后',
  'You have arrived': '你已到达',
  'Weak GPS signal': 'GPS 信号弱',
  'Waiting for GPS': '正在等待 GPS',
  'Route overview': '路线全览',
  'Re-center': '回到当前位置',
  'North up': '正北朝上',
  'Compass imprecise. Move the phone in a figure 8.':
    '指南针不准。请拿着手机画「8」字。',
  'This browser cannot draw the map. The panel still plans and exports the route.':
    '此浏览器无法绘制地图。面板仍可规划和导出路线。',
  'The map could not be loaded. The route still shows.':
    '无法加载地图。路线仍会显示。',
  'Terrain Tiles by Mapzen on AWS Open Data':
    'Mapzen 的 Terrain Tiles，来自 AWS Open Data',
  'Elevation sources: SRTM, GMTED2010, ETOPO1 and others':
    '海拔数据来源：SRTM、GMTED2010、ETOPO1 等',
  'This browser cannot draw the map. Follow the directions.':
    '此浏览器无法绘制地图。请按路线指示行进。',
  'Back to route': '返回路线',
  'Which way are you going?': '你要往哪个方向走？',
  'Recalculate route': '重新计算路线',
  'Recalculating…': '正在重新计算…',
  'Route recalculated': '已重新计算路线',
  'Could not recalculate the route': '无法重新计算路线',
  'Off the route': '偏离路线',
  'You have arrived.': '你已到达。',
  'You are off the route.': '你已偏离路线。',
  'Back on the route.': '已回到路线。',
  'Route recalculated.': '已重新计算路线。',
  'Navigation started.': '导航已开始。',
  'Speak the directions': '语音播报路线指示',
  Development: '开发',
  Build: '构建',
  'Show Turnstile while it checks': '验证时显示 Turnstile',
  'Voice on': '语音已开启',
  'Voice off': '语音已关闭',
  'Upcoming turns': '接下来的转弯',
  Now: '现在',
  'Place or coordinates': '地点或坐标',
  'Your location is not available.': '无法获取你的位置。',
  'Search is unavailable right now.': '搜索暂时不可用。',
  'Choose the place from the search, or paste coordinates.':
    '请从搜索结果中选择地点，或粘贴坐标。',
  Place: '地点',
  'Edit favorite': '编辑收藏',
  'Shared without elevation.': '已分享，不含海拔。',
  'Favorite saved on this device.': '收藏已保存到此设备。',
  'Could not save the favorite on this device.': '无法将收藏保存到此设备。',
  'This point': '此地点',
  'E.g. Corner bakery': '例如：街角面包店',
  Icon: '图标',
  Home: '家',
  Work: '公司',
  Favorite: '收藏',
  Save: '保存',
  Name: '名称',
  'Favorite deleted.': '已删除收藏。',
  'Could not access favorites.': '无法访问收藏。',
  Backup: '备份',
  'Backup not saved': '备份未保存',
  'Backup download started.': '已开始下载备份。',
  'Account data download started.': '已开始下载账户数据。',
  'Signed out on this device. Keep this page open: the account ends the session once you are online.':
    '已在此设备上退出登录。请保持此页面打开：联网后账户会结束此次登录。',
  'Local route storage is blocked by another tab.':
    '本地路线存储被另一个标签页占用。',
  'All data was read. Tap Save backup again.':
    '所有数据均已读取。请再次点按「保存备份」。',
  'Could not read all data. No backup was saved.':
    '无法读取所有数据。未保存备份。',
  'No favorites. Add one here.': '没有收藏。在这里添加一个吧。',
  'Add favorite': '添加收藏',
  'Favorite places': '收藏地点',
  Favorites: '收藏',
  'Name the favorite before saving.': '请先为收藏命名再保存。',
  'Invalid favorite place.': '收藏地点无效。',
  'This favorite was deleted in another tab.': '此收藏已在另一个标签页中删除。',
  'A favorite with this name already exists.': '已有同名的收藏。',
  'A favorite with this name already exists. Replace it or use another name?':
    '已有同名的收藏。要替换它，还是使用其他名称？',
  'Use another name': '使用其他名称',
  'Replace favorite': '替换收藏',
  'Favorite restored.': '已恢复收藏。',
  'A saved route with this name already exists.': '已有同名的已保存路线。',
  'Saved route restored.': '已恢复保存的路线。',
  'Invalid favorite in the backup.': '备份中有无效的收藏。',
  'Straight line, not by road': '直线距离，非道路距离',
  'No map. The route and your position still show.':
    '没有地图。路线和你的位置仍会显示。',
  'Navigation needs location, which this browser does not offer here.':
    '导航需要位置信息，而此浏览器在这里不提供。',
  'This needs a connection. Try again when you are back online.':
    '此操作需要联网。请在恢复连接后重试。',
  'No connection. The route on screen is kept; calculate it again when you are back online.':
    '没有网络连接。屏幕上的路线已保留；恢复连接后请重新计算。',
  'No connection. The route will be calculated when the connection returns.':
    '没有网络连接。恢复连接后将计算路线。',
  'No connection. The weather will load when the connection returns.':
    '没有网络连接。恢复连接后将加载天气。',
  'No connection. The elevation will load when the connection returns.':
    '没有网络连接。恢复连接后将加载海拔。',
  'No connection. The surface will load when the connection returns.':
    '没有网络连接。恢复连接后将加载路面。',
  'No connection. Directions will be added when the connection returns.':
    '没有网络连接。恢复连接后将添加路线指示。',
  'You are offline. The route on screen and saved routes still work; routing, search, weather, elevation and surface need a connection.':
    '你处于离线状态。屏幕上的路线和已保存的路线仍可使用；路线计算、搜索、天气、海拔和路面需要联网。',
  'View weather': '查看天气',
  'Show on map': '在地图上显示',
  Weather: '天气',
  'Wind toward': '风吹向',
  'Zoom in to see them': '放大即可查看',
  'Zoom in to separate them': '放大即可分开显示',
  North: '北',
  'North-east': '东北',
  East: '东',
  'South-east': '东南',
  South: '南',
  'South-west': '西南',
  West: '西',
  'North-west': '西北',
  'Calm wind': '无风',
  'Wind unavailable': '风力数据不可用',
  'Departure must be within the last 90 days.': '出发时间必须在最近 90 天内。',
  'No alert': '无预警',
  Rain: '雨',
  'Weather along the route': '沿途天气',
  'Loading weather…': '正在加载天气…',
  'Weather data license: CC BY 4.0': '天气数据许可：CC BY 4.0',
  'Try again': '重试',
  'Updating weather…': '正在更新天气…',
  'Passage times exceed the fetched interval.': '途经时间超出已获取的时段。',
  'Weather data by Open-Meteo': '天气数据来自 Open-Meteo',
  'Passage times and risk summaries calculated by Nautavo.':
    '途经时间和风险摘要由 Nautavo 计算。',
  'Automatic departure': '自动设置出发时间',
  'Choose departure': '选择出发时间',
  'Choose a departure to see the weather along the route.':
    '选择出发时间即可查看沿途天气。',
  'Choose a departure date and time.': '请选择出发日期和时间。',
  'Departure and arrival, including the weather margin, must fit within the 16-day forecast.':
    '出发和到达时间（含天气余量）必须在 16 天预报范围内。',
  'Calculate or import a route first.': '请先计算或导入路线。',
  'Weather service returned an invalid response.': '天气服务返回了无效的响应。',
  'Weather usage limit reached.': '天气服务已达到使用上限。',
  'Elevation usage limit reached.': '海拔服务已达到使用上限。',
  'Weather unavailable. Try again.': '无法获取天气。请重试。',
  'Weather request timed out. Try again.': '天气请求超时。请重试。',
  'Weather network error. Check your connection and try again.':
    '天气请求出现网络错误。请检查连接后重试。',
  Thunderstorm: '雷暴',
  'Heavy rain': '大雨',
  'Rain risk': '有雨风险',
  'Light rain likely': '可能有小雨',
  'Fog / low visibility': '雾／能见度低',
  'Strong wind gusts': '强阵风',
  'Cold / possible ice': '寒冷／可能结冰',
  'Extreme heat': '酷热',
  'Some weather data unavailable': '部分天气数据不可用',
  'Clear sky': '晴',
  'Mainly clear': '大致晴朗',
  'Partly cloudy': '局部多云',
  Overcast: '阴',
  Fog: '雾',
  'Freezing fog': '冻雾',
  'Light drizzle': '小毛毛雨',
  'Moderate drizzle': '中等毛毛雨',
  'Dense drizzle': '密集毛毛雨',
  'Freezing drizzle': '冻毛毛雨',
  'Light rain': '小雨',
  'Moderate rain': '中雨',
  'Freezing rain': '冻雨',
  'Light snow': '小雪',
  'Moderate snow': '中雪',
  'Heavy snow': '大雪',
  'Snow grains': '米雪',
  'Rain showers': '阵雨',
  'Heavy rain showers': '强阵雨',
  'Snow showers': '阵雪',
  'Thunderstorm with hail': '雷暴伴冰雹',
  'Weather unavailable': '无法获取天气',
  'Layers and analyses': '图层与分析',
  'Base map': '底图',
  Itinerary: '路线指示',
  Language: '语言',
  Route: '路线',
  'Or start from': '或用以下方式开始',
  'Import a file': '导入文件',
  'Mark the exact spot': '标记准确位置',
  'Move the map to mark the exact spot': '移动地图来标记准确位置',
  'Address, place or coordinates': '地址、地点或坐标',
  'Address or place': '地址或地点',
  'Results near the map': '地图附近的结果',
  'Results near you or the map': '你或地图附近的结果',
  'Other regions': '其他地区',
  Results: '结果',
  Coordinates: '坐标',
  'Search in another region': '在其他地区搜索',
  'Number not found': '未找到门牌号',
  Back: '返回',
  'You are offline. The search needs a connection.':
    '你处于离线状态。搜索需要联网。',
  'The search is busy. Wait a moment and try again.':
    '搜索服务繁忙。请稍候再试。',
  'Place the start with the crosshair': '用十字准星设置起点',
  'Plan a route': '规划路线',
  'GPX, FIT or TCX': 'GPX、FIT 或 TCX',
  Standard: '标准',
  Topographic: '地形',
  Satellite: '卫星',
  'Share GPX': '分享 GPX',
  'Map point': '地图上的点',
  'Suggestions unavailable. Press Enter to search addresses.':
    '搜索建议不可用。按 Enter 键搜索地址。',
  'No suggestions found. Press Enter to search addresses.':
    '没有找到建议。按 Enter 键搜索地址。',
  'The route already has 50 points.': '路线已有 50 个地点。',
  'Route panel': '路线面板',
  'Map credits': '地图来源说明',
  '© OpenStreetMap contributors': '© OpenStreetMap 贡献者',
  Close: '关闭',
  'Open near me': '在我附近打开',
  'Use my location': '使用我的位置',
  'Full screen': '全屏',
  'Location requires HTTPS. Open the secure site or choose a point on the map.':
    '位置功能需要 HTTPS。请打开安全网站，或在地图上选择一个点。',
  'This browser does not support location. Choose a point on the map.':
    '此浏览器不支持位置功能。请在地图上选择一个点。',
  'Finding your location…': '正在获取你的位置…',
  'Location permission denied. Allow location in your browser site settings, then try again. You can still plan routes without GPS.':
    '位置权限被拒绝。请在浏览器的网站设置中允许位置访问，然后重试。没有 GPS 也可以规划路线。',
  'Location timed out. Move to an open area and try again, or choose a point on the map.':
    '获取位置超时。请移到开阔处重试，或在地图上选择一个点。',
  'Location unavailable. Check your device location settings or choose a point on the map.':
    '无法获取位置。请检查设备的位置设置，或在地图上选择一个点。',
  Help: '帮助',
  'Terms of use': '使用条款',
  'Save route': '保存路线',
  Export: '导出',
  Ascent: '爬升',
  Show: '显示',
  'Show ascent': '显示爬升',
  'No departure': '未设出发时间',
  'Main roads': '主要道路',
  'Avoid unpaved': '避开未铺装路面',
  'Avoid unpaved roads': '避开未铺装道路',
  'This route may use unpaved roads.': '此路线可能会经过未铺装道路。',
  'This route uses a ferry.': '此路线需要乘坐渡轮。',
  'Take the ferry': '乘坐渡轮',
  'Allow unpaved roads': '允许未铺装道路',
  'Longer than the daylight at this speed.': '按此速度，行程比白昼时间更长。',
  // Services in Settings (#51), only in a development build.
  Services: '服务',
  Routes: '路线',
  Search: '搜索',
  Failed: '失败',
  Refused: '被拒绝',
  'Route too long': '路线过长',
  'No road near a point': '某个地点附近没有道路',
  'No route between the points': '地点之间没有路线',
  Limit: '上限',
  Offline: '离线',
  'Not used': '未使用',
  Fallback: '备用',
  map: '地图',
  relief: '地形起伏',
  satellite: '卫星',
  'up to 1 per second': '每秒最多 1 次',
  'moderate use': '适度使用',
  'no limit': '无限制',
  'no published limit': '未公布限制',
  '1 request': '1 次请求',
  Minute: '每分钟',
  Hour: '每小时',
  'Coordinates for weather and elevation on this page, as Open-Meteo counts them; the app stops just below its free limits.':
    '此页面上用于天气和海拔的坐标数，按 Open-Meteo 的方式计算；应用会在即将达到其免费上限时停止。',
  to: '至',
  'Name the route to save it.': '请为路线命名以便保存。',
  'Route file': '路线文件',
  'File format': '文件格式',
  'For any app or device': '适用于任何应用或设备',
  'Announces the turns on GPS devices': '在 GPS 设备上播报转弯',
  'For Garmin, Wahoo and similar devices': '适用于 Garmin、Wahoo 等设备',
  Send: '发送',
  'Recalculated when opened': '打开时会重新计算',
  'Update saved route': '更新已保存的路线',
  'Saved routes': '已保存的路线',
  'No saved routes': '没有已保存的路线',
  'Save a route to find and open it again here.':
    '保存路线后，可以在这里再次找到并打开。',
  Open: '打开',
  'Download GPX': '下载 GPX',
  Delete: '删除',
  'Save backup': '保存备份',
  'Import backup': '导入备份',
  // The optional account (src/app/account/).
  'My account': '我的账户',
  'Sent to': '已发送至',
  'Edit email': '修改邮箱',
  Next: '下一步',
  'Type DELETE to confirm': '输入「删除」以确认',
  DELETE: '删除',
  Email: '邮箱',
  'Send code': '发送验证码',
  'Wait for the check…': '请等待验证…',
  'Enter the code we sent to your email': '输入我们发送到你邮箱的验证码',
  'Confirm code': '确认验证码',
  'Check the code and type it again.': '请检查验证码并重新输入。',
  'Could not check the code. Check your connection and type it again.':
    '无法核对验证码。请检查连接后重新输入。',
  'Too many attempts. Try again later.': '尝试次数过多。请稍后再试。',
  'Too many codes were requested. Try again later.':
    '请求验证码的次数过多。请稍后再试。',
  'By signing in you accept the': '登录即表示你接受',
  Terms: '使用条款',
  'and the': '和',
  'Privacy notice': '隐私声明',
  'Sign in': '登录',
  'New code': '重新发送',
  'A code was sent to this email less than a minute ago.':
    '不到一分钟前已向此邮箱发送过验证码。',
  'Code sent.': '验证码已发送。',
  'Download my account data': '下载我的账户数据',
  'Keep a copy before deleting': '删除前先保留一份副本',
  'Sign out': '退出登录',
  'Routes stay on this device': '路线会保留在此设备上',
  'Sync now': '立即同步',
  'Needs a connection': '需要联网',
  'Did not finish. Try again.': '未完成。请重试。',
  'Too many requests. Try later.': '请求过多。请稍后再试。',
  'Sync active in another tab': '另一个标签页正在同步',
  'Another tab was syncing': '另一个标签页刚才在同步',
  'Some changes not synced': '部分更改未同步',
  'Account space': '账户空间',
  'Not known yet': '尚不清楚',
  'Delete account': '删除账户',
  'Delete account?': '删除账户？',
  'Deletion is permanent. Before you continue, check what changes.':
    '删除后无法恢复。继续之前，请先了解会有哪些变化。',
  'On the account': '账户中',
  'The account and its synced routes and favorites will be deleted.':
    '账户及其同步的路线和收藏将被删除。',
  'On this device': '此设备上',
  'The copies already saved in this browser stay.':
    '已保存在此浏览器中的副本会保留。',
  "Ask for a one-time code to confirm that you have access to the account's email.":
    '请获取一次性验证码，以确认你能使用此账户的邮箱。',
  'Account email': '账户邮箱',
  '6-digit code': '6 位验证码',
  'Send a new code': '发送新验证码',
  'Checking the code…': '正在核对验证码…',
  'Deletion is permanent. It erases the account and its synced routes and favorites.':
    '删除后无法恢复。账户及其同步的路线和收藏都会被清除。',
  'The confirmation expired. Ask for a new code.':
    '确认已过期。请获取新的验证码。',
  'Account deleted': '账户已删除',
  'Your session has ended. The routes and favorites already in this browser are still in Saved.':
    '你的登录已结束。此浏览器中原有的路线和收藏仍在「已保存」中。',
  'Go to Saved': '前往「已保存」',
  Privacy: '隐私',
  'Could not confirm whether the account was deleted.':
    '无法确认账户是否已删除。',
  'Syncing…': '正在同步…',
  '1 item could not be read here and is in the file as stored.':
    '有 1 项无法在此读取，已按存储的原样放入文件。',
  '1 item only on this device': '有 1 项仅在此设备上',
  'To keep a copy, go to Settings and tap Save backup.':
    '如需保留副本，请前往「设置」并点按「保存备份」。',
  'Over the size limit for a route': '超出单条路线的大小上限',
  'Over the size limit for a place': '超出单个地点的大小上限',
  'No room on the account': '账户空间不足',
  'The server has no room for now': '服务器暂时没有空间',
  'The account has reached its item limit': '账户已达到项目数量上限',
  'Not everything synced': '未全部同步',
  'The account has an earlier version.': '账户中是较早的版本。',
  'This route is only on this device.': '此路线仅在此设备上。',
  'Could not confirm whether the account has a copy of this route.':
    '无法确认账户中是否有此路线的副本。',
  'No room to sync the changes': '空间不足，无法同步更改',
  'Not synced yet': '尚未同步',
  '1 route only on this device': '有 1 条路线仅在此设备上',
  '1 place only on this device': '有 1 个地点仅在此设备上',
  '1 route on the account could not be read': '账户中有 1 条路线无法读取',
  '1 place on the account could not be read': '账户中有 1 个地点无法读取',
  '1 item on the account could not be read': '账户中有 1 项无法读取',
  "We'll try again when you reopen the app.":
    '你下次打开应用时，我们会再试一次。',
  'See routes': '查看路线',
  'See places': '查看地点',
  'See items': '查看项目',
  Hide: '隐藏',
  'The account refused it': '账户拒绝了此项',
  'Sending code…': '正在发送验证码…',
  'Signing in…': '正在登录…',
  'Exporting…': '正在导出…',
  'Deleting the account…': '正在删除账户…',
  'Enter a valid email address.': '请输入有效的邮箱地址。',
  'Enter the 6-digit code.': '请输入 6 位验证码。',
  'Your session ended. Sign in again.': '登录已过期。请重新登录。',
  'Signed out. Your routes stay on this device.':
    '已退出登录。你的路线会保留在此设备上。',
  'Wrong code. Check it and try again.': '验证码错误。请检查后重试。',
  'This code has expired. Ask for a new one.':
    '此验证码已过期。请获取新的验证码。',
  'Too many tries. Ask for a new code.': '尝试次数过多。请获取新的验证码。',
  'The check did not pass. Try again.': '验证未通过。请重试。',
  'The code could not be sent. Try again later.':
    '无法发送验证码。请稍后再试。',
  'Something went wrong. Try again.': '出了点问题。请重试。',
  'Saved route opened.': '已打开保存的路线。',
  'Saved route deleted.': '已删除保存的路线。',
  'Could not access saved routes.': '无法访问已保存的路线。',
  'Local route storage is unavailable in this browser.':
    '此浏览器无法使用本地路线存储。',
  'Route saved on this device.': '路线已保存到此设备。',
  'Could not save locally. Download the GPX to keep it.':
    '无法在本地保存。请下载 GPX 以保留路线。',
  'Choose a backup smaller than 50 MB.': '请选择小于 50 MB 的备份。',
  'Could not import this route backup.': '无法导入此路线备份。',
  'Route name': '路线名称',
  'Average speed': '平均速度',
  General: '通用',
  'Move points': '移动地点的方式',
  Magnifier: '放大镜',
  Crosshair: '十字准星',
  Cancel: '取消',
  'Drag or use the arrow keys to reorder': '拖动或使用方向键调整顺序',
  Confirm: '确认',
  Outbound: '去程',
  Return: '返程',
  Kilometers: '公里',
  Miles: '英里',
  'Calculate route': '计算路线',
  Undo: '撤销',
  'Change undone.': '已撤销更改。',
  Redo: '重做',
  'More map tools': '更多地图工具',
  'Change redone.': '已重做更改。',
  'Set on map': '在地图上设置',
  'Set your start.': '请设置起点。',
  'Set your destination.': '请设置终点。',
  'Enter a place, or paste coordinates.': '请输入地点，或粘贴坐标。',
  'Enter a place or valid coordinates.': '请输入地点或有效的坐标。',
  'Round trip added. Check stops on divided roads.':
    '已添加返程。在有中央隔离带的道路上，请检查途经点。',
  'Link not copied. Copy it from your address bar.':
    '链接未复制。请从地址栏复制。',
  'Return to start': '返回起点',
  'Unnamed road': '无名道路',
  'Zoom in': '放大',
  'Zoom out': '缩小',
  'Plan your route': '规划你的路线',
  Points: '地点',
  'Add stop': '添加途经点',
  Reverse: '反向',
  'Starting point': '起始地点',
  'Choose on map': '在地图上选择',
  'My location': '我的位置',
  'Add a stop': '添加一个途经点',
  'Drag to add a stop': '拖动以添加途经点',
  'Add a stop here': '在此添加途经点',
  'Remove start': '移除起点',
  'Remove stop': '移除途经点',
  'Remove destination': '移除终点',
  'Move point': '移动地点',
  'Drag here to remove': '拖到这里移除',
  'Release to remove': '松开即可移除',
  'Prefer main roads': '优先走主要道路',
  Settings: '设置',
  // The main navigation's areas (src/app/AppNav.tsx).
  Main: '主导航',
  Plan: '规划',
  Saved: '已保存',
  More: '更多',
  'Loading…': '正在加载…',
  // Opening a saved route over unsaved work (src/app/SavedArea.tsx).
  'Open another route?': '打开另一条路线？',
  'The route you are editing is not saved. Opening this one replaces it; Undo brings it back.':
    '你正在编辑的路线尚未保存。打开这条路线会替换它；可以用「撤销」恢复。',
  'Open route': '打开路线',
  Units: '单位',
  'Map and points': '地图与地点',
  'Fit route': '显示完整路线',
  'Set your start and destination.': '请设置起点和终点。',
  'Updating…': '正在更新…',
  'Calculating…': '正在计算…',
  'Still waiting for the server…': '仍在等待服务器…',
  'Calculation cancelled.': '已取消计算。',
  'Route ready.': '路线已就绪。',
  'Searching…': '正在搜索…',
  'Reading file…': '正在读取文件…',
  'Choose a place.': '请选择一个地点。',
  'GPX download started.': '已开始下载 GPX。',
  'Download TCX with turns': '下载带转弯提示的 TCX',
  'Share TCX with turns': '分享带转弯提示的 TCX',
  'TCX download started.': '已开始下载 TCX。',
  'Download FIT with turns': '下载带转弯提示的 FIT',
  'Share FIT with turns': '分享带转弯提示的 FIT',
  'FIT download started.': '已开始下载 FIT。',
  'Download started, without elevation.': '已开始下载，不含海拔。',
  'Not exported: the route changed meanwhile. Export it again.':
    '未导出：路线在此期间有更改。请重新导出。',
  'Without elevation: open Elevation to include it.':
    '不含海拔：打开「海拔」即可包含。',
  'Course exported without turns: directions are not available now.':
    '已导出路线，不含转弯提示：路线指示暂时不可用。',
  'Link copied.': '链接已复制。',
  'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.':
    '链接已复制。打开链接时会重新计算路线，可能与导入的轨迹不同；如需完全一致的轨迹，请分享 GPX。',
  '1 point far from the track was not imported.':
    '有 1 个点离轨迹过远，未导入。',
  '1 point past the 50-point limit was not imported.':
    '有 1 个点超出 50 个地点的上限，未导入。',
  'Track aligned to the roads.': '轨迹已与道路对齐。',
  'Keep the recorded track': '保留记录的轨迹',
  'Recorded track restored.': '已恢复记录的轨迹。',
  'This route cannot be followed exactly in 1 place:':
    '此路线有 1 处无法准确跟随：',
  'The route could not be calculated along the imported track now. The imported track is kept.':
    '暂时无法沿导入的轨迹计算路线。已保留导入的轨迹。',
  'Route calculated along the imported track.': '已沿导入的轨迹计算路线。',
  'Route imported. Edits recalculate only the changed sections.':
    '路线已导入。编辑时只会重新计算更改的路段。',
  'Finding directions…': '正在获取路线指示…',
  'Directions not added: the road has changed. Calculate route to update it.':
    '未添加路线指示：道路已有变化。请点按「计算路线」进行更新。',
  'Directions unavailable for this track.': '此轨迹没有可用的路线指示。',
  'Directions unavailable. Try again later.': '路线指示不可用。请稍后再试。',
  'Highlighted roads are local sections to review.':
    '突出显示的道路是需要留意的支路路段。',
  'Import GPX, FIT or TCX': '导入 GPX、FIT 或 TCX',
  'Route points': '路线地点',
  'Round trip': '往返',
  'Trip options': '行程选项',
  'More actions': '更多操作',
  'Route summary': '路线摘要',
  'Route details': '路线详情',
  "What's new": '新功能',
  Import: '导入',
  'Copy route link': '复制路线链接',
  'Copy link': '复制链接',
  'My road trip': '我的公路之旅',
  'Interactive map': '交互式地图',
  'This route link is invalid. Start a new route below.':
    '此路线链接无效。请在下方规划新路线。',
  'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).':
    '坐标无效。请使用「纬度, 经度」的格式（例如：-22.90, -43.18）。',
  'Could not calculate the route right now. Check the points or try again.':
    '暂时无法计算路线。请检查地点或重试。',
  'The server did not answer correctly.': '服务器没有正确响应。',
  'Routing server unavailable. Please try again.': '路线服务器不可用。请重试。',
  'A round trip would exceed the 50-point limit.':
    '添加返程后会超过 50 个地点的上限。',
  'No address found. Try a nearby street, city, or coordinates.':
    '未找到地址。请尝试附近的街道、城市或坐标。',
  'Search returned invalid coordinates.': '搜索返回了无效的坐标。',
  'Address search unavailable. Try again later or paste coordinates.':
    '地址搜索不可用。请稍后再试，或粘贴坐标。',
  'Choose a GPX smaller than 10 MB.': '请选择小于 10 MB 的 GPX。',
  'Choose a file smaller than 10 MB.': '请选择小于 10 MB 的文件。',
  'This file is not a valid GPX, TCX or FIT file.':
    '此文件不是有效的 GPX、TCX 或 FIT 文件。',
  'No track or route geometry found in this TCX.':
    '此 TCX 中没有找到轨迹或路线。',
  'No track or route geometry found in this FIT.':
    '此 FIT 中没有找到轨迹或路线。',
  'The TCX contains invalid coordinates.': '此 TCX 包含无效的坐标。',
  'This ZIP has no GPX, TCX or FIT file.':
    '此 ZIP 中没有 GPX、TCX 或 FIT 文件。',
  'This file is not a valid FIT.': '此文件不是有效的 FIT。',
  'This FIT file is truncated.': '此 FIT 文件不完整。',
  'This FIT file is damaged (checksum mismatch).':
    '此 FIT 文件已损坏（校验和不匹配）。',
  'This file has too many track points.': '此文件的轨迹点过多。',
  'Invalid route link. Your current route has been kept.':
    '路线链接无效。已保留你当前的路线。',
  'This file is not a valid GPX.': '此文件不是有效的 GPX。',
  'No track or route geometry found in this GPX.':
    '此 GPX 中没有找到轨迹或路线。',
  'GPX point without coordinates.': 'GPX 中有缺少坐标的点。',
  'The GPX contains invalid coordinates.': '此 GPX 包含无效的坐标。',
  'OSRM returned an invalid route.': 'OSRM 返回了无效的路线。',
  'Valhalla returned an invalid route.': 'Valhalla 返回了无效的路线。',
  'No driving route connects these points.': '这些地点之间没有可行车的路线。',
  'Use an HTTP(S) server URL without credentials, query or hash.':
    '请使用不含凭据、查询参数或片段的 HTTP(S) 服务器网址。',
  'Use HTTPS for a server accessed from this site.':
    '从此网站访问的服务器请使用 HTTPS。',
  'This route link is invalid or too large.': '此路线链接无效或过长。',
  'This route link contains invalid points or options.':
    '此路线链接包含无效的地点或选项。',
  'No valid route geometry to export.': '没有可导出的有效路线。',
  'Name your route before saving.': '请先为路线命名再保存。',
  'Valhalla could not find a route.': 'Valhalla 找不到路线。',
  'The search server returned an invalid response.':
    '搜索服务器返回了无效的响应。',
  'Distance and average speed must be valid positive numbers.':
    '距离和平均速度必须是有效的正数。',
  'Imported route': '导入的路线',
  Depart: '出发',
  Arrive: '到达',
  'U-turn': '掉头',
  'Sharp right': '向右急转',
  'Turn right': '右转',
  'Slight right': '向右前方行驶',
  Straight: '直行',
  Left: '左',
  Right: '右',
  'Slight left': '向左前方行驶',
  'Turn left': '左转',
  'Sharp left': '向左急转',
  Continue: '继续前行',
  Roundabout: '环岛',
  'Leave roundabout': '驶出环岛',
  Ramp: '匝道',
  'Ramp left': '左侧匝道',
  'Ramp right': '右侧匝道',
  Exit: '出口',
  'Exit left': '左侧出口',
  'Exit right': '右侧出口',
  'Keep left': '靠左行驶',
  'Keep right': '靠右行驶',
  'Keep straight': '保持直行',
  Merge: '汇入',
  'Merge left': '向左汇入',
  'Merge right': '向右汇入',
  'Lock editing': '锁定编辑',
  'Unlock editing': '解锁编辑',
  'Route locked. Map, export and sharing still work.':
    '路线已锁定。仍可查看地图、导出和分享。',
  'Route locked. Unlock editing to change it.':
    '路线已锁定。如需更改，请解锁编辑。',
  'Editing unlocked.': '编辑已解锁。',
  Daylight: '昼夜',
  'Route coloring': '路线着色',
  Elevation: '海拔',
  'No significant climbs on this route.': '此路线没有明显的爬坡。',
  max: '最高',
  Hardest: '最难',
  'Check: tunnel or bridge?': '请核实：是隧道还是桥？',
  'Loading elevation…': '正在加载海拔…',
  'Grade loaded.': '坡度已加载。',
  'Surface loaded.': '路面已加载。',
  'Crossings loaded.': '桥隧渡口已加载。',
  'Shoulder loaded.': '路肩已加载。',
  'Attention loaded.': '注意事项已加载。',
  'Elevation unavailable.': '无法获取海拔。',
  'Elevation unavailable. Try again.': '无法获取海拔。请重试。',
  'Elevation service returned an invalid response.':
    '海拔服务返回了无效的响应。',
  'No elevation data for this route.': '此路线没有海拔数据。',
  'Elevation estimated from terrain.': '海拔由地形估算。',
  'Recorded in the imported file.': '来自导入文件的记录。',
  'Elevation here': '此处海拔',
  Surface: '路面',
  'Valhalla returned an invalid response.': 'Valhalla 返回了无效的响应。',
  'Loading surface…': '正在加载路面…',
  'Surface unavailable.': '路面数据不可用。',
  'Road data usage limit reached. Try again later.':
    '道路数据已达到使用上限。请稍后再试。',
  Paved: '已铺装',
  Unpaved: '未铺装',
  Unknown: '未知',
  'No elevation data here.': '此处没有海拔数据。',
  'Elevation data: Copernicus DEM GLO-90 via Open-Meteo':
    '海拔数据：Copernicus DEM GLO-90，经由 Open-Meteo',
  'Route marks': '路线标记',
  'Direction arrows': '方向箭头',
  'Weather on the map': '地图上的天气',
  Grade: '坡度',
  'Steep descent (8%+)': '陡下坡（8% 以上）',
  'Descent (3–8%)': '下坡（3–8%）',
  'Flat (under 3%)': '平路（低于 3%）',
  'Climb (3–8%)': '上坡（3–8%）',
  'Steep climb (8%+)': '陡上坡（8% 以上）',
  None: '无',
  Day: '白天',
  Twilight: '晨昏',
  Dark: '黑夜',
  'Choose a departure date': '请选择出发日期',
  'Simulate route': '模拟路线',
  Simulate: '模拟',
  'See how the route will go, without using your location.':
    '不使用你的位置，预先看看路线会怎么走。',
  Play: '播放',
  Pause: '暂停',
  'Playback speed': '播放速度',
  'Position along the route': '路线上的位置',
  'Very high UV': '紫外线很强',
  'Extreme UV': '紫外线极强',
  Departure: '出发',
  Sunrise: '日出',
  Sunset: '日落',
  Distance: '距离',
  Time: '时间',
  Arrival: '到达',
  Start: '起点',
  Destination: '终点',
  Via: '途经点',
  // Recorded activities (#156).
  'Recorded activity': '已记录的活动',
  // Share image (#45).
  'Route image': '路线图片',
  'For messages and social media': '用于聊天和社交媒体',
  'Share image': '分享图片',
  'Preview of the image': '图片预览',
  Format: '尺寸',
  'Day and departure': '日期和出发时间',
  'The departure and the expected arrival': '出发时间和预计到达时间',
  'Start and destination': '起点和终点',
  'Start and end': '开始和结束',
  'The meeting point and where the route ends': '集合地点和路线终点',
  'Hide them to keep 500 m around each private':
    '隐藏后，两端各 500 米内的路线不会公开',
  'Weather on the way': '沿途天气',
  'The forecast Weather shows for this departure': '「天气」中此出发时间的预报',
  'Open Weather with a departure to include it':
    '设置出发时间并打开「天气」即可包含',
  Climbs: '爬坡',
  'Time in each speed band and the top speed': '各速度区间的时间和最高速度',
  'Health data: average, highest and time in each band':
    '健康数据：平均值、最高值和各区间的时间',
  'Average and time in each band': '平均值和各区间的时间',
  'From the elevation profile': '来自海拔剖面图',
  'This route has no climbs to show': '此路线没有可显示的爬坡',
  'Open Elevation to include them': '打开「海拔」即可包含',
  'Message sent with it': '随图片发送的消息',
  'This route is too large for the page address. Reloading the page may lose your changes.':
    '此路线过大，无法存入页面地址。重新加载页面可能会丢失更改。',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route or export a file.':
    '此路线过大，无法存入页面地址。重新加载页面可能会丢失更改：请保存路线或导出文件。',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route.':
    '此路线过大，无法存入页面地址。重新加载页面可能会丢失更改：请保存路线。',
  'This route is too large for the page address. Reloading the page may lose your changes: export a file.':
    '此路线过大，无法存入页面地址。重新加载页面可能会丢失更改：请导出文件。',
  'Reloading may lose this route': '重新加载可能会丢失此路线',
  'This route is too long for a link. Share the file instead.':
    '此路线过长，无法生成链接。请改为分享文件。',
  'Link not copied: route too long. Share the file instead.':
    '链接未复制：路线过长。请改为分享文件。',
  'Dismiss notification': '关闭通知',
  'The link opens the route with its start and destination.':
    '打开链接会看到路线及其起点和终点。',
  'With its start and destination hidden, the route is too short to draw.':
    '隐藏起点和终点后，路线过短，无法绘制。',
  'The image is made on this device. Only the map tiles of its view are loaded; nothing else is sent.':
    '图片在此设备上生成。只会加载图中所需的地图图块；不会发送其他内容。',
  Share: '分享',
  Download: '下载',
  'Expected arrival': '预计到达',
  'On the way': '沿途',
  Invitation: '邀请',
  'no rain expected': '预计无雨',
  'Avg. heart rate': '平均心率',
  'Avg. power': '平均功率',
  'Avg. cadence': '平均踏频',
  'Avg. temperature': '平均温度',
  'time in each band': '各区间的时间',
  'Making the image…': '正在生成图片…',
  'The image could not be made.': '无法生成图片。',
  'Image download started.': '已开始下载图片。',
  'Image download started. Its map is missing or incomplete.':
    '已开始下载图片。其中的地图缺失或不完整。',
  'Image shared. Its map is missing or incomplete.':
    '图片已分享。其中的地图缺失或不完整。',
  'Moving time': '移动时间',
  'Heart rate': '心率',
  Cadence: '踏频',
  Power: '功率',
  Temperature: '温度',
  Climb: '爬坡',
  'Values shown': '显示的数值',
  HR: '心率',
  'L/R': '左/右',
  'Grd.': '坡度',
  'Power balance': '左右平衡',
  'Spd.': '速度',
  'Cad.': '踏频',
  'Pwr.': '功率',
  'Alt.': '海拔',
  Clock: '时刻',
  'Time of day': '当日时刻',
  Altitude: '海拔高度',
  'Highest point': '最高点',
  'Max. speed': '最高速度',
  'Max. HR': '最高心率',
  'Max. cadence': '最高踏频',
  'Max. power': '最大功率',
  Speed: '速度',
  Charts: '图表',
  'Not recorded in this activity': '此活动中没有记录',
  'Too little variation to color': '变化太小，无法着色',
  'Use as route': '用作路线',
  'Close activity': '关闭活动',
  'Play activity': '播放活动',
  'Times and sensor values are read on this device only and are not saved.':
    '时间和传感器数值仅在此设备上读取，不会保存。',
  'Activity opened. Its times and values stay on this device.':
    '活动已打开。其时间和数值只留在此设备上。',
  'Activity closed. The planned route is as you left it.':
    '活动已关闭。规划的路线保持原样。',
  // Print route (#25).
  'Print route': '打印路线',
  Booklet: '小册子',
  Pocket: '口袋书',
  Map: '地图',
  Gray: '灰度',
  Line: '线条',
  Color: '彩色',
  'Turn by turn': '逐步指示',
  'Directions are not available for this route': '此路线没有可用的路线指示',
  'Loads the directions, as the Itinerary does': '加载与「路线指示」相同的内容',
  'Drawing the maps…': '正在绘制地图…',
  'Loading directions…': '正在加载路线指示…',
  'PDF made without turns: directions are not available now.':
    'PDF 已生成，不含转弯提示：路线指示暂时不可用。',
  '1 sheet, 8 pages': '1 张纸，8 页',
  descent: '下降',
  'Elevation profile': '海拔剖面图',
  Point: '地点',
  Passage: '途经',
  Roads: '道路',
  'Times at the average speed of': '计算时间所用的平均速度：',
  'no stops': '不含停留',
  Instruction: '指示',
  'The directions follow traffic rules.': '路线指示遵循交通规则。',
  'The forecast changes: check it again before leaving.':
    '预报会变化：出发前请再次查看。',
  Notes: '备注',
  Printed: '打印日期：',
  'Making the PDF…': '正在生成 PDF…',
  // Crossings (#39).
  Crossings: '桥隧渡口',
  Bridge: '桥梁',
  Tunnel: '隧道',
  Ferry: '渡轮',
  Toll: '收费站',
  Gate: '栅栏门',
  Border: '边境口岸',
  bridge: '\u00a0座桥梁',
  bridges: '\u00a0座桥梁',
  tunnel: '\u00a0条隧道',
  tunnels: '\u00a0条隧道',
  ferry: '\u00a0段渡轮',
  ferries: '\u00a0段渡轮',
  toll: '\u00a0个收费站',
  tolls: '\u00a0个收费站',
  gate: '\u00a0处栅栏门',
  gates: '\u00a0处栅栏门',
  border: '\u00a0处边境口岸',
  borders: '\u00a0处边境口岸',
  'Loading crossings…': '正在加载桥隧渡口…',
  'Crossings unavailable.': '无法获取桥隧渡口数据。',
  'No connection. The crossings will load when the connection returns.':
    '没有网络连接。恢复连接后将加载桥隧渡口。',
  'No crossing mapped on this route.': '此路线上没有桥隧渡口的地图数据。',
  Attention: '注意事项',
  'Steep grade (8%+)': '陡坡（8% 以上）',
  'No surface data': '没有路面数据',
  'Grades not checked: elevation unavailable.': '未检查坡度：无法获取海拔。',
  'Steep grades, unpaved roads and the dark': '陡坡、未铺装道路和黑夜',
  'No steep, unpaved or dark stretch on this route.':
    '此路线没有陡坡、未铺装或黑夜路段。',
  'No steep or unpaved stretch on this route.': '此路线没有陡坡或未铺装路段。',
  Shoulder: '路肩',
  'With shoulder': '有路肩',
  'Not mapped': '无地图数据',
  'No shoulder mapped on this route.': '此路线上没有路肩的地图数据。',
  'Loading shoulders…': '正在加载路肩…',
  'Shoulders unavailable.': '无法获取路肩数据。',
  'Shoulders are not available for a route this long.':
    '路线过长，无法提供路肩数据。',
  'Surface is not available for a route this long.':
    '路线过长，无法提供路面数据。',
  'Crossings are not available for a route this long.':
    '路线过长，无法提供桥隧渡口数据。',
  'No connection. The shoulders will load when the connection returns.':
    '没有网络连接。恢复连接后将加载路肩。',
  'A booklet or pocket book, as a PDF': 'PDF 格式的小册子或口袋书',
  'Open Elevation to include it': '打开「海拔」即可包含',
  'Scan to open the route': '扫码打开路线',
  sunset: '日落',
  'from North': '北风',
  'from North-east': '东北风',
  'from East': '东风',
  'from South-east': '东南风',
  'from South': '南风',
  'from South-west': '西南风',
  'from West': '西风',
  'from North-west': '西北风',
  'Both sides, folded in half.': '双面打印，对折。',
  'Front only: fold, cut the middle, fold into a book.':
    '仅正面：折叠，沿中间剪开，折成小书。',
  'Arrows: where the wind blows, thicker when stronger.':
    '箭头：风吹向的方向，越粗风越强。',
  'The PDF could not be made.': '无法生成 PDF。',
  'PDF download started.': '已开始下载 PDF。',
  'PDF download started. A map in it is missing or incomplete.':
    '已开始下载 PDF。其中有地图缺失或不完整。',
  'PDF shared. A map in it is missing or incomplete.':
    'PDF 已分享。其中有地图缺失或不完整。',
  'more cards: print as Booklet': '\u00a0张天气卡片：请以「小册子」打印',
  'more steps: print as Booklet': '\u00a0个步骤：请以「小册子」打印',
  'more stretches: print as Booklet': '\u00a0个路段：请以「小册子」打印',
  Stretch: '路段',
  'Grades and surface not loaded.': '坡度和路面未加载。',
  'Grades not loaded.': '坡度未加载。',
  'Surface not loaded.': '路面未加载。',
  'Tap Attention in the panel to include it':
    '点按面板中的「注意事项」即可包含',
  'Surface, crossings and shoulders are printed once loaded on the map.':
    '路面、桥隧渡口和路肩加载到地图上后即可打印。',
  Experimental: '实验性',
  'Auto (km)': '自动（公里）',
  'Auto (mi)': '自动（英里）',
  'Auto (°C)': '自动（°C）',
  'Auto (°F)': '自动（°F）',
  Celsius: '摄氏度（°C）',
  Fahrenheit: '华氏度（°F）',
};
const patterns: Words['patterns'] = [
  [/^Edit favorite: (.+)$/, (name) => `编辑收藏：${name}`],
  [/^Delete favorite: (.+)$/, (name) => `删除收藏：${name}`],
  // The favorites an Undo brings back, and those it could not.
  [
    /^(?:Favorite|(\d+) favorites) deleted\.( Another could not be deleted\.)?$/,
    (n, failed) =>
      `${n ? `已删除 ${n} 个收藏` : '已删除收藏'}。${failed ? '另有 1 个无法删除。' : ''}`,
  ],
  [
    /^(?=.)(?:(\d+) favorites? restored\.)?(?: ?Could not restore, name in use: (.+?)\.)?(?: ?Could not restore, storage failed: (.+)\.)?$/,
    (n, taken, failed) =>
      [
        n && `已恢复 ${n} 个收藏。`,
        taken && `无法恢复，名称已被使用：${taken.replaceAll(', ', '、')}。`,
        failed && `无法恢复，存储失败：${failed.replaceAll(', ', '、')}。`,
      ]
        .filter(Boolean)
        .join(''),
  ],
  [
    /^Imported (1 route|\d+ routes)(?: and (1 favorite|\d+ favorites))?\. Existing names were kept\.( Newer changes on your account, deletions included, prevail\.)?$/,
    (routes, favorites, account) => {
      const n = (text: string) => text.split(' ')[0];
      return `已导入 ${n(routes)} 条路线${favorites ? `和 ${n(favorites)} 个收藏` : ''}。已有的名称保持不变。${account ? '以账户中较新的更改为准，包括删除。' : ''}`;
    },
  ],
  [/^Stop (\d+)$/, (n) => `途经点 ${n}`],
  // The share image's weather line (#45).
  [/^rain possible around (.+)$/, (time) => `${time} 左右可能有雨`],
  // The wind's strength and relation to the route (`windText`).
  [
    /^(Light|Moderate|Strong|Very strong)(?: to (moderate|strong|very strong))? (headwind|tailwind|crosswind|wind)(, direction unavailable)?$/,
    (low, high, wind, unavailable) => {
      const strength: Record<string, string> = {
        light: '微弱',
        moderate: '中等',
        strong: '强',
        'very strong': '很强',
      };
      const kind: Record<string, string> = {
        headwind: '逆风',
        tailwind: '顺风',
        crosswind: '侧风',
        wind: '风',
      };
      const from = strength[low.toLowerCase()];
      return `${high ? `${from}至${strength[high]}` : from}${high || from !== '强' ? '的' : ''}${kind[wind]}${unavailable ? '（风向不可用）' : ''}`;
    },
  ],
  [/^headwind around (.+)$/, (time) => `${time} 左右有逆风`],
  // The sign at a maneuver (#135): its first destination and exit number.
  [/^toward (.+)$/, (place) => `往${place}方向`],
  [/^Exit ([0-9][0-9A-Za-z-]*)$/, (n) => `${n} 号出口`],
  // Spoken directions (`src/navigation-voice.ts`): distance words and the
  // maneuver's own translation, as a whole sentence.
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you will arrive\.$/,
    (d) => `${spokenDistance(d)}后到达目的地。`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you reach (.+)\.$/,
    (d, stop) =>
      `${spokenDistance(d)}后${stop === 'Return to start' ? '回到起点' : `到达${translate(stop, 'zh-Hans')}`}。`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), (.+?)(?: onto (.+))?\.$/,
    (d, instruction, road) =>
      `${spokenDistance(d)}后${spokenInstruction(instruction, road)}。`,
  ],
  [
    /^(.+?)(?: onto (.+))? now\.$/,
    (instruction, road) => `现在${spokenInstruction(instruction, road)}。`,
  ],
  [
    /^Contains modified Copernicus Sentinel data (2016 & 2017|2025)$/,
    (year) =>
      `包含经修改的 Copernicus Sentinel 数据（${year.replace(' & ', ' 年和 ')} 年）`,
  ],
  [/^Open saved route: (.*?)$/, (n) => `打开已保存的路线：${n}`],
  [/^Delete saved route: (.*?)$/, (n) => `删除已保存的路线：${n}`],

  [
    // Numbers and units are joined by a no-break space (`withUnit`): \s.
    /^(.*?)\s(km\/h|mph), no stops$/,
    (n, u) => `${n}\u00a0${u}，不含停留`,
  ],
  [/^Location of point (\d+)$/, (n) => `地点 ${n} 的位置`],
  [/^Clear location of point (\d+)$/, (n) => `清除地点 ${n} 的位置`],
  [/^Results for point (\d+)$/, (n) => `地点 ${n} 的搜索结果`],
  [/^Search of point (\d+)$/, (n) => `搜索地点 ${n}`],
  [
    /^Set (the start|the destination|stop (\d+)) on the map$/,
    (p, n) =>
      `在地图上设置${n ? `途经点 ${n}` : p === 'the start' ? '起点' : '终点'}`,
  ],

  [
    /^Avoiding unpaved roads adds (.+)\.$/,
    (distance) => `避开未铺装道路会增加 ${distance}。`,
  ],
  [/^(.+) in the dark$/, (distance) => `黑夜路段 ${distance}`],
  [
    /^(Steep|Unpaved) (in|for) ([\d.,].*)$/,
    (kind, when, distance) => {
      const what = kind === 'Steep' ? '陡坡' : '未铺装路段';
      return when === 'in'
        ? `${distance} 后有${what}`
        : `${what}，持续 ${distance}`;
    },
  ],
  [/^(\d+) steep grades?$/, (n) => `${n} 处陡坡`],
  [/^([\d.,].*) unpaved$/, (distance) => `${distance} 未铺装`],
  [
    /^([\d.,].*) without surface data$/,
    (distance) => `${distance} 没有路面数据`,
  ],
  [/^([\d.,\s]+) requests$/, (n) => `${n} 次请求`],
  [
    /^The last route came from (.+), the fallback\.$/,
    (router) => `上一条路线来自备用服务 ${router}。`,
  ],
  [
    /^The last route came from (.+)\.$/,
    (router) => `上一条路线来自 ${router}。`,
  ],
  [
    /^Shoulder: (.+) of the route \((.+)\); the rest not mapped\.$/,
    (share, length) =>
      `路肩：占路线的 ${share}（${length}）；其余路段无地图数据。`,
  ],
  [
    /^Leave by (.+) to arrive before sunset\.$/,
    (time) => `在 ${time} 前出发，可在日落前到达。`,
  ],
  [
    /^Daylight at the start from (.+)\.$/,
    (time) => `从 ${time} 起出发，起点已天亮。`,
  ],
  [
    /^UV (\d+(?:–\d+)?) · (Low|Moderate|High|Very high|Extreme)$/,
    (value, category) =>
      `紫外线 ${value} · ${({ Low: '弱', Moderate: '中等', High: '强', 'Very high': '很强', Extreme: '极强' } as Record<string, string>)[category]}`,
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
  [/^Under (.+)$/, (value) => `低于 ${value}`],
  [/^(.+) and over$/, (value) => `${value} 及以上`],
  [
    /^(\S+)\s(bpm|W), max\. (\S+)$/,
    (n, unit, max) => `${n}\u00a0${unit}，最高 ${max}`,
  ],
  [/^Stop of (\d+) min skipped$/, (n) => `已跳过 ${n} 分钟的停留`],
  [/^total (.+)$/, (value) => `总计 ${value}`],
  // A duration, as src/units.ts writes it.
  [/^(\d+)\u00a0min$/, (m) => `${m}\u00a0分钟`],
  [/^(\d+)h (\d+)\u00a0min$/, (h, m) => `${h}\u00a0小时 ${m}\u00a0分钟`],
  // Sunset and sunrise ahead while navigating, on screen and spoken.
  [/^Sunset in (\d+) min$/, (n) => `${n} 分钟后日落`],
  [/^Sunrise in (\d+) min$/, (n) => `${n} 分钟后日出`],
  [/^Sunset in (\d+) minutes?\.$/, (n) => `${n} 分钟后日落。`],
  [/^About (-?[\d.,\s]+\s(?:m|ft))$/, (value) => `约 ${value}`],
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
    (up, down) => `累计爬升 ${up} · 累计下降 ${down}`,
  ],
  [
    /^Finding directions… (\d+)\/(\d+)$/,
    (a, b) => `正在获取路线指示… ${a}/${b}`,
  ],
  [
    /^(Weather|Elevation) usage limit reached\. Try again in (\d+)(s| min| h)\.$/,
    (kind, n, unit) =>
      `${kind === 'Weather' ? '天气' : '海拔'}服务已达到使用上限。请在 ${wait(n, unit)}后重试。`,
  ],
  [/^Recalculate in (\d+) s$/, (n) => `${n} 秒后重新计算`],
  // The account's last sync and its request limits (src/app/account/).
  [/^Synced at (.+)$/, (time) => `已于 ${time} 同步`],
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
    (n) => `有 ${n} 项无法在此读取，已按存储的原样放入文件。`,
  ],
  [/^(\d+) items only on this device$/, (n) => `有 ${n} 项仅在此设备上`],
  [/^(\d+) routes only on this device$/, (n) => `有 ${n} 条路线仅在此设备上`],
  [/^(\d+) places only on this device$/, (n) => `有 ${n} 个地点仅在此设备上`],
  [
    /^(\d+) routes on the account could not be read$/,
    (n) => `账户中有 ${n} 条路线无法读取`,
  ],
  [
    /^(\d+) places on the account could not be read$/,
    (n) => `账户中有 ${n} 个地点无法读取`,
  ],
  [
    /^(\d+) items on the account could not be read$/,
    (n) => `账户中有 ${n} 项无法读取`,
  ],
  [/^Last checked at (.+)$/, (time) => `上次检查：${time}`],
  [
    /^Last checked on (.+) at (.+)$/,
    (date, time) => `上次检查：${date} ${time}`,
  ],
  [/^Sync warning: (.*?)$/, (n) => `同步警告：${n}`],
  [/^Last synced at (.+)$/, (time) => `上次同步：${time}`],
  [
    /^Last synced on (.+) at (.+)$/,
    (date, time) => `上次同步：${date} ${time}`,
  ],
  [/^Synced on (.+) at (.+)$/, (date, time) => `已于 ${date} ${time} 同步`],
  // New code's countdown, and its notice, which ends with a period.
  [
    /^New code in (\d+)s(\.?)$/,
    (n, end) => `${n} 秒后可重新发送${end && '。'}`,
  ],
  [
    /^Too many codes were requested\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `请求验证码的次数过多。请在 ${wait(n, unit)}后重试。`,
  ],
  [
    /^Too many attempts\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `尝试次数过多。请在 ${wait(n, unit)}后重试。`,
  ],
  [/^Step (\d+) of (\d+)$/, (a, b) => `第 ${a} 步，共 ${b} 步`],
  [/^(\d) of (\d)$/, (a, b) => `${a}/${b}`],
  [
    /^We sent a code to (.+)\. It is valid for 10 minutes\.$/,
    (email) => `验证码已发送至 ${email}，10 分钟内有效。`,
  ],
  [/^Climbs \((\d+)\)$/, (n) => `爬坡（${n}）`],
  [/^Roundabout, exit (\d+)$/, (n) => `环岛，第 ${n} 个出口`],
  [
    /^Weather sampled at (\d+) of (\d+) stops\.$/,
    (a, b) => `${b} 个地点中，有 ${a} 个提供天气。`,
  ],
  [/^Point (\d+)$/, (n) => `地点 ${n}`],
  [/^Move the map to place point (\d+)$/, (n) => `移动地图来放置地点 ${n}`],
  [
    /^(\d+) more samples? here(, none worse)?$/,
    (n, none) => `此处还有 ${n} 项${none ? '，都不比这项更严重' : ''}`,
  ],
  [/^(\d+) of (\d+) with alerts$/, (a, b) => `${b} 项中有 ${a} 项预警`],
  [
    /^(\d+) points far from the track were not imported\.$/,
    (n) => `有 ${n} 个点离轨迹过远，未导入。`,
  ],
  [
    /^(\d+) points past the 50-point limit were not imported\.$/,
    (n) => `有 ${n} 个点超出 50 个地点的上限，未导入。`,
  ],
  [
    /^(Route ready\. )?Off the road: (.*?)\.( The route uses the nearest road\.)?$/,
    (ready, p, nearest) =>
      `${ready ? '路线已就绪。' : ''}不在道路上：${p
        .replaceAll('point ', '地点 ')
        .replace(/ \(([^)]*)\)/g, '（$1）')
        .replaceAll(', ', '、')}。${nearest ? '路线使用最近的道路。' : ''}`,
  ],
  [
    /^Route imported, without (\d+) points? of the file\. Edits recalculate only the changed sections\.$/,
    (n) => `路线已导入，文件中有 ${n} 个点除外。编辑时只会重新计算更改的路段。`,
  ],

  [/^1 local road section · (.+)$/, (d) => `1 段支路 · ${d}`],
  [
    /^This route cannot be followed exactly in (\d+) places:$/,
    (n) => `此路线有 ${n} 处无法准确跟随：`,
  ],
  [/^(\d+) local road sections · (.+)$/, (n, d) => `${n} 段支路 · ${d}`],
  [/^Itinerary \((\d+)\)$/, (n) => `路线指示（${n}）`],

  [/^(\d+) points$/, (n) => `${n} 个地点`],
  [/^(\d+) points at this place$/, (n) => `此处有 ${n} 个地点`],
  [/^(\d+) points close together$/, (n) => `${n} 个相邻的地点`],
  [/^See the (\d+) points$/, (n) => `查看 ${n} 个地点`],
  [/^(\d+) crossings here$/, (n) => `此处有 ${n} 项`],
  [/^(\d+) instructions$/, (n) => `${n} 条指示`],
  [
    /^(\d+) stretch(?:es)?(; grades and surface once loaded)?$/,
    (n, partial) => `${n} 个路段${partial ? '（坡度和路面待加载）' : ''}`,
  ],
  [
    /^(\d+) (?:sheet|sheets), (\d+) pages$/,
    (n, pages) => `${n} 张纸，${pages} 页`,
  ],
  [/^at ([\d.,]+\s(?:km\/h|mph))$/, (speed) => `按 ${speed} 计算`],
  [/^Set point (\d+)\.$/, (n) => `请设置地点 ${n}。`],
  [/^Stop · (.+)$/, (at) => `途经点 · ${at}`],
  [/^Select point (\d+)$/, (n) => `选择地点 ${n}`],
  [/^Remove point (\d+)$/, (n) => `移除地点 ${n}`],
  [/^Move point (\d+)$/, (n) => `移动地点 ${n}`],
  [/^(\d+)\. (Start|Destination|Via)$/, (n, kind) => `${n}. ${zhHans[kind]}`],
];
/** How long to wait. */
const wait = (n: string, unit: string) =>
  `${n} ${{ s: '秒', min: '分钟', h: '小时' }[unit.trim()] ?? unit}`;
/** A spoken distance: the unit word translated, next to its number. */
function spokenDistance(distance: string): string {
  const words: Record<string, string> = {
    meters: '米',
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
 * sentence, with the road after it: "右转进入中山路".
 */
function spokenInstruction(instruction: string, road?: string): string {
  const source = instruction.charAt(0).toUpperCase() + instruction.slice(1);
  const words = translate(source, 'zh-Hans')
    .replace(/^(左|右)$/, '$1转')
    .replace(/^(左侧|右侧)?匝道$/, '驶入$1匝道')
    .replace(/^(左侧|右侧)?出口$/, '从$1出口驶出')
    .replace(/^(.+) 号出口$/, '从 $1 号出口驶出')
    .replace(/^环岛$/, '进入环岛')
    .replace(/^环岛，第 (\d+) 个出口$/, '进入环岛，从第 $1 个出口驶出');
  return road ? `${words}，进入${road}` : words;
}
export const dictionary: Words = { words: zhHans, patterns };
