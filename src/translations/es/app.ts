import { translate, type Words } from '../../dictionary';

/**
 * The app in Spanish, by its English source, with the title and the
 * description of every page: neutral, for every country, and addressing the
 * reader as "tú". Glossary (one term per concept): Salida is both the
 * departure and the exit of a road, 'Toma la salida' without its side or number;
 * Inicio / Destino / Parada are the route points, Clima the weather, Trazado
 * the line of a track, Indicaciones the directions and Giros the turns.
 * "Elevation" (the data, the profile) is always Elevación, its gain and loss
 * Desnivel, and "altitude" (a value of a recorded activity) Altitud. Puntos de
 * cruce are the Crossings coloring (bridges, tunnels, ferries), never Cruces,
 * which are road junctions; Superficie is the surface, as "pavimento" is only
 * a paved one; Copia de seguridad is the saved routes and favorites file,
 * Copia on its buttons.
 */
const es: Record<string, string> = {
  // The titles and the descriptions of the pages (src/seo.ts).
  'Nautavo: Route Planner & GPX Export':
    'Nautavo: Planificador de rutas y exportación GPX',
  'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, then print, share or download GPX.':
    'Crea rutas por vías reales, importa GPX, FIT o TCX, reproduce actividades, consulta clima, elevación, superficie y cruces, e imprime, comparte o descarga GPX.',
  'Nautavo: Route Planner': 'Nautavo: Planificador de rutas',
  'Nautavo: Saved': 'Nautavo: Guardados',
  'Nautavo: My account': 'Nautavo: Mi cuenta',
  'Nautavo: Settings': 'Nautavo: Ajustes',
  'Nautavo: Route Planning & GPX Help':
    'Nautavo: Ayuda para crear y exportar rutas',
  'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.':
    'Aprende a crear y editar rutas, importar GPX, FIT y TCX, reproducir actividades, ver clima, elevación, superficie y cruces, imprimir, navegar y compartir.',
  "Nautavo: What's New": 'Nautavo: Novedades',
  'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.':
    'Mira qué cambió hace poco en Nautavo: las principales funciones nuevas y mejoras del planificador de rutas y de la exportación GPX, con los meses anteriores.',
  "Nautavo: What's New in December 2026":
    'Nautavo: Novedades de diciembre de 2026',
  'The main changes in Nautavo in December 2026: the new home page, the account with sync, the address search, Attention, and a clearer map and weather.':
    'Los principales cambios de Nautavo en diciembre de 2026: la nueva página de inicio, la cuenta con sincronización, la búsqueda de direcciones, mapa y clima.',
  "Nautavo: What's New in November 2026":
    'Nautavo: Novedades de noviembre de 2026',
  'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.':
    'Los principales cambios de Nautavo en noviembre de 2026: la primera versión, navegación, favoritos, actividades grabadas, ruta impresa, puntos de cruce y más.',
  'Nautavo: A Komoot Alternative for Route Planning':
    'Nautavo: Alternativa a Komoot para planificar rutas',
  'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.':
    'Compara Nautavo y Komoot: planificación, importación de GPX, FIT y TCX, clima, elevación, impresión, navegación y cómo pasar de uno a otro.',
  'Nautavo: Route Planners Compared':
    'Nautavo: Comparativa de planificadores de rutas',
  'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.':
    'Nautavo, Komoot, Strava, Ride with GPS y Plotaroute comparados: planificación, archivos, clima, elevación, mapas sin conexión y navegación.',
  'Nautavo: How to Create a GPX File': 'Nautavo: Cómo crear un archivo GPX',
  'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.':
    'Crea un archivo GPX de una ruta planificada en el mapa: marca los puntos, revisa la ruta y exporta el trazado completo en GPX, o en TCX y FIT con giros.',
  'Nautavo: How to Plan a Cycling Route':
    'Nautavo: Cómo planificar una ruta en bicicleta',
  'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.':
    'Planifica una ruta en bicicleta por vías reales, consulta el clima a la hora de paso, subidas, superficie y cruces, y expórtala, imprímela o compártela.',
  'Nautavo: Privacy': 'Nautavo: Privacidad',
  'What Nautavo keeps on your device and in your account, what it sends to routing, search, weather and map services, and how visits are counted.':
    'Qué guarda Nautavo en tu dispositivo y en tu cuenta, qué envía a los servicios de rutas, búsqueda, clima y mapa, y cómo se cuentan las visitas.',
  'Nautavo: Terms of Use': 'Nautavo: Términos de uso',
  'The terms for using Nautavo: a route planner offered as it is, the account and its sync, map data and services, and the traffic rules on the way.':
    'Los términos de uso de Nautavo, que se ofrece tal como está: la cuenta y su sincronización, los datos del mapa, los servicios y las normas de tránsito.',

  Navigate: 'Navegar',
  'Start navigation': 'Iniciar navegación',
  'End navigation': 'Salir de la navegación',
  End: 'Salir',
  // A waypoint of a file without a name.
  Stop: 'Parada',
  Navigation: 'Navegación',
  'Before you go': 'Antes de salir',
  'Navigation is still being tested and can go wrong, especially without signal. For long trips, you can':
    'La navegación aún está en pruebas y puede fallar, sobre todo sin señal. Para trayectos largos, puedes',
  'export the route': 'exportar la ruta',
  'to a navigation app.': 'a una app de navegación.',
  'Continue navigation?': '¿Continuar la navegación?',
  'The page reloaded during navigation. Continue on the same route?':
    'La página se recargó durante la navegación. ¿Continuar en la misma ruta?',
  'Continue navigation': 'Continuar navegación',
  'Not now': 'Ahora no',
  'Avoid handling the phone while moving: use a mount in view and check the route before you leave.':
    'Evita usar el teléfono en movimiento: colócalo en un soporte a la vista y revisa la ruta antes de salir.',
  'Keep this tab open and the screen on, or the browser stops following you.':
    'Deja esta pestaña abierta y la pantalla encendida, o el navegador dejará de seguirte.',
  "Don't show this notice again": 'No volver a mostrar este aviso',
  'Show the start notice': 'Mostrar el aviso inicial',
  'Off the route, a way back is recalculated when online; turn it off to follow the planned track exactly.':
    'Fuera de la ruta, se recalcula un camino de vuelta si hay conexión; desactívalo para seguir exactamente el trayecto planificado.',
  'Recalculate off route': 'Recalcular fuera de la ruta',
  'Automatic recalculation on': 'Recálculo automático activado',
  'Turn off': 'Desactivar',
  Then: 'Después',
  'You have arrived': 'Has llegado',
  'Weak GPS signal': 'Señal de GPS débil',
  'Waiting for GPS': 'Esperando el GPS',
  'Route overview': 'Ver toda la ruta',
  'Re-center': 'Centrar',
  'North up': 'Norte arriba',
  'Compass imprecise. Move the phone in a figure 8.':
    'Brújula imprecisa. Mueve el teléfono en forma de 8.',
  'This browser cannot draw the map. The panel still plans and exports the route.':
    'Este navegador no puede dibujar el mapa. El panel sigue planificando y exportando la ruta.',
  'The map could not be loaded. The route still shows.':
    'No se pudo cargar el mapa. La ruta sigue visible.',
  'Terrain Tiles by Mapzen on AWS Open Data':
    'Terrain Tiles de Mapzen en AWS Open Data',
  'Elevation sources: SRTM, GMTED2010, ETOPO1 and others':
    'Fuentes de elevación: SRTM, GMTED2010, ETOPO1 y otras',
  'This browser cannot draw the map. Follow the directions.':
    'Este navegador no puede dibujar el mapa. Sigue las indicaciones.',
  'Back to route': 'Vuelve a la ruta',
  'Which way are you going?': '¿Hacia dónde vas?',
  'Recalculate route': 'Recalcular ruta',
  'Recalculating…': 'Recalculando…',
  'Route recalculated': 'Ruta recalculada',
  'Could not recalculate the route': 'No se pudo recalcular la ruta',
  'Off the route': 'Fuera de la ruta',
  'You have arrived.': 'Has llegado.',
  'You are off the route.': 'Estás fuera de la ruta.',
  'Back on the route.': 'De vuelta en la ruta.',
  'Route recalculated.': 'Ruta recalculada.',
  'Navigation started.': 'Navegación iniciada.',
  'Speak the directions': 'Leer las indicaciones en voz alta',
  Development: 'Desarrollo',
  Build: 'Compilación',
  'Show Turnstile while it checks': 'Mostrar Turnstile durante la verificación',
  'Voice on': 'Voz activada',
  'Voice off': 'Voz desactivada',
  'Upcoming turns': 'Próximos giros',
  Now: 'Ahora',
  'Place or coordinates': 'Lugar o coordenadas',
  'Your location is not available.': 'Tu ubicación no está disponible.',
  'Search is unavailable right now.': 'La búsqueda no está disponible ahora.',
  'Choose the place from the search, or paste coordinates.':
    'Elige el lugar en la búsqueda o pega coordenadas.',
  Place: 'Lugar',
  'Edit favorite': 'Editar favorito',
  'Shared without elevation.': 'Compartido sin elevación.',
  'Favorite saved on this device.': 'Favorito guardado en este dispositivo.',
  'Could not save the favorite on this device.':
    'No se pudo guardar el favorito en este dispositivo.',
  'This point': 'Este punto',
  'E.g. Corner bakery': 'Ej.: Panadería del barrio',
  Icon: 'Icono',
  Home: 'Casa',
  Work: 'Trabajo',
  Favorite: 'Favorito',
  Save: 'Guardar',
  Name: 'Nombre',
  'Favorite deleted.': 'Favorito eliminado.',
  'Could not access favorites.': 'No se pudo acceder a los favoritos.',
  Backup: 'Copia de seguridad',
  'Backup not saved': 'Copia de seguridad no guardada',
  'Backup download started.': 'Descarga de la copia de seguridad iniciada.',
  'Account data download started.':
    'Descarga de los datos de la cuenta iniciada.',
  'Signed out on this device. Keep this page open: the account ends the session once you are online.':
    'Cerraste sesión en este dispositivo. Mantén esta página abierta: la cuenta terminará la sesión cuando vuelvas a tener conexión.',
  'Local route storage is blocked by another tab.':
    'Otra pestaña bloquea el almacenamiento local de rutas.',
  'All data was read. Tap Save backup again.':
    'Se leyeron todos los datos. Toca Guardar copia otra vez.',
  'Could not read all data. No backup was saved.':
    'No se pudieron leer todos los datos. No se guardó ninguna copia de seguridad.',
  'No favorites. Add one here.': 'No hay favoritos. Agrega uno aquí.',
  'Add favorite': 'Agregar favorito',
  'Favorite places': 'Lugares favoritos',
  Favorites: 'Favoritos',
  'Name the favorite before saving.':
    'Ponle un nombre al favorito antes de guardarlo.',
  'Invalid favorite place.': 'Lugar favorito no válido.',
  'This favorite was deleted in another tab.':
    'Este favorito se eliminó en otra pestaña.',
  'A favorite with this name already exists.':
    'Ya existe un favorito con este nombre.',
  'A favorite with this name already exists. Replace it or use another name?':
    'Ya existe un favorito con este nombre. ¿Quieres reemplazarlo o usar otro nombre?',
  'Use another name': 'Usar otro nombre',
  'Replace favorite': 'Reemplazar favorito',
  'Favorite restored.': 'Favorito restaurado.',
  'A saved route with this name already exists.':
    'Ya existe una ruta guardada con este nombre.',
  'Saved route restored.': 'Ruta guardada restaurada.',
  'Invalid favorite in the backup.':
    'Favorito no válido en la copia de seguridad.',
  'Straight line, not by road': 'En línea recta, no por las vías',
  'No map. The route and your position still show.':
    'Sin mapa. La ruta y tu posición siguen en pantalla.',
  'Navigation needs location, which this browser does not offer here.':
    'La navegación necesita tu ubicación, que este navegador no ofrece aquí.',
  'This needs a connection. Try again when you are back online.':
    'Esto necesita conexión. Inténtalo de nuevo cuando vuelva.',
  'No connection. The route on screen is kept; calculate it again when you are back online.':
    'Sin conexión. Se mantiene la ruta en pantalla; calcúlala de nuevo cuando vuelva la conexión.',
  'No connection. The route will be calculated when the connection returns.':
    'Sin conexión. La ruta se calculará cuando vuelva la conexión.',
  'No connection. The weather will load when the connection returns.':
    'Sin conexión. El clima se cargará cuando vuelva la conexión.',
  'No connection. The elevation will load when the connection returns.':
    'Sin conexión. La elevación se cargará cuando vuelva la conexión.',
  'No connection. The surface will load when the connection returns.':
    'Sin conexión. La superficie se cargará cuando vuelva la conexión.',
  'No connection. Directions will be added when the connection returns.':
    'Sin conexión. Las indicaciones se agregarán cuando vuelva la conexión.',
  'You are offline. The route on screen and saved routes still work; routing, search, weather, elevation and surface need a connection.':
    'No tienes conexión. La ruta en pantalla y las rutas guardadas siguen disponibles; el cálculo de rutas, la búsqueda, el clima, la elevación y la superficie necesitan conexión.',
  'View weather': 'Ver clima',
  'Show on map': 'Mostrar en el mapa',
  Weather: 'Clima',
  'Wind toward': 'Viento hacia',
  'Zoom in to see them': 'Acerca el mapa para verlos',
  'Zoom in to separate them': 'Acercar para separarlos',
  North: 'Norte',
  'North-east': 'Noreste',
  East: 'Este',
  'South-east': 'Sureste',
  South: 'Sur',
  'South-west': 'Suroeste',
  West: 'Oeste',
  'North-west': 'Noroeste',
  'Calm wind': 'Viento en calma',
  'Wind unavailable': 'Viento no disponible',
  'Departure must be within the last 90 days.':
    'La salida debe estar dentro de los últimos 90 días.',
  'No alert': 'Sin alertas',
  Rain: 'Lluvia',
  'Weather along the route': 'Clima a lo largo de la ruta',
  'Loading weather…': 'Cargando el clima…',
  'Weather data license: CC BY 4.0':
    'Licencia de los datos del clima: CC BY 4.0',
  'Try again': 'Intentar de nuevo',
  'Updating weather…': 'Actualizando el clima…',
  'Passage times exceed the fetched interval.':
    'Las horas de paso superan el intervalo consultado.',

  'Weather data by Open-Meteo': 'Datos del clima de Open-Meteo',
  'Passage times and risk summaries calculated by Nautavo.':
    'Horas de paso y resúmenes de riesgo calculados por Nautavo.',
  'Automatic departure': 'Salida automática',
  'Choose departure': 'Elegir salida',
  'Choose a departure to see the weather along the route.':
    'Elige una salida para ver el clima a lo largo de la ruta.',
  'Choose a departure date and time.': 'Elige una fecha y una hora de salida.',
  'Departure and arrival, including the weather margin, must fit within the 16-day forecast.':
    'La salida y la llegada, incluido el margen del clima, deben estar dentro del pronóstico de 16 días.',
  'Calculate or import a route first.': 'Primero calcula o importa una ruta.',
  'Weather service returned an invalid response.':
    'El servicio del clima devolvió una respuesta no válida.',
  'Weather usage limit reached.': 'Se alcanzó el límite de uso del clima.',
  'Elevation usage limit reached.':
    'Se alcanzó el límite de uso de la elevación.',
  'Weather unavailable. Try again.': 'Clima no disponible. Inténtalo de nuevo.',
  'Weather request timed out. Try again.':
    'La consulta del clima tardó demasiado. Inténtalo de nuevo.',
  'Weather network error. Check your connection and try again.':
    'Error de red al consultar el clima. Revisa la conexión e inténtalo de nuevo.',
  Thunderstorm: 'Tormenta eléctrica',
  'Heavy rain': 'Lluvia fuerte',
  'Rain risk': 'Riesgo de lluvia',
  'Light rain likely': 'Lluvia ligera probable',
  'Fog / low visibility': 'Niebla / baja visibilidad',
  'Strong wind gusts': 'Ráfagas de viento fuertes',
  'Cold / possible ice': 'Frío / posible hielo',
  'Extreme heat': 'Calor extremo',
  'Some weather data unavailable': 'Faltan algunos datos del pronóstico',
  'Clear sky': 'Cielo despejado',
  'Mainly clear': 'Mayormente despejado',
  'Partly cloudy': 'Parcialmente nublado',
  Overcast: 'Cubierto',
  Fog: 'Niebla',
  'Freezing fog': 'Niebla helada',
  'Light drizzle': 'Llovizna ligera',
  'Moderate drizzle': 'Llovizna moderada',
  'Dense drizzle': 'Llovizna intensa',
  'Freezing drizzle': 'Llovizna helada',
  'Light rain': 'Lluvia ligera',
  'Moderate rain': 'Lluvia moderada',
  'Freezing rain': 'Lluvia helada',
  'Light snow': 'Nieve ligera',
  'Moderate snow': 'Nieve moderada',
  'Heavy snow': 'Nieve intensa',
  'Snow grains': 'Nieve granulada',
  'Rain showers': 'Chubascos',
  'Heavy rain showers': 'Chubascos fuertes',
  'Snow showers': 'Chubascos de nieve',
  'Thunderstorm with hail': 'Tormenta con granizo',
  'Weather unavailable': 'Clima no disponible',

  'Layers and analyses': 'Capas y análisis',
  'Base map': 'Mapa base',
  Itinerary: 'Itinerario',
  Language: 'Idioma',
  Route: 'Ruta',
  'Or start from': 'O empieza con',
  'Import a file': 'Importar un archivo',
  'Mark the exact spot': 'Marca el lugar exacto',
  'Move the map to mark the exact spot':
    'Mueve el mapa para marcar el lugar exacto',
  'Address, place or coordinates': 'Dirección, lugar o coordenadas',
  'Address or place': 'Dirección o lugar',
  'Results near the map': 'Resultados cerca del mapa',
  'Results near you or the map': 'Resultados cerca de ti o del mapa',
  'Other regions': 'Otras regiones',
  Results: 'Resultados',
  Coordinates: 'Coordenadas',
  'Search in another region': 'Buscar en otra región',
  'Number not found': 'Número no encontrado',
  Back: 'Volver',
  'You are offline. The search needs a connection.':
    'No tienes conexión. La búsqueda necesita internet.',
  'The search is busy. Wait a moment and try again.':
    'La búsqueda está saturada. Espera un momento e inténtalo de nuevo.',
  'Place the start with the crosshair': 'Marca el inicio con la mira',
  'Plan a route': 'Planifica una ruta',
  'GPX, FIT or TCX': 'GPX, FIT o TCX',
  Standard: 'Estándar',
  Topographic: 'Topográfico',
  Satellite: 'Satélite',
  'Share GPX': 'Compartir GPX',
  'Map point': 'Punto del mapa',
  'Suggestions unavailable. Press Enter to search addresses.':
    'Sugerencias no disponibles. Presiona Enter para buscar direcciones.',
  'No suggestions found. Press Enter to search addresses.':
    'No hay sugerencias. Presiona Enter para buscar direcciones.',
  'The route already has 50 points.': 'La ruta ya tiene 50 puntos.',
  'Route panel': 'Panel de la ruta',
  'Map credits': 'Créditos del mapa',
  '© OpenStreetMap contributors': '© colaboradores de OpenStreetMap',
  Close: 'Cerrar',
  'Open near me': 'Abrir cerca de mí',
  'Use my location': 'Usar mi ubicación',
  'Full screen': 'Pantalla completa',
  'Location requires HTTPS. Open the secure site or choose a point on the map.':
    'La ubicación requiere HTTPS. Abre el sitio seguro o elige un punto en el mapa.',
  'This browser does not support location. Choose a point on the map.':
    'Este navegador no ofrece ubicación. Elige un punto en el mapa.',
  'Finding your location…': 'Buscando tu ubicación…',
  'Location permission denied. Allow location in your browser site settings, then try again. You can still plan routes without GPS.':
    'Permiso de ubicación denegado. Permite la ubicación en los ajustes de este sitio en el navegador e inténtalo de nuevo. Puedes seguir planificando rutas sin GPS.',
  'Location timed out. Move to an open area and try again, or choose a point on the map.':
    'La ubicación tardó demasiado. Ve a un lugar abierto e inténtalo de nuevo, o elige un punto en el mapa.',
  'Location unavailable. Check your device location settings or choose a point on the map.':
    'Ubicación no disponible. Revisa los ajustes de ubicación del dispositivo o elige un punto en el mapa.',
  Help: 'Ayuda',
  'Terms of use': 'Términos de uso',
  'Save route': 'Guardar ruta',
  'Save route (title)': 'Guardar ruta',
  Export: 'Exportar',
  Ascent: 'Ascenso',
  Show: 'Mostrar',
  'Show ascent': 'Mostrar el ascenso',
  'No departure': 'Sin salida',
  'Main roads': 'Vías principales',
  'Avoid unpaved': 'Evitar no pavimentadas',
  'Avoid unpaved roads': 'Evitar vías sin pavimentar',
  'This route may use unpaved roads.':
    'Esta ruta puede pasar por vías sin pavimentar.',
  'This route uses a ferry.': 'Esta ruta usa un ferri.',
  'Take the ferry': 'Toma el ferri',
  'Allow unpaved roads': 'Permitir vías sin pavimentar',
  'Longer than the daylight at this speed.':
    'A esta velocidad, la ruta dura más que la luz del día.',
  // Services in Settings (#51), only in a development build.
  Services: 'Servicios',
  Routes: 'Rutas',
  Search: 'Búsqueda',
  Failed: 'Falló',
  Refused: 'Rechazada',
  'Route too long': 'Ruta demasiado larga',
  'No road near a point': 'Sin vía cerca de un punto',
  'No route between the points': 'Sin camino entre los puntos',
  Limit: 'Límite',
  Offline: 'Sin conexión',
  'Not used': 'Sin usar',
  Fallback: 'Alternativa',
  map: 'mapa',
  relief: 'relieve',
  satellite: 'satélite',
  'up to 1 per second': 'hasta 1 por segundo',
  'moderate use': 'uso moderado',
  'no limit': 'sin límite',
  'no published limit': 'sin límite publicado',
  '1 request': '1 solicitud',
  Minute: 'Minuto',
  Hour: 'Hora',
  'Coordinates for weather and elevation on this page, as Open-Meteo counts them; the app stops just below its free limits.':
    'Coordenadas de clima y elevación en esta página, como las cuenta Open-Meteo; la app se detiene justo antes de los límites gratuitos.',
  to: 'a',
  'Name the route to save it.': 'Ponle un nombre a la ruta para guardarla.',
  'Route file': 'Archivo de la ruta',
  'File format': 'Formato del archivo',
  'For any app or device': 'Para cualquier app o dispositivo',
  'Announces the turns on GPS devices': 'Anuncia los giros en dispositivos GPS',
  'For Garmin, Wahoo and similar devices': 'Para Garmin, Wahoo y similares',
  Send: 'Enviar',
  'Recalculated when opened': 'Se recalcula al abrirla',
  'Update saved route': 'Actualizar ruta',
  'Saved routes': 'Rutas guardadas',
  'No saved routes': 'No hay rutas guardadas',
  'Save a route to find and open it again here.':
    'Guarda una ruta para encontrarla y volver a abrirla aquí.',
  Open: 'Abrir',
  'Download GPX': 'Descargar GPX',
  Delete: 'Eliminar',
  'Save backup': 'Guardar copia',
  'Import backup': 'Importar copia',
  // The optional account (src/app/account/).
  'My account': 'Mi cuenta',
  'Sent to': 'Enviado a',
  'Edit email': 'Editar correo',
  Next: 'Continuar',
  'Type DELETE to confirm': 'Escribe ELIMINAR para confirmar',
  DELETE: 'ELIMINAR',
  Email: 'Correo electrónico',
  'Send code': 'Enviar código',
  'Wait for the check…': 'Espera la verificación…',
  'Enter the code we sent to your email':
    'Escribe el código que enviamos a tu correo',
  'Confirm code': 'Confirmar código',
  'Check the code and type it again.': 'Revisa el código y escríbelo de nuevo.',
  'Could not check the code. Check your connection and type it again.':
    'No se pudo verificar el código. Revisa la conexión y escríbelo de nuevo.',
  'Too many attempts. Try again later.':
    'Demasiados intentos. Inténtalo más tarde.',
  'Too many codes were requested. Try again later.':
    'Se pidieron demasiados códigos. Inténtalo más tarde.',
  'By signing in you accept the': 'Al iniciar sesión, aceptas los',
  Terms: 'Términos',
  'and the': 'y el',
  'Privacy notice': 'Aviso de privacidad',
  'Sign in': 'Iniciar sesión',
  'New code': 'Nuevo código',
  'A code was sent to this email less than a minute ago.':
    'Se envió un código a este correo hace menos de un minuto.',
  'Code sent.': 'Código enviado.',
  'Download my account data': 'Descargar los datos de mi cuenta',
  'Keep a copy before deleting': 'Guarda una copia antes de eliminar',
  'Sign out': 'Cerrar sesión',
  'Routes stay on this device': 'Las rutas siguen en este dispositivo',
  'Sync now': 'Sincronizar ahora',
  'Needs a connection': 'Necesita conexión',
  'Did not finish. Try again.': 'No terminó. Inténtalo de nuevo.',
  'Too many requests. Try later.':
    'Demasiadas solicitudes. Inténtalo más tarde.',
  'Sync active in another tab': 'Sincronización activa en otra pestaña',
  'Another tab was syncing': 'Otra pestaña estaba sincronizando',
  'Some changes not synced': 'Hay cambios sin sincronizar',
  'Account space': 'Espacio de la cuenta',
  'Not known yet': 'Aún no disponible',
  'Delete account': 'Eliminar cuenta',
  'Delete account?': '¿Eliminar la cuenta?',
  'Deletion is permanent. Before you continue, check what changes.':
    'La eliminación es definitiva. Antes de continuar, revisa qué cambia.',
  'On the account': 'En la cuenta',
  'The account and its synced routes and favorites will be deleted.':
    'Se eliminarán la cuenta y sus rutas y favoritos sincronizados.',
  'On this device': 'En este dispositivo',
  'The copies already saved in this browser stay.':
    'Las copias ya guardadas en este navegador se conservan.',
  "Ask for a one-time code to confirm that you have access to the account's email.":
    'Pide un código de un solo uso para confirmar que tienes acceso al correo de la cuenta.',
  'Account email': 'Correo de la cuenta',
  '6-digit code': 'Código de 6 dígitos',
  'Send a new code': 'Enviar un nuevo código',
  'Checking the code…': 'Verificando el código…',
  'Deletion is permanent. It erases the account and its synced routes and favorites.':
    'La eliminación es definitiva. Borra la cuenta y sus rutas y favoritos sincronizados.',
  'The confirmation expired. Ask for a new code.':
    'La confirmación caducó. Pide un nuevo código.',
  'Account deleted': 'Cuenta eliminada',
  'Your session has ended. The routes and favorites already in this browser are still in Saved.':
    'Tu sesión terminó. Las rutas y los favoritos que ya estaban en este navegador siguen en Guardados.',
  'Go to Saved': 'Ir a Guardados',
  Privacy: 'Privacidad',
  'Could not confirm whether the account was deleted.':
    'No se pudo confirmar si la cuenta se eliminó.',
  'Syncing…': 'Sincronizando…',
  '1 item could not be read here and is in the file as stored.':
    '1 elemento no se pudo leer aquí y está en el archivo tal como se guardó.',
  '1 item only on this device': '1 elemento solo en este dispositivo',
  'To keep a copy, go to Settings and tap Save backup.':
    'Para conservar una copia, ve a Ajustes y toca Guardar copia.',
  'Over the size limit for a route': 'Supera el límite de tamaño por ruta',
  'Over the size limit for a place': 'Supera el límite de tamaño por lugar',
  'No room on the account': 'Sin espacio en la cuenta',
  'The server has no room for now': 'El servidor no tiene espacio por ahora',
  'The account has reached its item limit':
    'La cuenta alcanzó su límite de elementos',
  'Not everything synced': 'No se sincronizó todo',
  'The account has an earlier version.':
    'La cuenta tiene una versión anterior.',
  'This route is only on this device.':
    'Esta ruta está solo en este dispositivo.',
  'Could not confirm whether the account has a copy of this route.':
    'No se pudo confirmar si la cuenta tiene una copia de esta ruta.',
  'No room to sync the changes': 'Sin espacio para sincronizar los cambios',
  'Not synced yet': 'Aún sin sincronizar',
  '1 route only on this device': '1 ruta solo en este dispositivo',
  '1 place only on this device': '1 lugar solo en este dispositivo',
  '1 route on the account could not be read':
    '1 ruta de la cuenta no se pudo leer',
  '1 place on the account could not be read':
    '1 lugar de la cuenta no se pudo leer',
  '1 item on the account could not be read':
    '1 elemento de la cuenta no se pudo leer',
  "We'll try again when you reopen the app.":
    'Lo intentaremos de nuevo cuando vuelvas a abrir la app.',
  'See routes': 'Ver rutas',
  'See places': 'Ver lugares',
  'See items': 'Ver elementos',
  Hide: 'Ocultar',
  'The account refused it': 'La cuenta lo rechazó',
  'Sending code…': 'Enviando el código…',
  'Signing in…': 'Iniciando sesión…',
  'Exporting…': 'Exportando…',
  'Deleting the account…': 'Eliminando la cuenta…',
  'Enter a valid email address.': 'Escribe un correo electrónico válido.',
  'Enter the 6-digit code.': 'Escribe el código de 6 dígitos.',
  'Your session ended. Sign in again.':
    'Tu sesión terminó. Inicia sesión de nuevo.',
  'Signed out. Your routes stay on this device.':
    'Cerraste sesión. Tus rutas siguen en este dispositivo.',
  'Wrong code. Check it and try again.':
    'Código incorrecto. Revísalo e inténtalo de nuevo.',
  'This code has expired. Ask for a new one.':
    'Este código caducó. Pide uno nuevo.',
  'Too many tries. Ask for a new code.':
    'Demasiados intentos. Pide un nuevo código.',
  'The check did not pass. Try again.':
    'La verificación no se completó. Inténtalo de nuevo.',
  'The code could not be sent. Try again later.':
    'No se pudo enviar el código. Inténtalo más tarde.',
  'Something went wrong. Try again.': 'Algo salió mal. Inténtalo de nuevo.',
  'Saved route opened.': 'Ruta guardada abierta.',
  'Saved route deleted.': 'Ruta guardada eliminada.',
  'Could not access saved routes.': 'No se pudo acceder a las rutas guardadas.',
  'Local route storage is unavailable in this browser.':
    'El almacenamiento local de rutas no está disponible en este navegador.',
  'Route saved on this device.': 'Ruta guardada en este dispositivo.',
  'Could not save locally. Download the GPX to keep it.':
    'No se pudo guardar en este dispositivo. Descarga el GPX para conservar la ruta.',
  'Choose a backup smaller than 50 MB.':
    'Elige una copia de seguridad de menos de 50 MB.',
  'Could not import this route backup.':
    'No se pudo importar esta copia de seguridad de rutas.',

  'Route name': 'Nombre de la ruta',
  'Average speed': 'Velocidad media',
  General: 'General',
  'Move points': 'Mover puntos',
  Magnifier: 'Lupa',
  Crosshair: 'Mira',
  Cancel: 'Cancelar',
  'Drag or use the arrow keys to reorder':
    'Arrastra o usa las flechas del teclado para reordenar',
  Confirm: 'Confirmar',
  Outbound: 'Ida',
  Return: 'Vuelta',
  Kilometers: 'Kilómetros',
  Miles: 'Millas',
  'Calculate route': 'Calcular ruta',
  Undo: 'Deshacer',
  'Change undone.': 'Cambio deshecho.',
  Redo: 'Rehacer',
  'More map tools': 'Más herramientas del mapa',
  'Change redone.': 'Cambio rehecho.',
  'Set on map': 'Marcar en el mapa',
  'Set your start.': 'Define el inicio.',
  'Set your destination.': 'Define el destino.',
  'Enter a place, or paste coordinates.':
    'Escribe un lugar o pega coordenadas.',
  'Enter a place or valid coordinates.':
    'Escribe un lugar o coordenadas válidas.',

  'Round trip added. Check stops on divided roads.':
    'Ida y vuelta agregada. Revisa los puntos en vías de calzadas separadas.',
  'Link not copied. Copy it from your address bar.':
    'Enlace no copiado. Cópialo de la barra de direcciones.',
  'Return to start': 'Vuelta al inicio',
  'Unnamed road': 'Vía sin nombre',
  'Zoom in': 'Acercar',
  'Zoom out': 'Alejar',

  'Plan your route': 'Crear ruta',
  Points: 'Puntos',
  'Add stop': 'Agregar parada',
  Reverse: 'Invertir',
  'Starting point': 'Inicio',
  'Choose on map': 'Elegir en el mapa',
  'My location': 'Mi ubicación',
  'Add a stop': 'Agregar parada',
  'Drag to add a stop': 'Arrastra para agregar una parada',
  'Add a stop here': 'Agregar parada aquí',
  'Remove start': 'Quitar inicio',
  'Remove stop': 'Quitar parada',
  'Remove destination': 'Quitar destino',
  'Move point': 'Mover punto',
  'Drag here to remove': 'Arrastra aquí para quitar',
  'Release to remove': 'Suelta para quitar',
  'Prefer main roads': 'Preferir vías principales',
  Settings: 'Ajustes',
  // The main navigation's areas (src/app/AppNav.tsx).
  Main: 'Principal',
  Plan: 'Planificar',
  Saved: 'Guardados',
  More: 'Más',
  'Loading…': 'Cargando…',
  // Opening a saved route over unsaved work (src/app/SavedArea.tsx).
  'Open another route?': '¿Abrir otra ruta?',
  'The route you are editing is not saved. Opening this one replaces it; Undo brings it back.':
    'La ruta que estás editando no está guardada. Abrir esta la reemplaza; Deshacer la recupera.',
  'Open route': 'Abrir ruta',
  Units: 'Unidades',
  'Map and points': 'Mapa y puntos',
  'Fit route': 'Ver ruta',
  'Set your start and destination.': 'Define el inicio y el destino.',
  'Updating…': 'Actualizando…',
  'Calculating…': 'Calculando…',
  'Still waiting for the server…': 'Aún esperando al servidor…',
  'Calculation cancelled.': 'Cálculo cancelado.',
  'Route ready.': 'Ruta lista.',
  'Searching…': 'Buscando…',
  'Reading file…': 'Leyendo el archivo…',
  'Choose a place.': 'Elige un lugar.',
  'GPX download started.': 'Descarga del GPX iniciada.',
  'Download TCX with turns': 'Descargar TCX con giros',
  'Share TCX with turns': 'Compartir TCX con giros',
  'TCX download started.': 'Descarga del TCX iniciada.',
  'Download FIT with turns': 'Descargar FIT con giros',
  'Share FIT with turns': 'Compartir FIT con giros',
  'FIT download started.': 'Descarga del FIT iniciada.',
  'Download started, without elevation.': 'Descarga iniciada, sin elevación.',
  'Not exported: the route changed meanwhile. Export it again.':
    'No se exportó: la ruta cambió mientras tanto. Expórtala de nuevo.',
  'Without elevation: open Elevation to include it.':
    'Sin elevación: abre Elevación para incluirla.',
  'Course exported without turns: directions are not available now.':
    'Recorrido exportado sin giros: las indicaciones no están disponibles ahora.',
  'Link copied.': 'Enlace copiado.',
  'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.':
    'Enlace copiado. Al abrirlo se recalcula la ruta, que puede diferir del trazado importado; comparte el GPX para el trazado exacto.',
  '1 point far from the track was not imported.':
    'No se importó 1 punto alejado del trazado.',
  '1 point past the 50-point limit was not imported.':
    'No se importó 1 punto por encima del límite de 50.',
  'Track aligned to the roads.': 'Trazado ajustado a las vías.',
  'Keep the recorded track': 'Mantener el trazado grabado',
  'Recorded track restored.': 'Trazado grabado restaurado.',
  'This route cannot be followed exactly in 1 place:':
    'Esta ruta no se puede seguir exactamente en 1 tramo:',
  'The route could not be calculated along the imported track now. The imported track is kept.':
    'No se pudo calcular la ruta a lo largo del trazado importado ahora. Se mantiene el trazado importado.',
  'Route calculated along the imported track.':
    'Ruta calculada a lo largo del trazado importado.',
  'Route imported. Edits recalculate only the changed sections.':
    'Ruta importada. Los cambios recalculan solo los tramos modificados.',
  'Finding directions…': 'Buscando indicaciones…',
  'Directions not added: the road has changed. Calculate route to update it.':
    'Indicaciones no agregadas: la vía cambió. Toca Calcular ruta para actualizar la ruta.',
  'Directions unavailable for this track.':
    'No hay indicaciones para este trazado.',
  'Directions unavailable. Try again later.':
    'Indicaciones no disponibles. Inténtalo más tarde.',
  'Highlighted roads are local sections to review.':
    'Las vías resaltadas son tramos locales por revisar.',
  'Import GPX, FIT or TCX': 'Importar GPX, FIT o TCX',
  'Route points': 'Puntos de la ruta',
  'Round trip': 'Ida y vuelta',
  'Trip options': 'Opciones del viaje',
  'More actions': 'Más acciones',
  'Route summary': 'Resumen de la ruta',
  'Route details': 'Detalles de la ruta',
  "What's new": 'Novedades',
  Import: 'Importar',
  'Copy route link': 'Copiar enlace de la ruta',
  'Copy link': 'Copiar enlace',
  'My road trip': 'Mi viaje',
  'Interactive map': 'Mapa interactivo',
  'This route link is invalid. Start a new route below.':
    'El enlace de la ruta no es válido. Empieza una nueva ruta abajo.',
  'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).':
    'Coordenadas no válidas. Usa latitud, longitud (por ejemplo: -22.90, -43.18).',
  'Could not calculate the route right now. Check the points or try again.':
    'No se pudo calcular la ruta ahora. Revisa los puntos o inténtalo de nuevo.',
  'The server did not answer correctly.':
    'El servidor no respondió correctamente.',
  'Routing server unavailable. Please try again.':
    'El servidor de rutas no está disponible. Inténtalo de nuevo.',
  'A round trip would exceed the 50-point limit.':
    'La ida y vuelta superaría el límite de 50 puntos.',
  'No address found. Try a nearby street, city, or coordinates.':
    'No se encontró ninguna dirección. Prueba con una calle cercana, una ciudad o coordenadas.',
  'Search returned invalid coordinates.':
    'La búsqueda devolvió coordenadas no válidas.',
  'Address search unavailable. Try again later or paste coordinates.':
    'La búsqueda de direcciones no está disponible. Inténtalo más tarde o pega coordenadas.',
  'Choose a GPX smaller than 10 MB.': 'Elige un GPX de menos de 10 MB.',
  'Choose a file smaller than 10 MB.': 'Elige un archivo de menos de 10 MB.',
  'This file is not a valid GPX, TCX or FIT file.':
    'Este archivo no es un GPX, TCX o FIT válido.',
  'No track or route geometry found in this TCX.':
    'Este TCX no contiene ningún trazado ni ruta.',
  'No track or route geometry found in this FIT.':
    'Este FIT no contiene ningún trazado ni ruta.',
  'The TCX contains invalid coordinates.':
    'El TCX contiene coordenadas no válidas.',
  'This ZIP has no GPX, TCX or FIT file.':
    'Este ZIP no contiene ningún archivo GPX, TCX o FIT.',
  'This file is not a valid FIT.': 'Este archivo no es un FIT válido.',
  'This FIT file is truncated.': 'Este archivo FIT está incompleto.',
  'This FIT file is damaged (checksum mismatch).':
    'Este archivo FIT está dañado (la suma de verificación no coincide).',
  'This file has too many track points.':
    'Este archivo tiene demasiados puntos de trazado.',
  'Invalid route link. Your current route has been kept.':
    'Enlace de ruta no válido. Se mantiene tu ruta actual.',
  'This file is not a valid GPX.': 'Este archivo no es un GPX válido.',
  'No track or route geometry found in this GPX.':
    'Este GPX no contiene ningún trazado ni ruta.',
  'GPX point without coordinates.': 'Punto del GPX sin coordenadas.',
  'The GPX contains invalid coordinates.':
    'El GPX contiene coordenadas no válidas.',
  'OSRM returned an invalid route.': 'OSRM devolvió una ruta no válida.',
  'Valhalla returned an invalid route.':
    'Valhalla devolvió una ruta no válida.',
  'No driving route connects these points.':
    'No hay ninguna ruta para vehículos que una estos puntos.',
  'Use an HTTP(S) server URL without credentials, query or hash.':
    'Usa una URL HTTP(S) de servidor sin credenciales, parámetros ni hash.',
  'Use HTTPS for a server accessed from this site.':
    'Usa HTTPS para un servidor al que se accede desde este sitio.',
  'This route link is invalid or too large.':
    'Este enlace de ruta no es válido o es demasiado grande.',
  'This route link contains invalid points or options.':
    'Este enlace de ruta contiene puntos u opciones no válidos.',
  'No valid route geometry to export.':
    'No hay ningún trazado de ruta válido para exportar.',
  'Name your route before saving.':
    'Ponle un nombre a la ruta antes de guardarla.',
  'Valhalla could not find a route.': 'Valhalla no encontró una ruta.',
  'The search server returned an invalid response.':
    'El servidor de búsqueda devolvió una respuesta no válida.',
  'Distance and average speed must be valid positive numbers.':
    'La distancia y la velocidad media deben ser números positivos válidos.',
  'Imported route': 'Ruta importada',
  Depart: 'Salida',
  Arrive: 'Llegada',
  'U-turn': 'Gira en U',
  'Sharp right': 'Fuerte a la der.',
  'Turn right': 'Gira a la der.',
  'Slight right': 'Leve a la der.',
  Straight: 'Sigue recto',
  Left: 'Izquierda',
  Right: 'Derecha',
  'Slight left': 'Leve a la izq.',
  'Turn left': 'Gira a la izq.',
  'Sharp left': 'Fuerte a la izq.',
  Continue: 'Continúa',
  Roundabout: 'Rotonda',
  'Leave roundabout': 'Sal de la rotonda',
  Ramp: 'Acceso',
  'Ramp left': 'Acceso a la izq.',
  'Ramp right': 'Acceso a la der.',
  Exit: 'Toma la salida',
  'Exit left': 'Salida a la izq.',
  'Exit right': 'Salida a la der.',
  'Keep left': 'Mantente a la izq.',
  'Keep right': 'Mantente a la der.',
  'Keep straight': 'Sigue por el centro',
  Merge: 'Incorpórate',
  'Merge left': 'Incorpórate a la izq.',
  'Merge right': 'Incorpórate a la der.',
  'Lock editing': 'Bloquear edición',
  'Unlock editing': 'Desbloquear edición',
  'Route locked. Map, export and sharing still work.':
    'Ruta bloqueada. Aún puedes ver el mapa, exportar y compartir.',
  'Route locked. Unlock editing to change it.':
    'Ruta bloqueada. Desbloquea la edición para cambiarla.',
  'Editing unlocked.': 'Edición desbloqueada.',
  Daylight: 'Luz del día',
  'Route coloring': 'Colorear la ruta',
  Elevation: 'Elevación',
  'No significant climbs on this route.':
    'No hay subidas importantes en esta ruta.',
  max: 'máx.',
  Hardest: 'La más difícil',
  'Check: tunnel or bridge?': 'Revisa: ¿túnel o puente?',
  'Loading elevation…': 'Cargando la elevación…',
  'Grade loaded.': 'Pendiente cargada.',
  'Surface loaded.': 'Superficie cargada.',
  'Crossings loaded.': 'Puntos de cruce cargados.',
  'Shoulder loaded.': 'Arcén cargado.',
  'Attention loaded.': 'Atención cargada.',
  'Elevation unavailable.': 'Elevación no disponible.',
  'Elevation unavailable. Try again.':
    'Elevación no disponible. Inténtalo de nuevo.',
  'Elevation service returned an invalid response.':
    'El servicio de elevación devolvió una respuesta no válida.',
  'No elevation data for this route.':
    'No hay datos de elevación para esta ruta.',
  'Elevation estimated from terrain.':
    'Elevación estimada a partir del terreno.',
  'Recorded in the imported file.': 'Grabada en el archivo importado.',
  'Elevation here': 'Elevación aquí',
  Surface: 'Superficie',
  'Valhalla returned an invalid response.':
    'Valhalla devolvió una respuesta no válida.',
  'Loading surface…': 'Cargando la superficie…',
  'Surface unavailable.': 'Superficie no disponible.',
  'Road data usage limit reached. Try again later.':
    'Se alcanzó el límite de uso de los datos de las vías. Inténtalo más tarde.',
  Paved: 'Pavimentado',
  Unpaved: 'Sin pavimentar',
  Unknown: 'Sin datos',
  'No elevation data here.': 'No hay datos de elevación aquí.',
  'Elevation data: Copernicus DEM GLO-90 via Open-Meteo':
    'Datos de elevación: Copernicus DEM GLO-90 vía Open-Meteo',
  'Route marks': 'Marcas de la ruta',
  'Direction arrows': 'Flechas de dirección',
  'Weather on the map': 'Clima en el mapa',
  Grade: 'Pendiente',
  'Steep descent (8%+)': 'Bajada empinada (8%+)',
  'Descent (3–8%)': 'Bajada (3–8%)',
  'Flat (under 3%)': 'Llano (menos del 3%)',
  'Climb (3–8%)': 'Subida (3–8%)',
  'Steep climb (8%+)': 'Subida empinada (8%+)',
  None: 'Ninguna',
  Day: 'Día',
  Twilight: 'Crepúsculo',
  Dark: 'Oscuridad',
  'Choose a departure date': 'Elige la fecha de salida',
  'Simulate route': 'Simular recorrido',
  Simulate: 'Simular',
  'See how the route will go, without using your location.':
    'Mira cómo será el recorrido, sin usar tu ubicación.',
  Play: 'Reproducir',
  Pause: 'Pausar',
  'Playback speed': 'Velocidad de reproducción',
  'Position along the route': 'Posición en la ruta',
  'Very high UV': 'UV muy alto',
  'Extreme UV': 'UV extremo',
  Departure: 'Salida',
  Sunrise: 'Amanecer',
  Sunset: 'Puesta de sol',
  Distance: 'Distancia',
  Time: 'Tiempo',
  Arrival: 'Llegada',
  Start: 'Inicio',
  Destination: 'Destino',
  Via: 'Paso',
  // Recorded activities (#156).
  'Recorded activity': 'Actividad grabada',
  // Share image (#45).
  'Route image': 'Imagen de la ruta',
  'For messages and social media': 'Para mensajes y redes sociales',
  'Share image': 'Compartir imagen',
  'Preview of the image': 'Vista previa de la imagen',
  Format: 'Formato',
  'Day and departure': 'Día y salida',
  'The departure and the expected arrival': 'La salida y la llegada prevista',
  'Start and destination': 'Inicio y destino',
  'Start and end': 'Inicio y fin',
  'The meeting point and where the route ends':
    'El punto de encuentro y el final de la ruta',
  'Hide them to keep 500 m around each private':
    'Desmárcalo para no mostrar 500 m alrededor de cada uno',
  'Weather on the way': 'Clima en el camino',
  'The forecast Weather shows for this departure':
    'El pronóstico que Clima muestra para esta salida',
  'Open Weather with a departure to include it':
    'Abre Clima con una salida para incluirlo',
  Climbs: 'Subidas',
  'Time in each speed band and the top speed':
    'Tiempo en cada franja de velocidad y la velocidad máxima',
  'Health data: average, highest and time in each band':
    'Dato de salud: media, máxima y tiempo en cada franja',
  'Average and time in each band': 'Media y tiempo en cada franja',
  'From the elevation profile': 'Del perfil de elevación',
  'This route has no climbs to show': 'Esta ruta no tiene subidas que mostrar',
  'Open Elevation to include them': 'Abre Elevación para incluirlas',
  'Message sent with it': 'Mensaje que la acompaña',
  'This route is too large for the page address. Reloading the page may lose your changes.':
    'Esta ruta es demasiado grande para la dirección de la página. Si recargas la página, puedes perder los cambios.',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route or export a file.':
    'Esta ruta es demasiado grande para la dirección de la página. Si recargas la página, puedes perder los cambios: guarda la ruta o exporta un archivo.',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route.':
    'Esta ruta es demasiado grande para la dirección de la página. Si recargas la página, puedes perder los cambios: guarda la ruta.',
  'This route is too large for the page address. Reloading the page may lose your changes: export a file.':
    'Esta ruta es demasiado grande para la dirección de la página. Si recargas la página, puedes perder los cambios: exporta un archivo.',
  'Reloading may lose this route': 'Si recargas, puedes perder esta ruta',
  'This route is too long for a link. Share the file instead.':
    'Esta ruta es demasiado larga para un enlace. Comparte el archivo.',
  'Link not copied: route too long. Share the file instead.':
    'Enlace no copiado: la ruta es demasiado larga. Comparte el archivo.',
  'Dismiss notification': 'Descartar aviso',
  'The link opens the route with its start and destination.':
    'El enlace abre la ruta con su inicio y su destino.',
  'With its start and destination hidden, the route is too short to draw.':
    'Con el inicio y el destino ocultos, la ruta es demasiado corta para dibujarla.',
  'The image is made on this device. Only the map tiles of its view are loaded; nothing else is sent.':
    'La imagen se crea en este dispositivo. Solo se carga el mapa de la zona que muestra; no se envía nada más.',
  Share: 'Compartir',
  Download: 'Descargar',
  'Expected arrival': 'Llegada prevista',
  'On the way': 'En el camino',
  Invitation: 'Invitación',
  'no rain expected': 'sin lluvia prevista',
  'Avg. heart rate': 'FC media',
  'Avg. power': 'Potencia media',
  'Avg. cadence': 'Cadencia media',
  'Avg. temperature': 'Temperatura media',
  'time in each band': 'tiempo en cada franja',
  'Making the image…': 'Creando la imagen…',
  'The image could not be made.': 'No se pudo crear la imagen.',
  'Image download started.': 'Descarga de la imagen iniciada.',
  'Image download started. Its map is missing or incomplete.':
    'Descarga de la imagen iniciada. Su mapa falta o está incompleto.',
  'Image shared. Its map is missing or incomplete.':
    'Imagen compartida. Su mapa falta o está incompleto.',
  'Moving time': 'En movimiento',
  'Heart rate': 'Frecuencia cardíaca',
  Cadence: 'Cadencia',
  Power: 'Potencia',
  Temperature: 'Temperatura',
  Climb: 'Subida',
  'Values shown': 'Datos visibles',
  HR: 'FC',
  'L/R': 'I/D',
  'Grd.': 'Pend.',
  'Power balance': 'Balance de potencia',
  'Spd.': 'Vel.',
  'Cad.': 'Cad.',
  'Pwr.': 'Pot.',
  'Alt.': 'Alt.',
  Clock: 'Hora',
  'Time of day': 'Hora',
  Altitude: 'Altitud',
  'Highest point': 'Punto más alto',
  'Max. speed': 'Vel. máx.',
  'Max. HR': 'FC máx.',
  'Max. cadence': 'Cad. máx.',
  'Max. power': 'Pot. máx.',
  Speed: 'Velocidad',
  Charts: 'Gráficos',
  'Not recorded in this activity': 'No se grabó en esta actividad',
  'Too little variation to color': 'Muy poca variación para colorear',
  'Use as route': 'Usar como ruta',
  'Close activity': 'Cerrar actividad',
  'Play activity': 'Reproducir actividad',
  'Times and sensor values are read on this device only and are not saved.':
    'Las horas y los valores de los sensores se leen solo en este dispositivo y no se guardan.',
  'Activity opened. Its times and values stay on this device.':
    'Actividad abierta. Sus horas y valores se quedan en este dispositivo.',
  'Activity closed. The planned route is as you left it.':
    'Actividad cerrada. La ruta planificada está como la dejaste.',
  // Print route (#25).
  'Print route': 'Imprimir ruta',
  Booklet: 'Cuadernillo',
  Pocket: 'Bolsillo',
  Map: 'Mapa',
  Gray: 'Gris',
  Line: 'Línea',
  Color: 'Color',
  'Turn by turn': 'Giro a giro',
  'Directions are not available for this route':
    'No hay indicaciones para esta ruta',
  'Loads the directions, as the Itinerary does':
    'Carga las indicaciones, como el Itinerario',
  'Drawing the maps…': 'Dibujando los mapas…',
  'Loading directions…': 'Cargando las indicaciones…',
  'PDF made without turns: directions are not available now.':
    'PDF creado sin los giros: las indicaciones no están disponibles ahora.',
  '1 sheet, 8 pages': '1 hoja, 8 páginas',
  descent: 'bajada',
  'Elevation profile': 'Perfil de elevación',
  Point: 'Punto',
  Passage: 'Paso',
  Roads: 'Vías',
  'Times at the average speed of': 'Horas a la velocidad media de',
  'no stops': 'sin paradas',
  Instruction: 'Indicación',
  'The directions follow traffic rules.':
    'Las indicaciones siguen las normas de tránsito.',
  'The forecast changes: check it again before leaving.':
    'El pronóstico cambia: consúltalo de nuevo antes de salir.',
  Notes: 'Notas',
  Printed: 'Impreso el',
  'Making the PDF…': 'Creando el PDF…',
  // Crossings (#39).
  Crossings: 'Puntos de cruce',
  Bridge: 'Puente',
  Tunnel: 'Túnel',
  Ferry: 'Ferri',
  Toll: 'Peaje',
  Gate: 'Portón',
  Border: 'Frontera',
  bridge: 'puente',
  bridges: 'puentes',
  tunnel: 'túnel',
  tunnels: 'túneles',
  ferry: 'ferri',
  ferries: 'ferris',
  toll: 'peaje',
  tolls: 'peajes',
  gate: 'portón',
  gates: 'portones',
  border: 'frontera',
  borders: 'fronteras',
  'Loading crossings…': 'Cargando los puntos de cruce…',
  'Crossings unavailable.': 'Puntos de cruce no disponibles.',
  'No connection. The crossings will load when the connection returns.':
    'Sin conexión. Los puntos de cruce se cargarán cuando vuelva la conexión.',
  'No crossing mapped on this route.':
    'No hay puntos de cruce registrados en esta ruta.',
  Attention: 'Atención',
  'Steep grade (8%+)': 'Pendiente fuerte (8%+)',
  'No surface data': 'Sin datos de superficie',
  'Grades not checked: elevation unavailable.':
    'Pendientes sin revisar: elevación no disponible.',
  'Steep grades, unpaved roads and the dark':
    'Pendientes fuertes, vías sin pavimentar y oscuridad',
  'No steep, unpaved or dark stretch on this route.':
    'No hay tramos empinados, sin pavimentar ni a oscuras en esta ruta.',
  'No steep or unpaved stretch on this route.':
    'No hay tramos empinados ni sin pavimentar en esta ruta.',
  Shoulder: 'Arcén',
  'With shoulder': 'Con arcén',
  'Not mapped': 'No indicado',
  'No shoulder mapped on this route.':
    'No hay arcenes registrados en esta ruta.',
  'Loading shoulders…': 'Cargando los arcenes…',
  'Shoulders unavailable.': 'Arcenes no disponibles.',
  'Shoulders are not available for a route this long.':
    'Los arcenes no están disponibles para una ruta tan larga.',
  'Surface is not available for a route this long.':
    'La superficie no está disponible para una ruta tan larga.',
  'Crossings are not available for a route this long.':
    'Los puntos de cruce no están disponibles para una ruta tan larga.',
  'No connection. The shoulders will load when the connection returns.':
    'Sin conexión. Los arcenes se cargarán cuando vuelva la conexión.',
  'A booklet or pocket book, as a PDF':
    'Cuadernillo o versión de bolsillo, en PDF',
  'Open Elevation to include it': 'Abre Elevación para incluirlo',
  'Scan to open the route': 'Escanea para abrir la ruta',
  sunset: 'puesta de sol',
  'from North': 'del norte',
  'from North-east': 'del noreste',
  'from East': 'del este',
  'from South-east': 'del sureste',
  'from South': 'del sur',
  'from South-west': 'del suroeste',
  'from West': 'del oeste',
  'from North-west': 'del noroeste',
  'Both sides, folded in half.': 'A doble cara, doblado por la mitad.',
  'Front only: fold, cut the middle, fold into a book.':
    'Solo una cara: dobla, corta el centro y arma el librito.',
  'Arrows: where the wind blows, thicker when stronger.':
    'Flechas: hacia dónde sopla el viento, más gruesas cuanto más fuerte.',
  'The PDF could not be made.': 'No se pudo crear el PDF.',
  'PDF download started.': 'Descarga del PDF iniciada.',
  'PDF download started. A map in it is missing or incomplete.':
    'Descarga del PDF iniciada. Uno de sus mapas falta o está incompleto.',
  'PDF shared. A map in it is missing or incomplete.':
    'PDF compartido. Uno de sus mapas falta o está incompleto.',
  'more cards: print as Booklet': 'tarjetas más: imprime como Cuadernillo',
  'more steps: print as Booklet': 'indicaciones más: imprime como Cuadernillo',
  'more stretches: print as Booklet': 'tramos más: imprime como Cuadernillo',
  Stretch: 'Tramo',
  'Grades and surface not loaded.': 'Pendientes y superficie sin cargar.',
  'Grades not loaded.': 'Pendientes sin cargar.',
  'Surface not loaded.': 'Superficie sin cargar.',
  'Tap Attention in the panel to include it':
    'Toca Atención en el panel para incluirla',
  'Surface, crossings and shoulders are printed once loaded on the map.':
    'La superficie, los puntos de cruce y los arcenes se imprimen una vez cargados en el mapa.',
};
const patterns: Words['patterns'] = [
  [/^Edit favorite: (.+)$/, (name) => `Editar favorito: ${name}`],
  [/^Delete favorite: (.+)$/, (name) => `Eliminar favorito: ${name}`],
  // The favorites an Undo brings back, and those it could not.
  [
    /^(?:Favorite|(\d+) favorites) deleted\.( Another could not be deleted\.)?$/,
    (n, failed) =>
      `${n ? `${n} favoritos eliminados` : 'Favorito eliminado'}.${failed ? ' No se pudo eliminar otro.' : ''}`,
  ],
  [
    /^(?=.)(?:(\d+) favorites? restored\.)?(?: ?Could not restore, name in use: (.+?)\.)?(?: ?Could not restore, storage failed: (.+)\.)?$/,
    (n, taken, failed) =>
      [
        n &&
          `${n} ${n === '1' ? 'favorito restaurado' : 'favoritos restaurados'}.`,
        taken && `No se pudo restaurar, nombre en uso: ${taken}.`,
        failed && `No se pudo restaurar, falló el almacenamiento: ${failed}.`,
      ]
        .filter(Boolean)
        .join(' '),
  ],
  [
    /^Imported (1 route|\d+ routes)(?: and (1 favorite|\d+ favorites))?\. Existing names were kept\.( Newer changes on your account, deletions included, prevail\.)?$/,
    (routes, favorites, account) => {
      const n = (text: string) => text.split(' ')[0];
      const r =
        n(routes) === '1'
          ? '1 ruta importada'
          : `${n(routes)} rutas importadas`;
      // With a favorite the two are masculine together.
      const both = favorites
        ? `${n(routes)} ${n(routes) === '1' ? 'ruta' : 'rutas'} y ${n(favorites)} ${n(favorites) === '1' ? 'favorito' : 'favoritos'} importados`
        : r;
      const a = account
        ? ' Prevalecen los cambios más recientes de la cuenta, incluidas las eliminaciones.'
        : '';
      return `${both}. Se conservaron los nombres existentes.${a}`;
    },
  ],
  [/^Stop (\d+)$/, (n) => `Parada ${n}`],
  // The share image's weather line (#45).
  [
    /^rain possible around (.+)$/,
    (time) => `posible lluvia hacia ${clock(time)}`,
  ],
  // The wind's strength and relation to the route (`windText`).
  [
    /^(Light|Moderate|Strong|Very strong)(?: to (moderate|strong|very strong))? (headwind|tailwind|crosswind|wind)(, direction unavailable)?$/,
    (low, high, wind, unavailable) => {
      const strength: Record<string, string> = {
        light: 'ligero',
        moderate: 'moderado',
        strong: 'fuerte',
        'very strong': 'muy fuerte',
      };
      const kind: Record<string, string> = {
        headwind: 'Viento en contra',
        tailwind: 'Viento a favor',
        crosswind: 'Viento lateral',
        wind: 'Viento',
      };
      return `${kind[wind]} ${strength[low.toLowerCase()]}${high ? ` a ${strength[high]}` : ''}${unavailable ? ', dirección no disponible' : ''}`;
    },
  ],
  [/^headwind around (.+)$/, (time) => `viento en contra hacia ${clock(time)}`],
  // The sign at a maneuver (#135): its first destination and exit number.
  [/^toward (.+)$/, (place) => `hacia ${place}`],
  [/^Exit ([0-9][0-9A-Za-z-]*)$/, (n) => `Salida ${n}`],
  // Spoken directions (`src/navigation-voice.ts`): distance words and the
  // maneuver's own translation, mid-sentence.
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you will arrive\.$/,
    (d) => `En ${spokenDistance(d)}, llegarás a tu destino.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you reach (.+)\.$/,
    (d, stop) => `En ${spokenDistance(d)}, llegarás ${toStop(stop)}.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), (.+?)(?: onto (.+))?\.$/,
    (d, instruction, road) =>
      `En ${spokenDistance(d)}, ${lowerFirst(spokenInstruction(instruction))}${road ? ` por ${road}` : ''}.`,
  ],
  [
    /^(.+?)(?: onto (.+))? now\.$/,
    (instruction, road) =>
      `Ahora, ${lowerFirst(spokenInstruction(instruction))}${road ? ` por ${road}` : ''}.`,
  ],
  [
    /^Contains modified Copernicus Sentinel data (2016 & 2017|2025)$/,
    (year) =>
      `Contiene datos modificados de Copernicus Sentinel de ${year.replace('&', 'y')}`,
  ],
  [/^Open saved route: (.*?)$/, (n) => `Abrir ruta guardada: ${n}`],
  [/^Delete saved route: (.*?)$/, (n) => `Eliminar ruta guardada: ${n}`],

  [
    // Numbers and units are joined by a no-break space (`withUnit`): \s.
    /^(.*?)\s(km\/h|mph), no stops$/,
    (n, u) => `${n}\u00a0${u}, sin paradas`,
  ],
  [/^Location of point (\d+)$/, (n) => `Lugar del punto ${n}`],
  [/^Clear location of point (\d+)$/, (n) => `Borrar el lugar del punto ${n}`],
  [/^Results for point (\d+)$/, (n) => `Resultados del punto ${n}`],
  [/^Search of point (\d+)$/, (n) => `Búsqueda del punto ${n}`],
  [
    /^Set (the start|the destination|stop (\d+)) on the map$/,
    (p, n) =>
      `Marca ${n ? `la parada ${n}` : p === 'the start' ? 'el inicio' : 'el destino'} en el mapa`,
  ],

  [
    /^Avoiding unpaved roads adds (.+)\.$/,
    (distance) => `Evitar las vías sin pavimentar agrega ${distance}.`,
  ],
  [/^(.+) in the dark$/, (distance) => `${distance} a oscuras`],
  [
    /^(Steep|Unpaved) (in|for) ([\d.,].*)$/,
    (kind, when, distance) =>
      `${kind === 'Steep' ? 'Pendiente fuerte' : 'Sin pavimentar'} ${when === 'in' ? 'en' : 'durante'} ${distance}`,
  ],
  [
    /^(\d+) steep grades?$/,
    (n) => `${n} ${n === '1' ? 'pendiente fuerte' : 'pendientes fuertes'}`,
  ],
  [/^([\d.,].*) unpaved$/, (distance) => `${distance} sin pavimentar`],
  [
    /^([\d.,].*) without surface data$/,
    (distance) => `${distance} sin datos de superficie`,
  ],
  [/^([\d.,]+) requests$/, (n) => `${n} solicitudes`],
  [
    /^The last route came from (.+), the fallback\.$/,
    (router) => `La última ruta vino de ${router}, la alternativa.`,
  ],
  [
    /^The last route came from (.+)\.$/,
    (router) => `La última ruta vino de ${router}.`,
  ],
  [
    /^Shoulder: (.+) of the route \((.+)\); the rest not mapped\.$/,
    (share, length) =>
      `Arcén: ${share} de la ruta (${length}); el resto, no indicado.`,
  ],
  [
    /^Leave by (.+) to arrive before sunset\.$/,
    (time) =>
      `Sal a más tardar ${moment(time)} para llegar antes de la puesta de sol.`,
  ],
  [
    /^Daylight at the start from (.+)\.$/,
    (time) =>
      `Luz del día en el inicio desde ${moment(time).replace(/^a /, '')}.`,
  ],
  [
    /^UV (\d+(?:–\d+)?) · (Low|Moderate|High|Very high|Extreme)$/,
    (value, category) =>
      `UV ${value} · ${({ Low: 'bajo', Moderate: 'moderado', High: 'alto', 'Very high': 'muy alto', Extreme: 'extremo' } as Record<string, string>)[category]}`,
  ],
  [
    /^(\S+\s(?:km|mi)) of (\S+\s(?:km|mi))$/,
    (done, all) => `${done} de ${all}`,
  ],
  // Recorded activities (#156).
  [/^max\. (.+)$/, (value) => `máx. ${value}`],
  [
    /^avg\. (.+) · max\. (.+)$/,
    (average, max) => `med. ${average} · máx. ${max}`,
  ],
  [/^Under (.+)$/, (value) => `Menos de ${value}`],
  [/^(.+) and over$/, (value) => `${value} o más`],
  [
    /^(\S+)\s(bpm|W), max\. (\S+)$/,
    (n, unit, max) => `${n}\u00a0${unit}, máx. ${max}`,
  ],
  [/^Stop of (\d+) min skipped$/, (n) => `Parada de ${n} min omitida`],
  [/^total (.+)$/, (value) => `total ${value}`],
  // Sunset and sunrise ahead while navigating, on screen and spoken.
  [/^Sunset in (\d+) min$/, (n) => `El sol se pone en ${n} min`],
  [/^Sunrise in (\d+) min$/, (n) => `El sol sale en ${n} min`],
  [
    /^Sunset in (\d+) minutes?\.$/,
    (n) => `El sol se pone en ${n === '1' ? 'un minuto' : `${n} minutos`}.`,
  ],
  [/^About (-?[\d.,]+\s(?:m|ft))$/, (value) => `Unos ${value}`],
  [
    /^Min (.+) · Max (.+) · Avg (.+)$/,
    (min, max, avg) => `Mín. ${min} · Máx. ${max} · Media ${avg}`,
  ],
  [
    /^(.+) · (.+) · Gain so far (.+) · Loss so far (.+)$/,
    (at, ele, up, down) =>
      `${at} · ${ele} · Ascenso hasta aquí ${up} · Descenso hasta aquí ${down}`,
  ],
  [
    /^Elevation gain (.+) · Elevation loss (.+)$/,
    (up, down) => `Desnivel positivo ${up} · Desnivel negativo ${down}`,
  ],
  [
    /^Finding directions… (\d+)\/(\d+)$/,
    (a, b) => `Buscando indicaciones… ${a}/${b}`,
  ],
  [
    /^(Weather|Elevation) usage limit reached\. Try again in (\d+)(s| min| h)\.$/,
    (kind, n, unit) =>
      `Se alcanzó el límite de uso ${kind === 'Weather' ? 'del clima' : 'de la elevación'}. Inténtalo de nuevo en ${wait(n, unit)}.`,
  ],
  [/^Recalculate in (\d+) s$/, (n) => `Recalcular en ${n} s`],
  // The account's last sync and its request limits (src/app/account/).
  [/^Synced at (.+)$/, (time) => `Sincronizado a ${clock(time)}`],
  [
    /^([\d.,]+|< 1) KB of ([\d.,]+) KB$/,
    (used, limit) => `${used} KB de ${limit} KB`,
  ],
  [
    /^less than 1 KB of ([\d.,]+) KB$/,
    (limit) => `menos de 1 KB de ${limit} KB`,
  ],
  [
    /^(\d+) items could not be read here and are in the file as stored\.$/,
    (n) =>
      `${n} elementos no se pudieron leer aquí y están en el archivo tal como se guardaron.`,
  ],
  [
    /^(\d+) items only on this device$/,
    (n) => `${n} elementos solo en este dispositivo`,
  ],
  [
    /^(\d+) routes only on this device$/,
    (n) => `${n} rutas solo en este dispositivo`,
  ],
  [
    /^(\d+) places only on this device$/,
    (n) => `${n} lugares solo en este dispositivo`,
  ],
  [
    /^(\d+) routes on the account could not be read$/,
    (n) => `${n} rutas de la cuenta no se pudieron leer`,
  ],
  [
    /^(\d+) places on the account could not be read$/,
    (n) => `${n} lugares de la cuenta no se pudieron leer`,
  ],
  [
    /^(\d+) items on the account could not be read$/,
    (n) => `${n} elementos de la cuenta no se pudieron leer`,
  ],
  [/^Last checked at (.+)$/, (time) => `Última comprobación a ${clock(time)}`],
  [
    /^Last checked on (.+) at (.+)$/,
    (date, time) => `Última comprobación el ${date} a ${clock(time)}`,
  ],
  [/^Sync warning: (.*?)$/, (n) => `Aviso de sincronización: ${n}`],
  [/^Last synced at (.+)$/, (time) => `Última sincronización a ${clock(time)}`],
  [
    /^Last synced on (.+) at (.+)$/,
    (date, time) => `Última sincronización el ${date} a ${clock(time)}`,
  ],
  [
    /^Synced on (.+) at (.+)$/,
    (date, time) => `Sincronizado el ${date} a ${clock(time)}`,
  ],
  // New code's countdown, and its notice, which ends with a period.
  [/^New code in (\d+)s(\.?)$/, (n, end) => `Nuevo código en ${n} s${end}`],
  [
    /^Too many codes were requested\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) =>
      `Se pidieron demasiados códigos. Inténtalo de nuevo en ${wait(n, unit)}.`,
  ],
  [
    /^Too many attempts\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `Demasiados intentos. Inténtalo de nuevo en ${wait(n, unit)}.`,
  ],
  [/^Step (\d+) of (\d+)$/, (a, b) => `Paso ${a} de ${b}`],
  [/^(\d) of (\d)$/, (a, b) => `${a} de ${b}`],
  [
    /^We sent a code to (.+)\. It is valid for 10 minutes\.$/,
    (email) => `Enviamos un código a ${email}. Es válido durante 10 minutos.`,
  ],
  [/^Climbs \((\d+)\)$/, (n) => `Subidas (${n})`],
  [/^Roundabout, exit (\d+)$/, (n) => `Rotonda, ${n}.ª salida`],
  [
    /^Weather sampled at (\d+) of (\d+) stops\.$/,
    (a, b) => `Clima consultado en ${a} de ${b} paradas.`,
  ],
  [/^Point (\d+)$/, (n) => `Punto ${n}`],
  [
    /^Move the map to place point (\d+)$/,
    (n) => `Mueve el mapa para colocar el punto ${n}`,
  ],
  [
    /^(\d+) more samples? here(, none worse)?$/,
    (n, none) =>
      `${n} ${n === '1' ? 'muestra' : 'muestras'} más aquí${none ? ', ninguna peor' : ''}`,
  ],
  [/^(\d+) of (\d+) with alerts$/, (a, b) => `${a} de ${b} con alertas`],
  [
    /^(\d+) points far from the track were not imported\.$/,
    (n) => `No se importaron ${n} puntos alejados del trazado.`,
  ],
  [
    /^(\d+) points past the 50-point limit were not imported\.$/,
    (n) => `No se importaron ${n} puntos por encima del límite de 50.`,
  ],
  [
    /^(Route ready\. )?Off the road: (.*?)\.( The route uses the nearest road\.)?$/,
    (ready, p, nearest) =>
      `${ready ? 'Ruta lista. ' : ''}Fuera de la vía: ${p.replace(/point (\d+)/g, 'punto $1')}.${nearest ? ' La ruta usa la vía más cercana.' : ''}`,
  ],
  [
    /^Route imported, without (\d+) points? of the file\. Edits recalculate only the changed sections\.$/,
    (n) =>
      `Ruta importada, sin ${n} ${n === '1' ? 'punto' : 'puntos'} del archivo. Los cambios recalculan solo los tramos modificados.`,
  ],

  [/^1 local road section · (.+)$/, (d) => `1 tramo en vía local · ${d}`],
  [
    /^This route cannot be followed exactly in (\d+) places:$/,
    (n) => `Esta ruta no se puede seguir exactamente en ${n} tramos:`,
  ],
  [
    /^(\d+) local road sections · (.+)$/,
    (n, d) => `${n} tramos en vías locales · ${d}`,
  ],
  [/^Itinerary \((\d+)\)$/, (n) => `Itinerario (${n})`],

  [/^(\d+) points$/, (n) => `${n} puntos`],
  [/^(\d+) points at this place$/, (n) => `${n} puntos en este lugar`],
  [/^(\d+) points close together$/, (n) => `${n} puntos cercanos`],
  [/^See the (\d+) points$/, (n) => `Ver los ${n} puntos`],
  [/^(\d+) crossings here$/, (n) => `${n} puntos de cruce aquí`],
  [/^(\d+) instructions$/, (n) => `${n} indicaciones`],
  [
    /^(\d+) stretch(?:es)?(; grades and surface once loaded)?$/,
    (n, partial) =>
      `${n} ${n === '1' ? 'tramo' : 'tramos'}${partial ? '; pendientes y superficie una vez cargadas' : ''}`,
  ],
  [
    /^(\d+) (sheet|sheets), (\d+) pages$/,
    (n, sheets, pages) =>
      `${n} ${sheets === 'sheet' ? 'hoja' : 'hojas'}, ${pages} páginas`,
  ],
  [/^at ([\d.,]+\s(?:km\/h|mph))$/, (speed) => `a ${speed}`],
  [/^Set point (\d+)\.$/, (n) => `Define el punto ${n}.`],
  [/^Stop · (.+)$/, (at) => `Parada · ${at}`],
  [/^Select point (\d+)$/, (n) => `Seleccionar punto ${n}`],
  [/^Remove point (\d+)$/, (n) => `Quitar punto ${n}`],
  [/^Move point (\d+)$/, (n) => `Mover punto ${n}`],
  [/^(\d+)\. (Start|Destination|Via)$/, (n, kind) => `${n}. ${es[kind]}`],
];
/** An hour with its article: `la 1:05`, `las 13:05`. */
const clock = (time: string) => `${/^0?1:/.test(time) ? 'la' : 'las'} ${time}`;
/** A time of the day, or a date with it, as when something happens. */
const moment = (time: string) =>
  /^\d{1,2}:/.test(time) ? `a ${clock(time)}` : `el ${time}`;
/** How long to wait, with the space Spanish keeps before the unit. */
const wait = (n: string, unit: string) => `${n} ${unit.trim()}`;
/** A spoken distance: the unit word translated. */
function spokenDistance(distance: string): string {
  const words: Record<string, string> = {
    meters: 'metros',
    kilometers: 'kilómetros',
    feet: 'pies',
    miles: 'millas',
  };
  return distance.replace(/[a-z]+$/, (w) => words[w] ?? w);
}
/** Where a spoken arrival is, with the article of what the app named itself. */
function toStop(stop: string): string {
  if (stop === 'Return to start') return 'al inicio';
  const [, number] = /^Stop (\d+)$/.exec(stop) ?? [];
  return number ? `a la parada ${number}` : `a ${translate(stop, 'es')}`;
}
const ORDINALS = [
  'primera',
  'segunda',
  'tercera',
  'cuarta',
  'quinta',
  'sexta',
  'séptima',
  'octava',
  'novena',
  'décima',
];
/**
 * A maneuver instruction to be spoken: translated, as a whole sentence of what
 * the banner shortens.
 */
function spokenInstruction(instruction: string): string {
  const source = instruction.charAt(0).toUpperCase() + instruction.slice(1);
  return translate(source, 'es')
    .replace(/\bder\./g, 'derecha')
    .replace(/\bizq\./g, 'izquierda')
    .replace(/^Fuerte a/, 'Gira fuerte a')
    .replace(/^Leve a/, 'Gira levemente a')
    .replace(/^Acceso\b/, 'Toma el acceso')
    .replace(/^Salida\b/, 'Toma la salida')
    .replace(/^Rotonda$/, 'Entra en la rotonda')
    .replace(
      /^Rotonda, (\d+)\.ª salida$/,
      (_, n: string) =>
        `En la rotonda, toma la ${ORDINALS[Number(n) - 1] ?? `${n}.ª`} salida`,
    );
}
const lowerFirst = (text: string) =>
  text.charAt(0).toLowerCase() + text.slice(1);
export const dictionary: Words = { words: es, patterns };
