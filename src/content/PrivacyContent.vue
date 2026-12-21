<script setup lang="ts">
/** The text of the privacy page, one article per language. */
</script>

<template>
  <article id="privacy-en" lang="en">
    <h1>Privacy</h1>
    <p>
      Nautavo is a route planner that runs in your browser. An account is
      optional. This page says what stays on your device, what the optional
      account keeps, what the app sends to the services it needs to work, and
      what the count of visits sees.
    </p>
    <h2>What stays on your device</h2>
    <ul>
      <li>
        The routes and favorite places you save by name, in this browser's
        storage. Save backup, in Settings, copies them to a file.
      </li>
      <li>
        Your preferences, such as language, units and average speed, and the map
        view you last left.
      </li>
      <li>
        While you navigate, this tab keeps the route and the distance travelled,
        never your position, until navigation ends.
      </li>
      <li>
        The times, heart rate and other sensor values of a recorded activity,
        only while the page is open.
      </li>
    </ul>
    <p>
      Without an account, Nautavo keeps none of your saved routes on a server;
      the route and search requests that go through its server stay only in
      Cloudflare's cache for a few hours or days, as listed below, with nothing
      about who asked. Its own server tells the app the approximate region of
      your connection, to open the map near you, and keeps no record of it; Open
      near me in Settings turns this off. A route link carries the route's
      points, so whoever receives the link sees them.
    </p>
    <h2 id="account-en">The optional account</h2>
    <p>
      Signing in, in My account, keeps your saved routes and favorite places on
      Nautavo's server, to sync them between your devices. The account is for
      people 18 or older, and it has no password: you sign in with a code sent
      to your email.
    </p>
    <ul>
      <li>
        What the account keeps: your email address, when the account was made,
        your saved routes and favorite places as your devices send them, and,
        for a route or place you deleted, a mark with its date so your other
        devices delete it too.
      </li>
      <li>
        Where: in a Cloudflare D1 database, run by Nautavo's server on
        Cloudflare. The routes are not end-to-end encrypted: the server stores
        them as your device sends them and could read them.
      </li>
      <li>
        Signing in: a code lasts 10 minutes. A session lasts 30 days and is kept
        in a cookie of this site, sent only to its account addresses; it is
        needed for the account to work and tracks nothing. The session does not
        keep your IP address or browser.
      </li>
      <li>
        The code email: Resend sends it, from the United States, under its data
        processing terms; it receives your address and the code. The email has
        no tracking; its picture of Navi comes from this site, the same file for
        everyone.
      </li>
      <li>
        The check against abuse: Cloudflare Turnstile checks the browser when My
        account shows its sign-in or sends you a code, and receives your IP
        address and signals from the browser for that check. The server limits
        how many codes and requests come from one address or connection, in
        records named by a key, never by the address or IP in clear.
      </li>
      <li>
        Your control: Download my account data, under Privacy in My account,
        downloads everything the account keeps. Sign out stops the sync on that
        device. Delete account removes the account and everything it keeps at
        once; the database's recovery copies, kept for up to 7 days, then
        expire. The routes on your devices stay.
      </li>
      <li>
        The account is used only to sync your data. It is never sold, shared for
        advertising or used to identify you in the count of visits.
      </li>
    </ul>
    <p>
      For any request about your data, write to
      <a href="mailto:privacy@nautavo.com">privacy@nautavo.com</a>.
    </p>
    <h2>What the app sends to work</h2>
    <p>
      To calculate routes, find places, show the weather and draw the map, the
      app sends requests to these services. Each one it asks directly receives
      the request with your IP address, as any service on the internet does.
    </p>
    <ul>
      <li>
        Routes: the route's points and options, an imported track (to check it
        against the roads) and, while you navigate, your position at the moment
        a new route back to the planned one is needed go to Nautavo's own
        server, which asks OSRM and Valhalla for them in its own name, without
        your IP address. That server keeps each route request and its answer in
        Cloudflare's cache for up to 6 hours, with nothing about who asked, so
        the same route is not asked again, and keeps no log of requests; the
        route back from your position is never kept. If it fails, the app asks
        OSRM or Valhalla directly once.
      </li>
      <li>
        Search: Photon receives what you type in a point's field. The address
        you search with Enter and the place of a point you moved go to Nautavo's
        own server, which asks Nominatim for them in its own name, without your
        IP address. That server keeps each search and its answer in Cloudflare's
        cache for up to 7 days, with nothing about who asked, so the same search
        is not asked again, and keeps no log of requests. If it fails, the app
        asks Nominatim directly once.
      </li>
      <li>
        Weather and elevation: Open-Meteo receives places along the route and
        the time you pass them.
      </li>
      <li>
        Map: OpenFreeMap and EOX (satellite imagery) receive the requests for
        the area in view. The elevation tiles of the Topographic map are asked
        through Nautavo's own server, which fetches them from Amazon S3 in its
        own name, without your IP address, and keeps them in Cloudflare's cache,
        with nothing about who asked; if it fails, or has served its share of
        tiles for the day, the app asks Amazon S3 directly for the tiles for the
        rest of the visit.
      </li>
    </ul>
    <p>
      Nautavo's own server does not log the contents of requests. For each
      answer about routes, searches and elevation tiles, it sends one data point
      to Cloudflare Workers Analytics Engine with only the service, the path's
      fixed name (without its parameters), the result (such as answered from the
      cache, by the service or refused), whether it had to wait its turn and how
      long it took. The point holds no IP address, nothing that identifies you
      or the route, no search and no coordinates. Nautavo reads these points
      grouped by UTC day and service.
    </p>
    <p>
      The <a href="./help" data-page-link>help</a> explains when each request is
      made and links to the terms and policies of Nominatim, Open-Meteo,
      OpenFreeMap and the FOSSGIS routing servers.
    </p>
    <h2>How visits are counted</h2>
    <p>
      Nautavo counts visits, and how often each feature is used, with PostHog,
      on its servers in the European Union, without cookies and without
      identifying you.
    </p>
    <ul>
      <li>
        Nothing is stored on your device for it: no cookies and no browser
        storage.
      </li>
      <li>
        PostHog tells visitors apart with a code it calculates on its servers
        from the IP address and the browser, with a key that changes every day
        and is then deleted. The same person counts as a new visitor each day,
        and nobody can be followed from one day to the next.
      </li>
      <li>
        It receives the page's address without the route (only the page and its
        language), the browser, system, screen and window size, the browser's
        language and time zone, the site you came from, and which feature was
        used: a route calculated, with the number of points as a range; a file
        imported or exported, with its format; a route printed or shared by
        link; an activity replayed; navigation started; a preference changed, by
        its name and not its value; the language changed; an account signed in,
        signed out, exported or deleted, without who.
      </li>
      <li>
        It never receives coordinates, place names, addresses, what you type in
        a search, the route's line, the departure date or time, your saved
        routes and favorite places, or your email address. It records no
        sessions, clicks or typing.
      </li>
    </ul>
    <h2>Changes</h2>
    <p>
      Changes to this page are listed in
      <a href="./changelog" data-page-link>What's new</a>. The code that does
      all of the above is open source under the MIT license, and the
      <a href="./terms" data-page-link>terms of use</a> cover the rest.
    </p>
  </article>
  <article id="privacy-pt" lang="pt-BR" hidden>
    <h1>Privacidade</h1>
    <p>
      O Nautavo é um planejador de rotas que funciona no navegador. A conta é
      opcional. Esta página diz o que fica no seu aparelho, o que a conta
      opcional guarda, o que o app envia aos serviços de que precisa para
      funcionar e o que a contagem de visitas vê.
    </p>
    <h2>O que fica no seu aparelho</h2>
    <ul>
      <li>
        As rotas e os lugares favoritos que você salva com um nome, no
        armazenamento deste navegador. Salvar backup, em Ajustes, copia esses
        dados para um arquivo.
      </li>
      <li>
        As suas preferências, como idioma, unidades e velocidade média, e a
        vista do mapa onde você parou.
      </li>
      <li>
        Durante a navegação, esta aba guarda a rota e a distância percorrida,
        nunca a sua posição, até a navegação acabar.
      </li>
      <li>
        Os horários, a frequência cardíaca e os outros valores de sensores de
        uma atividade gravada, só enquanto a página está aberta.
      </li>
    </ul>
    <p>
      Sem conta, o Nautavo não guarda nenhuma das suas rotas salvas num
      servidor; os pedidos de rotas e buscas que passam pelo servidor dele ficam
      só no cache da Cloudflare por algumas horas ou dias, como listado abaixo,
      sem nada sobre quem pediu. O próprio servidor dele informa ao app a região
      aproximada da sua conexão, para abrir o mapa perto de você, e não guarda
      registro disso; Abrir perto de mim, em Ajustes, desliga isso. O link de
      uma rota leva os pontos dela, então quem recebe o link vê esses pontos.
    </p>
    <h2 id="account-pt">A conta opcional</h2>
    <p>
      Ao entrar, em Minha conta, as suas rotas salvas e lugares favoritos ficam
      guardados no servidor do Nautavo, para sincronizar entre os seus
      aparelhos. A conta é para maiores de 18 anos e não tem senha: você entra
      com um código enviado para o seu e-mail.
    </p>
    <ul>
      <li>
        O que a conta guarda: o seu e-mail, quando a conta foi criada, as rotas
        salvas e os lugares favoritos como os seus aparelhos enviam e, de uma
        rota ou lugar que você excluiu, uma marca com a data, para os seus
        outros aparelhos excluírem também.
      </li>
      <li>
        Onde: num banco de dados Cloudflare D1, usado pelo servidor do Nautavo
        na Cloudflare. As rotas não têm criptografia de ponta a ponta: o
        servidor guarda as rotas como o seu aparelho envia e poderia lê-las.
      </li>
      <li>
        Entrar: um código vale 10 minutos. A sessão dura 30 dias e fica num
        cookie deste site, enviado só aos endereços da conta; ele é necessário
        para a conta funcionar e não rastreia nada. A sessão não guarda o seu
        endereço IP nem o navegador.
      </li>
      <li>
        O e-mail do código: a Resend envia, a partir dos Estados Unidos, sob os
        termos de tratamento de dados dela; ela recebe o seu e-mail e o código.
        O e-mail não tem rastreamento; o logo e a imagem da Navi vêm deste site,
        os mesmos arquivos para todos.
      </li>
      <li>
        A proteção contra abuso: o Cloudflare Turnstile confere o navegador
        quando Minha conta mostra a entrada ou envia um código, e recebe o seu
        endereço IP e sinais do navegador para isso. O servidor limita quantos
        códigos e pedidos vêm de um e-mail ou de uma conexão, em registros
        nomeados por uma chave, nunca pelo e-mail ou pelo IP às claras.
      </li>
      <li>
        O seu controle: Baixar meus dados da conta, em Privacidade na Minha
        conta, baixa tudo o que a conta guarda. Sair para a sincronização
        naquele aparelho. Excluir conta apaga a conta e tudo o que ela guarda na
        hora; as cópias de recuperação do banco, guardadas por até 7 dias,
        expiram depois disso. As rotas nos seus aparelhos continuam.
      </li>
      <li>
        A conta serve só para sincronizar os seus dados. Ela nunca é vendida,
        compartilhada para publicidade nem usada para identificar você na
        contagem de visitas.
      </li>
    </ul>
    <p>
      Para qualquer pedido sobre os seus dados, escreva para
      <a href="mailto:privacy@nautavo.com">privacy@nautavo.com</a>.
    </p>
    <h2>O que o app envia para funcionar</h2>
    <p>
      Para calcular rotas, achar lugares, mostrar o clima e desenhar o mapa, o
      app envia requisições a estes serviços. Cada um que ele consulta
      diretamente recebe a requisição com o seu endereço IP, como qualquer
      serviço na internet.
    </p>
    <ul>
      <li>
        Rotas: os pontos e as opções da rota, uma trilha importada (para
        conferi-la com as vias) e, durante a navegação, a sua posição no momento
        em que uma nova rota de volta à planejada é necessária vão ao próprio
        servidor do Nautavo, que os consulta no OSRM e no Valhalla em nome do
        site, sem o seu endereço IP. Esse servidor guarda cada pedido de rota e
        a resposta no cache da Cloudflare por até 6 horas, sem nada de quem
        pediu, para não repetir a mesma rota, e não registra os pedidos; a rota
        de volta a partir da sua posição nunca é guardada. Se ele falhar, o app
        consulta o OSRM ou o Valhalla diretamente uma vez.
      </li>
      <li>
        Busca: o Photon recebe o que você digita no campo de um ponto. O
        endereço que você busca com Enter e o lugar de um ponto que você moveu
        vão ao próprio servidor do Nautavo, que os consulta no Nominatim em nome
        do site, sem o seu endereço IP. Esse servidor guarda cada busca e a
        resposta no cache da Cloudflare por até 7 dias, sem nada de quem buscou,
        para não repetir a mesma consulta, e não registra os pedidos. Se ele
        falhar, o app consulta o Nominatim diretamente uma vez.
      </li>
      <li>
        Clima e elevação: o Open-Meteo recebe lugares ao longo da rota e a hora
        em que você passa por eles.
      </li>
      <li>
        Mapa: o OpenFreeMap e a EOX (imagens de satélite) recebem as requisições
        da área visível. Os tiles de elevação do mapa Topográfico são pedidos ao
        próprio servidor do Nautavo, que os busca no Amazon S3 em nome do site,
        sem o seu endereço IP, e os guarda no cache da Cloudflare, sem nada de
        quem pediu; se ele falhar, ou já tiver servido a sua cota de tiles do
        dia, o app pede os tiles diretamente ao Amazon S3 pelo resto da visita.
      </li>
    </ul>
    <p>
      O próprio servidor do Nautavo não registra o conteúdo dos pedidos. A cada
      resposta sobre rotas, buscas e tiles de elevação, ele envia ao Cloudflare
      Workers Analytics Engine um registro com apenas o serviço, o nome fixo do
      caminho (sem os parâmetros), o resultado (como respondida pelo cache, pelo
      serviço ou recusada), se precisou esperar a vez e quanto tempo levou. O
      registro não tem endereço IP, nada que identifique você ou a rota, nenhuma
      busca e nenhuma coordenada. O Nautavo lê esses registros agrupados por dia
      UTC e serviço.
    </p>
    <p>
      A <a href="./help" data-page-link>ajuda</a> explica quando cada requisição
      é feita e linka os termos e políticas do Nominatim, do Open-Meteo, do
      OpenFreeMap e dos servidores de rotas da FOSSGIS.
    </p>
    <h2>Como as visitas são contadas</h2>
    <p>
      O Nautavo conta as visitas, e quantas vezes cada recurso é usado, com o
      PostHog, nos servidores dele na União Europeia, sem cookies e sem
      identificar você.
    </p>
    <ul>
      <li>
        Nada é guardado no seu aparelho para isso: nem cookies, nem
        armazenamento do navegador.
      </li>
      <li>
        O PostHog distingue os visitantes com um código que calcula nos
        servidores dele a partir do endereço IP e do navegador, com uma chave
        que muda todo dia e depois é apagada. A mesma pessoa conta como um
        visitante novo a cada dia, e ninguém pode ser seguido de um dia para o
        outro.
      </li>
      <li>
        Ele recebe o endereço da página sem a rota (só a página e o idioma), o
        navegador, o sistema, o tamanho da tela e da janela, o idioma e o fuso
        horário do navegador, o site de onde você veio, e qual recurso foi
        usado: uma rota calculada, com o número de pontos em faixa; um arquivo
        importado ou exportado, com o formato; uma rota impressa ou
        compartilhada por link; uma atividade reproduzida; a navegação iniciada;
        uma preferência mudada, pelo nome e não pelo valor; o idioma trocado;
        uma conta que entrou, saiu, exportou ou foi excluída, sem dizer de quem.
      </li>
      <li>
        Ele nunca recebe coordenadas, nomes de lugares, endereços, o que você
        digita numa busca, a linha da rota, a data ou a hora de partida, as suas
        rotas salvas e lugares favoritos, nem o seu e-mail. Ele não grava
        sessões, cliques nem digitação.
      </li>
    </ul>
    <h2>Mudanças</h2>
    <p>
      As mudanças nesta página aparecem nas
      <a href="./changelog" data-page-link>Novidades</a>. O código que faz tudo
      isso é aberto, sob a licença MIT, e os
      <a href="./terms" data-page-link>termos de uso</a> cobrem o resto.
    </p>
  </article>
</template>
