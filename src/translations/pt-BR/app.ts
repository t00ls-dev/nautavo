import { translate, type Words } from '../../dictionary';

/**
 * The app in Portuguese, by its English source, with the title and the
 * description of every page. Glossary (one term per concept, #212, #298):
 * Partida is the departure time, Saída a roundabout exit, Início / Destino /
 * Parada the route points, Clima the weather; "elevation" (the data, the
 * profile, gain and loss) is always Elevação and "altitude" (a value of a
 * recorded activity) Altitude, as in English. Travessias are the Crossings
 * coloring (bridges, tunnels, ferries), never Passagens, which is the passage
 * of a time or a pass; Backup is the saved routes and favorites file.
 */
const pt: Record<string, string> = {
  // The titles and the descriptions of the pages (src/seo.ts).
  'Nautavo: Route Planner & GPX Export':
    'Nautavo: Planejador de rotas e exportação GPX',
  'Plan routes on real roads, import GPX, FIT or TCX, replay activities, check weather, elevation, surface and crossings, then print, share or download GPX.':
    'Crie rotas pelas ruas, importe GPX, FIT ou TCX, reveja atividades, veja clima, elevação, pavimento e travessias, imprima, compartilhe e baixe em GPX.',
  'Nautavo: Route Planner': 'Nautavo: Planejador de rotas',
  'Nautavo: Saved': 'Nautavo: Salvos',
  'Nautavo: My account': 'Nautavo: Minha conta',
  'Nautavo: Settings': 'Nautavo: Ajustes',
  'Nautavo: Route Planning & GPX Help':
    'Nautavo: Ajuda para criar e exportar rotas',
  'Learn to plan and edit routes, import GPX, FIT and TCX, replay activities, read weather, elevation, surface and crossings, print, navigate and share routes.':
    'Aprenda a criar e editar rotas, importar GPX, FIT e TCX, rever atividades, ver clima, elevação, pavimento e travessias, imprimir, navegar e compartilhar.',
  "Nautavo: What's New": 'Nautavo: Novidades',
  'See what changed lately in Nautavo: the main new features and improvements in the route planner and GPX export, newest first, with the earlier months.':
    'Veja o que mudou há pouco no Nautavo: os principais recursos novos e melhorias no planejador de rotas e na exportação GPX, com os meses anteriores.',
  "Nautavo: What's New in December 2026":
    'Nautavo: Novidades de dezembro de 2026',
  'The main changes in Nautavo in December 2026: the new home page, the account with sync, the address search, Attention, and a clearer map and weather.':
    'As principais mudanças no Nautavo em dezembro de 2026: a nova página inicial, a conta com sincronização, a busca de endereços, Atenção, mapa e clima.',
  "Nautavo: What's New in November 2026":
    'Nautavo: Novidades de novembro de 2026',
  'The main changes in Nautavo in November 2026: the first version, navigation, favorite places, recorded activities, the printed route, crossings and more.':
    'As principais mudanças no Nautavo em novembro de 2026: a primeira versão, navegação, lugares favoritos, atividades gravadas, rota impressa, travessias e mais.',
  'Nautavo: A Komoot Alternative for Route Planning':
    'Nautavo: Alternativa ao Komoot para planejar rotas',
  'Compare Nautavo and Komoot side by side: route planning, GPX, FIT and TCX import, weather, elevation, printing, navigation, and how to switch.':
    'Compare Nautavo e Komoot lado a lado: planejamento, importação de GPX, FIT e TCX, clima, elevação, impressão, navegação e como mudar de um para o outro.',
  'Nautavo: Route Planners Compared':
    'Nautavo: Comparativo de planejadores de rotas',
  'Nautavo, Komoot, Strava, Ride with GPS and Plotaroute compared: route planning, file import and export, weather, elevation, offline maps and navigation.':
    'Nautavo, Komoot, Strava, Ride with GPS e Plotaroute comparados: planejamento, importação e exportação de arquivos, clima, elevação, mapas offline e navegação.',
  'Nautavo: How to Create a GPX File': 'Nautavo: Como criar um arquivo GPX',
  'Create a GPX file from a route you plan on the map: add points, check the route and export the full track as GPX, or TCX and FIT courses with turns.':
    'Crie um arquivo GPX de uma rota planejada no mapa: marque os pontos, confira a rota e exporte a trilha completa em GPX, ou percursos TCX e FIT com curvas.',
  'Nautavo: How to Plan a Cycling Route':
    'Nautavo: Como planejar uma rota de ciclismo',
  'Plan a cycling route on real roads, check the weather at the time you pass, the climbs, the surface and crossings, then export, print or share it.':
    'Planeje uma rota de ciclismo pelas ruas, confira o clima na hora de passagem, as subidas, o pavimento e as travessias, e depois exporte, imprima ou compartilhe.',
  'Nautavo: Privacy': 'Nautavo: Privacidade',
  'What Nautavo keeps on your device and in your account, what it sends to routing, search, weather and map services, and how visits are counted.':
    'O que o Nautavo guarda no aparelho e na sua conta, o que envia aos serviços de rotas, busca, clima e mapa, e como as visitas são contadas.',
  'Nautavo: Terms of Use': 'Nautavo: Termos de uso',
  'The terms for using Nautavo: a route planner offered as it is, the account and its sync, map data and services, and the traffic rules on the way.':
    'Os termos de uso do Nautavo: oferecido como está, a conta e a sincronização, os dados do mapa e serviços, e as regras de trânsito no caminho.',

  Navigate: 'Navegar',
  'Start navigation': 'Iniciar navegação',
  'End navigation': 'Sair da navegação',
  End: 'Sair', // A waypoint of a file without a name.
  Stop: 'Parada',
  Navigation: 'Navegação',
  'Before you go': 'Antes de sair',
  'Navigation is still being tested and can go wrong, especially without signal. For long trips, you can':
    'A navegação ainda está em teste e pode errar, principalmente sem sinal. Para trajetos longos, você pode',
  'export the route': 'exportar a rota',
  'to a navigation app.': 'para um app de navegação.',
  'Continue navigation?': 'Continuar a navegação?',
  'The page reloaded during navigation. Continue on the same route?':
    'A página recarregou durante a navegação. Continuar na mesma rota?',
  'Continue navigation': 'Continuar navegação',
  'Not now': 'Agora não',
  'Avoid handling the phone while moving: use a mount in view and check the route before you leave.':
    'Evite mexer no celular em movimento: use um suporte à vista e confira a rota antes de sair.',
  'Keep this tab open and the screen on, or the browser stops following you.':
    'Deixe esta aba aberta e a tela acesa, ou o navegador para de acompanhar você.',
  "Don't show this notice again": 'Não exibir mais este aviso',
  'Show the start notice': 'Mostrar o aviso inicial',
  'Off the route, a way back is recalculated when online; turn it off to follow the planned track exactly.':
    'Fora da rota, um caminho de volta é recalculado com conexão; desative para seguir exatamente o trajeto planejado.',
  'Recalculate off route': 'Recalcular fora da rota',
  'Automatic recalculation on': 'Recálculo automático ativo',
  'Turn off': 'Desativar',
  Then: 'Depois',
  'You have arrived': 'Você chegou',
  'Weak GPS signal': 'Sinal de GPS fraco',
  'Waiting for GPS': 'Aguardando o GPS',
  'Route overview': 'Ver a rota toda',
  'Re-center': 'Centralizar',
  'North up': 'Norte para cima',
  'Compass imprecise. Move the phone in a figure 8.':
    'Bússola imprecisa. Movimente o celular em forma de 8.',
  'This browser cannot draw the map. The panel still plans and exports the route.':
    'Este navegador não consegue desenhar o mapa. O painel continua planejando e exportando a rota.',
  'The map could not be loaded. The route still shows.':
    'Não foi possível carregar o mapa. A rota continua visível.',
  'Terrain Tiles by Mapzen on AWS Open Data':
    'Terrain Tiles da Mapzen no AWS Open Data',
  'Elevation sources: SRTM, GMTED2010, ETOPO1 and others':
    'Fontes de elevação: SRTM, GMTED2010, ETOPO1 e outras',
  'This browser cannot draw the map. Follow the directions.':
    'Este navegador não consegue desenhar o mapa. Siga as indicações.',
  'Back to route': 'Volte à rota',
  'Which way are you going?': 'Para que lado você vai?',
  'Recalculate route': 'Recalcular rota',
  'Recalculating…': 'Recalculando…',
  'Route recalculated': 'Rota recalculada',
  'Could not recalculate the route': 'Não foi possível recalcular a rota',
  'Off the route': 'Fora da rota',
  'You have arrived.': 'Você chegou.',
  'You are off the route.': 'Você saiu da rota.',
  'Back on the route.': 'De volta à rota.',
  'Route recalculated.': 'Rota recalculada.',
  'Navigation started.': 'Navegação iniciada.',
  'Speak the directions': 'Falar as instruções',
  Development: 'Desenvolvimento',
  Build: 'Build',
  'Show Turnstile while it checks': 'Mostrar o Turnstile na verificação',
  'Voice on': 'Voz ligada',
  'Voice off': 'Voz desligada',
  'Upcoming turns': 'Próximas curvas',
  Now: 'Agora',
  'Place or coordinates': 'Lugar ou coordenadas',
  'Your location is not available.': 'Sua localização não está disponível.',
  'Search is unavailable right now.': 'A busca está indisponível agora.',
  'Choose the place from the search, or paste coordinates.':
    'Escolha o lugar na busca, ou cole coordenadas.',
  Place: 'Lugar',
  'Edit favorite': 'Editar favorito',
  'Shared without elevation.': 'Compartilhado sem elevação.',
  'Favorite saved on this device.': 'Favorito salvo neste dispositivo.',
  'Could not save the favorite on this device.':
    'Não foi possível salvar o favorito neste dispositivo.',
  'This point': 'Este ponto',
  'E.g. Corner bakery': 'Ex.: Padaria do bairro',
  Icon: 'Ícone',
  Home: 'Casa',
  Work: 'Trabalho',
  Favorite: 'Favorito',
  Save: 'Salvar',
  Name: 'Nome',
  'Favorite deleted.': 'Favorito excluído.',
  'Could not access favorites.': 'Não foi possível acessar os favoritos.',
  'Backup not saved': 'Backup não salvo',
  'Backup download started.': 'Download do backup iniciado.',
  'Account data download started.': 'Download dos dados da conta iniciado.',
  'Signed out on this device. Keep this page open: the account ends the session once you are online.':
    'Você saiu neste aparelho. Mantenha esta página aberta: a conta encerra a sessão quando você estiver online.',
  'Local route storage is blocked by another tab.':
    'O armazenamento local de rotas está bloqueado por outra aba.',
  'All data was read. Tap Save backup again.':
    'Todos os dados foram lidos. Toque em Salvar backup novamente.',
  'Could not read all data. No backup was saved.':
    'Não foi possível ler todos os dados. Nenhum backup foi salvo.',
  'No favorites. Add one here.': 'Nenhum favorito. Adicione aqui.',
  'Add favorite': 'Adicionar favorito',
  'Favorite places': 'Lugares favoritos',
  Favorites: 'Favoritos',
  'Name the favorite before saving.': 'Dê um nome ao favorito antes de salvar.',
  'Invalid favorite place.': 'Lugar favorito inválido.',
  'This favorite was deleted in another tab.':
    'Este favorito foi excluído em outra aba.',
  'A favorite with this name already exists.':
    'Já existe um favorito com este nome.',
  'A favorite with this name already exists. Replace it or use another name?':
    'Já existe um favorito com este nome. Quer substituí-lo ou usar outro nome?',
  'Use another name': 'Usar outro nome',
  'Replace favorite': 'Substituir favorito',
  'Favorite restored.': 'Favorito restaurado.',
  'A saved route with this name already exists.':
    'Já existe uma rota salva com este nome.',
  'Saved route restored.': 'Rota salva restaurada.',
  'Invalid favorite in the backup.': 'Favorito inválido no backup.',
  'Straight line, not by road': 'Em linha reta, não pelas ruas',
  'No map. The route and your position still show.':
    'Sem mapa. A rota e sua posição continuam na tela.',
  'Navigation needs location, which this browser does not offer here.':
    'A navegação precisa da localização, que este navegador não oferece aqui.',
  'This needs a connection. Try again when you are back online.':
    'Isto precisa de conexão. Tente de novo quando a conexão voltar.',
  'No connection. The route on screen is kept; calculate it again when you are back online.':
    'Sem conexão. A rota na tela foi mantida; calcule de novo quando a conexão voltar.',
  'No connection. The route will be calculated when the connection returns.':
    'Sem conexão. A rota será calculada quando a conexão voltar.',
  'No connection. The weather will load when the connection returns.':
    'Sem conexão. O clima será carregado quando a conexão voltar.',
  'No connection. The elevation will load when the connection returns.':
    'Sem conexão. A elevação será carregada quando a conexão voltar.',
  'No connection. The surface will load when the connection returns.':
    'Sem conexão. O pavimento será carregado quando a conexão voltar.',
  'No connection. Directions will be added when the connection returns.':
    'Sem conexão. As direções serão adicionadas quando a conexão voltar.',
  'You are offline. The route on screen and saved routes still work; routing, search, weather, elevation and surface need a connection.':
    'Você está sem conexão. A rota na tela e as rotas salvas continuam funcionando; roteamento, busca, clima, elevação e pavimento precisam de conexão.',
  'View weather': 'Ver clima',
  'Show on map': 'Mostrar no mapa',
  Weather: 'Clima',
  'Wind toward': 'Vento em direção a',
  'Zoom in to see them': 'Aproxime para ver',
  'Zoom in to separate them': 'Aproximar para separar',
  North: 'Norte',
  'North-east': 'Nordeste',
  East: 'Leste',
  'South-east': 'Sudeste',
  South: 'Sul',
  'South-west': 'Sudoeste',
  West: 'Oeste',
  'North-west': 'Noroeste',
  'Calm wind': 'Vento calmo',
  'Wind unavailable': 'Vento indisponível',
  'Departure must be within the last 90 days.':
    'A partida deve estar nos últimos 90 dias.',
  'No alert': 'Sem alerta',
  Rain: 'Chuva',
  'Weather along the route': 'Clima ao longo da rota',
  'Loading weather…': 'Buscando clima…',
  'Weather data license: CC BY 4.0': 'Licença dos dados de clima: CC BY 4.0',
  'Try again': 'Tentar novamente',
  'Updating weather…': 'Atualizando clima…',
  'Passage times exceed the fetched interval.':
    'Os horários de passagem ultrapassam o intervalo consultado.',

  'Weather data by Open-Meteo': 'Dados de clima por Open-Meteo',
  'Passage times and risk summaries calculated by Nautavo.':
    'Horários de passagem e resumos de risco calculados pelo Nautavo.',
  'Automatic departure': 'Partida automática',
  'Choose departure': 'Escolher partida',
  'Choose a departure to see the weather along the route.':
    'Escolha uma partida para ver o clima ao longo da rota.',
  'Choose a departure date and time.': 'Escolha uma data e hora de partida.',
  'Departure and arrival, including the weather margin, must fit within the 16-day forecast.':
    'A partida e a chegada, incluindo a margem da previsão, devem estar no horizonte de 16 dias.',
  'Calculate or import a route first.': 'Calcule ou importe uma rota primeiro.',
  'Weather service returned an invalid response.':
    'O serviço de clima retornou uma resposta inválida.',
  'Weather usage limit reached.': 'Limite de uso do clima atingido.',
  'Elevation usage limit reached.': 'Limite de uso da elevação atingido.',
  'Weather unavailable. Try again.': 'Clima indisponível. Tente novamente.',
  'Weather request timed out. Try again.':
    'O tempo da consulta de clima esgotou. Tente novamente.',
  'Weather network error. Check your connection and try again.':
    'Falha de rede no clima. Confira a conexão e tente novamente.',
  Thunderstorm: 'Trovoada',
  'Heavy rain': 'Chuva forte',
  'Rain risk': 'Risco de chuva',
  'Light rain likely': 'Garoa provável',
  'Fog / low visibility': 'Neblina / baixa visibilidade',
  'Strong wind gusts': 'Rajadas de vento fortes',
  'Cold / possible ice': 'Frio / possível gelo',
  'Extreme heat': 'Calor extremo',
  'Some weather data unavailable': 'Alguns dados de previsão indisponíveis',
  'Clear sky': 'Céu limpo',
  'Mainly clear': 'Predominantemente limpo',
  'Partly cloudy': 'Parcialmente nublado',
  Overcast: 'Encoberto',
  Fog: 'Neblina',
  'Freezing fog': 'Neblina congelante',
  'Light drizzle': 'Garoa leve',
  'Moderate drizzle': 'Garoa moderada',
  'Dense drizzle': 'Garoa intensa',
  'Freezing drizzle': 'Garoa congelante',
  'Light rain': 'Chuva leve',
  'Moderate rain': 'Chuva moderada',
  'Freezing rain': 'Chuva congelante',
  'Light snow': 'Neve leve',
  'Moderate snow': 'Neve moderada',
  'Heavy snow': 'Neve forte',
  'Snow grains': 'Grãos de neve',
  'Rain showers': 'Pancadas de chuva',
  'Heavy rain showers': 'Pancadas fortes de chuva',
  'Snow showers': 'Pancadas de neve',
  'Thunderstorm with hail': 'Trovoada com granizo',
  'Weather unavailable': 'Clima indisponível',

  'Layers and analyses': 'Camadas e análises',
  'Base map': 'Mapa base',
  Itinerary: 'Itinerário',
  Language: 'Idioma',
  Route: 'Rota',
  'Or start from': 'Ou comece por',
  'Import a file': 'Importar arquivo',
  'Mark the exact spot': 'Marque o local exato',
  'Move the map to mark the exact spot':
    'Mova o mapa para marcar o local exato',
  'Address, place or coordinates': 'Endereço, lugar ou coordenada',
  'Address or place': 'Endereço ou lugar',
  'Results near the map': 'Resultados próximos ao mapa',
  'Results near you or the map': 'Resultados perto de você ou do mapa',
  'Other regions': 'Outras regiões',
  Results: 'Resultados',
  Coordinates: 'Coordenadas',
  'Search in another region': 'Buscar em outra região',
  'Number not found': 'Número não localizado',
  Back: 'Voltar',
  'You are offline. The search needs a connection.':
    'Você está sem conexão. A busca precisa de internet.',
  'The search is busy. Wait a moment and try again.':
    'A busca está ocupada. Aguarde um momento e tente de novo.',
  'Place the start with the crosshair': 'Marque o início com a mira',
  'Plan a route': 'Planeje uma rota',
  'GPX, FIT or TCX': 'GPX, FIT ou TCX',
  Standard: 'Padrão',
  Topographic: 'Topográfico',
  Satellite: 'Satélite',
  'Share GPX': 'Compartilhar GPX',
  'Map point': 'Ponto do mapa',
  'Suggestions unavailable. Press Enter to search addresses.':
    'Sugestões indisponíveis. Pressione Enter para buscar endereços.',
  'No suggestions found. Press Enter to search addresses.':
    'Nenhuma sugestão encontrada. Pressione Enter para buscar endereços.',
  'The route already has 50 points.': 'A rota já tem 50 pontos.',
  'Route panel': 'Painel da rota',
  'Map credits': 'Créditos do mapa',
  '© OpenStreetMap contributors': '© colaboradores do OpenStreetMap',
  Close: 'Fechar',
  'Open near me': 'Abrir perto de mim',
  'Use my location': 'Usar minha localização',
  'Full screen': 'Tela cheia',
  'Location requires HTTPS. Open the secure site or choose a point on the map.':
    'A localização exige HTTPS. Abra o site seguro ou escolha um ponto no mapa.',
  'This browser does not support location. Choose a point on the map.':
    'Este navegador não oferece localização. Escolha um ponto no mapa.',
  'Finding your location…': 'Buscando sua localização…',
  'Location permission denied. Allow location in your browser site settings, then try again. You can still plan routes without GPS.':
    'Permissão de localização negada. Libere a localização nas configurações deste site no navegador e tente novamente. Você pode continuar planejando rotas sem GPS.',
  'Location timed out. Move to an open area and try again, or choose a point on the map.':
    'O tempo para localizar esgotou. Vá para uma área aberta e tente novamente, ou escolha um ponto no mapa.',
  'Location unavailable. Check your device location settings or choose a point on the map.':
    'Localização indisponível. Confira as configurações de localização do aparelho ou escolha um ponto no mapa.',
  Help: 'Ajuda',
  'Terms of use': 'Termos de uso',
  'Save route': 'Salvar rota',
  'Save route (title)': 'Salvar rota',
  Export: 'Exportar',
  Ascent: 'Subida',
  Show: 'Mostrar',
  'Show ascent': 'Mostrar a subida',
  'No departure': 'Sem partida',
  'Main roads': 'Vias principais',
  'Avoid unpaved': 'Evitar sem asfalto',
  'Avoid unpaved roads': 'Evitar vias sem asfalto',
  'This route may use unpaved roads.':
    'Esta rota pode passar por vias sem asfalto.',
  'This route uses a ferry.': 'Esta rota usa balsa.',
  'Take the ferry': 'Pegue a balsa',
  'Allow unpaved roads': 'Permitir vias sem asfalto',
  'Longer than the daylight at this speed.':
    'Mais longa que a luz do dia nessa velocidade.',
  // Services in Settings (#51), only in a development build.
  Services: 'Serviços',
  Routes: 'Rotas',
  Search: 'Busca',
  Failed: 'Falhou',
  Refused: 'Recusada',
  'Route too long': 'Rota longa demais',
  'No road near a point': 'Sem via perto de um ponto',
  'No route between the points': 'Sem caminho entre os pontos',
  Limit: 'Limite',
  Offline: 'Sem conexão',
  'Not used': 'Não usado',
  Fallback: 'Reserva',
  map: 'mapa',
  relief: 'relevo',
  satellite: 'satélite',
  'up to 1 per second': 'até 1 por segundo',
  'moderate use': 'uso moderado',
  'no limit': 'sem limite',
  'no published limit': 'sem limite publicado',
  '1 request': '1 pedido',
  Minute: 'Minuto',
  Hour: 'Hora',
  'Coordinates for weather and elevation on this page, as Open-Meteo counts them; the app stops just below its free limits.':
    'Coordenadas de clima e elevação nesta página, como o Open-Meteo conta; o app para logo abaixo dos limites gratuitos.',
  to: 'até',
  'Name the route to save it.': 'Dê um nome à rota para salvá-la.',
  'Route file': 'Arquivo da rota',
  'File format': 'Formato do arquivo',
  'For any app or device': 'Para qualquer app ou aparelho',
  'Announces the turns on GPS devices': 'Avisa as curvas em aparelhos GPS',
  'For Garmin, Wahoo and similar devices': 'Para Garmin, Wahoo e parecidos',
  Send: 'Enviar',
  'Recalculated when opened': 'Quem abrir calcula a rota de novo',
  'Update saved route': 'Atualizar rota',
  'Saved routes': 'Rotas salvas',
  'No saved routes': 'Nenhuma rota salva',
  'Save a route to find and open it again here.':
    'Salve um trajeto para encontrar e abrir de novo por aqui.',
  Open: 'Abrir',
  'Download GPX': 'Baixar GPX',
  Delete: 'Excluir',
  'Save backup': 'Salvar backup',
  'Import backup': 'Importar backup',
  // The optional account (src/app/account/).
  'My account': 'Minha conta',
  'Sent to': 'Enviado para',
  'Edit email': 'Editar e-mail',
  Next: 'Continuar',
  'Type DELETE to confirm': 'Digite EXCLUIR para confirmar',
  DELETE: 'EXCLUIR',
  Email: 'E-mail',
  'Send code': 'Enviar código',
  'Wait for the check…': 'Aguarde a verificação…',
  'Enter the code we sent to your email':
    'Digite o código que enviamos para seu e-mail',
  'Confirm code': 'Confirmar código',
  'Check the code and type it again.': 'Confira o código e digite-o de novo.',
  'Could not check the code. Check your connection and type it again.':
    'Não foi possível verificar o código. Confira a conexão e digite-o de novo.',
  'Too many attempts. Try again later.':
    'Pedidos demais. Tente de novo mais tarde.',
  'Too many codes were requested. Try again later.':
    'Foram pedidos códigos demais. Tente de novo mais tarde.',
  'By signing in you accept the': 'Ao entrar, você aceita os',
  Terms: 'Termos',
  'and the': 'e a',
  'Privacy notice': 'Privacidade',
  'Sign in': 'Entrar',
  'New code': 'Novo código',
  'A code was sent to this email less than a minute ago.':
    'Um código foi enviado para este e-mail há menos de um minuto.',
  'Code sent.': 'Código enviado.',
  'Download my account data': 'Baixar meus dados da conta',
  'Keep a copy before deleting': 'Guarde uma cópia antes de excluir',
  'Sign out': 'Sair',
  'Routes stay on this device': 'As rotas continuam neste aparelho',
  'Sync now': 'Sincronizar agora',
  'Needs a connection': 'Precisa de conexão',
  'Did not finish. Try again.': 'Não terminou. Tente de novo.',
  'Too many requests. Try later.': 'Muitos pedidos. Tente depois.',
  'Sync active in another tab': 'Sincronização ativa em outra aba',
  'Another tab was syncing': 'Outra aba estava sincronizando',
  'Some changes not synced': 'Há alterações não sincronizadas',
  'Account space': 'Espaço na conta',
  'Not known yet': 'Ainda não disponível',
  'Delete account': 'Excluir conta',
  'Delete account?': 'Excluir conta?',
  'Deletion is permanent. Before you continue, check what changes.':
    'A exclusão é definitiva. Antes de continuar, confira o que muda.',
  'On the account': 'Na conta',
  'The account and its synced routes and favorites will be deleted.':
    'A conta, as rotas e os favoritos sincronizados serão excluídos.',
  'On this device': 'Neste aparelho',
  'The copies already saved in this browser stay.':
    'As cópias que já estão salvas neste navegador permanecem.',
  "Ask for a one-time code to confirm that you have access to the account's email.":
    'Peça um código de uso único para confirmar que você tem acesso ao e-mail da conta.',
  'Account email': 'E-mail da conta',
  '6-digit code': 'Código de 6 dígitos',
  'Send a new code': 'Enviar novo código',
  'Checking the code…': 'Conferindo o código…',
  'Deletion is permanent. It erases the account and its synced routes and favorites.':
    'A exclusão é definitiva. Ela apaga a conta e as rotas e os favoritos sincronizados.',
  'The confirmation expired. Ask for a new code.':
    'A confirmação expirou. Peça um novo código.',
  'Account deleted': 'Conta excluída',
  'Your session has ended. The routes and favorites already in this browser are still in Saved.':
    'Sua sessão foi encerrada. As rotas e os favoritos que já estavam neste navegador continuam em Salvos.',
  'Go to Saved': 'Ir para Salvos',
  Privacy: 'Privacidade',
  'Could not confirm whether the account was deleted.':
    'Não foi possível confirmar se a conta foi excluída.',
  'Syncing…': 'Sincronizando…',
  '1 item could not be read here and is in the file as stored.':
    '1 item não pôde ser lido aqui e está no arquivo como guardado.',
  '1 item only on this device': '1 item só neste aparelho',
  'To keep a copy, go to Settings and tap Save backup.':
    'Para guardar uma cópia, vá em Ajustes e toque em Salvar backup.',
  'Over the size limit for a route': 'Acima do limite de tamanho por rota',
  'Over the size limit for a place': 'Acima do limite de tamanho por lugar',
  'No room on the account': 'Sem espaço na conta',
  'The server has no room for now': 'O servidor está sem espaço no momento',
  'The account has reached its item limit': 'A conta atingiu o limite de itens',
  'Not everything synced': 'Nem tudo foi sincronizado',
  'The account has an earlier version.': 'A conta tem uma versão anterior.',
  'This route is only on this device.': 'Esta rota está só neste aparelho.',
  'Could not confirm whether the account has a copy of this route.':
    'Não foi possível confirmar se a conta tem uma cópia desta rota.',
  'No room to sync the changes': 'Sem espaço para sincronizar as alterações',
  'Not synced yet': 'Ainda não sincronizado',
  '1 route only on this device': '1 rota só neste aparelho',
  '1 place only on this device': '1 lugar só neste aparelho',
  '1 route on the account could not be read':
    '1 rota da conta não pôde ser lida',
  '1 place on the account could not be read':
    '1 lugar da conta não pôde ser lido',
  '1 item on the account could not be read':
    '1 item da conta não pôde ser lido',
  "We'll try again when you reopen the app.":
    'Tentaremos novamente ao reabrir o app.',
  'See routes': 'Ver rotas',
  'See places': 'Ver lugares',
  'See items': 'Ver itens',
  Hide: 'Ocultar',
  'The account refused it': 'A conta recusou',
  'Sending code…': 'Enviando código…',
  'Signing in…': 'Entrando…',
  'Exporting…': 'Exportando…',
  'Deleting the account…': 'Excluindo a conta…',
  'Enter a valid email address.': 'Digite um e-mail válido.',
  'Enter the 6-digit code.': 'Digite o código de 6 dígitos.',
  'Your session ended. Sign in again.': 'Sua sessão terminou. Entre de novo.',
  'Signed out. Your routes stay on this device.':
    'Você saiu. Suas rotas continuam neste aparelho.',
  'Wrong code. Check it and try again.':
    'Código incorreto. Confira e tente de novo.',
  'This code has expired. Ask for a new one.':
    'Este código expirou. Peça um novo.',
  'Too many tries. Ask for a new code.':
    'Tentativas demais. Peça um novo código.',
  'The check did not pass. Try again.':
    'A verificação não passou. Tente de novo.',
  'The code could not be sent. Try again later.':
    'Não foi possível enviar o código. Tente mais tarde.',
  'Something went wrong. Try again.': 'Algo deu errado. Tente de novo.',
  'Saved route opened.': 'Rota salva aberta.',
  'Saved route deleted.': 'Rota salva excluída.',
  'Could not access saved routes.': 'Não foi possível acessar as rotas salvas.',
  'Local route storage is unavailable in this browser.':
    'O armazenamento local de rotas não está disponível neste navegador.',
  'Route saved on this device.': 'Rota salva neste dispositivo.',
  'Could not save locally. Download the GPX to keep it.':
    'Não foi possível salvar neste dispositivo. Baixe o GPX para guardar a rota.',
  'Choose a backup smaller than 50 MB.': 'Escolha um backup menor que 50 MB.',
  'Could not import this route backup.':
    'Não foi possível importar este backup de rotas.',

  'Route name': 'Nome da rota',
  'Average speed': 'Velocidade média',
  General: 'Geral',
  'Move points': 'Mover pontos',
  Magnifier: 'Lupa',
  Crosshair: 'Mira',
  Cancel: 'Cancelar',
  'Drag or use the arrow keys to reorder':
    'Arraste ou use as setas do teclado para reordenar',
  Confirm: 'Confirmar',
  Outbound: 'Ida',
  Return: 'Volta',
  Kilometers: 'Quilômetros',
  Miles: 'Milhas',
  'Calculate route': 'Calcular rota',
  Undo: 'Desfazer',
  'Change undone.': 'Alteração desfeita.',
  Redo: 'Refazer',
  'More map tools': 'Mais ferramentas do mapa',
  'Change redone.': 'Alteração refeita.',
  'Set on map': 'Definir no mapa',
  'Set your start.': 'Defina o início.',
  'Set your destination.': 'Defina o destino.',
  'Enter a place, or paste coordinates.':
    'Digite um lugar ou cole coordenadas.',
  'Enter a place or valid coordinates.':
    'Informe um lugar ou coordenadas válidas.',

  'Round trip added. Check stops on divided roads.':
    'Ida e volta adicionada. Confira os pontos em vias de pistas separadas.',
  'Link not copied. Copy it from your address bar.':
    'Link não copiado. Copie-o na barra de endereços.',
  'Return to start': 'Volta ao início',
  'Unnamed road': 'Via sem nome',
  'Zoom in': 'Aproximar',
  'Zoom out': 'Afastar',

  'Plan your route': 'Criar rota',
  Points: 'Pontos',
  'Add stop': 'Adicionar parada',
  Reverse: 'Inverter',
  'Starting point': 'Início',
  'Choose on map': 'Escolher no mapa',
  'My location': 'Minha localização',
  'Add a stop': 'Adicionar parada',
  'Drag to add a stop': 'Arraste para adicionar uma parada',
  'Add a stop here': 'Adicionar parada aqui',
  'Remove start': 'Remover início',
  'Remove stop': 'Remover parada',
  'Remove destination': 'Remover destino',
  'Move point': 'Mover ponto',
  'Drag here to remove': 'Arraste aqui para remover',
  'Release to remove': 'Solte para remover',
  'Prefer main roads': 'Preferir vias principais',
  Settings: 'Ajustes',
  // The main navigation's areas (src/app/AppNav.tsx).
  Main: 'Principal',
  Plan: 'Planejar',
  Saved: 'Salvos',
  More: 'Mais',
  'Loading…': 'Carregando…',
  // Opening a saved route over unsaved work (src/app/SavedArea.tsx).
  'Open another route?': 'Abrir outra rota?',
  'The route you are editing is not saved. Opening this one replaces it; Undo brings it back.':
    'A rota em edição não está salva. Abrir esta a substitui; Desfazer a traz de volta.',
  'Open route': 'Abrir rota',
  Units: 'Unidades',
  'Map and points': 'Mapa e pontos',
  'Fit route': 'Ver rota',
  'Set your start and destination.': 'Defina o início e o destino.',
  'Updating…': 'Atualizando…',
  'Calculating…': 'Calculando…',
  'Still waiting for the server…': 'Ainda esperando o servidor…',
  'Calculation cancelled.': 'Cálculo cancelado.',
  'Route ready.': 'Rota pronta.',
  'Searching…': 'Buscando…',
  'Reading file…': 'Lendo arquivo…',
  'Choose a place.': 'Escolha um lugar.',
  'GPX download started.': 'Download do GPX iniciado.',
  'Download TCX with turns': 'Baixar TCX com curvas',
  'Share TCX with turns': 'Compartilhar TCX com curvas',
  'TCX download started.': 'Download do TCX iniciado.',
  'Download FIT with turns': 'Baixar FIT com curvas',
  'Share FIT with turns': 'Compartilhar FIT com curvas',
  'FIT download started.': 'Download do FIT iniciado.',
  'Download started, without elevation.': 'Download iniciado, sem elevação.',
  'Not exported: the route changed meanwhile. Export it again.':
    'Não exportada: a rota mudou enquanto isso. Exporte de novo.',
  'Without elevation: open Elevation to include it.':
    'Sem elevação: abra Elevação para incluí-la.',
  'Course exported without turns: directions are not available now.':
    'Curso exportado sem as curvas: as instruções não estão disponíveis agora.',
  'Link copied.': 'Link copiado.',
  'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.':
    'Link copiado. Ao abrir, a rota é recalculada e pode diferir da trilha importada; compartilhe o GPX para a trilha exata.',
  '1 point far from the track was not imported.':
    '1 ponto longe da trilha não foi importado.',
  '1 point past the 50-point limit was not imported.':
    '1 ponto além do limite de 50 pontos não foi importado.',
  'Track aligned to the roads.': 'Trilha alinhada às ruas.',
  'Keep the recorded track': 'Manter a trilha gravada',
  'Recorded track restored.': 'Trilha gravada restaurada.',
  'This route cannot be followed exactly in 1 place:':
    'Esta rota não pode ser seguida exatamente em 1 trecho:',
  'The route could not be calculated along the imported track now. The imported track is kept.':
    'Não foi possível calcular a rota ao longo da trilha importada agora. A trilha importada foi mantida.',
  'Route calculated along the imported track.':
    'Rota calculada ao longo da trilha importada.',
  'Route imported. Edits recalculate only the changed sections.':
    'Rota importada. Alterações recalculam só os trechos alterados.',
  'Finding directions…': 'Buscando direções…',
  'Directions not added: the road has changed. Calculate route to update it.':
    'Direções não adicionadas: a via mudou. Calcular rota a atualiza.',
  'Directions unavailable for this track.':
    'Direções indisponíveis para este trajeto.',
  'Directions unavailable. Try again later.':
    'Direções indisponíveis. Tente mais tarde.',
  'Highlighted roads are local sections to review.':
    'As vias destacadas são trechos locais para conferir.',
  'Import GPX, FIT or TCX': 'Importar GPX, FIT ou TCX',
  'Route points': 'Pontos da rota',
  'Round trip': 'Ida e volta',
  'Trip options': 'Opções da viagem',
  'More actions': 'Mais ações',
  'Route summary': 'Resumo da rota',
  'Route details': 'Detalhes da rota',
  "What's new": 'Novidades',
  Import: 'Importar',
  'Copy route link': 'Copiar link da rota',
  'Copy link': 'Copiar link',
  'My road trip': 'Minha viagem',
  'Interactive map': 'Mapa interativo',
  'This route link is invalid. Start a new route below.':
    'O link da rota é inválido. Comece uma nova rota abaixo.',
  'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).':
    'Coordenadas inválidas. Use latitude, longitude (por exemplo: -22.90, -43.18).',
  'Could not calculate the route right now. Check the points or try again.':
    'Não foi possível calcular a rota agora. Confira os pontos ou tente de novo.',
  'The server did not answer correctly.':
    'O servidor não respondeu corretamente.',
  'Routing server unavailable. Please try again.':
    'Servidor de roteamento indisponível. Tente novamente.',
  'A round trip would exceed the 50-point limit.':
    'A ida e volta ultrapassaria o limite de 50 pontos.',
  'No address found. Try a nearby street, city, or coordinates.':
    'Nenhum endereço encontrado. Tente uma rua próxima, cidade ou coordenadas.',
  'Search returned invalid coordinates.':
    'A busca retornou coordenadas inválidas.',
  'Address search unavailable. Try again later or paste coordinates.':
    'Busca de endereços indisponível. Tente mais tarde ou cole coordenadas.',
  'Choose a GPX smaller than 10 MB.': 'Escolha um GPX menor que 10 MB.',
  'Choose a file smaller than 10 MB.': 'Escolha um arquivo menor que 10 MB.',
  'This file is not a valid GPX, TCX or FIT file.':
    'Este arquivo não é um GPX, TCX ou FIT válido.',
  'No track or route geometry found in this TCX.':
    'Este TCX não contém geometria de trajeto ou rota.',
  'No track or route geometry found in this FIT.':
    'Este FIT não contém geometria de trajeto ou rota.',
  'The TCX contains invalid coordinates.':
    'O TCX contém coordenadas inválidas.',
  'This ZIP has no GPX, TCX or FIT file.':
    'Este ZIP não contém arquivo GPX, TCX ou FIT.',
  'This file is not a valid FIT.': 'Este arquivo não é um FIT válido.',
  'This FIT file is truncated.': 'Este arquivo FIT está incompleto.',
  'This FIT file is damaged (checksum mismatch).':
    'Este arquivo FIT está corrompido (soma de verificação não confere).',
  'This file has too many track points.':
    'Este arquivo tem pontos de trajeto demais.',
  'Invalid route link. Your current route has been kept.':
    'Link de rota inválido. Sua rota atual foi mantida.',
  'This file is not a valid GPX.': 'Este arquivo não é um GPX válido.',
  'No track or route geometry found in this GPX.':
    'Este GPX não contém geometria de trajeto ou rota.',
  'GPX point without coordinates.': 'Ponto do GPX sem coordenadas.',
  'The GPX contains invalid coordinates.':
    'O GPX contém coordenadas inválidas.',
  'OSRM returned an invalid route.': 'O OSRM devolveu uma rota inválida.',
  'Valhalla returned an invalid route.':
    'O Valhalla devolveu uma rota inválida.',
  'No driving route connects these points.':
    'Não há rota de carro conectando estes pontos.',
  'Use an HTTP(S) server URL without credentials, query or hash.':
    'Use uma URL HTTP(S) de servidor sem credenciais, parâmetros ou hash.',
  'Use HTTPS for a server accessed from this site.':
    'Use HTTPS para um servidor acessado por este site.',
  'This route link is invalid or too large.':
    'Este link de rota é inválido ou grande demais.',
  'This route link contains invalid points or options.':
    'Este link de rota contém pontos ou opções inválidos.',
  'No valid route geometry to export.':
    'Não há geometria de rota válida para exportar.',
  'Name your route before saving.': 'Dê um nome à rota antes de salvar.',
  'Valhalla could not find a route.': 'O Valhalla não encontrou uma rota.',
  'The search server returned an invalid response.':
    'O servidor de busca retornou uma resposta inválida.',
  'Distance and average speed must be valid positive numbers.':
    'A distância e a velocidade média devem ser números positivos válidos.',
  'Imported route': 'Rota importada',
  Depart: 'Partida',
  Arrive: 'Chegada',
  'U-turn': 'Retorno',
  'Sharp right': 'Forte à dir.',
  'Turn right': 'Vire à dir.',
  'Slight right': 'Leve à dir.',
  Straight: 'Em frente',
  Left: 'Esquerda',
  Right: 'Direita',
  'Slight left': 'Leve à esq.',
  'Turn left': 'Vire à esq.',
  'Sharp left': 'Forte à esq.',
  Continue: 'Siga',
  Roundabout: 'Rotatória',
  'Leave roundabout': 'Saia da rotatória',
  Ramp: 'Acesso',
  'Ramp left': 'Acesso à esq.',
  'Ramp right': 'Acesso à dir.',
  Exit: 'Saída',
  'Exit left': 'Saída à esq.',
  'Exit right': 'Saída à dir.',
  'Keep left': 'Fique à esq.',
  'Keep right': 'Fique à dir.',
  'Keep straight': 'Fique no centro',
  Merge: 'Entre na via',
  'Merge left': 'Entre pela esq.',
  'Merge right': 'Entre pela dir.',
  'Lock editing': 'Bloquear edição',
  'Unlock editing': 'Desbloquear edição',
  'Route locked. Map, export and sharing still work.':
    'Rota bloqueada. Mapa, exportação e compartilhamento continuam funcionando.',
  'Route locked. Unlock editing to change it.':
    'Rota bloqueada. Desbloqueie a edição para alterá-la.',
  'Editing unlocked.': 'Edição desbloqueada.',
  Daylight: 'Luz do dia',
  'Route coloring': 'Colorir a rota',
  Elevation: 'Elevação',
  'No significant climbs on this route.':
    'Nenhuma subida relevante nesta rota.',
  max: 'máx',
  Hardest: 'Mais difícil',
  'Check: tunnel or bridge?': 'Confira: túnel ou ponte?',
  'Loading elevation…': 'Buscando elevação…',
  'Grade loaded.': 'Inclinação carregada.',
  'Surface loaded.': 'Pavimento carregado.',
  'Crossings loaded.': 'Travessias carregadas.',
  'Shoulder loaded.': 'Acostamento carregado.',
  'Attention loaded.': 'Atenção carregada.',
  'Elevation unavailable.': 'Elevação indisponível.',
  'Elevation unavailable. Try again.':
    'Elevação indisponível. Tente novamente.',
  'Elevation service returned an invalid response.':
    'O serviço de elevação retornou uma resposta inválida.',
  'No elevation data for this route.': 'Sem dados de elevação para esta rota.',
  'Elevation estimated from terrain.': 'Elevação estimada pelo relevo.',
  'Recorded in the imported file.': 'Gravada no arquivo importado.',
  'Elevation here': 'Elevação aqui',
  Surface: 'Pavimento',
  'Valhalla returned an invalid response.':
    'O Valhalla retornou uma resposta inválida.',
  'Loading surface…': 'Buscando pavimento…',
  'Surface unavailable.': 'Pavimento indisponível.',
  'Road data usage limit reached. Try again later.':
    'Limite de uso dos dados das vias atingido. Tente mais tarde.',
  Paved: 'Asfalto',
  Unpaved: 'Sem asfalto',
  Unknown: 'Sem dados',
  'No elevation data here.': 'Sem dados de elevação aqui.',
  'Elevation data: Copernicus DEM GLO-90 via Open-Meteo':
    'Dados de elevação: Copernicus DEM GLO-90 via Open-Meteo',
  'Route marks': 'Marcas da rota',
  'Direction arrows': 'Setas de direção',
  'Weather on the map': 'Clima no mapa',
  Grade: 'Inclinação',
  'Steep descent (8%+)': 'Descida íngreme (8%+)',
  'Descent (3–8%)': 'Descida (3–8%)',
  'Flat (under 3%)': 'Plano (menos de 3%)',
  'Climb (3–8%)': 'Subida (3–8%)',
  'Steep climb (8%+)': 'Subida íngreme (8%+)',
  None: 'Nenhuma',
  Day: 'Dia',
  Twilight: 'Crepúsculo',
  Dark: 'Escuro',
  'Choose a departure date': 'Escolha a data de partida',
  'Simulate route': 'Simular percurso',
  Simulate: 'Simular',
  'See how the route will go, without using your location.':
    'Veja como será o percurso, sem usar sua localização.',
  Play: 'Reproduzir',
  Pause: 'Pausar',
  'Playback speed': 'Velocidade da reprodução',
  'Position along the route': 'Posição na rota',
  'Very high UV': 'UV muito alto',
  'Extreme UV': 'UV extremo',
  Departure: 'Partida',
  Sunrise: 'Nascer do sol',
  Sunset: 'Pôr do sol',
  Distance: 'Distância',
  Time: 'Tempo',
  Arrival: 'Chegada',
  Start: 'Início',
  Destination: 'Destino',
  Via: 'Passagem',
  // Recorded activities (#156).
  'Recorded activity': 'Atividade gravada',
  // Share image (#45).
  'Route image': 'Imagem da rota',
  'For messages and social media': 'Para mensagens e redes sociais',
  'Share image': 'Compartilhar imagem',
  'Preview of the image': 'Prévia da imagem',
  Format: 'Formato',
  'Day and departure': 'Dia e partida',
  'The departure and the expected arrival': 'A partida e a chegada prevista',
  'Start and destination': 'Início e destino',
  'Start and end': 'Início e fim',
  'The meeting point and where the route ends':
    'O ponto de encontro e onde a rota termina',
  'Hide them to keep 500 m around each private':
    'Desmarque para não mostrar 500 m em volta de cada um',
  'Weather on the way': 'Clima no caminho',
  'The forecast Weather shows for this departure':
    'A previsão que o Clima mostra para esta partida',
  'Open Weather with a departure to include it':
    'Abra o Clima com uma partida para incluir',
  Climbs: 'Subidas',
  'Time in each speed band and the top speed':
    'Tempo em cada faixa de velocidade e a velocidade máxima',
  'Health data: average, highest and time in each band':
    'Dado de saúde: média, máxima e tempo em cada faixa',
  'Average and time in each band': 'Média e tempo em cada faixa',
  'From the elevation profile': 'Do perfil de elevação',
  'This route has no climbs to show': 'Esta rota não tem subidas para mostrar',
  'Open Elevation to include them': 'Abra a Elevação para incluir',
  'Message sent with it': 'Mensagem enviada junto',
  'This route is too large for the page address. Reloading the page may lose your changes.':
    'Esta rota é grande demais para o endereço da página. Recarregar a página pode perder suas alterações.',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route or export a file.':
    'Esta rota é grande demais para o endereço da página. Recarregar a página pode perder suas alterações: salve a rota ou exporte um arquivo.',
  'This route is too large for the page address. Reloading the page may lose your changes: save the route.':
    'Esta rota é grande demais para o endereço da página. Recarregar a página pode perder suas alterações: salve a rota.',
  'This route is too large for the page address. Reloading the page may lose your changes: export a file.':
    'Esta rota é grande demais para o endereço da página. Recarregar a página pode perder suas alterações: exporte um arquivo.',
  'Reloading may lose this route': 'Recarregar pode perder esta rota',
  'This route is too long for a link. Share the file instead.':
    'Esta rota é longa demais para um link. Compartilhe o arquivo.',
  'Link not copied: route too long. Share the file instead.':
    'Link não copiado: rota longa demais. Compartilhe o arquivo.',
  'Dismiss notification': 'Dispensar aviso',
  'The link opens the route with its start and destination.':
    'O link abre a rota com o início e o destino.',
  'With its start and destination hidden, the route is too short to draw.':
    'Com o início e o destino ocultos, a rota é curta demais para aparecer.',
  'The image is made on this device. Only the map tiles of its view are loaded; nothing else is sent.':
    'A imagem é feita neste aparelho. Só o mapa da área dela é carregado; nada mais é enviado.',
  Share: 'Compartilhar',
  Download: 'Baixar',
  'Expected arrival': 'Chegada prevista',
  'On the way': 'No caminho',
  Invitation: 'Convite',
  'no rain expected': 'sem chuva prevista',
  'Avg. heart rate': 'FC média',
  'Avg. power': 'Potência média',
  'Avg. cadence': 'Cadência média',
  'Avg. temperature': 'Temperatura média',
  'time in each band': 'tempo em cada faixa',
  'Making the image…': 'Fazendo a imagem…',
  'The image could not be made.': 'Não foi possível fazer a imagem.',
  'Image download started.': 'Download da imagem iniciado.',
  'Image download started. Its map is missing or incomplete.':
    'Download da imagem iniciado. O mapa dela não aparece ou está incompleto.',
  'Image shared. Its map is missing or incomplete.':
    'Imagem compartilhada. O mapa dela não aparece ou está incompleto.',
  'Moving time': 'Em movimento',
  'Heart rate': 'Frequência cardíaca',
  Cadence: 'Cadência',
  Power: 'Potência',
  Temperature: 'Temperatura',
  Climb: 'Subida',
  'Values shown': 'Dados exibidos',
  HR: 'FC',
  'L/R': 'E/D',
  'Grd.': 'Incl.',
  'Power balance': 'Equilíbrio de potência',
  'Spd.': 'Vel.',
  'Cad.': 'Cad.',
  'Pwr.': 'Pot.',
  'Alt.': 'Alt.',
  Clock: 'Hora',
  'Time of day': 'Hora',
  Altitude: 'Altitude',
  'Highest point': 'Ponto mais alto',
  'Max. speed': 'Vel. máx.',
  'Max. HR': 'FC máx.',
  'Max. cadence': 'Cad. máx.',
  'Max. power': 'Pot. máx.',
  Speed: 'Velocidade',
  Charts: 'Gráficos',
  'Not recorded in this activity': 'Não gravado nesta atividade',
  'Too little variation to color': 'Variação pequena demais para colorir',
  'Use as route': 'Usar como rota',
  'Close activity': 'Fechar atividade',
  'Play activity': 'Reproduzir atividade',
  'Times and sensor values are read on this device only and are not saved.':
    'Horários e valores dos sensores são lidos só neste aparelho e não são salvos.',
  'Activity opened. Its times and values stay on this device.':
    'Atividade aberta. Horários e valores ficam neste aparelho.',
  'Activity closed. The planned route is as you left it.':
    'Atividade fechada. A rota planejada está como você deixou.',
  // Print route (#25).
  'Print route': 'Imprimir rota',
  Booklet: 'Livreto',
  Pocket: 'Bolso',
  Map: 'Mapa',
  Gray: 'Cinza',
  Line: 'Traçado',
  Color: 'Cor',
  'Turn by turn': 'Passo a passo',
  'Directions are not available for this route':
    'Não há instruções para esta rota',
  'Loads the directions, as the Itinerary does':
    'Carrega as instruções, como o Itinerário',
  'Drawing the maps…': 'Desenhando os mapas…',
  'Loading directions…': 'Carregando as instruções…',
  'PDF made without turns: directions are not available now.':
    'PDF feito sem o passo a passo: as instruções não estão disponíveis agora.',
  '1 sheet, 8 pages': '1 folha, 8 páginas',
  descent: 'descida',
  'Elevation profile': 'Perfil de elevação',
  Point: 'Ponto',
  Passage: 'Passagem',
  Roads: 'Vias',
  'Times at the average speed of': 'Horários pela velocidade média de',
  'no stops': 'sem paradas',
  Instruction: 'Instrução',
  'The directions follow traffic rules.':
    'As instruções seguem as regras de trânsito.',
  'The forecast changes: check it again before leaving.':
    'A previsão muda: confira de novo antes de sair.',
  Notes: 'Anotações',
  Printed: 'Impresso em',
  'Making the PDF…': 'Gerando o PDF…',
  // Crossings (#39).
  Crossings: 'Travessias',
  Bridge: 'Ponte',
  Tunnel: 'Túnel',
  Ferry: 'Balsa',
  Toll: 'Pedágio',
  Gate: 'Portão',
  Border: 'Fronteira',
  bridge: 'ponte',
  bridges: 'pontes',
  tunnel: 'túnel',
  tunnels: 'túneis',
  ferry: 'balsa',
  ferries: 'balsas',
  toll: 'pedágio',
  tolls: 'pedágios',
  gate: 'portão',
  gates: 'portões',
  border: 'fronteira',
  borders: 'fronteiras',
  'Loading crossings…': 'Buscando travessias…',
  'Crossings unavailable.': 'Travessias indisponíveis.',
  'No connection. The crossings will load when the connection returns.':
    'Sem conexão. As travessias serão carregadas quando a conexão voltar.',
  'No crossing mapped on this route.': 'Nenhuma travessia mapeada nesta rota.',
  Attention: 'Atenção',
  'Steep grade (8%+)': 'Inclinação forte (8%+)',
  'No surface data': 'Sem dados de pavimento',
  'Grades not checked: elevation unavailable.':
    'Inclinações não verificadas: elevação indisponível.',
  'Steep grades, unpaved roads and the dark':
    'Inclinações fortes, vias sem asfalto e escuro',
  'No steep, unpaved or dark stretch on this route.':
    'Nenhum trecho íngreme, sem asfalto ou no escuro nesta rota.',
  'No steep or unpaved stretch on this route.':
    'Nenhum trecho íngreme ou sem asfalto nesta rota.',
  Shoulder: 'Acostamento',
  'With shoulder': 'Com acostamento',
  'Not mapped': 'Não informado',
  'No shoulder mapped on this route.': 'Nenhum acostamento mapeado nesta rota.',
  'Loading shoulders…': 'Buscando acostamentos…',
  'Shoulders unavailable.': 'Acostamentos indisponíveis.',
  'Shoulders are not available for a route this long.':
    'Acostamentos indisponíveis para uma rota tão longa.',
  'Surface is not available for a route this long.':
    'Pavimento indisponível para uma rota tão longa.',
  'Crossings are not available for a route this long.':
    'Travessias indisponíveis para uma rota tão longa.',
  'No connection. The shoulders will load when the connection returns.':
    'Sem conexão. Os acostamentos serão carregados quando a conexão voltar.',
  'A booklet or pocket book, as a PDF': 'Livreto ou de bolso, em PDF',
  'Open Elevation to include it': 'Abra a Elevação para incluir',
  'Scan to open the route': 'Escaneie para abrir a rota',
  sunset: 'pôr do sol',
  'from North': 'do norte',
  'from North-east': 'do nordeste',
  'from East': 'do leste',
  'from South-east': 'do sudeste',
  'from South': 'do sul',
  'from South-west': 'do sudoeste',
  'from West': 'do oeste',
  'from North-west': 'do noroeste',
  'Both sides, folded in half.': 'Frente e verso, dobrado ao meio.',
  'Front only: fold, cut the middle, fold into a book.':
    'Só a frente: dobre, corte o meio e monte o livrinho.',
  'Arrows: where the wind blows, thicker when stronger.':
    'Setas: para onde o vento sopra, mais grossas quanto mais forte.',
  'The PDF could not be made.': 'Não foi possível gerar o PDF.',
  'PDF download started.': 'Download do PDF iniciado.',
  'PDF download started. A map in it is missing or incomplete.':
    'Download do PDF iniciado. Um mapa dele não aparece ou está incompleto.',
  'PDF shared. A map in it is missing or incomplete.':
    'PDF compartilhado. Um mapa dele não aparece ou está incompleto.',
  'more cards: print as Booklet': 'cartões a mais: imprima em Livreto',
  'more steps: print as Booklet': 'instruções a mais: imprima em Livreto',
  'more stretches: print as Booklet': 'trechos a mais: imprima em Livreto',
  Stretch: 'Trecho',
  'Grades and surface not loaded.': 'Inclinações e pavimento não carregados.',
  'Grades not loaded.': 'Inclinações não carregadas.',
  'Surface not loaded.': 'Pavimento não carregado.',
  'Tap Attention in the panel to include it':
    'Toque em Atenção no painel para incluir',
  'Surface, crossings and shoulders are printed once loaded on the map.':
    'Pavimento, travessias e acostamento entram na impressão depois de carregados no mapa.',
};
const patterns: Words['patterns'] = [
  [/^Edit favorite: (.+)$/, (name) => `Editar favorito: ${name}`],
  [/^Delete favorite: (.+)$/, (name) => `Excluir favorito: ${name}`],
  // The favorites an Undo brings back, and those it could not.
  [
    /^(?:Favorite|(\d+) favorites) deleted\.( Another could not be deleted\.)?$/,
    (n, failed) =>
      `${n ? `${n} favoritos excluídos` : 'Favorito excluído'}.${failed ? ' Não foi possível excluir outro.' : ''}`,
  ],
  [
    /^(?=.)(?:(\d+) favorites? restored\.)?(?: ?Could not restore, name in use: (.+?)\.)?(?: ?Could not restore, storage failed: (.+)\.)?$/,
    (n, taken, failed) =>
      [
        n &&
          `${n} ${n === '1' ? 'favorito restaurado' : 'favoritos restaurados'}.`,
        taken && `Não foi possível restaurar, nome em uso: ${taken}.`,
        failed &&
          `Não foi possível restaurar, falha no armazenamento: ${failed}.`,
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
          ? '1 rota importada'
          : `${n(routes)} rotas importadas`;
      const f = favorites
        ? n(favorites) === '1'
          ? ' e 1 favorito'
          : ` e ${n(favorites)} favoritos`
        : '';
      const a = account
        ? ' Alterações mais recentes da conta, inclusive exclusões, prevalecem.'
        : '';
      return `${r}${f}. Os nomes existentes foram mantidos.${a}`;
    },
  ],
  [/^Stop (\d+)$/, (n) => `Parada ${n}`],
  // The share image's weather line (#45).
  [
    /^rain possible around (.+)$/,
    (time) => `chuva possível por volta das ${time}`,
  ],
  // The wind's strength and relation to the route (`windText`).
  [
    /^(Light|Moderate|Strong|Very strong)(?: to (moderate|strong|very strong))? (headwind|tailwind|crosswind|wind)(, direction unavailable)?$/,
    (low, high, wind, unavailable) => {
      const strength: Record<string, string> = {
        light: 'fraco',
        moderate: 'moderado',
        strong: 'forte',
        'very strong': 'muito forte',
      };
      const kind: Record<string, string> = {
        headwind: 'Vento contra',
        tailwind: 'Vento a favor',
        crosswind: 'Vento lateral',
        wind: 'Vento',
      };
      return `${kind[wind]} ${strength[low.toLowerCase()]}${high ? ` a ${strength[high]}` : ''}${unavailable ? ', direção indisponível' : ''}`;
    },
  ],
  [/^headwind around (.+)$/, (time) => `vento contra por volta das ${time}`],
  // The sign at a maneuver (#135): its first destination and exit number.
  [/^toward (.+)$/, (place) => `em direção a ${place}`],
  [/^Exit ([0-9][0-9A-Za-z-]*)$/, (n) => `Saída ${n}`],
  // Spoken directions (`src/navigation-voice.ts`): distance words and the
  // maneuver's own translation, mid-sentence.
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you will arrive\.$/,
    (d) => `Em ${spokenPt(d)}, você chega ao destino.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), you reach (.+)\.$/,
    (d, stop) => `Em ${spokenPt(d)}, você chega a ${translate(stop, 'pt-BR')}.`,
  ],
  [
    /^In (.+ (?:meters|kilometers|feet|miles)), (.+?)(?: onto (.+))?\.$/,
    (d, instruction, road) =>
      `Em ${spokenPt(d)}, ${lowerPt(instruction)}${road ? ` na ${road}` : ''}.`,
  ],
  [
    /^(.+?)(?: onto (.+))? now\.$/,
    (instruction, road) =>
      `${spokenInstruction(instruction)}${road ? ` na ${road}` : ''} agora.`,
  ],
  [
    /^Contains modified Copernicus Sentinel data (2016 & 2017|2025)$/,
    (year) =>
      `Contém dados Copernicus Sentinel modificados de ${year.replace('&', 'e')}`,
  ],
  [/^Open saved route: (.*?)$/, (n) => `Abrir rota salva: ${n}`],
  [/^Delete saved route: (.*?)$/, (n) => `Excluir rota salva: ${n}`],

  [
    // Numbers and units are joined by a no-break space (`withUnit`): \s.
    /^(.*?)\s(km\/h|mph), no stops$/,
    (n, u) => `${n}\u00a0${u}, sem paradas`,
  ],
  [/^Location of point (\d+)$/, (n) => `Local do ponto ${n}`],
  [/^Clear location of point (\d+)$/, (n) => `Limpar local do ponto ${n}`],
  [/^Results for point (\d+)$/, (n) => `Resultados do ponto ${n}`],
  [/^Search of point (\d+)$/, (n) => `Busca do ponto ${n}`],
  [
    /^Set (the start|the destination|stop \d+) on the map$/,
    (p) =>
      `Defina ${p === 'the start' ? 'o início' : p === 'the destination' ? 'o destino' : 'a ' + translate(p.replace('stop', 'Stop'), 'pt-BR').toLowerCase()} no mapa`,
  ],

  [
    /^Avoiding unpaved roads adds (.+)\.$/,
    (distance) => `Evitar vias sem asfalto acrescenta ${distance}.`,
  ],
  [/^(.+) in the dark$/, (distance) => `${distance} no escuro`],
  [
    /^(Steep|Unpaved) (in|for) ([\d.,].*)$/,
    (kind, when, distance) =>
      `${kind === 'Steep' ? 'Íngreme' : 'Sem asfalto'} ${when === 'in' ? 'em' : 'por'} ${distance}`,
  ],
  [
    /^(\d+) steep grades?$/,
    (n) => `${n} ${n === '1' ? 'inclinação forte' : 'inclinações fortes'}`,
  ],
  [/^([\d.,].*) unpaved$/, (distance) => `${distance} sem asfalto`],
  [
    /^([\d.,].*) without surface data$/,
    (distance) => `${distance} sem dados de pavimento`,
  ],
  [/^([\d.,]+) requests$/, (n) => `${n} pedidos`],
  [
    /^The last route came from (.+), the fallback\.$/,
    (router) => `A última rota veio do ${router}, a reserva.`,
  ],
  [
    /^The last route came from (.+)\.$/,
    (router) => `A última rota veio do ${router}.`,
  ],
  [
    /^Shoulder: (.+) of the route \((.+)\); the rest not mapped\.$/,
    (share, length) =>
      `Acostamento: ${share} da rota (${length}); no resto, não informado.`,
  ],
  [
    /^Leave by (.+) to arrive before sunset\.$/,
    (time) => `Saia até ${time} para chegar antes do pôr do sol.`,
  ],
  [
    /^Daylight at the start from (.+)\.$/,
    (time) => `Luz do dia no início a partir de ${time}.`,
  ],
  [
    /^UV (\d+(?:–\d+)?) · (Low|Moderate|High|Very high|Extreme)$/,
    (value, category) =>
      `UV ${value} · ${({ Low: 'baixo', Moderate: 'moderado', High: 'alto', 'Very high': 'muito alto', Extreme: 'extremo' } as Record<string, string>)[category]}`,
  ],
  [
    /^(\S+\s(?:km|mi)) of (\S+\s(?:km|mi))$/,
    (done, all) => `${done} de ${all}`,
  ],
  // Recorded activities (#156).
  [/^max\. (.+)$/, (value) => `máx. ${value}`],
  [
    /^avg\. (.+) · max\. (.+)$/,
    (average, max) => `méd. ${average} · máx. ${max}`,
  ],
  [/^Under (.+)$/, (value) => `Abaixo de ${value}`],
  [/^(.+) and over$/, (value) => `${value} ou mais`],
  [
    /^(\S+)\s(bpm|W), max\. (\S+)$/,
    (n, unit, max) => `${n}\u00a0${unit}, máx. ${max}`,
  ],
  [/^Stop of (\d+) min skipped$/, (n) => `Parada de ${n} min pulada`],
  [/^total (.+)$/, (value) => `total ${value}`],
  // Sunset and sunrise ahead while navigating, on screen and spoken.
  [/^Sunset in (\d+) min$/, (n) => `Sol se põe em ${n} min`],
  [/^Sunrise in (\d+) min$/, (n) => `Sol nasce em ${n} min`],
  [
    /^Sunset in (\d+) minutes?\.$/,
    (n) => `O sol se põe em ${n} ${n === '1' ? 'minuto' : 'minutos'}.`,
  ],
  [/^About (-?[\d.,]+\s(?:m|ft))$/, (value) => `Cerca de ${value}`],
  [
    /^Min (.+) · Max (.+) · Avg (.+)$/,
    (min, max, avg) => `Mín ${min} · Máx ${max} · Média ${avg}`,
  ],
  [
    /^(.+) · (.+) · Gain so far (.+) · Loss so far (.+)$/,
    (at, ele, up, down) =>
      `${at} · ${ele} · Ganho até aqui ${up} · Perda até aqui ${down}`,
  ],
  [
    /^Elevation gain (.+) · Elevation loss (.+)$/,
    (up, down) => `Ganho de elevação ${up} · Perda de elevação ${down}`,
  ],
  [
    /^Finding directions… (\d+)\/(\d+)$/,
    (a, b) => `Buscando direções… ${a}/${b}`,
  ],
  [
    /^(Weather|Elevation) usage limit reached\. Try again in (\d+)(s| min| h)\.$/,
    (kind, n, unit) =>
      `Limite de uso ${kind === 'Weather' ? 'do clima' : 'da elevação'} atingido. Tente em ${n}${unit}.`,
  ],
  [/^Recalculate in (\d+) s$/, (n) => `Recalcular em ${n} s`],
  // The account's last sync and its request limits (src/app/account/).
  [/^Synced at (.+)$/, (time) => `Sincronizado às ${time}`],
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
      `${n} itens não puderam ser lidos aqui e estão no arquivo como guardados.`,
  ],
  [/^(\d+) items only on this device$/, (n) => `${n} itens só neste aparelho`],
  [/^(\d+) routes only on this device$/, (n) => `${n} rotas só neste aparelho`],
  [
    /^(\d+) places only on this device$/,
    (n) => `${n} lugares só neste aparelho`,
  ],
  [
    /^(\d+) routes on the account could not be read$/,
    (n) => `${n} rotas da conta não puderam ser lidas`,
  ],
  [
    /^(\d+) places on the account could not be read$/,
    (n) => `${n} lugares da conta não puderam ser lidos`,
  ],
  [
    /^(\d+) items on the account could not be read$/,
    (n) => `${n} itens da conta não puderam ser lidos`,
  ],
  [/^Last checked at (.+)$/, (time) => `Última verificação às ${time}`],
  [
    /^Last checked on (.+) at (.+)$/,
    (date, time) => `Última verificação em ${date} às ${time}`,
  ],
  [/^Sync warning: (.*?)$/, (n) => `Aviso de sincronização: ${n}`],
  [/^Last synced at (.+)$/, (time) => `Última sincronização às ${time}`],
  [
    /^Last synced on (.+) at (.+)$/,
    (date, time) => `Última sincronização em ${date} às ${time}`,
  ],
  [
    /^Synced on (.+) at (.+)$/,
    (date, time) => `Sincronizado em ${date} às ${time}`,
  ],
  // New code's countdown, and its notice, which ends with a period.
  [/^New code in (\d+)s(\.?)$/, (n, end) => `Novo código em ${n}s${end}`],
  [
    /^Too many codes were requested\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `Foram pedidos códigos demais. Tente de novo em ${n}${unit}.`,
  ],
  [
    /^Too many attempts\. Try again in (\d+)(s| min| h)\.$/,
    (n, unit) => `Pedidos demais. Tente em ${n}${unit}.`,
  ],
  [/^Step (\d+) of (\d+)$/, (a, b) => `Etapa ${a} de ${b}`],
  [/^(\d) of (\d)$/, (a, b) => `${a} de ${b}`],
  [
    /^We sent a code to (.+)\. It is valid for 10 minutes\.$/,
    (email) => `Enviamos um código para ${email}. Ele vale por 10 minutos.`,
  ],
  [/^Climbs \((\d+)\)$/, (n) => `Subidas (${n})`],
  [/^Roundabout, exit (\d+)$/, (n) => `Rotatória, ${n}ª saída`],
  [
    /^Weather sampled at (\d+) of (\d+) stops\.$/,
    (a, b) => `Clima amostrado em ${a} de ${b} paradas.`,
  ],
  [/^Point (\d+)$/, (n) => `Ponto ${n}`],
  [
    /^Move the map to place point (\d+)$/,
    (n) => `Mova o mapa para posicionar o ponto ${n}`,
  ],
  [
    /^(\d+) more samples? here(, none worse)?$/,
    (n, none) =>
      `${n} ${n === '1' ? 'amostra' : 'amostras'} a mais aqui${none ? ', nenhuma pior' : ''}`,
  ],
  [/^(\d+) of (\d+) with alerts$/, (a, b) => `${a} de ${b} com alerta`],
  [
    /^(\d+) points far from the track were not imported\.$/,
    (n) => `${n} pontos longe da trilha não foram importados.`,
  ],
  [
    /^(\d+) points past the 50-point limit were not imported\.$/,
    (n) => `${n} pontos além do limite de 50 pontos não foram importados.`,
  ],
  [
    /^(Route ready\. )?Off the road: (.*?)\.( The route uses the nearest road\.)?$/,
    (ready, p, nearest) =>
      `${ready ? 'Rota pronta. ' : ''}Fora da via: ${p.replace(/point (\d+)/g, 'ponto $1')}.${nearest ? ' A rota usa a via mais próxima.' : ''}`,
  ],
  [
    /^Route imported, without (\d+) points? of the file\. Edits recalculate only the changed sections\.$/,
    (n) =>
      `Rota importada, sem ${n} ${n === '1' ? 'ponto' : 'pontos'} do arquivo. Alterações recalculam só os trechos alterados.`,
  ],

  [/^1 local road section · (.+)$/, (d) => `1 trecho em via local · ${d}`],
  [
    /^This route cannot be followed exactly in (\d+) places:$/,
    (n) => `Esta rota não pode ser seguida exatamente em ${n} trechos:`,
  ],
  [
    /^(\d+) local road sections · (.+)$/,
    (n, d) => `${n} trechos em vias locais · ${d}`,
  ],
  [/^Itinerary \((\d+)\)$/, (n) => `Itinerário (${n})`],

  [/^(\d+) points$/, (n) => `${n} pontos`],
  [/^(\d+) points at this place$/, (n) => `${n} pontos neste lugar`],
  [/^(\d+) points close together$/, (n) => `${n} pontos próximos`],
  [/^See the (\d+) points$/, (n) => `Ver os ${n} pontos`],
  [/^(\d+) crossings here$/, (n) => `${n} travessias aqui`],
  [/^(\d+) instructions$/, (n) => `${n} instruções`],
  [
    /^(\d+) stretch(?:es)?(; grades and surface once loaded)?$/,
    (n, partial) =>
      `${n} ${n === '1' ? 'trecho' : 'trechos'}${partial ? '; inclinações e pavimento depois de carregados' : ''}`,
  ],
  [
    /^(\d+) (sheet|sheets), (\d+) pages$/,
    (n, sheets, pages) =>
      `${n} ${sheets === 'sheet' ? 'folha' : 'folhas'}, ${pages} páginas`,
  ],
  [/^at ([\d.,]+\s(?:km\/h|mph))$/, (speed) => `a ${speed}`],
  [/^Set point (\d+)\.$/, (n) => `Defina o ponto ${n}.`],
  [/^Stop · (.+)$/, (at) => `Parada · ${at}`],
  [/^Select point (\d+)$/, (n) => `Selecionar ponto ${n}`],
  [/^Remove point (\d+)$/, (n) => `Remover ponto ${n}`],
  [/^Move point (\d+)$/, (n) => `Mover ponto ${n}`],
  [/^(\d+)\. (Start|Destination|Via)$/, (n, kind) => `${n}. ${pt[kind]}`],
];
/** A spoken distance in Portuguese: the unit word translated. */
function spokenPt(distance: string): string {
  const words: Record<string, string> = {
    meters: 'metros',
    kilometers: 'quilômetros',
    feet: 'pés',
    miles: 'milhas',
  };
  return distance.replace(/[a-z]+$/, (w) => words[w] ?? w);
}
/**
 * A maneuver instruction to be spoken: translated, with the banner's
 * abbreviations (à dir., à esq.) in full.
 */
function spokenInstruction(instruction: string): string {
  const source = instruction.charAt(0).toUpperCase() + instruction.slice(1);
  return translate(source, 'pt-BR')
    .replace(/\bdir\./g, 'direita')
    .replace(/\besq\./g, 'esquerda');
}
/** The same, mid-sentence: first letter lowercase. */
function lowerPt(instruction: string): string {
  const text = spokenInstruction(instruction);
  return text.charAt(0).toLowerCase() + text.slice(1);
}
export const dictionary: Words = { words: pt, patterns };
