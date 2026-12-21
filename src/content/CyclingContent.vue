<script setup lang="ts">
import { FAQ } from './faq';
import FaqSection from './FaqSection.vue';

/** The text of the guide to planning a cycling route, one article per language. */
</script>

<template>
  <article id="cycling-en" lang="en">
    <h1>How to plan a cycling route</h1>
    <p>
      Nautavo plans a route on real roads and shows what you will meet along it:
      the weather at the time you pass each place, the climbs, the surface and
      the crossings. This guide walks through planning a cycling route with it,
      from the first point to the file on your bike computer. For the file
      itself, see
      <a href="./create-a-gpx-file" data-page-link>how to create a GPX file</a>.
    </p>
    <h2>Plan the route</h2>
    <p>
      Open <a href="./plan" data-page-link>Nautavo</a> and enter the start and
      the destination: an address, a latitude and longitude, or a point on the
      map. Add stops where the ride must pass, drag the route line to make it
      take another road, and drag the points in the list to change their order.
      Round trip brings the route back to the start, and Reverse swaps its
      direction. The route is calculated again after every change.
    </p>
    <h2>Choose the road preferences</h2>
    <p>
      Two options shape the route, and both are on to begin with. Prefer main
      roads favors main roads and flags the local stretches of 500 m or more
      that remain; turned off, the route is no longer steered toward them. Avoid
      unpaved roads leaves out the unpaved roads mapped in OpenStreetMap,
      although the start and the end may still be on one; when avoiding them
      makes the route much longer, a notice says by how much. Both are
      preferences, not guarantees.
    </p>
    <p>
      Nautavo routes on streets and roads, following traffic rules; it does not
      plan along cycle paths or trails. For a route along them, import a GPX
      track drawn elsewhere: Nautavo keeps its shape.
    </p>
    <h2>Set your speed and departure</h2>
    <p>
      Times along the route come from the average speed you set, so the arrival
      and the time you pass each place match your pace. The departure starts as
      the next full or half hour and moves forward on its own; choose a date and
      time to plan a ride on another day, up to 16 days ahead.
    </p>
    <h2>Check the weather at the time you pass</h2>
    <p>
      Weather samples the route at regular distances and shows each place's
      forecast for the hour you reach it: the conditions, the temperature, the
      rain and the wind. The wind is compared with your direction there, so each
      card says headwind, tailwind or crosswind. Cards turn yellow, orange or
      red for risks such as heavy rain, thunderstorms, strong gusts, ice or
      extreme heat. When part of the ride falls in the dark, a notice below the
      trip line says so, and the Daylight coloring shows which stretches.
    </p>
    <h2>Check the elevation and climbs</h2>
    <p>
      Elevation shows the profile of the route and the climbs it finds. The
      Grade coloring, in Layers and analyses, colors the route itself: gray for
      flat stretches under 3%, orange for climbs of 3 to 8%, red for steeper
      ones and blue for descents. A file with recorded elevation uses it
      directly.
    </p>
    <h2>Check the surface and crossings</h2>
    <p>
      The Surface coloring colors the route by road surface, with each surface's
      share in the legend. It comes from OpenStreetMap: where a road has no
      surface mapped, ordinary roads are taken as paved, so a stretch shown as
      paved may still be unpaved. The Crossings coloring shows the bridges,
      tunnels and ferries along the route, and toll booths, gates and border
      controls as icons on the line.
    </p>
    <h2>Take the route with you</h2>
    <ul>
      <li>
        Export the full track as GPX, or a TCX or FIT course with a course point
        at each turn for a bike computer or watch.
      </li>
      <li>
        Print route makes a PDF booklet for A4 paper with the map, the profile,
        turn by turn directions and the weather.
      </li>
      <li>
        Copy link sends the route to someone, and Route image draws it for
        social media.
      </li>
      <li>Save route keeps it on this device under a name.</li>
      <li>
        Navigate follows the route on a phone. It is experimental today: it runs
        in the browser and needs the screen on and the tab open.
      </li>
    </ul>
    <p>
      The <a href="./help" data-page-link>help</a> covers every option, and
      <a href="./compare-route-planners" data-page-link
        >route planners compared</a
      >
      shows how Nautavo fits beside other apps.
    </p>
    <h2>Frequently asked questions</h2>
    <FaqSection :questions="FAQ.cycling.en" />
  </article>
  <article id="cycling-pt" lang="pt-BR" hidden>
    <h1>Como planejar uma rota de ciclismo</h1>
    <p>
      O Nautavo planeja a rota pelas ruas e mostra o que você vai encontrar ao
      longo dela: o clima na hora em que você passa por cada lugar, as subidas,
      o pavimento e as travessias. Este guia mostra como planejar uma rota de
      ciclismo com ele, do primeiro ponto ao arquivo no seu ciclocomputador.
      Para o arquivo em si, veja
      <a href="./create-a-gpx-file" data-page-link>como criar um arquivo GPX</a
      >.
    </p>
    <h2>Planeje a rota</h2>
    <p>
      Abra o <a href="./plan" data-page-link>Nautavo</a> e informe o início e o
      destino: um endereço, uma latitude e longitude, ou um ponto no mapa.
      Acrescente paradas onde o pedal precisa passar, arraste a linha da rota
      para ela pegar outra rua e arraste os pontos na lista para mudar a ordem.
      Ida e volta traz a rota de volta ao início, e Inverter troca o sentido. A
      rota é calculada de novo a cada mudança.
    </p>
    <h2>Escolha as preferências de via</h2>
    <p>
      Duas opções definem a rota, e as duas começam ligadas. Preferir vias
      principais favorece as vias principais e destaca os trechos locais de 500
      m ou mais que sobram; desligada, a rota deixa de ser puxada para elas.
      Evitar vias sem asfalto deixa de fora as vias sem asfalto mapeadas no
      OpenStreetMap, embora o início e o fim ainda possam estar numa delas;
      quando evitá-las deixa a rota muito mais longa, um aviso diz quanto. As
      duas são preferências, não garantias.
    </p>
    <p>
      O Nautavo traça a rota pelas ruas e estradas, seguindo as regras de
      trânsito; ele não planeja por ciclovias nem trilhas. Para uma rota por
      esses caminhos, importe uma trilha GPX traçada em outro lugar: o Nautavo
      mantém o traçado.
    </p>
    <h2>Defina a velocidade e a partida</h2>
    <p>
      Os tempos ao longo da rota vêm da velocidade média que você escolhe, então
      a chegada e a hora em que você passa por cada lugar seguem o seu ritmo. A
      partida começa no próximo horário cheio ou meia hora e avança sozinha;
      escolha uma data e hora para planejar um pedal em outro dia, até 16 dias à
      frente.
    </p>
    <h2>Confira o clima na hora de passagem</h2>
    <p>
      Clima amostra a rota em distâncias regulares e mostra a previsão de cada
      lugar para a hora em que você chega: as condições, a temperatura, a chuva
      e o vento. O vento é comparado com o seu sentido ali, então cada cartão
      diz vento contra, a favor ou lateral. Os cartões ficam amarelos, laranja
      ou vermelhos para riscos como chuva forte, tempestade, rajadas fortes,
      gelo ou calor extremo. Quando parte do pedal cai no escuro, um aviso
      abaixo da linha da viagem diz isso, e a coloração Luz do dia mostra quais
      trechos.
    </p>
    <h2>Confira a elevação e as subidas</h2>
    <p>
      Elevação mostra o perfil da rota e as subidas que ela encontra. A
      coloração Inclinação, em Camadas e análises, colore a própria rota: cinza
      para trechos planos abaixo de 3%, laranja para subidas de 3 a 8%, vermelho
      para as mais íngremes e azul para as descidas. Um arquivo com elevação
      gravada usa essa elevação direto.
    </p>
    <h2>Confira o pavimento e as travessias</h2>
    <p>
      A coloração Pavimento colore a rota pelo tipo de piso, com a parte de cada
      piso na legenda. Ela vem do OpenStreetMap: onde uma via não tem o piso
      mapeado, as vias comuns contam como asfaltadas, então um trecho mostrado
      como asfalto ainda pode ser de terra. A coloração Travessias mostra as
      pontes, túneis e balsas ao longo da rota, e pedágios, portões e fronteiras
      como ícones na linha.
    </p>
    <h2>Leve a rota com você</h2>
    <ul>
      <li>
        Exporte a trilha completa em GPX, ou um percurso TCX ou FIT com um ponto
        em cada curva para ciclocomputador ou relógio.
      </li>
      <li>
        Imprimir rota gera um livreto em PDF para papel A4, com o mapa, o
        perfil, as instruções curva a curva e o clima.
      </li>
      <li>
        Copiar link manda a rota para alguém, e Imagem da rota desenha a rota
        para as redes sociais.
      </li>
      <li>Salvar rota guarda a rota neste aparelho com um nome.</li>
      <li>
        Navegar acompanha a rota no celular. Hoje é experimental: roda no
        navegador e precisa da tela ligada e da aba aberta.
      </li>
    </ul>
    <p>
      A <a href="./help" data-page-link>ajuda</a> explica cada opção, e o
      <a href="./compare-route-planners" data-page-link
        >comparativo de planejadores de rotas</a
      >
      mostra como o Nautavo se compara a outros aplicativos.
    </p>
    <h2>Perguntas frequentes</h2>
    <FaqSection :questions="FAQ.cycling.pt" />
  </article>
</template>
