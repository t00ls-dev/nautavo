import { translate, type Words } from '../../dictionary';

/**
 * The app in Dutch, by its English source, with the title and the
 * description of every page, addressing the reader as "je". Glossary (one term
 * per concept): Route is the route, and a TCX or FIT course too; Track the track
 * of a file; Aanwijzingen both the directions and the tab that lists them,
 * Afslagen the turns a device announces. Start / Bestemming / Tussenstop are the
 * points, and Vertrek the departure. Hoogte is the elevation, Stijging and Daling
 * its gain and loss, Klimmen the climbs and Helling the grade; Wegdek the
 * surface, Passages the Crossings coloring (bridges, tunnels, ferries),
 * Vluchtstrook the shoulder, Let op the Attention notice, Back-up the saved
 * routes and favorites file.
 */
const nl: Record<string, string> = {
  // The titles and the descriptions of the pages (src/seo.ts).
  'Nautavo: Route Planner & GPX Export': 'Nautavo: Routeplanner en GPX-export',
  'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, then print, share or download GPX.':
    'Plan routes over echte wegen, importeer GPX, FIT of TCX, bekijk activiteiten, weer, hoogte, wegdek en passages, en print, deel of download de GPX.',
  'Nautavo: Route Planner': 'Nautavo: Routeplanner',
  'Nautavo: Saved': 'Nautavo: Opgeslagen',
  'Nautavo: My account': 'Nautavo: Mijn account',
  'Nautavo: Settings': 'Nautavo: Instellingen',
  'Nautavo: Route Planning & GPX Help':
    'Nautavo: Help bij routes plannen en GPX',
  'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.':
    'Leer routes plannen en bewerken, GPX, FIT en TCX importeren, activiteiten afspelen, weer, hoogte en wegdek lezen, printen, navigeren en delen.',
  "Nautavo: What's New": 'Nautavo: Nieuws',
  'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.':
    'Bekijk wat er onlangs is veranderd in Nautavo: de belangrijkste nieuwe functies en verbeteringen, de nieuwste eerst, met de eerdere maanden.',
  "Nautavo: What's New in December 2026": 'Nautavo: Nieuw in december 2026',
  'The main changes in Nautavo in December 2026: the new home page, the account with sync, the address search, Attention, and a clearer map and weather.':
    'De belangrijkste wijzigingen van december 2026: de nieuwe startpagina, het account met synchronisatie, adressen zoeken, Let op en een duidelijkere kaart.',
  "Nautavo: What's New in November 2026": 'Nautavo: Nieuw in november 2026',
  'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.':
    'De belangrijkste wijzigingen van november 2026: de eerste versie, navigatie, favoriete plekken, opgenomen activiteiten, de geprinte route en passages.',
  'Nautavo: A Komoot Alternative for Route Planning':
    'Nautavo: Een Komoot-alternatief om routes te plannen',
  'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.':
    'Vergelijk Nautavo en Komoot naast elkaar: routes plannen, GPX, FIT en TCX importeren, weer, hoogte, printen, navigatie en hoe je overstapt.',
  'Nautavo: Route Planners Compared': 'Nautavo: Routeplanners vergeleken',
  'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.':
    'Nautavo, Komoot, Strava, Ride with GPS en Plotaroute vergeleken: routes plannen, bestanden, weer, hoogte, offline kaarten en navigatie.',
  'Nautavo: How to Create a GPX File': 'Nautavo: Een GPX-bestand maken',
  'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.':
    'Maak een GPX-bestand van een route die je op de kaart plant: voeg punten toe, controleer de route en exporteer de volledige track, of TCX en FIT met afslagen.',
  'Nautavo: How to Plan a Cycling Route': 'Nautavo: Een fietsroute plannen',
  'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.':
    'Plan een fietsroute over echte wegen, bekijk het weer wanneer je langskomt, de klimmen, het wegdek en de passages, en exporteer, print of deel hem.',
  'Nautavo: Privacy': 'Nautavo: Privacy',
  'What Nautavo keeps on your device and in your account, what it sends to routing, search, weather and map services, and how visits are counted.':
    'Wat Nautavo op je apparaat en in je account bewaart, wat het naar route-, zoek-, weer- en kaartdiensten stuurt, en hoe bezoeken worden geteld.',
  'Nautavo: Terms of Use': 'Nautavo: Gebruiksvoorwaarden',
  'The terms for using Nautavo: a route planner offered as it is, the account and its sync, map data and services, and the traffic rules on the way.':
    'De voorwaarden voor het gebruik van Nautavo: een routeplanner, aangeboden zoals hij is, het account en de synchronisatie, kaartgegevens en verkeersregels.',
  Navigate: 'Navigeren',
  'Start navigation': 'Navigatie starten',
  'End navigation': 'Navigatie stoppen',
  End: 'Stoppen',
  // A waypoint of a file without a name.
  Stop: 'Tussenstop',
  Navigation: 'Navigatie',
  'Before you go': 'Voor je vertrekt',
  'Navigation is still being tested and can go wrong, especially without signal. For long trips, you can':
    'De navigatie wordt nog getest en kan fouten maken, vooral zonder bereik. Voor lange tochten kun je',
  'export the route': 'de route exporteren',
  'to a navigation app.': 'naar een navigatie-app.',
  'Continue navigation?': 'Navigatie voortzetten?',
  'The page reloaded during navigation. Continue on the same route?':
    'De pagina is tijdens de navigatie opnieuw geladen. Verdergaan op dezelfde route?',
  'Continue navigation': 'Navigatie voortzetten',
  'Not now': 'Niet nu',
  'Avoid handling the phone while moving: use a mount in view and check the route before you leave.':
    'Raak de telefoon onderweg niet aan: zet hem in een houder in het zicht en bekijk de route voor je vertrekt.',
  'Keep this tab open and the screen on, or the browser stops following you.':
    'Houd dit tabblad open en het scherm aan, anders volgt de browser je niet meer.',
  "Don't show this notice again": 'Deze melding niet meer tonen',
  'Show the start notice': 'De startmelding tonen',
  'Off the route, a way back is recalculated when online; turn it off to follow the planned track exactly.':
    'Buiten de route wordt een weg terug berekend als je online bent; zet dit uit om de geplande track precies te volgen.',
  'Recalculate off route': 'Herberekenen buiten de route',
  'Automatic recalculation on': 'Automatisch herberekenen aan',
  'Turn off': 'Uitzetten',
  Then: 'Daarna',
  'You have arrived': 'Je bent er',
  'Weak GPS signal': 'Zwak gps-signaal',
  'Waiting for GPS': 'Wachten op gps',
  'Route overview': 'Routeoverzicht',
  'Re-center': 'Opnieuw centreren',
  'North up': 'Noorden boven',
  'Compass imprecise. Move the phone in a figure 8.':
    'Kompas onnauwkeurig. Beweeg de telefoon in een 8.',
  'This browser cannot draw the map. The panel still plans and exports the route.':
    'Deze browser kan de kaart niet tekenen. Het paneel plant en exporteert de route nog wel.',
  'The map could not be loaded. The route still shows.':
    'De kaart kon niet worden geladen. De route is nog wel te zien.',
  'Terrain Tiles by Mapzen on AWS Open Data':
    'Terrain Tiles van Mapzen op AWS Open Data',
  'Elevation sources: SRTM, GMTED2010, ETOPO1 and others':
    'Hoogtebronnen: SRTM, GMTED2010, ETOPO1 en andere',
  'This browser cannot draw the map. Follow the directions.':
    'Deze browser kan de kaart niet tekenen. Volg de aanwijzingen.',
  'Back to route': 'Terug naar de route',
  'Which way are you going?': 'Welke kant ga je op?',
  'Recalculate route': 'Route herberekenen',
  'Recalculating…': 'Herberekenen…',
  'Route recalculated': 'Route herberekend',
  'Could not recalculate the route': 'De route kon niet worden herberekend',
  'Off the route': 'Buiten de route',
  'You have arrived.': 'Je bent er.',
  'You are off the route.': 'Je bent van de route af.',
  'Back on the route.': 'Terug op de route.',
  'Route recalculated.': 'Route herberekend.',
  'Navigation started.': 'Navigatie gestart.',
  'Speak the directions': 'Aanwijzingen voorlezen',
  Development: 'Ontwikkeling',
  Build: 'Build',
  'Show Turnstile while it checks': 'Turnstile tonen tijdens de controle',
  'Voice on': 'Stem aan',
  'Voice off': 'Stem uit',
  'Upcoming turns': 'Volgende afslagen',
  Now: 'Nu',
  'Place or coordinates': 'Plek of coördinaten',
  'Your location is not available.': 'Je locatie is niet beschikbaar.',
  'Search is unavailable right now.': 'Zoeken is nu niet beschikbaar.',
  'Choose the place from the search, or paste coordinates.':
    'Kies de plek uit de zoekresultaten of plak coördinaten.',
  Place: 'Plek',
  'Edit favorite': 'Favoriet bewerken',
  'Shared without elevation.': 'Gedeeld zonder hoogte.',
  'Favorite saved on this device.': 'Favoriet opgeslagen op dit apparaat.',
  'Could not save the favorite on this device.':
    'De favoriet kon niet op dit apparaat worden opgeslagen.',
  'This point': 'Dit punt',
  'E.g. Corner bakery': 'Bijv. Bakker op de hoek',
  Icon: 'Pictogram',
  Home: 'Thuis',
  Work: 'Werk',
  Favorite: 'Favoriet',
  Save: 'Opslaan',
  Name: 'Naam',
  'Favorite deleted.': 'Favoriet verwijderd.',
  'Could not access favorites.': 'Geen toegang tot de favorieten.',
  Backup: 'Back-up',
  'Backup not saved': 'Back-up niet opgeslagen',
  'Backup download started.': 'Download van de back-up gestart.',
  'Account data download started.': 'Download van de accountgegevens gestart.',
  'Signed out on this device. Keep this page open: the account ends the session once you are online.':
    'Uitgelogd op dit apparaat. Houd deze pagina open: het account beëindigt de sessie zodra je online bent.',
  'Local route storage is blocked by another tab.':
    'De lokale opslag van routes wordt geblokkeerd door een ander tabblad.',
  'All data was read. Tap Save backup again.':
    'Alle gegevens zijn gelezen. Tik nog eens op Back-up opslaan.',
  'Could not read all data. No backup was saved.':
    'Niet alle gegevens konden worden gelezen. Er is geen back-up opgeslagen.',
  'No favorites. Add one here.': 'Geen favorieten. Voeg er hier een toe.',
  'Add favorite': 'Favoriet toevoegen',
  'Favorite places': 'Favoriete plekken',
  Favorites: 'Favorieten',
  'Name the favorite before saving.':
    'Geef de favoriet een naam voor je hem opslaat.',
  'Invalid favorite place.': 'Ongeldige favoriete plek.',
  'This favorite was deleted in another tab.':
    'Deze favoriet is in een ander tabblad verwijderd.',
  'A favorite with this name already exists.':
    'Er bestaat al een favoriet met deze naam.',
  'A favorite with this name already exists. Replace it or use another name?':
    'Er bestaat al een favoriet met deze naam. Vervangen of een andere naam gebruiken?',
  'Use another name': 'Andere naam gebruiken',
  'Replace favorite': 'Favoriet vervangen',
  'Favorite restored.': 'Favoriet hersteld.',
  'A saved route with this name already exists.':
    'Er bestaat al een opgeslagen route met deze naam.',
  'Saved route restored.': 'Opgeslagen route hersteld.',
  'Invalid favorite in the backup.': 'Ongeldige favoriet in de back-up.',
  'Straight line, not by road': 'Hemelsbreed, niet over de weg',
  'No map. The route and your position still show.':
    'Geen kaart. De route en je positie zijn nog wel te zien.',
  'Navigation needs location, which this browser does not offer here.':
    'Navigatie heeft je locatie nodig, en die biedt deze browser hier niet aan.',
  'This needs a connection. Try again when you are back online.':
    'Hiervoor is een verbinding nodig. Probeer het opnieuw als je weer online bent.',
  'No connection. The route on screen is kept; calculate it again when you are back online.':
    'Geen verbinding. De route op het scherm blijft staan; bereken hem opnieuw als je weer online bent.',
  'No connection. The route will be calculated when the connection returns.':
    'Geen verbinding. De route wordt berekend als de verbinding terug is.',
  'No connection. The weather will load when the connection returns.':
    'Geen verbinding. Het weer wordt geladen als de verbinding terug is.',
  'No connection. The elevation will load when the connection returns.':
    'Geen verbinding. De hoogte wordt geladen als de verbinding terug is.',
  'No connection. The surface will load when the connection returns.':
    'Geen verbinding. Het wegdek wordt geladen als de verbinding terug is.',
  'No connection. Directions will be added when the connection returns.':
    'Geen verbinding. De aanwijzingen worden toegevoegd als de verbinding terug is.',
  'You are offline. The route on screen and saved routes still work; routing, search, weather, elevation and surface need a connection.':
    'Je bent offline. De route op het scherm en opgeslagen routes werken nog; routes berekenen, zoeken, weer, hoogte en wegdek hebben een verbinding nodig.',
  'View weather': 'Weer bekijken',
  'Show on map': 'Op de kaart tonen',
  Weather: 'Weer',
  'Wind toward': 'Wind naar',
  'Zoom in to see them': 'Zoom in om ze te zien',
  'Zoom in to separate them': 'Zoom in om ze uit elkaar te halen',
  North: 'Noord',
  'North-east': 'Noordoost',
  East: 'Oost',
  'South-east': 'Zuidoost',
  South: 'Zuid',
  'South-west': 'Zuidwest',
  West: 'West',
  'North-west': 'Noordwest',
  'Calm wind': 'Windstil',
  'Wind unavailable': 'Wind niet beschikbaar',
  'Departure must be within the last 90 days.':
    'Het vertrek moet binnen de afgelopen 90 dagen liggen.',
  'No alert': 'Geen waarschuwing',
  Rain: 'Regen',
  'Weather along the route': 'Weer langs de route',
  'Loading weather…': 'Weer laden…',
  'Weather data license: CC BY 4.0': 'Licentie van de weergegevens: CC BY 4.0',
  'Try again': 'Opnieuw proberen',
  'Updating weather…': 'Weer bijwerken…',
  'Passage times exceed the fetched interval.':
    'De doorkomsttijden vallen buiten de opgehaalde periode.',
  'Weather data by Open-Meteo': 'Weergegevens van Open-Meteo',
  'Passage times and risk summaries calculated by Nautavo.':
    'Doorkomsttijden en risico-overzicht berekend door Nautavo.',
  'Automatic departure': 'Automatisch vertrek',
  'Choose departure': 'Vertrek kiezen',
  'Choose a departure to see the weather along the route.':
    'Kies een vertrek om het weer langs de route te zien.',
  'Choose a departure date and time.': 'Kies een datum en tijd van vertrek.',
  'Departure and arrival, including the weather margin, must fit within the 16-day forecast.':
    'Vertrek en aankomst, met de marge voor het weer, moeten binnen de verwachting van 16 dagen vallen.',
  'Calculate or import a route first.': 'Bereken of importeer eerst een route.',
  'Weather service returned an invalid response.':
    'De weerdienst gaf een ongeldig antwoord.',
  'Weather usage limit reached.': 'Gebruikslimiet voor het weer bereikt.',
  'Elevation usage limit reached.': 'Gebruikslimiet voor de hoogte bereikt.',
  'Weather unavailable. Try again.':
    'Weer niet beschikbaar. Probeer het opnieuw.',
  'Weather request timed out. Try again.':
    'Het opvragen van het weer duurde te lang. Probeer het opnieuw.',
  'Weather network error. Check your connection and try again.':
    'Netwerkfout bij het weer. Controleer je verbinding en probeer het opnieuw.',
  Thunderstorm: 'Onweer',
  'Heavy rain': 'Zware regen',
  'Rain risk': 'Kans op regen',
  'Light rain likely': 'Waarschijnlijk lichte regen',
  'Fog / low visibility': 'Mist / slecht zicht',
  'Strong wind gusts': 'Zware windstoten',
  'Cold / possible ice': 'Kou / mogelijk ijs',
  'Extreme heat': 'Extreme hitte',
  'Some weather data unavailable': 'Sommige weergegevens niet beschikbaar',
  'Clear sky': 'Onbewolkt',
  'Mainly clear': 'Overwegend helder',
  'Partly cloudy': 'Half bewolkt',
  Overcast: 'Bewolkt',
  Fog: 'Mist',
  'Freezing fog': 'Aanvriezende mist',
  'Light drizzle': 'Lichte motregen',
  'Moderate drizzle': 'Matige motregen',
  'Dense drizzle': 'Dichte motregen',
  'Freezing drizzle': 'Aanvriezende motregen',
  'Light rain': 'Lichte regen',
  'Moderate rain': 'Matige regen',
  'Freezing rain': 'IJzel',
  'Light snow': 'Lichte sneeuw',
  'Moderate snow': 'Matige sneeuw',
  'Heavy snow': 'Zware sneeuw',
  'Snow grains': 'Motsneeuw',
  'Rain showers': 'Regenbuien',
  'Heavy rain showers': 'Zware regenbuien',
  'Snow showers': 'Sneeuwbuien',
  'Thunderstorm with hail': 'Onweer met hagel',
  'Weather unavailable': 'Weer niet beschikbaar',
  'Layers and analyses': 'Lagen en analyses',
  'Base map': 'Basiskaart',
  Itinerary: 'Aanwijzingen',
  Language: 'Taal',
  Route: 'Route',
  'Or start from': 'Of begin met',
  'Import a file': 'Bestand importeren',
  'Mark the exact spot': 'De exacte plek aanwijzen',
  'Move the map to mark the exact spot':
    'Verschuif de kaart om de exacte plek aan te wijzen',
  'Address, place or coordinates': 'Adres, plek of coördinaten',
  'Address or place': 'Adres of plek',
  'Results near the map': 'Resultaten bij de kaart',
  'Results near you or the map': 'Resultaten bij jou of de kaart',
  'Other regions': "Andere regio's",
  Results: 'Resultaten',
  Coordinates: 'Coördinaten',
  'Search in another region': 'In een andere regio zoeken',
  'Number not found': 'Nummer niet gevonden',
  Back: 'Terug',
  'You are offline. The search needs a connection.':
    'Je bent offline. Zoeken heeft een verbinding nodig.',
  'The search is busy. Wait a moment and try again.':
    'De zoekdienst is druk bezet. Wacht even en probeer het opnieuw.',
  'Place the start with the crosshair': 'Plaats de start met het vizier',
  'Plan a route': 'Route plannen',
  'GPX, FIT or TCX': 'GPX, FIT of TCX',
  Standard: 'Standaard',
  Topographic: 'Topografisch',
  Satellite: 'Satelliet',
  'Share GPX': 'GPX delen',
  'Map point': 'Punt op de kaart',
  'Suggestions unavailable. Press Enter to search addresses.':
    'Suggesties niet beschikbaar. Druk op Enter om adressen te zoeken.',
  'No suggestions found. Press Enter to search addresses.':
    'Geen suggesties gevonden. Druk op Enter om adressen te zoeken.',
  'The route already has 50 points.': 'De route heeft al 50 punten.',
  'Route panel': 'Routepaneel',
  'Map credits': 'Bronvermelding van de kaart',
  '© OpenStreetMap contributors': '© OpenStreetMap-bijdragers',
  Close: 'Sluiten',
  'Open near me': 'Dicht bij mij openen',
  'Use my location': 'Mijn locatie gebruiken',
  'Full screen': 'Volledig scherm',
  'Location requires HTTPS. Open the secure site or choose a point on the map.':
    'Locatie vereist HTTPS. Open de beveiligde site of kies een punt op de kaart.',
  'This browser does not support location. Choose a point on the map.':
    'Deze browser ondersteunt geen locatie. Kies een punt op de kaart.',
  'Finding your location…': 'Je locatie zoeken…',
  'Location permission denied. Allow location in your browser site settings, then try again. You can still plan routes without GPS.':
    'Locatie geweigerd. Sta locatie toe in de site-instellingen van je browser en probeer het opnieuw. Ook zonder gps kun je routes plannen.',
  'Location timed out. Move to an open area and try again, or choose a point on the map.':
    'Het bepalen van de locatie duurde te lang. Ga naar een open plek en probeer het opnieuw, of kies een punt op de kaart.',
  'Location unavailable. Check your device location settings or choose a point on the map.':
    'Locatie niet beschikbaar. Controleer de locatie-instellingen van je apparaat of kies een punt op de kaart.',
  Help: 'Help',
  'Terms of use': 'Gebruiksvoorwaarden',
  'Save route': 'Opslaan',
  'Save route (title)': 'Route opslaan',
  Export: 'Exporteren',
  Ascent: 'Stijging',
  Show: 'Tonen',
  'Show ascent': 'Stijging tonen',
  'No departure': 'Geen vertrek',
  'Main roads': 'Hoofdwegen',
  'Avoid unpaved': 'Onverhard mijden',
  'Avoid unpaved roads': 'Onverharde wegen vermijden',
  'This route may use unpaved roads.':
    'Deze route kan over onverharde wegen gaan.',
  'This route uses a ferry.': 'Deze route neemt een veerboot.',
  'Take the ferry': 'Neem de veerboot',
  'Allow unpaved roads': 'Onverharde wegen toestaan',
  'Longer than the daylight at this speed.':
    'Langer dan het daglicht bij deze snelheid.',
  // Services in Settings (#51), only in a development build.
  Services: 'Diensten',
  Routes: 'Routes',
  Search: 'Zoeken',
  Failed: 'Mislukt',
  Refused: 'Geweigerd',
  'Route too long': 'Route te lang',
  'No road near a point': 'Geen weg in de buurt van een punt',
  'No route between the points': 'Geen route tussen de punten',
  Limit: 'Limiet',
  Offline: 'Offline',
  'Not used': 'Niet gebruikt',
  Fallback: 'Reserve',
  map: 'kaart',
  relief: 'reliëf',
  satellite: 'satelliet',
  'up to 1 per second': 'tot 1 per seconde',
  'moderate use': 'matig gebruik',
  'no limit': 'geen limiet',
  'no published limit': 'geen gepubliceerde limiet',
  '1 request': '1 verzoek',
  Minute: 'Minuut',
  Hour: 'Uur',
  'Coordinates for weather and elevation on this page, as Open-Meteo counts them; the app stops just below its free limits.':
    'Coördinaten voor weer en hoogte op deze pagina, zoals Open-Meteo ze telt; de app stopt net onder de gratis limieten.',
  to: 'naar',
  'Name the route to save it.': 'Geef de route een naam om hem op te slaan.',
  'Route file': 'Routebestand',
  'File format': 'Bestandsformaat',
  'For any app or device': 'Voor elke app of elk apparaat',
  'Announces the turns on GPS devices':
    'Kondigt de afslagen aan op gps-apparaten',
  'For Garmin, Wahoo and similar devices':
    'Voor Garmin, Wahoo en vergelijkbare apparaten',
  Send: 'Versturen',
  'Recalculated when opened': 'Opnieuw berekend bij het openen',
  'Update saved route': 'Bijwerken',
  'Saved routes': 'Opgeslagen routes',
  'No saved routes': 'Geen opgeslagen routes',
  'Save a route to find and open it again here.':
    'Sla een route op om hem hier terug te vinden en weer te openen.',
  Open: 'Openen',
  'Download GPX': 'GPX downloaden',
  Delete: 'Verwijderen',
  'Save backup': 'Back-up opslaan',
  'Import backup': 'Back-up importeren',
  // The optional account (src/app/account/).
  'My account': 'Mijn account',
  'Sent to': 'Verstuurd naar',
  'Edit email': 'E-mailadres wijzigen',
  Next: 'Volgende',
  'Type DELETE to confirm': 'Typ VERWIJDER om te bevestigen',
  DELETE: 'VERWIJDER',
  Email: 'E-mailadres',
  'Send code': 'Code versturen',
  'Wait for the check…': 'Wacht op de controle…',
  'Enter the code we sent to your email':
    'Voer de code in die we naar je e-mailadres hebben gestuurd',
  'Confirm code': 'Code bevestigen',
  'Check the code and type it again.': 'Controleer de code en typ hem opnieuw.',
  'Could not check the code. Check your connection and type it again.':
    'De code kon niet worden gecontroleerd. Controleer je verbinding en typ hem opnieuw.',
  'Too many attempts. Try again later.':
    'Te veel pogingen. Probeer het later opnieuw.',
  'Too many codes were requested. Try again later.':
    'Er zijn te veel codes aangevraagd. Probeer het later opnieuw.',
  'By signing in you accept the': 'Door in te loggen accepteer je de',
  Terms: 'Voorwaarden',
  'and the': 'en de',
  'Privacy notice': 'Privacyverklaring',
  'Sign in': 'Inloggen',
  'New code': 'Nieuwe code',
  'A code was sent to this email less than a minute ago.':
    'Minder dan een minuut geleden is er al een code naar dit adres gestuurd.',
  'Code sent.': 'Code verstuurd.',
  'Download my account data': 'Mijn accountgegevens downloaden',
  'Keep a copy before deleting':
    'Bewaar een kopie voor je het account verwijdert',
  'Sign out': 'Uitloggen',
  'Routes stay on this device': 'Routes blijven op dit apparaat',
  'Sync now': 'Nu synchroniseren',
  'Needs a connection': 'Verbinding nodig',
  'Did not finish. Try again.': 'Niet voltooid. Probeer het opnieuw.',
  'Too many requests. Try later.': 'Te veel verzoeken. Probeer het later.',
  'Sync active in another tab': 'Synchronisatie actief in een ander tabblad',
  'Another tab was syncing': 'Een ander tabblad was aan het synchroniseren',
  'Some changes not synced': 'Sommige wijzigingen niet gesynchroniseerd',
  'Account space': 'Accountruimte',
  'Not known yet': 'Nog niet bekend',
  'Delete account': 'Account verwijderen',
  'Delete account?': 'Account verwijderen?',
  'Deletion is permanent. Before you continue, check what changes.':
    'Verwijderen is definitief. Bekijk wat er verandert voor je doorgaat.',
  'On the account': 'In het account',
  'The account and its synced routes and favorites will be deleted.':
    'Het account en de gesynchroniseerde routes en favorieten worden verwijderd.',
  'On this device': 'Op dit apparaat',
  'The copies already saved in this browser stay.':
    'De kopieën die al in deze browser zijn opgeslagen, blijven.',
  "Ask for a one-time code to confirm that you have access to the account's email.":
    'Vraag een eenmalige code aan om te bevestigen dat je toegang hebt tot het e-mailadres van het account.',
  'Account email': 'E-mailadres van het account',
  '6-digit code': 'Code van 6 cijfers',
  'Send a new code': 'Nieuwe code versturen',
  'Checking the code…': 'De code controleren…',
  'Deletion is permanent. It erases the account and its synced routes and favorites.':
    'Verwijderen is definitief. Het wist het account en de gesynchroniseerde routes en favorieten.',
  'The confirmation expired. Ask for a new code.':
    'De bevestiging is verlopen. Vraag een nieuwe code aan.',
  'Account deleted': 'Account verwijderd',
  'Your session has ended. The routes and favorites already in this browser are still in Saved.':
    'Je sessie is beëindigd. De routes en favorieten die al in deze browser stonden, staan nog in Opgeslagen.',
  'Go to Saved': 'Naar Opgeslagen',
  Privacy: 'Privacy',
  'Could not confirm whether the account was deleted.':
    'Niet te bevestigen of het account is verwijderd.',
  'Syncing…': 'Synchroniseren…',
  '1 item could not be read here and is in the file as stored.':
    '1 item kon hier niet worden gelezen en staat in het bestand zoals het was opgeslagen.',
  '1 item only on this device': '1 item alleen op dit apparaat',
  'To keep a copy, go to Settings and tap Save backup.':
    'Ga naar Instellingen en tik op Back-up opslaan om een kopie te bewaren.',
  'Over the size limit for a route': 'Boven de maximale grootte voor een route',
  'Over the size limit for a place': 'Boven de maximale grootte voor een plek',
  'No room on the account': 'Geen ruimte in het account',
  'The server has no room for now': 'De server heeft nu even geen ruimte',
  'The account has reached its item limit':
    'Het account heeft het maximale aantal items bereikt',
  'Not everything synced': 'Niet alles is gesynchroniseerd',
  'The account has an earlier version.':
    'Het account heeft een eerdere versie.',
  'This route is only on this device.':
    'Deze route staat alleen op dit apparaat.',
  'Could not confirm whether the account has a copy of this route.':
    'Niet te bevestigen of het account een kopie van deze route heeft.',
  'No room to sync the changes':
    'Geen ruimte om de wijzigingen te synchroniseren',
  'Not synced yet': 'Nog niet gesynchroniseerd',
  '1 route only on this device': '1 route alleen op dit apparaat',
  '1 place only on this device': '1 plek alleen op dit apparaat',
  '1 route on the account could not be read':
    '1 route in het account kon niet worden gelezen',
  '1 place on the account could not be read':
    '1 plek in het account kon niet worden gelezen',
  '1 item on the account could not be read':
    '1 item in het account kon niet worden gelezen',
  "We'll try again when you reopen the app.":
    'We proberen het opnieuw als je de app weer opent.',
  'See routes': 'Routes bekijken',
  'See places': 'Plekken bekijken',
  'See items': 'Items bekijken',
  Hide: 'Verbergen',
  'The account refused it': 'Geweigerd door het account',
  'Sending code…': 'Code versturen…',
  'Signing in…': 'Inloggen…',
  'Exporting…': 'Exporteren…',
  'Deleting the account…': 'Account verwijderen…',
  'Enter a valid email address.': 'Voer een geldig e-mailadres in.',
  'Enter the 6-digit code.': 'Voer de code van 6 cijfers in.',
  'Your session ended. Sign in again.':
    'Je sessie is beëindigd. Log opnieuw in.',
  'Signed out. Your routes stay on this device.':
    'Uitgelogd. Je routes blijven op dit apparaat.',
  'Wrong code. Check it and try again.':
    'Verkeerde code. Controleer hem en probeer het opnieuw.',
  'This code has expired. Ask for a new one.':
    'Deze code is verlopen. Vraag een nieuwe aan.',
  'Too many tries. Ask for a new code.':
    'Te veel pogingen. Vraag een nieuwe code aan.',
  'The check did not pass. Try again.':
    'De controle is niet geslaagd. Probeer het opnieuw.',
  'The code could not be sent. Try again later.':
    'De code kon niet worden verstuurd. Probeer het later opnieuw.',
  'Something went wrong. Try again.': 'Er ging iets mis. Probeer het opnieuw.',
  'Saved route opened.': 'Opgeslagen route geopend.',
  'Saved route deleted.': 'Opgeslagen route verwijderd.',
  'Could not access saved routes.': 'Geen toegang tot de opgeslagen routes.',
  'Local route storage is unavailable in this browser.':
    'De lokale opslag van routes is niet beschikbaar in deze browser.',
  'Route saved on this device.': 'Route opgeslagen op dit apparaat.',
  'Could not save locally. Download the GPX to keep it.':
    'Lokaal opslaan is niet gelukt. Download de GPX om hem te bewaren.',
  'Choose a backup smaller than 50 MB.': 'Kies een back-up kleiner dan 50 MB.',
  'Could not import this route backup.':
    'Deze back-up van routes kon niet worden geïmporteerd.',
  'Route name': 'Naam van de route',
  'Average speed': 'Gemiddelde snelheid',
  General: 'Algemeen',
  'Move points': 'Punten verplaatsen',
  Magnifier: 'Vergrootglas',
  Crosshair: 'Vizier',
  Cancel: 'Annuleren',
  'Drag or use the arrow keys to reorder':
    'Sleep of gebruik de pijltjestoetsen om de volgorde te wijzigen',
  Confirm: 'Bevestigen',
  Outbound: 'Heenweg',
  Return: 'Terugweg',
  Kilometers: 'Kilometers',
  Miles: 'Mijlen',
  'Calculate route': 'Route berekenen',
  Undo: 'Ongedaan maken',
  'Change undone.': 'Wijziging ongedaan gemaakt.',
  Redo: 'Opnieuw uitvoeren',
  'More map tools': 'Meer kaartgereedschap',
  'Change redone.': 'Wijziging opnieuw uitgevoerd.',
  'Set on map': 'Op de kaart zetten',
  'Set your start.': 'Stel je start in.',
  'Set your destination.': 'Stel je bestemming in.',
  'Enter a place, or paste coordinates.':
    'Voer een plek in of plak coördinaten.',
  'Enter a place or valid coordinates.':
    'Voer een plek of geldige coördinaten in.',
  'Round trip added. Check stops on divided roads.':
    'Terugweg toegevoegd. Controleer de tussenstops op wegen met gescheiden rijbanen.',
  'Link not copied. Copy it from your address bar.':
    'Link niet gekopieerd. Kopieer hem uit de adresbalk.',
  'Return to start': 'Terug naar de start',
  'Unnamed road': 'Naamloze weg',
  'Zoom in': 'Inzoomen',
  'Zoom out': 'Uitzoomen',
  'Plan your route': 'Plan je route',
  Points: 'Punten',
  'Add stop': 'Tussenstop toevoegen',
  Reverse: 'Omkeren',
  'Starting point': 'Beginpunt',
  'Choose on map': 'Op de kaart kiezen',
  'My location': 'Mijn locatie',
  'Add a stop': 'Een tussenstop toevoegen',
  'Drag to add a stop': 'Sleep om een tussenstop toe te voegen',
  'Add a stop here': 'Hier een tussenstop toevoegen',
  'Remove start': 'Start verwijderen',
  'Remove stop': 'Tussenstop verwijderen',
  'Remove destination': 'Bestemming verwijderen',
  'Move point': 'Punt verplaatsen',
  'Drag here to remove': 'Sleep hierheen om te verwijderen',
  'Release to remove': 'Laat los om te verwijderen',
  'Prefer main roads': 'Voorkeur voor hoofdwegen',
  Settings: 'Instellingen',
  // The main navigation's areas (src/app/AppNav.tsx).
  Main: 'Hoofdnavigatie',
  Plan: 'Plannen',
  Saved: 'Opgeslagen',
  More: 'Meer',
  'Loading…': 'Laden…',
  // Opening a saved route over unsaved work (src/app/SavedArea.tsx).
  'Open another route?': 'Een andere route openen?',
  'The route you are editing is not saved. Opening this one replaces it; Undo brings it back.':
    'De route die je bewerkt, is niet opgeslagen. Deze openen vervangt hem; Ongedaan maken haalt hem terug.',
  'Open route': 'Route openen',
  Units: 'Eenheden',
  'Map and points': 'Kaart en punten',
  'Fit route': 'Hele route tonen',
  'Set your start and destination.': 'Stel je start en bestemming in.',
  'Updating…': 'Bijwerken…',
  'Calculating…': 'Berekenen…',
  'Still waiting for the server…': 'Nog steeds wachten op de server…',
  'Calculation cancelled.': 'Berekening geannuleerd.',
  'Route ready.': 'Route klaar.',
  'Searching…': 'Zoeken…',
  'Reading file…': 'Bestand lezen…',
  'Choose a place.': 'Kies een plek.',
  'GPX download started.': 'Download van de GPX gestart.',
  'Download TCX with turns': 'TCX met afslagen downloaden',
  'Share TCX with turns': 'TCX met afslagen delen',
  'TCX download started.': 'Download van de TCX gestart.',
  'Download FIT with turns': 'FIT met afslagen downloaden',
  'Share FIT with turns': 'FIT met afslagen delen',
  'FIT download started.': 'Download van de FIT gestart.',
  'Download started, without elevation.': 'Download gestart, zonder hoogte.',
  'Not exported: the route changed meanwhile. Export it again.':
    'Niet geëxporteerd: de route is intussen gewijzigd. Exporteer hem opnieuw.',
  'Without elevation: open Elevation to include it.':
    'Zonder hoogte: open Hoogte om die mee te nemen.',
  'Course exported without turns: directions are not available now.':
    'Route geëxporteerd zonder afslagen: aanwijzingen zijn nu niet beschikbaar.',
  'Link copied.': 'Link gekopieerd.',
  'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.':
    'Link gekopieerd. Bij het openen wordt de route opnieuw berekend, en die kan afwijken van de geïmporteerde track; deel de GPX voor de exacte track.',
  '1 point far from the track was not imported.':
    '1 punt ver van de track is niet geïmporteerd.',
  '1 point past the 50-point limit was not imported.':
    '1 punt boven de limiet van 50 is niet geïmporteerd.',
  'Track aligned to the roads.': 'Track op de wegen gelegd.',
  'Keep the recorded track': 'De opgenomen track behouden',
  'Recorded track restored.': 'Opgenomen track hersteld.',
  'This route cannot be followed exactly in 1 place:':
    'Deze route kan op 1 plek niet precies worden gevolgd:',
  'The route could not be calculated along the imported track now. The imported track is kept.':
    'De route kon nu niet langs de geïmporteerde track worden berekend. De geïmporteerde track blijft staan.',
  'Route calculated along the imported track.':
    'Route berekend langs de geïmporteerde track.',
  'Route imported. Edits recalculate only the changed sections.':
    'Route geïmporteerd. Bewerkingen berekenen alleen de gewijzigde delen opnieuw.',
  'Finding directions…': 'Aanwijzingen zoeken…',
  'Directions not added: the road has changed. Calculate route to update it.':
    'Aanwijzingen niet toegevoegd: de weg is veranderd. Tik op Route berekenen om hem bij te werken.',
  'Directions unavailable for this track.':
    'Aanwijzingen niet beschikbaar voor deze track.',
  'Directions unavailable. Try again later.':
    'Aanwijzingen niet beschikbaar. Probeer het later opnieuw.',
  'Highlighted roads are local sections to review.':
    'Gemarkeerde wegen zijn lokale stukken om te controleren.',
  'Import GPX, FIT or TCX': 'GPX, FIT of TCX importeren',
  'Route points': 'Routepunten',
  'Round trip': 'Heen en terug',
  'Trip options': 'Reisopties',
  'More actions': 'Meer acties',
  'Route summary': 'Routeoverzicht',
  'Route details': 'Routedetails',
  "What's new": 'Nieuws',
  Import: 'Importeren',
  'Copy route link': 'Routelink kopiëren',
  'Copy link': 'Link kopiëren',
  'My road trip': 'Mijn tocht',
  'Interactive map': 'Interactieve kaart',
  'This route link is invalid. Start a new route below.':
    'Deze routelink is ongeldig. Begin hieronder een nieuwe route.',
  'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).':
    'Ongeldige coördinaten. Gebruik breedtegraad, lengtegraad (bijvoorbeeld: -22.90, -43.18).',
  'Could not calculate the route right now. Check the points or try again.':
    'De route kon nu niet worden berekend. Controleer de punten of probeer het opnieuw.',
  'The server did not answer correctly.':
    'De server gaf geen correct antwoord.',
  'Routing server unavailable. Please try again.':
    'Routeserver niet beschikbaar. Probeer het opnieuw.',
  'A round trip would exceed the 50-point limit.':
    'Heen en terug zou de limiet van 50 punten overschrijden.',
  'No address found. Try a nearby street, city, or coordinates.':
    'Geen adres gevonden. Probeer een straat in de buurt, een stad of coördinaten.',
  'Search returned invalid coordinates.':
    'De zoekdienst gaf ongeldige coördinaten.',
  'Address search unavailable. Try again later or paste coordinates.':
    'Adressen zoeken is niet beschikbaar. Probeer het later opnieuw of plak coördinaten.',
  'Choose a GPX smaller than 10 MB.': 'Kies een GPX kleiner dan 10 MB.',
  'Choose a file smaller than 10 MB.': 'Kies een bestand kleiner dan 10 MB.',
  'This file is not a valid GPX, TCX or FIT file.':
    'Dit bestand is geen geldig GPX-, TCX- of FIT-bestand.',
  'No track or route geometry found in this TCX.':
    'Geen track of route gevonden in deze TCX.',
  'No track or route geometry found in this FIT.':
    'Geen track of route gevonden in deze FIT.',
  'The TCX contains invalid coordinates.':
    'De TCX bevat ongeldige coördinaten.',
  'This ZIP has no GPX, TCX or FIT file.':
    'Deze ZIP bevat geen GPX-, TCX- of FIT-bestand.',
  'This file is not a valid FIT.': 'Dit bestand is geen geldige FIT.',
  'This FIT file is truncated.': 'Dit FIT-bestand is afgekapt.',
  'This FIT file is damaged (checksum mismatch).':
    'Dit FIT-bestand is beschadigd (controlesom klopt niet).',
  'This file has too many track points.':
    'Dit bestand heeft te veel trackpunten.',
  'Invalid route link. Your current route has been kept.':
    'Ongeldige routelink. Je huidige route is behouden.',
  'This file is not a valid GPX.': 'Dit bestand is geen geldige GPX.',
  'No track or route geometry found in this GPX.':
    'Geen track of route gevonden in deze GPX.',
  'GPX point without coordinates.': 'GPX-punt zonder coördinaten.',
  'The GPX contains invalid coordinates.':
    'De GPX bevat ongeldige coördinaten.',
  'OSRM returned an invalid route.': 'OSRM gaf een ongeldige route.',
  'Valhalla returned an invalid route.': 'Valhalla gaf een ongeldige route.',
  'No driving route connects these points.':
    'Met de auto is er geen route tussen deze punten.',
  'Use an HTTP(S) server URL without credentials, query or hash.':
    'Gebruik een HTTP(S)-server-URL zonder inloggegevens, query of hash.',
  'Use HTTPS for a server accessed from this site.':
    'Gebruik HTTPS voor een server die vanaf deze site wordt benaderd.',
  'This route link is invalid or too large.':
    'Deze routelink is ongeldig of te groot.',
  'This route link contains invalid points or options.':
    'Deze routelink bevat ongeldige punten of opties.',
  'No valid route geometry to export.': 'Geen geldige route om te exporteren.',
  'Name your route before saving.':
    'Geef je route een naam voor je hem opslaat.',
  'Valhalla could not find a route.': 'Valhalla kon geen route vinden.',
  'The search server returned an invalid response.':
    'De zoekserver gaf een ongeldig antwoord.',
  'Distance and average speed must be valid positive numbers.':
    'Afstand en gemiddelde snelheid moeten geldige positieve getallen zijn.',
  'Imported route': 'Geïmporteerde route',
  Depart: 'Vertrekken',
  Arrive: 'Aankomen',
  'U-turn': 'Keren',
  'Sharp right': 'Scherp rechtsaf',
  'Turn right': 'Rechtsaf',
  'Slight right': 'Flauw rechtsaf',
  Straight: 'Rechtdoor',
  Left: 'Links',
  Right: 'Rechts',
  'Slight left': 'Flauw linksaf',
  'Turn left': 'Linksaf',
  'Sharp left': 'Scherp linksaf',
  Continue: 'Doorgaan',
  Roundabout: 'Rotonde',
  'Leave roundabout': 'Rotonde verlaten',
  Ramp: 'Oprit',
  'Ramp left': 'Oprit links',
  'Ramp right': 'Oprit rechts',
  Exit: 'Afrit',
  'Exit left': 'Afrit links',
  'Exit right': 'Afrit rechts',
  'Keep left': 'Links aanhouden',
  'Keep right': 'Rechts aanhouden',
  'Keep straight': 'Rechtdoor blijven gaan',
  Merge: 'Invoegen',
  'Merge left': 'Links invoegen',
  'Merge right': 'Rechts invoegen',
  'Lock editing': 'Bewerken vergrendelen',
  'Unlock editing': 'Bewerken ontgrendelen',
  'Route locked. Map, export and sharing still work.':
    'Route vergrendeld. Kaart, export en delen werken nog.',
  'Route locked. Unlock editing to change it.':
    'Route vergrendeld. Ontgrendel het bewerken om hem te wijzigen.',
  'Editing unlocked.': 'Bewerken ontgrendeld.',
  Daylight: 'Daglicht',
  'Route coloring': 'Routekleur',
  Elevation: 'Hoogte',
  'No significant climbs on this route.':
    'Geen noemenswaardige klimmen op deze route.',
  max: 'max.',
  Hardest: 'Zwaarste',
  'Check: tunnel or bridge?': 'Controleer: tunnel of brug?',
  'Loading elevation…': 'Hoogte laden…',
  'Grade loaded.': 'Helling geladen.',
  'Surface loaded.': 'Wegdek geladen.',
  'Crossings loaded.': 'Passages geladen.',
  'Shoulder loaded.': 'Vluchtstrook geladen.',
  'Attention loaded.': 'Let op geladen.',
  'Elevation unavailable.': 'Hoogte niet beschikbaar.',
  'Elevation unavailable. Try again.':
    'Hoogte niet beschikbaar. Probeer het opnieuw.',
  'Elevation service returned an invalid response.':
    'De hoogtedienst gaf een ongeldig antwoord.',
  'No elevation data for this route.': 'Geen hoogtegegevens voor deze route.',
  'Elevation estimated from terrain.':
    'Hoogte geschat op basis van het terrein.',
  'Recorded in the imported file.': 'Opgenomen in het geïmporteerde bestand.',
  'Elevation here': 'Hoogte hier',
  Surface: 'Wegdek',
  'Valhalla returned an invalid response.':
    'Valhalla gaf een ongeldig antwoord.',
  'Loading surface…': 'Wegdek laden…',
  'Surface unavailable.': 'Wegdek niet beschikbaar.',
  'Road data usage limit reached. Try again later.':
    'Gebruikslimiet voor weggegevens bereikt. Probeer het later opnieuw.',
  Paved: 'Verhard',
  Unpaved: 'Onverhard',
  Unknown: 'Onbekend',
  'No elevation data here.': 'Geen hoogtegegevens hier.',
  'Elevation data: Copernicus DEM GLO-90 via Open-Meteo':
    'Hoogtegegevens: Copernicus DEM GLO-90 via Open-Meteo',
  'Route marks': 'Routemarkeringen',
  'Direction arrows': 'Richtingspijlen',
  'Weather on the map': 'Weer op de kaart',
  Grade: 'Helling',
  'Steep descent (8%+)': 'Steile afdaling (8%+)',
  'Descent (3–8%)': 'Afdaling (3–8%)',
  'Flat (under 3%)': 'Vlak (onder 3%)',
  'Climb (3–8%)': 'Klim (3–8%)',
  'Steep climb (8%+)': 'Steile klim (8%+)',
  None: 'Geen',
  Day: 'Dag',
  Twilight: 'Schemering',
  Dark: 'Donker',
  'Choose a departure date': 'Kies een vertrekdatum',
  'Simulate route': 'Route simuleren',
  Simulate: 'Simuleren',
  'See how the route will go, without using your location.':
    'Bekijk hoe de route verloopt, zonder je locatie te gebruiken.',
  Play: 'Afspelen',
  Pause: 'Pauzeren',
  'Playback speed': 'Afspeelsnelheid',
  'Position along the route': 'Positie langs de route',
  'Very high UV': 'Zeer hoge uv',
  'Extreme UV': 'Extreme uv',
  Departure: 'Vertrek',
  Sunrise: 'Zonsopkomst',
  Sunset: 'Zonsondergang',
  Distance: 'Afstand',
  Time: 'Tijd',
  Arrival: 'Aankomst',
  Start: 'Start',
  Destination: 'Bestemming',
  Via: 'Via',
  // Recorded activities (#156).
  'Recorded activity': 'Opgenomen activiteit',
  // Share image (#45).
  'Route image': 'Routeafbeelding',
  'For messages and social media': 'Voor berichten en sociale media',
  'Share image': 'Afbeelding delen',
  'Preview of the image': 'Voorbeeld van de afbeelding',
  Format: 'Formaat',
  'Day and departure': 'Dag en vertrek',
  'The departure and the expected arrival':
    'Het vertrek en de verwachte aankomst',
  'Start and destination': 'Start en bestemming',
  'Start and end': 'Begin en einde',
  'The meeting point and where the route ends':
    'Het ontmoetingspunt en waar de route eindigt',
  'Hide them to keep 500 m around each private':
    'Verberg ze om 500 m rond beide privé te houden',
  'Weather on the way': 'Weer onderweg',
  'The forecast Weather shows for this departure':
    'De verwachting die Weer voor dit vertrek toont',
  'Open Weather with a departure to include it':
    'Open Weer met een vertrek om het mee te nemen',
  Climbs: 'Klimmen',
  'Time in each speed band and the top speed':
    'Tijd in elke snelheidszone en de topsnelheid',
  'Health data: average, highest and time in each band':
    'Gezondheidsgegevens: gemiddelde, hoogste en tijd in elke zone',
  'Average and time in each band': 'Gemiddelde en tijd in elke zone',
  'From the elevation profile': 'Uit het hoogteprofiel',
  'This route has no climbs to show':
    'Deze route heeft geen klimmen om te tonen',
  'Open Elevation to include them': 'Open Hoogte om ze mee te nemen',
  'Message sent with it': 'Bericht dat wordt meegestuurd',
  'This route is too large for the page address. Reloading the page may lose your changes.':
    'Deze route is te groot voor het adres van de pagina. Als je de pagina opnieuw laadt, kun je wijzigingen kwijtraken.',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route or export a file.':
    'Deze route is te groot voor het adres van de pagina. Als je de pagina opnieuw laadt, kun je wijzigingen kwijtraken: sla de route op of exporteer een bestand.',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route.':
    'Deze route is te groot voor het adres van de pagina. Als je de pagina opnieuw laadt, kun je wijzigingen kwijtraken: sla de route op.',
  'This route is too large for the page address. Reloading the page may lose your changes: export a file.':
    'Deze route is te groot voor het adres van de pagina. Als je de pagina opnieuw laadt, kun je wijzigingen kwijtraken: exporteer een bestand.',
  'Reloading may lose this route': 'Opnieuw laden kan deze route wissen',
  'This route is too long for a link. Share the file instead.':
    'Deze route is te lang voor een link. Deel in plaats daarvan het bestand.',
  'Link not copied: route too long. Share the file instead.':
    'Link niet gekopieerd: route te lang. Deel in plaats daarvan het bestand.',
  'Dismiss notification': 'Melding sluiten',
  'The link opens the route with its start and destination.':
    'De link opent de route met start en bestemming.',
  'With its start and destination hidden, the route is too short to draw.':
    'Met start en bestemming verborgen is de route te kort om te tekenen.',
  'The image is made on this device. Only the map tiles of its view are loaded; nothing else is sent.':
    'De afbeelding wordt op dit apparaat gemaakt. Alleen de kaarttegels van de weergave worden geladen; verder wordt er niets verstuurd.',
  Share: 'Delen',
  Download: 'Downloaden',
  'Expected arrival': 'Verwachte aankomst',
  'On the way': 'Onderweg',
  Invitation: 'Uitnodiging',
  'no rain expected': 'geen regen verwacht',
  'Avg. heart rate': 'Gem. hartslag',
  'Avg. power': 'Gem. vermogen',
  'Avg. cadence': 'Gem. cadans',
  'Avg. temperature': 'Gem. temperatuur',
  'time in each band': 'tijd in elke zone',
  'Making the image…': 'Afbeelding maken…',
  'The image could not be made.': 'De afbeelding kon niet worden gemaakt.',
  'Image download started.': 'Download van de afbeelding gestart.',
  'Image download started. Its map is missing or incomplete.':
    'Download van de afbeelding gestart. De kaart ontbreekt of is onvolledig.',
  'Image shared. Its map is missing or incomplete.':
    'Afbeelding gedeeld. De kaart ontbreekt of is onvolledig.',
  'Moving time': 'Bewegingstijd',
  'Heart rate': 'Hartslag',
  Cadence: 'Cadans',
  Power: 'Vermogen',
  Temperature: 'Temperatuur',
  Climb: 'Klim',
  'Values shown': 'Getoonde waarden',
  HR: 'HS',
  'L/R': 'L/R',
  'Grd.': 'Hel.',
  'Power balance': 'Vermogensbalans',
  'Spd.': 'Snelh.',
  'Cad.': 'Cad.',
  'Pwr.': 'Verm.',
  'Alt.': 'Hgt.',
  Clock: 'Klok',
  'Time of day': 'Tijdstip',
  Altitude: 'Hoogte',
  'Highest point': 'Hoogste punt',
  'Max. speed': 'Max. snelheid',
  'Max. HR': 'Max. hartslag',
  'Max. cadence': 'Max. cadans',
  'Max. power': 'Max. vermogen',
  Speed: 'Snelheid',
  Charts: 'Grafieken',
  'Not recorded in this activity': 'Niet opgenomen in deze activiteit',
  'Too little variation to color': 'Te weinig verschil om te kleuren',
  'Use as route': 'Als route gebruiken',
  'Close activity': 'Activiteit sluiten',
  'Play activity': 'Activiteit afspelen',
  'Times and sensor values are read on this device only and are not saved.':
    'Tijden en sensorwaarden worden alleen op dit apparaat gelezen en niet opgeslagen.',
  'Activity opened. Its times and values stay on this device.':
    'Activiteit geopend. De tijden en waarden blijven op dit apparaat.',
  'Activity closed. The planned route is as you left it.':
    'Activiteit gesloten. De geplande route is zoals je hem achterliet.',
  // Print route (#25).
  'Print route': 'Route printen',
  Booklet: 'Boekje',
  Pocket: 'Zakformaat',
  Map: 'Kaart',
  Gray: 'Grijs',
  Line: 'Lijn',
  Color: 'Kleur',
  'Turn by turn': 'Stap voor stap',
  'Directions are not available for this route':
    'Aanwijzingen zijn niet beschikbaar voor deze route',
  'Loads the directions, as the Itinerary does':
    'Laadt de aanwijzingen, net als het tabblad Aanwijzingen',
  'Drawing the maps…': 'Kaarten tekenen…',
  'Loading directions…': 'Aanwijzingen laden…',
  'PDF made without turns: directions are not available now.':
    'PDF gemaakt zonder afslagen: aanwijzingen zijn nu niet beschikbaar.',
  '1 sheet, 8 pages': "1 vel, 8 pagina's",
  descent: 'daling',
  'Elevation profile': 'Hoogteprofiel',
  Point: 'Punt',
  Passage: 'Doorkomst',
  Roads: 'Wegen',
  'Times at the average speed of': 'Tijden bij de gemiddelde snelheid van',
  'no stops': 'zonder stops',
  Instruction: 'Aanwijzing',
  'The directions follow traffic rules.':
    'De aanwijzingen volgen de verkeersregels.',
  'The forecast changes: check it again before leaving.':
    'De verwachting verandert: bekijk die nog eens voor je vertrekt.',
  Notes: 'Notities',
  Printed: 'Geprint op',
  'Making the PDF…': 'PDF maken…',
  // Crossings (#39).
  Crossings: 'Passages',
  Bridge: 'Brug',
  Tunnel: 'Tunnel',
  Ferry: 'Veerboot',
  Toll: 'Tol',
  Gate: 'Hek',
  Border: 'Grens',
  bridge: 'brug',
  bridges: 'bruggen',
  tunnel: 'tunnel',
  tunnels: 'tunnels',
  ferry: 'veerboot',
  ferries: 'veerboten',
  toll: 'tolpunt',
  tolls: 'tolpunten',
  gate: 'hek',
  gates: 'hekken',
  border: 'grens',
  borders: 'grenzen',
  'Loading crossings…': 'Passages laden…',
  'Crossings unavailable.': 'Passages niet beschikbaar.',
  'No connection. The crossings will load when the connection returns.':
    'Geen verbinding. De passages worden geladen als de verbinding terug is.',
  'No crossing mapped on this route.':
    'Geen passage in kaart gebracht op deze route.',
  Attention: 'Let op',
  'Steep grade (8%+)': 'Steile helling (8%+)',
  'No surface data': 'Geen gegevens over het wegdek',
  'Grades not checked: elevation unavailable.':
    'Hellingen niet gecontroleerd: hoogte niet beschikbaar.',
  'Steep grades, unpaved roads and the dark':
    'Steile hellingen, onverharde wegen en het donker',
  'No steep, unpaved or dark stretch on this route.':
    'Geen steil, onverhard of donker stuk op deze route.',
  'No steep or unpaved stretch on this route.':
    'Geen steil of onverhard stuk op deze route.',
  Shoulder: 'Vluchtstrook',
  'With shoulder': 'Met vluchtstrook',
  'Not mapped': 'Niet in kaart gebracht',
  'No shoulder mapped on this route.':
    'Geen vluchtstrook in kaart gebracht op deze route.',
  'Loading shoulders…': 'Vluchtstroken laden…',
  'Shoulders unavailable.': 'Vluchtstroken niet beschikbaar.',
  'Shoulders are not available for a route this long.':
    "Vluchtstroken zijn niet beschikbaar voor zo'n lange route.",
  'Surface is not available for a route this long.':
    "Het wegdek is niet beschikbaar voor zo'n lange route.",
  'Crossings are not available for a route this long.':
    "Passages zijn niet beschikbaar voor zo'n lange route.",
  'No connection. The shoulders will load when the connection returns.':
    'Geen verbinding. De vluchtstroken worden geladen als de verbinding terug is.',
  'A booklet or pocket book, as a PDF': 'Een boekje of zakformaat, als PDF',
  'Open Elevation to include it': 'Open Hoogte om het mee te nemen',
  'Scan to open the route': 'Scan om de route te openen',
  sunset: 'zonsondergang',
  'from North': 'uit het noorden',
  'from North-east': 'uit het noordoosten',
  'from East': 'uit het oosten',
  'from South-east': 'uit het zuidoosten',
  'from South': 'uit het zuiden',
  'from South-west': 'uit het zuidwesten',
  'from West': 'uit het westen',
  'from North-west': 'uit het noordwesten',
  'Both sides, folded in half.': 'Dubbelzijdig, in het midden gevouwen.',
  'Front only: fold, cut the middle, fold into a book.':
    'Alleen de voorkant: vouwen, in het midden knippen, tot boekje vouwen.',
  'Arrows: where the wind blows, thicker when stronger.':
    'Pijlen: waar de wind heen waait, dikker bij meer wind.',
  'The PDF could not be made.': 'De PDF kon niet worden gemaakt.',
  'PDF download started.': 'Download van de PDF gestart.',
  'PDF download started. A map in it is missing or incomplete.':
    'Download van de PDF gestart. Een kaart ontbreekt of is onvolledig.',
  'PDF shared. A map in it is missing or incomplete.':
    'PDF gedeeld. Een kaart ontbreekt of is onvolledig.',
  'more cards: print as Booklet': 'meer weerkaarten: print als Boekje',
  'more steps: print as Booklet': 'meer stappen: print als Boekje',
  'more stretches: print as Booklet': 'meer stukken: print als Boekje',
  Stretch: 'Stuk',
  'Grades and surface not loaded.': 'Hellingen en wegdek niet geladen.',
  'Grades not loaded.': 'Hellingen niet geladen.',
  'Surface not loaded.': 'Wegdek niet geladen.',
  'Tap Attention in the panel to include it':
    'Tik op Let op in het paneel om het mee te nemen',
  'Surface, crossings and shoulders are printed once loaded on the map.':
    'Wegdek, passages en vluchtstroken worden geprint zodra ze op de kaart zijn geladen.',
  Experimental: 'Experimenteel',
};
const patterns: Words['patterns'] = [
  [/^Edit favorite: (.+)$/, (name) => `Favoriet bewerken: ${name}`],
  [/^Delete favorite: (.+)$/, (name) => `Favoriet verwijderen: ${name}`],
  // The favorites an Undo brings back, and those it could not.
  [
    /^(?:Favorite|(\d+) favorites) deleted\.( Another could not be deleted\.)?$/,
    (n, failed) =>
      `${n ? `${n} favorieten verwijderd` : 'Favoriet verwijderd'}.${failed ? ' Een andere kon niet worden verwijderd.' : ''}`,
  ],
  [
    /^(?=.)(?:(\d+) favorites? restored\.)?(?: ?Could not restore, name in use: (.+?)\.)?(?: ?Could not restore, storage failed: (.+)\.)?$/,
    (n, taken, failed) =>
      [
        n && `${n} ${n === '1' ? 'favoriet' : 'favorieten'} hersteld.`,
        taken && `Niet hersteld, naam al in gebruik: ${taken}.`,
        failed && `Niet hersteld, opslaan mislukt: ${failed}.`,
      ]
        .filter(Boolean)
        .join(' '),
  ],
  [
    /^Imported (1 route|\d+ routes)(?: and (1 favorite|\d+ favorites))?\. Existing names were kept\.( Newer changes on your account, deletions included, prevail\.)?$/,
    (routes, favorites, account) => {
      const n = (text: string) => text.split(' ')[0];
      const r = `${n(routes)} ${n(routes) === '1' ? 'route' : 'routes'}`;
      const f =
        favorites &&
        `${n(favorites)} ${n(favorites) === '1' ? 'favoriet' : 'favorieten'}`;
      const a = account
        ? ' Nieuwere wijzigingen in het account gaan voor, ook verwijderingen.'
        : '';
      return `${f ? `${r} en ${f}` : r} geïmporteerd. Bestaande namen zijn behouden.${a}`;
    },
  ],
  [/^Stop (\d+)$/, (n) => `Tussenstop ${n}`],
  // The share image's weather line (#45).
  [/^rain possible around (.+)$/, (time) => `rond ${time} kans op regen`],
  // The wind's strength and relation to the route (`windText`).
  [
    /^(Light|Moderate|Strong|Very strong)(?: to (moderate|strong|very strong))? (headwind|tailwind|crosswind|wind)(, direction unavailable)?$/,
    (low, high, wind, unavailable) => {
      const strength: Record<string, string> = {
        light: 'zwakke',
        moderate: 'matige',
        strong: 'sterke',
        'very strong': 'zeer sterke',
      };
      const kind: Record<string, string> = {
        headwind: 'tegenwind',
        tailwind: 'meewind',
        crosswind: 'zijwind',
        wind: 'wind',
      };
      const from = strength[low.toLowerCase()];
      return `${from.charAt(0).toUpperCase()}${from.slice(1)}${high ? ` tot ${strength[high]}` : ''} ${kind[wind]}${unavailable ? ', richting niet beschikbaar' : ''}`;
    },
  ],
  [/^headwind around (.+)$/, (time) => `tegenwind rond ${time}`],
  // The sign at a maneuver (#135): its first destination and exit number.
  [/^toward (.+)$/, (place) => `richting ${place}`],
  [/^Exit ([0-9][0-9A-Za-z-]*)$/, (n) => `Afrit ${n}`],
  // Spoken directions (`src/navigation-voice.ts`): distance words and the
  // maneuver's own translation, with its verb first.
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you will arrive\.$/,
    (d) => `Over ${spokenDistance(d)} bereik je je bestemming.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you reach (.+)\.$/,
    (d, stop) => `Over ${spokenDistance(d)} bereik je ${spokenStop(stop)}.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), (.+?)(?: onto (.+))?\.$/,
    (d, instruction, road) =>
      `${spokenInstruction(instruction, `over ${spokenDistance(d)}`)}${onto(instruction, road)}.`,
  ],
  [
    /^(.+?)(?: onto (.+))? now\.$/,
    (instruction, road) =>
      `${spokenInstruction(instruction, 'nu')}${onto(instruction, road)}.`,
  ],
  [
    /^Contains modified Copernicus Sentinel data (2016 & 2017|2025)$/,
    (year) =>
      `Bevat gewijzigde Copernicus Sentinel-gegevens van ${year.replace('&', 'en')}`,
  ],
  [/^Open saved route: (.*?)$/, (n) => `Opgeslagen route openen: ${n}`],
  [/^Delete saved route: (.*?)$/, (n) => `Opgeslagen route verwijderen: ${n}`],

  [
    // Numbers and units are joined by a no-break space (`withUnit`): \s.
    /^(.*?)\s(km\/h|mph), no stops$/,
    (n, u) => `${n}\u00a0${u}, zonder stops`,
  ],
  [/^Location of point (\d+)$/, (n) => `Plek van punt ${n}`],
  [/^Clear location of point (\d+)$/, (n) => `Plek van punt ${n} wissen`],
  [/^Results for point (\d+)$/, (n) => `Resultaten voor punt ${n}`],
  [/^Search of point (\d+)$/, (n) => `Zoeken voor punt ${n}`],
  [
    /^Set (the start|the destination|stop (\d+)) on the map$/,
    (p, n) =>
      `Zet ${n ? `tussenstop ${n}` : p === 'the start' ? 'de start' : 'de bestemming'} op de kaart`,
  ],

  [
    /^Avoiding unpaved roads adds (.+)\.$/,
    (distance) =>
      `Onverharde wegen vermijden maakt de route ${distance} langer.`,
  ],
  [/^(.+) in the dark$/, (distance) => `${distance} in het donker`],
  [
    /^(Steep|Unpaved) (in|for) ([\d.,].*)$/,
    (kind, when, distance) =>
      `${when === 'in' ? 'Over' : 'Nog'} ${distance} ${kind === 'Steep' ? 'steil' : 'onverhard'}`,
  ],
  [
    /^(\d+) steep grades?$/,
    (n) => `${n} ${n === '1' ? 'steile helling' : 'steile hellingen'}`,
  ],
  [/^([\d.,].*) unpaved$/, (distance) => `${distance} onverhard`],
  [
    /^([\d.,].*) without surface data$/,
    (distance) => `${distance} zonder gegevens over het wegdek`,
  ],
  [/^([\d.,\s]+) requests$/, (n) => `${n} verzoeken`],
  [
    /^The last route came from (.+), the fallback\.$/,
    (router) => `De laatste route kwam van ${router}, de reserve.`,
  ],
  [
    /^The last route came from (.+)\.$/,
    (router) => `De laatste route kwam van ${router}.`,
  ],
  [
    /^Shoulder: (.+) of the route \((.+)\); the rest not mapped\.$/,
    (share, length) =>
      `Vluchtstrook: ${share} van de route (${length}); de rest is niet in kaart gebracht.`,
  ],
  [
    /^Leave by (.+) to arrive before sunset\.$/,
    (time) =>
      `Vertrek uiterlijk ${moment(time)} om voor zonsondergang aan te komen.`,
  ],
  [
    /^Daylight at the start from (.+)\.$/,
    (time) => `Daglicht bij de start vanaf ${time}.`,
  ],
  [
    /^UV (\d+(?:–\d+)?) · (Low|Moderate|High|Very high|Extreme)$/,
    (value, category) =>
      `UV ${value} · ${({ Low: 'laag', Moderate: 'matig', High: 'hoog', 'Very high': 'zeer hoog', Extreme: 'extreem' } as Record<string, string>)[category]}`,
  ],
  [
    /^(\S+\s(?:km|mi)) of (\S+\s(?:km|mi))$/,
    (done, all) => `${done} van ${all}`,
  ],
  // Recorded activities (#156).
  [/^max\. (.+)$/, (value) => `max. ${value}`],
  [
    /^avg\. (.+) · max\. (.+)$/,
    (average, max) => `gem. ${average} · max. ${max}`,
  ],
  [/^Under (.+)$/, (value) => `Minder dan ${value}`],
  [/^(.+) and over$/, (value) => `${value} of meer`],
  [
    /^(\S+)\s(bpm|W), max\. (\S+)$/,
    (n, unit, max) => `${n}\u00a0${unit}, max. ${max}`,
  ],
  [/^Stop of (\d+) min skipped$/, (n) => `Stop van ${n} min overgeslagen`],
  [/^total (.+)$/, (value) => `totaal ${value}`],
  // Sunset and sunrise ahead while navigating, on screen and spoken.
  [/^Sunset in (\d+) min$/, (n) => `Zonsondergang over ${n}\u00a0min`],
  [/^Sunrise in (\d+) min$/, (n) => `Zonsopkomst over ${n}\u00a0min`],
  [
    /^Sunset in (\d+) minutes?\.$/,
    (n) =>
      `De zon gaat over ${n === '1' ? 'een minuut' : `${n} minuten`} onder.`,
  ],
  [/^About (-?[\d.,\s]+\s(?:m|ft))$/, (value) => `Ongeveer ${value}`],
  [
    /^Min (.+) · Max (.+) · Avg (.+)$/,
    (min, max, avg) => `Min. ${min} · Max. ${max} · Gem. ${avg}`,
  ],
  [
    /^(.+) · (.+) · Gain so far (.+) · Loss so far (.+)$/,
    (at, ele, up, down) =>
      `${at} · ${ele} · Stijging tot nu ${up} · Daling tot nu ${down}`,
  ],
  [
    /^Elevation gain (.+) · Elevation loss (.+)$/,
    (up, down) => `Stijging ${up} · Daling ${down}`,
  ],
  [
    /^Finding directions… (\d+)\/(\d+)$/,
    (a, b) => `Aanwijzingen zoeken… ${a}/${b}`,
  ],
  [
    /^(Weather|Elevation) usage limit reached\. Try again in (\d+)(s| min| h)\.$/,
    (kind, n, unit) =>
      `Gebruikslimiet voor ${kind === 'Weather' ? 'het weer' : 'de hoogte'} bereikt. Probeer het over ${wait(n, unit)} opnieuw.`,
  ],
  [/^Recalculate in (\d+) s$/, (n) => `Herberekenen over ${n}\u00a0s`],
  // The account's last sync and its request limits (src/app/account/).
  [/^Synced at (.+)$/, (time) => `Gesynchroniseerd om ${time}`],
  [
    /^([\d.,\s]+|< 1) KB of ([\d.,\s]+) KB$/,
    (used, limit) => `${used}\u00a0KB van ${limit}\u00a0KB`,
  ],
  [
    /^less than 1 KB of ([\d.,\s]+) KB$/,
    (limit) => `minder dan 1\u00a0KB van ${limit}\u00a0KB`,
  ],
  [
    /^(\d+) items could not be read here and are in the file as stored\.$/,
    (n) =>
      `${n} items konden hier niet worden gelezen en staan in het bestand zoals ze waren opgeslagen.`,
  ],
  [
    /^(\d+) items only on this device$/,
    (n) => `${n} items alleen op dit apparaat`,
  ],
  [
    /^(\d+) routes only on this device$/,
    (n) => `${n} routes alleen op dit apparaat`,
  ],
  [
    /^(\d+) places only on this device$/,
    (n) => `${n} plekken alleen op dit apparaat`,
  ],
  [
    /^(\d+) routes on the account could not be read$/,
    (n) => `${n} routes in het account konden niet worden gelezen`,
  ],
  [
    /^(\d+) places on the account could not be read$/,
    (n) => `${n} plekken in het account konden niet worden gelezen`,
  ],
  [
    /^(\d+) items on the account could not be read$/,
    (n) => `${n} items in het account konden niet worden gelezen`,
  ],
  [/^Last checked at (.+)$/, (time) => `Laatst gecontroleerd om ${time}`],
  [
    /^Last checked on (.+) at (.+)$/,
    (date, time) => `Laatst gecontroleerd op ${date} om ${time}`,
  ],
  [/^Sync warning: (.*?)$/, (n) => `Synchronisatiewaarschuwing: ${n}`],
  [/^Last synced at (.+)$/, (time) => `Laatst gesynchroniseerd om ${time}`],
  [
    /^Last synced on (.+) at (.+)$/,
    (date, time) => `Laatst gesynchroniseerd op ${date} om ${time}`,
  ],
  [
    /^Synced on (.+) at (.+)$/,
    (date, time) => `Gesynchroniseerd op ${date} om ${time}`,
  ],
  // New code's countdown, and its notice, which ends with a period.
  [
    /^New code in (\d+)s(\.?)$/,
    (n, end) => `Nieuwe code over ${n}\u00a0s${end}`,
  ],
  [
    /^Too many codes were requested\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) =>
      `Er zijn te veel codes aangevraagd. Probeer het over ${wait(n, unit)} opnieuw.`,
  ],
  [
    /^Too many attempts\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `Te veel pogingen. Probeer het over ${wait(n, unit)} opnieuw.`,
  ],
  [/^Step (\d+) of (\d+)$/, (a, b) => `Stap ${a} van ${b}`],
  [/^(\d) of (\d)$/, (a, b) => `${a} van ${b}`],
  [
    /^We sent a code to (.+)\. It is valid for 10 minutes\.$/,
    (email) =>
      `We hebben een code gestuurd naar ${email}. Hij is 10 minuten geldig.`,
  ],
  [/^Climbs \((\d+)\)$/, (n) => `Klimmen (${n})`],
  [/^Roundabout, exit (\d+)$/, (n) => `Rotonde, ${n}e afslag`],
  [
    /^Weather sampled at (\d+) of (\d+) stops\.$/,
    (a, b) => `Weer bekeken bij ${a} van ${b} routepunten.`,
  ],
  [/^Point (\d+)$/, (n) => `Punt ${n}`],
  [
    /^Move the map to place point (\d+)$/,
    (n) => `Verschuif de kaart om punt ${n} te plaatsen`,
  ],
  [
    /^(\d+) more samples? here(, none worse)?$/,
    (n, none) =>
      `Nog ${n} ${n === '1' ? 'meting' : 'metingen'} hier${none ? ', geen slechtere' : ''}`,
  ],
  [/^(\d+) of (\d+) with alerts$/, (a, b) => `${a} van ${b} met waarschuwing`],
  [
    /^(\d+) points far from the track were not imported\.$/,
    (n) => `${n} punten ver van de track zijn niet geïmporteerd.`,
  ],
  [
    /^(\d+) points past the 50-point limit were not imported\.$/,
    (n) => `${n} punten boven de limiet van 50 zijn niet geïmporteerd.`,
  ],
  [
    /^(Route ready\. )?Off the road: (.*?)\.( The route uses the nearest road\.)?$/,
    (ready, p, nearest) =>
      `${ready ? 'Route klaar. ' : ''}Niet aan de weg: ${p.replaceAll('point ', 'punt ')}.${nearest ? ' De route gebruikt de dichtstbijzijnde weg.' : ''}`,
  ],
  [
    /^Route imported, without (\d+) points? of the file\. Edits recalculate only the changed sections\.$/,
    (n) =>
      `Route geïmporteerd, zonder ${n} ${n === '1' ? 'punt' : 'punten'} van het bestand. Bewerkingen berekenen alleen de gewijzigde delen opnieuw.`,
  ],

  [/^1 local road section · (.+)$/, (d) => `1 stuk lokale weg · ${d}`],
  [
    /^This route cannot be followed exactly in (\d+) places:$/,
    (n) => `Deze route kan op ${n} plekken niet precies worden gevolgd:`,
  ],
  [
    /^(\d+) local road sections · (.+)$/,
    (n, d) => `${n} stukken lokale weg · ${d}`,
  ],
  [/^Itinerary \((\d+)\)$/, (n) => `Aanwijzingen (${n})`],

  [/^(\d+) points$/, (n) => `${n} punten`],
  [/^(\d+) points at this place$/, (n) => `${n} punten op deze plek`],
  [/^(\d+) points close together$/, (n) => `${n} punten dicht bij elkaar`],
  [/^See the (\d+) points$/, (n) => `De ${n} punten bekijken`],
  [/^(\d+) crossings here$/, (n) => `${n} passages hier`],
  [/^(\d+) instructions$/, (n) => `${n} aanwijzingen`],
  [
    /^(\d+) stretch(?:es)?(; grades and surface once loaded)?$/,
    (n, partial) =>
      `${n} ${n === '1' ? 'stuk' : 'stukken'}${partial ? '; hellingen en wegdek zodra ze zijn geladen' : ''}`,
  ],
  [
    /^(\d+) (sheet|sheets), (\d+) pages$/,
    (n, sheets, pages) =>
      `${n} ${sheets === 'sheet' ? 'vel' : 'vellen'}, ${pages} pagina's`,
  ],
  [/^at ([\d.,]+\s(?:km\/h|mph))$/, (speed) => `met ${speed}`],
  [/^Set point (\d+)\.$/, (n) => `Stel punt ${n} in.`],
  [/^Stop · (.+)$/, (at) => `Tussenstop · ${at}`],
  [/^Select point (\d+)$/, (n) => `Punt ${n} selecteren`],
  [/^Remove point (\d+)$/, (n) => `Punt ${n} verwijderen`],
  [/^Move point (\d+)$/, (n) => `Punt ${n} verplaatsen`],
  [/^(\d+)\. (Start|Destination|Via)$/, (n, kind) => `${n}. ${nl[kind]}`],
];
/** A time of the day, or a date with it, as when something happens. */
const moment = (time: string) =>
  /^\d{1,2}:/.test(time) ? `om ${time}` : `op ${time}`;
/** The road a maneuver leads to, or goes on along: "naar Kerkstraat", "op N201". */
const onto = (instruction: string, road: string | undefined) =>
  road
    ? ` ${/^(?:continue|straight|keep straight|merge(?: left| right)?)$/i.test(instruction) ? 'op' : 'naar'} ${road}`
    : '';
/** How long to wait, with the no-break space that goes before the unit. */
const wait = (n: string, unit: string) =>
  `${n}\u00a0${unit.trim() === 'h' ? 'uur' : unit.trim()}`;
/** A spoken distance: units stay singular after a number in Dutch. */
function spokenDistance(distance: string): string {
  const words: Record<string, string> = {
    meters: 'meter',
    kilometers: 'kilometer',
    feet: 'voet',
    miles: 'mijl',
  };
  return distance.replace(/[a-z]+$/, (w) => words[w] ?? w);
}
/** What a spoken arrival reaches, with the article of what the app named. */
function spokenStop(stop: string): string {
  if (stop === 'Return to start') return 'weer de start';
  if (stop === 'Stop') return 'een tussenstop';
  return translate(stop, 'nl-NL');
}
const ORDINALS = [
  'eerste',
  'tweede',
  'derde',
  'vierde',
  'vijfde',
  'zesde',
  'zevende',
  'achtste',
  'negende',
  'tiende',
];
/**
 * A maneuver instruction to be spoken: the verb the banner leaves out, when to
 * do it and the rest, as in "Sla over 400 meter rechtsaf".
 */
function spokenInstruction(instruction: string, when: string): string {
  const source = instruction.charAt(0).toUpperCase() + instruction.slice(1);
  const words = translate(source, 'nl-NL');
  const forms: [RegExp, (...found: string[]) => string][] = [
    [
      /^(?:(Scherp|Flauw) )?(rechts|links)(?:af)?$/i,
      (how, side) =>
        `Sla ${when} ${how ? `${how.toLowerCase()} ` : ''}${side.toLowerCase()}af`,
    ],
    [/^Rechtdoor(?: blijven gaan)?$/, () => `Ga ${when} rechtdoor`],
    [/^Doorgaan$/, () => `Ga ${when} verder`],
    [/^Neem de veerboot$/, () => `Neem ${when} de veerboot`],
    [/^Keren$/, () => `Keer ${when} om`],
    [
      /^(Links|Rechts) aanhouden$/,
      (side) => `Houd ${when} ${side.toLowerCase()} aan`,
    ],
    [
      /^(?:(Links|Rechts) )?invoegen$/i,
      (side) => `Voeg ${when} ${side ? `${side.toLowerCase()} ` : ''}in`,
    ],
    [/^Afrit (\d.*)$/, (n) => `Neem ${when} afrit ${n}`],
    [
      /^(Oprit|Afrit)(.*)$/,
      (what, side) => `Neem ${when} de ${what.toLowerCase()}${side}`,
    ],
    [/^Rotonde$/, () => `Ga ${when} de rotonde op`],
    [/^Rotonde verlaten$/, () => `Verlaat ${when} de rotonde`],
    [
      /^Rotonde, (\d+)e afslag$/,
      (n) =>
        `Neem ${when} op de rotonde de ${ORDINALS[Number(n) - 1] ?? `${n}e`} afslag`,
    ],
  ];
  for (const [form, say] of forms) {
    const found = form.exec(words);
    if (found) return say(...found.slice(1));
  }
  return `${when.charAt(0).toUpperCase()}${when.slice(1)}: ${words.charAt(0).toLowerCase()}${words.slice(1)}`;
}
export const dictionary: Words = { words: nl, patterns };
