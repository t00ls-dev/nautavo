<script setup lang="ts">
import { FAQ } from './faq';
import FaqSection from './FaqSection.vue';

/** The text of the guide to creating a GPX file, one article per language. */
</script>

<template>
  <article id="gpx-en" lang="en">
    <h1>How to create a GPX file</h1>
    <p>
      A GPX file holds a route as a track and a list of named points, and almost
      every GPS device, watch and navigation app can open one. This guide shows
      how to create a GPX file in Nautavo from a route you plan on the map, and
      how to use it afterwards.
    </p>
    <h2>What a GPX file is</h2>
    <p>
      GPX (GPS Exchange Format) is an open text format. A route file carries a
      track, the line to follow, made of many points with their latitude and
      longitude, and waypoints, the named places along the way. It can also
      carry the elevation of each point. Because the format is open, a GPX file
      made in one app opens in another.
    </p>
    <h2>Create a GPX file in Nautavo</h2>
    <ol>
      <li>
        Open <a href="./plan" data-page-link>Nautavo</a> and enter the start and
        the destination: an address, a latitude and longitude, or a point you
        choose on the map.
      </li>
      <li>
        Add stops where the route must pass. To make the route take another
        road, drag its line; to change the order of the points, drag them in the
        list.
      </li>
      <li>
        Check the route on the map and in the summary: the distance, the time at
        your average speed and the roads it uses.
      </li>
      <li>
        Choose Export, pick GPX under Route file and download the file. On a
        phone, the share sheet can send it straight to another app.
      </li>
    </ol>
    <p>
      The route is calculated again after every change, so the file always
      matches what the map shows.
    </p>
    <h2>What goes in the file</h2>
    <ul>
      <li>
        The complete track of the route, with every point of the road geometry.
      </li>
      <li>Your stops, as named waypoints.</li>
      <li>
        Separate segments where the route has them, such as an imported track
        recorded in parts.
      </li>
      <li>
        The elevation the page already has: recorded in an imported file, or the
        profile loaded when you open Elevation. Open Elevation before you
        download to include it.
      </li>
      <li>
        The route name, which names the file and the track; without one, the
        start and the destination do.
      </li>
    </ul>
    <h2>Turn another file into GPX</h2>
    <p>
      Nautavo also imports GPX, FIT and TCX files, so it can turn a FIT or TCX
      file into GPX. Choose Import and pick the file. A course or a route opens
      in the planner; an activity with recorded times opens on its own page,
      where Use as route brings it to the planner. Then export it as GPX.
      Recorded times, heart rate and other sensor data stay out of the exported
      file.
    </p>
    <h2>Use the file on a device or in another app</h2>
    <p>
      Copy the file to the GPS device, or open it in the app you navigate with.
      Open source apps such as OsmAnd and Organic Maps import GPX files and work
      offline with maps you download. Nautavo itself has no offline mode today:
      it runs in the browser and needs a connection. For a GPS device or watch
      that announces turns, export a TCX or FIT course instead: the same track
      with a course point at each turn and at each route point. Choose FIT for a
      device that opens only FIT courses.
    </p>
    <p>
      To keep the route in Nautavo, choose Save route; to send it to someone,
      copy its link. The
      <a href="./help" data-page-link>help</a> covers every option,
      <a href="./plan-a-cycling-route" data-page-link
        >how to plan a cycling route</a
      >
      covers the weather, climbs and surface along a route, and
      <a href="./komoot-alternative" data-page-link>Nautavo and Komoot</a>
      shows how to bring routes from Komoot.
    </p>
    <h2>Frequently asked questions</h2>
    <FaqSection :questions="FAQ.gpx.en" />
  </article>
  <article id="gpx-pt" lang="pt-BR" hidden>
    <h1>Como criar um arquivo GPX</h1>
    <p>
      Um arquivo GPX guarda uma rota como uma trilha e uma lista de pontos com
      nome, e quase todo aparelho GPS, relógio e aplicativo de navegação abre
      esse arquivo. Este guia mostra como criar um arquivo GPX no Nautavo a
      partir de uma rota planejada no mapa, e como usar o arquivo depois.
    </p>
    <h2>O que é um arquivo GPX</h2>
    <p>
      GPX (GPS Exchange Format) é um formato de texto aberto. Um arquivo de rota
      traz uma trilha, a linha a seguir, feita de muitos pontos com latitude e
      longitude, e pontos de passagem, os lugares com nome ao longo do caminho.
      Ele também pode trazer a elevação de cada ponto. Como o formato é aberto,
      um GPX feito num aplicativo abre em outro.
    </p>
    <h2>Criar um arquivo GPX no Nautavo</h2>
    <ol>
      <li>
        Abra o <a href="./plan" data-page-link>Nautavo</a> e informe o início e
        o destino: um endereço, uma latitude e longitude, ou um ponto escolhido
        no mapa.
      </li>
      <li>
        Acrescente paradas onde a rota precisa passar. Para a rota pegar outra
        rua, arraste a linha; para mudar a ordem dos pontos, arraste-os na
        lista.
      </li>
      <li>
        Confira a rota no mapa e no resumo: a distância, o tempo na sua
        velocidade média e as vias que ela usa.
      </li>
      <li>
        Escolha Exportar, marque GPX em Arquivo da rota e baixe o arquivo. No
        celular, a folha de compartilhamento pode mandar o arquivo direto para
        outro aplicativo.
      </li>
    </ol>
    <p>
      A rota é calculada de novo a cada mudança, então o arquivo sempre
      corresponde ao que o mapa mostra.
    </p>
    <h2>O que vai no arquivo</h2>
    <ul>
      <li>
        A trilha completa da rota, com todos os pontos do traçado das vias.
      </li>
      <li>As suas paradas, como pontos de passagem com nome.</li>
      <li>
        Segmentos separados quando a rota tem, como uma trilha importada gravada
        em partes.
      </li>
      <li>
        A elevação que a página já tem: a gravada num arquivo importado, ou o
        perfil carregado quando você abre Elevação. Abra Elevação antes de
        baixar para incluí-la.
      </li>
      <li>
        O nome da rota, que dá nome ao arquivo e à trilha; sem ele, valem o
        início e o destino.
      </li>
    </ul>
    <h2>Transformar outro arquivo em GPX</h2>
    <p>
      O Nautavo também importa arquivos GPX, FIT e TCX, então ele transforma um
      arquivo FIT ou TCX em GPX. Escolha Importar e selecione o arquivo. Um
      percurso ou uma rota abre no planejador; uma atividade com tempos gravados
      abre numa página própria, onde Usar como rota a leva ao planejador. Depois
      exporte em GPX. Os tempos gravados, a frequência cardíaca e outros dados
      de sensor ficam fora do arquivo exportado.
    </p>
    <h2>Usar o arquivo num aparelho ou em outro aplicativo</h2>
    <p>
      Copie o arquivo para o aparelho GPS, ou abra no aplicativo com que você
      navega. Aplicativos de código aberto como OsmAnd e Organic Maps importam
      arquivos GPX e funcionam sem internet com os mapas que você baixa. O
      Nautavo em si não tem modo offline hoje: roda no navegador e precisa de
      internet. Para um aparelho GPS ou relógio que anuncia as curvas, exporte
      um percurso TCX ou FIT: a mesma trilha com um ponto em cada curva e em
      cada ponto da rota. Escolha FIT para um aparelho que só abre percursos
      FIT.
    </p>
    <p>
      Para guardar a rota no Nautavo, escolha Salvar rota; para mandar a alguém,
      copie o link. A
      <a href="./help" data-page-link>ajuda</a> explica cada opção,
      <a href="./plan-a-cycling-route" data-page-link
        >como planejar uma rota de ciclismo</a
      >
      mostra o clima, as subidas e o pavimento ao longo da rota, e
      <a href="./komoot-alternative" data-page-link>Nautavo e Komoot</a>
      mostra como trazer rotas do Komoot.
    </p>
    <h2>Perguntas frequentes</h2>
    <FaqSection :questions="FAQ.gpx.pt" />
  </article>
</template>
