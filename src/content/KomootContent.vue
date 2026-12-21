<script setup lang="ts">
import { FAQ } from './faq';
import FaqSection from './FaqSection.vue';

/** The text of the comparison with Komoot, one article per language. */
</script>

<template>
  <article id="komoot-en" lang="en">
    <h1>Nautavo, a Komoot alternative for route planning</h1>
    <p>
      Nautavo plans routes in the browser and shows what lies along them: the
      weather at the time you pass each place, the elevation, the surface and
      the crossings. Komoot is an outdoor app built around navigation and its
      community. This page compares them side by side, says where each one is
      better and shows how to bring your routes from Komoot to Nautavo. Komoot's
      features were checked on its official website and help pages in December
      2026.
    </p>
    <h2>Nautavo and Komoot in short</h2>
    <p>
      Nautavo is a route planner that runs in any web browser, on a phone or a
      computer, with nothing to install. You build and edit a route, check the
      weather, elevation, surface and crossings along it, and take it with you
      as a GPX, TCX or FIT file, a printed booklet or a link. Komoot is an
      outdoor app for iOS and Android with a website, route planning by sport,
      offline maps, voice navigation and a community that shares Highlights.
    </p>
    <h2>Side by side</h2>
    <div
      class="compare-table"
      tabindex="0"
      role="region"
      aria-label="Nautavo and Komoot compared"
    >
      <table>
        <thead>
          <tr>
            <th scope="col">Feature</th>
            <th scope="col">Nautavo</th>
            <th scope="col">Komoot</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Weather along the route</th>
            <td>Forecast at the time you pass each place</td>
            <td>Yes</td>
          </tr>
          <tr>
            <th scope="row">File export</th>
            <td>
              Full GPX track, plus TCX and FIT courses with turns when available
            </td>
            <td>GPX, the route line only</td>
          </tr>
          <tr>
            <th scope="row">Printing</th>
            <td>
              PDF booklet with the map and, when available, profile, turns and
              weather
            </td>
            <td></td>
          </tr>
          <tr>
            <th scope="row">Where it runs</th>
            <td>Any web browser, on a phone or a computer</td>
            <td>iOS and Android apps, and a website</td>
          </tr>
          <tr>
            <th scope="row">File import</th>
            <td>GPX, FIT and TCX, checked against the roads</td>
            <td>GPX, FIT and TCX</td>
          </tr>
          <tr>
            <th scope="row">Road details</th>
            <td>
              Surface from Open<wbr />Street<wbr />Map, bridges, tunnels,
              ferries and tolls
            </td>
            <td>Way and surface types</td>
          </tr>
          <tr>
            <th scope="row">Elevation profile</th>
            <td>Yes, with climbs</td>
            <td>Yes</td>
          </tr>
          <tr>
            <th scope="row">Route planning</th>
            <td>On roads, with Prefer main roads and Avoid unpaved roads</td>
            <td>On roads and paths, by sport</td>
          </tr>
          <tr>
            <th scope="row">Open source</th>
            <td>Yes, MIT license</td>
            <td></td>
          </tr>
          <tr>
            <th scope="row">Voice navigation</th>
            <td>Experimental, in the browser with the screen on</td>
            <td>Yes, in the app</td>
          </tr>
          <tr>
            <th scope="row">Offline maps</th>
            <td>No</td>
            <td>Yes</td>
          </tr>
          <tr>
            <th scope="row">Community</th>
            <td>No</td>
            <td>Yes, Highlights</td>
          </tr>
        </tbody>
      </table>
    </div>
    <h2>Where Nautavo is better</h2>
    <ul>
      <li>
        Weather when you get there. Nautavo shows the forecast at the time you
        pass each place, from your departure and the average speed you set.
      </li>
      <li>
        Files for your device. It exports the full track as GPX, plus TCX and
        FIT courses with a course point at each turn.
      </li>
      <li>
        Printing. Print route makes a PDF booklet for A4 paper with the map, the
        profile, turn by turn directions and the weather.
      </li>
      <li>
        Nothing to install. It opens in the browser on any phone or computer.
      </li>
      <li>
        Files in. It imports GPX, FIT and TCX, and checks an imported track
        against the roads.
      </li>
      <li>
        Surface and crossings. It colors the route by road surface and shows its
        bridges, tunnels, ferries, tolls and border controls.
      </li>
      <li>
        Recorded activities. A recording opens on its own page, where you can
        replay it with its speed, heart rate, cadence and power.
      </li>
      <li>
        Sharing. A link opens the same route points, and Route image draws the
        route for social media; an imported track is shared as its file.
      </li>
      <li>
        Open source. The code is open source under the MIT license. Saved routes
        and favorite places stay on your device, or sync with the optional
        account;
        <a href="./privacy" data-page-link
          >visits are counted without cookies and without identifying you</a
        >.
      </li>
    </ul>
    <h2>Where Komoot is better</h2>
    <ul>
      <li>
        Voice navigation. The Komoot app gives turn-by-turn voice directions and
        finds a new way when you leave the route. Navigation in Nautavo is
        experimental and runs in the browser, which stops tracking when the
        screen turns off.
      </li>
      <li>
        Mobile app and offline maps. Komoot keeps working without signal once
        its maps are downloaded. Nautavo needs a connection to open.
      </li>
      <li>
        Planning by sport. Komoot plans differently for road cycling, mountain
        biking or hiking. Nautavo plans on roads, with directions that follow
        traffic rules.
      </li>
      <li>
        Community. Komoot users share Highlights, photos and tips about places.
        Nautavo has no social features.
      </li>
    </ul>
    <h2>How to move from Komoot to Nautavo</h2>
    <ol>
      <li>
        In Komoot, open a saved route and choose Download GPX file. Komoot
        exports one route at a time.
      </li>
      <li>
        In Nautavo, choose Import and pick the file. GPX, FIT and TCX files all
        work.
      </li>
      <li>
        Nautavo checks the track against the roads once. Stretches it can match
        follow the road, and the rest stays as recorded.
      </li>
      <li>
        To keep the route, choose Save route and give it a name. To take it to a
        device, use Export.
      </li>
    </ol>
    <p>
      The imported track keeps its shape. Turn directions for it are loaded when
      you open the Itinerary or export a course with turns. See the
      <a href="./help" data-page-link>help</a> for every step.
    </p>
    <h2>Frequently asked questions</h2>
    <FaqSection :questions="FAQ.komoot.en" />
    <p class="compare-links">
      See also:
      <a href="./compare-route-planners" data-page-link
        >route planners compared</a
      >.
    </p>
  </article>
  <article id="komoot-pt" lang="pt-BR" hidden>
    <h1>Nautavo, uma alternativa ao Komoot para planejar rotas</h1>
    <p>
      O Nautavo planeja rotas no navegador e mostra o que há ao longo delas: o
      clima na hora em que você passa por cada lugar, a elevação, o pavimento e
      as travessias. O Komoot é um aplicativo de atividades ao ar livre feito em
      torno da navegação e da comunidade. Esta página compara os dois lado a
      lado, diz onde cada um é melhor e mostra como levar suas rotas do Komoot
      para o Nautavo. Os recursos do Komoot foram conferidos no site oficial e
      nas páginas de ajuda dele em dezembro de 2026.
    </p>
    <h2>Nautavo e Komoot em resumo</h2>
    <p>
      O Nautavo é um planejador de rotas que roda em qualquer navegador, no
      celular ou no computador, sem instalar nada. Você cria e edita a rota,
      confere o clima, a elevação, o pavimento e as travessias ao longo dela e
      leva a rota como arquivo GPX, TCX ou FIT, livreto impresso ou link. O
      Komoot é um aplicativo de atividades ao ar livre para iOS e Android, com
      site, planejamento por modalidade, mapas offline, navegação por voz e uma
      comunidade que compartilha Destaques.
    </p>
    <h2>Lado a lado</h2>
    <div
      class="compare-table"
      tabindex="0"
      role="region"
      aria-label="Nautavo e Komoot comparados"
    >
      <table>
        <thead>
          <tr>
            <th scope="col">Recurso</th>
            <th scope="col">Nautavo</th>
            <th scope="col">Komoot</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Clima ao longo da rota</th>
            <td>Previsão na hora em que você passa por cada lugar</td>
            <td>Sim</td>
          </tr>
          <tr>
            <th scope="row">Exportar arquivos</th>
            <td>
              Trilha completa em GPX, e percursos TCX e FIT com as curvas,
              quando disponíveis
            </td>
            <td>GPX, só o traçado</td>
          </tr>
          <tr>
            <th scope="row">Impressão</th>
            <td>
              Livreto em PDF com o mapa e, quando disponíveis, perfil, curvas e
              clima
            </td>
            <td></td>
          </tr>
          <tr>
            <th scope="row">Onde funciona</th>
            <td>Qualquer navegador, no celular ou no computador</td>
            <td>Aplicativos para iOS e Android, e site</td>
          </tr>
          <tr>
            <th scope="row">Importar arquivos</th>
            <td>GPX, FIT e TCX, conferidos com as ruas</td>
            <td>GPX, FIT e TCX</td>
          </tr>
          <tr>
            <th scope="row">Detalhes da via</th>
            <td>
              Pavimento pelo Open<wbr />Street<wbr />Map, pontes, túneis, balsas
              e pedágios
            </td>
            <td>Tipos de via e de piso</td>
          </tr>
          <tr>
            <th scope="row">Perfil de elevação</th>
            <td>Sim, com as subidas</td>
            <td>Sim</td>
          </tr>
          <tr>
            <th scope="row">Planejamento</th>
            <td>
              Pelas ruas, com Preferir vias principais e Evitar vias sem asfalto
            </td>
            <td>Por ruas e trilhas, por modalidade</td>
          </tr>
          <tr>
            <th scope="row">Código aberto</th>
            <td>Sim, licença MIT</td>
            <td></td>
          </tr>
          <tr>
            <th scope="row">Navegação por voz</th>
            <td>Experimental, no navegador com a tela ligada</td>
            <td>Sim, no aplicativo</td>
          </tr>
          <tr>
            <th scope="row">Mapas offline</th>
            <td>Não</td>
            <td>Sim</td>
          </tr>
          <tr>
            <th scope="row">Comunidade</th>
            <td>Não</td>
            <td>Sim, Destaques</td>
          </tr>
        </tbody>
      </table>
    </div>
    <h2>Onde o Nautavo é melhor</h2>
    <ul>
      <li>
        O clima quando você chega. O Nautavo mostra a previsão na hora em que
        você passa por cada lugar, a partir da partida e da velocidade média que
        você escolhe.
      </li>
      <li>
        Arquivos para o seu aparelho. Exporta a trilha completa em GPX, além de
        percursos TCX e FIT com um ponto em cada curva.
      </li>
      <li>
        Impressão. Imprimir rota gera um livreto em PDF para papel A4, com o
        mapa, o perfil, as instruções curva a curva e o clima.
      </li>
      <li>
        Nada para instalar. Ele abre no navegador de qualquer celular ou
        computador.
      </li>
      <li>
        Arquivos de entrada. Importa GPX, FIT e TCX e confere a trilha importada
        com as ruas.
      </li>
      <li>
        Pavimento e travessias. Colore a rota pelo pavimento e mostra as pontes,
        túneis, balsas, pedágios e fronteiras dela.
      </li>
      <li>
        Atividades gravadas. Uma gravação abre numa página própria, onde você
        pode revê-la com velocidade, frequência cardíaca, cadência e potência.
      </li>
      <li>
        Compartilhamento. Um link abre os mesmos pontos da rota, e Imagem da
        rota desenha a rota para as redes sociais; uma trilha importada é
        compartilhada pelo arquivo.
      </li>
      <li>
        Código aberto. O código é aberto, sob a licença MIT. As rotas salvas e
        os lugares favoritos ficam no aparelho, ou sincronizam com a conta
        opcional;
        <a href="./privacy" data-page-link
          >as visitas são contadas sem cookies e sem identificar você</a
        >.
      </li>
    </ul>
    <h2>Onde o Komoot é melhor</h2>
    <ul>
      <li>
        Navegação por voz. O aplicativo do Komoot dá instruções por voz curva a
        curva e acha outro caminho quando você sai da rota. A navegação do
        Nautavo é experimental e roda no navegador, que para de acompanhar a
        posição quando a tela apaga.
      </li>
      <li>
        Aplicativo e mapas offline. O Komoot continua funcionando sem sinal
        depois que os mapas são baixados. O Nautavo precisa de conexão para
        abrir.
      </li>
      <li>
        Planejamento por modalidade. O Komoot planeja de um jeito para ciclismo
        de estrada, outro para mountain bike e outro para caminhada. O Nautavo
        planeja pelas ruas, com instruções que seguem as regras de trânsito.
      </li>
      <li>
        Comunidade. Quem usa o Komoot compartilha Destaques, fotos e dicas sobre
        lugares. O Nautavo não tem recursos sociais.
      </li>
    </ul>
    <h2>Como mudar do Komoot para o Nautavo</h2>
    <ol>
      <li>
        No Komoot, abra uma rota salva e escolha baixar o arquivo GPX. O Komoot
        exporta uma rota por vez.
      </li>
      <li>
        No Nautavo, escolha Importar e selecione o arquivo. Arquivos GPX, FIT e
        TCX funcionam.
      </li>
      <li>
        O Nautavo confere a trilha com as ruas uma vez. Os trechos que ele
        reconhece seguem a rua, e o resto fica como foi gravado.
      </li>
      <li>
        Para guardar a rota, escolha Salvar rota e dê um nome a ela. Para
        levá-la a um aparelho, use Exportar.
      </li>
    </ol>
    <p>
      A trilha importada mantém o traçado. As instruções de curva são carregadas
      quando você abre o Itinerário ou exporta um percurso com as curvas. Veja a
      <a href="./help" data-page-link>ajuda</a> para cada passo.
    </p>
    <h2>Perguntas frequentes</h2>
    <FaqSection :questions="FAQ.komoot.pt" />
    <p class="compare-links">
      Veja também o
      <a href="./compare-route-planners" data-page-link
        >comparativo de planejadores de rotas</a
      >.
    </p>
  </article>
</template>
