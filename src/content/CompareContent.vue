<script setup lang="ts">
import { FAQ } from './faq';
import FaqSection from './FaqSection.vue';

/** The text of the comparison of route planners, one article per language. */
</script>

<template>
  <article id="compare-en" lang="en">
    <h1>Route planners compared</h1>
    <p>
      Nautavo, Komoot, Strava, Ride with GPS and Plotaroute all plan routes on a
      map, but each one is built around something different. Nautavo is built
      for planning: it runs in the browser, shows the weather at the time you
      pass each place and gives you the route as GPX, TCX and FIT files or a
      printed booklet. The table compares the five, and the sections below say
      where each one fits. To learn how to use Nautavo, see the
      <a href="./help" data-page-link>help</a>.
    </p>
    <h2>Comparison table</h2>
    <div
      class="compare-table"
      tabindex="0"
      role="region"
      aria-label="Route planners compared"
    >
      <table>
        <thead>
          <tr>
            <th scope="col">Feature</th>
            <th scope="col">Nautavo</th>
            <th scope="col">Komoot</th>
            <th scope="col">Strava</th>
            <th scope="col">Ride with GPS</th>
            <th scope="col">Plotaroute</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Weather along the route</th>
            <td>Forecast at the time you pass each place</td>
            <td>Yes</td>
            <td></td>
            <td>Wind forecasts and alerts</td>
            <td>Forecast for a place</td>
          </tr>
          <tr>
            <th scope="row">File export</th>
            <td>
              Full GPX track, TCX and FIT courses with turns when available
            </td>
            <td>GPX</td>
            <td>GPX, TCX</td>
            <td>GPX, TCX and FIT courses, KML, CSV</td>
            <td>GPX, TCX, KML</td>
          </tr>
          <tr>
            <th scope="row">Printing</th>
            <td>
              PDF booklet with the map and, when available, profile, turns and
              weather
            </td>
            <td></td>
            <td></td>
            <td>PDF maps and cue sheets</td>
            <td>Route guides</td>
          </tr>
          <tr>
            <th scope="row">Where it runs</th>
            <td>Any web browser, nothing to install</td>
            <td>Apps and website</td>
            <td>App and website</td>
            <td>App and website</td>
            <td>Website and mobile app</td>
          </tr>
          <tr>
            <th scope="row">File import</th>
            <td>GPX, FIT, TCX, checked against the roads</td>
            <td>GPX, FIT, TCX</td>
            <td>GPX</td>
            <td>GPX, FIT, TCX, KML, KMZ</td>
            <td>GPX, FIT, TCX, KML</td>
          </tr>
          <tr>
            <th scope="row">Road details</th>
            <td>Surface, bridges, tunnels, ferries and tolls</td>
            <td>Way and surface types</td>
            <td>Paved or dirt preference</td>
            <td>Surface types</td>
            <td>Road surface</td>
          </tr>
          <tr>
            <th scope="row">Elevation profile</th>
            <td>Yes, with climbs</td>
            <td>Yes</td>
            <td></td>
            <td>Yes</td>
            <td>Yes</td>
          </tr>
          <tr>
            <th scope="row">Route planning</th>
            <td>On roads, with Prefer main roads and Avoid unpaved roads</td>
            <td>By sport</td>
            <td>By sport, paved or dirt</td>
            <td>For cycling, by surface</td>
            <td>Walking, running and cycling</td>
          </tr>
          <tr>
            <th scope="row">Open source</th>
            <td>Yes, MIT license</td>
            <td></td>
            <td></td>
            <td></td>
            <td></td>
          </tr>
          <tr>
            <th scope="row">Voice navigation</th>
            <td>Experimental, in the browser</td>
            <td>Yes</td>
            <td>Runs, walks and hikes</td>
            <td>Yes</td>
            <td>Yes, in beta</td>
          </tr>
          <tr>
            <th scope="row">Offline maps</th>
            <td>No</td>
            <td>Yes</td>
            <td>Offline routes</td>
            <td>Yes</td>
            <td></td>
          </tr>
          <tr>
            <th scope="row">Community</th>
            <td>No</td>
            <td>Highlights</td>
            <td>Segments, community routes</td>
            <td>Clubs, route library</td>
            <td>Clubs, forums, public routes</td>
          </tr>
        </tbody>
      </table>
    </div>
    <h2>Where Nautavo stands out</h2>
    <ul>
      <li>
        Weather at the time you pass each place, from your departure and the
        average speed you set.
      </li>
      <li>
        The full track as GPX, plus TCX and FIT courses with a course point at
        each turn.
      </li>
      <li>
        A printed PDF booklet with the map, the profile, turn by turn directions
        and the weather.
      </li>
      <li>
        Nothing to install: it runs in the browser on any phone or computer.
      </li>
      <li>
        GPX, FIT and TCX import, with the imported track checked against the
        roads.
      </li>
      <li>
        The road surface, and the bridges, tunnels, ferries, tolls and border
        controls on the route.
      </li>
      <li>
        Recorded activities replayed with their speed, heart rate, cadence and
        power.
      </li>
      <li>
        Routes shared by link, and open source code under the MIT license.
      </li>
    </ul>
    <p>
      It has no offline maps or community, and its navigation is experimental.
      See
      <a href="./komoot-alternative" data-page-link
        >Nautavo and Komoot side by side</a
      >.
    </p>
    <h2>Komoot</h2>
    <p>
      An outdoor app for iOS and Android, with a website for planning. It plans
      by sport, shows way and surface types, the elevation profile and the
      weather along the route, and gives voice navigation with offline maps. Its
      community shares Highlights. It imports GPX, FIT and TCX and exports GPX,
      as the route line only.
    </p>
    <h2>Strava</h2>
    <p>
      A training and social platform with a route builder on the website and in
      the app. The builder plans by sport, follows popular or direct ways,
      prefers paved or dirt surfaces and shows the heatmap and segments. It
      creates routes from GPX files and exports GPX and TCX. Turn-by-turn audio
      navigation covers runs, walks and hikes, and routes can be saved for
      offline use.
    </p>
    <h2>Ride with GPS and Plotaroute</h2>
    <p>
      Ride with GPS is built for cycling. Its planner shows surface types and
      the elevation profile, generates cue sheets, prints PDF maps and exports
      TCX and FIT courses. Its app has voice navigation and offline maps, and
      Route Conditions shows wind forecasts and weather alerts for a route.
      Clubs share a route library.
    </p>
    <p>
      Plotaroute is a website for walking, running and cycling routes, with many
      editing tools, road surface, elevation statistics and printed route
      guides. Its mobile app follows a route with voice navigation in beta, and
      its clubs and forums share public routes.
    </p>
    <h2>How to choose</h2>
    <ul>
      <li>
        To plan in the browser, see the weather, elevation, surface and
        crossings along the route and take it as a file, a printout or a link:
        Nautavo.
      </li>
      <li>
        To navigate with voice and offline maps on your phone: Komoot or Ride
        with GPS.
      </li>
      <li>To train and follow a social feed: Strava.</li>
      <li>For many route editing tools on a website: Plotaroute.</li>
    </ul>
    <h2>How we compared</h2>
    <p>
      Each feature was checked on the service's official website and help pages
      in December 2026. Features change, so check the service itself before you
      choose. This comparison is written by Nautavo.
    </p>
    <h2>Frequently asked questions</h2>
    <FaqSection :questions="FAQ.compare.en" />
  </article>
  <article id="compare-pt" lang="pt-BR" hidden>
    <h1>Comparativo de planejadores de rotas</h1>
    <p>
      Nautavo, Komoot, Strava, Ride with GPS e Plotaroute criam rotas num mapa,
      mas cada um foi feito em torno de uma coisa diferente. O Nautavo foi feito
      para planejar: roda no navegador, mostra o clima na hora em que você passa
      por cada lugar e entrega a rota em arquivos GPX, TCX e FIT ou num livreto
      impresso. A tabela compara os cinco, e as seções abaixo dizem para que
      cada um serve melhor. Para aprender a usar o Nautavo, veja a
      <a href="./help" data-page-link>ajuda</a>.
    </p>
    <h2>Tabela comparativa</h2>
    <div
      class="compare-table"
      tabindex="0"
      role="region"
      aria-label="Planejadores de rotas comparados"
    >
      <table>
        <thead>
          <tr>
            <th scope="col">Recurso</th>
            <th scope="col">Nautavo</th>
            <th scope="col">Komoot</th>
            <th scope="col">Strava</th>
            <th scope="col">Ride with GPS</th>
            <th scope="col">Plotaroute</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Clima ao longo da rota</th>
            <td>Previsão na hora em que você passa por cada lugar</td>
            <td>Sim</td>
            <td></td>
            <td>Previsão de vento e alertas</td>
            <td>Previsão de um lugar</td>
          </tr>
          <tr>
            <th scope="row">Exportar arquivos</th>
            <td>
              Trilha completa em GPX, percursos TCX e FIT com as curvas, quando
              disponíveis
            </td>
            <td>GPX</td>
            <td>GPX, TCX</td>
            <td>GPX, percursos TCX e FIT, KML, CSV</td>
            <td>GPX, TCX, KML</td>
          </tr>
          <tr>
            <th scope="row">Impressão</th>
            <td>
              Livreto em PDF com o mapa e, quando disponíveis, perfil, curvas e
              clima
            </td>
            <td></td>
            <td></td>
            <td>Mapas e folhas de instruções em PDF</td>
            <td>Guias da rota</td>
          </tr>
          <tr>
            <th scope="row">Onde funciona</th>
            <td>Qualquer navegador, sem instalar nada</td>
            <td>Aplicativos e site</td>
            <td>Aplicativo e site</td>
            <td>Aplicativo e site</td>
            <td>Site e aplicativo</td>
          </tr>
          <tr>
            <th scope="row">Importar arquivos</th>
            <td>GPX, FIT, TCX, conferidos com as ruas</td>
            <td>GPX, FIT, TCX</td>
            <td>GPX</td>
            <td>GPX, FIT, TCX, KML, KMZ</td>
            <td>GPX, FIT, TCX, KML</td>
          </tr>
          <tr>
            <th scope="row">Detalhes da via</th>
            <td>Pavimento, pontes, túneis, balsas e pedágios</td>
            <td>Tipos de via e de piso</td>
            <td>Preferência por asfalto ou terra</td>
            <td>Tipos de pavimento</td>
            <td>Pavimento</td>
          </tr>
          <tr>
            <th scope="row">Perfil de elevação</th>
            <td>Sim, com as subidas</td>
            <td>Sim</td>
            <td></td>
            <td>Sim</td>
            <td>Sim</td>
          </tr>
          <tr>
            <th scope="row">Planejamento</th>
            <td>
              Pelas ruas, com Preferir vias principais e Evitar vias sem asfalto
            </td>
            <td>Por modalidade</td>
            <td>Por modalidade, asfalto ou terra</td>
            <td>Para ciclismo, por pavimento</td>
            <td>Caminhada, corrida e ciclismo</td>
          </tr>
          <tr>
            <th scope="row">Código aberto</th>
            <td>Sim, licença MIT</td>
            <td></td>
            <td></td>
            <td></td>
            <td></td>
          </tr>
          <tr>
            <th scope="row">Navegação por voz</th>
            <td>Experimental, no navegador</td>
            <td>Sim</td>
            <td>Corrida, caminhada e trilha</td>
            <td>Sim</td>
            <td>Sim, em teste</td>
          </tr>
          <tr>
            <th scope="row">Mapas offline</th>
            <td>Não</td>
            <td>Sim</td>
            <td>Rotas offline</td>
            <td>Sim</td>
            <td></td>
          </tr>
          <tr>
            <th scope="row">Comunidade</th>
            <td>Não</td>
            <td>Destaques</td>
            <td>Segmentos, rotas da comunidade</td>
            <td>Clubes, biblioteca de rotas</td>
            <td>Clubes, fóruns, rotas públicas</td>
          </tr>
        </tbody>
      </table>
    </div>
    <h2>Onde o Nautavo se destaca</h2>
    <ul>
      <li>
        O clima na hora em que você passa por cada lugar, a partir da partida e
        da velocidade média que você escolhe.
      </li>
      <li>
        A trilha completa em GPX, além de percursos TCX e FIT com um ponto em
        cada curva.
      </li>
      <li>
        Um livreto impresso em PDF com o mapa, o perfil, as instruções curva a
        curva e o clima.
      </li>
      <li>
        Nada para instalar: roda no navegador de qualquer celular ou computador.
      </li>
      <li>
        Importação de GPX, FIT e TCX, com a trilha importada conferida com as
        ruas.
      </li>
      <li>
        O pavimento e as pontes, túneis, balsas, pedágios e fronteiras da rota.
      </li>
      <li>
        Atividades gravadas revistas com velocidade, frequência cardíaca,
        cadência e potência.
      </li>
      <li>Rotas compartilhadas por link, e código aberto sob a licença MIT.</li>
    </ul>
    <p>
      Ele não tem mapas offline nem comunidade, e a navegação é experimental.
      Veja
      <a href="./komoot-alternative" data-page-link
        >Nautavo e Komoot lado a lado</a
      >.
    </p>
    <h2>Komoot</h2>
    <p>
      Um aplicativo de atividades ao ar livre para iOS e Android, com site para
      planejar. Ele planeja por modalidade, mostra os tipos de via e de piso, o
      perfil de elevação e o clima ao longo da rota, e tem navegação por voz com
      mapas offline. A comunidade compartilha Destaques. Importa GPX, FIT e TCX
      e exporta GPX, só com o traçado.
    </p>
    <h2>Strava</h2>
    <p>
      Uma plataforma de treinos e rede social, com criador de rotas no site e no
      aplicativo. Ele planeja por modalidade, segue caminhos populares ou
      diretos, prefere asfalto ou terra e mostra o mapa de calor e os segmentos.
      Cria rotas a partir de arquivos GPX e exporta GPX e TCX. A navegação por
      áudio curva a curva atende corrida, caminhada e trilha, e as rotas podem
      ser salvas para uso offline.
    </p>
    <h2>Ride with GPS e Plotaroute</h2>
    <p>
      O Ride with GPS foi feito para ciclismo. O planejador mostra os tipos de
      pavimento e o perfil de elevação, gera folhas de instruções, imprime mapas
      em PDF e exporta percursos TCX e FIT. O aplicativo tem navegação por voz e
      mapas offline, e Route Conditions mostra previsão de vento e alertas de
      tempo para uma rota. Os clubes compartilham uma biblioteca de rotas.
    </p>
    <p>
      O Plotaroute é um site de rotas de caminhada, corrida e ciclismo, com
      muitas ferramentas de edição, pavimento, estatísticas de elevação e guias
      impressos da rota. O aplicativo para celular acompanha a rota com
      navegação por voz em teste, e os clubes e fóruns compartilham rotas
      públicas.
    </p>
    <h2>Como escolher</h2>
    <ul>
      <li>
        Para planejar no navegador, ver clima, elevação, pavimento e travessias
        ao longo da rota e levá-la como arquivo, impressão ou link: Nautavo.
      </li>
      <li>
        Para navegar com voz e mapas offline no celular: Komoot ou Ride with
        GPS.
      </li>
      <li>Para treinar e acompanhar uma rede social: Strava.</li>
      <li>Para muitas ferramentas de edição num site: Plotaroute.</li>
    </ul>
    <h2>Como comparamos</h2>
    <p>
      Cada recurso foi conferido no site oficial e nas páginas de ajuda de cada
      serviço em dezembro de 2026. Os recursos mudam, então confira no próprio
      serviço antes de escolher. Este comparativo foi escrito pelo Nautavo.
    </p>
    <h2>Perguntas frequentes</h2>
    <FaqSection :questions="FAQ.compare.pt" />
  </article>
</template>
