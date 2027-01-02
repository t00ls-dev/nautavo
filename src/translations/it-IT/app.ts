import { translate, type Words } from '../../dictionary';

/**
 * The app in Italian, by its English source, with the title and the
 * description of every page, addressing the reader as "tu". Glossary (one term
 * per concept): Percorso is the route, Traccia the track of a file, Percorso TCX
 * or FIT the course; Indicazioni both the directions and the tab that lists
 * them, Svolte the turns a device announces. Partenza is the start and the
 * departure; Destinazione / Tappa are the other points. Altitudine is the
 * elevation, Dislivello its gain and loss, Salite the climbs and Pendenza the
 * grade; Fondo the surface, Attraversamenti the Crossings coloring (bridges,
 * tunnels, ferries), Banchina the shoulder, Attenzione the Attention notice,
 * Backup the saved routes and favorites file.
 */
const it: Record<string, string> = {
  // The titles and the descriptions of the pages (src/seo.ts).
  'Nautavo: Route Planner & GPX Export':
    'Nautavo: Pianificatore di percorsi ed esportazione GPX',
  'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, then print, share or download GPX.':
    'Pianifica percorsi su strade reali, importa GPX, FIT o TCX, rivedi attività, controlla meteo, altitudine e fondo, poi stampa, condividi o scarica il GPX.',
  'Nautavo: Route Planner': 'Nautavo: Pianificatore di percorsi',
  'Nautavo: Saved': 'Nautavo: Salvati',
  'Nautavo: My account': 'Nautavo: Account',
  'Nautavo: Settings': 'Nautavo: Impostazioni',
  'Nautavo: Route Planning & GPX Help':
    'Nautavo: Guida alla pianificazione e ai GPX',
  'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.':
    'Impara a pianificare e modificare percorsi, importare GPX, FIT e TCX, rivedere attività, leggere meteo, altitudine e fondo, stampare, navigare e condividere.',
  "Nautavo: What's New": 'Nautavo: Novità',
  'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.':
    "Scopri cosa è cambiato di recente in Nautavo: le principali novità e i miglioramenti del pianificatore e dell'esportazione GPX, con i mesi precedenti.",
  "Nautavo: What's New in December 2026": 'Nautavo: Novità di dicembre 2026',
  'The main changes in Nautavo in December 2026: the new home page, the account with sync, the address search, Attention, and a clearer map and weather.':
    "I principali cambiamenti di dicembre 2026: la nuova pagina iniziale, l'account con sincronizzazione, la ricerca di indirizzi, Attenzione, mappa e meteo.",
  "Nautavo: What's New in November 2026": 'Nautavo: Novità di novembre 2026',
  'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.':
    'Le novità di novembre 2026: la prima versione, la navigazione, i luoghi preferiti, le attività registrate, la stampa, gli attraversamenti e altro.',
  'Nautavo: A Komoot Alternative for Route Planning':
    "Nautavo: Un'alternativa a Komoot per pianificare percorsi",
  'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.':
    'Nautavo e Komoot a confronto: pianificazione dei percorsi, importazione di GPX, FIT e TCX, meteo, altitudine, stampa, navigazione e come passare.',
  'Nautavo: Route Planners Compared':
    'Nautavo: Pianificatori di percorsi a confronto',
  'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.':
    'Nautavo, Komoot, Strava, Ride with GPS e Plotaroute a confronto: pianificazione, importazione ed esportazione, meteo, altitudine, mappe offline e navigazione.',
  'Nautavo: How to Create a GPX File': 'Nautavo: Come creare un file GPX',
  'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.':
    'Crea un file GPX da un percorso pianificato sulla mappa: aggiungi punti, controlla il percorso ed esporta la traccia in GPX, o in TCX e FIT con le svolte.',
  'Nautavo: How to Plan a Cycling Route':
    'Nautavo: Come pianificare un percorso in bici',
  'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.':
    "Pianifica un percorso in bici su strade reali, controlla il meteo all'ora del passaggio, le salite, il fondo e gli attraversamenti, poi esporta o stampa.",
  'Nautavo: Privacy': 'Nautavo: Privacy',
  'What Nautavo keeps on your device and in your account, what it sends to routing, search, weather and map services, and how visits are counted.':
    "Cosa Nautavo conserva sul dispositivo e nell'account, cosa invia ai servizi di percorsi, ricerca, meteo e mappa e come vengono contate le visite.",
  'Nautavo: Terms of Use': "Nautavo: Termini d'uso",
  'The terms for using Nautavo: a route planner offered as it is, the account and its sync, map data and services, and the traffic rules on the way.':
    "I termini per usare Nautavo: un pianificatore di percorsi offerto così com'è, l'account e la sua sincronizzazione, i dati della mappa e le regole stradali.",
  Navigate: 'Naviga',
  'Start navigation': 'Avvia la navigazione',
  'End navigation': 'Termina la navigazione',
  End: 'Termina',
  // A waypoint of a file without a name.
  Stop: 'Tappa',
  Navigation: 'Navigazione',
  'Before you go': 'Prima di partire',
  'Navigation is still being tested and can go wrong, especially without signal. For long trips, you can':
    'La navigazione è ancora in prova e può sbagliare, soprattutto senza segnale. Per i viaggi lunghi puoi',
  'export the route': 'esportare il percorso',
  'to a navigation app.': "in un'app di navigazione.",
  'Continue navigation?': 'Continuare la navigazione?',
  'The page reloaded during navigation. Continue on the same route?':
    'La pagina si è ricaricata durante la navigazione. Continuare sullo stesso percorso?',
  'Continue navigation': 'Continua la navigazione',
  'Not now': 'Non ora',
  'Avoid handling the phone while moving: use a mount in view and check the route before you leave.':
    'Non toccare il telefono mentre ti muovi: usa un supporto ben visibile e controlla il percorso prima di partire.',
  'Keep this tab open and the screen on, or the browser stops following you.':
    'Tieni aperta questa scheda e lo schermo acceso, altrimenti il browser smette di seguirti.',
  "Don't show this notice again": 'Non mostrare più questo avviso',
  'Show the start notice': "Mostra l'avviso iniziale",
  'Off the route, a way back is recalculated when online; turn it off to follow the planned track exactly.':
    'Fuori percorso, con la connessione viene ricalcolato un ritorno; disattiva per seguire esattamente la traccia pianificata.',
  'Recalculate off route': 'Ricalcola fuori percorso',
  'Automatic recalculation on': 'Ricalcolo automatico attivo',
  'Turn off': 'Disattiva',
  Then: 'Poi',
  'You have arrived': 'Sei a destinazione',
  'Weak GPS signal': 'Segnale GPS debole',
  'Waiting for GPS': 'In attesa del GPS',
  'Route overview': 'Panoramica del percorso',
  'Re-center': 'Ricentra',
  'North up': 'Nord in alto',
  'Compass imprecise. Move the phone in a figure 8.':
    'Bussola imprecisa. Muovi il telefono disegnando un 8.',
  'This browser cannot draw the map. The panel still plans and exports the route.':
    'Questo browser non può disegnare la mappa. Il pannello pianifica ed esporta comunque il percorso.',
  'The map could not be loaded. The route still shows.':
    'Impossibile caricare la mappa. Il percorso resta visibile.',
  'Terrain Tiles by Mapzen on AWS Open Data':
    'Terrain Tiles di Mapzen su AWS Open Data',
  'Elevation sources: SRTM, GMTED2010, ETOPO1 and others':
    "Fonti dell'altitudine: SRTM, GMTED2010, ETOPO1 e altre",
  'This browser cannot draw the map. Follow the directions.':
    'Questo browser non può disegnare la mappa. Segui le indicazioni.',
  'Back to route': 'Torna al percorso',
  'Which way are you going?': 'In che direzione stai andando?',
  'Recalculate route': 'Ricalcola il percorso',
  'Recalculating…': 'Ricalcolo…',
  'Route recalculated': 'Percorso ricalcolato',
  'Could not recalculate the route': 'Impossibile ricalcolare il percorso',
  'Off the route': 'Fuori percorso',
  'You have arrived.': 'Sei a destinazione.',
  'You are off the route.': 'Sei fuori percorso.',
  'Back on the route.': 'Di nuovo sul percorso.',
  'Route recalculated.': 'Percorso ricalcolato.',
  'Navigation started.': 'Navigazione avviata.',
  'Speak the directions': 'Leggi le indicazioni ad alta voce',
  Development: 'Sviluppo',
  Build: 'Build',
  'Show Turnstile while it checks': 'Mostra Turnstile durante la verifica',
  'Voice on': 'Voce attiva',
  'Voice off': 'Voce disattivata',
  'Upcoming turns': 'Prossime svolte',
  Now: 'Ora',
  'Place or coordinates': 'Luogo o coordinate',
  'Your location is not available.': 'La tua posizione non è disponibile.',
  'Search is unavailable right now.':
    'La ricerca non è disponibile in questo momento.',
  'Choose the place from the search, or paste coordinates.':
    'Scegli il luogo dalla ricerca o incolla le coordinate.',
  Place: 'Luogo',
  'Edit favorite': 'Modifica preferito',
  'Shared without elevation.': 'Condiviso senza altitudine.',
  'Favorite saved on this device.': 'Preferito salvato su questo dispositivo.',
  'Could not save the favorite on this device.':
    'Impossibile salvare il preferito su questo dispositivo.',
  'This point': 'Questo punto',
  'E.g. Corner bakery': "Es. Panificio all'angolo",
  Icon: 'Icona',
  Home: 'Casa',
  Work: 'Lavoro',
  Favorite: 'Preferito',
  Save: 'Salva',
  Name: 'Nome',
  'Favorite deleted.': 'Preferito eliminato.',
  'Could not access favorites.': 'Impossibile accedere ai preferiti.',
  Backup: 'Backup',
  'Backup not saved': 'Backup non salvato',
  'Backup download started.': 'Download del backup avviato.',
  'Account data download started.': "Download dei dati dell'account avviato.",
  'Signed out on this device. Keep this page open: the account ends the session once you are online.':
    "Disconnesso da questo dispositivo. Tieni aperta questa pagina: l'account chiude la sessione appena torni online.",
  'Local route storage is blocked by another tab.':
    "L'archivio locale dei percorsi è bloccato da un'altra scheda.",
  'All data was read. Tap Save backup again.':
    'Tutti i dati sono stati letti. Tocca di nuovo Salva backup.',
  'Could not read all data. No backup was saved.':
    'Impossibile leggere tutti i dati. Nessun backup salvato.',
  'No favorites. Add one here.': 'Nessun preferito. Aggiungine uno qui.',
  'Add favorite': 'Aggiungi preferito',
  'Favorite places': 'Luoghi preferiti',
  Favorites: 'Preferiti',
  'Name the favorite before saving.':
    'Dai un nome al preferito prima di salvarlo.',
  'Invalid favorite place.': 'Luogo preferito non valido.',
  'This favorite was deleted in another tab.':
    "Questo preferito è stato eliminato in un'altra scheda.",
  'A favorite with this name already exists.':
    'Esiste già un preferito con questo nome.',
  'A favorite with this name already exists. Replace it or use another name?':
    'Esiste già un preferito con questo nome. Sostituirlo o usare un altro nome?',
  'Use another name': 'Usa un altro nome',
  'Replace favorite': 'Sostituisci preferito',
  'Favorite restored.': 'Preferito ripristinato.',
  'A saved route with this name already exists.':
    'Esiste già un percorso salvato con questo nome.',
  'Saved route restored.': 'Percorso salvato ripristinato.',
  'Invalid favorite in the backup.': 'Preferito non valido nel backup.',
  'Straight line, not by road': "In linea d'aria, non su strada",
  'No map. The route and your position still show.':
    'Nessuna mappa. Il percorso e la tua posizione restano visibili.',
  'Navigation needs location, which this browser does not offer here.':
    'La navigazione ha bisogno della posizione, che questo browser non offre qui.',
  'This needs a connection. Try again when you are back online.':
    'Serve una connessione. Riprova quando torni online.',
  'No connection. The route on screen is kept; calculate it again when you are back online.':
    'Nessuna connessione. Il percorso sullo schermo resta; ricalcolalo quando torni online.',
  'No connection. The route will be calculated when the connection returns.':
    'Nessuna connessione. Il percorso verrà calcolato al ritorno della connessione.',
  'No connection. The weather will load when the connection returns.':
    'Nessuna connessione. Il meteo verrà caricato al ritorno della connessione.',
  'No connection. The elevation will load when the connection returns.':
    "Nessuna connessione. L'altitudine verrà caricata al ritorno della connessione.",
  'No connection. The surface will load when the connection returns.':
    'Nessuna connessione. Il fondo verrà caricato al ritorno della connessione.',
  'No connection. Directions will be added when the connection returns.':
    'Nessuna connessione. Le indicazioni verranno aggiunte al ritorno della connessione.',
  'You are offline. The route on screen and saved routes still work; routing, search, weather, elevation and surface need a connection.':
    'Sei offline. Il percorso sullo schermo e quelli salvati funzionano ancora; calcolo, ricerca, meteo, altitudine e fondo hanno bisogno di una connessione.',
  'View weather': 'Vedi il meteo',
  'Show on map': 'Mostra sulla mappa',
  Weather: 'Meteo',
  'Wind toward': 'Vento verso',
  'Zoom in to see them': 'Ingrandisci per vederli',
  'Zoom in to separate them': 'Ingrandisci per separarli',
  North: 'Nord',
  'North-east': 'Nord-est',
  East: 'Est',
  'South-east': 'Sud-est',
  South: 'Sud',
  'South-west': 'Sud-ovest',
  West: 'Ovest',
  'North-west': 'Nord-ovest',
  'Calm wind': 'Vento assente',
  'Wind unavailable': 'Vento non disponibile',
  'Departure must be within the last 90 days.':
    'La partenza deve rientrare negli ultimi 90 giorni.',
  'No alert': 'Nessun avviso',
  Rain: 'Pioggia',
  'Weather along the route': 'Meteo lungo il percorso',
  'Loading weather…': 'Caricamento del meteo…',
  'Weather data license: CC BY 4.0': 'Licenza dei dati meteo: CC BY 4.0',
  'Try again': 'Riprova',
  'Updating weather…': 'Aggiornamento del meteo…',
  'Passage times exceed the fetched interval.':
    "Gli orari di passaggio superano l'intervallo scaricato.",
  'Weather data by Open-Meteo': 'Dati meteo di Open-Meteo',
  'Passage times and risk summaries calculated by Nautavo.':
    'Orari di passaggio e riepilogo dei rischi calcolati da Nautavo.',
  'Automatic departure': 'Partenza automatica',
  'Choose departure': 'Scegli la partenza',
  'Choose a departure to see the weather along the route.':
    'Scegli una partenza per vedere il meteo lungo il percorso.',
  'Choose a departure date and time.': 'Scegli data e ora di partenza.',
  'Departure and arrival, including the weather margin, must fit within the 16-day forecast.':
    'Partenza e arrivo, compreso il margine per il meteo, devono rientrare nelle previsioni a 16 giorni.',
  'Calculate or import a route first.': 'Prima calcola o importa un percorso.',
  'Weather service returned an invalid response.':
    'Il servizio meteo ha restituito una risposta non valida.',
  'Weather usage limit reached.': 'Limite di utilizzo del meteo raggiunto.',
  'Elevation usage limit reached.':
    "Limite di utilizzo dell'altitudine raggiunto.",
  'Weather unavailable. Try again.': 'Meteo non disponibile. Riprova.',
  'Weather request timed out. Try again.':
    'Tempo scaduto per il meteo. Riprova.',
  'Weather network error. Check your connection and try again.':
    'Errore di rete del meteo. Controlla la connessione e riprova.',
  Thunderstorm: 'Temporale',
  'Heavy rain': 'Pioggia forte',
  'Rain risk': 'Rischio di pioggia',
  'Light rain likely': 'Pioggia debole probabile',
  'Fog / low visibility': 'Nebbia / scarsa visibilità',
  'Strong wind gusts': 'Forti raffiche di vento',
  'Cold / possible ice': 'Freddo / possibile ghiaccio',
  'Extreme heat': 'Caldo estremo',
  'Some weather data unavailable': 'Alcuni dati meteo non disponibili',
  'Clear sky': 'Cielo sereno',
  'Mainly clear': 'Prevalentemente sereno',
  'Partly cloudy': 'Parzialmente nuvoloso',
  Overcast: 'Coperto',
  Fog: 'Nebbia',
  'Freezing fog': 'Nebbia gelata',
  'Light drizzle': 'Pioviggine debole',
  'Moderate drizzle': 'Pioviggine moderata',
  'Dense drizzle': 'Pioviggine fitta',
  'Freezing drizzle': 'Pioviggine gelata',
  'Light rain': 'Pioggia debole',
  'Moderate rain': 'Pioggia moderata',
  'Freezing rain': 'Pioggia gelata',
  'Light snow': 'Neve debole',
  'Moderate snow': 'Neve moderata',
  'Heavy snow': 'Neve forte',
  'Snow grains': 'Neve granulosa',
  'Rain showers': 'Rovesci di pioggia',
  'Heavy rain showers': 'Forti rovesci di pioggia',
  'Snow showers': 'Rovesci di neve',
  'Thunderstorm with hail': 'Temporale con grandine',
  'Weather unavailable': 'Meteo non disponibile',
  'Layers and analyses': 'Livelli e analisi',
  'Base map': 'Mappa di base',
  Itinerary: 'Indicazioni',
  Language: 'Lingua',
  Route: 'Percorso',
  'Or start from': 'Oppure inizia da',
  'Import a file': 'Importa un file',
  'Mark the exact spot': 'Segna il punto esatto',
  'Move the map to mark the exact spot':
    'Sposta la mappa per segnare il punto esatto',
  'Address, place or coordinates': 'Indirizzo, luogo o coordinate',
  'Address or place': 'Indirizzo o luogo',
  'Results near the map': 'Risultati vicino alla mappa',
  'Results near you or the map': 'Risultati vicino a te o alla mappa',
  'Other regions': 'Altre regioni',
  Results: 'Risultati',
  Coordinates: 'Coordinate',
  'Search in another region': "Cerca in un'altra regione",
  'Number not found': 'Numero civico non trovato',
  Back: 'Indietro',
  'You are offline. The search needs a connection.':
    'Sei offline. La ricerca ha bisogno di una connessione.',
  'The search is busy. Wait a moment and try again.':
    'La ricerca è occupata. Attendi un momento e riprova.',
  'Place the start with the crosshair': 'Posiziona la partenza con il mirino',
  'Plan a route': 'Pianifica un percorso',
  'GPX, FIT or TCX': 'GPX, FIT o TCX',
  Standard: 'Standard',
  Topographic: 'Topografica',
  Satellite: 'Satellite',
  'Share GPX': 'Condividi GPX',
  'Map point': 'Punto sulla mappa',
  'Suggestions unavailable. Press Enter to search addresses.':
    'Suggerimenti non disponibili. Premi Invio per cercare indirizzi.',
  'No suggestions found. Press Enter to search addresses.':
    'Nessun suggerimento trovato. Premi Invio per cercare indirizzi.',
  'The route already has 50 points.': 'Il percorso ha già 50 punti.',
  'Route panel': 'Pannello del percorso',
  'Map credits': 'Crediti della mappa',
  '© OpenStreetMap contributors': '© Contributori di OpenStreetMap',
  Close: 'Chiudi',
  'Open near me': 'Apri vicino a me',
  'Use my location': 'Usa la mia posizione',
  'Full screen': 'Schermo intero',
  'Location requires HTTPS. Open the secure site or choose a point on the map.':
    'La posizione richiede HTTPS. Apri il sito sicuro o scegli un punto sulla mappa.',
  'This browser does not support location. Choose a point on the map.':
    'Questo browser non supporta la posizione. Scegli un punto sulla mappa.',
  'Finding your location…': 'Ricerca della posizione…',
  'Location permission denied. Allow location in your browser site settings, then try again. You can still plan routes without GPS.':
    'Autorizzazione alla posizione negata. Consenti la posizione nelle impostazioni del sito nel browser, poi riprova. Puoi comunque pianificare percorsi senza GPS.',
  'Location timed out. Move to an open area and try again, or choose a point on the map.':
    "Tempo scaduto per la posizione. Spostati all'aperto e riprova, o scegli un punto sulla mappa.",
  'Location unavailable. Check your device location settings or choose a point on the map.':
    'Posizione non disponibile. Controlla le impostazioni di posizione del dispositivo o scegli un punto sulla mappa.',
  Help: 'Guida',
  'Terms of use': "Termini d'uso",
  'Save route': 'Salva',
  'Save route (title)': 'Salva percorso',
  Export: 'Esporta',
  Ascent: 'Dislivello',
  Show: 'Mostra',
  'Show ascent': 'Mostra il dislivello',
  'No departure': 'Nessuna partenza',
  'Main roads': 'Strade principali',
  'Avoid unpaved': 'Evita gli sterrati',
  'Avoid unpaved roads': 'Evita le strade non asfaltate',
  'This route may use unpaved roads.':
    'Questo percorso può usare strade non asfaltate.',
  'This route uses a ferry.': 'Questo percorso usa un traghetto.',
  'Take the ferry': 'Prendi il traghetto',
  'Allow unpaved roads': 'Consenti strade non asfaltate',
  'Longer than the daylight at this speed.':
    'Più lungo della luce del giorno a questa velocità.',
  // Services in Settings (#51), only in a development build.
  Services: 'Servizi',
  Routes: 'Percorsi',
  Search: 'Ricerca',
  Failed: 'Non riuscito',
  Refused: 'Rifiutato',
  'Route too long': 'Percorso troppo lungo',
  'No road near a point': 'Nessuna strada vicino a un punto',
  'No route between the points': 'Nessun percorso tra i punti',
  Limit: 'Limite',
  Offline: 'Offline',
  'Not used': 'Non usato',
  Fallback: 'Di riserva',
  map: 'mappa',
  relief: 'rilievo',
  satellite: 'satellite',
  'up to 1 per second': 'fino a 1 al secondo',
  'moderate use': 'uso moderato',
  'no limit': 'nessun limite',
  'no published limit': 'nessun limite pubblicato',
  '1 request': '1 richiesta',
  Minute: 'Minuto',
  Hour: 'Ora',
  'Coordinates for weather and elevation on this page, as Open-Meteo counts them; the app stops just below its free limits.':
    "Coordinate per meteo e altitudine in questa pagina, come le conta Open-Meteo; l'app si ferma appena sotto i limiti gratuiti.",
  to: 'a',
  'Name the route to save it.': 'Dai un nome al percorso per salvarlo.',
  'Route file': 'File del percorso',
  'File format': 'Formato del file',
  'For any app or device': 'Per qualsiasi app o dispositivo',
  'Announces the turns on GPS devices':
    'Annuncia le svolte sui dispositivi GPS',
  'For Garmin, Wahoo and similar devices':
    'Per Garmin, Wahoo e dispositivi simili',
  Send: 'Invia',
  'Recalculated when opened': "Ricalcolato all'apertura",
  'Update saved route': 'Aggiorna',
  'Saved routes': 'Percorsi salvati',
  'No saved routes': 'Nessun percorso salvato',
  'Save a route to find and open it again here.':
    'Salva un percorso per ritrovarlo e riaprirlo qui.',
  Open: 'Apri',
  'Download GPX': 'Scarica GPX',
  Delete: 'Elimina',
  'Save backup': 'Salva backup',
  'Import backup': 'Importa backup',
  // The optional account (src/app/account/).
  'My account': 'Account',
  'Sent to': 'Inviato a',
  'Edit email': 'Modifica e-mail',
  Next: 'Avanti',
  'Type DELETE to confirm': 'Scrivi ELIMINA per confermare',
  DELETE: 'ELIMINA',
  Email: 'E-mail',
  'Send code': 'Invia codice',
  'Wait for the check…': 'Attendi la verifica…',
  'Enter the code we sent to your email':
    'Inserisci il codice che abbiamo inviato alla tua e-mail',
  'Confirm code': 'Conferma codice',
  'Check the code and type it again.':
    'Controlla il codice e scrivilo di nuovo.',
  'Could not check the code. Check your connection and type it again.':
    'Impossibile verificare il codice. Controlla la connessione e scrivilo di nuovo.',
  'Too many attempts. Try again later.': 'Troppi tentativi. Riprova più tardi.',
  'Too many codes were requested. Try again later.':
    'Troppi codici richiesti. Riprova più tardi.',
  'By signing in you accept the': 'Accedendo accetti i',
  Terms: 'Termini',
  'and the': 'e la nostra',
  'Privacy notice': 'Informativa sulla privacy',
  'Sign in': 'Accedi',
  'New code': 'Nuovo codice',
  'A code was sent to this email less than a minute ago.':
    'Un codice è stato inviato a questa e-mail meno di un minuto fa.',
  'Code sent.': 'Codice inviato.',
  'Download my account data': 'Scarica i dati del mio account',
  'Keep a copy before deleting': 'Conserva una copia prima di eliminare',
  'Sign out': 'Esci',
  'Routes stay on this device': 'I percorsi restano su questo dispositivo',
  'Sync now': 'Sincronizza ora',
  'Needs a connection': 'Serve una connessione',
  'Did not finish. Try again.': 'Non completato. Riprova.',
  'Too many requests. Try later.': 'Troppe richieste. Riprova più tardi.',
  'Sync active in another tab': "Sincronizzazione attiva in un'altra scheda",
  'Another tab was syncing': "Un'altra scheda stava sincronizzando",
  'Some changes not synced': 'Alcune modifiche non sincronizzate',
  'Account space': "Spazio dell'account",
  'Not known yet': 'Non ancora noto',
  'Delete account': 'Elimina account',
  'Delete account?': "Eliminare l'account?",
  'Deletion is permanent. Before you continue, check what changes.':
    "L'eliminazione è definitiva. Prima di continuare, controlla cosa cambia.",
  'On the account': "Nell'account",
  'The account and its synced routes and favorites will be deleted.':
    "L'account e i suoi percorsi e preferiti sincronizzati verranno eliminati.",
  'On this device': 'Su questo dispositivo',
  'The copies already saved in this browser stay.':
    'Le copie già salvate in questo browser restano.',
  "Ask for a one-time code to confirm that you have access to the account's email.":
    "Chiedi un codice monouso per confermare che hai accesso all'e-mail dell'account.",
  'Account email': "E-mail dell'account",
  '6-digit code': 'Codice di 6 cifre',
  'Send a new code': 'Invia un nuovo codice',
  'Checking the code…': 'Verifica del codice…',
  'Deletion is permanent. It erases the account and its synced routes and favorites.':
    "L'eliminazione è definitiva. Cancella l'account e i suoi percorsi e preferiti sincronizzati.",
  'The confirmation expired. Ask for a new code.':
    'La conferma è scaduta. Chiedi un nuovo codice.',
  'Account deleted': 'Account eliminato',
  'Your session has ended. The routes and favorites already in this browser are still in Saved.':
    'La tua sessione è terminata. I percorsi e i preferiti già presenti in questo browser sono ancora in Salvati.',
  'Go to Saved': 'Vai a Salvati',
  Privacy: 'Privacy',
  'Could not confirm whether the account was deleted.':
    "Impossibile confermare se l'account è stato eliminato.",
  'Syncing…': 'Sincronizzazione…',
  '1 item could not be read here and is in the file as stored.':
    "1 elemento non è stato letto qui ed è nel file così com'era salvato.",
  '1 item only on this device': '1 elemento solo su questo dispositivo',
  'To keep a copy, go to Settings and tap Save backup.':
    'Per conservare una copia, vai nelle Impostazioni e tocca Salva backup.',
  'Over the size limit for a route':
    'Oltre il limite di dimensione per un percorso',
  'Over the size limit for a place':
    'Oltre il limite di dimensione per un luogo',
  'No room on the account': "Spazio esaurito nell'account",
  'The server has no room for now': 'Per ora il server non ha spazio',
  'The account has reached its item limit':
    "L'account ha raggiunto il limite di elementi",
  'Not everything synced': 'Non tutto è sincronizzato',
  'The account has an earlier version.':
    "L'account ha una versione precedente.",
  'This route is only on this device.':
    'Questo percorso è solo su questo dispositivo.',
  'Could not confirm whether the account has a copy of this route.':
    "Impossibile confermare se l'account ha una copia di questo percorso.",
  'No room to sync the changes':
    'Nessuno spazio per sincronizzare le modifiche',
  'Not synced yet': 'Non ancora sincronizzato',
  '1 route only on this device': '1 percorso solo su questo dispositivo',
  '1 place only on this device': '1 luogo solo su questo dispositivo',
  '1 route on the account could not be read':
    "1 percorso dell'account non è stato letto",
  '1 place on the account could not be read':
    "1 luogo dell'account non è stato letto",
  '1 item on the account could not be read':
    "1 elemento dell'account non è stato letto",
  "We'll try again when you reopen the app.":
    "Riproveremo quando riaprirai l'app.",
  'See routes': 'Vedi i percorsi',
  'See places': 'Vedi i luoghi',
  'See items': 'Vedi gli elementi',
  Hide: 'Nascondi',
  'The account refused it': "L'account l'ha rifiutato",
  'Sending code…': 'Invio del codice…',
  'Signing in…': 'Accesso in corso…',
  'Exporting…': 'Esportazione…',
  'Deleting the account…': "Eliminazione dell'account…",
  'Enter a valid email address.': 'Inserisci un indirizzo e-mail valido.',
  'Enter the 6-digit code.': 'Inserisci il codice di 6 cifre.',
  'Your session ended. Sign in again.':
    'La sessione è terminata. Accedi di nuovo.',
  'Signed out. Your routes stay on this device.':
    'Disconnesso. I tuoi percorsi restano su questo dispositivo.',
  'Wrong code. Check it and try again.':
    'Codice errato. Controllalo e riprova.',
  'This code has expired. Ask for a new one.':
    'Questo codice è scaduto. Chiedine uno nuovo.',
  'Too many tries. Ask for a new code.':
    'Troppi tentativi. Chiedi un nuovo codice.',
  'The check did not pass. Try again.': 'La verifica non è riuscita. Riprova.',
  'The code could not be sent. Try again later.':
    'Impossibile inviare il codice. Riprova più tardi.',
  'Something went wrong. Try again.': 'Qualcosa è andato storto. Riprova.',
  'Saved route opened.': 'Percorso salvato aperto.',
  'Saved route deleted.': 'Percorso salvato eliminato.',
  'Could not access saved routes.': 'Impossibile accedere ai percorsi salvati.',
  'Local route storage is unavailable in this browser.':
    "L'archivio locale dei percorsi non è disponibile in questo browser.",
  'Route saved on this device.': 'Percorso salvato su questo dispositivo.',
  'Could not save locally. Download the GPX to keep it.':
    'Impossibile salvare in locale. Scarica il GPX per conservarlo.',
  'Choose a backup smaller than 50 MB.': 'Scegli un backup sotto i 50 MB.',
  'Could not import this route backup.':
    'Impossibile importare questo backup dei percorsi.',
  'Route name': 'Nome del percorso',
  'Average speed': 'Velocità media',
  General: 'Generali',
  'Move points': 'Spostamento dei punti',
  Magnifier: 'Lente',
  Crosshair: 'Mirino',
  Cancel: 'Annulla',
  'Drag or use the arrow keys to reorder':
    'Trascina o usa i tasti freccia per riordinare',
  Confirm: 'Conferma',
  Outbound: 'Andata',
  Return: 'Ritorno',
  Kilometers: 'Chilometri',
  Miles: 'Miglia',
  'Calculate route': 'Calcola percorso',
  Undo: 'Annulla',
  'Change undone.': 'Modifica annullata.',
  Redo: 'Ripeti',
  'More map tools': 'Altri strumenti della mappa',
  'Change redone.': 'Modifica ripetuta.',
  'Set on map': 'Imposta sulla mappa',
  'Set your start.': 'Imposta la partenza.',
  'Set your destination.': 'Imposta la destinazione.',
  'Enter a place, or paste coordinates.':
    'Inserisci un luogo o incolla le coordinate.',
  'Enter a place or valid coordinates.':
    'Inserisci un luogo o coordinate valide.',
  'Round trip added. Check stops on divided roads.':
    'Ritorno aggiunto. Controlla le tappe sulle strade a carreggiate separate.',
  'Link not copied. Copy it from your address bar.':
    'Link non copiato. Copialo dalla barra degli indirizzi.',
  'Return to start': 'Ritorno alla partenza',
  'Unnamed road': 'Strada senza nome',
  'Zoom in': 'Ingrandisci',
  'Zoom out': 'Riduci',
  'Plan your route': 'Pianifica il tuo percorso',
  Points: 'Punti',
  'Add stop': 'Aggiungi tappa',
  Reverse: 'Inverti',
  'Starting point': 'Punto di partenza',
  'Choose on map': 'Scegli sulla mappa',
  'My location': 'La mia posizione',
  'Add a stop': 'Aggiungi una tappa',
  'Drag to add a stop': 'Trascina per aggiungere una tappa',
  'Add a stop here': 'Aggiungi una tappa qui',
  'Remove start': 'Rimuovi partenza',
  'Remove stop': 'Rimuovi tappa',
  'Remove destination': 'Rimuovi destinazione',
  'Move point': 'Sposta punto',
  'Drag here to remove': 'Trascina qui per rimuovere',
  'Release to remove': 'Rilascia per rimuovere',
  'Prefer main roads': 'Preferisci le strade principali',
  Settings: 'Impostazioni',
  // The main navigation's areas (src/app/AppNav.tsx).
  Main: 'Principale',
  Plan: 'Pianifica',
  Saved: 'Salvati',
  More: 'Altro',
  'Loading…': 'Caricamento…',
  // Opening a saved route over unsaved work (src/app/SavedArea.tsx).
  'Open another route?': 'Aprire un altro percorso?',
  'The route you are editing is not saved. Opening this one replaces it; Undo brings it back.':
    "Il percorso che stai modificando non è salvato e verrà sostituito. Dopo l'apertura puoi recuperarlo con la freccia Annulla, tra gli strumenti della mappa.",
  'Open route': 'Apri percorso',
  Units: 'Unità',
  'Map and points': 'Mappa e punti',
  'Fit route': 'Mostra tutto il percorso',
  'Set your start and destination.': 'Imposta partenza e destinazione.',
  'Updating…': 'Aggiornamento…',
  'Calculating…': 'Calcolo…',
  'Still waiting for the server…': 'Ancora in attesa del server…',
  'Calculation cancelled.': 'Calcolo annullato.',
  'Route ready.': 'Percorso pronto.',
  'Searching…': 'Ricerca in corso…',
  'Reading file…': 'Lettura del file…',
  'Choose a place.': 'Scegli un luogo.',
  'GPX download started.': 'Download del GPX avviato.',
  'Download TCX with turns': 'Scarica TCX con svolte',
  'Share TCX with turns': 'Condividi TCX con svolte',
  'TCX download started.': 'Download del TCX avviato.',
  'Download FIT with turns': 'Scarica FIT con svolte',
  'Share FIT with turns': 'Condividi FIT con svolte',
  'FIT download started.': 'Download del FIT avviato.',
  'Download started, without elevation.': 'Download avviato, senza altitudine.',
  'Not exported: the route changed meanwhile. Export it again.':
    'Non esportato: nel frattempo il percorso è cambiato. Esportalo di nuovo.',
  'Without elevation: open Elevation to include it.':
    'Senza altitudine: apri Altitudine per includerla.',
  'Course exported without turns: directions are not available now.':
    'Percorso esportato senza svolte: le indicazioni non sono disponibili ora.',
  'Link copied.': 'Link copiato.',
  'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.':
    "Link copiato. All'apertura il percorso viene ricalcolato e può differire dalla traccia importata; condividi il GPX per avere la traccia esatta.",
  '1 point far from the track was not imported.':
    '1 punto lontano dalla traccia non è stato importato.',
  '1 point past the 50-point limit was not imported.':
    '1 punto oltre il limite di 50 punti non è stato importato.',
  'Track aligned to the roads.': 'Traccia allineata alle strade.',
  'Keep the recorded track': 'Mantieni la traccia registrata',
  'Recorded track restored.': 'Traccia registrata ripristinata.',
  'This route cannot be followed exactly in 1 place:':
    'Questo percorso non può essere seguito esattamente in 1 punto:',
  'The route could not be calculated along the imported track now. The imported track is kept.':
    'Ora non è stato possibile calcolare il percorso lungo la traccia importata. La traccia importata resta.',
  'Route calculated along the imported track.':
    'Percorso calcolato lungo la traccia importata.',
  'Route imported. Edits recalculate only the changed sections.':
    'Percorso importato. Le modifiche ricalcolano solo i tratti cambiati.',
  'Finding directions…': 'Ricerca delle indicazioni…',
  'Directions not added: the road has changed. Calculate route to update it.':
    'Indicazioni non aggiunte: la strada è cambiata. Calcola il percorso per aggiornarlo.',
  'Directions unavailable for this track.':
    'Indicazioni non disponibili per questa traccia.',
  'Directions unavailable. Try again later.':
    'Indicazioni non disponibili. Riprova più tardi.',
  'Highlighted roads are local sections to review.':
    'Le strade evidenziate sono tratti locali da controllare.',
  'Import GPX, FIT or TCX': 'Importa GPX, FIT o TCX',
  'Route points': 'Punti del percorso',
  'Round trip': 'Andata e ritorno',
  'Trip options': 'Opzioni di viaggio',
  'More actions': 'Altre azioni',
  'Route summary': 'Riepilogo del percorso',
  'Route details': 'Dettagli del percorso',
  "What's new": 'Novità',
  Import: 'Importa',
  'Copy route link': 'Copia il link del percorso',
  'Copy link': 'Copia link',
  'My road trip': 'Il mio viaggio',
  'Interactive map': 'Mappa interattiva',
  'This route link is invalid. Start a new route below.':
    'Questo link del percorso non è valido. Inizia un nuovo percorso qui sotto.',
  'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).':
    'Coordinate non valide. Usa latitudine, longitudine (per esempio: -22.90, -43.18).',
  'Could not calculate the route right now. Check the points or try again.':
    'Impossibile calcolare il percorso in questo momento. Controlla i punti o riprova.',
  'The server did not answer correctly.':
    'Il server non ha risposto correttamente.',
  'Routing server unavailable. Please try again.':
    'Server dei percorsi non disponibile. Riprova.',
  'A round trip would exceed the 50-point limit.':
    'Con il ritorno si supererebbe il limite di 50 punti.',
  'No address found. Try a nearby street, city, or coordinates.':
    'Nessun indirizzo trovato. Prova con una via vicina, una città o le coordinate.',
  'Search returned invalid coordinates.':
    'La ricerca ha restituito coordinate non valide.',
  'Address search unavailable. Try again later or paste coordinates.':
    'Ricerca di indirizzi non disponibile. Riprova più tardi o incolla le coordinate.',
  'Choose a GPX smaller than 10 MB.': 'Scegli un GPX sotto i 10 MB.',
  'Choose a file smaller than 10 MB.': 'Scegli un file sotto i 10 MB.',
  'This file is not a valid GPX, TCX or FIT file.':
    'Questo file non è un GPX, TCX o FIT valido.',
  'No track or route geometry found in this TCX.':
    'Nessuna traccia o percorso trovato in questo TCX.',
  'No track or route geometry found in this FIT.':
    'Nessuna traccia o percorso trovato in questo FIT.',
  'The TCX contains invalid coordinates.':
    'Il TCX contiene coordinate non valide.',
  'This ZIP has no GPX, TCX or FIT file.':
    'Questo ZIP non contiene file GPX, TCX o FIT.',
  'This file is not a valid FIT.': 'Questo file non è un FIT valido.',
  'This FIT file is truncated.': 'Questo file FIT è incompleto.',
  'This FIT file is damaged (checksum mismatch).':
    'Questo file FIT è danneggiato (checksum errato).',
  'This file has too many track points.':
    'Questo file ha troppi punti traccia.',
  'Invalid route link. Your current route has been kept.':
    'Link del percorso non valido. Il percorso attuale è stato mantenuto.',
  'This file is not a valid GPX.': 'Questo file non è un GPX valido.',
  'No track or route geometry found in this GPX.':
    'Nessuna traccia o percorso trovato in questo GPX.',
  'GPX point without coordinates.': 'Punto GPX senza coordinate.',
  'The GPX contains invalid coordinates.':
    'Il GPX contiene coordinate non valide.',
  'OSRM returned an invalid route.':
    'OSRM ha restituito un percorso non valido.',
  'Valhalla returned an invalid route.':
    'Valhalla ha restituito un percorso non valido.',
  'No driving route connects these points.':
    'Nessuna strada percorribile collega questi punti.',
  'Use an HTTP(S) server URL without credentials, query or hash.':
    'Usa un URL del server HTTP(S) senza credenziali, parametri o hash.',
  'Use HTTPS for a server accessed from this site.':
    'Usa HTTPS per un server raggiunto da questo sito.',
  'This route link is invalid or too large.':
    'Questo link del percorso non è valido o è troppo grande.',
  'This route link contains invalid points or options.':
    'Questo link del percorso contiene punti o opzioni non validi.',
  'No valid route geometry to export.': 'Nessun percorso valido da esportare.',
  'Name your route before saving.':
    'Dai un nome al percorso prima di salvarlo.',
  'Valhalla could not find a route.': 'Valhalla non ha trovato un percorso.',
  'The search server returned an invalid response.':
    'Il server di ricerca ha restituito una risposta non valida.',
  'Distance and average speed must be valid positive numbers.':
    'Distanza e velocità media devono essere numeri positivi validi.',
  'Imported route': 'Percorso importato',
  Depart: 'Parti',
  Arrive: 'Arrivo',
  'U-turn': 'Inversione a U',
  'Sharp right': 'Svolta stretta a destra',
  'Turn right': 'Svolta a destra',
  'Slight right': 'Leggermente a destra',
  Straight: 'Dritto',
  Left: 'Sinistra',
  Right: 'Destra',
  'Slight left': 'Leggermente a sinistra',
  'Turn left': 'Svolta a sinistra',
  'Sharp left': 'Svolta stretta a sinistra',
  Continue: 'Continua',
  Roundabout: 'Rotatoria',
  'Leave roundabout': 'Esci dalla rotatoria',
  Ramp: 'Rampa',
  'Ramp left': 'Rampa a sinistra',
  'Ramp right': 'Rampa a destra',
  Exit: 'Uscita',
  'Exit left': 'Uscita a sinistra',
  'Exit right': 'Uscita a destra',
  'Keep left': 'Mantieni la sinistra',
  'Keep right': 'Mantieni la destra',
  'Keep straight': 'Prosegui dritto',
  Merge: 'Immettiti',
  'Merge left': 'Immettiti a sinistra',
  'Merge right': 'Immettiti a destra',
  'Lock editing': 'Blocca modifiche',
  'Unlock editing': 'Sblocca modifiche',
  'Route locked. Map, export and sharing still work.':
    'Percorso bloccato. Mappa, esportazione e condivisione funzionano ancora.',
  'Route locked. Unlock editing to change it.':
    'Percorso bloccato. Sblocca le modifiche per cambiarlo.',
  'Editing unlocked.': 'Modifiche sbloccate.',
  Daylight: 'Luce del giorno',
  'Route coloring': 'Colore del percorso',
  Elevation: 'Altitudine',
  'No significant climbs on this route.':
    'Nessuna salita significativa su questo percorso.',
  max: 'max',
  Hardest: 'Più dura',
  'Check: tunnel or bridge?': 'Verifica: galleria o ponte?',
  'Loading elevation…': "Caricamento dell'altitudine…",
  'Grade loaded.': 'Pendenza caricata.',
  'Surface loaded.': 'Fondo caricato.',
  'Crossings loaded.': 'Attraversamenti caricati.',
  'Shoulder loaded.': 'Banchina caricata.',
  'Attention loaded.': 'Attenzione caricata.',
  'Elevation unavailable.': 'Altitudine non disponibile.',
  'Elevation unavailable. Try again.': 'Altitudine non disponibile. Riprova.',
  'Elevation service returned an invalid response.':
    'Il servizio di altitudine ha restituito una risposta non valida.',
  'No elevation data for this route.':
    'Nessun dato di altitudine per questo percorso.',
  'Elevation estimated from terrain.': 'Altitudine stimata dal terreno.',
  'Recorded in the imported file.': 'Registrata nel file importato.',
  'Elevation here': 'Altitudine qui',
  Surface: 'Fondo',
  'Valhalla returned an invalid response.':
    'Valhalla ha restituito una risposta non valida.',
  'Loading surface…': 'Caricamento del fondo…',
  'Surface unavailable.': 'Fondo non disponibile.',
  'Road data usage limit reached. Try again later.':
    'Limite di utilizzo dei dati stradali raggiunto. Riprova più tardi.',
  Paved: 'Asfaltato',
  Unpaved: 'Non asfaltato',
  Unknown: 'Sconosciuto',
  'No elevation data here.': 'Nessun dato di altitudine qui.',
  'Elevation data: Copernicus DEM GLO-90 via Open-Meteo':
    'Dati di altitudine: Copernicus DEM GLO-90 tramite Open-Meteo',
  'Route marks': 'Segni sul percorso',
  'Direction arrows': 'Frecce di direzione',
  'Weather on the map': 'Meteo sulla mappa',
  Grade: 'Pendenza',
  'Steep descent (8%+)': 'Discesa ripida (8%+)',
  'Descent (3–8%)': 'Discesa (3–8%)',
  'Flat (under 3%)': 'In piano (sotto il 3%)',
  'Climb (3–8%)': 'Salita (3–8%)',
  'Steep climb (8%+)': 'Salita ripida (8%+)',
  None: 'Nessuno',
  Day: 'Giorno',
  Twilight: 'Crepuscolo',
  Dark: 'Buio',
  'Choose a departure date': 'Scegli una data di partenza',
  'Simulate route': 'Simula il percorso',
  Simulate: 'Simula',
  'See how the route will go, without using your location.':
    'Guarda come andrà il percorso, senza usare la tua posizione.',
  Play: 'Riproduci',
  Pause: 'Pausa',
  'Playback speed': 'Velocità di riproduzione',
  'Position along the route': 'Posizione lungo il percorso',
  'Very high UV': 'UV molto alto',
  'Extreme UV': 'UV estremo',
  Departure: 'Partenza',
  Sunrise: 'Alba',
  Sunset: 'Tramonto',
  Distance: 'Distanza',
  Time: 'Tempo',
  Arrival: 'Arrivo',
  Start: 'Partenza',
  Destination: 'Destinazione',
  Via: 'Tappa',
  // Recorded activities (#156).
  'Recorded activity': 'Attività registrata',
  // Share image (#45).
  'Route image': 'Immagine del percorso',
  'For messages and social media': 'Per messaggi e social',
  'Share image': 'Condividi immagine',
  'Preview of the image': "Anteprima dell'immagine",
  Format: 'Formato',
  'Day and departure': 'Giorno e partenza',
  'The departure and the expected arrival': "La partenza e l'arrivo previsto",
  'Start and destination': 'Partenza e destinazione',
  'Start and end': 'Inizio e fine',
  'The meeting point and where the route ends':
    'Il punto di ritrovo e dove finisce il percorso',
  'Hide them to keep 500 m around each private':
    'Nascondili per tenere privati 500 m attorno a ciascuno',
  'Weather on the way': 'Meteo lungo la strada',
  'The forecast Weather shows for this departure':
    'Le previsioni che Meteo mostra per questa partenza',
  'Open Weather with a departure to include it':
    'Apri Meteo con una partenza per includerlo',
  Climbs: 'Salite',
  'Time in each speed band and the top speed':
    'Tempo in ogni fascia di velocità e velocità massima',
  'Health data: average, highest and time in each band':
    'Dati sulla salute: media, massimo e tempo in ogni fascia',
  'Average and time in each band': 'Media e tempo in ogni fascia',
  'From the elevation profile': 'Dal profilo altimetrico',
  'This route has no climbs to show':
    'Questo percorso non ha salite da mostrare',
  'Open Elevation to include them': 'Apri Altitudine per includerle',
  'Message sent with it': "Messaggio inviato con l'immagine",
  'This route is too large for the page address. Reloading the page may lose your changes.':
    "Questo percorso è troppo grande per l'indirizzo della pagina. Ricaricando la pagina puoi perdere le modifiche.",
  'This route is too large for the page address. Reloading the page may lose your changes: save the route or export a file.':
    "Questo percorso è troppo grande per l'indirizzo della pagina. Ricaricando la pagina puoi perdere le modifiche: salva il percorso o esporta un file.",
  'This route is too large for the page address. Reloading the page may lose your changes: save the route.':
    "Questo percorso è troppo grande per l'indirizzo della pagina. Ricaricando la pagina puoi perdere le modifiche: salva il percorso.",
  'This route is too large for the page address. Reloading the page may lose your changes: export a file.':
    "Questo percorso è troppo grande per l'indirizzo della pagina. Ricaricando la pagina puoi perdere le modifiche: esporta un file.",
  'Reloading may lose this route': 'Ricaricando puoi perdere questo percorso',
  'This route is too long for a link. Share the file instead.':
    'Questo percorso è troppo lungo per un link. Condividi invece il file.',
  'Link not copied: route too long. Share the file instead.':
    'Link non copiato: percorso troppo lungo. Condividi invece il file.',
  'Dismiss notification': 'Chiudi notifica',
  'The link opens the route with its start and destination.':
    'Il link apre il percorso con la partenza e la destinazione.',
  'With its start and destination hidden, the route is too short to draw.':
    'Senza partenza e destinazione, il percorso è troppo corto da disegnare.',
  'The image is made on this device. Only the map tiles of its view are loaded; nothing else is sent.':
    "L'immagine viene creata su questo dispositivo. Si caricano solo i riquadri della mappa visibili; non viene inviato altro.",
  Share: 'Condividi',
  Download: 'Scarica',
  'Expected arrival': 'Arrivo previsto',
  'On the way': 'Lungo la strada',
  Invitation: 'Invito',
  'no rain expected': 'nessuna pioggia prevista',
  'Avg. heart rate': 'Freq. cardiaca media',
  'Avg. power': 'Potenza media',
  'Avg. cadence': 'Cadenza media',
  'Avg. temperature': 'Temperatura media',
  'time in each band': 'tempo in ogni fascia',
  'Making the image…': "Creazione dell'immagine…",
  'The image could not be made.': "Impossibile creare l'immagine.",
  'Image download started.': "Download dell'immagine avviato.",
  'Image download started. Its map is missing or incomplete.':
    "Download dell'immagine avviato. La mappa manca o è incompleta.",
  'Image shared. Its map is missing or incomplete.':
    'Immagine condivisa. La mappa manca o è incompleta.',
  'Moving time': 'Tempo in movimento',
  'Heart rate': 'Frequenza cardiaca',
  Cadence: 'Cadenza',
  Power: 'Potenza',
  Temperature: 'Temperatura',
  Climb: 'Salita',
  'Values shown': 'Valori mostrati',
  HR: 'FC',
  'L/R': 'S/D',
  'Grd.': 'Pend.',
  'Power balance': 'Bilanciamento della potenza',
  'Spd.': 'Vel.',
  'Cad.': 'Cad.',
  'Pwr.': 'Pot.',
  'Alt.': 'Alt.',
  Clock: 'Orologio',
  'Time of day': 'Ora del giorno',
  Altitude: 'Altitudine',
  'Highest point': 'Punto più alto',
  'Max. speed': 'Velocità max',
  'Max. HR': 'FC max',
  'Max. cadence': 'Cadenza max',
  'Max. power': 'Potenza max',
  Speed: 'Velocità',
  Charts: 'Grafici',
  'Not recorded in this activity': 'Non registrato in questa attività',
  'Too little variation to color': 'Variazione insufficiente per colorare',
  'Use as route': 'Usa come percorso',
  'Close activity': 'Chiudi attività',
  'Play activity': 'Riproduci attività',
  'Times and sensor values are read on this device only and are not saved.':
    'Orari e valori dei sensori vengono letti solo su questo dispositivo e non vengono salvati.',
  'Activity opened. Its times and values stay on this device.':
    'Attività aperta. Orari e valori restano su questo dispositivo.',
  'Activity closed. The planned route is as you left it.':
    "Attività chiusa. Il percorso pianificato è come l'avevi lasciato.",
  // Print route (#25).
  'Print route': 'Stampa percorso',
  Booklet: 'Libretto',
  Pocket: 'Tascabile',
  Map: 'Mappa',
  Gray: 'Grigio',
  Line: 'Linee',
  Color: 'Colore',
  'Turn by turn': 'Passo per passo',
  'Directions are not available for this route':
    'Le indicazioni non sono disponibili per questo percorso',
  'Loads the directions, as the Itinerary does':
    'Carica le indicazioni, come fa la scheda Indicazioni',
  'Drawing the maps…': 'Disegno delle mappe…',
  'Loading directions…': 'Caricamento delle indicazioni…',
  'PDF made without turns: directions are not available now.':
    'PDF creato senza svolte: le indicazioni non sono disponibili ora.',
  '1 sheet, 8 pages': '1 foglio, 8 pagine',
  descent: 'discesa',
  'Elevation profile': 'Profilo altimetrico',
  Point: 'Punto',
  Passage: 'Passaggio',
  Roads: 'Strade',
  'Times at the average speed of': 'Orari alla velocità media di',
  'no stops': 'senza soste',
  Instruction: 'Indicazione',
  'The directions follow traffic rules.':
    'Le indicazioni seguono le regole stradali.',
  'The forecast changes: check it again before leaving.':
    'Le previsioni cambiano: ricontrollale prima di partire.',
  Notes: 'Note',
  Printed: 'Data di stampa:',
  'Making the PDF…': 'Creazione del PDF…',
  // Crossings (#39).
  Crossings: 'Attraversamenti',
  Bridge: 'Ponte',
  Tunnel: 'Galleria',
  Ferry: 'Traghetto',
  Toll: 'Pedaggio',
  Gate: 'Cancello',
  Border: 'Confine',
  bridge: 'ponte',
  bridges: 'ponti',
  tunnel: 'galleria',
  tunnels: 'gallerie',
  ferry: 'traghetto',
  ferries: 'traghetti',
  toll: 'pedaggio',
  tolls: 'pedaggi',
  gate: 'cancello',
  gates: 'cancelli',
  border: 'confine',
  borders: 'confini',
  'Loading crossings…': 'Caricamento degli attraversamenti…',
  'Crossings unavailable.': 'Attraversamenti non disponibili.',
  'No connection. The crossings will load when the connection returns.':
    'Nessuna connessione. Gli attraversamenti verranno caricati al ritorno della connessione.',
  'No crossing mapped on this route.':
    'Nessun attraversamento mappato su questo percorso.',
  Attention: 'Attenzione',
  'Steep grade (8%+)': 'Forte pendenza (8%+)',
  'No surface data': 'Nessun dato sul fondo',
  'Grades not checked: elevation unavailable.':
    'Pendenze non verificate: altitudine non disponibile.',
  'Steep grades, unpaved roads and the dark':
    'Forti pendenze, strade non asfaltate e buio',
  'No steep, unpaved or dark stretch on this route.':
    'Nessun tratto ripido, non asfaltato o al buio su questo percorso.',
  'No steep or unpaved stretch on this route.':
    'Nessun tratto ripido o non asfaltato su questo percorso.',
  Shoulder: 'Banchina',
  'With shoulder': 'Con banchina',
  'Not mapped': 'Non mappata',
  'No shoulder mapped on this route.':
    'Nessuna banchina mappata su questo percorso.',
  'Loading shoulders…': 'Caricamento delle banchine…',
  'Shoulders unavailable.': 'Banchine non disponibili.',
  'Shoulders are not available for a route this long.':
    'Le banchine non sono disponibili per un percorso così lungo.',
  'Surface is not available for a route this long.':
    'Il fondo non è disponibile per un percorso così lungo.',
  'Crossings are not available for a route this long.':
    'Gli attraversamenti non sono disponibili per un percorso così lungo.',
  'No connection. The shoulders will load when the connection returns.':
    'Nessuna connessione. Le banchine verranno caricate al ritorno della connessione.',
  'A booklet or pocket book, as a PDF': 'Un libretto o un tascabile, in PDF',
  'Open Elevation to include it': 'Apri Altitudine per includerlo',
  'Scan to open the route': 'Scansiona per aprire il percorso',
  sunset: 'tramonto',
  'from North': 'da nord',
  'from North-east': 'da nord-est',
  'from East': 'da est',
  'from South-east': 'da sud-est',
  'from South': 'da sud',
  'from South-west': 'da sud-ovest',
  'from West': 'da ovest',
  'from North-west': 'da nord-ovest',
  'Both sides, folded in half.': 'Fronte e retro, piegato a metà.',
  'Front only: fold, cut the middle, fold into a book.':
    'Solo fronte: piega, taglia al centro, piega a libretto.',
  'Arrows: where the wind blows, thicker when stronger.':
    'Frecce: verso dove soffia il vento, più spesse se è più forte.',
  'The PDF could not be made.': 'Impossibile creare il PDF.',
  'PDF download started.': 'Download del PDF avviato.',
  'PDF download started. A map in it is missing or incomplete.':
    'Download del PDF avviato. Una mappa al suo interno manca o è incompleta.',
  'PDF shared. A map in it is missing or incomplete.':
    'PDF condiviso. Una mappa al suo interno manca o è incompleta.',
  'more cards: print as Booklet': 'altre schede: stampa come Libretto',
  'more steps: print as Booklet': 'altri passaggi: stampa come Libretto',
  'more stretches: print as Booklet': 'altri tratti: stampa come Libretto',
  Stretch: 'Tratto',
  'Grades and surface not loaded.': 'Pendenze e fondo non caricati.',
  'Grades not loaded.': 'Pendenze non caricate.',
  'Surface not loaded.': 'Fondo non caricato.',
  'Tap Attention in the panel to include it':
    'Tocca Attenzione nel pannello per includerla',
  'Surface, crossings and shoulders are printed once loaded on the map.':
    'Fondo, attraversamenti e banchine vengono stampati una volta caricati sulla mappa.',
  Experimental: 'Sperimentale',
};
const patterns: Words['patterns'] = [
  [/^Edit favorite: (.+)$/, (name) => `Modifica preferito: ${name}`],
  [/^Delete favorite: (.+)$/, (name) => `Elimina preferito: ${name}`],
  // The favorites an Undo brings back, and those it could not.
  [
    /^(?:Favorite|(\d+) favorites) deleted\.( Another could not be deleted\.)?$/,
    (n, failed) =>
      `${n ? `${n} preferiti eliminati` : 'Preferito eliminato'}.${failed ? ' Impossibile eliminarne un altro.' : ''}`,
  ],
  [
    /^(?=.)(?:(\d+) favorites? restored\.)?(?: ?Could not restore, name in use: (.+?)\.)?(?: ?Could not restore, storage failed: (.+)\.)?$/,
    (n, taken, failed) =>
      [
        n &&
          `${n} ${n === '1' ? 'preferito ripristinato' : 'preferiti ripristinati'}.`,
        taken && `Non ripristinato, nome già in uso: ${taken}.`,
        failed && `Non ripristinato, errore di archiviazione: ${failed}.`,
      ]
        .filter(Boolean)
        .join(' '),
  ],
  [
    /^Imported (1 route|\d+ routes)(?: and (1 favorite|\d+ favorites))?\. Existing names were kept\.( Newer changes on your account, deletions included, prevail\.)?$/,
    (routes, favorites, account) => {
      const n = (text: string) => text.split(' ')[0];
      const r = `${n(routes)} ${n(routes) === '1' ? 'percorso' : 'percorsi'}`;
      const f =
        favorites &&
        `${n(favorites)} ${n(favorites) === '1' ? 'preferito' : 'preferiti'}`;
      const one = n(routes) === '1' && !f;
      const a = account
        ? " Prevalgono le modifiche più recenti dell'account, eliminazioni comprese."
        : '';
      return `${f ? `${r} e ${f}` : r} ${one ? 'importato' : 'importati'}. I nomi esistenti sono stati mantenuti.${a}`;
    },
  ],
  [/^Stop (\d+)$/, (n) => `Tappa ${n}`],
  // The share image's weather line (#45).
  [
    /^rain possible around (.+)$/,
    (time) => `pioggia possibile verso le ${time}`,
  ],
  // The wind's strength and relation to the route (`windText`).
  [
    /^(Light|Moderate|Strong|Very strong)(?: to (moderate|strong|very strong))? (headwind|tailwind|crosswind|wind)(, direction unavailable)?$/,
    (low, high, wind, unavailable) => {
      const strength: Record<string, string> = {
        light: 'debole',
        moderate: 'moderato',
        strong: 'forte',
        'very strong': 'molto forte',
      };
      const kind: Record<string, string> = {
        headwind: 'Vento contrario',
        tailwind: 'Vento a favore',
        crosswind: 'Vento laterale',
        wind: 'Vento',
      };
      const from = strength[low.toLowerCase()];
      return `${kind[wind]} ${high ? `da ${from} a ${strength[high]}` : from}${unavailable ? ', direzione non disponibile' : ''}`;
    },
  ],
  [/^headwind around (.+)$/, (time) => `vento contrario verso le ${time}`],
  // The sign at a maneuver (#135): its first destination and exit number.
  [/^toward (.+)$/, (place) => `verso ${place}`],
  [/^Exit ([0-9][0-9A-Za-z-]*)$/, (n) => `Uscita ${n}`],
  // Spoken directions (`src/navigation-voice.ts`): distance words and the
  // maneuver's own translation, mid-sentence.
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you will arrive\.$/,
    (d) => `Tra ${spokenDistance(d)}, arriverai a destinazione.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you reach (.+)\.$/,
    (d, stop) => `Tra ${spokenDistance(d)}, arriverai ${toStop(stop)}.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), (.+?)(?: onto (.+))?\.$/,
    (d, instruction, road) =>
      `Tra ${spokenDistance(d)}, ${spokenInstruction(instruction)}${onto(road)}.`,
  ],
  [
    /^(.+?)(?: onto (.+))? now\.$/,
    (instruction, road) =>
      `Ora ${spokenInstruction(instruction)}${onto(road)}.`,
  ],
  [
    /^Contains modified Copernicus Sentinel data (2016 & 2017|2025)$/,
    (year) =>
      `Contiene dati Copernicus Sentinel modificati del ${year.replace('&', 'e')}`,
  ],
  [/^Open saved route: (.*?)$/, (n) => `Apri percorso salvato: ${n}`],
  [/^Delete saved route: (.*?)$/, (n) => `Elimina percorso salvato: ${n}`],

  [
    // Numbers and units are joined by a no-break space (`withUnit`): \s.
    /^(.*?)\s(km\/h|mph), no stops$/,
    (n, u) => `${n}\u00a0${u}, senza soste`,
  ],
  [/^Location of point (\d+)$/, (n) => `Luogo del punto ${n}`],
  [
    /^Clear location of point (\d+)$/,
    (n) => `Cancella il luogo del punto ${n}`,
  ],
  [/^Results for point (\d+)$/, (n) => `Risultati per il punto ${n}`],
  [/^Search of point (\d+)$/, (n) => `Ricerca del punto ${n}`],
  [
    /^Set (the start|the destination|stop (\d+)) on the map$/,
    (p, n) =>
      `Imposta ${n ? `la tappa ${n}` : p === 'the start' ? 'la partenza' : 'la destinazione'} sulla mappa`,
  ],

  [
    /^Avoiding unpaved roads adds (.+)\.$/,
    (distance) => `Evitare le strade non asfaltate aggiunge ${distance}.`,
  ],
  [/^(.+) in the dark$/, (distance) => `${distance} al buio`],
  [
    /^(Steep|Unpaved) (in|for) ([\d.,].*)$/,
    (kind, when, distance) =>
      `${kind === 'Steep' ? 'Ripido' : 'Non asfaltato'} ${when === 'in' ? 'tra' : 'per'} ${distance}`,
  ],
  [
    /^(\d+) steep grades?$/,
    (n) => `${n} ${n === '1' ? 'forte pendenza' : 'forti pendenze'}`,
  ],
  [/^([\d.,].*) unpaved$/, (distance) => `${distance} non asfaltati`],
  [
    /^([\d.,].*) without surface data$/,
    (distance) => `${distance} senza dati sul fondo`,
  ],
  [/^([\d.,\s]+) requests$/, (n) => `${n} richieste`],
  [
    /^The last route came from (.+), the fallback\.$/,
    (router) => `L'ultimo percorso viene da ${router}, il servizio di riserva.`,
  ],
  [
    /^The last route came from (.+)\.$/,
    (router) => `L'ultimo percorso viene da ${router}.`,
  ],
  [
    /^Shoulder: (.+) of the route \((.+)\); the rest not mapped\.$/,
    (share, length) =>
      `Banchina: ${share} del percorso (${length}); il resto non è mappato.`,
  ],
  [
    /^Leave by (.+) to arrive before sunset\.$/,
    (time) =>
      `Parti entro ${moment(time).replace(/^alle /, 'le ')} per arrivare prima del tramonto.`,
  ],
  [
    /^Daylight at the start from (.+)\.$/,
    (time) =>
      `Parti ${moment(time)
        .replace(/^alle /, 'dalle ')
        .replace(/^il /, 'dal ')
        .replace(/^l'/, "dall'")} in poi per avere luce alla partenza.`,
  ],
  [
    /^UV (\d+(?:–\d+)?) · (Low|Moderate|High|Very high|Extreme)$/,
    (value, category) =>
      `UV ${value} · ${({ Low: 'basso', Moderate: 'moderato', High: 'alto', 'Very high': 'molto alto', Extreme: 'estremo' } as Record<string, string>)[category]}`,
  ],
  [
    /^(\S+\s(?:km|mi)) of (\S+\s(?:km|mi))$/,
    (done, all) => `${done} di ${all}`,
  ],
  // Recorded activities (#156).
  [/^max\. (.+)$/, (value) => `max ${value}`],
  [
    /^avg\. (.+) · max\. (.+)$/,
    (average, max) => `media ${average} · max ${max}`,
  ],
  [/^Under (.+)$/, (value) => `Meno di ${value}`],
  [/^(.+) and over$/, (value) => `${value} o più`],
  [
    /^(\S+)\s(bpm|W), max\. (\S+)$/,
    (n, unit, max) => `${n}\u00a0${unit}, max ${max}`,
  ],
  [/^Stop of (\d+) min skipped$/, (n) => `Sosta di ${n} min saltata`],
  [/^total (.+)$/, (value) => `totale ${value}`],
  // Sunset and sunrise ahead while navigating, on screen and spoken.
  [/^Sunset in (\d+) min$/, (n) => `Tramonto tra ${n}\u00a0min`],
  [/^Sunrise in (\d+) min$/, (n) => `Alba tra ${n}\u00a0min`],
  [
    /^Sunset in (\d+) minutes?\.$/,
    (n) => `Il sole tramonta tra ${n === '1' ? 'un minuto' : `${n} minuti`}.`,
  ],
  [/^About (-?[\d.,\s]+\s(?:m|ft))$/, (value) => `Circa ${value}`],
  [
    /^Min (.+) · Max (.+) · Avg (.+)$/,
    (min, max, avg) => `Min ${min} · Max ${max} · Media ${avg}`,
  ],
  [
    /^(.+) · (.+) · Gain so far (.+) · Loss so far (.+)$/,
    (at, ele, up, down) =>
      `${at} · ${ele} · Salita finora ${up} · Discesa finora ${down}`,
  ],
  [
    /^Elevation gain (.+) · Elevation loss (.+)$/,
    (up, down) => `Dislivello positivo ${up} · Dislivello negativo ${down}`,
  ],
  [
    /^Finding directions… (\d+)\/(\d+)$/,
    (a, b) => `Ricerca delle indicazioni… ${a}/${b}`,
  ],
  [
    /^(Weather|Elevation) usage limit reached\. Try again in (\d+)(s| min| h)\.$/,
    (kind, n, unit) =>
      `Limite di utilizzo ${kind === 'Weather' ? 'del meteo' : "dell'altitudine"} raggiunto. Riprova tra ${wait(n, unit)}.`,
  ],
  [/^Recalculate in (\d+) s$/, (n) => `Ricalcola tra ${n}\u00a0s`],
  // The account's last sync and its request limits (src/app/account/).
  [/^Synced at (.+)$/, (time) => `Sincronizzato alle ${time}`],
  [
    /^([\d.,\s]+|< 1) KB of ([\d.,\s]+) KB$/,
    (used, limit) => `${used}\u00a0KB di ${limit}\u00a0KB`,
  ],
  [
    /^less than 1 KB of ([\d.,\s]+) KB$/,
    (limit) => `meno di 1\u00a0KB di ${limit}\u00a0KB`,
  ],
  [
    /^(\d+) items could not be read here and are in the file as stored\.$/,
    (n) =>
      `Qui non è stato possibile leggere ${n} elementi, che sono nel file così come erano salvati.`,
  ],
  [
    /^(\d+) items only on this device$/,
    (n) => `${n} elementi solo su questo dispositivo`,
  ],
  [
    /^(\d+) routes only on this device$/,
    (n) => `${n} percorsi solo su questo dispositivo`,
  ],
  [
    /^(\d+) places only on this device$/,
    (n) => `${n} luoghi solo su questo dispositivo`,
  ],
  [
    /^(\d+) routes on the account could not be read$/,
    (n) => `Impossibile leggere ${n} percorsi dell'account`,
  ],
  [
    /^(\d+) places on the account could not be read$/,
    (n) => `Impossibile leggere ${n} luoghi dell'account`,
  ],
  [
    /^(\d+) items on the account could not be read$/,
    (n) => `Impossibile leggere ${n} elementi dell'account`,
  ],
  [/^Last checked at (.+)$/, (time) => `Ultimo controllo alle ${time}`],
  [
    /^Last checked on (.+) at (.+)$/,
    (date, time) => `Ultimo controllo ${onDate(date)} alle ${time}`,
  ],
  [/^Sync warning: (.*?)$/, (n) => `Avviso di sincronizzazione: ${n}`],
  [/^Last synced at (.+)$/, (time) => `Ultima sincronizzazione alle ${time}`],
  [
    /^Last synced on (.+) at (.+)$/,
    (date, time) => `Ultima sincronizzazione ${onDate(date)} alle ${time}`,
  ],
  [
    /^Synced on (.+) at (.+)$/,
    (date, time) => `Sincronizzato ${onDate(date)} alle ${time}`,
  ],
  // New code's countdown, and its notice, which ends with a period.
  [
    /^New code in (\d+)s(\.?)$/,
    (n, end) => `Nuovo codice tra ${n}\u00a0s${end}`,
  ],
  [
    /^Too many codes were requested\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) =>
      `Sono stati richiesti troppi codici. Riprova tra ${wait(n, unit)}.`,
  ],
  [
    /^Too many attempts\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `Troppi tentativi. Riprova tra ${wait(n, unit)}.`,
  ],
  [/^Step (\d+) of (\d+)$/, (a, b) => `Passaggio ${a} di ${b}`],
  [/^(\d) of (\d)$/, (a, b) => `${a} di ${b}`],
  [
    /^We sent a code to (.+)\. It is valid for 10 minutes\.$/,
    (email) => `Abbiamo inviato un codice a ${email}. È valido per 10 minuti.`,
  ],
  [/^Climbs \((\d+)\)$/, (n) => `Salite (${n})`],
  [/^Roundabout, exit (\d+)$/, (n) => `Rotatoria, ${n}ª uscita`],
  [
    /^Weather sampled at (\d+) of (\d+) stops\.$/,
    (a, b) =>
      `Meteo rilevato in ${a} ${a === '1' ? 'tappa' : 'tappe'} su ${b}.`,
  ],
  [/^Point (\d+)$/, (n) => `Punto ${n}`],
  [
    /^Move the map to place point (\d+)$/,
    (n) => `Sposta la mappa per posizionare il punto ${n}`,
  ],
  [
    /^(\d+) more samples? here(, none worse)?$/,
    (n, none) =>
      `${n === '1' ? 'Un altro rilevamento' : `Altri ${n} rilevamenti`} qui${none ? ', nessuno peggiore' : ''}`,
  ],
  [/^(\d+) of (\d+) with alerts$/, (a, b) => `${a} su ${b} con avvisi`],
  [
    /^(\d+) points far from the track were not imported\.$/,
    (n) => `${n} punti lontani dalla traccia non sono stati importati.`,
  ],
  [
    /^(\d+) points past the 50-point limit were not imported\.$/,
    (n) => `${n} punti oltre il limite di 50 non sono stati importati.`,
  ],
  [
    /^(Route ready\. )?Off the road: (.*?)\.( The route uses the nearest road\.)?$/,
    (ready, p, nearest) =>
      `${ready ? 'Percorso pronto. ' : ''}Fuori strada: ${p.replaceAll('point ', 'punto ')}.${nearest ? ' Il percorso usa la strada più vicina.' : ''}`,
  ],
  [
    /^Route imported, without (\d+) points? of the file\. Edits recalculate only the changed sections\.$/,
    (n) =>
      `Percorso importato, senza ${n} ${n === '1' ? 'punto' : 'punti'} del file. Le modifiche ricalcolano solo i tratti cambiati.`,
  ],

  [/^1 local road section · (.+)$/, (d) => `1 tratto su strada locale · ${d}`],
  [
    /^This route cannot be followed exactly in (\d+) places:$/,
    (n) => `Questo percorso non può essere seguito esattamente in ${n} punti:`,
  ],
  [
    /^(\d+) local road sections · (.+)$/,
    (n, d) => `${n} tratti su strade locali · ${d}`,
  ],
  [/^Itinerary \((\d+)\)$/, (n) => `Indicazioni (${n})`],

  [/^(\d+) points$/, (n) => `${n} punti`],
  [/^(\d+) points at this place$/, (n) => `${n} punti in questo luogo`],
  [/^(\d+) points close together$/, (n) => `${n} punti vicini tra loro`],
  [
    /^See the (\d+) points$/,
    (n) => `Vedi ${/^(?:8|11)$/.test(n) ? 'gli' : 'i'} ${n} punti`,
  ],
  [/^(\d+) crossings here$/, (n) => `${n} attraversamenti qui`],
  [/^(\d+) instructions$/, (n) => `${n} indicazioni`],
  [
    /^(\d+) stretch(?:es)?(; grades and surface once loaded)?$/,
    (n, partial) =>
      `${n} ${n === '1' ? 'tratto' : 'tratti'}${partial ? '; pendenze e fondo una volta caricati' : ''}`,
  ],
  [
    /^(\d+) (sheet|sheets), (\d+) pages$/,
    (n, sheets, pages) =>
      `${n} ${sheets === 'sheet' ? 'foglio' : 'fogli'}, ${pages} pagine`,
  ],
  [/^at ([\d.,]+\s(?:km\/h|mph))$/, (speed) => `a ${speed}`],
  [/^Set point (\d+)\.$/, (n) => `Imposta il punto ${n}.`],
  [/^Stop · (.+)$/, (at) => `Tappa · ${at}`],
  [/^Select point (\d+)$/, (n) => `Seleziona il punto ${n}`],
  [/^Remove point (\d+)$/, (n) => `Rimuovi il punto ${n}`],
  [/^Move point (\d+)$/, (n) => `Sposta il punto ${n}`],
  [/^(\d+)\. (Start|Destination|Via)$/, (n, kind) => `${n}. ${it[kind]}`],
];
/** A date with its article: "l'8 nov", "il 9 nov". */
const onDate = (date: string) =>
  /^(?:8|11)\b/.test(date) ? `l'${date}` : `il ${date}`;
/** A time of the day, or a date with it, as when something happens. */
const moment = (time: string) =>
  /^\d{1,2}:/.test(time) ? `alle ${time}` : onDate(time);
/** How long to wait, with the no-break space that goes before the unit. */
const wait = (n: string, unit: string) => `${n}\u00a0${unit.trim()}`;
/** A spoken distance: the unit word translated, singular for 1. */
function spokenDistance(distance: string): string {
  const words: Record<string, [string, string]> = {
    meters: ['metro', 'metri'],
    kilometers: ['chilometro', 'chilometri'],
    feet: ['piede', 'piedi'],
    miles: ['miglio', 'miglia'],
  };
  return distance.replace(
    /[a-z]+$/,
    (w) => words[w]?.[/^1\s/.test(distance) ? 0 : 1] ?? w,
  );
}
/** Where a spoken arrival is, with the article of what the app named itself. */
function toStop(stop: string): string {
  if (stop === 'Return to start') return 'al punto di partenza';
  if (stop === 'Stop') return 'a una tappa';
  const [, number] = /^Stop (\d+)$/.exec(stop) ?? [];
  return number ? `alla tappa ${number}` : `a ${translate(stop, 'it-IT')}`;
}
/** The road a turn leads to: "in Via Roma", "sulla SS12", "sull'A1". */
const onto = (road: string | undefined) => {
  if (!road) return '';
  if (
    /^(?:strada (?:statale|provinciale|regionale|comunale)|superstrada|tangenziale|circonvallazione)\b|^(?:SS|SP|SR|E) ?\d/i.test(
      road,
    )
  )
    return ` sulla ${road}`;
  if (/^autostrada\b|^A ?\d/i.test(road)) return ` sull'${road}`;
  if (
    /^(?:lung(?:o|ar|ad)\p{L}*|(?:grande )?raccordo|viadotto|ponte)(?!\p{L})/iu.test(
      road,
    )
  )
    return ` sul ${road}`;
  return ` ${/^(?:via|viale|vicolo|corso|piazza|piazzale|piazzetta|largo|strada|contrada|borgo|salita|galleria)\b/i.test(road) ? 'in' : 'su'} ${road}`;
};
const ORDINALS = [
  'prima',
  'seconda',
  'terza',
  'quarta',
  'quinta',
  'sesta',
  'settima',
  'ottava',
  'nona',
  'decima',
];
/**
 * A maneuver instruction to be spoken: translated, mid-sentence, as a whole
 * sentence of what the banner shortens.
 */
function spokenInstruction(instruction: string): string {
  const source = instruction.charAt(0).toUpperCase() + instruction.slice(1);
  const words = translate(source, 'it-IT')
    .replace(/^Leggermente a/, 'svolta leggermente a')
    .replace(/^Svolta stretta a/, 'svolta bruscamente a')
    .replace(
      /^(Sinistra|Destra)$/,
      (_, side: string) => `svolta a ${side.toLowerCase()}`,
    )
    .replace(/^Dritto$/, 'prosegui dritto')
    .replace(/^Inversione a U$/, 'fai inversione a U')
    .replace(/^Rampa\b/, 'prendi la rampa')
    .replace(/^Uscita\b/, "prendi l'uscita")
    .replace(/^Rotatoria$/, 'entra nella rotatoria')
    .replace(
      /^Rotatoria, (\d+)ª uscita$/,
      (_, n: string) =>
        `alla rotatoria prendi la ${ORDINALS[Number(n) - 1] ?? `${n}ª`} uscita`,
    );
  return words.charAt(0).toLowerCase() + words.slice(1);
}
export const dictionary: Words = { words: it, patterns };
