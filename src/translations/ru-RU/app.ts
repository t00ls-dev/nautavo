import { translate, type Words } from '../../dictionary';

/**
 * The app in Russian, by its English source, with the title and the
 * description of every page, addressing the reader as вы. Glossary (one term per
 * concept): маршрут is the route, трек the track of a file, курс the TCX and FIT
 * course; указания both the directions and the tab that lists them, повороты the
 * turns a device announces. Старт / финиш / остановка are the points, which are
 * точки, and отправление the departure. Высота is the elevation, набор высоты its
 * gain, подъёмы the climbs and уклон the grade; покрытие the surface, мосты и
 * переправы the Crossings coloring (bridges, tunnels, ferries), обочина the
 * shoulder, "Внимание" the Attention notice, избранное the favorites, сохранённое
 * the Saved area and резервная копия their file. With ё, and with no dash, which
 * the project does not write: a sentence that would need one is said otherwise.
 */
const ru: Record<string, string> = {
  // The titles and the descriptions of the pages (src/seo.ts).
  'Nautavo: Route Planner & GPX Export':
    'Nautavo: Планировщик маршрутов и экспорт GPX',
  'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, then print, share or download GPX.':
    'Стройте маршруты по дорогам, импортируйте GPX, FIT или TCX, смотрите активности, погоду, высоту, покрытие и мосты, печатайте, делитесь и скачивайте GPX.',
  'Nautavo: Route Planner': 'Nautavo: Планировщик маршрутов',
  'Nautavo: Saved': 'Nautavo: Сохранённое',
  'Nautavo: My account': 'Nautavo: Мой аккаунт',
  'Nautavo: Settings': 'Nautavo: Настройки',
  'Nautavo: Route Planning & GPX Help': 'Nautavo: Справка по маршрутам и GPX',
  'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.':
    'Как строить и менять маршруты, импортировать GPX, FIT и TCX, воспроизводить активности, смотреть погоду, высоту, покрытие, мосты, печатать и делиться.',
  "Nautavo: What's New": 'Nautavo: Что нового',
  'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.':
    'Что изменилось в Nautavo за последнее время: главные новые функции и улучшения планировщика маршрутов и экспорта GPX, сначала новые, и прошлые месяцы.',
  "Nautavo: What's New in December 2026": 'Nautavo: Что нового в декабре 2026',
  'The main changes in Nautavo in December 2026: the new home page, the account with sync, the address search, Attention, and a clearer map and weather.':
    'Главные изменения в декабре 2026 года: новая главная страница, аккаунт с синхронизацией, поиск адресов, раздел "Внимание", более понятные карта и погода.',
  "Nautavo: What's New in November 2026": 'Nautavo: Что нового в ноябре 2026',
  'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.':
    'Главные изменения в ноябре 2026 года: первая версия, навигация, избранные места, записанные активности, печать маршрута, мосты, переправы и другое.',
  'Nautavo: A Komoot Alternative for Route Planning':
    'Nautavo: Альтернатива Komoot для маршрутов',
  'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.':
    'Сравнение Nautavo и Komoot: построение маршрутов, импорт GPX, FIT и TCX, погода, высота, печать, навигация и перенос маршрутов из Komoot.',
  'Nautavo: Route Planners Compared':
    'Nautavo: Сравнение планировщиков маршрутов',
  'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.':
    'Сравнение Nautavo, Komoot, Strava, Ride with GPS и Plotaroute: маршруты, импорт и экспорт файлов, погода, высота, офлайн-карты и навигация.',
  'Nautavo: How to Create a GPX File': 'Nautavo: Как создать файл GPX',
  'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.':
    'Создайте файл GPX из маршрута на карте: добавьте точки, проверьте маршрут и экспортируйте весь трек в GPX или курс с поворотами в TCX и FIT.',
  'Nautavo: How to Plan a Cycling Route':
    'Nautavo: Как спланировать веломаршрут',
  'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.':
    'Постройте веломаршрут по реальным дорогам, проверьте погоду на время проезда, подъёмы, покрытие и мосты, затем экспортируйте, распечатайте или отправьте.',
  'Nautavo: Privacy': 'Nautavo: Конфиденциальность',
  'What Nautavo keeps on your device and in your account, what it sends to routing, search, weather and map services, and how visits are counted.':
    'Что Nautavo хранит на устройстве и в аккаунте, что отправляет службам маршрутов, поиска, погоды и карт и как считаются посещения.',
  'Nautavo: Terms of Use': 'Nautavo: Условия использования',
  'The terms for using Nautavo: a route planner offered as it is, the account and its sync, map data and services, and the traffic rules on the way.':
    'Условия использования Nautavo: планировщик предоставляется как есть, аккаунт и синхронизация, картографические данные и службы, правила движения в пути.',
  Navigate: 'Навигация',
  'Start navigation': 'Начать навигацию',
  'End navigation': 'Завершить навигацию',
  End: 'Завершить',
  // A waypoint of a file without a name.
  Stop: 'Остановка',
  Navigation: 'Навигация',
  'Before you go': 'Перед началом',
  'Navigation is still being tested and can go wrong, especially without signal. For long trips, you can':
    'Навигация ещё проходит проверку и может ошибаться, особенно без сигнала. Для дальних поездок можно',
  'export the route': 'экспортировать маршрут',
  'to a navigation app.': 'в навигационное приложение.',
  'Continue navigation?': 'Продолжить навигацию?',
  'The page reloaded during navigation. Continue on the same route?':
    'Страница перезагрузилась во время навигации. Продолжить по тому же маршруту?',
  'Continue navigation': 'Продолжить навигацию',
  'Not now': 'Не сейчас',
  'Avoid handling the phone while moving: use a mount in view and check the route before you leave.':
    'Не держите телефон в руках на ходу: закрепите его на виду и проверьте маршрут до выезда.',
  'Keep this tab open and the screen on, or the browser stops following you.':
    'Не закрывайте эту вкладку и не выключайте экран, иначе браузер перестанет следить за вами.',
  "Don't show this notice again": 'Больше не показывать это сообщение',
  'Show the start notice': 'Показывать сообщение перед началом',
  'Off the route, a way back is recalculated when online; turn it off to follow the planned track exactly.':
    'При отклонении от маршрута путь обратно строится заново, если есть сеть; отключите это, чтобы точно следовать плану.',
  'Recalculate off route': 'Перестраивать при отклонении от маршрута',
  'Automatic recalculation on': 'Автоматическое перестроение включено',
  'Turn off': 'Отключить',
  Then: 'Затем',
  'You have arrived': 'Вы на месте',
  'Weak GPS signal': 'Слабый сигнал GPS',
  'Waiting for GPS': 'Ожидание GPS',
  'Route overview': 'Весь маршрут',
  'Re-center': 'Вернуть к моему положению',
  'North up': 'Север вверху',
  'Compass imprecise. Move the phone in a figure 8.':
    'Компас неточен. Опишите телефоном цифру 8.',
  'This browser cannot draw the map. The panel still plans and exports the route.':
    'Этот браузер не может показать карту. Панель по-прежнему строит и экспортирует маршрут.',
  'The map could not be loaded. The route still shows.':
    'Не удалось загрузить карту. Маршрут всё равно показан.',
  'Terrain Tiles by Mapzen on AWS Open Data':
    'Terrain Tiles от Mapzen на AWS Open Data',
  'Elevation sources: SRTM, GMTED2010, ETOPO1 and others':
    'Источники высот: SRTM, GMTED2010, ETOPO1 и другие',
  'This browser cannot draw the map. Follow the directions.':
    'Этот браузер не может показать карту. Следуйте указаниям.',
  'Back to route': 'Назад к маршруту',
  'Which way are you going?': 'В какую сторону вы едете?',
  'Recalculate route': 'Перестроить маршрут',
  'Recalculating…': 'Маршрут перестраивается…',
  'Route recalculated': 'Маршрут перестроен',
  'Could not recalculate the route': 'Не удалось перестроить маршрут',
  'Off the route': 'Вне маршрута',
  'You have arrived.': 'Вы на месте.',
  'You are off the route.': 'Вы отклонились от маршрута.',
  'Back on the route.': 'Вы снова на маршруте.',
  'Route recalculated.': 'Маршрут перестроен.',
  'Navigation started.': 'Навигация началась.',
  'Speak the directions': 'Озвучивать указания',
  Development: 'Разработка',
  Build: 'Сборка',
  'Show Turnstile while it checks': 'Показывать Turnstile во время проверки',
  'Voice on': 'Голос включён',
  'Voice off': 'Голос выключен',
  'Upcoming turns': 'Ближайшие повороты',
  Now: 'Сейчас',
  'Place or coordinates': 'Место или координаты',
  'Your location is not available.': 'Ваше местоположение недоступно.',
  'Search is unavailable right now.': 'Поиск сейчас недоступен.',
  'Choose the place from the search, or paste coordinates.':
    'Выберите место из поиска или вставьте координаты.',
  Place: 'Место',
  'Edit favorite': 'Изменить место в избранном',
  'Shared without elevation.': 'Отправлено без высоты.',
  'Favorite saved on this device.': 'Место сохранено на этом устройстве.',
  'Could not save the favorite on this device.':
    'Не удалось сохранить место на этом устройстве.',
  'This point': 'Эта точка',
  'E.g. Corner bakery': 'Например, пекарня на углу',
  Icon: 'Значок',
  Home: 'Дом',
  Work: 'Работа',
  Favorite: 'Избранное',
  Save: 'Сохранить',
  Name: 'Название',
  'Favorite deleted.': 'Место удалено из избранного.',
  'Could not access favorites.': 'Не удалось открыть избранное.',
  Backup: 'Резервная копия',
  'Backup not saved': 'Резервная копия не сохранена',
  'Backup download started.': 'Началось скачивание резервной копии.',
  'Account data download started.': 'Началось скачивание данных аккаунта.',
  'Signed out on this device. Keep this page open: the account ends the session once you are online.':
    'Вы вышли из аккаунта на этом устройстве. Не закрывайте страницу: аккаунт завершит сеанс, когда появится сеть.',
  'Local route storage is blocked by another tab.':
    'Хранилище маршрутов занято другой вкладкой.',
  'All data was read. Tap Save backup again.':
    'Все данные прочитаны. Снова нажмите "Сохранить резервную копию".',
  'Could not read all data. No backup was saved.':
    'Не удалось прочитать все данные. Резервная копия не сохранена.',
  'No favorites. Add one here.':
    'В избранном пока пусто. Добавьте место здесь.',
  'Add favorite': 'Добавить в избранное',
  'Favorite places': 'Избранные места',
  Favorites: 'Избранное',
  'Name the favorite before saving.':
    'Дайте месту название, прежде чем сохранять.',
  'Invalid favorite place.': 'Недопустимое место в избранном.',
  'This favorite was deleted in another tab.':
    'Это место удалено в другой вкладке.',
  'A favorite with this name already exists.':
    'Место с таким названием уже есть.',
  'A favorite with this name already exists. Replace it or use another name?':
    'Место с таким названием уже есть. Заменить его или выбрать другое название?',
  'Use another name': 'Выбрать другое название',
  'Replace favorite': 'Заменить место',
  'Favorite restored.': 'Место возвращено в избранное.',
  'A saved route with this name already exists.':
    'Сохранённый маршрут с таким названием уже есть.',
  'Saved route restored.': 'Сохранённый маршрут восстановлен.',
  'Invalid favorite in the backup.':
    'Недопустимое избранное место в резервной копии.',
  'Straight line, not by road': 'Прямая линия, не по дороге',
  'No map. The route and your position still show.':
    'Нет карты. Маршрут и ваше положение всё равно показаны.',
  'Navigation needs location, which this browser does not offer here.':
    'Навигации нужно местоположение, но этот браузер его здесь не даёт.',
  'This needs a connection. Try again when you are back online.':
    'Для этого нужна сеть. Повторите, когда появится подключение.',
  'No connection. The route on screen is kept; calculate it again when you are back online.':
    'Нет сети. Маршрут на экране сохранён; пересчитайте его, когда сеть появится.',
  'No connection. The route will be calculated when the connection returns.':
    'Нет сети. Маршрут будет построен, когда появится подключение.',
  'No connection. The weather will load when the connection returns.':
    'Нет сети. Погода загрузится, когда появится подключение.',
  'No connection. The elevation will load when the connection returns.':
    'Нет сети. Высота загрузится, когда появится подключение.',
  'No connection. The surface will load when the connection returns.':
    'Нет сети. Покрытие загрузится, когда появится подключение.',
  'No connection. Directions will be added when the connection returns.':
    'Нет сети. Указания будут добавлены, когда появится подключение.',
  'You are offline. The route on screen and saved routes still work; routing, search, weather, elevation and surface need a connection.':
    'Вы не в сети. Маршрут на экране и сохранённые маршруты доступны; для построения, поиска, погоды, высоты и покрытия нужна сеть.',
  'View weather': 'Смотреть погоду',
  'Show on map': 'Показать на карте',
  Weather: 'Погода',
  'Wind toward': 'Ветер дует на',
  'Zoom in to see them': 'Увеличьте масштаб, чтобы увидеть их',
  'Zoom in to separate them': 'Увеличьте масштаб, чтобы разделить их',
  North: 'Север',
  'North-east': 'Северо-восток',
  East: 'Восток',
  'South-east': 'Юго-восток',
  South: 'Юг',
  'South-west': 'Юго-запад',
  West: 'Запад',
  'North-west': 'Северо-запад',
  'Calm wind': 'Штиль',
  'Wind unavailable': 'Нет данных о ветре',
  'Departure must be within the last 90 days.':
    'Отправление может быть не раньше чем 90 дней назад.',
  'No alert': 'Без предупреждений',
  Rain: 'Дождь',
  'Weather along the route': 'Погода на маршруте',
  'Loading weather…': 'Погода загружается…',
  'Weather data license: CC BY 4.0': 'Лицензия погодных данных: CC BY 4.0',
  'Try again': 'Повторить',
  'Updating weather…': 'Погода обновляется…',
  'Passage times exceed the fetched interval.':
    'Время проезда выходит за пределы загруженного прогноза.',
  'Weather data by Open-Meteo': 'Погодные данные: Open-Meteo',
  'Passage times and risk summaries calculated by Nautavo.':
    'Время проезда и сводку рисков рассчитывает Nautavo.',
  'Automatic departure': 'Время отправления: автоматически',
  'Choose departure': 'Выбрать время отправления',
  'Choose a departure to see the weather along the route.':
    'Выберите время отправления, чтобы увидеть погоду на маршруте.',
  'Choose a departure date and time.': 'Выберите дату и время отправления.',
  'Departure and arrival, including the weather margin, must fit within the 16-day forecast.':
    'Отправление и прибытие с запасом времени для прогноза должны укладываться в 16 дней.',
  'Calculate or import a route first.':
    'Сначала постройте или импортируйте маршрут.',
  'Weather service returned an invalid response.':
    'Служба погоды прислала неверный ответ.',
  'Weather usage limit reached.': 'Достигнут лимит запросов погоды.',
  'Elevation usage limit reached.': 'Достигнут лимит запросов высоты.',
  'Weather unavailable. Try again.': 'Погода недоступна. Повторите попытку.',
  'Weather request timed out. Try again.':
    'Служба погоды не ответила вовремя. Повторите попытку.',
  'Weather network error. Check your connection and try again.':
    'Ошибка сети при запросе погоды. Проверьте подключение и повторите попытку.',
  Thunderstorm: 'Гроза',
  'Heavy rain': 'Сильный дождь',
  'Rain risk': 'Риск дождя',
  'Light rain likely': 'Вероятен слабый дождь',
  'Fog / low visibility': 'Туман / плохая видимость',
  'Strong wind gusts': 'Сильные порывы ветра',
  'Cold / possible ice': 'Холод / возможен гололёд',
  'Extreme heat': 'Сильная жара',
  'Some weather data unavailable': 'Часть погодных данных недоступна',
  'Clear sky': 'Ясно',
  'Mainly clear': 'В основном ясно',
  'Partly cloudy': 'Переменная облачность',
  Overcast: 'Пасмурно',
  Fog: 'Туман',
  'Freezing fog': 'Туман с изморозью',
  'Light drizzle': 'Слабая морось',
  'Moderate drizzle': 'Умеренная морось',
  'Dense drizzle': 'Сильная морось',
  'Freezing drizzle': 'Переохлаждённая морось',
  'Light rain': 'Слабый дождь',
  'Moderate rain': 'Умеренный дождь',
  'Freezing rain': 'Ледяной дождь',
  'Light snow': 'Слабый снег',
  'Moderate snow': 'Умеренный снег',
  'Heavy snow': 'Сильный снег',
  'Snow grains': 'Снежная крупа',
  'Rain showers': 'Ливневый дождь',
  'Heavy rain showers': 'Сильный ливень',
  'Snow showers': 'Ливневый снег',
  'Thunderstorm with hail': 'Гроза с градом',
  'Weather unavailable': 'Погода недоступна',
  'Layers and analyses': 'Слои и анализ',
  'Base map': 'Карта',
  Itinerary: 'Указания',
  Language: 'Язык',
  Route: 'Маршрут',
  'Or start from': 'Или начните так',
  'Import a file': 'Импортировать файл',
  'Mark the exact spot': 'Отметить точное место',
  'Move the map to mark the exact spot':
    'Сдвиньте карту, чтобы отметить точное место',
  'Address, place or coordinates': 'Адрес, место или координаты',
  'Address or place': 'Адрес или место',
  'Results near the map': 'Результаты рядом с областью карты',
  'Results near you or the map': 'Результаты рядом с вами или с областью карты',
  'Other regions': 'Другие регионы',
  Results: 'Результаты',
  Coordinates: 'Координаты',
  'Search in another region': 'Искать в другом регионе',
  'Number not found': 'Номер дома не найден',
  Back: 'Назад',
  'You are offline. The search needs a connection.':
    'Вы не в сети. Для поиска нужно подключение.',
  'The search is busy. Wait a moment and try again.':
    'Поиск перегружен. Подождите немного и повторите попытку.',
  'Place the start with the crosshair': 'Укажите старт перекрестием',
  'Plan a route': 'Спланировать маршрут',
  'GPX, FIT or TCX': 'GPX, FIT или TCX',
  Standard: 'Обычная',
  Topographic: 'Рельеф',
  Satellite: 'Спутник',
  'Share GPX': 'Поделиться GPX',
  'Map point': 'Точка на карте',
  'Suggestions unavailable. Press Enter to search addresses.':
    'Подсказки недоступны. Нажмите Enter, чтобы искать адреса.',
  'No suggestions found. Press Enter to search addresses.':
    'Подсказок нет. Нажмите Enter, чтобы искать адреса.',
  'The route already has 50 points.': 'В маршруте уже 50 точек.',
  'Route panel': 'Панель маршрута',
  'Map credits': 'Источники карты',
  '© OpenStreetMap contributors': '© участники OpenStreetMap',
  Close: 'Закрыть',
  'Open near me': 'Открывать рядом со мной',
  'Use my location': 'Использовать моё местоположение',
  'Full screen': 'Во весь экран',
  'Location requires HTTPS. Open the secure site or choose a point on the map.':
    'Для местоположения нужен HTTPS. Откройте защищённый сайт или выберите точку на карте.',
  'This browser does not support location. Choose a point on the map.':
    'Этот браузер не поддерживает определение местоположения. Выберите точку на карте.',
  'Finding your location…': 'Определяем ваше местоположение…',
  'Location permission denied. Allow location in your browser site settings, then try again. You can still plan routes without GPS.':
    'Доступ к местоположению запрещён. Разрешите его в настройках сайта в браузере и повторите попытку. Строить маршруты можно и без GPS.',
  'Location timed out. Move to an open area and try again, or choose a point on the map.':
    'Не удалось вовремя определить местоположение. Выйдите на открытое место и повторите попытку или выберите точку на карте.',
  'Location unavailable. Check your device location settings or choose a point on the map.':
    'Местоположение недоступно. Проверьте настройки геолокации на устройстве или выберите точку на карте.',
  Help: 'Справка',
  'Terms of use': 'Условия использования',
  'Save route': 'Сохранить',
  'Save route (title)': 'Сохранить маршрут',
  Export: 'Экспорт',
  Ascent: 'Набор',
  Show: 'Показать',
  'Show ascent': 'Показать набор высоты',
  'No departure': 'Без отправления',
  'Main roads': 'Крупные дороги',
  'Avoid unpaved': 'Без грунтовок',
  'Avoid unpaved roads': 'Избегать дорог без покрытия',
  'This route may use unpaved roads.':
    'Этот маршрут может проходить по дорогам без покрытия.',
  'This route uses a ferry.': 'На этом маршруте есть паром.',
  'Take the ferry': 'Плыть на пароме',
  'Allow unpaved roads': 'Разрешить дороги без покрытия',
  'Longer than the daylight at this speed.':
    'Дольше светового дня при такой скорости.',
  // Services in Settings (#51), only in a development build.
  Services: 'Службы',
  Routes: 'Маршруты',
  Search: 'Поиск',
  Failed: 'Ошибки',
  Refused: 'Отказы',
  'Route too long': 'Слишком длинный маршрут',
  'No road near a point': 'Рядом с точкой нет дороги',
  'No route between the points': 'Между точками нет маршрута',
  Limit: 'Лимит',
  Offline: 'Нет сети',
  'Not used': 'Не используется',
  Fallback: 'Запасная',
  map: 'карта',
  relief: 'рельеф',
  satellite: 'спутник',
  'up to 1 per second': 'до 1 в секунду',
  'moderate use': 'умеренное использование',
  'no limit': 'без лимита',
  'no published limit': 'лимит не опубликован',
  '1 request': '1 запрос',
  Minute: 'Минута',
  Hour: 'Час',
  'Coordinates for weather and elevation on this page, as Open-Meteo counts them; the app stops just below its free limits.':
    'Координаты для погоды и высоты на этой странице, как их считает Open-Meteo; приложение останавливается чуть раньше его бесплатных лимитов.',
  to: '–',
  'Name the route to save it.': 'Дайте маршруту название, чтобы сохранить его.',
  'Route file': 'Файл маршрута',
  'File format': 'Формат файла',
  'For any app or device': 'Для любого приложения или устройства',
  'Announces the turns on GPS devices':
    'Сообщает о поворотах на устройствах с GPS',
  'For Garmin, Wahoo and similar devices':
    'Для Garmin, Wahoo и похожих устройств',
  Send: 'Отправить',
  'Recalculated when opened': 'Пересчитывается при открытии',
  'Update saved route': 'Обновить сохранённый маршрут',
  'Saved routes': 'Сохранённые маршруты',
  'No saved routes': 'Нет сохранённых маршрутов',
  'Save a route to find and open it again here.':
    'Сохраните маршрут, чтобы найти и снова открыть его здесь.',
  Open: 'Открыть',
  'Download GPX': 'Скачать GPX',
  Delete: 'Удалить',
  'Save backup': 'Сохранить резервную копию',
  'Import backup': 'Импорт резервной копии',
  // The optional account (src/app/account/).
  'My account': 'Мой аккаунт',
  'Sent to': 'Отправлено на',
  'Edit email': 'Изменить почту',
  Next: 'Далее',
  'Type DELETE to confirm': 'Введите УДАЛИТЬ для подтверждения',
  DELETE: 'УДАЛИТЬ',
  Email: 'Эл. почта',
  'Send code': 'Отправить код',
  'Wait for the check…': 'Дождитесь проверки…',
  'Enter the code we sent to your email':
    'Введите код, который мы отправили вам на почту',
  'Confirm code': 'Подтвердить код',
  'Check the code and type it again.': 'Проверьте код и введите его снова.',
  'Could not check the code. Check your connection and type it again.':
    'Не удалось проверить код. Проверьте подключение и введите его снова.',
  'Too many attempts. Try again later.':
    'Слишком много попыток. Повторите позже.',
  'Too many codes were requested. Try again later.':
    'Запрошено слишком много кодов. Повторите позже.',
  'By signing in you accept the': 'Входя, вы принимаете',
  Terms: 'условия',
  'and the': 'и',
  'Privacy notice': 'уведомление о конфиденциальности',
  'Sign in': 'Войти',
  'New code': 'Новый код',
  'A code was sent to this email less than a minute ago.':
    'Код был отправлен на этот адрес меньше минуты назад.',
  'Code sent.': 'Код отправлен.',
  'Download my account data': 'Скачать данные аккаунта',
  'Keep a copy before deleting': 'Сохраните копию перед удалением',
  'Sign out': 'Выйти',
  'Routes stay on this device': 'Маршруты остаются на этом устройстве',
  'Sync now': 'Синхронизировать',
  'Needs a connection': 'Нужно подключение',
  'Did not finish. Try again.': 'Не завершено. Повторите попытку.',
  'Too many requests. Try later.': 'Слишком много запросов. Повторите позже.',
  'Sync active in another tab': 'Синхронизация идёт в другой вкладке',
  'Another tab was syncing': 'Синхронизация шла в другой вкладке',
  'Some changes not synced': 'Не все изменения синхронизированы',
  'Account space': 'Место в аккаунте',
  'Not known yet': 'Пока неизвестно',
  'Delete account': 'Удалить аккаунт',
  'Delete account?': 'Удалить аккаунт?',
  'Deletion is permanent. Before you continue, check what changes.':
    'Удаление необратимо. Прежде чем продолжить, посмотрите, что изменится.',
  'On the account': 'В аккаунте',
  'The account and its synced routes and favorites will be deleted.':
    'Аккаунт и его синхронизированные маршруты и избранные места будут удалены.',
  'On this device': 'На этом устройстве',
  'The copies already saved in this browser stay.':
    'Копии, уже сохранённые в этом браузере, останутся.',
  "Ask for a one-time code to confirm that you have access to the account's email.":
    'Запросите одноразовый код, чтобы подтвердить доступ к почте аккаунта.',
  'Account email': 'Почта аккаунта',
  '6-digit code': 'Код из 6 цифр',
  'Send a new code': 'Отправить новый код',
  'Checking the code…': 'Код проверяется…',
  'Deletion is permanent. It erases the account and its synced routes and favorites.':
    'Удаление необратимо. Оно стирает аккаунт и его синхронизированные маршруты и избранные места.',
  'The confirmation expired. Ask for a new code.':
    'Срок подтверждения истёк. Запросите новый код.',
  'Account deleted': 'Аккаунт удалён',
  'Your session has ended. The routes and favorites already in this browser are still in Saved.':
    'Сеанс завершён. Маршруты и избранные места, которые уже есть в этом браузере, по-прежнему в разделе "Сохранённое".',
  'Go to Saved': 'Открыть "Сохранённое"',
  Privacy: 'Конфиденциальность',
  'Could not confirm whether the account was deleted.':
    'Не удалось подтвердить, удалён ли аккаунт.',
  'Syncing…': 'Синхронизация…',
  '1 item could not be read here and is in the file as stored.':
    '1 запись не удалось прочитать здесь, она в файле в том виде, в каком хранилась.',
  '1 item only on this device': '1 запись только на этом устройстве',
  'To keep a copy, go to Settings and tap Save backup.':
    'Чтобы сохранить копию, откройте "Настройки" и нажмите "Сохранить резервную копию".',
  'Over the size limit for a route': 'Превышен предельный размер маршрута',
  'Over the size limit for a place': 'Превышен предельный размер места',
  'No room on the account': 'В аккаунте нет места',
  'The server has no room for now': 'На сервере пока нет места',
  'The account has reached its item limit':
    'В аккаунте достигнут лимит записей',
  'Not everything synced': 'Не всё синхронизировано',
  'The account has an earlier version.': 'В аккаунте более ранняя версия.',
  'This route is only on this device.':
    'Этот маршрут есть только на этом устройстве.',
  'Could not confirm whether the account has a copy of this route.':
    'Не удалось подтвердить, есть ли в аккаунте копия этого маршрута.',
  'No room to sync the changes': 'Нет места для синхронизации изменений',
  'Not synced yet': 'Ещё не синхронизировано',
  '1 route only on this device': '1 маршрут только на этом устройстве',
  '1 place only on this device': '1 место только на этом устройстве',
  '1 route on the account could not be read':
    '1 маршрут в аккаунте не удалось прочитать',
  '1 place on the account could not be read':
    '1 место в аккаунте не удалось прочитать',
  '1 item on the account could not be read':
    '1 запись в аккаунте не удалось прочитать',
  "We'll try again when you reopen the app.":
    'Мы повторим попытку, когда вы снова откроете приложение.',
  'See routes': 'Показать маршруты',
  'See places': 'Показать места',
  'See items': 'Показать записи',
  Hide: 'Скрыть',
  'The account refused it': 'Отклонено аккаунтом',
  'Sending code…': 'Код отправляется…',
  'Signing in…': 'Выполняется вход…',
  'Exporting…': 'Экспорт…',
  'Deleting the account…': 'Аккаунт удаляется…',
  'Enter a valid email address.': 'Введите действительный адрес почты.',
  'Enter the 6-digit code.': 'Введите код из 6 цифр.',
  'Your session ended. Sign in again.': 'Сеанс завершён. Войдите снова.',
  'Signed out. Your routes stay on this device.':
    'Вы вышли из аккаунта. Ваши маршруты остаются на этом устройстве.',
  'Wrong code. Check it and try again.':
    'Неверный код. Проверьте его и повторите попытку.',
  'This code has expired. Ask for a new one.':
    'Срок действия кода истёк. Запросите новый.',
  'Too many tries. Ask for a new code.':
    'Слишком много попыток. Запросите новый код.',
  'The check did not pass. Try again.':
    'Проверка не пройдена. Повторите попытку.',
  'The code could not be sent. Try again later.':
    'Не удалось отправить код. Повторите позже.',
  'Something went wrong. Try again.': 'Что-то пошло не так. Повторите попытку.',
  'Saved route opened.': 'Сохранённый маршрут открыт.',
  'Saved route deleted.': 'Сохранённый маршрут удалён.',
  'Could not access saved routes.': 'Не удалось открыть сохранённые маршруты.',
  'Local route storage is unavailable in this browser.':
    'Хранилище маршрутов недоступно в этом браузере.',
  'Route saved on this device.': 'Маршрут сохранён на этом устройстве.',
  'Could not save locally. Download the GPX to keep it.':
    'Не удалось сохранить на устройстве. Скачайте GPX, чтобы не потерять маршрут.',
  'Choose a backup smaller than 50 MB.':
    'Выберите резервную копию меньше 50 МБ.',
  'Could not import this route backup.':
    'Не удалось импортировать эту резервную копию.',
  'Route name': 'Название маршрута',
  'Average speed': 'Средняя скорость',
  General: 'Общие',
  'Move points': 'Перемещение точек',
  Magnifier: 'Лупа',
  Crosshair: 'Перекрестие',
  Cancel: 'Отмена',
  'Drag or use the arrow keys to reorder':
    'Перетащите или нажимайте стрелки, чтобы изменить порядок',
  Confirm: 'Подтвердить',
  Outbound: 'Туда',
  Return: 'Обратно',
  Kilometers: 'Километры',
  Miles: 'Мили',
  'Calculate route': 'Построить маршрут',
  Undo: 'Отменить',
  'Change undone.': 'Изменение отменено.',
  Redo: 'Вернуть',
  'More map tools': 'Другие инструменты карты',
  'Change redone.': 'Изменение возвращено.',
  'Set on map': 'Указать на карте',
  'Set your start.': 'Укажите старт.',
  'Set your destination.': 'Укажите финиш.',
  'Enter a place, or paste coordinates.':
    'Введите место или вставьте координаты.',
  'Enter a place or valid coordinates.':
    'Введите место или допустимые координаты.',
  'Round trip added. Check stops on divided roads.':
    'Добавлен обратный путь. Проверьте остановки на дорогах с разделительной полосой.',
  'Link not copied. Copy it from your address bar.':
    'Ссылка не скопирована. Скопируйте её из адресной строки.',
  'Return to start': 'Возврат к старту',
  'Unnamed road': 'Дорога без названия',
  'Zoom in': 'Приблизить',
  'Zoom out': 'Отдалить',
  'Plan your route': 'Спланируйте маршрут',
  Points: 'Точки',
  'Add stop': 'Добавить остановку',
  Reverse: 'Развернуть',
  'Starting point': 'Старт',
  'Choose on map': 'Выбрать на карте',
  'My location': 'Моё местоположение',
  'Add a stop': 'Добавить остановку',
  'Drag to add a stop': 'Перетащите, чтобы добавить остановку',
  'Add a stop here': 'Добавить остановку здесь',
  'Remove start': 'Убрать старт',
  'Remove stop': 'Убрать остановку',
  'Remove destination': 'Убрать финиш',
  'Move point': 'Переместить точку',
  'Drag here to remove': 'Перетащите сюда, чтобы убрать',
  'Release to remove': 'Отпустите, чтобы убрать',
  'Prefer main roads': 'Предпочитать крупные дороги',
  Settings: 'Настройки',
  // The main navigation's areas (src/app/AppNav.tsx).
  Main: 'Основное меню',
  Plan: 'Маршрут',
  Saved: 'Сохранённое',
  More: 'Ещё',
  'Loading…': 'Загрузка…',
  // Opening a saved route over unsaved work (src/app/SavedArea.tsx).
  'Open another route?': 'Открыть другой маршрут?',
  'The route you are editing is not saved. Opening this one replaces it; Undo brings it back.':
    'Маршрут, который вы меняете, не сохранён. Если открыть этот маршрут, он заменит текущий; "Отменить" вернёт прежний.',
  'Open route': 'Открыть маршрут',
  Units: 'Единицы',
  'Map and points': 'Карта и точки',
  'Fit route': 'Весь маршрут на экране',
  'Set your start and destination.': 'Укажите старт и финиш.',
  'Updating…': 'Обновление…',
  'Calculating…': 'Маршрут строится…',
  'Still waiting for the server…': 'Сервер ещё не ответил…',
  'Calculation cancelled.': 'Построение отменено.',
  'Route ready.': 'Маршрут готов.',
  'Searching…': 'Поиск…',
  'Reading file…': 'Файл читается…',
  'Choose a place.': 'Выберите место.',
  'GPX download started.': 'Началось скачивание GPX.',
  'Download TCX with turns': 'Скачать TCX с поворотами',
  'Share TCX with turns': 'Поделиться TCX с поворотами',
  'TCX download started.': 'Началось скачивание TCX.',
  'Download FIT with turns': 'Скачать FIT с поворотами',
  'Share FIT with turns': 'Поделиться FIT с поворотами',
  'FIT download started.': 'Началось скачивание FIT.',
  'Download started, without elevation.': 'Скачивание началось, без высоты.',
  'Not exported: the route changed meanwhile. Export it again.':
    'Не экспортировано: маршрут тем временем изменился. Экспортируйте его снова.',
  'Without elevation: open Elevation to include it.':
    'Без высоты: откройте раздел "Высота", чтобы добавить её.',
  'Course exported without turns: directions are not available now.':
    'Курс экспортирован без поворотов: указания сейчас недоступны.',
  'Link copied.': 'Ссылка скопирована.',
  'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.':
    'Ссылка скопирована. При открытии маршрут пересчитывается и может отличаться от импортированного трека; чтобы передать точный трек, поделитесь GPX.',
  '1 point far from the track was not imported.':
    '1 точка далеко от трека не импортирована.',
  '1 point past the 50-point limit was not imported.':
    '1 точка сверх лимита в 50 точек не импортирована.',
  'Track aligned to the roads.': 'Трек привязан к дорогам.',
  'Keep the recorded track': 'Оставить записанный трек',
  'Recorded track restored.': 'Записанный трек восстановлен.',
  'This route cannot be followed exactly in 1 place:':
    'Этот маршрут нельзя повторить точно в 1 месте:',
  'The route could not be calculated along the imported track now. The imported track is kept.':
    'Сейчас не удалось построить маршрут по импортированному треку. Импортированный трек сохранён.',
  'Route calculated along the imported track.':
    'Маршрут построен по импортированному треку.',
  'Route imported. Edits recalculate only the changed sections.':
    'Маршрут импортирован. При изменениях пересчитываются только затронутые участки.',
  'Finding directions…': 'Указания загружаются…',
  'Directions not added: the road has changed. Calculate route to update it.':
    'Указания не добавлены: дорога изменилась. Постройте маршрут, чтобы обновить его.',
  'Directions unavailable for this track.': 'Для этого трека нет указаний.',
  'Directions unavailable. Try again later.':
    'Указания недоступны. Повторите позже.',
  'Highlighted roads are local sections to review.':
    'Выделены участки местных дорог, которые стоит проверить.',
  'Import GPX, FIT or TCX': 'Импортировать GPX, FIT или TCX',
  'Route points': 'Точки маршрута',
  'Round trip': 'Туда и обратно',
  'Trip options': 'Параметры поездки',
  'More actions': 'Другие действия',
  'Route summary': 'Сводка маршрута',
  'Route details': 'Подробности маршрута',
  "What's new": 'Что нового',
  Import: 'Импорт',
  'Copy route link': 'Скопировать ссылку на маршрут',
  'Copy link': 'Скопировать ссылку',
  'My road trip': 'Моя поездка',
  'Interactive map': 'Интерактивная карта',
  'This route link is invalid. Start a new route below.':
    'Эта ссылка на маршрут недействительна. Начните новый маршрут ниже.',
  'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).':
    'Недопустимые координаты. Укажите широту и долготу (например: -22.90, -43.18).',
  'Could not calculate the route right now. Check the points or try again.':
    'Сейчас не удалось построить маршрут. Проверьте точки или повторите попытку.',
  'The server did not answer correctly.': 'Сервер прислал неверный ответ.',
  'Routing server unavailable. Please try again.':
    'Сервер маршрутов недоступен. Повторите попытку.',
  'A round trip would exceed the 50-point limit.':
    'С обратным путём маршрут превысит лимит в 50 точек.',
  'No address found. Try a nearby street, city, or coordinates.':
    'Адрес не найден. Попробуйте соседнюю улицу, город или координаты.',
  'Search returned invalid coordinates.':
    'Поиск вернул недопустимые координаты.',
  'Address search unavailable. Try again later or paste coordinates.':
    'Поиск адресов недоступен. Повторите позже или вставьте координаты.',
  'Choose a GPX smaller than 10 MB.': 'Выберите GPX меньше 10 МБ.',
  'Choose a file smaller than 10 MB.': 'Выберите файл меньше 10 МБ.',
  'This file is not a valid GPX, TCX or FIT file.':
    'Это не файл GPX, TCX или FIT.',
  'No track or route geometry found in this TCX.':
    'В этом TCX нет трека или линии маршрута.',
  'No track or route geometry found in this FIT.':
    'В этом FIT нет трека или линии маршрута.',
  'The TCX contains invalid coordinates.':
    'В TCX есть недопустимые координаты.',
  'This ZIP has no GPX, TCX or FIT file.':
    'В этом ZIP нет файла GPX, TCX или FIT.',
  'This file is not a valid FIT.': 'Это не файл FIT.',
  'This FIT file is truncated.': 'Этот файл FIT обрезан.',
  'This FIT file is damaged (checksum mismatch).':
    'Этот файл FIT повреждён (не совпадает контрольная сумма).',
  'This file has too many track points.':
    'В этом файле слишком много точек трека.',
  'Invalid route link. Your current route has been kept.':
    'Недействительная ссылка на маршрут. Текущий маршрут сохранён.',
  'This file is not a valid GPX.': 'Это не файл GPX.',
  'No track or route geometry found in this GPX.':
    'В этом GPX нет трека или линии маршрута.',
  'GPX point without coordinates.': 'Точка GPX без координат.',
  'The GPX contains invalid coordinates.':
    'В GPX есть недопустимые координаты.',
  'OSRM returned an invalid route.': 'OSRM прислал неверный маршрут.',
  'Valhalla returned an invalid route.': 'Valhalla прислала неверный маршрут.',
  'No driving route connects these points.':
    'Между этими точками нет автомобильного маршрута.',
  'Use an HTTP(S) server URL without credentials, query or hash.':
    'Укажите адрес сервера HTTP(S) без учётных данных, параметров и якоря.',
  'Use HTTPS for a server accessed from this site.':
    'Для сервера, к которому обращается этот сайт, нужен HTTPS.',
  'This route link is invalid or too large.':
    'Эта ссылка на маршрут недействительна или слишком велика.',
  'This route link contains invalid points or options.':
    'В этой ссылке на маршрут недопустимые точки или параметры.',
  'No valid route geometry to export.': 'Нет линии маршрута для экспорта.',
  'Name your route before saving.':
    'Дайте маршруту название, прежде чем сохранять.',
  'Valhalla could not find a route.': 'Valhalla не нашла маршрут.',
  'The search server returned an invalid response.':
    'Сервер поиска прислал неверный ответ.',
  'Distance and average speed must be valid positive numbers.':
    'Расстояние и средняя скорость должны быть положительными числами.',
  'Imported route': 'Импортированный маршрут',
  Depart: 'Отправление',
  Arrive: 'Прибытие',
  'U-turn': 'Разворот',
  'Sharp right': 'Резко направо',
  'Turn right': 'Направо',
  'Slight right': 'Плавно направо',
  Straight: 'Прямо',
  Left: 'Налево',
  Right: 'Направо',
  'Slight left': 'Плавно налево',
  'Turn left': 'Налево',
  'Sharp left': 'Резко налево',
  Continue: 'Дальше по дороге',
  Roundabout: 'Круговое движение',
  'Leave roundabout': 'Съезд с кольца',
  Ramp: 'Съезд',
  'Ramp left': 'Съезд налево',
  'Ramp right': 'Съезд направо',
  Exit: 'Съезд',
  'Exit left': 'Съезд налево',
  'Exit right': 'Съезд направо',
  'Keep left': 'Держитесь левее',
  'Keep right': 'Держитесь правее',
  'Keep straight': 'Держитесь прямо',
  Merge: 'Слияние дорог',
  'Merge left': 'Влиться в поток слева',
  'Merge right': 'Влиться в поток справа',
  'Lock editing': 'Заблокировать изменения',
  'Unlock editing': 'Разрешить изменения',
  'Route locked. Map, export and sharing still work.':
    'Маршрут заблокирован. Карта, экспорт и отправка работают.',
  'Route locked. Unlock editing to change it.':
    'Маршрут заблокирован. Разрешите изменения, чтобы менять его.',
  'Editing unlocked.': 'Изменения разрешены.',
  Daylight: 'Световой день',
  'Route coloring': 'Раскраска маршрута',
  Elevation: 'Высота',
  'No significant climbs on this route.':
    'На этом маршруте нет заметных подъёмов.',
  max: 'макс.',
  Hardest: 'Самый трудный',
  'Check: tunnel or bridge?': 'Проверьте: туннель или мост?',
  'Loading elevation…': 'Высота загружается…',
  'Grade loaded.': 'Уклон загружен.',
  'Surface loaded.': 'Покрытие загружено.',
  'Crossings loaded.': 'Мосты и переправы загружены.',
  'Shoulder loaded.': 'Обочина загружена.',
  'Attention loaded.': '"Внимание" загружено.',
  'Elevation unavailable.': 'Высота недоступна.',
  'Elevation unavailable. Try again.': 'Высота недоступна. Повторите попытку.',
  'Elevation service returned an invalid response.':
    'Служба высот прислала неверный ответ.',
  'No elevation data for this route.':
    'Для этого маршрута нет данных о высоте.',
  'Elevation estimated from terrain.': 'Высота оценена по рельефу.',
  'Recorded in the imported file.': 'Записано в импортированном файле.',
  'Elevation here': 'Высота здесь',
  Surface: 'Покрытие',
  'Valhalla returned an invalid response.': 'Valhalla прислала неверный ответ.',
  'Loading surface…': 'Покрытие загружается…',
  'Surface unavailable.': 'Покрытие недоступно.',
  'Road data usage limit reached. Try again later.':
    'Достигнут лимит запросов данных о дорогах. Повторите позже.',
  Paved: 'С покрытием',
  Unpaved: 'Без покрытия',
  Unknown: 'Неизвестно',
  'No elevation data here.': 'Здесь нет данных о высоте.',
  'Elevation data: Copernicus DEM GLO-90 via Open-Meteo':
    'Данные о высоте: Copernicus DEM GLO-90 через Open-Meteo',
  'Route marks': 'Отметки на маршруте',
  'Direction arrows': 'Стрелки направления',
  'Weather on the map': 'Погода на карте',
  Grade: 'Уклон',
  'Steep descent (8%+)': 'Крутой спуск (8%+)',
  'Descent (3–8%)': 'Спуск (3–8%)',
  'Flat (under 3%)': 'Ровно (меньше 3%)',
  'Climb (3–8%)': 'Подъём (3–8%)',
  'Steep climb (8%+)': 'Крутой подъём (8%+)',
  None: 'Нет',
  Day: 'День',
  Twilight: 'Сумерки',
  Dark: 'Темнота',
  'Choose a departure date': 'Выберите дату отправления',
  'Simulate route': 'Имитация маршрута',
  Simulate: 'Имитация',
  'See how the route will go, without using your location.':
    'Посмотрите, как пройдёт маршрут, без вашего местоположения.',
  Play: 'Воспроизвести',
  Pause: 'Пауза',
  'Playback speed': 'Скорость воспроизведения',
  'Position along the route': 'Положение на маршруте',
  'Very high UV': 'Очень высокий УФ-индекс',
  'Extreme UV': 'Экстремальный УФ-индекс',
  Departure: 'Отправление',
  Sunrise: 'Восход',
  Sunset: 'Закат',
  Distance: 'Расстояние',
  Time: 'Время',
  Arrival: 'Прибытие',
  Start: 'Старт',
  Destination: 'Финиш',
  Via: 'Остановка',
  // Recorded activities (#156).
  'Recorded activity': 'Записанная активность',
  // Share image (#45).
  'Route image': 'Картинка маршрута',
  'For messages and social media': 'Для сообщений и соцсетей',
  'Share image': 'Отправить картинку',
  'Preview of the image': 'Предпросмотр картинки',
  Format: 'Формат',
  'Day and departure': 'День и время отправления',
  'The departure and the expected arrival': 'Отправление и ожидаемое прибытие',
  'Start and destination': 'Старт и финиш',
  'Start and end': 'Начало и конец',
  'The meeting point and where the route ends':
    'Место встречи и место, где маршрут заканчивается',
  'Hide them to keep 500 m around each private':
    'Скройте их, чтобы не показывать 500 м вокруг каждого',
  'Weather on the way': 'Погода в пути',
  'The forecast Weather shows for this departure':
    'Прогноз, который "Погода" показывает для этого отправления',
  'Open Weather with a departure to include it':
    'Откройте раздел "Погода" с временем отправления, чтобы добавить её',
  Climbs: 'Подъёмы',
  'Time in each speed band and the top speed':
    'Время в каждом диапазоне скорости и максимальная скорость',
  'Health data: average, highest and time in each band':
    'Данные о здоровье: среднее, максимум и время в каждом диапазоне',
  'Average and time in each band': 'Среднее и время в каждом диапазоне',
  'From the elevation profile': 'Из профиля высоты',
  'This route has no climbs to show': 'На этом маршруте нет подъёмов',
  'Open Elevation to include them':
    'Откройте раздел "Высота", чтобы добавить их',
  'Message sent with it': 'Сообщение к картинке',
  'This route is too large for the page address. Reloading the page may lose your changes.':
    'Этот маршрут слишком велик для адреса страницы. При перезагрузке изменения могут пропасть.',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route or export a file.':
    'Этот маршрут слишком велик для адреса страницы. При перезагрузке изменения могут пропасть: сохраните маршрут или экспортируйте файл.',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route.':
    'Этот маршрут слишком велик для адреса страницы. При перезагрузке изменения могут пропасть: сохраните маршрут.',
  'This route is too large for the page address. Reloading the page may lose your changes: export a file.':
    'Этот маршрут слишком велик для адреса страницы. При перезагрузке изменения могут пропасть: экспортируйте файл.',
  'Reloading may lose this route': 'При перезагрузке маршрут может пропасть',
  'This route is too long for a link. Share the file instead.':
    'Этот маршрут слишком длинный для ссылки. Поделитесь файлом.',
  'Link not copied: route too long. Share the file instead.':
    'Ссылка не скопирована: маршрут слишком длинный. Поделитесь файлом.',
  'Dismiss notification': 'Закрыть уведомление',
  'The link opens the route with its start and destination.':
    'Ссылка открывает маршрут вместе со стартом и финишем.',
  'With its start and destination hidden, the route is too short to draw.':
    'Если скрыть старт и финиш, маршрут слишком короткий для картинки.',
  'The image is made on this device. Only the map tiles of its view are loaded; nothing else is sent.':
    'Картинка создаётся на этом устройстве. Загружаются только плитки карты для этого вида; больше ничего не отправляется.',
  Share: 'Поделиться',
  Download: 'Скачать',
  'Expected arrival': 'Ожидаемое прибытие',
  'On the way': 'В пути',
  Invitation: 'Приглашение',
  'no rain expected': 'дождя не ожидается',
  'Avg. heart rate': 'Средний пульс',
  'Avg. power': 'Средняя мощность',
  'Avg. cadence': 'Средний каденс',
  'Avg. temperature': 'Средняя температура',
  'time in each band': 'время в каждом диапазоне',
  'Making the image…': 'Картинка создаётся…',
  'The image could not be made.': 'Не удалось создать картинку.',
  'Image download started.': 'Началось скачивание картинки.',
  'Image download started. Its map is missing or incomplete.':
    'Началось скачивание картинки. Карты на ней нет или она неполная.',
  'Image shared. Its map is missing or incomplete.':
    'Картинка отправлена. Карты на ней нет или она неполная.',
  'Moving time': 'Время в движении',
  'Heart rate': 'Пульс',
  Cadence: 'Каденс',
  Power: 'Мощность',
  Temperature: 'Температура',
  Climb: 'Подъём',
  'Values shown': 'Показатели',
  HR: 'Пульс',
  'L/R': 'Л/П',
  'Grd.': 'Укл.',
  'Power balance': 'Баланс мощности',
  'Spd.': 'Скор.',
  'Cad.': 'Кад.',
  'Pwr.': 'Мощн.',
  'Alt.': 'Выс.',
  Clock: 'Часы',
  'Time of day': 'Время суток',
  Altitude: 'Высота',
  'Highest point': 'Высшая точка',
  'Max. speed': 'Макс. скорость',
  'Max. HR': 'Макс. пульс',
  'Max. cadence': 'Макс. каденс',
  'Max. power': 'Макс. мощность',
  Speed: 'Скорость',
  Charts: 'Графики',
  'Not recorded in this activity': 'Не записано в этой активности',
  'Too little variation to color': 'Слишком мало различий для раскраски',
  'Use as route': 'Использовать как маршрут',
  'Close activity': 'Закрыть активность',
  'Play activity': 'Воспроизвести активность',
  'Times and sensor values are read on this device only and are not saved.':
    'Время и показания датчиков читаются только на этом устройстве и не сохраняются.',
  'Activity opened. Its times and values stay on this device.':
    'Активность открыта. Её время и показания остаются на этом устройстве.',
  'Activity closed. The planned route is as you left it.':
    'Активность закрыта. Запланированный маршрут остался прежним.',
  // Print route (#25).
  'Print route': 'Распечатать маршрут',
  Booklet: 'Брошюра',
  Pocket: 'Карманный формат',
  Map: 'Карта',
  Gray: 'Серая',
  Line: 'Линии',
  Color: 'Цветная',
  'Turn by turn': 'По поворотам',
  'Directions are not available for this route':
    'Для этого маршрута нет указаний',
  'Loads the directions, as the Itinerary does':
    'Загружает указания, как раздел "Указания"',
  'Drawing the maps…': 'Карты рисуются…',
  'Loading directions…': 'Указания загружаются…',
  'PDF made without turns: directions are not available now.':
    'PDF создан без поворотов: указания сейчас недоступны.',
  '1 sheet, 8 pages': '1 лист, 8 страниц',
  descent: 'спуск',
  'Elevation profile': 'Профиль высоты',
  Point: 'Точка',
  Passage: 'Проезд',
  Roads: 'Дороги',
  'Times at the average speed of': 'Время при средней скорости',
  'no stops': 'без остановок',
  Instruction: 'Указание',
  'The directions follow traffic rules.':
    'Указания следуют правилам дорожного движения.',
  'The forecast changes: check it again before leaving.':
    'Прогноз меняется: проверьте его ещё раз перед выездом.',
  Notes: 'Заметки',
  Printed: 'Напечатано',
  'Making the PDF…': 'PDF создаётся…',
  // Crossings (#39).
  Crossings: 'Мосты и переправы',
  Bridge: 'Мост',
  Tunnel: 'Туннель',
  Ferry: 'Паром',
  Toll: 'Платный проезд',
  Gate: 'Ворота',
  Border: 'Граница',
  bridge: 'мост',
  bridges: 'мосты',
  tunnel: 'туннель',
  tunnels: 'туннели',
  ferry: 'паром',
  ferries: 'паромы',
  toll: 'платный проезд',
  tolls: 'платные проезды',
  gate: 'ворота',
  gates: 'ворота',
  border: 'граница',
  borders: 'границы',
  'Loading crossings…': 'Мосты и переправы загружаются…',
  'Crossings unavailable.': 'Мосты и переправы недоступны.',
  'No connection. The crossings will load when the connection returns.':
    'Нет сети. Мосты и переправы загрузятся, когда появится подключение.',
  'No crossing mapped on this route.':
    'На этом маршруте нет отмеченных мостов и переправ.',
  Attention: 'Внимание',
  'Steep grade (8%+)': 'Крутой уклон (8%+)',
  'No surface data': 'Нет данных о покрытии',
  'Grades not checked: elevation unavailable.':
    'Уклоны не проверены: высота недоступна.',
  'Steep grades, unpaved roads and the dark':
    'Крутые уклоны, дороги без покрытия и темнота',
  'No steep, unpaved or dark stretch on this route.':
    'На этом маршруте нет крутых и тёмных участков и дорог без покрытия.',
  'No steep or unpaved stretch on this route.':
    'На этом маршруте нет крутых участков и дорог без покрытия.',
  Shoulder: 'Обочина',
  'With shoulder': 'С обочиной',
  'Not mapped': 'Нет на карте',
  'No shoulder mapped on this route.':
    'На этом маршруте нет отмеченной обочины.',
  'Loading shoulders…': 'Обочины загружаются…',
  'Shoulders unavailable.': 'Обочины недоступны.',
  'Shoulders are not available for a route this long.':
    'Для такого длинного маршрута обочины недоступны.',
  'Surface is not available for a route this long.':
    'Для такого длинного маршрута покрытие недоступно.',
  'Crossings are not available for a route this long.':
    'Для такого длинного маршрута мосты и переправы недоступны.',
  'No connection. The shoulders will load when the connection returns.':
    'Нет сети. Обочины загрузятся, когда появится подключение.',
  'A booklet or pocket book, as a PDF': 'Брошюра или карманная книжка в PDF',
  'Open Elevation to include it': 'Откройте раздел "Высота", чтобы добавить её',
  'Scan to open the route': 'Отсканируйте, чтобы открыть маршрут',
  sunset: 'закат',
  'from North': 'с севера',
  'from North-east': 'с северо-востока',
  'from East': 'с востока',
  'from South-east': 'с юго-востока',
  'from South': 'с юга',
  'from South-west': 'с юго-запада',
  'from West': 'с запада',
  'from North-west': 'с северо-запада',
  'Both sides, folded in half.': 'С двух сторон, сложить пополам.',
  'Front only: fold, cut the middle, fold into a book.':
    'С одной стороны: сложите, разрежьте середину, сложите книжкой.',
  'Arrows: where the wind blows, thicker when stronger.':
    'Стрелки: куда дует ветер; чем толще, тем сильнее.',
  'The PDF could not be made.': 'Не удалось создать PDF.',
  'PDF download started.': 'Началось скачивание PDF.',
  'PDF download started. A map in it is missing or incomplete.':
    'Началось скачивание PDF. Одной из карт в нём нет или она неполная.',
  'PDF shared. A map in it is missing or incomplete.':
    'PDF отправлен. Одной из карт в нём нет или она неполная.',
  'more cards: print as Booklet': 'другие карточки: напечатайте брошюру',
  'more steps: print as Booklet': 'другие шаги: напечатайте брошюру',
  'more stretches: print as Booklet': 'другие участки: напечатайте брошюру',
  Stretch: 'Участок',
  'Grades and surface not loaded.': 'Уклоны и покрытие не загружены.',
  'Grades not loaded.': 'Уклоны не загружены.',
  'Surface not loaded.': 'Покрытие не загружено.',
  'Tap Attention in the panel to include it':
    'Нажмите "Внимание" на панели, чтобы добавить',
  'Surface, crossings and shoulders are printed once loaded on the map.':
    'Покрытие, мосты, переправы и обочины печатаются, когда загружены на карте.',
  Experimental: 'Эксперимент',
  'Auto (km)': 'Авто (км)',
  'Auto (mi)': 'Авто (мили)',
  'Auto (°C)': 'Авто (°C)',
  'Auto (°F)': 'Авто (°F)',
  Celsius: 'Цельсий (°C)',
  Fahrenheit: 'Фаренгейт (°F)',
};
const patterns: Words['patterns'] = [
  [/^Edit favorite: (.+)$/, (name) => `Изменить место в избранном: ${name}`],
  [/^Delete favorite: (.+)$/, (name) => `Удалить из избранного: ${name}`],
  // The favorites an Undo brings back, and those it could not.
  [
    /^(?:Favorite|(\d+) favorites) deleted\.( Another could not be deleted\.)?$/,
    (n, failed) =>
      `${n ? `Удалено из избранного: ${n}` : 'Место удалено из избранного'}.${failed ? ' Ещё одно удалить не удалось.' : ''}`,
  ],
  [
    /^(?=.)(?:(\d+) favorites? restored\.)?(?: ?Could not restore, name in use: (.+?)\.)?(?: ?Could not restore, storage failed: (.+)\.)?$/,
    (n, taken, failed) =>
      [
        n && `Возвращено в избранное: ${n}.`,
        taken && `Не возвращено, название уже занято: ${taken}.`,
        failed && `Не возвращено, ошибка хранилища: ${failed}.`,
      ]
        .filter(Boolean)
        .join(' '),
  ],
  [
    /^Imported (1 route|\d+ routes)(?: and (1 favorite|\d+ favorites))?\. Existing names were kept\.( Newer changes on your account, deletions included, prevail\.)?$/,
    (routes, favorites, account) => {
      const n = (text: string) => text.split(' ')[0];
      const r = `${n(routes)} ${plural(n(routes), 'маршрут', 'маршрута', 'маршрутов')}`;
      const f =
        favorites &&
        `${n(favorites)} ${plural(n(favorites), 'избранное место', 'избранных места', 'избранных мест')}`;
      return `Импортировано: ${f ? `${r} и ${f}` : r}. Существующие названия сохранены.${account ? ' Более новые изменения в аккаунте, включая удаления, имеют приоритет.' : ''}`;
    },
  ],
  [/^Stop (\d+)$/, (n) => `Остановка ${n}`],
  // The share image's weather line (#45).
  [/^rain possible around (.+)$/, (time) => `возможен дождь около ${time}`],
  // The wind's strength and relation to the route (`windText`).
  [
    /^(Light|Moderate|Strong|Very strong)(?: to (moderate|strong|very strong))? (headwind|tailwind|crosswind|wind)(, direction unavailable)?$/,
    (low, high, wind, unavailable) => {
      const strength: Record<string, string> = {
        light: 'слабый',
        moderate: 'умеренный',
        strong: 'сильный',
        'very strong': 'очень сильный',
      };
      const upTo: Record<string, string> = {
        moderate: 'умеренного',
        strong: 'сильного',
        'very strong': 'очень сильного',
      };
      const kind: Record<string, string> = {
        headwind: 'Встречный ветер',
        tailwind: 'Попутный ветер',
        crosswind: 'Боковой ветер',
        wind: 'Ветер',
      };
      return `${kind[wind]}, ${strength[low.toLowerCase()]}${high ? ` до ${upTo[high]}` : ''}${unavailable ? ', направление неизвестно' : ''}`;
    },
  ],
  [/^headwind around (.+)$/, (time) => `встречный ветер около ${time}`],
  // The sign at a maneuver (#135): its first destination and exit number.
  [/^toward (.+)$/, (place) => `направление ${place}`],
  [/^Exit ([0-9][0-9A-Za-z-]*)$/, (n) => `Съезд ${n}`],
  // Spoken directions (`src/navigation-voice.ts`): distance words and the
  // maneuver's own translation, mid-sentence. A name stays as it is written,
  // after a comma, as its case is not known.
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you will arrive\.$/,
    (d) => `Через ${spokenDistance(d)} вы будете на месте.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you reach (.+)\.$/,
    (d, stop) =>
      `Через ${spokenDistance(d)} ${stop === 'Return to start' ? 'вы вернётесь к старту' : /^Stop( \d+)?$/.test(stop) ? lowerFirst(translate(stop, 'ru-RU')) : `будет ${translate(stop, 'ru-RU')}`}.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), (.+?)(?: onto (.+))?\.$/,
    (d, instruction, road) =>
      `Через ${spokenDistance(d)} ${spokenInstruction(instruction)}${road ? `, ${road}` : ''}.`,
  ],
  [
    /^(.+?)(?: onto (.+))? now\.$/,
    (instruction, road) =>
      `Сейчас ${spokenInstruction(instruction)}${road ? `, ${road}` : ''}.`,
  ],
  [
    /^Contains modified Copernicus Sentinel data (2016 & 2017|2025)$/,
    (year) =>
      `Содержит изменённые данные Copernicus Sentinel за ${year.replace('&', 'и')}`,
  ],
  [/^Open saved route: (.*?)$/, (n) => `Открыть сохранённый маршрут: ${n}`],
  [/^Delete saved route: (.*?)$/, (n) => `Удалить сохранённый маршрут: ${n}`],

  [
    // Numbers and units are joined by a no-break space (`withUnit`): \s.
    /^(.*?)\s(км\/ч|миль\/ч|km\/h|mph), no stops$/,
    (n, u) => `${n}\u00a0${u}, без остановок`,
  ],
  [/^Location of point (\d+)$/, (n) => `Место точки ${n}`],
  [/^Clear location of point (\d+)$/, (n) => `Очистить место точки ${n}`],
  [/^Results for point (\d+)$/, (n) => `Результаты для точки ${n}`],
  [/^Search of point (\d+)$/, (n) => `Поиск точки ${n}`],
  [
    /^Set (the start|the destination|stop (\d+)) on the map$/,
    (p, n) =>
      `Укажите ${n ? `остановку ${n}` : p === 'the start' ? 'старт' : 'финиш'} на карте`,
  ],

  [
    /^Avoiding unpaved roads adds (.+)\.$/,
    (distance) => `Объезд дорог без покрытия добавляет ${distance}.`,
  ],
  [/^(.+) in the dark$/, (distance) => `${distance} в темноте`],
  [
    /^(Steep|Unpaved) (in|for) ([\d.,].*)$/,
    (kind, when, distance) =>
      `${kind === 'Steep' ? 'Крутой уклон' : 'Дорога без покрытия'} ${when === 'in' ? 'через' : 'на протяжении'} ${distance}`,
  ],
  [
    /^(\d+) steep grades?$/,
    (n) =>
      `${n} ${plural(n, 'крутой уклон', 'крутых уклона', 'крутых уклонов')}`,
  ],
  [/^([\d.,].*) unpaved$/, (distance) => `${distance} без покрытия`],
  [
    /^([\d.,].*) without surface data$/,
    (distance) => `${distance} без данных о покрытии`,
  ],
  [
    /^([\d.,\s]+) requests$/,
    (n) => `${n} ${plural(n, 'запрос', 'запроса', 'запросов')}`,
  ],
  [
    /^The last route came from (.+), the fallback\.$/,
    (router) => `Последний маршрут построен запасной службой: ${router}.`,
  ],
  [
    /^The last route came from (.+)\.$/,
    (router) => `Последний маршрут построен службой ${router}.`,
  ],
  [
    /^Shoulder: (.+) of the route \((.+)\); the rest not mapped\.$/,
    (share, length) =>
      `Обочина: ${share} маршрута (${length}); остальное не отмечено на карте.`,
  ],
  [
    /^Leave by (.+) to arrive before sunset\.$/,
    (time) => `Выезжайте не позже ${time}, чтобы прибыть до заката.`,
  ],
  [
    /^Daylight at the start from (.+)\.$/,
    (time) => `На старте светло с ${time}.`,
  ],
  [
    /^UV (\d+(?:–\d+)?) · (Low|Moderate|High|Very high|Extreme)$/,
    (value, category) =>
      `УФ ${value} · ${({ Low: 'низкий', Moderate: 'умеренный', High: 'высокий', 'Very high': 'очень высокий', Extreme: 'экстремальный' } as Record<string, string>)[category]}`,
  ],
  [
    /^([\d.,\s]+\s(?:км|ми|km|mi)) of ([\d.,\s]+\s(?:км|ми|km|mi))$/,
    (done, all) => `${done} из ${all}`,
  ],
  // Recorded activities (#156).
  [/^max\. (.+)$/, (value) => `макс. ${value}`],
  [
    /^avg\. (.+) · max\. (.+)$/,
    (average, max) => `сред. ${average} · макс. ${max}`,
  ],
  [/^Under (.+)$/, (value) => `Меньше ${value}`],
  [/^(.+) and over$/, (value) => `${value} и больше`],
  [
    /^([\d.,\s]+)\s(уд\/мин|Вт|bpm|W), max\. ([\d.,\s]+)$/,
    (n, unit, max) => `${n}\u00a0${unit}, макс. ${max}`,
  ],
  [/^Stop of (\d+) min skipped$/, (n) => `Остановка на ${n} мин пропущена`],
  [/^total (.+)$/, (value) => `всего ${value}`],
  // A duration, as src/units.ts writes it.
  [/^(\d+)\u00a0min$/, (m) => `${m}\u00a0мин`],
  [/^(\d+)h (\d+)\u00a0(?:мин|min)$/, (h, m) => `${h}\u00a0ч ${m}\u00a0мин`],
  // Sunset and sunrise ahead while navigating, on screen and spoken.
  [/^Sunset in (\d+) min$/, (n) => `Закат через ${n}\u00a0мин`],
  [/^Sunrise in (\d+) min$/, (n) => `Восход через ${n}\u00a0мин`],
  [
    /^Sunset in (\d+) minutes?\.$/,
    (n) => `Закат через ${n} ${plural(n, 'минуту', 'минуты', 'минут')}.`,
  ],
  [/^About (-?[\d.,\s]+\s(?:м|фт|m|ft))$/, (value) => `Около ${value}`],
  [
    /^Min (.+) · Max (.+) · Avg (.+)$/,
    (min, max, avg) => `Мин. ${min} · Макс. ${max} · Сред. ${avg}`,
  ],
  [
    /^(.+) · (.+) · Gain so far (.+) · Loss so far (.+)$/,
    (at, ele, up, down) =>
      `${at} · ${ele} · Набор до этого места ${up} · Потеря до этого места ${down}`,
  ],
  [
    /^Elevation gain (.+) · Elevation loss (.+)$/,
    (up, down) => `Набор высоты ${up} · Потеря высоты ${down}`,
  ],
  [
    /^Finding directions… (\d+)\/(\d+)$/,
    (a, b) => `Указания загружаются… ${a}/${b}`,
  ],
  [
    /^(Weather|Elevation) usage limit reached\. Try again in (\d+)(s| min| h)\.$/,
    (kind, n, unit) =>
      `Достигнут лимит запросов ${kind === 'Weather' ? 'погоды' : 'высоты'}. Повторите через ${wait(n, unit)}.`,
  ],
  [/^Recalculate in (\d+) s$/, (n) => `Перестроить через ${n}\u00a0с`],
  // The account's last sync and its request limits (src/app/account/).
  [/^Synced at (.+)$/, (time) => `Синхронизировано в ${time}`],
  [
    /^([\d.,\s]+|< 1) KB of ([\d.,\s]+) KB$/,
    (used, limit) => `${used}\u00a0КБ из ${limit}\u00a0КБ`,
  ],
  [
    /^less than 1 KB of ([\d.,\s]+) KB$/,
    (limit) => `меньше 1\u00a0КБ из ${limit}\u00a0КБ`,
  ],
  [
    /^(\d+) items could not be read here and are in the file as stored\.$/,
    (n) =>
      `Не удалось прочитать здесь ${n} ${plural(n, 'запись', 'записи', 'записей')}; в файле они в том виде, в каком хранились.`,
  ],
  [
    /^(\d+) items only on this device$/,
    (n) =>
      `${n} ${plural(n, 'запись', 'записи', 'записей')} только на этом устройстве`,
  ],
  [
    /^(\d+) routes only on this device$/,
    (n) =>
      `${n} ${plural(n, 'маршрут', 'маршрута', 'маршрутов')} только на этом устройстве`,
  ],
  [
    /^(\d+) places only on this device$/,
    (n) =>
      `${n} ${plural(n, 'место', 'места', 'мест')} только на этом устройстве`,
  ],
  [
    /^(\d+) routes on the account could not be read$/,
    (n) =>
      `${n} ${plural(n, 'маршрут', 'маршрута', 'маршрутов')} в аккаунте не удалось прочитать`,
  ],
  [
    /^(\d+) places on the account could not be read$/,
    (n) =>
      `${n} ${plural(n, 'место', 'места', 'мест')} в аккаунте не удалось прочитать`,
  ],
  [
    /^(\d+) items on the account could not be read$/,
    (n) =>
      `${n} ${plural(n, 'запись', 'записи', 'записей')} в аккаунте не удалось прочитать`,
  ],
  [/^Last checked at (.+)$/, (time) => `Последняя проверка в ${time}`],
  [
    /^Last checked on (.+) at (.+)$/,
    (date, time) => `Последняя проверка ${date} в ${time}`,
  ],
  [/^Sync warning: (.*?)$/, (n) => `Предупреждение о синхронизации: ${n}`],
  [/^Last synced at (.+)$/, (time) => `Последняя синхронизация в ${time}`],
  [
    /^Last synced on (.+) at (.+)$/,
    (date, time) => `Последняя синхронизация ${date} в ${time}`,
  ],
  [
    /^Synced on (.+) at (.+)$/,
    (date, time) => `Синхронизировано ${date} в ${time}`,
  ],
  // New code's countdown, and its notice, which ends with a period.
  [
    /^New code in (\d+)s(\.?)$/,
    (n, end) => `Новый код через ${n}\u00a0с${end}`,
  ],
  [
    /^Too many codes were requested\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) =>
      `Запрошено слишком много кодов. Повторите через ${wait(n, unit)}.`,
  ],
  [
    /^Too many attempts\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `Слишком много попыток. Повторите через ${wait(n, unit)}.`,
  ],
  [/^Step (\d+) of (\d+)$/, (a, b) => `Шаг ${a} из ${b}`],
  [/^(\d) of (\d)$/, (a, b) => `${a} из ${b}`],
  [
    /^We sent a code to (.+)\. It is valid for 10 minutes\.$/,
    (email) => `Мы отправили код на ${email}. Он действует 10 минут.`,
  ],
  [/^Climbs \((\d+)\)$/, (n) => `Подъёмы (${n})`],
  [/^Roundabout, exit (\d+)$/, (n) => `Круговое движение, ${n}-й съезд`],
  [
    /^Weather sampled at (\d+) of (\d+) stops\.$/,
    (a, b) =>
      `Погода получена для ${a} из ${b} ${plural(b, 'точки', 'точек', 'точек')}.`,
  ],
  [/^Point (\d+)$/, (n) => `Точка ${n}`],
  [
    /^Move the map to place point (\d+)$/,
    (n) => `Сдвиньте карту, чтобы поставить точку ${n}`,
  ],
  [
    /^(\d+) more samples? here(, none worse)?$/,
    (n, none) => `Ещё здесь: ${n}${none ? ', не хуже' : ''}`,
  ],
  [
    /^(\d+) of (\d+) with alerts$/,
    (a, b) => `С предупреждениями: ${a} из ${b}`,
  ],
  [
    /^(\d+) points far from the track were not imported\.$/,
    (n) => `Не импортированы точки далеко от трека: ${n}.`,
  ],
  [
    /^(\d+) points past the 50-point limit were not imported\.$/,
    (n) => `Не импортированы точки сверх лимита в 50 точек: ${n}.`,
  ],
  [
    /^(Route ready\. )?Off the road: (.*?)\.( The route uses the nearest road\.)?$/,
    (ready, p, nearest) =>
      `${ready ? 'Маршрут готов. ' : ''}Не на дороге: ${p.replaceAll('point ', 'точка ')}.${nearest ? ' Маршрут идёт по ближайшей дороге.' : ''}`,
  ],
  [
    /^Route imported, without (\d+) points? of the file\. Edits recalculate only the changed sections\.$/,
    (n) =>
      `Маршрут импортирован без части точек файла (${n}). При изменениях пересчитываются только затронутые участки.`,
  ],

  [/^1 local road section · (.+)$/, (d) => `1 участок местных дорог · ${d}`],
  [
    /^This route cannot be followed exactly in (\d+) places:$/,
    (n) =>
      `Этот маршрут нельзя повторить точно в ${n} ${plural(n, 'месте', 'местах', 'местах')}:`,
  ],
  [
    /^(\d+) local road sections · (.+)$/,
    (n, d) =>
      `${n} ${plural(n, 'участок', 'участка', 'участков')} местных дорог · ${d}`,
  ],
  [/^Itinerary \((\d+)\)$/, (n) => `Указания (${n})`],

  [/^(\d+) points$/, (n) => `${n} ${plural(n, 'точка', 'точки', 'точек')}`],
  [
    /^(\d+) points at this place$/,
    (n) => `${n} ${plural(n, 'точка', 'точки', 'точек')} в этом месте`,
  ],
  [
    /^(\d+) points close together$/,
    (n) => `${n} ${plural(n, 'точка', 'точки', 'точек')} рядом`,
  ],
  [/^See the (\d+) points$/, (n) => `Показать точки (${n})`],
  // The printed route's counts.
  [
    /^(\d+) (bridge|tunnel|ferry|toll|gate|border|ferrie)s?$/,
    (n, kind) => {
      const words: Record<string, [string, string, string]> = {
        bridge: ['мост', 'моста', 'мостов'],
        tunnel: ['туннель', 'туннеля', 'туннелей'],
        toll: ['платный проезд', 'платных проезда', 'платных проездов'],
        border: ['граница', 'границы', 'границ'],
      };
      if (kind === 'gate') return `ворота: ${n}`;
      const [one, few, many] = words[kind] ?? ['паром', 'парома', 'паромов'];
      return `${n} ${plural(n, one, few, many)}`;
    },
  ],
  [
    /^\+(\d+) more (cards|steps|stretches): print as Booklet$/,
    (n, what) =>
      `Ещё ${({ cards: 'карточки', steps: 'шаги', stretches: 'участки' } as Record<string, string>)[what]} (${n}) в формате "Брошюра"`,
  ],
  [/^(\d+) crossings here$/, (n) => `мостов и переправ здесь: ${n}`],
  [
    /^(\d+) instructions$/,
    (n) => `${n} ${plural(n, 'указание', 'указания', 'указаний')}`,
  ],
  [
    /^(\d+) stretch(?:es)?(; grades and surface once loaded)?$/,
    (n, partial) =>
      `${n} ${plural(n, 'участок', 'участка', 'участков')}${partial ? '; уклоны и покрытие после загрузки' : ''}`,
  ],
  [
    /^(\d+) (?:sheet|sheets), (\d+) pages$/,
    (n, pages) =>
      `${n} ${plural(n, 'лист', 'листа', 'листов')}, ${pages} ${plural(pages, 'страница', 'страницы', 'страниц')}`,
  ],
  [/^at ([\d.,]+\s(?:км\/ч|миль\/ч|km\/h|mph))$/, (speed) => `при ${speed}`],
  [/^Set point (\d+)\.$/, (n) => `Укажите точку ${n}.`],
  [/^Stop · (.+)$/, (at) => `Остановка · ${at}`],
  [/^Select point (\d+)$/, (n) => `Выбрать точку ${n}`],
  [/^Remove point (\d+)$/, (n) => `Убрать точку ${n}`],
  [/^Move point (\d+)$/, (n) => `Переместить точку ${n}`],
  [/^(\d+)\. (Start|Destination|Via)$/, (n, kind) => `${n}. ${ru[kind]}`],
];
/** The form of a noun after a number: 1 точка, 2 точки, 5 точек, 1,5 точки. */
function plural(number: string, one: string, few: string, many: string) {
  const text = number.replace(/\s/g, '').replace(',', '.');
  const form = new Intl.PluralRules('ru-RU').select(Number(text));
  return form === 'one' ? one : form === 'many' ? many : few;
}
/** How long to wait, after "через". */
const wait = (n: string, unit: string) =>
  `${n}\u00a0${{ s: 'с', min: 'мин', h: 'ч' }[unit.trim()] ?? unit}`;
/** A spoken distance, after "через": the unit in the form its number takes. */
function spokenDistance(distance: string): string {
  const words: Record<string, [string, string, string, string]> = {
    meters: ['метр', 'метра', 'метров', 'метра'],
    kilometers: ['километр', 'километра', 'километров', 'километра'],
    feet: ['фут', 'фута', 'футов', 'фута'],
    miles: ['милю', 'мили', 'миль', 'мили'],
  };
  const [, n, unit] = /^(.+?)\s*([a-z]+)$/.exec(distance) ?? [];
  const forms = words[unit];
  if (!forms) return distance;
  const whole = !/[.,]\d{1,2}$/.test(n);
  return `${n} ${whole ? plural(n.replace(/[.,]/g, ''), forms[0], forms[1], forms[2]) : forms[3]}`;
}
const ORDINALS = [
  'первый',
  'второй',
  'третий',
  'четвёртый',
  'пятый',
  'шестой',
  'седьмой',
  'восьмой',
  'девятый',
  'десятый',
];
/** A maneuver instruction to be spoken: what the banner shortens, as an order. */
function spokenInstruction(instruction: string): string {
  const source = instruction.charAt(0).toUpperCase() + instruction.slice(1);
  return lowerFirst(
    translate(source, 'ru-RU')
      .replace(/^(Направо|Налево)$/, (side) => `Поверните ${lowerFirst(side)}`)
      .replace(/^(Резко|Плавно) (направо|налево)$/, '$1 поверните $2')
      .replace(/^Прямо$/, 'Двигайтесь прямо')
      .replace(/^Разворот$/, 'Развернитесь')
      .replace(/^Дальше по дороге$/, 'Продолжайте движение по дороге')
      .replace(/^Круговое движение$/, 'Въезжайте на кольцо')
      .replace(
        /^Круговое движение, (\d+)-й съезд$/,
        (_, n: string) =>
          `Въезжайте на кольцо, ${ORDINALS[Number(n) - 1] ?? `${n}-й`} съезд`,
      )
      .replace(/^Съезд$/, 'Съезжайте с дороги')
      .replace(/^Съезд с кольца$/, 'Съезжайте с кольца')
      .replace(/^Съезд (направо|налево)$/, 'Съезжайте $1')
      .replace(/^Съезд (\d.*)$/, 'Используйте съезд $1')
      .replace(/^Влиться/, 'Влейтесь')
      .replace(/^Плыть на пароме$/, 'Садитесь на паром'),
  );
}
const lowerFirst = (text: string) =>
  text.charAt(0).toLowerCase() + text.slice(1);
export const dictionary: Words = { words: ru, patterns };
