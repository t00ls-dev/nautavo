import { translate, type Words } from '../../dictionary';

/**
 * The app in French, by its English source, with the title and the
 * description of every page, addressing the reader as "vous". Glossary (one term
 * per concept): Itinéraire is the route, Trace the track of a file, Parcours the
 * TCX and FIT course; Indications both the directions and the tab that lists
 * them, Virages the turns a device announces. Départ is the start, and the
 * departure too, which is Heure de départ where the two could be confused;
 * Destination / Étape are the other points. Altitude is the elevation, Dénivelé
 * its gain and loss; Revêtement the surface, Franchissements the Crossings
 * coloring (bridges, tunnels, ferries), Vigilance the Attention notice,
 * Sauvegarde the saved routes and favorites file. A no-break space goes before
 * : ; ? and !, as French writes them, but for the title of a page.
 */
const fr: Record<string, string> = {
  // The titles and the descriptions of the pages (src/seo.ts).
  'Nautavo: Route Planner & GPX Export':
    "Nautavo: Planificateur d'itinéraires et export GPX",
  'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, then print, share or download GPX.':
    'Créez des itinéraires sur de vraies routes, importez GPX, FIT ou TCX, rejouez vos activités, voyez météo, altitude et revêtement, imprimez et exportez en GPX.',
  'Nautavo: Route Planner': "Nautavo: Planificateur d'itinéraires",
  'Nautavo: Saved': 'Nautavo: Enregistrés',
  'Nautavo: My account': 'Nautavo: Mon compte',
  'Nautavo: Settings': 'Nautavo: Réglages',
  'Nautavo: Route Planning & GPX Help':
    'Nautavo: Aide pour créer et exporter des itinéraires',
  'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.':
    'Apprenez à créer et modifier des itinéraires, à importer GPX, FIT et TCX, à lire météo, altitude, revêtement et franchissements, à imprimer et à partager.',
  "Nautavo: What's New": 'Nautavo: Nouveautés',
  'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.':
    "Découvrez ce qui a changé dans Nautavo\u00a0: les principales nouveautés du planificateur d'itinéraires et de l'export GPX, avec les mois précédents.",
  "Nautavo: What's New in December 2026":
    'Nautavo: Nouveautés de décembre 2026',
  'The main changes in Nautavo in December 2026: the new home page, the account with sync, the address search, Attention, and a clearer map and weather.':
    "Les principaux changements de Nautavo en décembre 2026\u00a0: page d'accueil, compte avec synchronisation, recherche d'adresses, Vigilance, carte et météo.",
  "Nautavo: What's New in November 2026":
    'Nautavo: Nouveautés de novembre 2026',
  'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.':
    'Les principaux changements de Nautavo en novembre 2026\u00a0: première version, navigation, favoris, activités enregistrées, impression, franchissements et plus.',
  'Nautavo: A Komoot Alternative for Route Planning':
    'Nautavo: Une alternative à Komoot pour vos itinéraires',
  'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.':
    "Comparez Nautavo et Komoot\u00a0: création d'itinéraires, import GPX, FIT et TCX, météo, altitude, impression, navigation, et comment passer de l'un à l'autre.",
  'Nautavo: Route Planners Compared':
    "Nautavo: Comparatif de planificateurs d'itinéraires",
  'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.':
    'Nautavo, Komoot, Strava, Ride with GPS et Plotaroute comparés\u00a0: itinéraires, import et export, météo, altitude, cartes hors connexion et navigation.',
  'Nautavo: How to Create a GPX File': 'Nautavo: Comment créer un fichier GPX',
  'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.':
    "Créez un fichier GPX à partir d'un itinéraire tracé sur la carte\u00a0: placez les points, vérifiez-le et exportez la trace en GPX, TCX ou FIT.",
  'Nautavo: How to Plan a Cycling Route':
    'Nautavo: Comment planifier un itinéraire à vélo',
  'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.':
    "Planifiez un itinéraire à vélo sur de vraies routes, vérifiez la météo à l'heure de passage, les montées et le revêtement, puis exportez-le ou imprimez-le.",
  'Nautavo: Privacy': 'Nautavo: Confidentialité',
  'What Nautavo keeps on your device and in your account, what it sends to routing, search, weather and map services, and how visits are counted.':
    "Ce que Nautavo garde sur votre appareil et votre compte, ce qu'il envoie aux services de route, recherche, météo et carte, et le comptage des visites.",
  'Nautavo: Terms of Use': "Nautavo: Conditions d'utilisation",
  'The terms for using Nautavo: a route planner offered as it is, the account and its sync, map data and services, and the traffic rules on the way.':
    "Les conditions d'utilisation de Nautavo, proposé en l'état\u00a0: le compte et sa synchronisation, les données de la carte, les services et le code de la route.",
  Navigate: 'Naviguer',
  'Start navigation': 'Démarrer la navigation',
  'End navigation': 'Quitter la navigation',
  End: 'Quitter',
  // A waypoint of a file without a name.
  Stop: 'Étape',
  Navigation: 'Navigation',
  'Before you go': 'Avant de partir',
  'Navigation is still being tested and can go wrong, especially without signal. For long trips, you can':
    'La navigation est encore en test et peut se tromper, surtout sans réseau. Pour les longs trajets, vous pouvez',
  'export the route': "exporter l'itinéraire",
  'to a navigation app.': 'vers une application de navigation.',
  'Continue navigation?': 'Reprendre la navigation\u00a0?',
  'The page reloaded during navigation. Continue on the same route?':
    "La page s'est rechargée pendant la navigation. Continuer sur le même itinéraire\u00a0?",
  'Continue navigation': 'Reprendre la navigation',
  'Not now': 'Pas maintenant',
  'Avoid handling the phone while moving: use a mount in view and check the route before you leave.':
    "Ne manipulez pas le téléphone en roulant\u00a0: fixez-le sur un support bien visible et vérifiez l'itinéraire avant de partir.",
  'Keep this tab open and the screen on, or the browser stops following you.':
    "Gardez cet onglet ouvert et l'écran allumé, sinon le navigateur cesse de vous suivre.",
  "Don't show this notice again": 'Ne plus afficher ce message',
  'Show the start notice': 'Afficher le message de départ',
  'Off the route, a way back is recalculated when online; turn it off to follow the planned track exactly.':
    "Hors de l'itinéraire, un chemin de retour est recalculé si vous êtes en ligne\u00a0; désactivez cette option pour suivre exactement la trace prévue.",
  'Recalculate off route': 'Recalculer hors itinéraire',
  'Automatic recalculation on': 'Recalcul automatique activé',
  'Turn off': 'Désactiver',
  Then: 'Ensuite',
  'You have arrived': 'Vous êtes arrivé à destination',
  'Weak GPS signal': 'Signal GPS faible',
  'Waiting for GPS': 'En attente du GPS',
  'Route overview': "Vue d'ensemble",
  'Re-center': 'Recentrer',
  'North up': 'Nord en haut',
  'Compass imprecise. Move the phone in a figure 8.':
    'Boussole imprécise. Faites un 8 avec le téléphone.',
  'This browser cannot draw the map. The panel still plans and exports the route.':
    "Ce navigateur ne peut pas afficher la carte. Le panneau permet toujours de planifier et d'exporter l'itinéraire.",
  'The map could not be loaded. The route still shows.':
    "Impossible de charger la carte. L'itinéraire reste affiché.",
  'Terrain Tiles by Mapzen on AWS Open Data':
    'Terrain Tiles de Mapzen sur AWS Open Data',
  'Elevation sources: SRTM, GMTED2010, ETOPO1 and others':
    "Sources d'altitude\u00a0: SRTM, GMTED2010, ETOPO1 et autres",
  'This browser cannot draw the map. Follow the directions.':
    'Ce navigateur ne peut pas afficher la carte. Suivez les indications.',
  'Back to route': "Retour à l'itinéraire",
  'Which way are you going?': 'Dans quel sens allez-vous\u00a0?',
  'Recalculate route': "Recalculer l'itinéraire",
  'Recalculating…': 'Nouveau calcul…',
  'Route recalculated': 'Itinéraire recalculé',
  'Could not recalculate the route': "Impossible de recalculer l'itinéraire",
  'Off the route': "Hors de l'itinéraire",
  'You have arrived.': 'Vous êtes arrivé à destination.',
  'You are off the route.': "Vous avez quitté l'itinéraire.",
  'Back on the route.': "Vous êtes de retour sur l'itinéraire.",
  'Route recalculated.': 'Itinéraire recalculé.',
  'Navigation started.': 'Navigation démarrée.',
  'Speak the directions': 'Énoncer les indications',
  Development: 'Développement',
  Build: 'Version',
  'Show Turnstile while it checks':
    'Afficher Turnstile pendant la vérification',
  'Voice on': 'Voix activée',
  'Voice off': 'Voix désactivée',
  'Upcoming turns': 'Prochaines indications',
  Now: 'Maintenant',
  'Place or coordinates': 'Lieu ou coordonnées',
  'Your location is not available.': "Votre position n'est pas disponible.",
  'Search is unavailable right now.':
    "La recherche n'est pas disponible pour le moment.",
  'Choose the place from the search, or paste coordinates.':
    'Choisissez le lieu dans la recherche ou collez des coordonnées.',
  Place: 'Lieu',
  'Edit favorite': 'Modifier le favori',
  'Shared without elevation.': 'Partagé sans altitude.',
  'Favorite saved on this device.': 'Favori enregistré sur cet appareil.',
  'Could not save the favorite on this device.':
    "Impossible d'enregistrer le favori sur cet appareil.",
  'This point': 'Ce point',
  'E.g. Corner bakery': 'Ex.\u00a0: Boulangerie du coin',
  Icon: 'Icône',
  Home: 'Domicile',
  Work: 'Travail',
  Favorite: 'Favori',
  Save: 'Enregistrer',
  Name: 'Nom',
  'Favorite deleted.': 'Favori supprimé.',
  'Could not access favorites.': "Impossible d'accéder aux favoris.",
  Backup: 'Sauvegarde',
  'Backup not saved': 'Sauvegarde non enregistrée',
  'Backup download started.': 'Téléchargement de la sauvegarde lancé.',
  'Account data download started.':
    'Téléchargement des données du compte lancé.',
  'Signed out on this device. Keep this page open: the account ends the session once you are online.':
    'Vous êtes déconnecté sur cet appareil. Gardez cette page ouverte\u00a0: le compte mettra fin à la session dès que vous serez en ligne.',
  'Local route storage is blocked by another tab.':
    'Le stockage local des itinéraires est bloqué par un autre onglet.',
  'All data was read. Tap Save backup again.':
    'Toutes les données ont été lues. Touchez de nouveau Créer une sauvegarde.',
  'Could not read all data. No backup was saved.':
    "Impossible de lire toutes les données. Aucune sauvegarde n'a été enregistrée.",
  'No favorites. Add one here.': 'Aucun favori. Ajoutez-en un ici.',
  'Add favorite': 'Ajouter un favori',
  'Favorite places': 'Lieux favoris',
  Favorites: 'Favoris',
  'Name the favorite before saving.':
    "Nommez le favori avant de l'enregistrer.",
  'Invalid favorite place.': 'Lieu favori non valide.',
  'This favorite was deleted in another tab.':
    'Ce favori a été supprimé dans un autre onglet.',
  'A favorite with this name already exists.': 'Un favori porte déjà ce nom.',
  'A favorite with this name already exists. Replace it or use another name?':
    'Un favori porte déjà ce nom. Le remplacer ou utiliser un autre nom\u00a0?',
  'Use another name': 'Utiliser un autre nom',
  'Replace favorite': 'Remplacer le favori',
  'Favorite restored.': 'Favori rétabli.',
  'A saved route with this name already exists.':
    'Un itinéraire enregistré porte déjà ce nom.',
  'Saved route restored.': 'Itinéraire enregistré rétabli.',
  'Invalid favorite in the backup.': 'Favori non valide dans la sauvegarde.',
  'Straight line, not by road': 'En ligne droite, pas par la route',
  'No map. The route and your position still show.':
    "Pas de carte. L'itinéraire et votre position restent affichés.",
  'Navigation needs location, which this browser does not offer here.':
    'La navigation a besoin de votre position, que ce navigateur ne fournit pas ici.',
  'This needs a connection. Try again when you are back online.':
    'Une connexion est nécessaire. Réessayez une fois en ligne.',
  'No connection. The route on screen is kept; calculate it again when you are back online.':
    "Pas de connexion. L'itinéraire affiché est conservé\u00a0; recalculez-le une fois en ligne.",
  'No connection. The route will be calculated when the connection returns.':
    "Pas de connexion. L'itinéraire sera calculé au retour de la connexion.",
  'No connection. The weather will load when the connection returns.':
    'Pas de connexion. La météo se chargera au retour de la connexion.',
  'No connection. The elevation will load when the connection returns.':
    "Pas de connexion. L'altitude se chargera au retour de la connexion.",
  'No connection. The surface will load when the connection returns.':
    'Pas de connexion. Le revêtement se chargera au retour de la connexion.',
  'No connection. Directions will be added when the connection returns.':
    'Pas de connexion. Les indications seront ajoutées au retour de la connexion.',
  'You are offline. The route on screen and saved routes still work; routing, search, weather, elevation and surface need a connection.':
    "Vous êtes hors connexion. L'itinéraire affiché et les itinéraires enregistrés restent disponibles\u00a0; le calcul, la recherche, la météo, l'altitude et le revêtement ont besoin d'une connexion.",
  'View weather': 'Voir la météo',
  'Show on map': 'Afficher sur la carte',
  Weather: 'Météo',
  'Wind toward': 'Vent direction',
  'Zoom in to see them': 'Zoomez pour les voir',
  'Zoom in to separate them': 'Zoomer pour les séparer',
  North: 'Nord',
  'North-east': 'Nord-est',
  East: 'Est',
  'South-east': 'Sud-est',
  South: 'Sud',
  'South-west': 'Sud-ouest',
  West: 'Ouest',
  'North-west': 'Nord-ouest',
  'Calm wind': 'Vent calme',
  'Wind unavailable': 'Vent indisponible',
  'Departure must be within the last 90 days.':
    'Le départ doit se situer dans les 90 derniers jours.',
  'No alert': 'Aucune alerte',
  Rain: 'Pluie',
  'Weather along the route': "Météo le long de l'itinéraire",
  'Loading weather…': 'Chargement de la météo…',
  'Weather data license: CC BY 4.0':
    'Licence des données météo\u00a0: CC BY 4.0',
  'Try again': 'Réessayer',
  'Updating weather…': 'Mise à jour de la météo…',
  'Passage times exceed the fetched interval.':
    'Les heures de passage dépassent la période demandée.',
  'Weather data by Open-Meteo': "Données météo d'Open-Meteo",
  'Passage times and risk summaries calculated by Nautavo.':
    'Heures de passage et résumés des risques calculés par Nautavo.',
  'Automatic departure': 'Départ automatique',
  'Choose departure': "Choisir l'heure de départ",
  'Choose a departure to see the weather along the route.':
    "Choisissez une heure de départ pour voir la météo le long de l'itinéraire.",
  'Choose a departure date and time.':
    'Choisissez une date et une heure de départ.',
  'Departure and arrival, including the weather margin, must fit within the 16-day forecast.':
    "Le départ et l'arrivée, marge météo comprise, doivent tenir dans les 16 jours de prévisions.",
  'Calculate or import a route first.':
    "Calculez ou importez d'abord un itinéraire.",
  'Weather service returned an invalid response.':
    'Le service météo a renvoyé une réponse non valide.',
  'Weather usage limit reached.': "Limite d'utilisation de la météo atteinte.",
  'Elevation usage limit reached.':
    "Limite d'utilisation de l'altitude atteinte.",
  'Weather unavailable. Try again.': 'Météo indisponible. Réessayez.',
  'Weather request timed out. Try again.':
    'La demande de météo a pris trop de temps. Réessayez.',
  'Weather network error. Check your connection and try again.':
    'Erreur réseau pour la météo. Vérifiez votre connexion et réessayez.',
  Thunderstorm: 'Orage',
  'Heavy rain': 'Forte pluie',
  'Rain risk': 'Risque de pluie',
  'Light rain likely': 'Pluie faible probable',
  'Fog / low visibility': 'Brouillard / faible visibilité',
  'Strong wind gusts': 'Fortes rafales de vent',
  'Cold / possible ice': 'Froid / verglas possible',
  'Extreme heat': 'Chaleur extrême',
  'Some weather data unavailable': 'Certaines données météo manquent',
  'Clear sky': 'Ciel dégagé',
  'Mainly clear': 'Plutôt dégagé',
  'Partly cloudy': 'Partiellement nuageux',
  Overcast: 'Couvert',
  Fog: 'Brouillard',
  'Freezing fog': 'Brouillard givrant',
  'Light drizzle': 'Bruine légère',
  'Moderate drizzle': 'Bruine modérée',
  'Dense drizzle': 'Bruine dense',
  'Freezing drizzle': 'Bruine verglaçante',
  'Light rain': 'Pluie faible',
  'Moderate rain': 'Pluie modérée',
  'Freezing rain': 'Pluie verglaçante',
  'Light snow': 'Neige faible',
  'Moderate snow': 'Neige modérée',
  'Heavy snow': 'Forte neige',
  'Snow grains': 'Neige en grains',
  'Rain showers': 'Averses de pluie',
  'Heavy rain showers': 'Fortes averses',
  'Snow showers': 'Averses de neige',
  'Thunderstorm with hail': 'Orage avec grêle',
  'Weather unavailable': 'Météo indisponible',
  'Layers and analyses': 'Calques et analyses',
  'Base map': 'Fond de carte',
  Itinerary: 'Indications',
  Language: 'Langue',
  Route: 'Itinéraire',
  'Or start from': 'Ou commencer par',
  'Import a file': 'Importer un fichier',
  'Mark the exact spot': "Indiquer l'endroit exact",
  'Move the map to mark the exact spot':
    "Déplacez la carte pour indiquer l'endroit exact",
  'Address, place or coordinates': 'Adresse, lieu ou coordonnées',
  'Address or place': 'Adresse ou lieu',
  'Results near the map': 'Résultats près de la carte',
  'Results near you or the map': 'Résultats près de vous ou de la carte',
  'Other regions': 'Autres régions',
  Results: 'Résultats',
  Coordinates: 'Coordonnées',
  'Search in another region': 'Chercher dans une autre région',
  'Number not found': 'Numéro introuvable',
  Back: 'Retour',
  'You are offline. The search needs a connection.':
    "Vous êtes hors connexion. La recherche a besoin d'une connexion.",
  'The search is busy. Wait a moment and try again.':
    'La recherche est très sollicitée. Patientez un instant et réessayez.',
  'Place the start with the crosshair': 'Placez le départ avec le viseur',
  'Plan a route': 'Planifier un itinéraire',
  'GPX, FIT or TCX': 'GPX, FIT ou TCX',
  Standard: 'Standard',
  Topographic: 'Topographique',
  Satellite: 'Satellite',
  'Share GPX': 'Partager le GPX',
  'Map point': 'Point sur la carte',
  'Suggestions unavailable. Press Enter to search addresses.':
    'Suggestions indisponibles. Appuyez sur Entrée pour chercher une adresse.',
  'No suggestions found. Press Enter to search addresses.':
    'Aucune suggestion. Appuyez sur Entrée pour chercher une adresse.',
  'The route already has 50 points.': "L'itinéraire a déjà 50 points.",
  'Route panel': "Panneau de l'itinéraire",
  'Map credits': 'Crédits de la carte',
  '© OpenStreetMap contributors': "© contributeurs d'OpenStreetMap",
  Close: 'Fermer',
  'Open near me': 'Ouvrir près de moi',
  'Use my location': 'Utiliser ma position',
  'Full screen': 'Plein écran',
  'Location requires HTTPS. Open the secure site or choose a point on the map.':
    'La position nécessite HTTPS. Ouvrez le site sécurisé ou choisissez un point sur la carte.',
  'This browser does not support location. Choose a point on the map.':
    'Ce navigateur ne fournit pas la position. Choisissez un point sur la carte.',
  'Finding your location…': 'Recherche de votre position…',
  'Location permission denied. Allow location in your browser site settings, then try again. You can still plan routes without GPS.':
    'Accès à la position refusé. Autorisez-le pour ce site dans les réglages du navigateur, puis réessayez. Vous pouvez toujours planifier sans GPS.',
  'Location timed out. Move to an open area and try again, or choose a point on the map.':
    'La position a mis trop de temps. Placez-vous dans un endroit dégagé et réessayez, ou choisissez un point sur la carte.',
  'Location unavailable. Check your device location settings or choose a point on the map.':
    "Position indisponible. Vérifiez les réglages de localisation de l'appareil ou choisissez un point sur la carte.",
  Help: 'Aide',
  'Terms of use': "Conditions d'utilisation",
  'Save route': 'Enregistrer',
  'Save route (title)': "Enregistrer l'itinéraire",
  Export: 'Exporter',
  Ascent: 'Dénivelé',
  Show: 'Afficher',
  'Show ascent': 'Afficher le dénivelé',
  'No departure': "Pas d'heure de départ",
  'Main roads': 'Routes principales',
  'Avoid unpaved': 'Sans routes non revêtues',
  'Avoid unpaved roads': 'Éviter les routes non revêtues',
  'This route may use unpaved roads.':
    'Cet itinéraire peut emprunter des routes non revêtues.',
  'This route uses a ferry.': 'Cet itinéraire prend un ferry.',
  'Take the ferry': 'Prenez le ferry',
  'Allow unpaved roads': 'Autoriser les routes non revêtues',
  'Longer than the daylight at this speed.':
    'À cette vitesse, le trajet dure plus longtemps que le jour.',
  // Services in Settings (#51), only in a development build.
  Services: 'Services',
  Routes: 'Itinéraires',
  Search: 'Recherche',
  Failed: 'Échec',
  Refused: 'Refusé',
  'Route too long': 'Itinéraire trop long',
  'No road near a point': "Aucune route près d'un point",
  'No route between the points': 'Aucun chemin entre les points',
  Limit: 'Limite',
  Offline: 'Hors connexion',
  'Not used': 'Non utilisé',
  Fallback: 'Solution de secours',
  map: 'carte',
  relief: 'relief',
  satellite: 'satellite',
  'up to 1 per second': "jusqu'à 1 par seconde",
  'moderate use': 'usage modéré',
  'no limit': 'sans limite',
  'no published limit': 'aucune limite publiée',
  '1 request': '1 requête',
  Minute: 'Minute',
  Hour: 'Heure',
  'Coordinates for weather and elevation on this page, as Open-Meteo counts them; the app stops just below its free limits.':
    "Coordonnées pour la météo et l'altitude sur cette page, telles qu'Open-Meteo les compte\u00a0; l'application s'arrête juste avant les limites gratuites.",
  to: 'à',
  'Name the route to save it.': "Nommez l'itinéraire pour l'enregistrer.",
  'Route file': "Fichier de l'itinéraire",
  'File format': 'Format du fichier',
  'For any app or device': 'Pour toute application ou tout appareil',
  'Announces the turns on GPS devices':
    'Annonce les virages sur les appareils GPS',
  'For Garmin, Wahoo and similar devices':
    'Pour Garmin, Wahoo et appareils similaires',
  Send: 'Envoyer',
  'Recalculated when opened': "Recalculé à l'ouverture",
  'Update saved route': 'Mettre à jour',
  'Saved routes': 'Itinéraires enregistrés',
  'No saved routes': 'Aucun itinéraire enregistré',
  'Save a route to find and open it again here.':
    'Enregistrez un itinéraire pour le retrouver et le rouvrir ici.',
  Open: 'Ouvrir',
  'Download GPX': 'Télécharger le GPX',
  Delete: 'Supprimer',
  'Save backup': 'Créer une sauvegarde',
  'Import backup': 'Importer une sauvegarde',
  // The optional account (src/app/account/).
  'My account': 'Mon compte',
  'Sent to': 'Envoyé à',
  'Edit email': "Modifier l'e-mail",
  Next: 'Continuer',
  'Type DELETE to confirm': 'Saisissez SUPPRIMER pour confirmer',
  DELETE: 'SUPPRIMER',
  Email: 'E-mail',
  'Send code': 'Envoyer le code',
  'Wait for the check…': 'Attendez la vérification…',
  'Enter the code we sent to your email':
    'Saisissez le code envoyé à votre adresse e-mail',
  'Confirm code': 'Confirmer le code',
  'Check the code and type it again.':
    'Vérifiez le code et saisissez-le de nouveau.',
  'Could not check the code. Check your connection and type it again.':
    'Impossible de vérifier le code. Vérifiez votre connexion et saisissez-le de nouveau.',
  'Too many attempts. Try again later.':
    'Trop de tentatives. Réessayez plus tard.',
  'Too many codes were requested. Try again later.':
    'Trop de codes demandés. Réessayez plus tard.',
  'By signing in you accept the': 'En vous connectant, vous acceptez les',
  Terms: 'Conditions',
  'and the': 'et la',
  'Privacy notice': 'Politique de confidentialité',
  'Sign in': 'Se connecter',
  'New code': 'Nouveau code',
  'A code was sent to this email less than a minute ago.':
    "Un code a été envoyé à cette adresse il y a moins d'une minute.",
  'Code sent.': 'Code envoyé.',
  'Download my account data': 'Télécharger les données de mon compte',
  'Keep a copy before deleting': 'Gardez une copie avant de supprimer',
  'Sign out': 'Se déconnecter',
  'Routes stay on this device': 'Les itinéraires restent sur cet appareil',
  'Sync now': 'Synchroniser maintenant',
  'Needs a connection': 'Connexion nécessaire',
  'Did not finish. Try again.': 'Non terminé. Réessayez.',
  'Too many requests. Try later.': 'Trop de demandes. Réessayez plus tard.',
  'Sync active in another tab': 'Synchronisation active dans un autre onglet',
  'Another tab was syncing': 'Un autre onglet synchronisait',
  'Some changes not synced': 'Modifications non synchronisées',
  'Account space': 'Espace du compte',
  'Not known yet': 'Pas encore connu',
  'Delete account': 'Supprimer le compte',
  'Delete account?': 'Supprimer le compte\u00a0?',
  'Deletion is permanent. Before you continue, check what changes.':
    'La suppression est définitive. Avant de continuer, vérifiez ce qui change.',
  'On the account': 'Sur le compte',
  'The account and its synced routes and favorites will be deleted.':
    'Le compte et ses itinéraires et favoris synchronisés seront supprimés.',
  'On this device': 'Sur cet appareil',
  'The copies already saved in this browser stay.':
    'Les copies déjà enregistrées dans ce navigateur restent.',
  "Ask for a one-time code to confirm that you have access to the account's email.":
    "Demandez un code à usage unique pour confirmer que vous avez accès à l'adresse e-mail du compte.",
  'Account email': 'E-mail du compte',
  '6-digit code': 'Code à 6 chiffres',
  'Send a new code': 'Envoyer un nouveau code',
  'Checking the code…': 'Vérification du code…',
  'Deletion is permanent. It erases the account and its synced routes and favorites.':
    'La suppression est définitive. Elle efface le compte et ses itinéraires et favoris synchronisés.',
  'The confirmation expired. Ask for a new code.':
    'La confirmation a expiré. Demandez un nouveau code.',
  'Account deleted': 'Compte supprimé',
  'Your session has ended. The routes and favorites already in this browser are still in Saved.':
    'Votre session est terminée. Les itinéraires et favoris déjà présents dans ce navigateur restent dans Enregistrés.',
  'Go to Saved': 'Aller à Enregistrés',
  Privacy: 'Confidentialité',
  'Could not confirm whether the account was deleted.':
    'Impossible de savoir si le compte a été supprimé.',
  'Syncing…': 'Synchronisation…',
  '1 item could not be read here and is in the file as stored.':
    "1 élément n'a pas pu être lu ici et figure dans le fichier tel qu'il était enregistré.",
  '1 item only on this device': '1 élément seulement sur cet appareil',
  'To keep a copy, go to Settings and tap Save backup.':
    'Pour garder une copie, allez dans Réglages et touchez Créer une sauvegarde.',
  'Over the size limit for a route':
    "Dépasse la taille maximale d'un itinéraire",
  'Over the size limit for a place': "Dépasse la taille maximale d'un lieu",
  'No room on the account': 'Plus de place sur le compte',
  'The server has no room for now':
    "Le serveur n'a plus de place pour le moment",
  'The account has reached its item limit':
    "Le compte a atteint son nombre maximal d'éléments",
  'Not everything synced': "Tout n'est pas synchronisé",
  'The account has an earlier version.': 'Le compte a une version antérieure.',
  'This route is only on this device.':
    'Cet itinéraire est seulement sur cet appareil.',
  'Could not confirm whether the account has a copy of this route.':
    'Impossible de savoir si le compte a une copie de cet itinéraire.',
  'No room to sync the changes':
    'Pas de place pour synchroniser les modifications',
  'Not synced yet': 'Pas encore synchronisé',
  '1 route only on this device': '1 itinéraire seulement sur cet appareil',
  '1 place only on this device': '1 lieu seulement sur cet appareil',
  '1 route on the account could not be read':
    "1 itinéraire du compte n'a pas pu être lu",
  '1 place on the account could not be read':
    "1 lieu du compte n'a pas pu être lu",
  '1 item on the account could not be read':
    "1 élément du compte n'a pas pu être lu",
  "We'll try again when you reopen the app.":
    "Nous réessaierons quand vous rouvrirez l'application.",
  'See routes': 'Voir les itinéraires',
  'See places': 'Voir les lieux',
  'See items': 'Voir les éléments',
  Hide: 'Masquer',
  'The account refused it': "Le compte l'a refusé",
  'Sending code…': 'Envoi du code…',
  'Signing in…': 'Connexion…',
  'Exporting…': 'Export…',
  'Deleting the account…': 'Suppression du compte…',
  'Enter a valid email address.': 'Saisissez une adresse e-mail valide.',
  'Enter the 6-digit code.': 'Saisissez le code à 6 chiffres.',
  'Your session ended. Sign in again.':
    'Votre session est terminée. Reconnectez-vous.',
  'Signed out. Your routes stay on this device.':
    'Vous êtes déconnecté. Vos itinéraires restent sur cet appareil.',
  'Wrong code. Check it and try again.':
    'Code incorrect. Vérifiez-le et réessayez.',
  'This code has expired. Ask for a new one.':
    'Ce code a expiré. Demandez-en un nouveau.',
  'Too many tries. Ask for a new code.':
    "Trop d'essais. Demandez un nouveau code.",
  'The check did not pass. Try again.':
    "La vérification n'a pas abouti. Réessayez.",
  'The code could not be sent. Try again later.':
    "Impossible d'envoyer le code. Réessayez plus tard.",
  'Something went wrong. Try again.': 'Un problème est survenu. Réessayez.',
  'Saved route opened.': 'Itinéraire enregistré ouvert.',
  'Saved route deleted.': 'Itinéraire enregistré supprimé.',
  'Could not access saved routes.':
    "Impossible d'accéder aux itinéraires enregistrés.",
  'Local route storage is unavailable in this browser.':
    "Le stockage local des itinéraires n'est pas disponible dans ce navigateur.",
  'Route saved on this device.': 'Itinéraire enregistré sur cet appareil.',
  'Could not save locally. Download the GPX to keep it.':
    "Impossible d'enregistrer sur cet appareil. Téléchargez le GPX pour garder l'itinéraire.",
  'Choose a backup smaller than 50 MB.':
    'Choisissez une sauvegarde de moins de 50 Mo.',
  'Could not import this route backup.':
    "Impossible d'importer cette sauvegarde d'itinéraires.",
  'Route name': "Nom de l'itinéraire",
  'Average speed': 'Vitesse moyenne',
  General: 'Général',
  'Move points': 'Déplacer les points',
  Magnifier: 'Loupe',
  Crosshair: 'Viseur',
  Cancel: 'Annuler',
  'Drag or use the arrow keys to reorder':
    'Glissez ou utilisez les flèches du clavier pour réordonner',
  Confirm: 'Confirmer',
  Outbound: 'Aller',
  Return: 'Retour',
  Kilometers: 'Kilomètres',
  Miles: 'Miles',
  'Calculate route': "Calculer l'itinéraire",
  Undo: 'Annuler',
  'Change undone.': 'Modification annulée.',
  Redo: 'Rétablir',
  'More map tools': "Plus d'outils de carte",
  'Change redone.': 'Modification rétablie.',
  'Set on map': 'Placer sur la carte',
  'Set your start.': 'Indiquez le départ.',
  'Set your destination.': 'Indiquez la destination.',
  'Enter a place, or paste coordinates.':
    'Saisissez un lieu ou collez des coordonnées.',
  'Enter a place or valid coordinates.':
    'Saisissez un lieu ou des coordonnées valides.',
  'Round trip added. Check stops on divided roads.':
    'Aller-retour ajouté. Vérifiez les étapes sur les routes à chaussées séparées.',
  'Link not copied. Copy it from your address bar.':
    "Lien non copié. Copiez-le depuis la barre d'adresse.",
  'Return to start': 'Retour au départ',
  'Unnamed road': 'Route sans nom',
  'Zoom in': 'Zoom avant',
  'Zoom out': 'Zoom arrière',
  'Plan your route': 'Créer un itinéraire',
  Points: 'Points',
  'Add stop': 'Ajouter une étape',
  Reverse: 'Inverser',
  'Starting point': 'Point de départ',
  'Choose on map': 'Choisir sur la carte',
  'My location': 'Ma position',
  'Add a stop': 'Ajouter une étape',
  'Drag to add a stop': 'Glissez pour ajouter une étape',
  'Add a stop here': 'Ajouter une étape ici',
  'Remove start': 'Retirer le départ',
  'Remove stop': "Retirer l'étape",
  'Remove destination': 'Retirer la destination',
  'Move point': 'Déplacer le point',
  'Drag here to remove': 'Glissez ici pour retirer',
  'Release to remove': 'Relâchez pour retirer',
  'Prefer main roads': 'Préférer les routes principales',
  Settings: 'Réglages',
  // The main navigation's areas (src/app/AppNav.tsx).
  Main: 'Principale',
  Plan: 'Planifier',
  Saved: 'Enregistrés',
  More: 'Plus',
  'Loading…': 'Chargement…',
  // Opening a saved route over unsaved work (src/app/SavedArea.tsx).
  'Open another route?': 'Ouvrir un autre itinéraire\u00a0?',
  'The route you are editing is not saved. Opening this one replaces it; Undo brings it back.':
    "L'itinéraire en cours n'est pas enregistré. Ouvrir celui-ci le remplace\u00a0; vous pourrez le retrouver avec Annuler, dans les outils de la carte.",
  'Open route': "Ouvrir l'itinéraire",
  Units: 'Unités',
  'Map and points': 'Carte et points',
  'Fit route': "Voir tout l'itinéraire",
  'Set your start and destination.': 'Indiquez le départ et la destination.',
  'Updating…': 'Mise à jour…',
  'Calculating…': 'Calcul…',
  'Still waiting for the server…': 'En attente du serveur…',
  'Calculation cancelled.': 'Calcul annulé.',
  'Route ready.': 'Itinéraire prêt.',
  'Searching…': 'Recherche…',
  'Reading file…': 'Lecture du fichier…',
  'Choose a place.': 'Choisissez un lieu.',
  'GPX download started.': 'Téléchargement du GPX lancé.',
  'Download TCX with turns': 'Télécharger le TCX avec virages',
  'Share TCX with turns': 'Partager le TCX avec virages',
  'TCX download started.': 'Téléchargement du TCX lancé.',
  'Download FIT with turns': 'Télécharger le FIT avec virages',
  'Share FIT with turns': 'Partager le FIT avec virages',
  'FIT download started.': 'Téléchargement du FIT lancé.',
  'Download started, without elevation.':
    'Téléchargement lancé, sans altitude.',
  'Not exported: the route changed meanwhile. Export it again.':
    "Non exporté\u00a0: l'itinéraire a changé entre-temps. Exportez-le de nouveau.",
  'Without elevation: open Elevation to include it.':
    "Sans altitude\u00a0: ouvrez Altitude pour l'inclure.",
  'Course exported without turns: directions are not available now.':
    'Parcours exporté sans virages\u00a0: les indications ne sont pas disponibles pour le moment.',
  'Link copied.': 'Lien copié.',
  'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.':
    "Lien copié. À l'ouverture, l'itinéraire est recalculé et peut différer de la trace importée\u00a0; partagez le GPX pour la trace exacte.",
  '1 point far from the track was not imported.':
    "1 point éloigné de la trace n'a pas été importé.",
  '1 point past the 50-point limit was not imported.':
    "1 point au-delà de la limite de 50 n'a pas été importé.",
  'Track aligned to the roads.': 'Trace alignée sur les routes.',
  'Keep the recorded track': "Garder la trace d'origine",
  'Recorded track restored.': "Trace d'origine rétablie.",
  'This route cannot be followed exactly in 1 place:':
    'Cet itinéraire ne peut pas être suivi exactement à 1 endroit\u00a0:',
  'The route could not be calculated along the imported track now. The imported track is kept.':
    "Impossible de calculer l'itinéraire le long de la trace importée pour le moment. La trace importée est conservée.",
  'Route calculated along the imported track.':
    'Itinéraire calculé le long de la trace importée.',
  'Route imported. Edits recalculate only the changed sections.':
    'Itinéraire importé. Les modifications ne recalculent que les parties changées.',
  'Finding directions…': 'Recherche des indications…',
  'Directions not added: the road has changed. Calculate route to update it.':
    "Indications non ajoutées\u00a0: la route a changé. Touchez Calculer l'itinéraire pour le mettre à jour.",
  'Directions unavailable for this track.':
    "Pas d'indications pour cette trace.",
  'Directions unavailable. Try again later.':
    'Indications indisponibles. Réessayez plus tard.',
  'Highlighted roads are local sections to review.':
    'Les routes en surbrillance sont des tronçons locaux à vérifier.',
  'Import GPX, FIT or TCX': 'Importer GPX, FIT ou TCX',
  'Route points': "Points de l'itinéraire",
  'Round trip': 'Aller-retour',
  'Trip options': 'Options du trajet',
  'More actions': 'Autres actions',
  'Route summary': "Résumé de l'itinéraire",
  'Route details': "Détails de l'itinéraire",
  "What's new": 'Nouveautés',
  Import: 'Importer',
  'Copy route link': "Copier le lien de l'itinéraire",
  'Copy link': 'Copier le lien',
  'My road trip': 'Mon voyage',
  'Interactive map': 'Carte interactive',
  'This route link is invalid. Start a new route below.':
    "Ce lien d'itinéraire n'est pas valide. Commencez un nouvel itinéraire ci-dessous.",
  'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).':
    'Coordonnées non valides. Utilisez latitude, longitude (par exemple\u00a0: -22.90, -43.18).',
  'Could not calculate the route right now. Check the points or try again.':
    "Impossible de calculer l'itinéraire pour le moment. Vérifiez les points ou réessayez.",
  'The server did not answer correctly.':
    "Le serveur n'a pas répondu correctement.",
  'Routing server unavailable. Please try again.':
    "Le serveur d'itinéraires est indisponible. Réessayez.",
  'A round trip would exceed the 50-point limit.':
    'Un aller-retour dépasserait la limite de 50 points.',
  'No address found. Try a nearby street, city, or coordinates.':
    'Aucune adresse trouvée. Essayez une rue proche, une ville ou des coordonnées.',
  'Search returned invalid coordinates.':
    'La recherche a renvoyé des coordonnées non valides.',
  'Address search unavailable. Try again later or paste coordinates.':
    "La recherche d'adresses est indisponible. Réessayez plus tard ou collez des coordonnées.",
  'Choose a GPX smaller than 10 MB.': 'Choisissez un GPX de moins de 10 Mo.',
  'Choose a file smaller than 10 MB.':
    'Choisissez un fichier de moins de 10 Mo.',
  'This file is not a valid GPX, TCX or FIT file.':
    "Ce fichier n'est pas un GPX, TCX ou FIT valide.",
  'No track or route geometry found in this TCX.':
    'Ce TCX ne contient ni trace ni itinéraire.',
  'No track or route geometry found in this FIT.':
    'Ce FIT ne contient ni trace ni itinéraire.',
  'The TCX contains invalid coordinates.':
    'Le TCX contient des coordonnées non valides.',
  'This ZIP has no GPX, TCX or FIT file.':
    'Ce ZIP ne contient aucun fichier GPX, TCX ou FIT.',
  'This file is not a valid FIT.': "Ce fichier n'est pas un FIT valide.",
  'This FIT file is truncated.': 'Ce fichier FIT est incomplet.',
  'This FIT file is damaged (checksum mismatch).':
    'Ce fichier FIT est endommagé (somme de contrôle incorrecte).',
  'This file has too many track points.':
    'Ce fichier contient trop de points de trace.',
  'Invalid route link. Your current route has been kept.':
    "Lien d'itinéraire non valide. Votre itinéraire actuel est conservé.",
  'This file is not a valid GPX.': "Ce fichier n'est pas un GPX valide.",
  'No track or route geometry found in this GPX.':
    'Ce GPX ne contient ni trace ni itinéraire.',
  'GPX point without coordinates.': 'Point du GPX sans coordonnées.',
  'The GPX contains invalid coordinates.':
    'Le GPX contient des coordonnées non valides.',
  'OSRM returned an invalid route.': 'OSRM a renvoyé un itinéraire non valide.',
  'Valhalla returned an invalid route.':
    'Valhalla a renvoyé un itinéraire non valide.',
  'No driving route connects these points.':
    'Aucun itinéraire routier ne relie ces points.',
  'Use an HTTP(S) server URL without credentials, query or hash.':
    'Utilisez une URL de serveur HTTP(S) sans identifiants, paramètres ni ancre.',
  'Use HTTPS for a server accessed from this site.':
    'Utilisez HTTPS pour un serveur appelé depuis ce site.',
  'This route link is invalid or too large.':
    "Ce lien d'itinéraire n'est pas valide ou est trop long.",
  'This route link contains invalid points or options.':
    "Ce lien d'itinéraire contient des points ou des options non valides.",
  'No valid route geometry to export.':
    "Aucun tracé d'itinéraire valide à exporter.",
  'Name your route before saving.':
    "Nommez l'itinéraire avant de l'enregistrer.",
  'Valhalla could not find a route.': "Valhalla n'a pas trouvé d'itinéraire.",
  'The search server returned an invalid response.':
    'Le serveur de recherche a renvoyé une réponse non valide.',
  'Distance and average speed must be valid positive numbers.':
    'La distance et la vitesse moyenne doivent être des nombres positifs valides.',
  'Imported route': 'Itinéraire importé',
  Depart: 'Départ',
  Arrive: 'Arrivée',
  'U-turn': 'Faites demi-tour',
  'Sharp right': 'Fortement à droite',
  'Turn right': 'Tournez à droite',
  'Slight right': 'Légèrement à droite',
  Straight: 'Tout droit',
  Left: 'Gauche',
  Right: 'Droite',
  'Slight left': 'Légèrement à gauche',
  'Turn left': 'Tournez à gauche',
  'Sharp left': 'Fortement à gauche',
  Continue: 'Continuez',
  Roundabout: 'Rond-point',
  'Leave roundabout': 'Quittez le rond-point',
  Ramp: 'Bretelle',
  'Ramp left': 'Bretelle à gauche',
  'Ramp right': 'Bretelle à droite',
  Exit: 'Prenez la sortie',
  'Exit left': 'Sortie à gauche',
  'Exit right': 'Sortie à droite',
  'Keep left': 'Restez à gauche',
  'Keep right': 'Restez à droite',
  'Keep straight': 'Continuez tout droit',
  Merge: 'Insérez-vous',
  'Merge left': 'Insérez-vous à gauche',
  'Merge right': 'Insérez-vous à droite',
  'Lock editing': 'Verrouiller',
  'Unlock editing': 'Déverrouiller',
  'Route locked. Map, export and sharing still work.':
    "Itinéraire verrouillé. La carte, l'export et le partage restent disponibles.",
  'Route locked. Unlock editing to change it.':
    'Itinéraire verrouillé. Déverrouillez-le pour le modifier.',
  'Editing unlocked.': 'Itinéraire déverrouillé.',
  Daylight: 'Lumière du jour',
  'Route coloring': "Couleur de l'itinéraire",
  Elevation: 'Altitude',
  'No significant climbs on this route.':
    'Pas de montée importante sur cet itinéraire.',
  max: 'max.',
  Hardest: 'La plus dure',
  'Check: tunnel or bridge?': 'À vérifier\u00a0: tunnel ou pont\u00a0?',
  'Loading elevation…': "Chargement de l'altitude…",
  'Grade loaded.': 'Pente chargée.',
  'Surface loaded.': 'Revêtement chargé.',
  'Crossings loaded.': 'Franchissements chargés.',
  'Shoulder loaded.': 'Accotement chargé.',
  'Attention loaded.': 'Vigilance chargée.',
  'Elevation unavailable.': 'Altitude indisponible.',
  'Elevation unavailable. Try again.': 'Altitude indisponible. Réessayez.',
  'Elevation service returned an invalid response.':
    "Le service d'altitude a renvoyé une réponse non valide.",
  'No elevation data for this route.':
    "Pas de données d'altitude pour cet itinéraire.",
  'Elevation estimated from terrain.': "Altitude estimée d'après le terrain.",
  'Recorded in the imported file.': 'Enregistrée dans le fichier importé.',
  'Elevation here': 'Altitude ici',
  Surface: 'Revêtement',
  'Valhalla returned an invalid response.':
    'Valhalla a renvoyé une réponse non valide.',
  'Loading surface…': 'Chargement du revêtement…',
  'Surface unavailable.': 'Revêtement indisponible.',
  'Road data usage limit reached. Try again later.':
    "Limite d'utilisation des données routières atteinte. Réessayez plus tard.",
  Paved: 'Revêtu',
  Unpaved: 'Non revêtu',
  Unknown: 'Inconnu',
  'No elevation data here.': "Pas de données d'altitude ici.",
  'Elevation data: Copernicus DEM GLO-90 via Open-Meteo':
    "Données d'altitude\u00a0: Copernicus DEM GLO-90 via Open-Meteo",
  'Route marks': "Repères de l'itinéraire",
  'Direction arrows': 'Flèches de direction',
  'Weather on the map': 'Météo sur la carte',
  Grade: 'Pente',
  'Steep descent (8%+)': 'Descente raide (8%+)',
  'Descent (3–8%)': 'Descente (3–8%)',
  'Flat (under 3%)': 'Plat (moins de 3%)',
  'Climb (3–8%)': 'Montée (3–8%)',
  'Steep climb (8%+)': 'Montée raide (8%+)',
  None: 'Aucune',
  Day: 'Jour',
  Twilight: 'Crépuscule',
  Dark: 'Obscurité',
  'Choose a departure date': 'Choisissez la date de départ',
  'Simulate route': "Simuler l'itinéraire",
  Simulate: 'Simuler',
  'See how the route will go, without using your location.':
    'Voyez comment se déroulera le trajet, sans utiliser votre position.',
  Play: 'Lecture',
  Pause: 'Pause',
  'Playback speed': 'Vitesse de lecture',
  'Position along the route': "Position sur l'itinéraire",
  'Very high UV': 'UV très forts',
  'Extreme UV': 'UV extrêmes',
  Departure: 'Départ',
  Sunrise: 'Lever du soleil',
  Sunset: 'Coucher du soleil',
  Distance: 'Distance',
  Time: 'Temps',
  Arrival: 'Arrivée',
  Start: 'Départ',
  Destination: 'Destination',
  Via: 'Via',
  // Recorded activities (#156).
  'Recorded activity': 'Activité enregistrée',
  // Share image (#45).
  'Route image': "Image de l'itinéraire",
  'For messages and social media': 'Pour les messages et les réseaux sociaux',
  'Share image': "Partager l'image",
  'Preview of the image': "Aperçu de l'image",
  Format: 'Format',
  'Day and departure': 'Jour et heure de départ',
  'The departure and the expected arrival': "Le départ et l'arrivée prévue",
  'Start and destination': 'Départ et destination',
  'Start and end': 'Départ et fin',
  'The meeting point and where the route ends':
    "Le point de rendez-vous et la fin de l'itinéraire",
  'Hide them to keep 500 m around each private':
    'Masquez-les pour ne pas montrer 500 m autour de chacun',
  'Weather on the way': 'Météo en chemin',
  'The forecast Weather shows for this departure':
    'Les prévisions que Météo affiche pour ce départ',
  'Open Weather with a departure to include it':
    "Ouvrez Météo avec une heure de départ pour l'inclure",
  Climbs: 'Montées',
  'Time in each speed band and the top speed':
    'Temps dans chaque plage de vitesse et vitesse maximale',
  'Health data: average, highest and time in each band':
    'Donnée de santé\u00a0: moyenne, maximum et temps dans chaque plage',
  'Average and time in each band': 'Moyenne et temps dans chaque plage',
  'From the elevation profile': "D'après le profil d'altitude",
  'This route has no climbs to show':
    "Cet itinéraire n'a pas de montée à afficher",
  'Open Elevation to include them': 'Ouvrez Altitude pour les inclure',
  'Message sent with it': "Message envoyé avec l'image",
  'This route is too large for the page address. Reloading the page may lose your changes.':
    "Cet itinéraire est trop long pour l'adresse de la page. Recharger la page peut faire perdre vos modifications.",
  'This route is too large for the page address. Reloading the page may lose your changes: save the route or export a file.':
    "Cet itinéraire est trop long pour l'adresse de la page. Recharger la page peut faire perdre vos modifications\u00a0: enregistrez l'itinéraire ou exportez un fichier.",
  'This route is too large for the page address. Reloading the page may lose your changes: save the route.':
    "Cet itinéraire est trop long pour l'adresse de la page. Recharger la page peut faire perdre vos modifications\u00a0: enregistrez l'itinéraire.",
  'This route is too large for the page address. Reloading the page may lose your changes: export a file.':
    "Cet itinéraire est trop long pour l'adresse de la page. Recharger la page peut faire perdre vos modifications\u00a0: exportez un fichier.",
  'Reloading may lose this route': 'Recharger peut faire perdre cet itinéraire',
  'This route is too long for a link. Share the file instead.':
    'Cet itinéraire est trop long pour un lien. Partagez plutôt le fichier.',
  'Link not copied: route too long. Share the file instead.':
    'Lien non copié\u00a0: itinéraire trop long. Partagez plutôt le fichier.',
  'Dismiss notification': 'Masquer la notification',
  'The link opens the route with its start and destination.':
    "Le lien ouvre l'itinéraire avec son départ et sa destination.",
  'With its start and destination hidden, the route is too short to draw.':
    "Avec le départ et la destination masqués, l'itinéraire est trop court pour être dessiné.",
  'The image is made on this device. Only the map tiles of its view are loaded; nothing else is sent.':
    "L'image est créée sur cet appareil. Seule la carte de la zone affichée est chargée\u00a0; rien d'autre n'est envoyé.",
  Share: 'Partager',
  Download: 'Télécharger',
  'Expected arrival': 'Arrivée prévue',
  'On the way': 'En chemin',
  Invitation: 'Invitation',
  'no rain expected': 'pas de pluie prévue',
  'Avg. heart rate': 'FC moyenne',
  'Avg. power': 'Puissance moyenne',
  'Avg. cadence': 'Cadence moyenne',
  'Avg. temperature': 'Température moyenne',
  'time in each band': 'temps dans chaque plage',
  'Making the image…': "Création de l'image…",
  'The image could not be made.': "Impossible de créer l'image.",
  'Image download started.': "Téléchargement de l'image lancé.",
  'Image download started. Its map is missing or incomplete.':
    "Téléchargement de l'image lancé. Sa carte manque ou est incomplète.",
  'Image shared. Its map is missing or incomplete.':
    'Image partagée. Sa carte manque ou est incomplète.',
  'Moving time': 'En mouvement',
  'Heart rate': 'Fréquence cardiaque',
  Cadence: 'Cadence',
  Power: 'Puissance',
  Temperature: 'Température',
  Climb: 'Montée',
  'Values shown': 'Valeurs affichées',
  HR: 'FC',
  'L/R': 'G/D',
  'Grd.': 'Pente',
  'Power balance': 'Équilibre de puissance',
  'Spd.': 'Vit.',
  'Cad.': 'Cad.',
  'Pwr.': 'Puis.',
  'Alt.': 'Alt.',
  Clock: 'Heure',
  'Time of day': 'Heure',
  Altitude: 'Altitude',
  'Highest point': 'Point le plus haut',
  'Max. speed': 'Vitesse max.',
  'Max. HR': 'FC max.',
  'Max. cadence': 'Cadence max.',
  'Max. power': 'Puissance max.',
  Speed: 'Vitesse',
  Charts: 'Graphiques',
  'Not recorded in this activity': 'Non enregistré dans cette activité',
  'Too little variation to color': 'Trop peu de variation pour colorer',
  'Use as route': 'Utiliser comme itinéraire',
  'Close activity': "Fermer l'activité",
  'Play activity': "Rejouer l'activité",
  'Times and sensor values are read on this device only and are not saved.':
    'Les heures et les valeurs des capteurs sont lues uniquement sur cet appareil et ne sont pas enregistrées.',
  'Activity opened. Its times and values stay on this device.':
    'Activité ouverte. Ses heures et ses valeurs restent sur cet appareil.',
  'Activity closed. The planned route is as you left it.':
    "Activité fermée. L'itinéraire prévu est tel que vous l'avez laissé.",
  // Print route (#25).
  'Print route': "Imprimer l'itinéraire",
  Booklet: 'Livret',
  Pocket: 'Poche',
  Map: 'Carte',
  Gray: 'Gris',
  Line: 'Contours',
  Color: 'Couleur',
  'Turn by turn': 'Pas à pas',
  'Directions are not available for this route':
    "Pas d'indications pour cet itinéraire",
  'Loads the directions, as the Itinerary does':
    "Charge les indications, comme l'onglet Indications",
  'Drawing the maps…': 'Dessin des cartes…',
  'Loading directions…': 'Chargement des indications…',
  'PDF made without turns: directions are not available now.':
    'PDF créé sans indications\u00a0: elles ne sont pas disponibles pour le moment.',
  '1 sheet, 8 pages': '1 feuille, 8 pages',
  descent: 'descente',
  'Elevation profile': "Profil d'altitude",
  Point: 'Point',
  Passage: 'Passage',
  Roads: 'Routes',
  'Times at the average speed of': 'Heures à la vitesse moyenne de',
  'no stops': 'sans arrêts',
  Instruction: 'Indication',
  'The directions follow traffic rules.':
    'Les indications suivent le code de la route.',
  'The forecast changes: check it again before leaving.':
    'Les prévisions changent\u00a0: vérifiez-les avant de partir.',
  Notes: 'Notes',
  Printed: 'Imprimé le',
  'Making the PDF…': 'Création du PDF…',
  // Crossings (#39).
  Crossings: 'Franchissements',
  Bridge: 'Pont',
  Tunnel: 'Tunnel',
  Ferry: 'Ferry',
  Toll: 'Péage',
  Gate: 'Barrière',
  Border: 'Frontière',
  bridge: 'pont',
  bridges: 'ponts',
  tunnel: 'tunnel',
  tunnels: 'tunnels',
  ferry: 'ferry',
  ferries: 'ferrys',
  toll: 'péage',
  tolls: 'péages',
  gate: 'barrière',
  gates: 'barrières',
  border: 'frontière',
  borders: 'frontières',
  'Loading crossings…': 'Chargement des franchissements…',
  'Crossings unavailable.': 'Franchissements indisponibles.',
  'No connection. The crossings will load when the connection returns.':
    'Pas de connexion. Les franchissements se chargeront au retour de la connexion.',
  'No crossing mapped on this route.':
    'Aucun franchissement cartographié sur cet itinéraire.',
  Attention: 'Vigilance',
  'Steep grade (8%+)': 'Forte pente (8%+)',
  'No surface data': 'Pas de données de revêtement',
  'Grades not checked: elevation unavailable.':
    'Pentes non vérifiées\u00a0: altitude indisponible.',
  'Steep grades, unpaved roads and the dark':
    'Fortes pentes, routes non revêtues et obscurité',
  'No steep, unpaved or dark stretch on this route.':
    "Aucun tronçon raide, non revêtu ou dans l'obscurité sur cet itinéraire.",
  'No steep or unpaved stretch on this route.':
    'Aucun tronçon raide ou non revêtu sur cet itinéraire.',
  Shoulder: 'Accotement',
  'With shoulder': 'Avec accotement',
  'Not mapped': 'Non renseigné',
  'No shoulder mapped on this route.':
    'Aucun accotement cartographié sur cet itinéraire.',
  'Loading shoulders…': 'Chargement des accotements…',
  'Shoulders unavailable.': 'Accotements indisponibles.',
  'Shoulders are not available for a route this long.':
    'Les accotements ne sont pas disponibles pour un itinéraire aussi long.',
  'Surface is not available for a route this long.':
    "Le revêtement n'est pas disponible pour un itinéraire aussi long.",
  'Crossings are not available for a route this long.':
    'Les franchissements ne sont pas disponibles pour un itinéraire aussi long.',
  'No connection. The shoulders will load when the connection returns.':
    'Pas de connexion. Les accotements se chargeront au retour de la connexion.',
  'A booklet or pocket book, as a PDF':
    'Un livret ou un format de poche, en PDF',
  'Open Elevation to include it': "Ouvrez Altitude pour l'inclure",
  'Scan to open the route': "Scannez pour ouvrir l'itinéraire",
  sunset: 'coucher du soleil',
  'from North': 'du nord',
  'from North-east': 'du nord-est',
  'from East': "de l'est",
  'from South-east': 'du sud-est',
  'from South': 'du sud',
  'from South-west': 'du sud-ouest',
  'from West': "de l'ouest",
  'from North-west': 'du nord-ouest',
  'Both sides, folded in half.': 'Recto verso, plié en deux.',
  'Front only: fold, cut the middle, fold into a book.':
    'Recto seul\u00a0: pliez, coupez au milieu, formez un petit livre.',
  'Arrows: where the wind blows, thicker when stronger.':
    "Flèches\u00a0: direction vers laquelle souffle le vent, plus épaisses s'il est plus fort.",
  'The PDF could not be made.': 'Impossible de créer le PDF.',
  'PDF download started.': 'Téléchargement du PDF lancé.',
  'PDF download started. A map in it is missing or incomplete.':
    'Téléchargement du PDF lancé. Une de ses cartes manque ou est incomplète.',
  'PDF shared. A map in it is missing or incomplete.':
    'PDF partagé. Une de ses cartes manque ou est incomplète.',
  'more cards: print as Booklet': 'autres fiches\u00a0: imprimez en Livret',
  'more steps: print as Booklet':
    'autres indications\u00a0: imprimez en Livret',
  'more stretches: print as Booklet':
    'autres tronçons\u00a0: imprimez en Livret',
  Stretch: 'Tronçon',
  'Grades and surface not loaded.': 'Pentes et revêtement non chargés.',
  'Grades not loaded.': 'Pentes non chargées.',
  'Surface not loaded.': 'Revêtement non chargé.',
  'Tap Attention in the panel to include it':
    "Touchez Vigilance dans le panneau pour l'inclure",
  'Surface, crossings and shoulders are printed once loaded on the map.':
    "Le revêtement, les franchissements et les accotements s'impriment une fois chargés sur la carte.",
  Experimental: 'Expérimental',
};
const patterns: Words['patterns'] = [
  [/^Edit favorite: (.+)$/, (name) => `Modifier le favori\u00a0: ${name}`],
  [/^Delete favorite: (.+)$/, (name) => `Supprimer le favori\u00a0: ${name}`],
  // The favorites an Undo brings back, and those it could not.
  [
    /^(?:Favorite|(\d+) favorites) deleted\.( Another could not be deleted\.)?$/,
    (n, failed) =>
      `${n ? `${n} favoris supprimés` : 'Favori supprimé'}.${failed ? " Un autre n'a pas pu être supprimé." : ''}`,
  ],
  [
    /^(?=.)(?:(\d+) favorites? restored\.)?(?: ?Could not restore, name in use: (.+?)\.)?(?: ?Could not restore, storage failed: (.+)\.)?$/,
    (n, taken, failed) =>
      [
        n && `${n} ${n === '1' ? 'favori rétabli' : 'favoris rétablis'}.`,
        taken && `Non rétabli, nom déjà utilisé\u00a0: ${taken}.`,
        failed && `Non rétabli, échec du stockage\u00a0: ${failed}.`,
      ]
        .filter(Boolean)
        .join(' '),
  ],
  [
    /^Imported (1 route|\d+ routes)(?: and (1 favorite|\d+ favorites))?\. Existing names were kept\.( Newer changes on your account, deletions included, prevail\.)?$/,
    (routes, favorites, account) => {
      const n = (text: string) => text.split(' ')[0];
      const r = `${n(routes)} ${n(routes) === '1' ? 'itinéraire' : 'itinéraires'}`;
      const f =
        favorites &&
        `${n(favorites)} ${n(favorites) === '1' ? 'favori' : 'favoris'}`;
      const one = n(routes) === '1' && !f;
      const a = account
        ? ' Les modifications plus récentes du compte, suppressions comprises, prévalent.'
        : '';
      return `${f ? `${r} et ${f}` : r} ${one ? 'importé' : 'importés'}. Les noms existants ont été conservés.${a}`;
    },
  ],
  [/^Stop (\d+)$/, (n) => `Étape ${n}`],
  // The share image's weather line (#45).
  [/^rain possible around (.+)$/, (time) => `pluie possible vers ${time}`],
  // The wind's strength and relation to the route (`windText`).
  [
    /^(Light|Moderate|Strong|Very strong)(?: to (moderate|strong|very strong))? (headwind|tailwind|crosswind|wind)(, direction unavailable)?$/,
    (low, high, wind, unavailable) => {
      const strength: Record<string, string> = {
        light: 'léger',
        moderate: 'modéré',
        strong: 'fort',
        'very strong': 'très fort',
      };
      const kind: Record<string, string> = {
        headwind: 'Vent de face',
        tailwind: 'Vent arrière',
        crosswind: 'Vent de côté',
        wind: 'Vent',
      };
      return `${kind[wind]} ${strength[low.toLowerCase()]}${high ? ` à ${strength[high]}` : ''}${unavailable ? ', direction indisponible' : ''}`;
    },
  ],
  [/^headwind around (.+)$/, (time) => `vent de face vers ${time}`],
  // The sign at a maneuver (#135): its first destination and exit number.
  [/^toward (.+)$/, (place) => `vers ${place}`],
  [/^Exit ([0-9][0-9A-Za-z-]*)$/, (n) => `Sortie ${n}`],
  // Spoken directions (`src/navigation-voice.ts`): distance words and the
  // maneuver's own translation, mid-sentence.
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you will arrive\.$/,
    (d) => `Dans ${spokenDistance(d)}, vous arriverez à destination.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you reach (.+)\.$/,
    (d, stop) => `Dans ${spokenDistance(d)}, vous arriverez ${toStop(stop)}.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), (.+?)(?: onto (.+))?\.$/,
    (d, instruction, road) =>
      `Dans ${spokenDistance(d)}, ${lowerFirst(spokenInstruction(instruction))}${road ? ` sur ${road}` : ''}.`,
  ],
  [
    /^(.+?)(?: onto (.+))? now\.$/,
    (instruction, road) =>
      `Maintenant, ${lowerFirst(spokenInstruction(instruction))}${road ? ` sur ${road}` : ''}.`,
  ],
  [
    /^Contains modified Copernicus Sentinel data (2016 & 2017|2025)$/,
    (year) =>
      `Contient des données Copernicus Sentinel modifiées de ${year.replace('&', 'et')}`,
  ],
  [
    /^Open saved route: (.*?)$/,
    (n) => `Ouvrir l'itinéraire enregistré\u00a0: ${n}`,
  ],
  [
    /^Delete saved route: (.*?)$/,
    (n) => `Supprimer l'itinéraire enregistré\u00a0: ${n}`,
  ],

  [
    // Numbers and units are joined by a no-break space (`withUnit`): \s.
    /^(.*?)\s(km\/h|mph), no stops$/,
    (n, u) => `${n}\u00a0${u}, sans arrêts`,
  ],
  [/^Location of point (\d+)$/, (n) => `Lieu du point ${n}`],
  [/^Clear location of point (\d+)$/, (n) => `Effacer le lieu du point ${n}`],
  [/^Results for point (\d+)$/, (n) => `Résultats du point ${n}`],
  [/^Search of point (\d+)$/, (n) => `Recherche du point ${n}`],
  [
    /^Set (the start|the destination|stop (\d+)) on the map$/,
    (p, n) =>
      `Placez ${n ? `l'étape ${n}` : p === 'the start' ? 'le départ' : 'la destination'} sur la carte`,
  ],

  [
    /^Avoiding unpaved roads adds (.+)\.$/,
    (distance) => `Éviter les routes non revêtues ajoute ${distance}.`,
  ],
  [/^(.+) in the dark$/, (distance) => `${distance} dans l'obscurité`],
  [
    /^(Steep|Unpaved) (in|for) ([\d.,].*)$/,
    (kind, when, distance) =>
      `${kind === 'Steep' ? 'Forte pente' : 'Non revêtu'} ${when === 'in' ? 'dans' : 'sur'} ${distance}`,
  ],
  [
    /^(\d+) steep grades?$/,
    (n) => `${n} ${n === '1' ? 'forte pente' : 'fortes pentes'}`,
  ],
  [
    /^([\d.,].*) unpaved$/,
    (distance) =>
      `${distance} ${Number.parseFloat(distance.replace(/\s/g, '').replace(',', '.')) < 2 ? 'non revêtu' : 'non revêtus'}`,
  ],
  [
    /^([\d.,].*) without surface data$/,
    (distance) => `${distance} sans données de revêtement`,
  ],
  [/^([\d.,\s]+) requests$/, (n) => `${n} requêtes`],
  [
    /^The last route came from (.+), the fallback\.$/,
    (router) =>
      `Le dernier itinéraire vient de ${router}, la solution de secours.`,
  ],
  [
    /^The last route came from (.+)\.$/,
    (router) => `Le dernier itinéraire vient de ${router}.`,
  ],
  [
    /^Shoulder: (.+) of the route \((.+)\); the rest not mapped\.$/,
    (share, length) =>
      `Accotement\u00a0: ${share} de l'itinéraire (${length})\u00a0; le reste n'est pas renseigné.`,
  ],
  [
    /^Leave by (.+) to arrive before sunset\.$/,
    (time) =>
      `Partez au plus tard ${moment(time)} pour arriver avant le coucher du soleil.`,
  ],
  [
    /^Daylight at the start from (.+)\.$/,
    (time) =>
      `Lumière du jour au départ à partir ${moment(time).replace(/^à /, 'de ').replace(/^le /, 'du ')}.`,
  ],
  [
    /^UV (\d+(?:–\d+)?) · (Low|Moderate|High|Very high|Extreme)$/,
    (value, category) =>
      `UV ${value} · ${({ Low: 'faible', Moderate: 'modéré', High: 'fort', 'Very high': 'très fort', Extreme: 'extrême' } as Record<string, string>)[category]}`,
  ],
  [
    /^([\d.,\s]+\s(?:km|mi)) of ([\d.,\s]+\s(?:km|mi))$/,
    (done, all) => `${done} sur ${all}`,
  ],
  // Recorded activities (#156).
  [/^max\. (.+)$/, (value) => `max. ${value}`],
  [
    /^avg\. (.+) · max\. (.+)$/,
    (average, max) => `moy. ${average} · max. ${max}`,
  ],
  [/^Under (.+)$/, (value) => `Moins de ${value}`],
  [/^(.+) and over$/, (value) => `${value} ou plus`],
  [
    /^([\d.,\s]+)\s(bpm|W), max\. ([\d.,\s]+)$/,
    (n, unit, max) => `${n}\u00a0${unit}, max. ${max}`,
  ],
  [/^Stop of (\d+) min skipped$/, (n) => `Arrêt de ${n} min ignoré`],
  [/^total (.+)$/, (value) => `total ${value}`],
  // Sunset and sunrise ahead while navigating, on screen and spoken.
  [/^Sunset in (\d+) min$/, (n) => `Coucher du soleil dans ${n}\u00a0min`],
  [/^Sunrise in (\d+) min$/, (n) => `Lever du soleil dans ${n}\u00a0min`],
  [
    /^Sunset in (\d+) minutes?\.$/,
    (n) =>
      `Le soleil se couche dans ${n === '1' ? 'une minute' : `${n} minutes`}.`,
  ],
  [/^About (-?[\d.,\s]+\s(?:m|ft))$/, (value) => `Environ ${value}`],
  [
    /^Min (.+) · Max (.+) · Avg (.+)$/,
    (min, max, avg) => `Min. ${min} · Max. ${max} · Moy. ${avg}`,
  ],
  [
    /^(.+) · (.+) · Gain so far (.+) · Loss so far (.+)$/,
    (at, ele, up, down) =>
      `${at} · ${ele} · Montée jusqu'ici ${up} · Descente jusqu'ici ${down}`,
  ],
  [
    /^Elevation gain (.+) · Elevation loss (.+)$/,
    (up, down) => `Dénivelé positif ${up} · Dénivelé négatif ${down}`,
  ],
  [
    /^Finding directions… (\d+)\/(\d+)$/,
    (a, b) => `Recherche des indications… ${a}/${b}`,
  ],
  [
    /^(Weather|Elevation) usage limit reached\. Try again in (\d+)(s| min| h)\.$/,
    (kind, n, unit) =>
      `Limite d'utilisation ${kind === 'Weather' ? 'de la météo' : "de l'altitude"} atteinte. Réessayez dans ${wait(n, unit)}.`,
  ],
  [/^Recalculate in (\d+) s$/, (n) => `Recalculer dans ${n}\u00a0s`],
  // The account's last sync and its request limits (src/app/account/).
  [/^Synced at (.+)$/, (time) => `Synchronisé à ${time}`],
  [
    /^([\d.,\s]+|< 1) KB of ([\d.,\s]+) KB$/,
    (used, limit) => `${used}\u00a0Ko sur ${limit}\u00a0Ko`,
  ],
  [
    /^less than 1 KB of ([\d.,\s]+) KB$/,
    (limit) => `moins de 1\u00a0Ko sur ${limit}\u00a0Ko`,
  ],
  [
    /^(\d+) items could not be read here and are in the file as stored\.$/,
    (n) =>
      `${n} éléments n'ont pas pu être lus ici et figurent dans le fichier tels qu'ils étaient enregistrés.`,
  ],
  [
    /^(\d+) items only on this device$/,
    (n) => `${n} éléments seulement sur cet appareil`,
  ],
  [
    /^(\d+) routes only on this device$/,
    (n) => `${n} itinéraires seulement sur cet appareil`,
  ],
  [
    /^(\d+) places only on this device$/,
    (n) => `${n} lieux seulement sur cet appareil`,
  ],
  [
    /^(\d+) routes on the account could not be read$/,
    (n) => `${n} itinéraires du compte n'ont pas pu être lus`,
  ],
  [
    /^(\d+) places on the account could not be read$/,
    (n) => `${n} lieux du compte n'ont pas pu être lus`,
  ],
  [
    /^(\d+) items on the account could not be read$/,
    (n) => `${n} éléments du compte n'ont pas pu être lus`,
  ],
  [/^Last checked at (.+)$/, (time) => `Dernière vérification à ${time}`],
  [
    /^Last checked on (.+) at (.+)$/,
    (date, time) => `Dernière vérification le ${date} à ${time}`,
  ],
  [
    /^Sync warning: (.*?)$/,
    (n) => `Avertissement de synchronisation\u00a0: ${n}`,
  ],
  [/^Last synced at (.+)$/, (time) => `Dernière synchronisation à ${time}`],
  [
    /^Last synced on (.+) at (.+)$/,
    (date, time) => `Dernière synchronisation le ${date} à ${time}`,
  ],
  [
    /^Synced on (.+) at (.+)$/,
    (date, time) => `Synchronisé le ${date} à ${time}`,
  ],
  // New code's countdown, and its notice, which ends with a period.
  [
    /^New code in (\d+)s(\.?)$/,
    (n, end) => `Nouveau code dans ${n}\u00a0s${end}`,
  ],
  [
    /^Too many codes were requested\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `Trop de codes demandés. Réessayez dans ${wait(n, unit)}.`,
  ],
  [
    /^Too many attempts\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `Trop de tentatives. Réessayez dans ${wait(n, unit)}.`,
  ],
  [/^Step (\d+) of (\d+)$/, (a, b) => `Étape ${a} sur ${b}`],
  [/^(\d) of (\d)$/, (a, b) => `${a} sur ${b}`],
  [
    /^We sent a code to (.+)\. It is valid for 10 minutes\.$/,
    (email) =>
      `Nous avons envoyé un code à ${email}. Il est valable 10 minutes.`,
  ],
  [/^Climbs \((\d+)\)$/, (n) => `Montées (${n})`],
  [/^Roundabout, exit (\d+)$/, (n) => `Rond-point, ${nth(n)} sortie`],
  [
    /^Weather sampled at (\d+) of (\d+) stops\.$/,
    (a, b) =>
      `Météo relevée à ${a} ${a === '1' ? 'étape' : 'étapes'} sur ${b}.`,
  ],
  [/^Point (\d+)$/, (n) => `Point ${n}`],
  [
    /^Move the map to place point (\d+)$/,
    (n) => `Déplacez la carte pour placer le point ${n}`,
  ],
  [
    /^(\d+) more samples? here(, none worse)?$/,
    (n, none) =>
      `${n} ${n === '1' ? 'autre relevé' : 'autres relevés'} ici${none ? ', aucun pire' : ''}`,
  ],
  [/^(\d+) of (\d+) with alerts$/, (a, b) => `${a} sur ${b} avec alertes`],
  [
    /^(\d+) points far from the track were not imported\.$/,
    (n) => `${n} points éloignés de la trace n'ont pas été importés.`,
  ],
  [
    /^(\d+) points past the 50-point limit were not imported\.$/,
    (n) => `${n} points au-delà de la limite de 50 n'ont pas été importés.`,
  ],
  [
    /^(Route ready\. )?Off the road: (.*?)\.( The route uses the nearest road\.)?$/,
    (ready, p, nearest) =>
      `${ready ? 'Itinéraire prêt. ' : ''}Hors de la route\u00a0: ${p}.${nearest ? " L'itinéraire prend la route la plus proche." : ''}`,
  ],
  [
    /^Route imported, without (\d+) points? of the file\. Edits recalculate only the changed sections\.$/,
    (n) =>
      `Itinéraire importé, sans ${n} ${n === '1' ? 'point' : 'points'} du fichier. Les modifications ne recalculent que les parties changées.`,
  ],

  [/^1 local road section · (.+)$/, (d) => `1 tronçon de route locale · ${d}`],
  [
    /^This route cannot be followed exactly in (\d+) places:$/,
    (n) =>
      `Cet itinéraire ne peut pas être suivi exactement à ${n} endroits\u00a0:`,
  ],
  [
    /^(\d+) local road sections · (.+)$/,
    (n, d) => `${n} tronçons de routes locales · ${d}`,
  ],
  [/^Itinerary \((\d+)\)$/, (n) => `Indications (${n})`],

  [/^(\d+) points$/, (n) => `${n} points`],
  [/^(\d+) points at this place$/, (n) => `${n} points à cet endroit`],
  [/^(\d+) points close together$/, (n) => `${n} points proches`],
  [/^See the (\d+) points$/, (n) => `Voir les ${n} points`],
  [/^(\d+) crossings here$/, (n) => `${n} franchissements ici`],
  [/^(\d+) instructions$/, (n) => `${n} indications`],
  [
    /^(\d+) stretch(?:es)?(; grades and surface once loaded)?$/,
    (n, partial) =>
      `${n} ${n === '1' ? 'tronçon' : 'tronçons'}${partial ? '\u00a0; pentes et revêtement une fois chargés' : ''}`,
  ],
  [
    /^(\d+) (sheet|sheets), (\d+) pages$/,
    (n, sheets, pages) =>
      `${n} ${sheets === 'sheet' ? 'feuille' : 'feuilles'}, ${pages} pages`,
  ],
  [/^at ([\d.,]+\s(?:km\/h|mph))$/, (speed) => `à ${speed}`],
  [/^Set point (\d+)\.$/, (n) => `Indiquez le point ${n}.`],
  [/^Stop · (.+)$/, (at) => `Étape · ${at}`],
  [/^Select point (\d+)$/, (n) => `Sélectionner le point ${n}`],
  [/^Remove point (\d+)$/, (n) => `Retirer le point ${n}`],
  [/^Move point (\d+)$/, (n) => `Déplacer le point ${n}`],
  [/^(\d+)\. (Start|Destination|Via)$/, (n, kind) => `${n}. ${fr[kind]}`],
];
/** A time of the day, or a date with it, as when something happens. */
const moment = (time: string) =>
  /^\d{1,2}:/.test(time) ? `à ${time}` : `le ${time}`;
/** How long to wait, with the no-break space French keeps before the unit. */
const wait = (n: string, unit: string) => `${n}\u00a0${unit.trim()}`;
/** The short ordinal of an exit: 1re, 2e. */
const nth = (n: string) => (n === '1' ? '1re' : `${n}e`);
/** A spoken distance: the unit word translated, singular under 2. */
function spokenDistance(distance: string): string {
  const words: Record<string, string> = {
    meters: 'mètres',
    kilometers: 'kilomètres',
    feet: 'pieds',
    miles: 'miles',
  };
  const one = /^[01](?:[.,]\d+)?\s/.test(distance);
  return distance.replace(/[a-z]+$/, (w) =>
    one ? (words[w] ?? w).replace(/s$/, '') : (words[w] ?? w),
  );
}
/** Where a spoken arrival is, with the article of what the app named itself. */
function toStop(stop: string): string {
  if (stop === 'Return to start') return 'au point de départ';
  if (stop === 'Stop') return 'à une étape';
  const [, number] = /^Stop (\d+)$/.exec(stop) ?? [];
  return number ? `à l'étape ${number}` : `à ${translate(stop, 'fr-FR')}`;
}
const ORDINALS = [
  'première',
  'deuxième',
  'troisième',
  'quatrième',
  'cinquième',
  'sixième',
  'septième',
  'huitième',
  'neuvième',
  'dixième',
];
/**
 * A maneuver instruction to be spoken: translated, as a whole sentence of what
 * the banner shortens.
 */
function spokenInstruction(instruction: string): string {
  const source = instruction.charAt(0).toUpperCase() + instruction.slice(1);
  return translate(source, 'fr-FR')
    .replace(
      /^(Fortement|Légèrement) à/,
      (_, how: string) => `Tournez ${lowerFirst(how)} à`,
    )
    .replace(/^Tout droit$/, 'Continuez tout droit')
    .replace(
      /^(Bretelle|Sortie)\b/,
      (_, what: string) => `Prenez la ${lowerFirst(what)}`,
    )
    .replace(/^Rond-point$/, 'Prenez le rond-point')
    .replace(
      /^Rond-point, (\d+)(?:re|e) sortie$/,
      (_, n: string) =>
        `Au rond-point, prenez la ${ORDINALS[Number(n) - 1] ?? nth(n)} sortie`,
    );
}
const lowerFirst = (text: string) =>
  text.charAt(0).toLowerCase() + text.slice(1);
export const dictionary: Words = { words: fr, patterns };
