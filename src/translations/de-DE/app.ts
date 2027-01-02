import { translate, type Words } from '../../dictionary';

/**
 * The app in German, by its English source, with the title and the
 * description of every page, addressing the reader as "du". Glossary (one term
 * per concept): Route is the route, Track the track of a file, Strecke the TCX
 * and FIT course; Anweisungen both the directions and the tab that lists them,
 * Abbiegungen the turns a device announces. Start / Ziel / Zwischenstopp are the
 * points (two buttons say Stopp, for their width), and Abfahrt the departure. Höhe is the elevation, Aufstieg and Abstieg
 * its gain and loss, Anstieg a climb and Steigung the grade; Belag the surface,
 * Querungen the Crossings coloring (bridges, tunnels, ferries), Achtung the
 * Attention notice, Sicherung the saved routes and favorites file.
 */
const de: Record<string, string> = {
  // The titles and the descriptions of the pages (src/seo.ts).
  'Nautavo: Route Planner & GPX Export': 'Nautavo: Routenplaner und GPX-Export',
  'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, then print, share or download GPX.':
    'Plane Routen auf echten Straßen, importiere GPX, FIT oder TCX, spiele Aktivitäten ab, prüfe Wetter, Höhe und Belag und drucke, teile oder lade GPX herunter.',
  'Nautavo: Route Planner': 'Nautavo: Routenplaner',
  'Nautavo: Saved': 'Nautavo: Gespeichert',
  'Nautavo: My account': 'Nautavo: Mein Konto',
  'Nautavo: Settings': 'Nautavo: Einstellungen',
  'Nautavo: Route Planning & GPX Help':
    'Nautavo: Hilfe zu Routenplanung und GPX',
  'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.':
    'Routen planen und bearbeiten, GPX, FIT und TCX importieren, Aktivitäten abspielen, Wetter, Höhe und Belag lesen, drucken, navigieren und Routen teilen.',
  "Nautavo: What's New": 'Nautavo: Neuigkeiten',
  'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.':
    'Was sich bei Nautavo zuletzt geändert hat: die wichtigsten neuen Funktionen und Verbesserungen von Routenplaner und GPX-Export, mit den früheren Monaten.',
  "Nautavo: What's New in December 2026":
    'Nautavo: Neuigkeiten im Dezember 2026',
  'The main changes in Nautavo in December 2026: the new home page, the account with sync, the address search, Attention, and a clearer map and weather.':
    'Die wichtigsten Änderungen im Dezember 2026: die neue Startseite, das Konto mit Synchronisierung, die Adresssuche, Achtung und klarere Karte und Wetter.',
  "Nautavo: What's New in November 2026":
    'Nautavo: Neuigkeiten im November 2026',
  'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.':
    'Die wichtigsten Änderungen im November 2026: die erste Version, Navigation, Lieblingsorte, aufgezeichnete Aktivitäten, gedruckte Route, Querungen und mehr.',
  'Nautavo: A Komoot Alternative for Route Planning':
    'Nautavo: Eine Komoot-Alternative zur Routenplanung',
  'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.':
    'Nautavo und Komoot im direkten Vergleich: Routenplanung, Import von GPX, FIT und TCX, Wetter, Höhe, Druck, Navigation und wie der Wechsel gelingt.',
  'Nautavo: Route Planners Compared': 'Nautavo: Routenplaner im Vergleich',
  'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.':
    'Nautavo, Komoot, Strava, Ride with GPS und Plotaroute im Vergleich: Routenplanung, Import und Export, Wetter, Höhe, Offline-Karten und Navigation.',
  'Nautavo: How to Create a GPX File':
    'Nautavo: So erstellst du eine GPX-Datei',
  'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.':
    'Erstelle eine GPX-Datei aus einer Route, die du auf der Karte planst: Punkte setzen, Route prüfen und den ganzen Track als GPX oder als TCX und FIT laden.',
  'Nautavo: How to Plan a Cycling Route': 'Nautavo: So planst du eine Radroute',
  'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.':
    'Plane eine Radroute auf echten Straßen, prüfe das Wetter zur Durchfahrtszeit, die Anstiege, den Belag und die Querungen, dann exportiere, drucke oder teile sie.',
  'Nautavo: Privacy': 'Nautavo: Datenschutz',
  'What Nautavo keeps on your device and in your account, what it sends to routing, search, weather and map services, and how visits are counted.':
    'Was Nautavo auf deinem Gerät und in deinem Konto speichert, was es an Routing-, Such-, Wetter- und Kartendienste sendet und wie Besuche gezählt werden.',
  'Nautavo: Terms of Use': 'Nautavo: Nutzungsbedingungen',
  'The terms for using Nautavo: a route planner offered as it is, the account and its sync, map data and services, and the traffic rules on the way.':
    'Die Bedingungen für Nautavo: Nutzung ohne Gewähr, das Konto und seine Synchronisierung, Kartendaten und Dienste und die Verkehrsregeln unterwegs.',
  Navigate: 'Navigieren',
  'Start navigation': 'Navigation starten',
  'End navigation': 'Navigation beenden',
  End: 'Beenden',
  // A waypoint of a file without a name.
  Stop: 'Zwischenstopp',
  Navigation: 'Navigation',
  'Before you go': 'Bevor du losfährst',
  'Navigation is still being tested and can go wrong, especially without signal. For long trips, you can':
    'Die Navigation wird noch getestet und kann sich irren, vor allem ohne Empfang. Für lange Touren kannst du',
  'export the route': 'die Route exportieren',
  'to a navigation app.': 'und in einer Navigations-App öffnen.',
  'Continue navigation?': 'Navigation fortsetzen?',
  'The page reloaded during navigation. Continue on the same route?':
    'Die Seite wurde während der Navigation neu geladen. Auf derselben Route weiterfahren?',
  'Continue navigation': 'Navigation fortsetzen',
  'Not now': 'Nicht jetzt',
  'Avoid handling the phone while moving: use a mount in view and check the route before you leave.':
    'Nimm das Handy unterwegs nicht in die Hand: Nutze eine gut sichtbare Halterung und prüfe die Route vor der Abfahrt.',
  'Keep this tab open and the screen on, or the browser stops following you.':
    'Lass diesen Tab offen und den Bildschirm an, sonst folgt dir der Browser nicht mehr.',
  "Don't show this notice again": 'Diesen Hinweis nicht mehr anzeigen',
  'Show the start notice': 'Hinweis beim Start anzeigen',
  'Off the route, a way back is recalculated when online; turn it off to follow the planned track exactly.':
    'Abseits der Route wird bei Verbindung ein Rückweg berechnet; schalte das aus, um genau dem geplanten Track zu folgen.',
  'Recalculate off route': 'Abseits der Route neu berechnen',
  'Automatic recalculation on': 'Automatische Neuberechnung ein',
  'Turn off': 'Ausschalten',
  Then: 'Danach',
  'You have arrived': 'Du bist am Ziel',
  'Weak GPS signal': 'Schwaches GPS-Signal',
  'Waiting for GPS': 'Warten auf GPS',
  'Route overview': 'Routenübersicht',
  'Re-center': 'Zentrieren',
  'North up': 'Norden oben',
  'Compass imprecise. Move the phone in a figure 8.':
    'Kompass ungenau. Bewege das Handy in Form einer 8.',
  'This browser cannot draw the map. The panel still plans and exports the route.':
    'Dieser Browser kann die Karte nicht zeichnen. Im Routenbereich lässt sich die Route weiter planen und exportieren.',
  'The map could not be loaded. The route still shows.':
    'Die Karte konnte nicht geladen werden. Die Route wird trotzdem angezeigt.',
  'Terrain Tiles by Mapzen on AWS Open Data':
    'Terrain Tiles von Mapzen auf AWS Open Data',
  'Elevation sources: SRTM, GMTED2010, ETOPO1 and others':
    'Höhenquellen: SRTM, GMTED2010, ETOPO1 und andere',
  'This browser cannot draw the map. Follow the directions.':
    'Dieser Browser kann die Karte nicht zeichnen. Folge den Anweisungen.',
  'Back to route': 'Zurück zur Route',
  'Which way are you going?': 'In welche Richtung fährst du?',
  'Recalculate route': 'Route neu berechnen',
  'Recalculating…': 'Neuberechnung…',
  'Route recalculated': 'Route neu berechnet',
  'Could not recalculate the route':
    'Die Route konnte nicht neu berechnet werden',
  'Off the route': 'Abseits der Route',
  'You have arrived.': 'Du bist am Ziel angekommen.',
  'You are off the route.': 'Du hast die Route verlassen.',
  'Back on the route.': 'Wieder auf der Route.',
  'Route recalculated.': 'Route neu berechnet.',
  'Navigation started.': 'Navigation gestartet.',
  'Speak the directions': 'Anweisungen vorlesen',
  Development: 'Entwicklung',
  Build: 'Build',
  'Show Turnstile while it checks': 'Turnstile während der Prüfung anzeigen',
  'Voice on': 'Sprachansagen ein',
  'Voice off': 'Sprachansagen aus',
  'Upcoming turns': 'Nächste Anweisungen',
  Now: 'Jetzt',
  'Place or coordinates': 'Ort oder Koordinaten',
  'Your location is not available.': 'Dein Standort ist nicht verfügbar.',
  'Search is unavailable right now.': 'Die Suche ist gerade nicht verfügbar.',
  'Choose the place from the search, or paste coordinates.':
    'Wähle den Ort in der Suche oder füge Koordinaten ein.',
  Place: 'Ort',
  'Edit favorite': 'Favorit bearbeiten',
  'Shared without elevation.': 'Ohne Höhendaten geteilt.',
  'Favorite saved on this device.': 'Favorit auf diesem Gerät gespeichert.',
  'Could not save the favorite on this device.':
    'Der Favorit konnte auf diesem Gerät nicht gespeichert werden.',
  'This point': 'Dieser Punkt',
  'E.g. Corner bakery': 'Z. B. Bäckerei an der Ecke',
  Icon: 'Symbol',
  Home: 'Zuhause',
  Work: 'Arbeit',
  Favorite: 'Favorit',
  Save: 'Speichern',
  Name: 'Name',
  'Favorite deleted.': 'Favorit gelöscht.',
  'Could not access favorites.': 'Kein Zugriff auf die Favoriten.',
  Backup: 'Sicherung',
  'Backup not saved': 'Sicherung nicht gespeichert',
  'Backup download started.': 'Download der Sicherung gestartet.',
  'Account data download started.': 'Download der Kontodaten gestartet.',
  'Signed out on this device. Keep this page open: the account ends the session once you are online.':
    'Auf diesem Gerät abgemeldet. Lass diese Seite offen: Das Konto beendet die Sitzung, sobald du wieder online bist.',
  'Local route storage is blocked by another tab.':
    'Der lokale Routenspeicher ist durch einen anderen Tab blockiert.',
  'All data was read. Tap Save backup again.':
    'Alle Daten wurden gelesen. Tippe noch einmal auf Sicherung speichern.',
  'Could not read all data. No backup was saved.':
    'Nicht alle Daten konnten gelesen werden. Es wurde keine Sicherung gespeichert.',
  'No favorites. Add one here.': 'Keine Favoriten. Füge hier einen hinzu.',
  'Add favorite': 'Favorit hinzufügen',
  'Favorite places': 'Lieblingsorte',
  Favorites: 'Favoriten',
  'Name the favorite before saving.':
    'Gib dem Favoriten vor dem Speichern einen Namen.',
  'Invalid favorite place.': 'Ungültiger Lieblingsort.',
  'This favorite was deleted in another tab.':
    'Dieser Favorit wurde in einem anderen Tab gelöscht.',
  'A favorite with this name already exists.':
    'Ein Favorit mit diesem Namen existiert bereits.',
  'A favorite with this name already exists. Replace it or use another name?':
    'Ein Favorit mit diesem Namen existiert bereits. Ersetzen oder einen anderen Namen verwenden?',
  'Use another name': 'Anderen Namen verwenden',
  'Replace favorite': 'Favorit ersetzen',
  'Favorite restored.': 'Favorit wiederhergestellt.',
  'A saved route with this name already exists.':
    'Eine gespeicherte Route mit diesem Namen existiert bereits.',
  'Saved route restored.': 'Gespeicherte Route wiederhergestellt.',
  'Invalid favorite in the backup.': 'Ungültiger Favorit in der Sicherung.',
  'Straight line, not by road': 'Luftlinie, nicht auf Straßen',
  'No map. The route and your position still show.':
    'Keine Karte. Die Route und deine Position werden trotzdem angezeigt.',
  'Navigation needs location, which this browser does not offer here.':
    'Die Navigation braucht den Standort, den dieser Browser hier nicht anbietet.',
  'This needs a connection. Try again when you are back online.':
    'Dafür ist eine Verbindung nötig. Versuche es erneut, wenn du wieder online bist.',
  'No connection. The route on screen is kept; calculate it again when you are back online.':
    'Keine Verbindung. Die Route auf dem Bildschirm bleibt erhalten; berechne sie erneut, wenn du wieder online bist.',
  'No connection. The route will be calculated when the connection returns.':
    'Keine Verbindung. Die Route wird berechnet, sobald die Verbindung wieder da ist.',
  'No connection. The weather will load when the connection returns.':
    'Keine Verbindung. Das Wetter wird geladen, sobald die Verbindung wieder da ist.',
  'No connection. The elevation will load when the connection returns.':
    'Keine Verbindung. Die Höhe wird geladen, sobald die Verbindung wieder da ist.',
  'No connection. The surface will load when the connection returns.':
    'Keine Verbindung. Der Belag wird geladen, sobald die Verbindung wieder da ist.',
  'No connection. Directions will be added when the connection returns.':
    'Keine Verbindung. Die Anweisungen werden ergänzt, sobald die Verbindung wieder da ist.',
  'You are offline. The route on screen and saved routes still work; routing, search, weather, elevation and surface need a connection.':
    'Du bist offline. Die Route auf dem Bildschirm und gespeicherte Routen funktionieren weiter; Routing, Suche, Wetter, Höhe und Belag brauchen eine Verbindung.',
  'View weather': 'Wetter ansehen',
  'Show on map': 'Auf der Karte zeigen',
  Weather: 'Wetter',
  'Wind toward': 'Wind nach',
  'Zoom in to see them': 'Zum Anzeigen hineinzoomen',
  'Zoom in to separate them': 'Zum Trennen hineinzoomen',
  North: 'Nord',
  'North-east': 'Nordost',
  East: 'Ost',
  'South-east': 'Südost',
  South: 'Süd',
  'South-west': 'Südwest',
  West: 'West',
  'North-west': 'Nordwest',
  'Calm wind': 'Windstille',
  'Wind unavailable': 'Wind nicht verfügbar',
  'Departure must be within the last 90 days.':
    'Die Abfahrt muss in den letzten 90 Tagen liegen.',
  'No alert': 'Keine Warnung',
  Rain: 'Regen',
  'Weather along the route': 'Wetter entlang der Route',
  'Loading weather…': 'Wetter wird geladen…',
  'Weather data license: CC BY 4.0': 'Lizenz der Wetterdaten: CC BY 4.0',
  'Try again': 'Erneut versuchen',
  'Updating weather…': 'Wetter wird aktualisiert…',
  'Passage times exceed the fetched interval.':
    'Die Durchfahrtszeiten liegen außerhalb des geladenen Zeitraums.',
  'Weather data by Open-Meteo': 'Wetterdaten von Open-Meteo',
  'Passage times and risk summaries calculated by Nautavo.':
    'Durchfahrtszeiten und Zusammenfassung der Risiken von Nautavo berechnet.',
  'Automatic departure': 'Automatische Abfahrt',
  'Choose departure': 'Abfahrt wählen',
  'Choose a departure to see the weather along the route.':
    'Wähle eine Abfahrt, um das Wetter entlang der Route zu sehen.',
  'Choose a departure date and time.': 'Wähle Datum und Uhrzeit der Abfahrt.',
  'Departure and arrival, including the weather margin, must fit within the 16-day forecast.':
    'Abfahrt und Ankunft müssen, mit etwas Puffer für das Wetter, in der 16-Tage-Vorhersage liegen.',
  'Calculate or import a route first.':
    'Berechne oder importiere zuerst eine Route.',
  'Weather service returned an invalid response.':
    'Der Wetterdienst hat eine ungültige Antwort geliefert.',
  'Weather usage limit reached.': 'Nutzungslimit für das Wetter erreicht.',
  'Elevation usage limit reached.': 'Nutzungslimit für die Höhe erreicht.',
  'Weather unavailable. Try again.':
    'Wetter nicht verfügbar. Versuche es erneut.',
  'Weather request timed out. Try again.':
    'Zeitüberschreitung beim Wetter. Versuche es erneut.',
  'Weather network error. Check your connection and try again.':
    'Netzwerkfehler beim Wetter. Prüfe deine Verbindung und versuche es erneut.',
  Thunderstorm: 'Gewitter',
  'Heavy rain': 'Starker Regen',
  'Rain risk': 'Regenrisiko',
  'Light rain likely': 'Leichter Regen wahrscheinlich',
  'Fog / low visibility': 'Nebel / schlechte Sicht',
  'Strong wind gusts': 'Starke Windböen',
  'Cold / possible ice': 'Kälte / mögliches Eis',
  'Extreme heat': 'Extreme Hitze',
  'Some weather data unavailable': 'Einige Wetterdaten nicht verfügbar',
  'Clear sky': 'Klarer Himmel',
  'Mainly clear': 'Überwiegend klar',
  'Partly cloudy': 'Teilweise bewölkt',
  Overcast: 'Bedeckt',
  Fog: 'Nebel',
  'Freezing fog': 'Gefrierender Nebel',
  'Light drizzle': 'Leichter Nieselregen',
  'Moderate drizzle': 'Mäßiger Nieselregen',
  'Dense drizzle': 'Starker Nieselregen',
  'Freezing drizzle': 'Gefrierender Nieselregen',
  'Light rain': 'Leichter Regen',
  'Moderate rain': 'Mäßiger Regen',
  'Freezing rain': 'Gefrierender Regen',
  'Light snow': 'Leichter Schneefall',
  'Moderate snow': 'Mäßiger Schneefall',
  'Heavy snow': 'Starker Schneefall',
  'Snow grains': 'Schneegriesel',
  'Rain showers': 'Regenschauer',
  'Heavy rain showers': 'Starke Regenschauer',
  'Snow showers': 'Schneeschauer',
  'Thunderstorm with hail': 'Gewitter mit Hagel',
  'Weather unavailable': 'Wetter nicht verfügbar',
  'Layers and analyses': 'Ebenen und Analysen',
  'Base map': 'Grundkarte',
  Itinerary: 'Anweisungen',
  Language: 'Sprache',
  Route: 'Route',
  'Or start from': 'Oder beginne mit',
  'Import a file': 'Datei importieren',
  'Mark the exact spot': 'Genaue Stelle markieren',
  'Move the map to mark the exact spot':
    'Verschiebe die Karte, um die genaue Stelle zu markieren',
  'Address, place or coordinates': 'Adresse, Ort oder Koordinaten',
  'Address or place': 'Adresse oder Ort',
  'Results near the map': 'Ergebnisse in Kartennähe',
  'Results near you or the map': 'Ergebnisse in deiner Nähe oder in Kartennähe',
  'Other regions': 'Andere Regionen',
  Results: 'Ergebnisse',
  Coordinates: 'Koordinaten',
  'Search in another region': 'In einer anderen Region suchen',
  'Number not found': 'Hausnummer nicht gefunden',
  Back: 'Zurück',
  'You are offline. The search needs a connection.':
    'Du bist offline. Die Suche braucht eine Verbindung.',
  'The search is busy. Wait a moment and try again.':
    'Die Suche ist überlastet. Warte kurz und versuche es erneut.',
  'Place the start with the crosshair': 'Setze den Start mit dem Fadenkreuz',
  'Plan a route': 'Route planen',
  'GPX, FIT or TCX': 'GPX, FIT oder TCX',
  Standard: 'Standard',
  Topographic: 'Topografisch',
  Satellite: 'Satellit',
  'Share GPX': 'GPX teilen',
  'Map point': 'Punkt auf der Karte',
  'Suggestions unavailable. Press Enter to search addresses.':
    'Vorschläge nicht verfügbar. Drücke die Eingabetaste, um nach Adressen zu suchen.',
  'No suggestions found. Press Enter to search addresses.':
    'Keine Vorschläge gefunden. Drücke die Eingabetaste, um nach Adressen zu suchen.',
  'The route already has 50 points.': 'Die Route hat bereits 50 Punkte.',
  'Route panel': 'Routenbereich',
  'Map credits': 'Kartennachweise',
  '© OpenStreetMap contributors': '© OpenStreetMap-Mitwirkende',
  Close: 'Schließen',
  'Open near me': 'In meiner Nähe öffnen',
  'Use my location': 'Meinen Standort verwenden',
  'Full screen': 'Vollbild',
  'Location requires HTTPS. Open the secure site or choose a point on the map.':
    'Der Standort erfordert HTTPS. Öffne die sichere Website oder wähle einen Punkt auf der Karte.',
  'This browser does not support location. Choose a point on the map.':
    'Dieser Browser unterstützt keinen Standort. Wähle einen Punkt auf der Karte.',
  'Finding your location…': 'Standort wird ermittelt…',
  'Location permission denied. Allow location in your browser site settings, then try again. You can still plan routes without GPS.':
    'Standortfreigabe verweigert. Erlaube den Standort in den Website-Einstellungen des Browsers und versuche es erneut. Routen kannst du auch ohne GPS planen.',
  'Location timed out. Move to an open area and try again, or choose a point on the map.':
    'Zeitüberschreitung beim Standort. Gehe ins Freie und versuche es erneut oder wähle einen Punkt auf der Karte.',
  'Location unavailable. Check your device location settings or choose a point on the map.':
    'Standort nicht verfügbar. Prüfe die Standorteinstellungen des Geräts oder wähle einen Punkt auf der Karte.',
  Help: 'Hilfe',
  'Terms of use': 'Nutzungsbedingungen',
  'Save route': 'Speichern',
  'Save route (title)': 'Route speichern',
  Export: 'Exportieren',
  Ascent: 'Aufstieg',
  Show: 'Anzeigen',
  'Show ascent': 'Aufstieg anzeigen',
  'No departure': 'Keine Abfahrt',
  'Main roads': 'Hauptstraßen',
  'Avoid unpaved': 'Unbefestigtes meiden',
  'Avoid unpaved roads': 'Unbefestigte Straßen meiden',
  'This route may use unpaved roads.':
    'Diese Route kann über unbefestigte Straßen führen.',
  'This route uses a ferry.': 'Diese Route nutzt eine Fähre.',
  'Take the ferry': 'Fähre nehmen',
  'Allow unpaved roads': 'Unbefestigte Straßen erlauben',
  'Longer than the daylight at this speed.':
    'Bei diesem Tempo länger als das Tageslicht.',
  // Services in Settings (#51), only in a development build.
  Services: 'Dienste',
  Routes: 'Routen',
  Search: 'Suche',
  Failed: 'Fehlgeschlagen',
  Refused: 'Abgelehnt',
  'Route too long': 'Route zu lang',
  'No road near a point': 'Keine Straße in der Nähe eines Punkts',
  'No route between the points': 'Keine Route zwischen den Punkten',
  Limit: 'Limit',
  Offline: 'Offline',
  'Not used': 'Nicht genutzt',
  Fallback: 'Ersatz',
  map: 'Karte',
  relief: 'Relief',
  satellite: 'Satellit',
  'up to 1 per second': 'bis zu 1 pro Sekunde',
  'moderate use': 'maßvolle Nutzung',
  'no limit': 'kein Limit',
  'no published limit': 'kein veröffentlichtes Limit',
  '1 request': '1 Anfrage',
  Minute: 'Minute',
  Hour: 'Stunde',
  'Coordinates for weather and elevation on this page, as Open-Meteo counts them; the app stops just below its free limits.':
    'Koordinaten für Wetter und Höhe auf dieser Seite, wie Open-Meteo sie zählt; die App hält kurz vor dem kostenlosen Limit an.',
  to: 'nach',
  'Name the route to save it.':
    'Gib der Route einen Namen, um sie zu speichern.',
  'Route file': 'Routendatei',
  'File format': 'Dateiformat',
  'For any app or device': 'Für jede App und jedes Gerät',
  'Announces the turns on GPS devices':
    'Kündigt Abbiegungen auf GPS-Geräten an',
  'For Garmin, Wahoo and similar devices':
    'Für Garmin, Wahoo und ähnliche Geräte',
  Send: 'Senden',
  'Recalculated when opened': 'Wird beim Öffnen neu berechnet',
  'Update saved route': 'Aktualisieren',
  'Saved routes': 'Gespeicherte Routen',
  'No saved routes': 'Keine gespeicherten Routen',
  'Save a route to find and open it again here.':
    'Speichere eine Route, um sie hier wiederzufinden und zu öffnen.',
  Open: 'Öffnen',
  'Download GPX': 'GPX herunterladen',
  Delete: 'Löschen',
  'Save backup': 'Sicherung speichern',
  'Import backup': 'Sicherung importieren',
  // The optional account (src/app/account/).
  'My account': 'Mein Konto',
  'Sent to': 'Gesendet an',
  'Edit email': 'E-Mail ändern',
  Next: 'Weiter',
  'Type DELETE to confirm': 'Gib zur Bestätigung LÖSCHEN ein',
  DELETE: 'LÖSCHEN',
  Email: 'E-Mail',
  'Send code': 'Code senden',
  'Wait for the check…': 'Warte auf die Prüfung…',
  'Enter the code we sent to your email':
    'Gib den Code ein, den wir an deine E-Mail-Adresse gesendet haben',
  'Confirm code': 'Code bestätigen',
  'Check the code and type it again.': 'Prüfe den Code und gib ihn erneut ein.',
  'Could not check the code. Check your connection and type it again.':
    'Der Code konnte nicht geprüft werden. Prüfe deine Verbindung und gib ihn erneut ein.',
  'Too many attempts. Try again later.':
    'Zu viele Versuche. Versuche es später erneut.',
  'Too many codes were requested. Try again later.':
    'Zu viele Codes angefordert. Versuche es später erneut.',
  'By signing in you accept the': 'Mit der Anmeldung akzeptierst du die',
  Terms: 'Bedingungen',
  'and the': 'und die',
  'Privacy notice': 'Datenschutzhinweise',
  'Sign in': 'Anmelden',
  'New code': 'Neuer Code',
  'A code was sent to this email less than a minute ago.':
    'Vor weniger als einer Minute wurde ein Code an diese E-Mail-Adresse gesendet.',
  'Code sent.': 'Code gesendet.',
  'Download my account data': 'Meine Kontodaten herunterladen',
  'Keep a copy before deleting': 'Vor dem Löschen eine Kopie behalten',
  'Sign out': 'Abmelden',
  'Routes stay on this device': 'Routen bleiben auf diesem Gerät',
  'Sync now': 'Jetzt synchronisieren',
  'Needs a connection': 'Verbindung nötig',
  'Did not finish. Try again.': 'Nicht abgeschlossen. Versuche es erneut.',
  'Too many requests. Try later.': 'Zu viele Anfragen. Versuche es später.',
  'Sync active in another tab': 'Synchronisierung in einem anderen Tab aktiv',
  'Another tab was syncing': 'Ein anderer Tab hat synchronisiert',
  'Some changes not synced': 'Einige Änderungen nicht synchronisiert',
  'Account space': 'Kontospeicher',
  'Not known yet': 'Noch nicht bekannt',
  'Delete account': 'Konto löschen',
  'Delete account?': 'Konto löschen?',
  'Deletion is permanent. Before you continue, check what changes.':
    'Das Löschen ist endgültig. Prüfe vor dem Fortfahren, was sich ändert.',
  'On the account': 'Im Konto',
  'The account and its synced routes and favorites will be deleted.':
    'Das Konto und seine synchronisierten Routen und Favoriten werden gelöscht.',
  'On this device': 'Auf diesem Gerät',
  'The copies already saved in this browser stay.':
    'Die in diesem Browser bereits gespeicherten Kopien bleiben erhalten.',
  "Ask for a one-time code to confirm that you have access to the account's email.":
    'Fordere einen Einmalcode an, um zu bestätigen, dass du Zugriff auf die E-Mail-Adresse des Kontos hast.',
  'Account email': 'E-Mail des Kontos',
  '6-digit code': '6-stelliger Code',
  'Send a new code': 'Neuen Code senden',
  'Checking the code…': 'Code wird geprüft…',
  'Deletion is permanent. It erases the account and its synced routes and favorites.':
    'Das Löschen ist endgültig. Es entfernt das Konto und seine synchronisierten Routen und Favoriten.',
  'The confirmation expired. Ask for a new code.':
    'Die Bestätigung ist abgelaufen. Fordere einen neuen Code an.',
  'Account deleted': 'Konto gelöscht',
  'Your session has ended. The routes and favorites already in this browser are still in Saved.':
    'Deine Sitzung ist beendet. Die Routen und Favoriten in diesem Browser findest du weiterhin unter Gespeichert.',
  'Go to Saved': 'Zu Gespeichert',
  Privacy: 'Datenschutz',
  'Could not confirm whether the account was deleted.':
    'Es ließ sich nicht bestätigen, ob das Konto gelöscht wurde.',
  'Syncing…': 'Wird synchronisiert…',
  '1 item could not be read here and is in the file as stored.':
    '1 Eintrag konnte hier nicht gelesen werden und steht so in der Datei, wie er gespeichert war.',
  '1 item only on this device': '1 Eintrag nur auf diesem Gerät',
  'To keep a copy, go to Settings and tap Save backup.':
    'Um eine Kopie zu behalten, öffne die Einstellungen und tippe auf Sicherung speichern.',
  'Over the size limit for a route': 'Über der Größengrenze für eine Route',
  'Over the size limit for a place': 'Über der Größengrenze für einen Ort',
  'No room on the account': 'Kein Platz im Konto',
  'The server has no room for now': 'Der Server hat gerade keinen Platz',
  'The account has reached its item limit':
    'Das Konto hat die Höchstzahl an Einträgen erreicht',
  'Not everything synced': 'Nicht alles synchronisiert',
  'The account has an earlier version.': 'Das Konto hat eine frühere Version.',
  'This route is only on this device.': 'Diese Route ist nur auf diesem Gerät.',
  'Could not confirm whether the account has a copy of this route.':
    'Es ließ sich nicht bestätigen, ob das Konto eine Kopie dieser Route hat.',
  'No room to sync the changes':
    'Kein Platz, um die Änderungen zu synchronisieren',
  'Not synced yet': 'Noch nicht synchronisiert',
  '1 route only on this device': '1 Route nur auf diesem Gerät',
  '1 place only on this device': '1 Ort nur auf diesem Gerät',
  '1 route on the account could not be read':
    '1 Route im Konto konnte nicht gelesen werden',
  '1 place on the account could not be read':
    '1 Ort im Konto konnte nicht gelesen werden',
  '1 item on the account could not be read':
    '1 Eintrag im Konto konnte nicht gelesen werden',
  "We'll try again when you reopen the app.":
    'Beim nächsten Öffnen der App versuchen wir es erneut.',
  'See routes': 'Routen ansehen',
  'See places': 'Orte ansehen',
  'See items': 'Einträge ansehen',
  Hide: 'Ausblenden',
  'The account refused it': 'Vom Konto abgelehnt',
  'Sending code…': 'Code wird gesendet…',
  'Signing in…': 'Anmeldung läuft…',
  'Exporting…': 'Export läuft…',
  'Deleting the account…': 'Konto wird gelöscht…',
  'Enter a valid email address.': 'Gib eine gültige E-Mail-Adresse ein.',
  'Enter the 6-digit code.': 'Gib den 6-stelligen Code ein.',
  'Your session ended. Sign in again.':
    'Deine Sitzung ist abgelaufen. Melde dich erneut an.',
  'Signed out. Your routes stay on this device.':
    'Abgemeldet. Deine Routen bleiben auf diesem Gerät.',
  'Wrong code. Check it and try again.':
    'Falscher Code. Prüfe ihn und versuche es erneut.',
  'This code has expired. Ask for a new one.':
    'Dieser Code ist abgelaufen. Fordere einen neuen an.',
  'Too many tries. Ask for a new code.':
    'Zu viele Versuche. Fordere einen neuen Code an.',
  'The check did not pass. Try again.':
    'Die Prüfung ist fehlgeschlagen. Versuche es erneut.',
  'The code could not be sent. Try again later.':
    'Der Code konnte nicht gesendet werden. Versuche es später erneut.',
  'Something went wrong. Try again.':
    'Etwas ist schiefgelaufen. Versuche es erneut.',
  'Saved route opened.': 'Gespeicherte Route geöffnet.',
  'Saved route deleted.': 'Gespeicherte Route gelöscht.',
  'Could not access saved routes.':
    'Kein Zugriff auf die gespeicherten Routen.',
  'Local route storage is unavailable in this browser.':
    'Der lokale Routenspeicher ist in diesem Browser nicht verfügbar.',
  'Route saved on this device.': 'Route auf diesem Gerät gespeichert.',
  'Could not save locally. Download the GPX to keep it.':
    'Lokal speichern nicht möglich. Lade die GPX-Datei herunter, um die Route zu behalten.',
  'Choose a backup smaller than 50 MB.': 'Wähle eine Sicherung unter 50 MB.',
  'Could not import this route backup.':
    'Diese Routensicherung konnte nicht importiert werden.',
  'Route name': 'Name der Route',
  'Average speed': 'Durchschnittstempo',
  General: 'Allgemein',
  'Move points': 'Punkte verschieben',
  Magnifier: 'Lupe',
  Crosshair: 'Fadenkreuz',
  Cancel: 'Abbrechen',
  'Drag or use the arrow keys to reorder':
    'Zum Umordnen ziehen oder die Pfeiltasten verwenden',
  Confirm: 'Bestätigen',
  Outbound: 'Hinweg',
  Return: 'Rückweg',
  Kilometers: 'Kilometer',
  Miles: 'Meilen',
  'Calculate route': 'Route berechnen',
  Undo: 'Rückgängig',
  'Change undone.': 'Änderung rückgängig gemacht.',
  Redo: 'Wiederholen',
  'More map tools': 'Weitere Kartenwerkzeuge',
  'Change redone.': 'Änderung wiederholt.',
  'Set on map': 'Auf der Karte setzen',
  'Set your start.': 'Setze deinen Start.',
  'Set your destination.': 'Setze dein Ziel.',
  'Enter a place, or paste coordinates.':
    'Gib einen Ort ein oder füge Koordinaten ein.',
  'Enter a place or valid coordinates.':
    'Gib einen Ort oder gültige Koordinaten ein.',
  'Round trip added. Check stops on divided roads.':
    'Rückweg hinzugefügt. Prüfe die Zwischenstopps auf Straßen mit getrennten Fahrbahnen.',
  'Link not copied. Copy it from your address bar.':
    'Link nicht kopiert. Kopiere ihn aus der Adressleiste.',
  'Return to start': 'Zurück zum Start',
  'Unnamed road': 'Straße ohne Namen',
  'Zoom in': 'Vergrößern',
  'Zoom out': 'Verkleinern',
  'Plan your route': 'Plane deine Route',
  Points: 'Punkte',
  'Add stop': 'Stopp hinzufügen',
  Reverse: 'Umkehren',
  'Starting point': 'Startpunkt',
  'Choose on map': 'Auf der Karte wählen',
  'My location': 'Mein Standort',
  'Add a stop': 'Zwischenstopp einfügen',
  'Drag to add a stop': 'Ziehen, um einen Zwischenstopp einzufügen',
  'Add a stop here': 'Hier Zwischenstopp einfügen',
  'Remove start': 'Start entfernen',
  'Remove stop': 'Stopp entfernen',
  'Remove destination': 'Ziel entfernen',
  'Move point': 'Punkt verschieben',
  'Drag here to remove': 'Zum Entfernen hierher ziehen',
  'Release to remove': 'Zum Entfernen loslassen',
  'Prefer main roads': 'Hauptstraßen bevorzugen',
  Settings: 'Einstellungen',
  // The main navigation's areas (src/app/AppNav.tsx).
  Main: 'Hauptnavigation',
  Plan: 'Planen',
  Saved: 'Gespeichert',
  More: 'Mehr',
  'Loading…': 'Wird geladen…',
  // Opening a saved route over unsaved work (src/app/SavedArea.tsx).
  'Open another route?': 'Andere Route öffnen?',
  'The route you are editing is not saved. Opening this one replaces it; Undo brings it back.':
    'Die Route, die du bearbeitest, ist nicht gespeichert. Die neue Route ersetzt sie; mit Rückgängig holst du sie zurück.',
  'Open route': 'Route öffnen',
  Units: 'Einheiten',
  'Map and points': 'Karte und Punkte',
  'Fit route': 'Ganze Route zeigen',
  'Set your start and destination.': 'Setze Start und Ziel.',
  'Updating…': 'Wird aktualisiert…',
  'Calculating…': 'Berechnung läuft…',
  'Still waiting for the server…': 'Warten auf den Server…',
  'Calculation cancelled.': 'Berechnung abgebrochen.',
  'Route ready.': 'Route bereit.',
  'Searching…': 'Suche läuft…',
  'Reading file…': 'Datei wird gelesen…',
  'Choose a place.': 'Wähle einen Ort.',
  'GPX download started.': 'GPX-Download gestartet.',
  'Download TCX with turns': 'TCX mit Abbiegungen herunterladen',
  'Share TCX with turns': 'TCX mit Abbiegungen teilen',
  'TCX download started.': 'TCX-Download gestartet.',
  'Download FIT with turns': 'FIT mit Abbiegungen herunterladen',
  'Share FIT with turns': 'FIT mit Abbiegungen teilen',
  'FIT download started.': 'FIT-Download gestartet.',
  'Download started, without elevation.':
    'Download gestartet, ohne Höhendaten.',
  'Not exported: the route changed meanwhile. Export it again.':
    'Nicht exportiert: Die Route hat sich inzwischen geändert. Exportiere sie erneut.',
  'Without elevation: open Elevation to include it.':
    'Ohne Höhendaten: Öffne Höhe, um sie aufzunehmen.',
  'Course exported without turns: directions are not available now.':
    'Strecke ohne Abbiegungen exportiert: Anweisungen sind gerade nicht verfügbar.',
  'Link copied.': 'Link kopiert.',
  'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.':
    'Link kopiert. Beim Öffnen wird die Route neu berechnet und kann vom importierten Track abweichen; teile die GPX-Datei für den genauen Track.',
  '1 point far from the track was not imported.':
    '1 Punkt weit abseits des Tracks wurde nicht importiert.',
  '1 point past the 50-point limit was not imported.':
    '1 Punkt über dem Limit von 50 Punkten wurde nicht importiert.',
  'Track aligned to the roads.': 'Track an die Straßen angepasst.',
  'Keep the recorded track': 'Aufgezeichneten Track behalten',
  'Recorded track restored.': 'Aufgezeichneter Track wiederhergestellt.',
  'This route cannot be followed exactly in 1 place:':
    'Dieser Route kann man an 1 Stelle nicht genau folgen:',
  'The route could not be calculated along the imported track now. The imported track is kept.':
    'Die Route konnte gerade nicht entlang des importierten Tracks berechnet werden. Der importierte Track bleibt erhalten.',
  'Route calculated along the imported track.':
    'Route entlang des importierten Tracks berechnet.',
  'Route imported. Edits recalculate only the changed sections.':
    'Route importiert. Beim Bearbeiten werden nur die geänderten Abschnitte neu berechnet.',
  'Finding directions…': 'Anweisungen werden gesucht…',
  'Directions not added: the road has changed. Calculate route to update it.':
    'Anweisungen nicht ergänzt: Die Straße hat sich geändert. Berechne die Route, um sie zu aktualisieren.',
  'Directions unavailable for this track.':
    'Anweisungen für diesen Track nicht verfügbar.',
  'Directions unavailable. Try again later.':
    'Anweisungen nicht verfügbar. Versuche es später erneut.',
  'Highlighted roads are local sections to review.':
    'Hervorgehoben sind Abschnitte auf kleinen Straßen, die du prüfen solltest.',
  'Import GPX, FIT or TCX': 'GPX, FIT oder TCX importieren',
  'Route points': 'Routenpunkte',
  'Round trip': 'Hin und zurück',
  'Trip options': 'Fahrtoptionen',
  'More actions': 'Weitere Aktionen',
  'Route summary': 'Zusammenfassung der Route',
  'Route details': 'Routendetails',
  "What's new": 'Neuigkeiten',
  Import: 'Importieren',
  'Copy route link': 'Link zur Route kopieren',
  'Copy link': 'Link kopieren',
  'My road trip': 'Meine Tour',
  'Interactive map': 'Interaktive Karte',
  'This route link is invalid. Start a new route below.':
    'Dieser Routenlink ist ungültig. Beginne unten eine neue Route.',
  'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).':
    'Ungültige Koordinaten. Verwende Breite, Länge (zum Beispiel: -22.90, -43.18).',
  'Could not calculate the route right now. Check the points or try again.':
    'Die Route konnte gerade nicht berechnet werden. Prüfe die Punkte oder versuche es erneut.',
  'The server did not answer correctly.':
    'Der Server hat nicht richtig geantwortet.',
  'Routing server unavailable. Please try again.':
    'Routing-Server nicht verfügbar. Versuche es erneut.',
  'A round trip would exceed the 50-point limit.':
    'Mit dem Rückweg hätte die Route mehr als 50 Punkte.',
  'No address found. Try a nearby street, city, or coordinates.':
    'Keine Adresse gefunden. Versuche es mit einer Straße in der Nähe, einer Stadt oder Koordinaten.',
  'Search returned invalid coordinates.':
    'Die Suche hat ungültige Koordinaten geliefert.',
  'Address search unavailable. Try again later or paste coordinates.':
    'Adresssuche nicht verfügbar. Versuche es später erneut oder füge Koordinaten ein.',
  'Choose a GPX smaller than 10 MB.': 'Wähle eine GPX-Datei unter 10 MB.',
  'Choose a file smaller than 10 MB.': 'Wähle eine Datei unter 10 MB.',
  'This file is not a valid GPX, TCX or FIT file.':
    'Diese Datei ist keine gültige GPX-, TCX- oder FIT-Datei.',
  'No track or route geometry found in this TCX.':
    'In dieser TCX-Datei wurde kein Track und keine Route gefunden.',
  'No track or route geometry found in this FIT.':
    'In dieser FIT-Datei wurde kein Track und keine Route gefunden.',
  'The TCX contains invalid coordinates.':
    'Die TCX-Datei enthält ungültige Koordinaten.',
  'This ZIP has no GPX, TCX or FIT file.':
    'Diese ZIP-Datei enthält keine GPX-, TCX- oder FIT-Datei.',
  'This file is not a valid FIT.': 'Diese Datei ist keine gültige FIT-Datei.',
  'This FIT file is truncated.': 'Diese FIT-Datei ist unvollständig.',
  'This FIT file is damaged (checksum mismatch).':
    'Diese FIT-Datei ist beschädigt (falsche Prüfsumme).',
  'This file has too many track points.':
    'Diese Datei hat zu viele Trackpunkte.',
  'Invalid route link. Your current route has been kept.':
    'Ungültiger Routenlink. Deine aktuelle Route bleibt erhalten.',
  'This file is not a valid GPX.': 'Diese Datei ist keine gültige GPX-Datei.',
  'No track or route geometry found in this GPX.':
    'In dieser GPX-Datei wurde kein Track und keine Route gefunden.',
  'GPX point without coordinates.': 'GPX-Punkt ohne Koordinaten.',
  'The GPX contains invalid coordinates.':
    'Die GPX-Datei enthält ungültige Koordinaten.',
  'OSRM returned an invalid route.': 'OSRM hat eine ungültige Route geliefert.',
  'Valhalla returned an invalid route.':
    'Valhalla hat eine ungültige Route geliefert.',
  'No driving route connects these points.':
    'Keine Straßenroute verbindet diese Punkte.',
  'Use an HTTP(S) server URL without credentials, query or hash.':
    'Verwende eine HTTP(S)-Serveradresse ohne Zugangsdaten, Parameter oder Hash.',
  'Use HTTPS for a server accessed from this site.':
    'Verwende HTTPS für einen Server, der von dieser Website aus erreicht wird.',
  'This route link is invalid or too large.':
    'Dieser Routenlink ist ungültig oder zu groß.',
  'This route link contains invalid points or options.':
    'Dieser Routenlink enthält ungültige Punkte oder Optionen.',
  'No valid route geometry to export.': 'Keine gültige Route zum Exportieren.',
  'Name your route before saving.':
    'Gib deiner Route vor dem Speichern einen Namen.',
  'Valhalla could not find a route.': 'Valhalla konnte keine Route finden.',
  'The search server returned an invalid response.':
    'Der Suchserver hat eine ungültige Antwort geliefert.',
  'Distance and average speed must be valid positive numbers.':
    'Distanz und Durchschnittstempo müssen gültige positive Zahlen sein.',
  'Imported route': 'Importierte Route',
  Depart: 'Losfahren',
  Arrive: 'Ankommen',
  'U-turn': 'Wenden',
  'Sharp right': 'Scharf rechts abbiegen',
  'Turn right': 'Rechts abbiegen',
  'Slight right': 'Leicht rechts abbiegen',
  Straight: 'Geradeaus',
  Left: 'Links',
  Right: 'Rechts',
  'Slight left': 'Leicht links abbiegen',
  'Turn left': 'Links abbiegen',
  'Sharp left': 'Scharf links abbiegen',
  Continue: 'Weiterfahren',
  Roundabout: 'Kreisverkehr',
  'Leave roundabout': 'Kreisverkehr verlassen',
  Ramp: 'Auffahrt',
  'Ramp left': 'Auffahrt links',
  'Ramp right': 'Auffahrt rechts',
  Exit: 'Ausfahrt',
  'Exit left': 'Ausfahrt links',
  'Exit right': 'Ausfahrt rechts',
  'Keep left': 'Links halten',
  'Keep right': 'Rechts halten',
  'Keep straight': 'Geradeaus weiterfahren',
  Merge: 'Einfädeln',
  'Merge left': 'Links einfädeln',
  'Merge right': 'Rechts einfädeln',
  'Lock editing': 'Bearbeitung sperren',
  'Unlock editing': 'Bearbeitung entsperren',
  'Route locked. Map, export and sharing still work.':
    'Route gesperrt. Karte, Export und Teilen funktionieren weiter.',
  'Route locked. Unlock editing to change it.':
    'Route gesperrt. Entsperre die Bearbeitung, um sie zu ändern.',
  'Editing unlocked.': 'Bearbeitung entsperrt.',
  Daylight: 'Tageslicht',
  'Route coloring': 'Routenfarbe',
  Elevation: 'Höhe',
  'No significant climbs on this route.':
    'Keine nennenswerten Anstiege auf dieser Route.',
  max: 'max.',
  Hardest: 'Am schwersten',
  'Check: tunnel or bridge?': 'Prüfen: Tunnel oder Brücke?',
  'Loading elevation…': 'Höhe wird geladen…',
  'Grade loaded.': 'Steigung geladen.',
  'Surface loaded.': 'Belag geladen.',
  'Crossings loaded.': 'Querungen geladen.',
  'Shoulder loaded.': 'Seitenstreifen geladen.',
  'Attention loaded.': 'Achtung geladen.',
  'Elevation unavailable.': 'Höhe nicht verfügbar.',
  'Elevation unavailable. Try again.':
    'Höhe nicht verfügbar. Versuche es erneut.',
  'Elevation service returned an invalid response.':
    'Der Höhendienst hat eine ungültige Antwort geliefert.',
  'No elevation data for this route.': 'Keine Höhendaten für diese Route.',
  'Elevation estimated from terrain.': 'Höhe aus dem Gelände geschätzt.',
  'Recorded in the imported file.': 'In der importierten Datei aufgezeichnet.',
  'Elevation here': 'Höhe hier',
  Surface: 'Belag',
  'Valhalla returned an invalid response.':
    'Valhalla hat eine ungültige Antwort geliefert.',
  'Loading surface…': 'Belag wird geladen…',
  'Surface unavailable.': 'Belag nicht verfügbar.',
  'Road data usage limit reached. Try again later.':
    'Nutzungslimit für Straßendaten erreicht. Versuche es später erneut.',
  Paved: 'Befestigt',
  Unpaved: 'Unbefestigt',
  Unknown: 'Unbekannt',
  'No elevation data here.': 'Hier gibt es keine Höhendaten.',
  'Elevation data: Copernicus DEM GLO-90 via Open-Meteo':
    'Höhendaten: Copernicus DEM GLO-90 über Open-Meteo',
  'Route marks': 'Routenmarkierungen',
  'Direction arrows': 'Richtungspfeile',
  'Weather on the map': 'Wetter auf der Karte',
  Grade: 'Steigung',
  'Steep descent (8%+)': 'Steiles Gefälle (8%+)',
  'Descent (3–8%)': 'Gefälle (3–8%)',
  'Flat (under 3%)': 'Flach (unter 3%)',
  'Climb (3–8%)': 'Anstieg (3–8%)',
  'Steep climb (8%+)': 'Steiler Anstieg (8%+)',
  None: 'Keine',
  Day: 'Tag',
  Twilight: 'Dämmerung',
  Dark: 'Dunkel',
  'Choose a departure date': 'Wähle ein Abfahrtsdatum',
  'Simulate route': 'Route simulieren',
  Simulate: 'Simulieren',
  'See how the route will go, without using your location.':
    'Sieh dir an, wie die Route verläuft, ohne deinen Standort zu nutzen.',
  Play: 'Abspielen',
  Pause: 'Pause',
  'Playback speed': 'Abspielgeschwindigkeit',
  'Position along the route': 'Position auf der Route',
  'Very high UV': 'UV sehr hoch',
  'Extreme UV': 'UV extrem',
  Departure: 'Abfahrt',
  Sunrise: 'Sonnenaufgang',
  Sunset: 'Sonnenuntergang',
  Distance: 'Distanz',
  Time: 'Zeit',
  Arrival: 'Ankunft',
  Start: 'Start',
  Destination: 'Ziel',
  Via: 'Über',
  // Recorded activities (#156).
  'Recorded activity': 'Aufgezeichnete Aktivität',
  // Share image (#45).
  'Route image': 'Bild der Route',
  'For messages and social media': 'Für Nachrichten und soziale Medien',
  'Share image': 'Bild teilen',
  'Preview of the image': 'Vorschau des Bilds',
  Format: 'Format',
  'Day and departure': 'Tag und Abfahrt',
  'The departure and the expected arrival':
    'Die Abfahrt und die voraussichtliche Ankunft',
  'Start and destination': 'Start und Ziel',
  'Start and end': 'Start und Ende',
  'The meeting point and where the route ends':
    'Der Treffpunkt und wo die Route endet',
  'Hide them to keep 500 m around each private':
    'Ausblenden hält 500 m um beide privat',
  'Weather on the way': 'Wetter unterwegs',
  'The forecast Weather shows for this departure':
    'Die Vorhersage, die Wetter für diese Abfahrt zeigt',
  'Open Weather with a departure to include it':
    'Öffne Wetter mit einer Abfahrt, um es aufzunehmen',
  Climbs: 'Anstiege',
  'Time in each speed band and the top speed':
    'Zeit in jedem Tempobereich und die Höchstgeschwindigkeit',
  'Health data: average, highest and time in each band':
    'Gesundheitsdaten: Durchschnitt, Höchstwert und Zeit in jedem Bereich',
  'Average and time in each band': 'Durchschnitt und Zeit in jedem Bereich',
  'From the elevation profile': 'Aus dem Höhenprofil',
  'This route has no climbs to show':
    'Diese Route hat keine Anstiege zum Anzeigen',
  'Open Elevation to include them': 'Öffne Höhe, um sie aufzunehmen',
  'Message sent with it': 'Nachricht, die mitgesendet wird',
  'This route is too large for the page address. Reloading the page may lose your changes.':
    'Diese Route ist zu groß für die Adresse der Seite. Beim Neuladen können deine Änderungen verloren gehen.',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route or export a file.':
    'Diese Route ist zu groß für die Adresse der Seite. Beim Neuladen können deine Änderungen verloren gehen: Speichere die Route oder exportiere eine Datei.',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route.':
    'Diese Route ist zu groß für die Adresse der Seite. Beim Neuladen können deine Änderungen verloren gehen: Speichere die Route.',
  'This route is too large for the page address. Reloading the page may lose your changes: export a file.':
    'Diese Route ist zu groß für die Adresse der Seite. Beim Neuladen können deine Änderungen verloren gehen: Exportiere eine Datei.',
  'Reloading may lose this route':
    'Beim Neuladen kann diese Route verloren gehen',
  'This route is too long for a link. Share the file instead.':
    'Diese Route ist zu lang für einen Link. Teile stattdessen die Datei.',
  'Link not copied: route too long. Share the file instead.':
    'Link nicht kopiert: Route zu lang. Teile stattdessen die Datei.',
  'Dismiss notification': 'Hinweis schließen',
  'The link opens the route with its start and destination.':
    'Der Link öffnet die Route mit ihrem Start und Ziel.',
  'With its start and destination hidden, the route is too short to draw.':
    'Ohne Start und Ziel ist die Route zu kurz zum Zeichnen.',
  'The image is made on this device. Only the map tiles of its view are loaded; nothing else is sent.':
    'Das Bild entsteht auf diesem Gerät. Es werden nur die Kartenkacheln seines Ausschnitts geladen; sonst wird nichts gesendet.',
  Share: 'Teilen',
  Download: 'Herunterladen',
  'Expected arrival': 'Voraussichtliche Ankunft',
  'On the way': 'Unterwegs',
  Invitation: 'Einladung',
  'no rain expected': 'kein Regen erwartet',
  'Avg. heart rate': 'Ø Herzfrequenz',
  'Avg. power': 'Ø Leistung',
  'Avg. cadence': 'Ø Trittfrequenz',
  'Avg. temperature': 'Ø Temperatur',
  'time in each band': 'Zeit in jedem Bereich',
  'Making the image…': 'Bild wird erstellt…',
  'The image could not be made.': 'Das Bild konnte nicht erstellt werden.',
  'Image download started.': 'Download des Bilds gestartet.',
  'Image download started. Its map is missing or incomplete.':
    'Download des Bilds gestartet. Die Karte fehlt oder ist unvollständig.',
  'Image shared. Its map is missing or incomplete.':
    'Bild geteilt. Die Karte fehlt oder ist unvollständig.',
  'Moving time': 'Fahrzeit',
  'Heart rate': 'Herzfrequenz',
  Cadence: 'Trittfrequenz',
  Power: 'Leistung',
  Temperature: 'Temperatur',
  Climb: 'Anstieg',
  'Values shown': 'Angezeigte Werte',
  HR: 'HF',
  'L/R': 'L/R',
  'Grd.': 'Stg.',
  'Power balance': 'Leistungsbalance',
  'Spd.': 'Tempo',
  'Cad.': 'TF',
  'Pwr.': 'Leist.',
  'Alt.': 'Höhe',
  Clock: 'Uhr',
  'Time of day': 'Uhrzeit',
  Altitude: 'Höhe',
  'Highest point': 'Höchster Punkt',
  'Max. speed': 'Max. Tempo',
  'Max. HR': 'Max. HF',
  'Max. cadence': 'Max. Trittfrequenz',
  'Max. power': 'Max. Leistung',
  Speed: 'Tempo',
  Charts: 'Diagramme',
  'Not recorded in this activity': 'In dieser Aktivität nicht aufgezeichnet',
  'Too little variation to color': 'Zu wenig Unterschied zum Einfärben',
  'Use as route': 'Als Route verwenden',
  'Close activity': 'Aktivität schließen',
  'Play activity': 'Aktivität abspielen',
  'Times and sensor values are read on this device only and are not saved.':
    'Zeiten und Sensorwerte werden nur auf diesem Gerät gelesen und nicht gespeichert.',
  'Activity opened. Its times and values stay on this device.':
    'Aktivität geöffnet. Ihre Zeiten und Werte bleiben auf diesem Gerät.',
  'Activity closed. The planned route is as you left it.':
    'Aktivität geschlossen. Die geplante Route ist unverändert.',
  // Print route (#25).
  'Print route': 'Route drucken',
  Booklet: 'Heft',
  Pocket: 'Taschenformat',
  Map: 'Karte',
  Gray: 'Grau',
  Line: 'Linien',
  Color: 'Farbe',
  'Turn by turn': 'Schritt für Schritt',
  'Directions are not available for this route':
    'Für diese Route sind keine Anweisungen verfügbar',
  'Loads the directions, as the Itinerary does':
    'Lädt die Anweisungen wie der Tab Anweisungen',
  'Drawing the maps…': 'Karten werden gezeichnet…',
  'Loading directions…': 'Anweisungen werden geladen…',
  'PDF made without turns: directions are not available now.':
    'PDF ohne Abbiegungen erstellt: Anweisungen sind gerade nicht verfügbar.',
  '1 sheet, 8 pages': '1 Blatt, 8 Seiten',
  descent: 'Abstieg',
  'Elevation profile': 'Höhenprofil',
  Point: 'Punkt',
  Passage: 'Durchfahrt',
  Roads: 'Straßen',
  'Times at the average speed of': 'Zeiten bei durchschnittlich',
  'no stops': 'ohne Stopps',
  Instruction: 'Anweisung',
  'The directions follow traffic rules.':
    'Die Anweisungen folgen den Verkehrsregeln.',
  'The forecast changes: check it again before leaving.':
    'Die Vorhersage ändert sich: Prüfe sie vor der Abfahrt noch einmal.',
  Notes: 'Notizen',
  Printed: 'Gedruckt am',
  'Making the PDF…': 'PDF wird erstellt…',
  // Crossings (#39).
  Crossings: 'Querungen',
  Bridge: 'Brücke',
  Tunnel: 'Tunnel',
  Ferry: 'Fähre',
  Toll: 'Maut',
  Gate: 'Tor',
  Border: 'Grenze',
  bridge: 'Brücke',
  bridges: 'Brücken',
  tunnel: 'Tunnel',
  tunnels: 'Tunnel',
  ferry: 'Fähre',
  ferries: 'Fähren',
  toll: 'Mautstelle',
  tolls: 'Mautstellen',
  gate: 'Tor',
  gates: 'Tore',
  border: 'Grenze',
  borders: 'Grenzen',
  'Loading crossings…': 'Querungen werden geladen…',
  'Crossings unavailable.': 'Querungen nicht verfügbar.',
  'No connection. The crossings will load when the connection returns.':
    'Keine Verbindung. Die Querungen werden geladen, sobald die Verbindung wieder da ist.',
  'No crossing mapped on this route.':
    'Auf dieser Route ist keine Querung eingetragen.',
  Attention: 'Achtung',
  'Steep grade (8%+)': 'Steiler Abschnitt (8%+)',
  'No surface data': 'Keine Belagsdaten',
  'Grades not checked: elevation unavailable.':
    'Steigungen nicht geprüft: Höhe nicht verfügbar.',
  'Steep grades, unpaved roads and the dark':
    'Steile Abschnitte, unbefestigte Straßen und Dunkelheit',
  'No steep, unpaved or dark stretch on this route.':
    'Kein steiler, unbefestigter oder dunkler Abschnitt auf dieser Route.',
  'No steep or unpaved stretch on this route.':
    'Kein steiler oder unbefestigter Abschnitt auf dieser Route.',
  Shoulder: 'Seitenstreifen',
  'With shoulder': 'Mit Seitenstreifen',
  'Not mapped': 'Nicht eingetragen',
  'No shoulder mapped on this route.':
    'Auf dieser Route ist kein Seitenstreifen eingetragen.',
  'Loading shoulders…': 'Seitenstreifen werden geladen…',
  'Shoulders unavailable.': 'Seitenstreifen nicht verfügbar.',
  'Shoulders are not available for a route this long.':
    'Seitenstreifen sind für eine so lange Route nicht verfügbar.',
  'Surface is not available for a route this long.':
    'Der Belag ist für eine so lange Route nicht verfügbar.',
  'Crossings are not available for a route this long.':
    'Querungen sind für eine so lange Route nicht verfügbar.',
  'No connection. The shoulders will load when the connection returns.':
    'Keine Verbindung. Die Seitenstreifen werden geladen, sobald die Verbindung wieder da ist.',
  'A booklet or pocket book, as a PDF': 'Heft oder Taschenformat, als PDF',
  'Open Elevation to include it': 'Öffne Höhe, um sie aufzunehmen',
  'Scan to open the route': 'Scannen, um die Route zu öffnen',
  sunset: 'Sonnenuntergang',
  'from North': 'aus Nord',
  'from North-east': 'aus Nordost',
  'from East': 'aus Ost',
  'from South-east': 'aus Südost',
  'from South': 'aus Süd',
  'from South-west': 'aus Südwest',
  'from West': 'aus West',
  'from North-west': 'aus Nordwest',
  'Both sides, folded in half.': 'Beidseitig, in der Mitte gefaltet.',
  'Front only: fold, cut the middle, fold into a book.':
    'Nur Vorderseite: falten, die Mitte einschneiden, zum Büchlein falten.',
  'Arrows: where the wind blows, thicker when stronger.':
    'Pfeile: wohin der Wind weht, dicker bei stärkerem Wind.',
  'The PDF could not be made.': 'Das PDF konnte nicht erstellt werden.',
  'PDF download started.': 'PDF-Download gestartet.',
  'PDF download started. A map in it is missing or incomplete.':
    'PDF-Download gestartet. Eine Karte darin fehlt oder ist unvollständig.',
  'PDF shared. A map in it is missing or incomplete.':
    'PDF geteilt. Eine Karte darin fehlt oder ist unvollständig.',
  'more cards: print as Booklet': 'weitere Karten: als Heft drucken',
  'more steps: print as Booklet': 'weitere Schritte: als Heft drucken',
  'more stretches: print as Booklet': 'weitere Abschnitte: als Heft drucken',
  Stretch: 'Abschnitt',
  'Grades and surface not loaded.': 'Steigungen und Belag nicht geladen.',
  'Grades not loaded.': 'Steigungen nicht geladen.',
  'Surface not loaded.': 'Belag nicht geladen.',
  'Tap Attention in the panel to include it':
    'Tippe im Routenbereich auf Achtung, um die Abschnitte aufzunehmen',
  'Surface, crossings and shoulders are printed once loaded on the map.':
    'Belag, Querungen und Seitenstreifen werden gedruckt, sobald sie auf der Karte geladen sind.',
  Experimental: 'Experimentell',
};
const patterns: Words['patterns'] = [
  [/^Edit favorite: (.+)$/, (name) => `Favorit bearbeiten: ${name}`],
  [/^Delete favorite: (.+)$/, (name) => `Favorit löschen: ${name}`],
  // The favorites an Undo brings back, and those it could not.
  [
    /^(?:Favorite|(\d+) favorites) deleted\.( Another could not be deleted\.)?$/,
    (n, failed) =>
      `${n ? `${n} Favoriten` : 'Favorit'} gelöscht.${failed ? ' Ein weiterer konnte nicht gelöscht werden.' : ''}`,
  ],
  [
    /^(?=.)(?:(\d+) favorites? restored\.)?(?: ?Could not restore, name in use: (.+?)\.)?(?: ?Could not restore, storage failed: (.+)\.)?$/,
    (n, taken, failed) =>
      [
        n && `${n} ${n === '1' ? 'Favorit' : 'Favoriten'} wiederhergestellt.`,
        taken && `Nicht wiederhergestellt, Name bereits vergeben: ${taken}.`,
        failed && `Nicht wiederhergestellt, Speicherfehler: ${failed}.`,
      ]
        .filter(Boolean)
        .join(' '),
  ],
  [
    /^Imported (1 route|\d+ routes)(?: and (1 favorite|\d+ favorites))?\. Existing names were kept\.( Newer changes on your account, deletions included, prevail\.)?$/,
    (routes, favorites, account) => {
      const n = (text: string) => text.split(' ')[0];
      const r = `${n(routes)} ${n(routes) === '1' ? 'Route' : 'Routen'}`;
      const f =
        favorites &&
        ` und ${n(favorites)} ${n(favorites) === '1' ? 'Favorit' : 'Favoriten'}`;
      const a = account
        ? ' Neuere Änderungen im Konto, auch Löschungen, haben Vorrang.'
        : '';
      return `${r}${f ?? ''} importiert. Vorhandene Namen wurden beibehalten.${a}`;
    },
  ],
  [/^Stop (\d+)$/, (n) => `Zwischenstopp ${n}`],
  // The share image's weather line (#45).
  [/^rain possible around (.+)$/, (time) => `gegen ${time} Regen möglich`],
  // The wind's strength and relation to the route (`windText`).
  [
    /^(Light|Moderate|Strong|Very strong)(?: to (moderate|strong|very strong))? (headwind|tailwind|crosswind|wind)(, direction unavailable)?$/,
    (low, high, wind, unavailable) => {
      const strength: Record<string, string> = {
        light: 'leichter',
        moderate: 'mäßiger',
        strong: 'starker',
        'very strong': 'sehr starker',
      };
      const kind: Record<string, string> = {
        headwind: 'Gegenwind',
        tailwind: 'Rückenwind',
        crosswind: 'Seitenwind',
        wind: 'Wind',
      };
      const from = strength[low.toLowerCase()];
      const how = high ? `${from} bis ${strength[high]}` : from;
      return `${how.charAt(0).toUpperCase()}${how.slice(1)} ${kind[wind]}${unavailable ? ', Richtung nicht verfügbar' : ''}`;
    },
  ],
  [/^headwind around (.+)$/, (time) => `gegen ${time} Gegenwind`],
  // The sign at a maneuver (#135): its first destination and exit number.
  [/^toward (.+)$/, (place) => `Richtung ${place}`],
  [/^Exit ([0-9][0-9A-Za-z-]*)$/, (n) => `Ausfahrt ${n}`],
  // Spoken directions (`src/navigation-voice.ts`): distance words and the
  // maneuver's own translation, mid-sentence.
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you will arrive\.$/,
    (d) => `In ${spokenDistance(d)} erreichst du dein Ziel.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you reach (.+)\.$/,
    (d, stop) => `In ${spokenDistance(d)} erreichst du ${spokenStop(stop)}.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), (.+?)(?: onto (.+))?\.$/,
    (d, instruction, road) =>
      `In ${spokenDistance(d)} ${spokenInstruction(instruction)}${road ? `, ${road}` : ''}.`,
  ],
  [
    /^(.+?)(?: onto (.+))? now\.$/,
    (instruction, road) =>
      `Jetzt ${spokenInstruction(instruction)}${road ? `, ${road}` : ''}.`,
  ],
  [
    /^Contains modified Copernicus Sentinel data (2016 & 2017|2025)$/,
    (year) =>
      `Enthält veränderte Copernicus-Sentinel-Daten ${year.replace('&', 'und')}`,
  ],
  [/^Open saved route: (.*?)$/, (n) => `Gespeicherte Route öffnen: ${n}`],
  [/^Delete saved route: (.*?)$/, (n) => `Gespeicherte Route löschen: ${n}`],

  [
    // Numbers and units are joined by a no-break space (`withUnit`): \s.
    /^(.*?)\s(km\/h|mph), no stops$/,
    (n, u) => `${n}\u00a0${u}, ohne Stopps`,
  ],
  [/^Location of point (\d+)$/, (n) => `Ort von Punkt ${n}`],
  [/^Clear location of point (\d+)$/, (n) => `Ort von Punkt ${n} leeren`],
  [/^Results for point (\d+)$/, (n) => `Ergebnisse für Punkt ${n}`],
  [/^Search of point (\d+)$/, (n) => `Suche für Punkt ${n}`],
  [
    /^Set (the start|the destination|stop (\d+)) on the map$/,
    (p, n) =>
      `${n ? `Zwischenstopp ${n}` : p === 'the start' ? 'Start' : 'Ziel'} auf der Karte setzen`,
  ],

  [
    /^Avoiding unpaved roads adds (.+)\.$/,
    (distance) =>
      `Unbefestigte Straßen zu meiden macht die Route ${distance} länger.`,
  ],
  [/^(.+) in the dark$/, (distance) => `${distance} im Dunkeln`],
  [
    /^(Steep|Unpaved) (in|for) ([\d.,].*)$/,
    (kind, when, distance) =>
      `${kind === 'Steep' ? 'Steil' : 'Unbefestigt'} ${when === 'in' ? 'in' : 'auf'} ${distance}`,
  ],
  [
    /^(\d+) steep grades?$/,
    (n) => `${n} ${n === '1' ? 'steiler Abschnitt' : 'steile Abschnitte'}`,
  ],
  [/^([\d.,].*) unpaved$/, (distance) => `${distance} unbefestigt`],
  [
    /^([\d.,].*) without surface data$/,
    (distance) => `${distance} ohne Belagsdaten`,
  ],
  [/^([\d.,\s]+) requests$/, (n) => `${n} Anfragen`],
  [
    /^The last route came from (.+), the fallback\.$/,
    (router) => `Die letzte Route kam von ${router}, dem Ersatz.`,
  ],
  [
    /^The last route came from (.+)\.$/,
    (router) => `Die letzte Route kam von ${router}.`,
  ],
  [
    /^Shoulder: (.+) of the route \((.+)\); the rest not mapped\.$/,
    (share, length) =>
      `Seitenstreifen: ${share} der Route (${length}); der Rest ist nicht eingetragen.`,
  ],
  [
    /^Leave by (.+) to arrive before sunset\.$/,
    (time) =>
      `Fahr spätestens ${moment(time)} los, um vor Sonnenuntergang anzukommen.`,
  ],
  [
    /^Daylight at the start from (.+)\.$/,
    (time) => `Tageslicht am Start ab ${time}.`,
  ],
  [
    /^UV (\d+(?:–\d+)?) · (Low|Moderate|High|Very high|Extreme)$/,
    (value, category) =>
      `UV ${value} · ${({ Low: 'niedrig', Moderate: 'mäßig', High: 'hoch', 'Very high': 'sehr hoch', Extreme: 'extrem' } as Record<string, string>)[category]}`,
  ],
  [
    /^(\S+\s(?:km|mi)) of (\S+\s(?:km|mi))$/,
    (done, all) => `${done} von ${all}`,
  ],
  // Recorded activities (#156).
  [/^max\. (.+)$/, (value) => `max. ${value}`],
  [/^avg\. (.+) · max\. (.+)$/, (average, max) => `Ø ${average} · max. ${max}`],
  [/^Under (.+)$/, (value) => `Unter ${value}`],
  [/^(.+) and over$/, (value) => `Ab ${value}`],
  [
    /^(\S+)\s(bpm|W), max\. (\S+)$/,
    (n, unit, max) => `${n}\u00a0${unit}, max. ${max}`,
  ],
  [/^Stop of (\d+) min skipped$/, (n) => `Halt von ${n} min übersprungen`],
  [/^total (.+)$/, (value) => `gesamt ${value}`],
  // Sunset and sunrise ahead while navigating, on screen and spoken.
  [/^Sunset in (\d+) min$/, (n) => `Sonnenuntergang in ${n}\u00a0min`],
  [/^Sunrise in (\d+) min$/, (n) => `Sonnenaufgang in ${n}\u00a0min`],
  [
    /^Sunset in (\d+) minutes?\.$/,
    (n) =>
      `Die Sonne geht in ${n === '1' ? 'einer Minute' : `${n} Minuten`} unter.`,
  ],
  [/^About (-?[\d.,\s]+\s(?:m|ft))$/, (value) => `Etwa ${value}`],
  [
    /^Min (.+) · Max (.+) · Avg (.+)$/,
    (min, max, avg) => `Min. ${min} · Max. ${max} · Ø ${avg}`,
  ],
  [
    /^(.+) · (.+) · Gain so far (.+) · Loss so far (.+)$/,
    (at, ele, up, down) =>
      `${at} · ${ele} · Aufstieg bisher ${up} · Abstieg bisher ${down}`,
  ],
  [
    /^Elevation gain (.+) · Elevation loss (.+)$/,
    (up, down) => `Aufstieg ${up} · Abstieg ${down}`,
  ],
  [
    /^Finding directions… (\d+)\/(\d+)$/,
    (a, b) => `Anweisungen werden gesucht… ${a}/${b}`,
  ],
  [
    /^(Weather|Elevation) usage limit reached\. Try again in (\d+)(s| min| h)\.$/,
    (kind, n, unit) =>
      `Nutzungslimit für ${kind === 'Weather' ? 'das Wetter' : 'die Höhe'} erreicht. Versuche es in ${wait(n, unit)} erneut.`,
  ],
  [/^Recalculate in (\d+) s$/, (n) => `Neu berechnen in ${n}\u00a0s`],
  // The account's last sync and its request limits (src/app/account/).
  [/^Synced at (.+)$/, (time) => `Um ${time} synchronisiert`],
  [
    /^([\d.,\s]+|< 1) KB of ([\d.,\s]+) KB$/,
    (used, limit) => `${used}\u00a0KB von ${limit}\u00a0KB`,
  ],
  [
    /^less than 1 KB of ([\d.,\s]+) KB$/,
    (limit) => `weniger als 1\u00a0KB von ${limit}\u00a0KB`,
  ],
  [
    /^(\d+) items could not be read here and are in the file as stored\.$/,
    (n) =>
      `${n} Einträge konnten hier nicht gelesen werden und stehen so in der Datei, wie sie gespeichert waren.`,
  ],
  [
    /^(\d+) items only on this device$/,
    (n) => `${n} Einträge nur auf diesem Gerät`,
  ],
  [
    /^(\d+) routes only on this device$/,
    (n) => `${n} Routen nur auf diesem Gerät`,
  ],
  [
    /^(\d+) places only on this device$/,
    (n) => `${n} Orte nur auf diesem Gerät`,
  ],
  [
    /^(\d+) routes on the account could not be read$/,
    (n) => `${n} Routen im Konto konnten nicht gelesen werden`,
  ],
  [
    /^(\d+) places on the account could not be read$/,
    (n) => `${n} Orte im Konto konnten nicht gelesen werden`,
  ],
  [
    /^(\d+) items on the account could not be read$/,
    (n) => `${n} Einträge im Konto konnten nicht gelesen werden`,
  ],
  [/^Last checked at (.+)$/, (time) => `Zuletzt um ${time} geprüft`],
  [
    /^Last checked on (.+) at (.+)$/,
    (date, time) => `Zuletzt am ${date} um ${time} geprüft`,
  ],
  [/^Sync warning: (.*?)$/, (n) => `Warnung zur Synchronisierung: ${n}`],
  [/^Last synced at (.+)$/, (time) => `Zuletzt um ${time} synchronisiert`],
  [
    /^Last synced on (.+) at (.+)$/,
    (date, time) => `Zuletzt am ${date} um ${time} synchronisiert`,
  ],
  [
    /^Synced on (.+) at (.+)$/,
    (date, time) => `Am ${date} um ${time} synchronisiert`,
  ],
  // New code's countdown, and its notice, which ends with a period.
  [/^New code in (\d+)s(\.?)$/, (n, end) => `Neuer Code in ${n}\u00a0s${end}`],
  [
    /^Too many codes were requested\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) =>
      `Zu viele Codes angefordert. Versuche es in ${wait(n, unit)} erneut.`,
  ],
  [
    /^Too many attempts\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `Zu viele Versuche. Versuche es in ${wait(n, unit)} erneut.`,
  ],
  [/^Step (\d+) of (\d+)$/, (a, b) => `Schritt ${a} von ${b}`],
  [/^(\d) of (\d)$/, (a, b) => `${a} von ${b}`],
  [
    /^We sent a code to (.+)\. It is valid for 10 minutes\.$/,
    (email) =>
      `Wir haben einen Code an ${email} gesendet. Er ist 10 Minuten gültig.`,
  ],
  [/^Climbs \((\d+)\)$/, (n) => `Anstiege (${n})`],
  [/^Roundabout, exit (\d+)$/, (n) => `Kreisverkehr, ${n}. Ausfahrt`],
  [
    /^Weather sampled at (\d+) of (\d+) stops\.$/,
    (a, b) => `Wetter an ${a} von ${b} Routenpunkten geprüft.`,
  ],
  [/^Point (\d+)$/, (n) => `Punkt ${n}`],
  [
    /^Move the map to place point (\d+)$/,
    (n) => `Verschiebe die Karte, um Punkt ${n} zu setzen`,
  ],
  [
    /^(\d+) more samples? here(, none worse)?$/,
    (n, none) =>
      `${n} ${n === '1' ? 'weiterer Wert' : 'weitere Werte'} hier${none ? ', keiner schlechter' : ''}`,
  ],
  [/^(\d+) of (\d+) with alerts$/, (a, b) => `${a} von ${b} mit Warnungen`],
  [
    /^(\d+) points far from the track were not imported\.$/,
    (n) => `${n} Punkte weit abseits des Tracks wurden nicht importiert.`,
  ],
  [
    /^(\d+) points past the 50-point limit were not imported\.$/,
    (n) => `${n} Punkte über dem Limit von 50 Punkten wurden nicht importiert.`,
  ],
  [
    /^(Route ready\. )?Off the road: (.*?)\.( The route uses the nearest road\.)?$/,
    (ready, p, nearest) =>
      `${ready ? 'Route bereit. ' : ''}Abseits der Straße: ${p.replaceAll('point ', 'Punkt ')}.${nearest ? ' Die Route nutzt die nächstgelegene Straße.' : ''}`,
  ],
  [
    /^Route imported, without (\d+) points? of the file\. Edits recalculate only the changed sections\.$/,
    (n) =>
      `Route importiert, ohne ${n} ${n === '1' ? 'Punkt' : 'Punkte'} der Datei. Beim Bearbeiten werden nur die geänderten Abschnitte neu berechnet.`,
  ],

  [
    /^1 local road section · (.+)$/,
    (d) => `1 Abschnitt auf kleiner Straße · ${d}`,
  ],
  [
    /^This route cannot be followed exactly in (\d+) places:$/,
    (n) => `Dieser Route kann man an ${n} Stellen nicht genau folgen:`,
  ],
  [
    /^(\d+) local road sections · (.+)$/,
    (n, d) => `${n} Abschnitte auf kleinen Straßen · ${d}`,
  ],
  [/^Itinerary \((\d+)\)$/, (n) => `Anweisungen (${n})`],

  [/^(\d+) points$/, (n) => `${n} Punkte`],
  [/^(\d+) points at this place$/, (n) => `${n} Punkte an dieser Stelle`],
  [/^(\d+) points close together$/, (n) => `${n} Punkte dicht beieinander`],
  [/^See the (\d+) points$/, (n) => `Die ${n} Punkte ansehen`],
  [/^(\d+) crossings here$/, (n) => `${n} Querungen hier`],
  [/^(\d+) instructions$/, (n) => `${n} Anweisungen`],
  [
    /^(\d+) stretch(?:es)?(; grades and surface once loaded)?$/,
    (n, partial) =>
      `${n} ${n === '1' ? 'Abschnitt' : 'Abschnitte'}${partial ? '; Steigungen und Belag, sobald geladen' : ''}`,
  ],
  [
    /^(\d+) (sheet|sheets), (\d+) pages$/,
    (n, sheets, pages) =>
      `${n} ${sheets === 'sheet' ? 'Blatt' : 'Blätter'}, ${pages} Seiten`,
  ],
  [/^at ([\d.,]+\s(?:km\/h|mph))$/, (speed) => `bei ${speed}`],
  [/^Set point (\d+)\.$/, (n) => `Setze Punkt ${n}.`],
  [/^Stop · (.+)$/, (at) => `Zwischenstopp · ${at}`],
  [/^Select point (\d+)$/, (n) => `Punkt ${n} auswählen`],
  [/^Remove point (\d+)$/, (n) => `Punkt ${n} entfernen`],
  [/^Move point (\d+)$/, (n) => `Punkt ${n} verschieben`],
  [/^(\d+)\. (Start|Destination|Via)$/, (n, kind) => `${n}. ${de[kind]}`],
];
/** A time of the day, or a date with it, as when something happens. */
const moment = (time: string) =>
  /^\d{1,2}:/.test(time) ? `um ${time}` : `am ${time}`;
/** How long to wait, with the no-break space that goes before the unit. */
const wait = (n: string, unit: string) => `${n}\u00a0${unit.trim()}`;
/** A spoken distance: the unit word translated, as it is after "in". */
function spokenDistance(distance: string): string {
  const words: Record<string, string> = {
    meters: 'Metern',
    kilometers: 'Kilometern',
    feet: 'Fuß',
    miles: 'Meilen',
  };
  // "In 1 Kilometer" and "in 1 Meile", but "in 1,5 Kilometern".
  const one = /^1\s/.test(distance);
  return distance.replace(/[a-z]+$/, (w) =>
    one ? (words[w] ?? w).replace(/n$/, '') : (words[w] ?? w),
  );
}
/** What a spoken arrival reaches, with the article of what the app named. */
function spokenStop(stop: string): string {
  if (stop === 'Return to start') return 'wieder den Start';
  if (stop === 'Stop') return 'einen Zwischenstopp';
  return translate(stop, 'de-DE');
}
const ORDINALS = [
  'erste',
  'zweite',
  'dritte',
  'vierte',
  'fünfte',
  'sechste',
  'siebte',
  'achte',
  'neunte',
  'zehnte',
];
/**
 * A maneuver instruction to be spoken: translated, mid-sentence, with the
 * verb the banner leaves out. Nouns keep their capital.
 */
function spokenInstruction(instruction: string): string {
  const source = instruction.charAt(0).toUpperCase() + instruction.slice(1);
  const words = translate(source, 'de-DE')
    .replace(/^Geradeaus$/, 'geradeaus weiterfahren')
    .replace(/^(Links|Rechts)$/, (_, side: string) => `${side} abbiegen`)
    .replace(/^(Auffahrt|Ausfahrt)\b(.*)$/, 'die $1$2 nehmen')
    .replace(/^Fähre nehmen$/, 'die Fähre nehmen')
    .replace(/^Kreisverkehr$/, 'in den Kreisverkehr fahren')
    .replace(/^Kreisverkehr verlassen$/, 'den Kreisverkehr verlassen')
    .replace(
      /^Kreisverkehr, (\d+)\. Ausfahrt$/,
      (_, n: string) =>
        `im Kreisverkehr die ${ORDINALS[Number(n) - 1] ?? `${n}.`} Ausfahrt nehmen`,
    );
  return words.charAt(0).toLowerCase() + words.slice(1);
}
export const dictionary: Words = { words: de, patterns };
