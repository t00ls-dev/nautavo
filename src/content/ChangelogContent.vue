<script setup lang="ts">
/** The text of What's new, one article per language. */
</script>

<template>
  <article id="changelog-en" lang="en">
    <h1>What's new</h1>
    <p>
      Visible changes to Nautavo, newest first. The site is updated
      continuously. For instructions, see the
      <a href="./help" data-page-link>help</a>.
    </p>
    <section data-release="2026-12-21">
      <h2><time datetime="2026-12-21">December 21, 2026</time></h2>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          On phones, Saved, My account and Settings show the logo in the same
          place and size as Plan, and never twice.
        </li>
        <li>
          With the system's high contrast on, switches can be seen again and
          show whether they are on or off: filled when on, only an outline when
          off.
        </li>
        <li>
          From the keyboard, the ring round the chosen file format in Export,
          and round the chosen format in Route image, is white over the green,
          where the blue one could barely be seen.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-20">
      <h2><time datetime="2026-12-20">December 20, 2026</time></h2>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          Deleting the account now takes four steps: what leaves the account and
          what stays, a code sent to your email, that code, and the word DELETE
          typed before the red button, the only one that deletes. The code is
          always asked for, also right after signing in, works only for the
          deletion, and confirming it only moves on; Cancel works in every step
          before the end. The first step also offers a copy of your data. A
          receipt says Account deleted only once the server confirms it.
        </li>
        <li>
          Plan, Saved, My account and Settings now have their own addresses
          (/plan, /saved, /account and /settings), which a reload, a bookmark or
          a new tab opens, and the browser's Back and Forward go over the areas
          you opened, keeping the route you are editing. The old address goes to
          Plan for now, and the links you have shared keep working.
        </li>
        <li>
          The terms, the privacy page, the comparisons and the guides have the
          main navigation, as Help does, in place of Back to map and the
          language menu; the language is chosen in Settings. From Sign in, the
          terms and the privacy page open in the same tab, and the browser's
          Back returns to the form with the email you typed.
        </li>
        <li>
          In My account, the icon of Delete account is red too, as its name.
        </li>
        <li>
          After each code sent, to sign in or to delete the account, asking for
          another one waits 60 seconds and says how long is left; the code
          already sent keeps working meanwhile.
        </li>
        <li>
          Cloudflare Turnstile's check in My account now shows only when it
          needs you to answer something: signing in, asking for a new code and
          deleting the account check in the background otherwise, with no box
          and no empty room.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          On an iPhone, going from one area to another by touch no longer draws
          a blue outline round the area's title or a button of the navigation;
          it shows only for who uses a keyboard.
        </li>
        <li>
          On phones, dragging the route panel down stops at its closed height;
          before, it went on over the navigation at the bottom and cut off Save
          route, Export and Import until it was let go.
        </li>
        <li>
          Reloading the page in Settings in Portuguese no longer shows Move
          points and the units in English.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-19">
      <h2><time datetime="2026-12-19">December 19, 2026</time></h2>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          Nautavo now has four areas: Plan, Saved, Settings and My account.
          Phones have a bar at the bottom with Plan, Saved, My account and More,
          whose menu holds Settings, Help and What's new; wide screens have a
          rail on the left with the four areas, Help and What's new. Saved shows
          your routes and favorite places in two tabs, Routes and Favorite
          places, which are no longer listed in Plan; Settings and My account,
          where you sign in, open as areas of their own instead of over the
          planner. Going to another area and back leaves the route, its points,
          the map and the panel as they were. Opening a saved route while the
          route on screen has unsaved changes first asks, and Undo brings that
          route back.
        </li>
        <li>
          Help and What's new open in the same tab, as part of the main
          navigation: Plan, or the browser's Back, returns to the route you were
          editing, with what you had typed. Opened from their own address, they
          have the same navigation in place of Back to map and the language
          menu; the language is chosen in Settings.
        </li>
        <li>
          Reloading the page in Saved, My account or Settings opens the same
          area again.
        </li>
        <li>
          Signing in says what it is doing: Wait for the check, then Sending
          code, also to a screen reader. The code can be pasted with spaces, a
          wrong one is selected to type over, a tap on the address it was sent
          to lets you correct it, and after too many requests the time to wait
          shows only when it is known. A code sent, a wrong one, a limit, a
          failure, signing out and deleting the account are said in a notice at
          the top, which moves nothing in the form.
        </li>
        <li>
          On the map, a road the route uses both ways, as on a round trip, is
          now one line with two-way arrows instead of two parallel lines; the
          two carriageways of a divided road show where they run, each with
          arrows its own way, and arrows no longer crowd in tight bends. With a
          route coloring, each pass colors its own half of a road used both
          ways, at every zoom.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-18">
      <h2><time datetime="2026-12-18">December 18, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>
          My account shows the account's space, such as "100 KB of 2,000 KB",
          with a bar that turns orange from 70% and red from 90%. It is the
          space the account itself confirmed for its saved routes and places,
          kept while a sync runs and with no connection, and a dash until the
          account first answers.
        </li>
        <li>
          In Saved routes, a route the account did not take shows a warning sign
          beside its name; tapping it says, below the route, whether the account
          has an earlier version of it or the route is only on this device, and
          why. The warning stays after a reload, also with no connection, with
          the time it was last checked, until the account takes that route.
        </li>
      </ul>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          Every route in Saved routes takes the same height, with up to two
          lines of name and its distance below; the list no longer shows each
          route's date, which still orders it.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          Opening a saved route no longer moves the route panel a few pixels up
          or down, which happened in Portuguese at some scroll positions, on
          wide screens and in the sheet on phones.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-17">
      <h2><time datetime="2026-12-17">December 17, 2026</time></h2>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          A route with many points and long names opens again after a reload, a
          change of language or a return from Help or What's new, instead of
          saying its link is invalid; when its link is too long to share, Copy
          link, Route image and Print route leave it out and say to share its
          GPX, TCX or FIT file instead.
        </li>
        <li>
          Copy link on a route too long for a link now says Link not copied in a
          bar at the top of the screen, over Export, which stays open on the
          files to share.
        </li>
        <li>
          Notices of the planner, Export, Settings, saved routes, favorites and
          location now show in one bar floating at the top of the screen,
          centered, without moving, scrolling or resizing what is under it, in
          one dark look for every kind: its words say what happened, such as
          Link copied or Backup not saved, and it stays 8 seconds or until its ×
          dismisses it.
        </li>
        <li>
          The closed route panel shows the route's name on one line and its
          distance and time on the next.
        </li>
        <li>
          Print route no longer says Printed without turns when its download or
          share is cancelled, and downloads say they started rather than that
          the file was saved.
        </li>
        <li>
          Opening a saved route no longer shows a notice at the top of the
          screen, as the route on the map shows it: screen readers still say
          Saved route opened, once, and a notice already showing stays.
        </li>
        <li>
          On a track in separate segments, the elevation cursor, the chosen
          climb on the map and the climbs in Route image stay on their own
          segment, and exports and repaired tracks keep each segment's own
          elevation at a break.
        </li>
        <li>
          Opening a saved route keeps keyboard focus on that route so the next
          Tab reaches its Delete button.
        </li>
        <li>
          In Print route, the elevation profile of a track in separate segments
          fills each segment down to its own base, with no slope joining them.
        </li>
        <li>
          In Print route, a climb that ends where the next segment of a track
          starts is highlighted up to its summit, without a line climbing to the
          next segment.
        </li>
        <li>
          Saving the edit of a favorite that another tab deleted no longer says
          Favorite saved: the edit stays open and says the favorite was deleted
          in another tab, and the favorite leaves the list without being saved
          again.
        </li>
        <li>
          In Chrome on an iPhone, dragging in Sign in, Edit favorite, Save route
          or any other window that opens from the bottom of the screen while the
          keyboard is open no longer leaves a blank band at the bottom of the
          screen after the keyboard closes.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-16">
      <h2><time datetime="2026-12-16">December 16, 2026</time></h2>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          In Chrome on an iPhone, editing the message of Share image no longer
          leaves a blank band at the bottom of the screen after the keyboard
          closes.
        </li>
        <li>
          On iPhones, the page with a route is no longer wider than the screen,
          so it can no longer be left shifted to the side with a blank strip at
          the right edge.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-15">
      <h2><time datetime="2026-12-15">December 15, 2026</time></h2>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          Save backup no longer saves a file missing saved routes or places when
          they could not be read: Settings says so at once beside the button,
          the lists keep the last ones shown instead of looking empty, and a tap
          shows Backup not saved at the bottom of the screen and reads them
          again, so the next tap saves.
        </li>
        <li>
          Import backup keeps the date each saved route and place has in the
          backup, so with an account an older backup no longer overwrites a
          newer change or brings back an entry deleted on another device, also
          when you sign in after importing; with a sign-in, the import says that
          newer changes on the account prevail.
        </li>
        <li>
          My account no longer says Synced at when the account did not take some
          saved routes or places, or for a sync from before this visit: a notice
          says how many are only on this device and lists each with why, such as
          over the size limit or no room on the account.
        </li>
        <li>
          Download my account data keeps an entry this version cannot read in
          the file as stored, and says how many, instead of leaving it out.
        </li>
        <li>
          A saved route or place on the account that this version cannot read is
          no longer passed over for good: the copy on this device stays, My
          account says how many, and Nautavo tries again each time the app is
          reopened, as after an update.
        </li>
        <li>
          Navigation keeps an unvisited stop as the recalculation target after
          returning to the route beyond it.
        </li>
        <li>
          Navigation no longer announces the arrival from an imprecise position
          beside the destination, and a recalculated route no longer skips a
          stop that was only passed on another road.
        </li>
        <li>
          Without a departure, the Attention row no longer says the route has no
          stretch in the dark, which it could not check.
        </li>
        <li>
          The automatic departure stays the next half hour also in the hour that
          repeats when daylight saving time ends.
        </li>
        <li>
          A TCX or FIT course exported while the Itinerary is still finding
          directions waits for them, directions that failed are asked again the
          next time you open the Itinerary or export a course, and a cancelled
          share of a course no longer says it was exported.
        </li>
        <li>
          An address search shows its complete results even when the search
          server sends an incomplete one, instead of saying search is
          unavailable, and a search the site could not keep in its cache is no
          longer asked again directly.
        </li>
        <li>
          Very long tracks, such as a recording of more than 100,000 points,
          open as an activity and draw in the route image, the printed route and
          the navigation overview instead of failing, and the Grade coloring and
          Attention stay quick on long recorded profiles.
        </li>
        <li>
          Elevation stays within each part of a route made of separate segments:
          exported files and the profile no longer show a climb or drop across
          the break between them.
        </li>
        <li>
          A turn the router gives without a location no longer appears before
          the turn ahead of it in the Itinerary, navigation and TCX and FIT
          courses.
        </li>
        <li>
          Importing a file keeps up to 48 of its waypoints as stops, as many as
          a route may have, and the summary counts those left out past the
          limit; FIT courses keep their separate segments, and a blank
          coordinate in a TCX file is skipped instead of read as 0.
        </li>
        <li>
          The privacy page, the help and the comparison pages and guides now say
          exactly what is kept and sent: no saved route on the server without an
          account, every choice that asks for road attributes, the browser
          details counted with visits, and which exports need directions,
          elevation or a forecast.
        </li>
        <li>
          Route image with Start and destination hidden leaves out everything
          within 500 m of each end, also where the route passes near them again,
          and no longer falls back to the whole line on a short or sparse route;
          its title no longer names the ends, and the suggested message leaves
          out the link.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-14">
      <h2><time datetime="2026-12-14">December 14, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>
          An address that does not exist on the site shows a page not found,
          with Navi holding a map and Plan a route, in English or Portuguese,
          instead of a plain text line.
        </li>
        <li>
          The help opens Create a route with Navi, Nautavo's mascot, who waves
          once when she comes into view and then keeps still; with reduced
          motion she does not move.
        </li>
        <li>
          Saved routes with none saved show Navi with what the section is for.
        </li>
      </ul>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          The sign-in code email shows the code in a large box with Navi beside
          its title, and reads whole with images blocked.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-13">
      <h2><time datetime="2026-12-13">December 13, 2026</time></h2>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          Travel the route is now Simulate route, and on phones Simulate and
          Navigate show their icons with their names beside the route's name
          while they fit, then Navigate's icon and name with Simulate's icon,
          then both icons, without taking room from the route's name. A
          simulation says as it opens that it uses no location.
        </li>
        <li>
          On phones, the map tools take less room: held sideways too, More map
          tools (…) holds Full screen, Fit route and Lock editing, and Undo and
          Redo show only when there is a change to undo or redo, without moving
          the other tools.
        </li>
        <li>
          On phones, Undo and Redo appear only when available, between Layers
          and analyses and More map tools. The compass appears last on a turned
          map. More map tools holds Full screen, Fit route and Lock editing.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          On phones held upright, the map credits button stays at the right edge
          just above the route panel and follows it as it moves, stepping beside
          the map tools only where it would come too close to them; with the
          panel open it stood beside them even with room to spare.
        </li>
        <li>
          With the keyboard, Undo or Redo pressed for the last time hands focus
          to the other one, or to Lock editing or a point field when neither is
          left, instead of losing it.
        </li>
        <li>
          On phones held sideways, Export opens as a card over the route panel
          with its title and Close, so Download is in view on the shortest
          screens; the other exports scroll below it.
        </li>
        <li>
          On phones held sideways, a point's field stays in view while you type
          or paste into it, instead of moving up under the top of the panel when
          the route summary steps aside.
        </li>
        <li>
          Place suggestions in a point's menu show the whole name, on the full
          width of the menu, with the distance beside the address below it; long
          names were cut to a few letters on narrow phones and beside the route
          panel of a phone held sideways.
        </li>
        <li>
          My account shows the profile icon of the Account button beside your
          address instead of its first letter.
        </li>
        <li>
          On a computer, an unnamed route's title shows its generated ends in
          the page's language (Início → Volta ao início in Portuguese) instead
          of in English.
        </li>
        <li>
          A kind's share of the route in the Surface and Shoulder legends and in
          the printed route shows 100% or 0% only when it covers all or none of
          the route: nearly all of it shows >99%, a short stretch &lt;1%, the
          same on paper as on the map.
        </li>
        <li>
          On phones held sideways, the map tools keep clear of the open route
          panel: where the map beside it is too narrow for one row, they take
          two, and the map's notices and Layers and analyses move below them.
        </li>
        <li>
          On phones held sideways, Layers and analyses opens whole beside the
          route panel, open or closed, instead of partly behind it or off the
          screen, and scrolls to its last option on short screens.
        </li>
        <li>
          On phones, the map credits button no longer crosses the map tools or
          hides behind the route panel for an instant while the panel opens or
          closes.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-11">
      <h2><time datetime="2026-12-11">December 11, 2026</time></h2>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          The Topographic map's relief and contour tiles now come through
          Nautavo's server too, which asks Amazon S3 for them without your IP
          address and keeps them in Cloudflare's cache, with nothing about who
          asked. If that server fails, or has served its share of tiles for the
          day, the app asks Amazon S3 directly for the rest of the visit.
        </li>
        <li>
          Routes, the check of imported tracks against the roads, road data and
          the way back while navigating now go through Nautavo's server too,
          which asks OSRM and Valhalla without your IP address, at most once a
          second for everyone together, and keeps each route request and its
          answer up to 6 hours, with nothing about who asked; the way back from
          your position is never kept. If that server fails, the app asks the
          routing server directly once.
        </li>
        <li>
          Address searches and the names of moved points now go through
          Nautavo's server, which asks Nominatim without your IP address and
          keeps each answer up to 7 days, with nothing about who asked, so the
          same search is not asked again. If that server fails, the app asks
          Nominatim directly once.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-10">
      <h2><time datetime="2026-12-10">December 10, 2026</time></h2>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          On a computer, Sign in opens as a window in the middle of the screen.
          Phones and tablets keep it at the bottom.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          Fixed an alert that disabled Bitwarden suggestions when filling the
          email field in Sign in on Chromium with a mouse or trackpad.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-09">
      <h2><time datetime="2026-12-09">December 9, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>
          An optional account, behind a profile icon beside Settings, syncs your
          saved routes and favorite places between your devices. You sign in
          with a code sent to your email, with no password; preferences stay on
          each device.
        </li>
        <li>
          Download my account data downloads what the account keeps as a backup
          file, and Delete account removes it after two confirmations.
        </li>
      </ul>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          The privacy page says what the optional account keeps and how to ask
          about your data; the terms add the account's rules, for people 18 or
          older.
        </li>
        <li>
          Saved routes keep only Open and Delete: an opened route's files come
          from Export. Export backup is now Save backup.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-07">
      <h2><time datetime="2026-12-07">December 7, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>The help starts with an index of its sections.</li>
        <li>
          Settings says what Backup and Services are for, in a line under each
          title.
        </li>
        <li>
          Attention while navigating: a chip over the map names a steep or
          unpaved stretch within 1 km ahead, and what is left of it while on it,
          from the grades and surface the planner already loaded. It is not
          spoken and leaves the directions as they are.
        </li>
        <li>
          Attention in the printed route: its stretches in route order, with
          where each starts, its length and passage time, from what is already
          loaded. The print sheet says when surface, crossings and shoulders are
          not loaded yet.
        </li>
        <li>
          Attention in Map layers: steep grades, unpaved roads, the dark and
          stretches with no surface data in one route coloring, from the Grade,
          Surface and Daylight analyses, with each kind counted and framed on
          the map.
        </li>
      </ul>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          Import GPX, FIT or TCX is always the last button of the action bar,
          before and after a route is planned; it left Saved routes and the
          phone's More actions menu.
        </li>
        <li>
          On a computer, the route's name is the summary's title: click it to
          edit it. Unnamed, it shows the route's start and destination.
        </li>
        <li>On a phone, Travel the route is a play button beside Navigate.</li>
        <li>
          The Export menu says beforehand when the file will go without
          elevation.
        </li>
        <li>
          A saved route's download button reads GPX, the format of its file.
        </li>
        <li>
          TCX and FIT courses are timed from the departure, as the planner's
          times are, rather than from the moment of the download.
        </li>
        <li>
          Attention has a row in the route panel, below the trip line, with what
          is known of the route's steep grades, unpaved roads and dark
          stretches; a tap shows them on the map. It takes the place of the dark
          and unpaved road notices.
        </li>
        <li>
          Map layers is now Layers and analyses, since the route colorings live
          there too.
        </li>
        <li>
          In Portuguese, the Crossings coloring is called Travessias (it was
          Passagens, also the word for passage times), and Backup keeps one
          name.
        </li>
        <li>
          The help no longer says that the weather server can be changed in
          Settings, and names the Settings sections as they are.
        </li>
        <li>
          Weather samples where conditions change: where two neighbouring
          samples have different alerts, up to 20 more samples between them show
          where the change happens. Nothing more is asked where the alerts are
          the same all along.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          Imported tracks are aligned to the roads in more of their length:
          where the map matching lost the track for a moment, the rest of it no
          longer keeps its GPS noise.
        </li>
        <li>
          Travel the route and Play activity run more smoothly on very long
          tracks: the map no longer receives the whole track again as the replay
          moves.
        </li>
        <li>
          On an iPhone, a pinch no longer zooms the planner page instead of the
          map, and a page left zoomed, even after a reload, can be pinched back
          out.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-05">
      <h2><time datetime="2026-12-05">December 5, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>
          A × inside a point's field clears its text; the × beside the field
          still removes the point.
        </li>
        <li>
          Two comparison pages: Nautavo and Komoot side by side, and route
          planners compared (Nautavo, Komoot, Strava, Ride with GPS and
          Plotaroute). The help links to both.
        </li>
        <li>
          Two guides: how to create a GPX file and how to plan a cycling route.
          The help links to both.
        </li>
        <li>
          Privacy and Terms of use pages, linked from the help: what stays on
          your device, what the app sends to its services and how visits are
          counted.
        </li>
        <li>
          Visits and how often each feature is used are counted with PostHog, in
          the European Union, without cookies and without identifying anyone.
          Page addresses are sent without the route; places, routes and what you
          type never are.
        </li>
      </ul>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          Once you type in a point's field, My location and Choose on map give
          way to the suggestions, and come back when the field is empty. The
          field's menu is now as wide as the field, with a line between its two
          choices.
        </li>
        <li>
          Save as favorite is no longer in a point's field menu: add favorites
          with Add favorite in Favorite places.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          On iPhones, the first tap on Start or Destination no longer opens the
          field's menu cut off above the screen.
        </li>
        <li>
          A slow server answering for the surface, crossings or shoulders of a
          route no longer holds up the next route, import or track check once
          the route changes.
        </li>
        <li>
          Buttons whose label changes now give screen readers and tooltips the
          new label too: Try again after a failed route, Play and Pause in a
          replay and Recalculate route while navigating, as does the legend of
          the route coloring.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-04">
      <h2><time datetime="2026-12-04">December 4, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>
          When the routing server is slow, the status says so after 8 seconds
          and offers Cancel; the answer is still awaited.
        </li>
        <li>
          Redo, beside Undo in the map tools, brings back a change taken back
          with Undo.
        </li>
      </ul>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          On phones held upright, Full screen, Fit route and Lock editing are in
          a … button of the map tools, which makes room for Redo.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          A change to the route while the routing server is slow no longer waits
          for the slow answer to the route's calculation.
        </li>
        <li>
          A slow server no longer holds up the next route after a new import or
          route change, whether it was answering the track check, the directions
          of an imported track, the detour comparison or the directions update
          of an older saved route; ending navigation no longer leaves a slow
          recalculation in the way either.
        </li>
        <li>Travel the route plays long tracks more smoothly.</li>
        <li>
          An imported file keeps the names of its start and end, so a route
          exported and imported again shows them instead of coordinates, and
          gets no stops it did not have.
        </li>
        <li>
          A stop without a name shows its coordinates, also after Undo and Redo;
          only the automatic stops of an imported track show their place on the
          route.
        </li>
        <li>
          A compressed file with more than 10 MB inside is refused at once, even
          when it states a smaller size; a valid one stating the wrong size now
          opens whole.
        </li>
        <li>
          A long recorded activity opens in seconds less: its speed coloring no
          longer holds up the page.
        </li>
        <li>
          A long imported track with recorded elevation no longer holds up the
          page for seconds after it shows.
        </li>
        <li>
          The map's point menu no longer closes on its own when the map finishes
          loading.
        </li>
        <li>
          The highest heart rate, cadence and power of a recorded activity leave
          out the readings taken while stopped, as their averages do.
        </li>
        <li>Save route fits its button on phones in landscape.</li>
        <li>
          The speed of a recording with more than 10 seconds between its points
          is no longer 0.
        </li>
        <li>Screen readers are told when the route is ready.</li>
        <li>
          GPX routes made by Garmin programs follow their detailed path instead
          of straight lines between the stops.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-03">
      <h2><time datetime="2026-12-03">December 3, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>
          A notice below the trip line when avoiding unpaved roads makes the
          route much longer: it says by how much, and a tap allows them.
        </li>
        <li>
          A notice when the route takes a ferry, which a tap shows on the map,
          and Take the ferry in the directions.
        </li>
      </ul>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          Names on the map are easier to read: white with a dark edge on
          Satellite, and darker rivers, lakes, seas and paths on the other maps,
          including while navigating.
        </li>
        <li>
          The notes about estimated elevation and about a file saved without
          elevation are shorter.
        </li>
        <li>
          On computers, the open Elevation makes the map smaller instead of
          covering it, so the whole route stays in view, with a taller profile
          and the numbers beside it.
        </li>
        <li>
          On computers, Travel the route is a button beside the route's name,
          instead of loose text above Route name.
        </li>
        <li>
          Routes take a short ferry instead of a long way around by road more
          often.
        </li>
        <li>
          The first route of a page is framed on the map once calculated, when
          its points were typed or searched. Points placed on the map keep the
          view, unless part of the route is hidden. Later edits never move it.
        </li>
        <li>
          Settings has a new look: each group is a card, with every name on the
          left and its choice or switch on the right. Navigation comes right
          above Backup, the region option is in Map and points as Open near me,
          and the explanations are gone.
        </li>
      </ul>
      <h3 data-kind="Removed">Removed</h3>
      <ul>
        <li>
          Settings no longer has Advanced: the app chooses its servers and
          satellite imagery, always EOX 2025, the most recent, and the JSON
          editor is gone. A link or a saved route that names other servers opens
          with the app's own.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          The values shown while an activity plays fill every line evenly, and a
          time with AM or PM fits its place.
        </li>
        <li>
          On the narrowest phones, Save route no longer runs past its button.
        </li>
        <li>
          Waypoints of an imported file become stops in the order the track
          passes them, instead of the file's order. Those more than 1 km from
          the track are left out, and the summary says how many.
        </li>
        <li>
          Services, in Settings, says Refused, and why, when a service works but
          could not answer what it was asked, such as a route with a point away
          from any road. It said Failed, as if the service were down.
        </li>
        <li>
          An imported GPX is named after its file or track, never after its
          first waypoint, and a point with empty coordinates is refused instead
          of landing at 0, 0.
        </li>
        <li>
          Moving a point with a place's name, by its marker or on the map, no
          longer keeps the old name: the point shows its new coordinates at
          once, then the name of the street or place it is now on, when there is
          one. The list, the link, the saved route and the exported files agree.
        </li>
        <li>
          Files of a route that was reversed, reordered or made a round trip
          call its ends Start and Destination by their place now, instead of by
          where they began.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-30">
      <h2><time datetime="2026-11-30">November 30, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>
          Services, in Settings: for routes, search, weather and the map, the
          last result this page got from each service (answered, failed with its
          HTTP status, over its limit with the wait, or offline), whether the
          last route came from the fallback router, the requests sent and the
          limit each service publishes, with Open-Meteo's budget of coordinates
          as bars. Only what the page already asked: nothing more is requested,
          stored or sent.
        </li>
        <li>
          Shoulder, in Route coloring: the stretches of the route where a road
          shoulder is mapped in OpenStreetMap, in green, with their share of the
          route. The rest shows as not mapped, never as without a shoulder,
          since the map rarely says a road has none. It uses the same request as
          Surface and Crossings, and the printed booklet gives the share too.
        </li>
        <li>
          Avoid unpaved roads, in Trip options and on by default, like Prefer
          main roads: the route avoids the unpaved roads mapped in OpenStreetMap
          where it can, and turning it off is kept in the route's link and saved
          routes. Roads with no surface mapped count as paved, and the start and
          end may still be on one. When the route had to be calculated without
          the option, a notice below the trip line says so and shows the Surface
          coloring.
        </li>
        <li>
          Crossings, in Route coloring: the route's bridges, tunnels and ferries
          drawn on the map, with an icon on the line for each tunnel, ferry,
          toll, gate and border crossing. The legend counts each kind with the
          length of the bridges, tunnels and ferries, and a tap on one shows
          them on the map. It uses the same request as Surface, made once for
          both, and the printed booklet lists them too.
        </li>
        <li>
          The elevation profile runs straight through tunnels and over bridges,
          from the entrance to the exit, instead of over the hill above a tunnel
          or down the valley under a bridge, so the highest point, the ascent,
          the climbs and the Grade coloring are those of the road. Opening
          Elevation looks them up with the same request as Surface and
          Crossings.
        </li>
        <li>
          Print route, in the Export menu: a PDF of the route for A4 paper, made
          on the device and shared or downloaded. Booklet prints on both sides
          and folds in half into an A5 booklet; Pocket puts 8 small pages on one
          sheet that you fold, cut once and fold into a book. It has the map,
          distance, time, arrival and ascent, the elevation profile with its
          climbs, the route points with their passage times, sunrise and sunset,
          turn by turn, the weather on the way with the wind's direction, lines
          for notes and a QR code of the route's link. The map can be gray, the
          route alone or in color.
        </li>
      </ul>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          Changing Prefer main roads or Avoid unpaved roads calculates the route
          again at once; before, Prefer main roads only applied at the next
          change of the route. The closed Trip options shows the road options on
          a line of their own, below the departure and speed, and Route coloring
          lists its six choices in two columns. In Trip options, Automatic
          departure and the road options, under Roads with an icon each, are
          switches. The closed Trip options and its notices share one card: the
          departure and speed, the road options below them, and each notice,
          such as the distance in the dark, on a row of its own with its advice
          below.
        </li>
        <li>
          The Export menu is shorter: GPX, TCX and FIT are one route file,
          chosen with a switch that remembers your last choice, followed by Copy
          link, Route image and Print route, each on one line. On a phone held
          upright it opens from the bottom of the screen, as Map layers does.
        </li>
        <li>
          A route coloring's legend always stays on one line over the map: when
          its kinds do not fit, it shows the coloring's icon and name, and a tap
          opens the list.
        </li>
        <li>
          The message after deleting a saved route or a favorite place goes away
          together with its Undo button, after 8 seconds.
        </li>
        <li>
          Help, What's new and GitHub are centered below the panel on computers
          too, as on phones.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          The closed Trip options shows the date of a departure a week or more
          away, or in the past, such as 12/16 3:30 PM, instead of only its
          weekday, which could be any week.
        </li>
        <li>
          The dark notice no longer suggests a departure in the dark, or the day
          before, for a trip longer than the daylight at your speed: it says
          that no departure avoids the dark.
        </li>
        <li>
          A route coloring's message, such as Surface or Crossings being
          unavailable for a very long route, wraps inside the map on a phone
          instead of running past the edge of the screen, and says simply that
          the route is too long.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-29">
      <h2><time datetime="2026-11-29">November 29, 2026</time></h2>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          Update saved route always updates the saved route on screen, even when
          its name changed, instead of saving a second route and keeping the
          first.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-28">
      <h2><time datetime="2026-11-28">November 28, 2026</time></h2>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          On a phone, dragging a point down from near the top of the route panel
          moves it where you drop it; before, the list could scroll up under
          your finger and the point fell back in place.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-27">
      <h2><time datetime="2026-11-27">November 27, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>
          Route image, in the Export menu, and Share image, in a recorded
          activity: a picture for messages and social media, in feed (4:5) or
          stories (9:16) size, made on the device and shared through the system
          share sheet or downloaded. A route becomes a boarding pass with the
          map, its start and destination marked and its stops as small dots, the
          day, the departure and expected arrival, the distance, ascent and
          travel time, the weather on the way and the climbs, with its link in
          the message; an activity shows its map colored by speed, its values
          and the time in each zone of speed, heart rate, cadence and power. You
          choose what to show, and hiding the start and end leaves out their
          first and last 500 m.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-26">
      <h2><time datetime="2026-11-26">November 26, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>
          Download TCX with turns and Download FIT with turns, in the Export
          menu: a TCX or FIT course for GPS devices and watches that announce
          turns, with the complete track and a point at each turn and each route
          point. An imported track first gets its turns as the Itinerary does.
          Download GPX is unchanged.
        </li>
      </ul>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          Navigation is marked experimental: the start notice says it is still
          being tested and can go wrong, especially without signal, and for long
          trips offers to export the route to a navigation app.
        </li>
        <li>
          The empty planner shows the ways to start a plan: choose the start on
          the map with the crosshair, import a GPX, FIT or TCX file, open a
          saved route or use or add a favorite place. Save route, Export and the
          other route actions appear once there is a route.
        </li>
        <li>
          Below the route summary, tabs show Points, Itinerary, Weather and
          Elevation one at a time, instead of a list of folded sections; each
          still loads its data only when you open it. On a computer, Elevation
          opens in a strip under the map, as wide as the map, from its button or
          from Show in Ascent. Travel the route is in More actions on a phone,
          and below the route's actions on a computer.
        </li>
        <li>The map credits button is smaller.</li>
        <li>
          On a phone, the route sheet moves by dragging the panel itself, not
          only its handle.
        </li>
        <li>
          Surface is shown on the map only, through its route coloring, whose
          legend now gives each surface's share of the route. Daylight has no
          section of its own either: when part of the trip falls in the dark, a
          notice below the trip line says how far and when to leave, and a tap
          shows the dark stretches on the map.
        </li>
        <li>
          Map layers shows the base maps side by side with a small preview, then
          the route coloring and the route marks as switches. On a phone held
          upright it opens from the bottom of the screen and fits without
          scrolling.
        </li>
        <li>
          The route's actions put planning first: Save route and Export are the
          main buttons, on phones and computers. Save route asks for the route's
          name in its own sheet, and Export opens a menu with Download GPX, the
          TCX and FIT courses with turns and Copy link, each saying what it is
          for. On a phone, Navigate moves to the route summary, beside the
          route's start and end; on a computer, Import is below Saved routes.
        </li>
        <li>
          The route summary is headed by the route's name, or its start and end,
          and shows Distance, Ascent and Arrival, with the time of the trip
          below the arrival. Ascent appears when you tap Show, which loads the
          elevation as opening Elevation does, and stays on for the next routes;
          a file with recorded elevation shows it at once.
        </li>
        <li>
          Once the route shows, Trip options folds into one line with the
          departure, the speed and Main roads; tap it to change them.
        </li>
        <li>
          The language selector moves from the header to the top of Settings,
          and Settings lists Navigation after Backup, below the planning
          settings, with shorter labels for its switches.
        </li>
      </ul>
      <h3 data-kind="Removed">Removed</h3>
      <ul>
        <li>
          Settings no longer has Add to home screen; the browser's own menu can
          still add Nautavo to the home screen.
        </li>
        <li>
          Nautavo no longer opens without a connection: it keeps no copy of
          itself for offline use, and a browser that kept one deletes it on the
          next visit. A page already open keeps working without a connection as
          before, and a reload during navigation continues it once the
          connection is back.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-25">
      <h2><time datetime="2026-11-25">November 25, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>
          Downloaded GPX, TCX and FIT files include the elevation of every point
          when the page already has it: recorded in an imported file, or the
          profile loaded by opening Elevation. Nothing more is requested for it;
          a file saved without it says so, and how to include it.
        </li>
      </ul>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          Calculate route shows only where it does something: as Try again after
          a calculation fails, and on an imported track, which it matches to the
          roads again. The route is still calculated on its own after every
          change.
        </li>
        <li>
          With Prefer main roads, the summary counts the local roads left on the
          route with their length (15 local road sections · 6.2 km) in a neutral
          line instead of a warning, and a route point placed away from a road
          says how far it is and that the route uses the nearest road; it is a
          warning only beyond 500 m.
        </li>
        <li>
          Weather cards no longer raise a rain alert for light rain that is only
          likely: below 1 mm an hour, a high chance of rain is named Light rain
          likely, in the card's neutral color.
        </li>
        <li>
          Portuguese uses Elevação for elevation everywhere, as the Elevation
          section does.
        </li>
        <li>
          Saved routes, favorite places and backups use Nautavo's name now.
          Routes and places saved before this change, and backups exported
          before it, do not carry over: save them again.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          The highest and lowest point labels of the elevation profile stay
          inside the map near its edges instead of being cut.
        </li>
        <li>
          On a computer, a click on the map no longer moves the start of a route
          whose points are all set: it sets the next empty point, or the point
          whose number you chose in the list, and the hint on the map shows only
          while a click would set one.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-24">
      <h2><time datetime="2026-11-24">November 24, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>
          Drag the route line to add a stop: a handle appears on the line under
          the pointer, or where you tap it on a touch screen, and dragging or
          tapping it adds a stop between the two route points of that part of
          the route, so the route takes the road you choose without adding a
          stop and moving it in the list. With three points or more, a point
          leaves the route from the map too: drag it onto the trash that appears
          at the bottom of the map, or tap it (right click on a computer) and
          choose Remove; Undo brings it back.
        </li>
        <li>
          Turn directions name the route number and first destination on the
          road's sign where it is mapped, such as RJ-071 toward Ilha do
          Governador, in the Itinerary, the list of turns ahead and the
          navigation banner, so ramps and forks without a road name say where
          they lead. Spoken directions are unchanged.
        </li>
        <li>
          When navigation starts on a road the route uses more than once, such
          as halfway along an out-and-back route, and cannot tell which way you
          are going, it asks, showing the next route point and the distance left
          for each way; once you move, your direction of travel answers on its
          own. Before, it took the first way, and its directions could be those
          of the other one.
        </li>
      </ul>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          While navigating, traveling the route or playing an activity, your
          position is a green dot with a cone pointing the way, in Nautavo's
          colors, instead of a blue arrow.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          In Chrome and Brave on iPhone and iPad, Nautavo's pages no longer say
          the connection is not secure. The connection always was secure; two
          things confused those browsers: a security header that isolates the
          page from other windows, now removed, and pages answered by the copy
          kept for offline use, which is no longer kept.
        </li>
        <li>
          While navigating, the way ahead always draws above the way travelled,
          so on a road the route uses both ways it no longer disappears under
          the gray; close up, the two passes draw side by side, as on the
          planning map, and with the whole route in view the lines are thinner
          and the way travelled lighter.
        </li>
        <li>
          A point menu opened on the map right after the page opens, with a
          right click or the keyboard, stays open; before, the map could still
          move to your approximate region and close it.
        </li>
        <li>
          While navigating, the distance to the next turn and the distance left
          no longer lag up to 30 m behind your position.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-23">
      <h2><time datetime="2026-11-23">November 23, 2026</time></h2>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          The Itinerary shows each step's instruction on its own line, with the
          road and its distance below it, so on a phone a long road name no
          longer hides the instruction or the distance.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          A number and its unit, such as 1,308 m or 18 min, always stay together
          on the same line.
        </li>
        <li>
          When a second file failed to import while the first one was still
          being checked against the roads, the error now stays in view; before,
          the first file's message replaced it.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-21">
      <h2><time datetime="2026-11-21">November 21, 2026</time></h2>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          Zooming the map while navigating, traveling the route or playing an
          activity works as on the route planner: a pinch or a double tap zooms
          around your fingers, and a tap with two fingers zooms out. When you
          let go, the map slides back to your position and keeps following you.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          On an iPhone, a tap followed by a touch and hold, such as zooming the
          map with one finger or dragging a point right after tapping it, no
          longer opens the browser's magnifier over the map, its points, the
          activity view or the navigation screen.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-20">
      <h2><time datetime="2026-11-20">November 20, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>
          Recorded activities: importing a GPX, FIT or TCX file with recorded
          times, such as an activity from a bike computer, watch or app, opens
          it apart from the route you are planning, with its distance, moving
          and total time, average and maximum speed and the heart rate, cadence,
          power and temperature it carries. Charts of its altitude, speed, heart
          rate, cadence and power share one cursor that shows the point on the
          map, the map marks the top speed, the highest heart rate and the
          highest point, and Map layers colors the track by its speed, heart
          rate, power or grade, in five zones of the activity itself. Play
          activity replays it at its own pace (1× to 300× real time) with the
          recorded clock and the values you choose to show, including altitude,
          grade, climb so far and left/right power balance, noting the top speed
          and the highest heart rate, cadence, power and point as it passes them
          and skipping stops of a minute or more; Use as route imports it as a
          route as before. The activity is read on the device only and is not
          saved or sent.
        </li>
        <li>
          The list of turns ahead while navigating starts with the road you are
          on, highlighted, with its stage of the route (Step 2 of 6).
        </li>
      </ul>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          With a phone held sideways, navigation and Travel the route fill the
          screen with the map and show the guidance as two cards on its left,
          the next turns at the top and the time with End (or the replay
          controls) at the bottom, with the map in view between them; the bottom
          card's handle opens the list of turns ahead. The route planner's panel
          moves to the left of the map instead of covering its lower half, with
          the route's distance and time and Navigate always in view. Travel the
          route no longer keeps a phone's narrow shape on a wide window, and its
          Replay label no longer covers the map: the play button, slider and
          arrival show the replay.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          On a phone, tapping an address suggestion sets that point only;
          before, the tap could also press the button that ended up under the
          finger as the list closed, such as Reverse, which moved the address to
          the other end of the route.
        </li>
        <li>
          On a phone, tapping the bottom sheet's handle only opens or closes it;
          before, the same tap could also open or close a section of the route
          panel, or tap the map, that ended up under the finger.
        </li>
        <li>
          In the list of turns ahead while navigating, right turns show a right
          arrow; they showed a left one.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-19">
      <h2><time datetime="2026-11-19">November 19, 2026</time></h2>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          The name is written Nautavo, with a capital N, in page titles and
          every text; the logo is unchanged. A value that is not known shows a
          hyphen.
        </li>
        <li>
          When the connection returns, weather, elevation, surface and the
          Itinerary's directions that could not load without it load once on
          their own, saying so meanwhile, instead of showing an error with Try
          again.
        </li>
        <li>
          On a computer without a graphics processor, or one the browser does
          not use, the map draws at standard resolution so it stays responsive;
          screens with a graphics processor are unchanged.
        </li>
        <li>
          Downloaded GPX files no longer name a means of transport in their
          keywords, only Nautavo.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          Map areas that failed to load while the connection was down, such as
          after moving the map offline, load when it returns, on the route
          planner and while navigating, instead of staying blank; a navigation
          started offline also gets its map when the connection returns.
        </li>
        <li>
          In Settings, a server address over plain HTTP is refused when you
          apply it on nautavo.com, which connects only to HTTPS servers, instead
          of being accepted and then failing on every request; Nautavo run on
          your own computer still accepts a server there.
        </li>
        <li>
          For part of November 18, Cloudflare, which hosts the site, added its
          visitor analytics script to nautavo.com's pages through a hosting
          setting, against the site's no-analytics promise; the setting was
          turned off the same day, and the site's security policy now blocks
          such scripts.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-18">
      <h2><time datetime="2026-11-18">November 18, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>
          While navigating, a chip says when the sun sets or rises before the
          arrival, within the hour (Sunset in 40 min), worked out on the device
          with no request; with the voice on, the sunset is said once, 30
          minutes before.
        </li>
        <li>
          Favorite places: choose Save as favorite in a point's field menu, or
          Add favorite in Favorite places, name it and pick its icon (Home, Work
          or Favorite), then pick the place in any point's menu, with its
          address and distance, no search and offline; edit or delete them in
          Favorite places. Backups now include favorites; older backups still
          import.
        </li>
        <li>
          While navigating, tap or drag up the bottom bar, a sheet with a handle
          like the route panel, to list the turns and route points ahead, with
          their distances and arrival times; navigation goes on underneath.
        </li>
        <li>
          Spoken directions while navigating, off by default: turn them on in
          the start notice, in Settings or with the speaker button on the
          navigation screen, and the phone's own voice says each turn ahead, the
          arrival, leaving the route and a recalculated route, in the interface
          language, with no request.
        </li>
        <li>
          If the page reloads during navigation (a phone discarding the tab, an
          accidental refresh), it offers to continue on the same route with one
          tap, even without a connection; this tab keeps the route and the
          distance travelled for that, never your position, until you end the
          navigation, arrive or after 30 minutes.
        </li>
        <li>
          Imported tracks follow the road actually taken: after an import, the
          track is aligned to the roads wherever they match it closely, without
          GPS noise and glitches, with Keep the recorded track to undo it, and
          stretches no road follows are listed and highlighted on the map as
          places where the route cannot be followed exactly.
        </li>
        <li>
          Turn the planner map with two fingers, as the navigation map already
          turns (a pinch with a small twist only zooms), or on a computer with a
          right or Ctrl drag. A compass below the map tools shows on a turned
          map and puts north up again; labels and markers stay upright, and Fit
          route keeps the turn.
        </li>
        <li>
          A point's field opens a menu with My location (your exact position)
          and Choose on map (move the map under a fixed marker and Confirm);
          place suggestions show their name, the rest of the address and the
          distance from the point before or after.
        </li>
        <li>
          Moving a point on the map is precise on touch screens: while you drag
          a marker, a magnifier above your finger shows the exact spot under it.
          In Settings, Moving points on the map can instead be Tap, then move
          the map: tap a marker, move the map under a fixed marker and Confirm.
        </li>
        <li>
          Speed while navigating: a round badge shows your current speed (0 when
          stopped), and the time left and the arrival start from your average
          speed and move to the trip's own average, stops included, over the
          first 10 minutes. Simulate navigation shows the trip's clock next to
          Replay.
        </li>
        <li>
          Navigate, on phones: follow the route on screen with your live
          position, the next turn and its road, the turn after it, the remaining
          distance and time and the arrival time, on a map that turns with your
          direction of travel, or with the compass, corrected to true north,
          when you stop, and keeps the screen on. Pinch, double tap or double
          tap and drag to zoom, drag or turn the map with your fingers, and
          Re-center, at the bottom left, to follow you again; on a turned map,
          the compass puts north up. The next turn shows on a card floating over
          the map. A short safety notice shows when navigation starts and can be
          turned off, also in Settings. Your location is watched only until End,
          pauses while the page is hidden and is never stored; it is sent only
          for a recalculation of the way back to the route; without map tiles
          the route and your position still show.
        </li>
        <li>
          Add to home screen, in More actions on phones, shows your browser's
          steps to open Nautavo from an icon on the home screen; there is
          nothing to install. Help explains it for each platform.
        </li>
        <li>
          After one visit with a connection, the app opens without one in the
          same browser: saved routes open, show their summary and directions and
          download as GPX, with a notice that you are offline; map tiles,
          routing, search, weather, elevation and surface still need a
          connection.
        </li>
        <li>
          Surface in the route summary: how much of the route is paved or
          unpaved, the unpaved stretches to check, each shown on the map when
          selected, and a Surface route coloring in Map layers; the route's road
          attributes are requested from Valhalla only on these choices.
        </li>
        <li>
          Elevation marks the highest and lowest points of the route on the map
          with their altitude while it is open, and Elevation here in the map
          point menu shows the approximate altitude of any point, requested only
          on that choice.
        </li>
        <li>
          Grade route coloring, in Map layers: descents in blue, flat stretches
          in gray and climbs in orange and red, with a color scale marking −8%,
          −3%, +3% and +8% in the legend; it requests the route's elevation only
          when chosen, and none for files with recorded elevation.
        </li>
        <li>
          Weather on the map, in Map layers › Route marks, hides or shows the
          weather icons and wind arrows on the map, remembered on the device;
          the weather cards stay in the panel.
        </li>
        <li>
          On roads the route uses both ways, weather cards say Outbound or
          Return, and the return markers sit beside the outbound ones instead of
          on top of them.
        </li>
      </ul>
      <h3 data-kind="Changed">Changed</h3>
      <ul>
        <li>
          nautavo.com sends security headers that let it connect only to HTTPS
          servers: a routing, search or weather server on your own computer over
          plain HTTP now works only when you run Nautavo there yourself.
        </li>
        <li>
          route-gpx is now Nautavo, at nautavo.com, with a new compass logo and
          a sea-green interface; Help and What's new are at nautavo.com/help and
          nautavo.com/changelog.
        </li>
        <li>
          The approximate region for the first map view now comes from the
          site's own server instead of ipwho.is, so no other service sees your
          IP address for it; the region service address is no longer a setting.
        </li>
        <li>
          Weather cards are compact: the time and place, then the sky,
          temperature and rain, then the wind and UV, with other risks on one
          more line only when there are any; the date shows only when the day
          changes, and the tab on the card names the main risk (Heavy rain)
          instead of a level number.
        </li>
        <li>
          Settings come in sections: Units, Map and points, Navigation and
          Backup apply at once, and Advanced, folded, holds the servers,
          satellite imagery, the IP region and the JSON editor, with Apply
          servers.
        </li>
        <li>
          The automatic stops of an imported track are named by their place on
          the route (Stop · km 1.2) instead of coordinates cut short on phones.
        </li>
        <li>
          Without WebGL, the map's tools (layers, location, full screen, fit and
          lock) are hidden with the map; Undo and the notice stay.
        </li>
        <li>
          Error messages say what failed in plain words, without server names or
          HTTP codes: when a route cannot be calculated, Calculate route becomes
          Try again, and the Itinerary no longer shows the routing service and
          point count.
        </li>
        <li>
          Results of an Enter search look like the suggestions shown while
          typing, with the name, the rest of the address and the distance.
        </li>
        <li>
          While navigating, reaching an intermediate stop shows and says its
          name instead of Arrive.
        </li>
        <li>
          In Portuguese, each concept has one name: Partida for the departure
          time (Saída is only a roundabout exit), Início for the first point and
          Clima for the weather.
        </li>
        <li>
          On the navigation screen, the bottom bar keeps to the time, the
          distance and End; a chip on the map says when the GPS is awaited, as
          it already did for a weak signal.
        </li>
        <li>
          Saved routes and Favorite places share one row: tap the name to open
          the route or see the place on the map, with icon buttons for download,
          edit and delete; long names take two lines. A deleted saved route or
          favorite can be brought back with Undo for 8 seconds. With no point
          set, both lists come right below the points. The GPX name field is now
          Route name.
        </li>
        <li>
          On phones, the route's distance, time and arrival come first in the
          panel, on one row even at 320 px; tapping a point's field raises the
          panel to full height with the field and its menu in view, and lowers
          it again when you leave the field.
        </li>
        <li>
          Prefer main roads now changes the route, not only the review: with it
          on (the default), routes come from the Valhalla router favoring
          highways, where OSRM sometimes cut through local roads, with OSRM if
          Valhalla fails. Turn it off for OSRM's route. In Settings, Valhalla
          fallback is now Valhalla server.
        </li>
        <li>
          Export backup and Import backup moved from Saved routes to Settings,
          where one file keeps your saved routes and favorite places.
        </li>
        <li>
          On an imported track, Calculate route keeps that track and adds
          directions from its roads, instead of recalculating the whole route
          through its points; editing a point recalculates only about 1 km on
          each side of it; and Copy link says that the link recalculates the
          route, so share the GPX for the exact track.
        </li>
        <li>
          Satellite always shows the map's labels: the Labels switch and the
          note about non-commercial imagery left the Map layers menu (the
          imagery license stays in the map credits, and Settings still offers
          the EOX 2016 edition).
        </li>
        <li>
          The planner map is drawn by MapLibre GL JS alone, like the navigation
          map, instead of inside Leaflet: one map engine, with the route,
          colorings and arrows drawn by the map itself. A double tap and drag
          zooms with one finger as before. A browser without WebGL now shows a
          notice instead of the map, and the panel still plans, calculates and
          exports the route.
        </li>
        <li>
          Once location is allowed for the site, a blue dot shows your position
          on the map whenever the page is open, with a circle for its margin of
          error and a grey dot when the position stops updating; the first press
          of Use my location asks for permission. The button centers the map on
          the dot and follows it until you move the map; it no longer turns
          location off (block location for the site in the browser to stop it).
          With location already allowed, the map opens on your position at
          street zoom as soon as the GPS finds it, however long that takes,
          instead of falling back to the IP region. When the browser cannot tell
          whether location is allowed, as iPhone browsers other than Safari, the
          map opens where you last left it (kept in this browser only); the app
          never asks for location when it opens. The card with Set as start and
          Add as stop was removed: My location in a point's field sets a route
          point.
        </li>
        <li>
          Add stop, Reverse and Round trip are tiles of the same size below the
          points. On wide screens, Copy link and Import are icon buttons beside
          Download GPX, so no label wraps in the sidebar.
        </li>
        <li>
          The route points list is more compact: each point is a numbered circle
          joined by dots to the next, with its field and ×, and an empty field
          names its role (Starting point, Add a stop, Destination); hold the ≡
          grip at the end of a field and drag to reorder (or focus it and use
          the arrow keys), the numbers following as you drag. The up and down
          buttons and the Set on map button below the selected point were
          removed; tap a point's number to show it on the map.
        </li>
        <li>
          The average speed starts at 20 km/h (13 mph in miles) instead of 60
          km/h, goes up to 120 km/h or 75 mph, and its slider moves 1 by 1 up to
          40 km/h (25 mph). A speed you already chose is kept, and one above the
          new top becomes the top.
        </li>
        <li>
          Travel the route replays the route on the navigation screen, in place
          of the cursor on the planner map: the next turn and the one after it,
          the distance and time left and the arrival, at 1×, 2×, 5× or 10× or by
          dragging a slider, always from the start. A Replay label stays at the
          top; on a wide window it keeps a phone's 9:16 shape, and it uses no
          location and sends no request besides the map.
        </li>
        <li>
          The planner draws the same map as navigation, OpenFreeMap vector map
          data from OpenStreetMap, with names as on the street signs.
          Topographic adds relief shading and contour lines to it, and Satellite
          shows that map's labels on top of the imagery. No map source needs an
          account.
        </li>
        <li>
          Online, after 15 seconds off the route, navigation recalculates a way
          back to the planned route, at most once a minute, and Recalculate
          route asks right away within the same limit; only your current
          position is sent, and the planned route does not change. Automatic
          recalculation can be turned off in the start notice, in Settings or
          from the reminder shown when navigation starts, to follow the planned
          track exactly, as in an event; Recalculate route still works.
        </li>
        <li>
          Off the route while navigating, the card turns amber and says Back to
          route, with an arrow and the straight-line distance to a point on the
          route ahead, and the map shows a dashed line to it; it needs no
          connection and does not know the roads.
        </li>
        <li>
          On the navigation map, street names stay upright whatever your
          direction: the map is now drawn by your browser from OpenFreeMap
          vector map data, with wider streets that hold their names, in the
          local language, and its credits sit behind an i button, as on the
          planner map.
        </li>
        <li>
          On phones, only the map zooms: a double tap or a stray pinch no longer
          enlarges the planner page, and buttons respond without the double-tap
          delay. Help and What's new still zoom with a pinch, and the browser's
          text size and zoom settings keep working.
        </li>
        <li>
          In Portuguese, the address of the app, Help and What's new ends in
          ?lang=pt, so a shared address opens in that language.
        </li>
        <li>
          Help moved from the header to the bottom of the route panel, beside
          What's new and GitHub, each with its icon; Settings has a gear icon,
          and the line about public servers left the panel (Help describes
          them).
        </li>
        <li>
          Editing route points keeps the map where it is instead of zooming out
          to the whole route after each change; Fit route frames the whole
          route, and opening a link, file or saved route still frames it.
        </li>
        <li>
          Weather is also sampled just past sharp bends of the route, using
          points left free under the maximum of 20, so the headwind, tailwind or
          crosswind follows the new direction.
        </li>
        <li>
          Consecutive weather samples with the same conditions share one card
          and one map marker, with time, distance and value ranges; the start,
          stops and destination keep their own cards.
        </li>
        <li>
          Distance units (km or mi) and the new temperature units (°C or °F,
          with rain in mm or in) are chosen in Settings, start as Automatic from
          the device's time zone or, when it names no place, the browser's
          language region, and are remembered on the device; route links and
          saved routes no longer carry units.
        </li>
        <li>
          On phones, the status message shows only at the top of the route
          panel, up to two lines, and Calculate route takes the full width of
          its row.
        </li>
        <li>
          The Departure label sits above its field, and the automatic option is
          labeled Automatic departure.
        </li>
      </ul>
      <h3 data-kind="Removed">Removed</h3>
      <ul>
        <li>
          Weather on the navigation screen: it stays in the planner, where it is
          current, since a forecast from when the route was planned may be hours
          old on the way.
        </li>
        <li>
          The map point menu no longer sets route points: Set as start, Add as
          stop and Set as destination were removed, and it keeps Elevation here.
          Type points, click the map on desktop or move a marker.
        </li>
        <li>
          The Halfway point route mark, the ½ badge at the middle of the route.
        </li>
      </ul>
      <h3 data-kind="Fixed">Fixed</h3>
      <ul>
        <li>
          Locking the route disables opening saved routes at once, and unlocking
          enables it again; before, Saved routes could keep the state it was
          last drawn with.
        </li>
        <li>
          The status names the point still to set (Set your destination., Set
          point 2.) instead of always asking for the start and destination.
        </li>
        <li>
          On the navigation screen, the speed badge no longer covers Recalculate
          route, the upcoming list opens above the map's buttons and badges
          instead of under them, the whole bottom bar opens it, and on small
          phones Start navigation shows at once in the shorter start notice.
        </li>
        <li>
          Favorite messages show in Favorite places instead of Saved routes,
          saving a route says so once, and deleting the saved route on screen no
          longer leaves its status saying it is saved.
        </li>
        <li>
          Accessibility on touch screens: the language selector of Help and
          What's new no longer zooms the page on iPhone, disabled buttons keep
          enough contrast, the point number and remove buttons answer across 44
          px, and Navigate is announced by the name it shows.
        </li>
        <li>
          A fitted route (a new, opened or imported route, and Fit route) now
          stays clear of the map tools, the header and the route panel with its
          markers and weather icons whole, and is fitted again when the panel
          opens, closes or changes height, unless you have moved the map since.
        </li>
        <li>
          Navigation on a route that ends where it starts no longer says you
          have arrived as it begins: the first position counts from the start of
          the route.
        </li>
        <li>
          On iPhones with a notch or Dynamic Island, the route panel at full
          height stops below the header instead of covering the logo, language
          and Settings when the page is drawn under the status bar, as in a
          home-screen web app or an app's web view.
        </li>
        <li>
          On a phone or tablet whose browser can share files, Download GPX
          becomes Share GPX: it opens the share sheet with the file named after
          the route, so Firefox on iPhone no longer saves it under a random name
          without .gpx. Saved routes share their GPX the same way and Export
          backup becomes Share backup; cancelling does nothing, and if sharing
          fails the file downloads. Sharing sends only the file, so Save to
          Files no longer adds a text file with its name. Share GPX left More
          actions on these devices.
        </li>
        <li>
          On phones, the map opens on your location (when already allowed) or
          region above the route panel instead of under it, and the Daylight
          legend keeps Day, Twilight and Dark on one line on 320 px screens.
        </li>
        <li>
          On narrow phones, the top of Help and What's new fits the screen: the
          language shows as EN or PT, Back to map no longer runs off the edge
          and long addresses in the text wrap, so the page no longer scrolls
          sideways.
        </li>
        <li>
          After an update, the app no longer opens with plain text and no icons;
          opened again from the home screen, it switches to the new version by
          itself, without removing and adding the icon.
        </li>
        <li>
          Opened from an icon on the iPhone home screen, the map no longer shows
          faded behind the clock and battery: they sit on a white strip and the
          controls, dialogs, navigation, Help and What's new start below it; the
          buttons at the bottom sit right above the home indicator. Add the icon
          again to get it.
        </li>
        <li>
          On touch screens, tapping Download GPX before the route is ready no
          longer makes it look available.
        </li>
        <li>
          Screen readers announce each point's search results as a named group,
          and on phones the route panel no longer jumps down while the page
          loads.
        </li>
        <li>
          Weather icons no longer pile up when the map is zoomed out: icons that
          would cover each other show as one (the worst alert among them,
          otherwise a start, stop or destination, otherwise the worst weather)
          with a +N count of the others, bordered in red when they include
          alerts; tapping the count or zooming in shows them all.
        </li>
        <li>
          The wind badge on map weather markers shows the whole speed beside its
          unit, for example 99.9 km/h; longer speeds overlapped the unit.
        </li>
        <li>
          Weather samples are spaced evenly between route points, so a sample no
          longer lands a few hundred metres from a stop or the destination and
          repeats its card; a weather card keeps its date and time on one line,
          even on the narrowest phones (a range ending the next day shows +1),
          with the distance on the next line and the alert level as a tab on its
          top border.
        </li>
        <li>
          The weather note "Weather sampled at N of M stops" no longer appears
          when every route point has a card; it counted the samples between
          stops as stops.
        </li>
        <li>
          On phones, selecting a weather marker on the map no longer scrolls the
          whole planner up, hiding the top of the map under the address bar and
          leaving a blank band at the bottom.
        </li>
        <li>
          On phones, the arrival shows the time on one line, with the date below
          it when it is on another day, and Add stop, Reverse and Round trip
          stay on one row.
        </li>
        <li>
          On the narrowest phones, Set on map shows only its pin instead of a
          cut-off label.
        </li>
        <li>
          Zooming with one finger (tap, then touch again and drag) no longer
          makes the map disappear for a moment.
        </li>
        <li>
          On phones, the map credits button stays visible above the route panel;
          only the full-height panel hides it.
        </li>
        <li>
          The English map hint reads as a sentence, for example Set the start on
          the map.
        </li>
        <li>
          Weather card temperature and precipitation use the language's number
          format (24,1 °C in Portuguese), and the card shows conditions,
          temperature and rain on separate lines, with rain labeled (for example
          Rain 13% · 0.2 mm).
        </li>
        <li>
          A UV alert on a weather card shows on its UV line as a range up to the
          worst hour around the passage, for example UV 7–8 · Very high, instead
          of a separate warning next to a lower value.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-11">
      <h2><time datetime="2026-11-11">November 11, 2026</time></h2>
      <h3 data-kind="Added">Added</h3>
      <ul>
        <li>
          Route planning with start, destination and stops from addresses,
          coordinates, a map click or long press, or your location, with place
          suggestions while typing and search with Enter.
        </li>
        <li>
          Route editing: move and reorder points, reverse the route, add a
          return trip, undo changes and lock the route against accidental edits.
        </li>
        <li>
          Routing along real roads with OSRM and a Valhalla fallback, with a
          Prefer main roads option.
        </li>
        <li>
          A route summary with distance, time and arrival from your own average
          speed, kept on this device, in kilometers or miles.
        </li>
        <li>
          An automatic departure at the next half hour, or a departure you
          choose.
        </li>
        <li>
          An itinerary with turn directions, also for imported tracks and
          earlier saved routes, requested only when it is opened.
        </li>
        <li>
          Weather along the route for the departure: conditions, wind relative
          to the route, UV index and risk alerts, on routes with any number of
          points.
        </li>
        <li>
          An elevation profile with gain, loss and the climbs along the route.
        </li>
        <li>
          Daylight along the route: sunrise, sunset and the distance travelled
          in the dark, also shown as a route coloring.
        </li>
        <li>
          Travel the route: a cursor that plays along the track with distance
          and passage time.
        </li>
        <li>
          Map layers: standard, topographic and satellite maps, with direction
          arrows, out-and-back lines and the halfway point on the route.
        </li>
        <li>
          GPX, FIT and TCX import; editing a point of an imported track
          recalculates only the changed legs.
        </li>
        <li>GPX 1.1 export with the complete track and named waypoints.</li>
        <li>
          Short share links; a link that suggests other routing or search
          servers opens with the default servers until you choose to use them.
        </li>
        <li>
          Named routes saved in this browser, with backup export and import.
        </li>
        <li>
          A side panel on wide screens and a bottom sheet on phones, with
          one-finger zoom on touch screens.
        </li>
        <li>
          English and Portuguese interface, a help page and a What's new page.
        </li>
      </ul>
    </section>
  </article>
  <article id="changelog-pt" lang="pt-BR" hidden>
    <h1>Novidades</h1>
    <p>
      Mudanças visíveis no Nautavo, das mais novas às mais antigas. O site é
      atualizado continuamente. Para instruções de uso, veja a
      <a href="./help" data-page-link>ajuda</a>.
    </p>
    <section data-release="2026-12-21">
      <h2><time datetime="2026-12-21">21 de dezembro de 2026</time></h2>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          No celular, Salvos, Minha conta e Ajustes mostram o logo no mesmo
          lugar e tamanho que em Planejar, e nunca duas vezes.
        </li>
        <li>
          Com o alto contraste do sistema ligado, os interruptores voltam a
          aparecer e mostram se estão ligados ou desligados: preenchidos quando
          ligados, só com o contorno quando desligados.
        </li>
        <li>
          Pelo teclado, o anel em volta do formato de arquivo escolhido em
          Exportar, e do formato escolhido em Imagem da rota, é branco sobre o
          verde, onde o azul mal aparecia.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-20">
      <h2><time datetime="2026-12-20">20 de dezembro de 2026</time></h2>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          Excluir a conta agora tem quatro etapas: o que sai da conta e o que
          fica, um código enviado ao seu e-mail, esse código e a palavra EXCLUIR
          digitada antes do botão vermelho, o único que exclui. O código é
          sempre pedido, mesmo logo depois de entrar, só serve para a exclusão,
          e confirmá-lo só avança; Cancelar funciona em todas as etapas antes do
          fim. A primeira etapa também oferece uma cópia dos seus dados. Um
          comprovante só diz Conta excluída depois que o servidor confirma.
        </li>
        <li>
          Planejar, Salvos, Minha conta e Ajustes agora têm endereços próprios
          (/plan, /saved, /account e /settings), que recarregar a página, um
          favorito do navegador ou uma nova aba abre, e o Voltar e o Avançar do
          navegador passam pelas áreas que você abriu, mantendo a rota em
          edição. O endereço antigo leva a Planejar por enquanto, e os links que
          você já compartilhou continuam funcionando.
        </li>
        <li>
          Os termos, a página de privacidade, os comparativos e os guias têm a
          navegação principal, como a Ajuda, no lugar de Voltar ao mapa e do
          menu de idioma; o idioma é escolhido em Ajustes. Em Entrar, os termos
          e a página de privacidade abrem na mesma aba, e Voltar do navegador
          retorna ao formulário com o e-mail digitado.
        </li>
        <li>
          Em Minha conta, o ícone de Excluir conta também é vermelho, como o
          nome.
        </li>
        <li>
          Depois de cada código enviado, para entrar ou para excluir a conta,
          pedir outro espera 60 segundos e diz quanto falta; o código já enviado
          continua valendo enquanto isso.
        </li>
        <li>
          A verificação do Cloudflare Turnstile em Minha conta agora só aparece
          quando precisa que você responda a algo: entrar, pedir um novo código
          e excluir a conta verificam em segundo plano no resto das vezes, sem
          caixa nem espaço vazio.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          No iPhone, trocar de área por toque não desenha mais um contorno azul
          no título da área nem em um botão da navegação; ele só aparece para
          quem usa o teclado.
        </li>
        <li>
          No celular, arrastar o painel da rota para baixo termina na altura
          dele fechado; antes, ele passava por cima da navegação de baixo e
          cortava Salvar rota, Exportar e Importar até ser solto.
        </li>
        <li>
          Recarregar a página em Ajustes em português não mostra mais Mover
          pontos e as unidades em inglês.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-19">
      <h2><time datetime="2026-12-19">19 de dezembro de 2026</time></h2>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          O Nautavo agora tem quatro áreas: Planejar, Salvos, Ajustes e Minha
          conta. O celular tem uma barra embaixo com Planejar, Salvos, Minha
          conta e Mais, cujo menu traz Ajustes, Ajuda e Novidades; telas largas
          têm um trilho à esquerda com as quatro áreas, Ajuda e Novidades.
          Salvos mostra as suas rotas e lugares favoritos em duas abas, Rotas e
          Lugares favoritos, que não aparecem mais em Planejar; Ajustes, o novo
          nome de Configurações, e Minha conta, onde você entra na conta, abrem
          como áreas próprias em vez de sobre o planejador. Ir a outra área e
          voltar deixa a rota, os pontos, o mapa e o painel como estavam. Abrir
          uma rota salva quando a rota na tela tem mudanças não salvas pergunta
          antes, e Desfazer traz essa rota de volta.
        </li>
        <li>
          Ajuda e Novidades abrem na mesma aba, como parte da navegação
          principal: Planejar, ou o Voltar do navegador, leva de volta à rota
          que você estava editando, com o que você tinha digitado. Abertas pelo
          endereço próprio, têm a mesma navegação no lugar de Voltar ao mapa e
          do seletor de idioma; o idioma é escolhido em Ajustes.
        </li>
        <li>
          Recarregar a página em Salvos, Minha conta ou Ajustes abre a mesma
          área de novo.
        </li>
        <li>
          Entrar na conta diz o que está fazendo: Aguarde a verificação, depois
          Enviando código, também para o leitor de tela. O código pode ser
          colado com espaços, um código errado fica selecionado para digitar por
          cima, um toque no endereço para onde foi enviado permite corrigi-lo, e
          depois de pedidos demais o tempo de espera só aparece quando é
          conhecido. Código enviado, código errado, limite, falha, a saída e a
          exclusão da conta são ditos em um aviso no topo, que não move nada no
          formulário.
        </li>
        <li>
          No mapa, uma estrada que a rota usa nos dois sentidos, como numa ida e
          volta, agora é uma só linha com setas de dois sentidos em vez de duas
          linhas paralelas; as duas pistas de uma estrada duplicada aparecem
          onde passam, cada uma com setas no seu sentido, e as setas não se
          amontoam mais em curvas fechadas. Ao colorir a rota, cada passagem
          pinta a sua metade da estrada usada nos dois sentidos, em qualquer
          zoom.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-18">
      <h2><time datetime="2026-12-18">18 de dezembro de 2026</time></h2>
      <h3 data-kind="Added">Novo</h3>
      <ul>
        <li>
          Minha conta mostra o espaço da conta, como "100 KB de 2.000 KB", com
          uma barra que fica laranja a partir de 70% e vermelha a partir de 90%.
          É o espaço que a própria conta confirmou para as rotas salvas e os
          lugares, mantido durante a sincronização e sem conexão, e um traço até
          a conta responder pela primeira vez.
        </li>
        <li>
          Em Rotas salvas, uma rota que a conta não aceitou mostra um sinal de
          aviso ao lado do nome; ao tocar nele, aparece abaixo da rota se a
          conta tem uma versão anterior dela ou se a rota está só neste
          aparelho, e o motivo. O aviso continua depois de recarregar, também
          sem conexão, com a hora da última verificação, até a conta aceitar
          essa rota.
        </li>
      </ul>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          Todas as rotas em Rotas salvas têm a mesma altura, com até duas linhas
          de nome e a distância abaixo; a lista não mostra mais a data de cada
          rota, que continua definindo a ordem.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          Abrir uma rota salva não move mais o painel da rota alguns pixels para
          cima ou para baixo, o que acontecia em português em algumas posições
          de rolagem, em telas largas e na folha nos celulares.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-17">
      <h2><time datetime="2026-12-17">17 de dezembro de 2026</time></h2>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          Uma rota com muitos pontos e nomes longos abre de novo depois de
          recarregar, trocar de idioma ou voltar da Ajuda ou das Novidades, em
          vez de dizer que o link é inválido; quando o link é longo demais para
          compartilhar, Copiar link, Imagem da rota e Imprimir rota o deixam de
          fora e sugerem compartilhar o arquivo GPX, TCX ou FIT.
        </li>
        <li>
          Copiar link numa rota longa demais para um link agora diz Link não
          copiado numa barra no topo da tela, sobre Exportar, que continua
          aberto nos arquivos para compartilhar.
        </li>
        <li>
          Os avisos do planejador, de Exportar, de Configurações, das rotas
          salvas, dos favoritos e da localização agora aparecem numa barra que
          flutua no topo da tela, centralizada, sem mover, rolar nem
          redimensionar o que está embaixo, com um só visual escuro para todos
          os tipos: o texto diz o que aconteceu, como Link copiado ou Backup não
          salvo, e ela fica 8 segundos ou até o seu × dispensá-la.
        </li>
        <li>
          O painel da rota fechado mostra o nome da rota numa linha e a
          distância e o tempo na seguinte.
        </li>
        <li>
          Imprimir rota não diz mais Impresso sem o passo a passo quando o
          download ou o compartilhamento é cancelado, e os downloads dizem que
          começaram em vez de dizer que o arquivo foi salvo.
        </li>
        <li>
          Abrir uma rota salva não mostra mais um aviso no topo da tela, pois a
          rota no mapa já mostra isso: leitores de tela ainda dizem Rota salva
          aberta, uma vez, e um aviso que já aparece fica.
        </li>
        <li>
          Em uma trilha com segmentos separados, o cursor de elevação, a subida
          escolhida no mapa e as subidas na Imagem da rota ficam no próprio
          segmento, e as exportações e as trilhas corrigidas mantêm a elevação
          de cada segmento na quebra.
        </li>
        <li>
          Ao abrir uma rota salva, o foco do teclado continua nessa rota, e a
          próxima tecla Tab leva ao botão Excluir.
        </li>
        <li>
          Em Imprimir rota, o perfil de elevação de uma trilha com segmentos
          separados preenche cada segmento até a própria base, sem uma rampa
          ligando os dois.
        </li>
        <li>
          Em Imprimir rota, uma subida que termina onde começa o segmento
          seguinte de uma trilha fica destacada até o cume, sem uma linha
          subindo até o segmento seguinte.
        </li>
        <li>
          Salvar a edição de um favorito que outra aba excluiu não diz mais
          Favorito salvo: a edição fica aberta e diz que o favorito foi excluído
          em outra aba, e o favorito sai da lista sem ser salvo de novo.
        </li>
        <li>
          No Chrome do iPhone, arrastar em Entrar, Editar favorito, Salvar rota
          ou qualquer outra janela que abre da parte de baixo da tela com o
          teclado aberto não deixa mais uma faixa vazia na parte de baixo da
          tela depois que o teclado fecha.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-16">
      <h2><time datetime="2026-12-16">16 de dezembro de 2026</time></h2>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          No Chrome do iPhone, editar a mensagem de Compartilhar imagem não
          deixa mais uma faixa em branco na parte de baixo da tela depois que o
          teclado fecha.
        </li>
        <li>
          No iPhone, a página com uma rota não fica mais larga que a tela, então
          não pode mais ficar deslocada para o lado com uma faixa em branco na
          borda direita.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-15">
      <h2><time datetime="2026-12-15">15 de dezembro de 2026</time></h2>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          Salvar backup não salva mais um arquivo sem rotas salvas ou lugares
          quando eles não puderam ser lidos: as Configurações avisam na hora
          junto ao botão, as listas mantêm as últimas mostradas em vez de
          parecerem vazias, e um toque mostra Backup não salvo no pé da tela e
          as lê de novo, para que o toque seguinte salve.
        </li>
        <li>
          Importar backup mantém a data que cada rota salva e lugar tem no
          backup, então, com uma conta, um backup mais antigo não sobrescreve
          mais uma alteração mais recente nem traz de volta um item excluído em
          outro aparelho, também se você entrar depois de importar; com a conta
          conectada, a importação avisa que as alterações mais recentes da conta
          prevalecem.
        </li>
        <li>
          Minha conta não diz mais Sincronizado quando a conta não aceitou
          algumas rotas salvas ou lugares, nem por uma sincronização de antes
          desta visita: um aviso diz quantos estão só neste aparelho e lista
          cada um com o motivo, como acima do limite de tamanho ou sem espaço na
          conta.
        </li>
        <li>
          Baixar meus dados da conta mantém no arquivo, como guardado, um item
          que esta versão não consegue ler, e diz quantos, em vez de deixá-lo de
          fora.
        </li>
        <li>
          Uma rota salva ou um lugar da conta que esta versão não consegue ler
          não fica mais esquecido: a cópia deste aparelho continua, Minha conta
          diz quantos, e o Nautavo tenta de novo a cada vez que o app é
          reaberto, como depois de uma atualização.
        </li>
        <li>
          A navegação mantém uma parada não visitada como alvo do recálculo ao
          voltar à rota depois dela.
        </li>
        <li>
          A navegação não anuncia mais a chegada por uma posição imprecisa ao
          lado do destino, e uma rota recalculada não pula mais uma parada que
          só foi passada por outra via.
        </li>
        <li>
          Sem partida, a linha Atenção não diz mais que a rota não tem trecho no
          escuro, o que ela não tinha como conferir.
        </li>
        <li>
          A partida automática continua sendo a próxima meia hora também na hora
          que se repete quando termina o horário de verão.
        </li>
        <li>
          Um percurso TCX ou FIT exportado enquanto o Itinerário ainda busca as
          instruções espera por elas, instruções que falharam são pedidas de
          novo na próxima vez que você abre o Itinerário ou exporta um percurso,
          e um compartilhamento cancelado de um percurso não diz mais que foi
          exportado.
        </li>
        <li>
          Uma busca de endereço mostra os resultados completos mesmo quando o
          servidor de busca manda um incompleto, em vez de dizer que a busca
          está indisponível, e uma busca que o site não conseguiu guardar no
          cache não é mais pedida de novo diretamente.
        </li>
        <li>
          Trilhas muito longas, como uma gravação de mais de 100.000 pontos,
          abrem como atividade e aparecem na imagem da rota, na rota impressa e
          na visão geral da navegação em vez de falhar, e a coloração Inclinação
          e a Atenção continuam rápidas em perfis gravados longos.
        </li>
        <li>
          A elevação fica dentro de cada parte de uma rota feita de segmentos
          separados: os arquivos exportados e o perfil não mostram mais uma
          subida ou descida na quebra entre eles.
        </li>
        <li>
          Uma curva que o roteador manda sem localização não aparece mais antes
          da curva anterior no Itinerário, na navegação e nos percursos TCX e
          FIT.
        </li>
        <li>
          Importar um arquivo mantém até 48 dos seus pontos de interesse como
          paradas, o máximo que uma rota pode ter, e o resumo conta os deixados
          de fora pelo limite; percursos FIT mantêm os segmentos separados, e
          uma coordenada em branco num arquivo TCX é ignorada em vez de lida
          como 0.
        </li>
        <li>
          A página de privacidade, a ajuda e as páginas de comparação e guias
          agora dizem exatamente o que é guardado e enviado: nenhuma rota salva
          no servidor sem conta, todas as escolhas que pedem os dados das vias,
          os dados do navegador contados nas visitas e quais exportações
          precisam de instruções, elevação ou previsão.
        </li>
        <li>
          A Imagem da rota com Início e destino ocultos deixa de fora tudo a até
          500 m de cada ponta, também onde a rota volta a passar perto delas, e
          não mostra mais a linha inteira numa rota curta ou com poucos pontos;
          o título não nomeia mais as pontas, e a mensagem sugerida deixa o link
          de fora.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-14">
      <h2><time datetime="2026-12-14">14 de dezembro de 2026</time></h2>
      <h3 data-kind="Added">Adicionado</h3>
      <ul>
        <li>
          Um endereço que não existe no site mostra uma página não encontrada,
          com a Navi segurando um mapa e Planejar uma rota, em português ou
          inglês, em vez de uma linha de texto.
        </li>
        <li>
          A ajuda abre Criar uma rota com a Navi, a mascote do Nautavo, que
          acena uma vez quando aparece na tela e depois fica parada; com
          movimento reduzido, ela não se mexe.
        </li>
        <li>
          Rotas salvas sem nenhuma rota mostram a Navi e para que serve a seção.
        </li>
      </ul>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          O e-mail do código de entrada mostra o código em uma caixa grande, com
          a Navi ao lado do título, e fica legível com imagens bloqueadas.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-13">
      <h2><time datetime="2026-12-13">13 de dezembro de 2026</time></h2>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          Percorrer a rota agora é Simular percurso, e no celular Simular e
          Navegar mostram o ícone com o nome ao lado do nome da rota enquanto
          cabem, depois o ícone e o nome de Navegar com o ícone de Simular,
          depois os dois ícones, sem tirar espaço do nome da rota. Uma simulação
          avisa ao abrir que não usa a localização.
        </li>
        <li>
          No celular, as ferramentas do mapa ocupam menos espaço: também com o
          celular deitado, Mais ferramentas do mapa (…) reúne Tela cheia, Ver
          rota e Bloquear edição, e Desfazer e Refazer só aparecem quando há uma
          alteração para desfazer ou refazer, sem mover as outras ferramentas.
        </li>
        <li>
          No celular, Desfazer e Refazer só aparecem quando disponíveis, entre
          Camadas e análises e Mais ferramentas do mapa. A bússola aparece por
          último quando o mapa está girado. Mais ferramentas do mapa reúne Tela
          cheia, Ver rota e Bloquear edição.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          No celular em pé, o botão de créditos do mapa fica na borda direita,
          logo acima do painel da rota, e o acompanha quando ele se move,
          passando para o lado das ferramentas do mapa só onde ficaria perto
          demais delas; com o painel aberto, ficava ao lado delas mesmo com
          espaço sobrando.
        </li>
        <li>
          Pelo teclado, Desfazer ou Refazer usado pela última vez passa o foco
          para o outro, ou para Bloquear edição ou um campo de ponto quando
          nenhum dos dois sobra, em vez de perdê-lo.
        </li>
        <li>
          No celular deitado, Exportar abre como um cartão sobre o painel da
          rota, com título e Fechar, e Baixar fica à vista mesmo nas telas mais
          baixas; as outras opções rolam abaixo dele.
        </li>
        <li>
          No celular deitado, o campo de um ponto continua à vista enquanto você
          digita ou cola nele, em vez de subir para baixo do topo do painel
          quando o resumo da rota sai.
        </li>
        <li>
          As sugestões de lugares no menu de um ponto mostram o nome inteiro, na
          largura toda do menu, com a distância ao lado do endereço logo abaixo;
          nomes longos ficavam reduzidos a poucas letras em celulares estreitos
          e ao lado do painel da rota com o celular deitado.
        </li>
        <li>
          Minha conta mostra o ícone de perfil do botão Conta ao lado do seu
          endereço, em vez da primeira letra dele.
        </li>
        <li>
          No computador, o título de uma rota sem nome mostra as pontas geradas
          no idioma da página (Início → Volta ao início), em vez de em inglês.
        </li>
        <li>
          A parte da rota de cada tipo nas legendas de Pavimento e Acostamento e
          na rota impressa só mostra 100% ou 0% quando cobre a rota toda ou nada
          dela: quase toda aparece como >99%, um trecho curto como &lt;1%, igual
          no papel e no mapa.
        </li>
        <li>
          No celular deitado, as ferramentas do mapa não encostam mais no painel
          da rota aberto: onde o mapa ao lado dele é estreito demais para uma
          fileira, elas ocupam duas, e os avisos do mapa e Camadas e análises
          passam para baixo delas.
        </li>
        <li>
          No celular deitado, Camadas e análises abre inteiro ao lado do painel
          da rota, aberto ou recolhido, em vez de ficar em parte atrás dele ou
          fora da tela, e rola até a última opção em telas baixas.
        </li>
        <li>
          No celular, o botão de créditos do mapa não atravessa mais as
          ferramentas do mapa nem some atrás do painel da rota por um instante
          ao abrir ou recolher o painel.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-11">
      <h2><time datetime="2026-12-11">11 de dezembro de 2026</time></h2>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          Os tiles de relevo e curvas de nível do mapa Topográfico agora também
          vêm pelo servidor do Nautavo, que os pede ao Amazon S3 sem o seu
          endereço IP e os guarda no cache da Cloudflare, sem nada de quem
          pediu. Se esse servidor falhar, ou já tiver servido a sua cota de
          tiles do dia, o app pede os tiles diretamente ao Amazon S3 pelo resto
          da visita.
        </li>
        <li>
          As rotas, a conferência de trilhas importadas com as vias, os dados
          das vias e o caminho de volta durante a navegação agora também passam
          pelo servidor do Nautavo, que consulta o OSRM e o Valhalla sem o seu
          endereço IP, no máximo uma vez por segundo para todos juntos, e guarda
          cada pedido de rota e a resposta por até 6 horas, sem nada de quem
          pediu; o caminho de volta a partir da sua posição nunca é guardado. Se
          esse servidor falhar, o app consulta o servidor de rotas diretamente
          uma vez.
        </li>
        <li>
          As buscas de endereço e os nomes de pontos movidos agora passam pelo
          servidor do Nautavo, que consulta o Nominatim sem o seu endereço IP e
          guarda cada resposta por até 7 dias, sem nada de quem buscou, para não
          repetir a mesma consulta. Se esse servidor falhar, o app consulta o
          Nominatim diretamente uma vez.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-10">
      <h2><time datetime="2026-12-10">10 de dezembro de 2026</time></h2>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          No computador, Entrar abre numa janela no centro da tela. Em celulares
          e tablets, continua na parte de baixo.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          Corrigido um alerta que desativava as sugestões do Bitwarden ao
          preencher o e-mail em Entrar no Chromium com mouse ou trackpad.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-09">
      <h2><time datetime="2026-12-09">9 de dezembro de 2026</time></h2>
      <h3 data-kind="Added">Novo</h3>
      <ul>
        <li>
          Uma conta opcional, num ícone de perfil ao lado das Configurações,
          sincroniza as suas rotas salvas e lugares favoritos entre os seus
          aparelhos. Você entra com um código enviado para o seu e-mail, sem
          senha; as preferências ficam em cada aparelho.
        </li>
        <li>
          Baixar meus dados da conta baixa o que a conta guarda como um arquivo
          de backup, e Excluir conta apaga a conta depois de duas confirmações.
        </li>
      </ul>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          A página de privacidade diz o que a conta opcional guarda e como pedir
          informações sobre os seus dados; os termos trazem as regras da conta,
          para maiores de 18 anos.
        </li>
        <li>
          Rotas salvas ficam só com Abrir e Excluir: os arquivos de uma rota
          aberta saem de Exportar. Exportar backup agora se chama Salvar backup.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-07">
      <h2><time datetime="2026-12-07">7 de dezembro de 2026</time></h2>
      <h3 data-kind="Added">Novo</h3>
      <ul>
        <li>A ajuda começa com um índice das seções.</li>
        <li>
          As Configurações dizem para que servem Backup e Serviços, numa linha
          abaixo de cada título.
        </li>
        <li>
          Atenção na navegação: um chip sobre o mapa avisa um trecho íngreme ou
          sem asfalto a menos de 1 km à frente, e quanto falta dele enquanto
          você está nele, a partir das inclinações e do pavimento que o
          planejador já carregou. Ele não é falado e não muda as instruções.
        </li>
        <li>
          Atenção na rota impressa: os trechos na ordem da rota, com onde cada
          um começa, a extensão e o horário de passagem, a partir do que já foi
          carregado. A folha de impressão avisa quando pavimento, travessias e
          acostamento ainda não foram carregados.
        </li>
        <li>
          Atenção em Camadas do mapa: inclinações fortes, vias sem asfalto, o
          escuro e trechos sem dados de pavimento numa só coloração da rota, a
          partir das análises de Inclinação, Pavimento e Luz do dia, com cada
          tipo contado e enquadrado no mapa.
        </li>
      </ul>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          Importar GPX, FIT ou TCX é sempre o último botão da barra de ações,
          antes e depois de planejar uma rota; saiu de Rotas salvas e do menu
          Mais ações do celular.
        </li>
        <li>
          No computador, o nome da rota é o título do resumo: clique nele para
          editar. Sem nome, ele mostra o início e o destino da rota.
        </li>
        <li>
          No celular, Percorrer a rota é um botão de reproduzir ao lado de
          Navegar.
        </li>
        <li>O menu Exportar avisa antes quando o arquivo vai sem elevação.</li>
        <li>
          O botão de baixar de uma rota salva diz GPX, o formato do arquivo.
        </li>
        <li>
          Os cursos TCX e FIT têm horários a partir da saída, como os do
          planejador, e não do momento do download.
        </li>
        <li>
          Atenção ganhou uma linha no painel da rota, abaixo da linha da viagem,
          com o que se sabe das inclinações fortes, vias sem asfalto e trechos
          no escuro da rota; um toque os mostra no mapa. Ela substitui os avisos
          de escuro e de vias sem asfalto.
        </li>
        <li>
          Camadas do mapa agora se chama Camadas e análises, já que as
          colorações da rota também ficam ali.
        </li>
        <li>
          A coloração de pontes, túneis e balsas agora se chama Travessias (era
          Passagens, a mesma palavra dos horários de passagem), e Backup tem um
          nome só.
        </li>
        <li>
          A ajuda não diz mais que o servidor de clima pode ser trocado nas
          Configurações, e nomeia as seções das Configurações como elas são.
        </li>
        <li>
          Amostras de clima onde as condições mudam: onde duas amostras vizinhas
          têm alertas diferentes, até 20 amostras a mais entre elas mostram onde
          a mudança acontece. Nada mais é pedido onde os alertas são os mesmos
          ao longo de toda a rota.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          Trilhas importadas ficam alinhadas às ruas em mais da sua extensão:
          onde o map matching perdeu a trilha por um momento, o resto dela não
          fica mais com o ruído do GPS.
        </li>
        <li>
          Percorrer a rota e Reproduzir atividade ficam mais fluidos em trilhas
          muito longas: o mapa não recebe mais a trilha inteira de novo enquanto
          a reprodução avança.
        </li>
        <li>
          No iPhone, a pinça não amplia mais a página do planejador em vez do
          mapa, e uma página que ficou ampliada, mesmo depois de recarregar,
          volta ao normal com a pinça.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-05">
      <h2><time datetime="2026-12-05">5 de dezembro de 2026</time></h2>
      <h3 data-kind="Added">Novo</h3>
      <ul>
        <li>
          Um × dentro do campo de um ponto apaga o texto; o × ao lado do campo
          continua removendo o ponto.
        </li>
        <li>
          Duas páginas de comparação: Nautavo e Komoot lado a lado, e o
          comparativo de planejadores de rotas (Nautavo, Komoot, Strava, Ride
          with GPS e Plotaroute). A ajuda leva às duas.
        </li>
        <li>
          Dois guias: como criar um arquivo GPX e como planejar uma rota de
          ciclismo. A ajuda leva aos dois.
        </li>
        <li>
          Páginas de Privacidade e Termos de uso, com links na ajuda: o que fica
          no aparelho, o que o app envia aos serviços e como as visitas são
          contadas.
        </li>
        <li>
          As visitas e o uso de cada recurso são contados com o PostHog, na
          União Europeia, sem cookies e sem identificar ninguém. Os endereços
          das páginas vão sem a rota; lugares, rotas e o que você digita nunca
          vão.
        </li>
      </ul>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          Quando você digita no campo de um ponto, Minha localização e Escolher
          no mapa dão lugar às sugestões e voltam quando o campo fica vazio. O
          menu do campo agora tem a largura do campo, com uma linha entre as
          duas opções.
        </li>
        <li>
          Salvar como favorito não está mais no menu do campo de um ponto:
          adicione favoritos com Adicionar favorito em Lugares favoritos.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          No iPhone, o primeiro toque em Início ou Destino não abre mais o menu
          do campo cortado acima da tela.
        </li>
        <li>
          Um servidor lento respondendo sobre a superfície, as travessias ou os
          acostamentos de uma rota não atrasa mais a próxima rota, importação ou
          conferência da trilha depois que a rota muda.
        </li>
        <li>
          Botões cujo rótulo muda agora passam o novo rótulo também aos leitores
          de tela e às dicas: Tentar novamente depois de uma rota que falhou,
          Reproduzir e Pausar numa reprodução e Recalcular rota durante a
          navegação, assim como a legenda da coloração da rota.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-04">
      <h2><time datetime="2026-12-04">4 de dezembro de 2026</time></h2>
      <h3 data-kind="Added">Novo</h3>
      <ul>
        <li>
          Quando o servidor de rotas está lento, o status avisa depois de 8
          segundos e oferece Cancelar; a resposta continua sendo esperada.
        </li>
        <li>
          Refazer, junto de Desfazer nas ferramentas do mapa, traz de volta uma
          alteração desfeita.
        </li>
      </ul>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          No celular em pé, Tela cheia, Ver rota e Bloquear edição ficam no
          botão … das ferramentas do mapa, o que abre espaço para Refazer.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          Uma mudança na rota enquanto o servidor de rotas está lento não espera
          mais a resposta lenta do cálculo da rota.
        </li>
        <li>
          Um servidor lento não atrasa mais a próxima rota depois de uma nova
          importação ou mudança de rota, seja na conferência da trilha, nas
          direções de uma trilha importada, na comparação de desvio ou na
          atualização das direções de uma rota salva antiga; encerrar a
          navegação também não deixa mais um recálculo lento no caminho.
        </li>
        <li>Percorrer a rota reproduz trilhas longas com mais fluidez.</li>
        <li>
          Um arquivo importado mantém os nomes do início e do fim, então uma
          rota exportada e importada de novo os mostra no lugar das coordenadas
          e não ganha paradas que não tinha.
        </li>
        <li>
          Uma parada sem nome mostra suas coordenadas, também depois de Desfazer
          e Refazer; só as paradas automáticas de uma trilha importada mostram
          seu lugar na rota.
        </li>
        <li>
          Um arquivo compactado com mais de 10 MB dentro é recusado na hora,
          mesmo quando declara um tamanho menor; um válido que declara o tamanho
          errado agora abre inteiro.
        </li>
        <li>
          Uma atividade gravada longa abre segundos mais rápido: a coloração por
          velocidade não deixa mais a página parada.
        </li>
        <li>
          Uma trilha longa importada com elevação gravada não deixa mais a
          página parada por segundos depois de aparecer.
        </li>
        <li>
          O menu do ponto no mapa não fecha mais sozinho quando o mapa termina
          de carregar.
        </li>
        <li>
          A maior frequência cardíaca, cadência e potência de uma atividade
          gravada não contam mais as leituras feitas com você parado, como as
          médias.
        </li>
        <li>Salvar rota cabe no botão com o celular deitado.</li>
        <li>
          A velocidade de uma gravação com mais de 10 segundos entre os pontos
          não fica mais em 0.
        </li>
        <li>O leitor de tela avisa quando a rota fica pronta.</li>
        <li>
          Rotas GPX criadas por programas da Garmin seguem o caminho detalhado,
          em vez de linhas retas entre as paradas.
        </li>
      </ul>
    </section>
    <section data-release="2026-12-03">
      <h2><time datetime="2026-12-03">3 de dezembro de 2026</time></h2>
      <h3 data-kind="Added">Novo</h3>
      <ul>
        <li>
          Um aviso abaixo da linha da viagem quando evitar vias sem asfalto
          deixa a rota muito mais longa: diz quanto, e um toque permite essas
          vias.
        </li>
        <li>
          Um aviso quando a rota usa balsa, que um toque mostra no mapa, e Pegue
          a balsa nas instruções.
        </li>
      </ul>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          Os nomes no mapa ficaram mais fáceis de ler: brancos com contorno
          escuro no Satélite, e rios, lagos, mares e trilhas mais escuros nos
          outros mapas, também na navegação.
        </li>
        <li>
          Os avisos de elevação estimada e de arquivo salvo sem elevação ficaram
          mais curtos.
        </li>
        <li>
          No computador, a Elevação aberta diminui o mapa em vez de cobri-lo,
          então a rota inteira continua à vista, com um gráfico mais alto e os
          números ao lado.
        </li>
        <li>
          No computador, Percorrer a rota é um botão ao lado do nome da rota, em
          vez de um texto solto acima de Nome da rota.
        </li>
        <li>
          As rotas usam mais vezes uma balsa curta em vez de uma volta longa
          pela estrada.
        </li>
        <li>
          A primeira rota da página é enquadrada no mapa assim que é calculada,
          quando os pontos foram digitados ou buscados. Pontos marcados no mapa
          mantêm a vista, a não ser que parte da rota fique escondida. Edições
          seguintes não movem o mapa.
        </li>
        <li>
          As Configurações têm novo visual: cada grupo é um cartão, com o nome à
          esquerda e a escolha ou a chave à direita. Navegação fica logo acima
          de Cópia de segurança, a opção de região está em Mapa e pontos como
          Abrir perto de mim, e as explicações saíram.
        </li>
      </ul>
      <h3 data-kind="Removed">Removido</h3>
      <ul>
        <li>
          As Configurações não têm mais Avançado: o app escolhe os servidores e
          as imagens de satélite, sempre as EOX 2025, as mais recentes, e o
          editor JSON saiu. Um link ou uma rota salva que indica outros
          servidores abre com os do app.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          Os valores mostrados ao reproduzir uma atividade preenchem cada linha
          por igual, e a hora com AM ou PM cabe no lugar.
        </li>
        <li>
          Nos celulares mais estreitos, Salvar rota não passa mais das bordas do
          botão.
        </li>
        <li>
          Os pontos de interesse de um arquivo importado viram paradas na ordem
          em que a trilha passa por eles, em vez da ordem do arquivo. Os que
          ficam a mais de 1 km da trilha são deixados de fora, e o resumo diz
          quantos.
        </li>
        <li>
          Serviços, nas Configurações, mostra Recusada, e o motivo, quando o
          serviço funciona mas não pôde atender ao pedido, como uma rota com um
          ponto longe de qualquer via. Antes mostrava Falhou, como se o serviço
          estivesse fora do ar.
        </li>
        <li>
          Um GPX importado recebe o nome do arquivo ou da trilha, nunca o do
          primeiro ponto de interesse, e um ponto com coordenadas vazias é
          recusado em vez de cair em 0, 0.
        </li>
        <li>
          Mover um ponto com nome de lugar, pelo marcador ou no mapa, não mantém
          mais o nome antigo: o ponto mostra as novas coordenadas na hora e,
          depois, o nome da rua ou do lugar em que está agora, quando houver. A
          lista, o link, a rota salva e os arquivos exportados concordam.
        </li>
        <li>
          Os arquivos de uma rota invertida, reordenada ou transformada em ida e
          volta chamam as pontas de Início e Destino pela posição atual, em vez
          de pela posição em que começaram.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-30">
      <h2><time datetime="2026-11-30">30 de novembro de 2026</time></h2>
      <h3 data-kind="Added">Novo</h3>
      <ul>
        <li>
          Serviços, nas Configurações: para rotas, busca, clima e mapa, o último
          resultado que esta página recebeu de cada serviço (respondeu, falhou
          com o código HTTP, passou do limite com a espera, ou sem conexão), se
          a última rota veio do servidor reserva, os pedidos feitos e o limite
          que cada serviço publica, com o orçamento de coordenadas do Open-Meteo
          em barras. Só o que a página já pediu: nada a mais é pedido, salvo ou
          enviado.
        </li>
        <li>
          Acostamento, em Colorir a rota: os trechos da rota com acostamento
          mapeado no OpenStreetMap, em verde, com a parte da rota que ocupam. O
          resto aparece como não informado, nunca como sem acostamento, porque o
          mapa raramente diz que uma via não tem um. Usa o mesmo pedido do
          Pavimento e das Passagens, e o livreto impresso também mostra essa
          parte.
        </li>
        <li>
          Evitar vias sem asfalto, nas Opções da viagem e ligada por padrão,
          como Preferir vias principais: a rota evita as vias sem asfalto
          mapeadas no OpenStreetMap quando consegue, e desligá-la fica no link
          da rota e nas rotas salvas. Vias sem pavimento mapeado contam como
          asfaltadas, e o início e o fim ainda podem ficar numa delas. Quando a
          rota teve de ser calculada sem a opção, um aviso abaixo da linha da
          viagem diz isso e mostra a coloração Pavimento.
        </li>
        <li>
          Passagens, em Colorir a rota: as pontes, os túneis e as balsas da rota
          desenhados no mapa, com um ícone sobre a linha em cada túnel, balsa,
          pedágio, portão e fronteira. A legenda conta cada tipo com a extensão
          das pontes, túneis e balsas, e um toque num deles mostra onde estão no
          mapa. Usa o mesmo pedido do Pavimento, feito uma vez só para os dois,
          e o livreto impresso também as lista.
        </li>
        <li>
          O perfil de elevação passa reto pelos túneis e pelas pontes, da
          entrada à saída, em vez de subir o morro acima de um túnel ou descer o
          vale sob uma ponte; assim o ponto mais alto, a subida, as subidas e a
          coloração de Inclinação são os da via. Abrir a Elevação busca esses
          dados com o mesmo pedido do Pavimento e das Passagens.
        </li>
        <li>
          Imprimir rota, no menu Exportar: um PDF da rota para papel A4, feito
          no aparelho e compartilhado ou baixado. Livreto imprime frente e verso
          e dobra ao meio num livreto A5; Bolso põe 8 páginas pequenas numa
          folha que você dobra, corta uma vez e dobra em livrinho. Traz o mapa,
          a distância, o tempo, a chegada e a subida, o perfil de elevação com
          as subidas, os pontos da rota com os horários de passagem, o nascer e
          o pôr do sol, o passo a passo, o clima no caminho com a direção do
          vento, pauta para anotações e um QR code com o link da rota. O mapa
          pode ser em cinza, só o traçado ou colorido.
        </li>
      </ul>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          Mudar Preferir vias principais ou Evitar vias sem asfalto calcula a
          rota de novo na hora; antes, Preferir vias principais só valia na
          próxima mudança da rota. As Opções da viagem fechadas mostram as
          opções de vias numa linha própria, abaixo da partida e da velocidade,
          e Colorir a rota lista suas seis escolhas em duas colunas. Nas Opções
          da viagem, Partida automática e as opções de vias, em Vias e cada uma
          com seu ícone, são interruptores. As Opções da viagem fechadas e seus
          avisos dividem um só cartão: a partida e a velocidade, as opções de
          vias abaixo delas, e cada aviso, como a distância no escuro, numa
          linha própria com o conselho embaixo.
        </li>
        <li>
          O menu Exportar ficou mais curto: GPX, TCX e FIT são um só arquivo da
          rota, escolhido num seletor que lembra a última escolha, seguido de
          Copiar link, Imagem da rota e Imprimir rota, cada um numa linha. No
          celular em pé, ele abre da parte de baixo da tela, como as Camadas do
          mapa.
        </li>
        <li>
          A legenda de uma coloração da rota fica sempre numa linha sobre o
          mapa: quando os tipos não cabem, ela mostra o ícone e o nome da
          coloração, e um toque abre a lista.
        </li>
        <li>
          A mensagem depois de excluir uma rota salva ou um lugar favorito some
          junto com o botão Desfazer, após 8 segundos.
        </li>
        <li>
          Ajuda, Novidades e GitHub ficam centralizados abaixo do painel também
          no computador, como no celular.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          As Opções da viagem fechadas mostram a data de uma partida daqui a uma
          semana ou mais, ou no passado, como 16/12 15:30, em vez de só o dia da
          semana, que podia ser de qualquer semana.
        </li>
        <li>
          O aviso de escuro não sugere mais uma partida no escuro, ou no dia
          anterior, para uma viagem mais longa que a luz do dia na sua
          velocidade: diz que nenhuma partida evita o escuro.
        </li>
        <li>
          A mensagem de uma coloração da rota, como Pavimento ou Passagens
          indisponíveis para uma rota muito longa, quebra dentro do mapa no
          celular em vez de passar da borda da tela, e diz apenas que a rota é
          longa demais.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-29">
      <h2><time datetime="2026-11-29">29 de novembro de 2026</time></h2>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          Atualizar rota sempre atualiza a rota salva que está na tela, mesmo
          com o nome mudado, em vez de salvar uma segunda rota e manter a
          primeira.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-28">
      <h2><time datetime="2026-11-28">28 de novembro de 2026</time></h2>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          No celular, arrastar um ponto para baixo a partir do alto do painel da
          rota o leva aonde você solta; antes, a lista podia rolar para cima sob
          o dedo e o ponto voltava ao lugar.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-27">
      <h2><time datetime="2026-11-27">27 de novembro de 2026</time></h2>
      <h3 data-kind="Added">Novo</h3>
      <ul>
        <li>
          Imagem da rota, no menu Exportar, e Compartilhar imagem, numa
          atividade gravada: uma imagem para mensagens e redes sociais, no
          tamanho de feed (4:5) ou stories (9:16), feita no aparelho e enviada
          pela folha de compartilhamento do sistema ou baixada. A rota vira um
          cartão de embarque com o mapa, onde o início e o destino ficam
          marcados e as paradas são pontos pequenos, o dia, a partida e a
          chegada prevista, a distância, a subida e o tempo de viagem, o clima
          no caminho e as subidas, com o link na mensagem; a atividade mostra o
          mapa colorido pela velocidade, os valores e o tempo em cada faixa de
          velocidade, frequência cardíaca, cadência e potência. Você escolhe o
          que mostrar, e esconder o início e o fim tira os primeiros e os
          últimos 500 m.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-26">
      <h2><time datetime="2026-11-26">26 de novembro de 2026</time></h2>
      <h3 data-kind="Added">Novo</h3>
      <ul>
        <li>
          Baixar TCX com curvas e Baixar FIT com curvas, no menu Exportar: um
          curso TCX ou FIT para aparelhos GPS e relógios que avisam as curvas,
          com o trajeto completo e um ponto em cada curva e em cada ponto da
          rota. Uma trilha importada antes busca as curvas, como o Itinerário
          faz. Baixar GPX não muda.
        </li>
      </ul>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          A navegação aparece como experimental: o aviso inicial diz que ela
          ainda está em teste e pode errar, principalmente sem sinal, e para
          trajetos longos oferece exportar a rota para um app de navegação.
        </li>
        <li>
          O planejador vazio mostra os jeitos de começar um plano: escolher o
          início no mapa com a mira, importar um arquivo GPX, FIT ou TCX, abrir
          uma rota salva ou usar ou adicionar um lugar favorito. Salvar rota,
          Exportar e as outras ações da rota aparecem quando há uma rota.
        </li>
        <li>
          Abaixo do resumo da rota, abas mostram Pontos, Itinerário, Clima e
          Elevação, uma de cada vez, no lugar de uma lista de seções fechadas;
          cada uma continua carregando seus dados só quando você a abre. No
          computador, Elevação abre numa faixa sob o mapa, da largura do mapa,
          pelo seu botão ou por Mostrar na Subida. Percorrer a rota fica em Mais
          ações no celular e abaixo das ações da rota no computador.
        </li>
        <li>O botão de créditos do mapa ficou menor.</li>
        <li>
          No celular, a folha da rota se move arrastando o próprio painel, não
          só a alça.
        </li>
        <li>
          Pavimento aparece só no mapa, pela sua coloração da rota, cuja legenda
          agora mostra a parte da rota de cada pavimento. Luz do dia também
          deixa de ter seção própria: quando parte da viagem cai no escuro, um
          aviso abaixo da linha da viagem diz quanto e quando sair, e um toque
          mostra os trechos no escuro no mapa.
        </li>
        <li>
          Camadas do mapa mostra os mapas base lado a lado, com uma pequena
          prévia, depois as cores da rota e as marcas da rota como chaves liga e
          desliga. No celular em pé, abre a partir do rodapé da tela e cabe sem
          rolar.
        </li>
        <li>
          As ações da rota põem o planejamento em primeiro lugar: Salvar rota e
          Exportar são os botões principais, no celular e no computador. Salvar
          rota pede o nome da rota numa janela própria, e Exportar abre um menu
          com Baixar GPX, os cursos TCX e FIT com curvas e Copiar link, cada um
          dizendo para que serve. No celular, Navegar passa para o resumo da
          rota, ao lado do início e do fim; no computador, Importar fica abaixo
          de Rotas salvas.
        </li>
        <li>
          O resumo da rota traz no topo o nome da rota, ou o início e o fim, e
          mostra Distância, Subida e Chegada, com o tempo da viagem embaixo da
          chegada. A subida aparece quando você toca em Mostrar, que carrega a
          elevação como abrir a Elevação faz, e continua nas rotas seguintes; um
          arquivo com elevação gravada a mostra na hora.
        </li>
        <li>
          Quando a rota aparece, Opções da viagem se fecha numa linha com a
          partida, a velocidade e Vias principais; toque nela para mudá-las.
        </li>
        <li>
          O seletor de idioma sai do cabeçalho e vai para o topo das
          Configurações, que mostram Navegação depois da Cópia de segurança,
          abaixo das configurações de planejamento, com nomes mais curtos para
          as opções.
        </li>
      </ul>
      <h3 data-kind="Removed">Removido</h3>
      <ul>
        <li>
          As Configurações não têm mais Adicionar à tela inicial; o menu do
          próprio navegador ainda pode colocar o Nautavo na tela inicial.
        </li>
        <li>
          O Nautavo não abre mais sem conexão: ele não guarda mais uma cópia de
          si para uso sem internet, e o navegador que guardou uma a apaga na
          próxima visita. Uma página já aberta continua funcionando sem conexão
          como antes, e uma recarga durante a navegação a continua quando a
          conexão volta.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-25">
      <h2><time datetime="2026-11-25">25 de novembro de 2026</time></h2>
      <h3 data-kind="Added">Novo</h3>
      <ul>
        <li>
          Os arquivos GPX, TCX e FIT baixados incluem a altitude de cada ponto
          quando a página já a tem: a gravada no arquivo importado, ou o perfil
          carregado ao abrir a Elevação. Nada mais é consultado para isso; um
          arquivo salvo sem ela avisa, e diz como incluí-la.
        </li>
      </ul>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          Calcular rota aparece só quando faz algo: como Tentar novamente depois
          de um cálculo que falhou, e numa trilha importada, que ele volta a
          ajustar às vias. A rota continua sendo calculada sozinha após cada
          mudança.
        </li>
        <li>
          Com Preferir vias principais, o resumo conta as vias locais que restam
          na rota com o comprimento (15 trechos em vias locais · 6,2 km), numa
          linha neutra em vez de um aviso, e um ponto da rota colocado longe de
          uma via diz a que distância está e que a rota usa a via mais próxima;
          vira aviso só acima de 500 m.
        </li>
        <li>
          Os cartões de clima não dão mais alerta de chuva para chuva fraca
          apenas provável: abaixo de 1 mm por hora, uma chance alta de chuva
          aparece como Garoa provável, na cor neutra do cartão.
        </li>
        <li>
          O português usa Elevação para a elevação em todos os textos, como a
          seção Elevação.
        </li>
        <li>
          Rotas salvas, lugares favoritos e backups agora usam o nome Nautavo.
          Rotas e lugares salvos antes desta mudança, e backups exportados antes
          dela, não passam para a versão nova: salve-os de novo.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          Os rótulos do ponto mais alto e mais baixo do perfil de elevação ficam
          dentro do mapa perto das bordas, em vez de cortados.
        </li>
        <li>
          No computador, um clique no mapa não move mais o início de uma rota
          com todos os pontos definidos: ele define o próximo ponto vazio, ou o
          ponto cujo número você escolheu na lista, e a dica no mapa só aparece
          quando um clique definiria um ponto.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-24">
      <h2><time datetime="2026-11-24">24 de novembro de 2026</time></h2>
      <h3 data-kind="Added">Novo</h3>
      <ul>
        <li>
          Arraste a linha da rota para adicionar uma parada: uma alça aparece na
          linha sob o ponteiro, ou onde você toca nela numa tela de toque, e
          arrastá-la ou tocá-la adiciona uma parada entre os dois pontos daquele
          trecho da rota, então a rota passa pela via que você escolher sem
          precisar adicionar uma parada e movê-la na lista. Com três pontos ou
          mais, um ponto também sai da rota pelo mapa: arraste-o até a lixeira
          que aparece embaixo do mapa, ou toque nele (clique direito no
          computador) e escolha Remover; Desfazer o traz de volta.
        </li>
        <li>
          As instruções mostram a rodovia e o primeiro destino da placa da via
          onde ela está mapeada, como RJ-071 em direção a Ilha do Governador, no
          Itinerário, na lista das próximas curvas e no topo da navegação, então
          acessos e bifurcações sem nome de via dizem para onde levam. As
          instruções faladas não mudam.
        </li>
        <li>
          Quando a navegação começa numa via que a rota percorre mais de uma
          vez, como no meio de uma rota de ida e volta, e não dá para saber para
          que lado você vai, ela pergunta, mostrando o próximo ponto da rota e a
          distância restante de cada sentido; quando você começa a se mover, o
          sentido do deslocamento responde sozinho. Antes, ela seguia o primeiro
          sentido, e as indicações podiam ser as do outro.
        </li>
      </ul>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          Durante a navegação, ao percorrer a rota ou ao reproduzir uma
          atividade, a sua posição é um ponto verde com um cone apontando o
          caminho, nas cores do Nautavo, em vez de uma seta azul.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          No Chrome e no Brave do iPhone e do iPad, as páginas do Nautavo não
          dizem mais que a conexão não é segura. A conexão sempre foi segura;
          duas coisas confundiam esses navegadores: um cabeçalho de segurança
          que isola a página de outras janelas, agora retirado, e páginas
          entregues pela cópia guardada para uso sem internet, que não é mais
          guardada.
        </li>
        <li>
          Durante a navegação, o caminho à frente fica sempre por cima do já
          percorrido, então numa via que a rota usa nos dois sentidos ele não
          some mais sob o cinza; de perto, as duas passagens aparecem lado a
          lado, como no mapa de planejamento, e com a rota inteira na tela as
          linhas ficam mais finas e o percorrido mais claro.
        </li>
        <li>
          Um menu de ponto aberto no mapa logo depois de a página abrir, com o
          botão direito ou pelo teclado, continua aberto; antes, o mapa ainda
          podia se mover para a sua região aproximada e fechá-lo.
        </li>
        <li>
          Durante a navegação, a distância até a próxima curva e a distância
          restante não ficam mais até 30 m atrasadas em relação à sua posição.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-23">
      <h2><time datetime="2026-11-23">23 de novembro de 2026</time></h2>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          O Itinerário mostra a instrução de cada passo em uma linha própria,
          com a via e sua distância embaixo, então no celular um nome de via
          longo não esconde mais a instrução nem a distância.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          Um número e sua unidade, como 1.308 m ou 18 min, ficam sempre juntos
          na mesma linha.
        </li>
        <li>
          Quando um segundo arquivo não pôde ser importado enquanto o primeiro
          ainda era conferido com as ruas, o erro agora continua à vista; antes,
          a mensagem do primeiro arquivo o substituía.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-21">
      <h2><time datetime="2026-11-21">21 de novembro de 2026</time></h2>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          O zoom do mapa na navegação, ao percorrer a rota ou reproduzir uma
          atividade funciona como no planejador: a pinça ou o toque duplo
          ampliam em volta dos dedos, e um toque com dois dedos afasta. Ao
          soltar, o mapa volta para a sua posição e continua seguindo você.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          No iPhone, um toque seguido de tocar e segurar, como ao dar zoom no
          mapa com um dedo ou arrastar um ponto logo depois de tocar nele, não
          abre mais a lupa do navegador sobre o mapa, os pontos, a atividade ou
          a tela de navegação.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-20">
      <h2><time datetime="2026-11-20">20 de novembro de 2026</time></h2>
      <h3 data-kind="Added">Novo</h3>
      <ul>
        <li>
          Atividades gravadas: importar um arquivo GPX, FIT ou TCX com horários
          gravados, como uma atividade de ciclocomputador, relógio ou app, abre
          a atividade separada da rota que você está planejando, com a
          distância, o tempo em movimento e o total, as velocidades média e
          máxima e a frequência cardíaca, a cadência, a potência e a temperatura
          que o arquivo tiver. Gráficos de altitude, velocidade, frequência
          cardíaca, cadência e potência dividem um cursor que mostra o ponto no
          mapa, o mapa marca a velocidade máxima, a maior frequência cardíaca e
          o ponto mais alto, e Camadas do mapa colore o trajeto pela velocidade,
          frequência cardíaca, potência ou inclinação, em cinco faixas da
          própria atividade. Reproduzir atividade reproduz no ritmo gravado (de
          1× a 300× do tempo real), com o relógio gravado e os valores que você
          escolher mostrar, inclusive altitude, inclinação, subida acumulada e
          equilíbrio de potência esquerda/direita, avisando a velocidade máxima
          e a maior frequência cardíaca, cadência, potência e altitude quando
          passa por elas e pulando paradas de um minuto ou mais; Usar como rota
          importa como rota, como antes. A atividade é lida só no aparelho e não
          é salva nem enviada.
        </li>
        <li>
          A lista das próximas curvas durante a navegação começa pela via em que
          você está, destacada, com a etapa do trajeto (Etapa 2 de 6).
        </li>
      </ul>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          Com o celular deitado, a navegação e Percorrer a rota ocupam a tela
          com o mapa e mostram as instruções em dois cards à esquerda, as
          próximas conversões em cima e o tempo com Sair (ou os controles da
          reprodução) embaixo, com o mapa à vista entre eles; a alça do card de
          baixo abre a lista das próximas curvas. O painel do planejador passa
          para a esquerda do mapa em vez de cobrir a metade de baixo, com a
          distância e o tempo da rota e Navegar sempre à vista. Percorrer a rota
          não mantém mais o formato estreito de um celular numa janela larga, e
          o rótulo Reprodução não cobre mais o mapa: o botão de reproduzir, o
          controle de posição e a chegada já mostram a reprodução.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          No celular, tocar numa sugestão de endereço define só aquele ponto;
          antes, o toque podia também apertar o botão que ficava sob o dedo
          quando a lista fechava, como Inverter, que levava o endereço para a
          outra ponta da rota.
        </li>
        <li>
          No celular, tocar na alça do painel inferior só o abre ou fecha;
          antes, o mesmo toque podia também abrir ou fechar uma seção do painel
          da rota, ou tocar no mapa, que ficava sob o dedo.
        </li>
        <li>
          Na lista das próximas curvas durante a navegação, as conversões à
          direita mostram uma seta para a direita; mostravam uma para a
          esquerda.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-19">
      <h2><time datetime="2026-11-19">19 de novembro de 2026</time></h2>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          O nome é escrito Nautavo, com N maiúsculo, nos títulos das páginas e
          em todos os textos; o logotipo não muda. Um valor desconhecido aparece
          como hífen.
        </li>
        <li>
          Quando a conexão volta, o clima, a elevação, o pavimento e as direções
          do Itinerário que não puderam carregar sem ela carregam uma vez
          sozinhos, avisando enquanto isso, em vez de mostrar um erro com Tentar
          de novo.
        </li>
        <li>
          Num computador sem processador gráfico, ou com um que o navegador não
          usa, o mapa é desenhado em resolução padrão para continuar fluido;
          telas com processador gráfico não mudam.
        </li>
        <li>
          Os arquivos GPX baixados não citam mais um meio de transporte nas
          palavras-chave, só Nautavo.
        </li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          Áreas do mapa que não carregaram enquanto a conexão estava fora, como
          depois de mover o mapa sem conexão, carregam quando ela volta, no
          planejador e durante a navegação, em vez de ficarem em branco; uma
          navegação iniciada sem conexão também recebe o mapa quando ela volta.
        </li>
        <li>
          Nas Configurações, um endereço de servidor via HTTP simples é recusado
          ao aplicar no nautavo.com, que só se conecta a servidores HTTPS, em
          vez de ser aceito e depois falhar em cada pedido; o Nautavo rodando no
          seu próprio computador ainda aceita um servidor nele.
        </li>
        <li>
          Durante parte do dia 18 de novembro, a Cloudflare, que hospeda o site,
          adicionou seu script de estatísticas de visitantes às páginas do
          nautavo.com por uma configuração da hospedagem, contra a promessa de
          não ter estatísticas; a configuração foi desligada no mesmo dia, e a
          política de segurança do site agora bloqueia scripts assim.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-18">
      <h2><time datetime="2026-11-18">18 de novembro de 2026</time></h2>
      <h3 data-kind="Added">Novo</h3>
      <ul>
        <li>
          Durante a navegação, um aviso diz quando o sol se põe ou nasce antes
          da chegada, dentro de uma hora (Sol se põe em 40 min), calculado no
          aparelho, sem nenhum pedido; com a voz ligada, o pôr do sol é falado
          uma vez, 30 minutos antes.
        </li>
        <li>
          Lugares favoritos: escolha Salvar como favorito no menu do campo de um
          ponto, ou Adicionar favorito em Lugares favoritos, dê um nome e
          escolha o ícone (Casa, Trabalho ou Favorito), e depois use o lugar no
          menu de qualquer ponto, com o endereço e a distância, sem busca e sem
          conexão; edite ou exclua em Lugares favoritos. O backup agora inclui
          os favoritos; backups antigos continuam importando.
        </li>
        <li>
          Durante a navegação, toque ou arraste para cima a barra inferior, uma
          folha com alça como o painel da rota, para ver as próximas curvas e os
          pontos da rota, com as distâncias e os horários de chegada; a
          navegação continua por baixo.
        </li>
        <li>
          Instruções faladas durante a navegação, desligadas por padrão: ligue
          no aviso inicial, nas Configurações ou no botão de alto-falante da
          tela de navegação, e a própria voz do celular fala cada curva adiante,
          a chegada, a saída da rota e um recálculo, no idioma da interface, sem
          nenhuma consulta.
        </li>
        <li>
          Se a página recarregar durante a navegação (o celular descartando a
          aba, uma atualização sem querer), ela oferece continuar na mesma rota
          com um toque, mesmo sem conexão; para isso esta aba guarda a rota e a
          distância percorrida, nunca a sua posição, até você encerrar a
          navegação, chegar ou depois de 30 minutos.
        </li>
        <li>
          Trajetos importados seguem a rua realmente percorrida: depois da
          importação, o trajeto é alinhado às ruas onde elas o acompanham de
          perto, sem o ruído e as falhas do GPS, com Manter a trilha gravada
          para desfazer, e trechos que nenhuma rua acompanha aparecem listados e
          destacados no mapa como lugares onde a rota não pode ser seguida
          exatamente.
        </li>
        <li>
          Gire o mapa do planejador com dois dedos, como o mapa da navegação já
          gira (uma pinça com pouco giro só amplia), ou no computador arrastando
          com o botão direito ou com Ctrl. Uma bússola abaixo das ferramentas do
          mapa aparece com o mapa girado e volta o norte para cima; rótulos e
          marcadores ficam em pé, e Ver rota mantém o giro.
        </li>
        <li>
          O campo de um ponto abre um menu com Minha localização (sua posição
          exata) e Escolher no mapa (mova o mapa sob um marcador fixo e
          Confirme); as sugestões de lugares mostram o nome, o resto do endereço
          e a distância até o ponto anterior ou seguinte.
        </li>
        <li>
          Mover um ponto no mapa ficou preciso em telas de toque: enquanto você
          arrasta um marcador, uma lupa acima do dedo mostra o ponto exato sob
          ele. Em Configurações, Mover pontos no mapa pode ser Tocar e mover o
          mapa: toque num marcador, mova o mapa sob um marcador fixo e Confirme.
        </li>
        <li>
          Velocidade na navegação: um selo redondo mostra a sua velocidade atual
          (0 parado), e o tempo restante e a chegada começam pela sua velocidade
          média e passam a seguir a média da própria viagem, com as paradas, nos
          primeiros 10 minutos. A Simular navegação mostra o relógio da viagem
          ao lado de Reprodução.
        </li>
        <li>
          Navegar, no celular: siga a rota na tela com sua posição ao vivo, a
          próxima conversão e sua rua, a conversão seguinte, a distância e o
          tempo restantes e o horário de chegada, num mapa que gira com a
          direção do deslocamento, ou com a bússola, corrigida para o norte
          verdadeiro, quando você para, e mantém a tela acesa. Faça pinça, toque
          duas vezes ou toque duas vezes e arraste para ampliar, arraste ou gire
          o mapa com os dedos e toque em Centralizar, no canto inferior
          esquerdo, para voltar a seguir você; com o mapa girado, a bússola põe
          o norte para cima. A próxima conversão aparece num cartão flutuando
          sobre o mapa. Um aviso curto de segurança aparece ao iniciar a
          navegação e pode ser desligado, também nas Configurações. Sua
          localização é acompanhada só até Sair, pausa com a página oculta e
          nunca é guardada; só é enviada para recalcular o caminho de volta à
          rota; sem os blocos do mapa, a rota e sua posição continuam na tela.
        </li>
        <li>
          Adicionar à tela inicial, em Mais ações no celular, mostra os passos
          do seu navegador para abrir o Nautavo por um ícone na tela inicial;
          não há nada a instalar. A Ajuda explica para cada plataforma.
        </li>
        <li>
          Depois de uma visita com conexão, o app abre sem ela no mesmo
          navegador: rotas salvas abrem, mostram resumo e instruções e podem ser
          baixadas em GPX, com um aviso de que você está sem conexão; blocos do
          mapa, roteamento, busca, clima, elevação e pavimento continuam
          precisando de conexão.
        </li>
        <li>
          Pavimento no resumo da rota: quanto da rota é pavimentada ou sem
          asfalto, os trechos sem asfalto para conferir, cada um mostrado no
          mapa ao ser selecionado, e uma coloração Pavimento em Camadas do mapa;
          os atributos de via da rota são pedidos ao Valhalla só nessas
          escolhas.
        </li>
        <li>
          Elevação marca no mapa os pontos mais alto e mais baixo da rota com a
          altitude enquanto está aberta, e Elevação aqui, no menu de pontos do
          mapa, mostra a altitude aproximada de qualquer ponto, pedida só nessa
          escolha.
        </li>
        <li>
          Coloração da rota por Inclinação, em Camadas do mapa: descidas em
          azul, trechos planos em cinza e subidas em laranja e vermelho, com uma
          escala de cores marcando −8%, −3%, +3% e +8% na legenda; ela pede a
          elevação da rota só quando escolhida, e nenhuma para arquivos com
          elevação gravada.
        </li>
        <li>
          Clima no mapa, em Camadas do mapa › Marcas da rota, mostra ou esconde
          os ícones de clima e as setas de vento no mapa, guardado no aparelho;
          os cards de clima continuam no painel.
        </li>
        <li>
          Nas vias que a rota usa nos dois sentidos, os cards de clima dizem Ida
          ou Volta, e os marcadores da volta ficam ao lado dos da ida em vez de
          por cima.
        </li>
      </ul>
      <h3 data-kind="Changed">Alterado</h3>
      <ul>
        <li>
          O nautavo.com envia cabeçalhos de segurança que só permitem conexões
          com servidores HTTPS: um servidor de rotas, busca ou clima no seu
          próprio computador via HTTP simples agora só funciona quando você roda
          o Nautavo nele.
        </li>
        <li>
          O route-gpx agora se chama Nautavo, em nautavo.com, com um novo logo
          de bússola e a interface em verde-mar; a Ajuda e as Novidades ficam em
          nautavo.com/help e nautavo.com/changelog.
        </li>
        <li>
          A região aproximada da primeira vista do mapa agora vem do próprio
          servidor do site, e não do ipwho.is, então nenhum outro serviço vê seu
          endereço IP para isso; o endereço do serviço de região deixou de ser
          uma configuração.
        </li>
        <li>
          Os cartões de clima ficaram compactos: hora e lugar, depois céu,
          temperatura e chuva, depois vento e UV, com outros riscos numa linha a
          mais só quando existem; a data só aparece quando o dia muda, e a aba
          do cartão diz o risco principal (Chuva forte) em vez de um número de
          nível.
        </li>
        <li>
          As Configurações vêm em seções: Unidades, Mapa e pontos, Navegação e
          Cópia de segurança valem na hora, e Avançado, recolhido, traz os
          servidores, as imagens de satélite, a região por IP e o editor JSON,
          com Aplicar servidores.
        </li>
        <li>
          As paradas automáticas de uma trilha importada têm o nome do seu lugar
          na rota (Parada · km 1,2) em vez de coordenadas cortadas no celular.
        </li>
        <li>
          Sem WebGL, as ferramentas do mapa (camadas, localização, tela cheia,
          enquadrar e travar) somem junto com o mapa; Desfazer e o aviso ficam.
        </li>
        <li>
          As mensagens de erro dizem o que falhou em palavras simples, sem nomes
          de servidor nem códigos HTTP: quando a rota não pode ser calculada,
          Calcular rota vira Tentar novamente, e o Itinerário não mostra mais o
          serviço de rotas e o número de pontos.
        </li>
        <li>
          Os resultados de uma busca com Enter aparecem como as sugestões
          mostradas ao digitar, com o nome, o resto do endereço e a distância.
        </li>
        <li>
          Na navegação, ao chegar a uma parada intermediária, a tela mostra e a
          voz diz o nome dela em vez de Chegada.
        </li>
        <li>
          Em português, cada conceito tem um nome só: Partida para o horário de
          saída da viagem (Saída fica só para a saída da rotatória), Início para
          o primeiro ponto e Clima para o tempo.
        </li>
        <li>
          Na tela de navegação, a barra inferior fica só com o tempo, a
          distância e Sair; um aviso no mapa diz quando o GPS está sendo
          aguardado, como já fazia para o sinal fraco.
        </li>
        <li>
          Rotas salvas e Lugares favoritos usam a mesma linha: toque no nome
          para abrir a rota ou ver o lugar no mapa, com botões de ícone para
          baixar, editar e excluir; nomes longos ocupam duas linhas. Uma rota
          salva ou um favorito excluído pode voltar com Desfazer por 8 segundos.
          Sem nenhum ponto definido, as duas listas vêm logo abaixo dos pontos.
          O campo Nome do GPX agora é Nome da rota.
        </li>
        <li>
          No celular, a distância, o tempo e a chegada da rota vêm primeiro no
          painel, numa linha só mesmo a 320 px; tocar no campo de um ponto sobe
          o painel para altura cheia com o campo e o menu à vista, e ele volta a
          descer quando você sai do campo.
        </li>
        <li>
          Preferir vias principais agora muda a rota, não só a revisão: ligada
          (o padrão), as rotas vêm do roteador Valhalla favorecendo rodovias,
          onde o OSRM às vezes cortava por vias locais, com o OSRM se o Valhalla
          falhar. Desligue para a rota do OSRM. Nas Configurações, Fallback
          Valhalla agora é Servidor Valhalla.
        </li>
        <li>
          Exportar backup e Importar backup saíram de Rotas salvas e foram para
          as Configurações, onde um arquivo guarda suas rotas salvas e seus
          lugares favoritos.
        </li>
        <li>
          Num trajeto importado, Calcular rota mantém esse trajeto e acrescenta
          instruções das ruas dele, em vez de recalcular a rota inteira pelos
          pontos; editar um ponto recalcula só cerca de 1 km de cada lado dele;
          e Copiar link avisa que o link recalcula a rota, então compartilhe o
          GPX para o trajeto exato.
        </li>
        <li>
          O Satélite sempre mostra os rótulos do mapa: a opção Rótulos e o aviso
          sobre imagens não comerciais saíram do menu Camadas do mapa (a licença
          das imagens continua nos créditos do mapa, e as Configurações ainda
          oferecem a edição EOX 2016).
        </li>
        <li>
          O mapa do planejador é desenhado só pelo MapLibre GL JS, como o mapa
          da navegação, em vez de dentro do Leaflet: um único motor de mapa, com
          a rota, as colorações e as setas desenhadas pelo próprio mapa. Tocar
          duas vezes e arrastar continua aproximando com um dedo. Um navegador
          sem WebGL agora mostra um aviso no lugar do mapa, e o painel continua
          planejando, calculando e exportando a rota.
        </li>
        <li>
          Depois que a localização é permitida para o site, um ponto azul mostra
          sua posição no mapa sempre que a página está aberta, com um círculo
          para a margem de erro e o ponto cinza quando a posição deixa de ser
          atualizada; o primeiro toque em Usar minha localização pede a
          permissão. O botão centraliza o mapa no ponto e o acompanha até você
          mover o mapa; ele não desliga mais a localização (para parar, bloqueie
          a localização do site no navegador). Com a localização já permitida, o
          mapa abre na sua posição com zoom de rua assim que o GPS a encontra,
          por mais que demore, em vez de usar a região por IP. Quando o
          navegador não informa se a localização está permitida, como os
          navegadores do iPhone fora o Safari, o mapa abre onde você o deixou da
          última vez (guardado só neste navegador); o app nunca pede a
          localização ao abrir. O cartão com Definir como início e Adicionar
          como parada foi removido: Minha localização no campo de um ponto
          define um ponto da rota.
        </li>
        <li>
          Adicionar parada, Inverter e Ida e volta são blocos do mesmo tamanho
          abaixo dos pontos. Em telas largas, Copiar link e Importar são botões
          de ícone ao lado de Baixar GPX, e nenhum texto quebra linha no painel
          lateral.
        </li>
        <li>
          A lista de pontos da rota ficou mais compacta: cada ponto é um círculo
          numerado ligado ao próximo por pontilhado, com seu campo e ×, e um
          campo vazio mostra o seu papel (Ponto de partida, Adicionar parada,
          Destino); segure a alça ≡ no fim de um campo e arraste para reordenar
          (ou dê foco a ela e use as setas do teclado), com os números
          acompanhando enquanto você arrasta. Saíram os botões de subir e descer
          e o Definir no mapa abaixo do ponto selecionado; toque no número de um
          ponto para vê-lo no mapa.
        </li>
        <li>
          A velocidade média começa em 20 km/h (13 mph em milhas) em vez de 60
          km/h, vai até 120 km/h ou 75 mph, e o controle anda de 1 em 1 até 40
          km/h (25 mph). Uma velocidade que você já escolheu é mantida, e uma
          acima do novo máximo vira o máximo.
        </li>
        <li>
          Percorrer a rota reproduz a rota na tela de navegação, no lugar do
          cursor no mapa do planejador: a próxima conversão e a seguinte, a
          distância e o tempo restantes e a chegada, a 1×, 2×, 5× ou 10× ou
          arrastando um controle, sempre do início. O rótulo Reprodução fica no
          topo; numa janela larga, mantém a proporção 9:16 de um celular, e não
          usa a localização nem faz pedidos além do mapa.
        </li>
        <li>
          O planejador desenha o mesmo mapa da navegação, os dados vetoriais do
          OpenFreeMap a partir do OpenStreetMap, com os nomes das placas das
          ruas. O Topográfico acrescenta a ele o sombreamento do relevo e curvas
          de nível, e o Satélite mostra os rótulos desse mapa sobre as imagens.
          Nenhuma fonte do mapa exige cadastro.
        </li>
        <li>
          Com conexão, depois de 15 segundos fora da rota, a navegação recalcula
          um caminho de volta à rota planejada, no máximo uma vez por minuto, e
          Recalcular rota pede na hora, dentro do mesmo limite; só a sua posição
          atual é enviada, e a rota planejada não muda. O recálculo automático
          pode ser desativado no aviso inicial, nas Configurações ou pelo
          lembrete que aparece ao iniciar a navegação, para seguir exatamente o
          trajeto planejado, como numa prova; Recalcular rota continua
          funcionando.
        </li>
        <li>
          Fora da rota durante a navegação, o cartão fica âmbar e diz Volte à
          rota, com uma seta e a distância em linha reta até um ponto da rota à
          frente, e o mapa mostra uma linha tracejada até ele; não precisa de
          conexão e não conhece as ruas.
        </li>
        <li>
          No mapa da navegação, os nomes das ruas ficam sempre na posição de
          leitura, seja qual for o seu sentido: o mapa agora é desenhado pelo
          navegador a partir dos dados vetoriais do OpenFreeMap, com ruas mais
          largas que comportam os nomes, no idioma local, e os créditos ficam
          atrás de um botão i, como no mapa do planejador.
        </li>
        <li>
          No celular, só o mapa amplia: um toque duplo ou uma pinça sem querer
          não aumenta mais a página de planejamento, e os botões respondem sem o
          atraso do toque duplo. A Ajuda e as Novidades continuam ampliando com
          a pinça, e os ajustes de tamanho de texto e zoom do navegador
          continuam funcionando.
        </li>
        <li>
          Em português, o endereço do app, da Ajuda e das Novidades termina em
          ?lang=pt, então um endereço compartilhado abre nesse idioma.
        </li>
        <li>
          A Ajuda saiu do cabeçalho e foi para o fim do painel da rota, ao lado
          de Novidades e GitHub, cada um com seu ícone; Configurações ganhou um
          ícone de engrenagem, e a frase sobre servidores públicos saiu do
          painel (a Ajuda os descreve).
        </li>
        <li>
          Editar os pontos da rota mantém o mapa onde está em vez de afastar
          para a rota inteira a cada mudança; Ver rota enquadra a rota inteira,
          e abrir um link, arquivo ou rota salva continua enquadrando.
        </li>
        <li>
          O clima também é amostrado logo depois das curvas fechadas da rota,
          usando os pontos que sobram abaixo do máximo de 20, para o vento
          contra, a favor ou lateral acompanhar a nova direção.
        </li>
        <li>
          Amostras de clima seguidas com as mesmas condições dividem um card e
          um marcador no mapa, com faixas de horário, distância e valores; a
          partida, as paradas e a chegada mantêm cards próprios.
        </li>
        <li>
          As unidades de distância (km ou mi) e as novas unidades de temperatura
          (°C ou °F, com a chuva em mm ou polegadas) são escolhidas nas
          Configurações, começam em Automático pelo fuso horário do aparelho ou,
          quando ele não indica um lugar, pela região do idioma do navegador e
          ficam guardadas no aparelho; links e rotas salvas não levam mais as
          unidades.
        </li>
        <li>
          No celular, a mensagem de status aparece só no topo do painel da rota,
          em até duas linhas, e Calcular rota ocupa toda a largura da sua linha.
        </li>
        <li>
          O rótulo Saída fica acima do campo, e a opção automática se chama
          Saída automática.
        </li>
      </ul>
      <h3 data-kind="Removed">Removido</h3>
      <ul>
        <li>
          O clima na tela de navegação: ele fica no planejador, onde está
          atualizado, já que a previsão do planejamento pode ter horas durante a
          viagem.
        </li>
        <li>
          O menu de pontos do mapa não define mais pontos da rota: saíram
          Definir como início, Adicionar como parada e Definir como destino, e
          fica Elevação aqui. Digite os pontos, clique no mapa no desktop ou
          mova um marcador.
        </li>
        <li>A marca Metade da rota, o selo ½ no meio do percurso.</li>
      </ul>
      <h3 data-kind="Fixed">Corrigido</h3>
      <ul>
        <li>
          Bloquear a rota desativa na hora a abertura de rotas salvas, e
          desbloquear a ativa de novo; antes, Rotas salvas podia manter o estado
          de quando foi desenhada pela última vez.
        </li>
        <li>
          O status nomeia o ponto que falta definir (Defina o destino., Defina o
          ponto 2.) em vez de sempre pedir o início e o destino.
        </li>
        <li>
          Na tela de navegação, o selo de velocidade não cobre mais Recalcular
          rota, a lista das próximas curvas abre por cima dos botões e selos do
          mapa em vez de por baixo, a barra inferior inteira abre a lista, e em
          celulares pequenos Iniciar navegação aparece de imediato no aviso
          inicial, agora mais curto.
        </li>
        <li>
          As mensagens dos favoritos aparecem em Lugares favoritos em vez de
          Rotas salvas, salvar uma rota avisa uma vez só, e excluir a rota salva
          que está na tela não deixa mais o status dizendo que ela está salva.
        </li>
        <li>
          Acessibilidade em telas de toque: o seletor de idioma da Ajuda e das
          Novidades não amplia mais a página no iPhone, botões desativados
          mantêm contraste suficiente, os botões de número e de remover ponto
          respondem numa área de 44 px, e Navegar é anunciado pelo nome que
          mostra.
        </li>
        <li>
          A rota enquadrada (nova, aberta ou importada, e Ver rota) agora fica
          livre das ferramentas do mapa, do cabeçalho e do painel da rota, com
          marcadores e ícones de clima inteiros, e é enquadrada de novo quando o
          painel abre, fecha ou muda de altura, a menos que você tenha movido o
          mapa.
        </li>
        <li>
          A navegação numa rota que termina onde começa não diz mais que você
          chegou logo no início: a primeira posição conta a partir do começo da
          rota.
        </li>
        <li>
          Em iPhones com entalhe ou Dynamic Island, o painel da rota em altura
          máxima para abaixo do cabeçalho em vez de cobrir o logo, o idioma e as
          Configurações quando a página é desenhada sob a barra de status, como
          num app da tela de início ou na visualização web de um app.
        </li>
        <li>
          Num celular ou tablet cujo navegador permite compartilhar arquivos,
          Baixar GPX vira Compartilhar GPX: abre a janela de compartilhamento
          com o arquivo nomeado pela rota, e o Firefox no iPhone não o salva
          mais com um nome aleatório sem .gpx. As rotas salvas compartilham o
          GPX do mesmo jeito e Exportar backup vira Compartilhar backup;
          cancelar não faz nada e, se o compartilhamento falhar, o arquivo é
          baixado. O compartilhamento envia só o arquivo, e Salvar em Arquivos
          não cria mais um arquivo de texto com o nome dele. Compartilhar GPX
          saiu de Mais ações nesses aparelhos.
        </li>
        <li>
          No celular, o mapa abre na sua localização (quando já permitida) ou
          região acima do painel da rota, e não embaixo dele, e a legenda de Luz
          do dia mantém Dia, Crepúsculo e Escuro numa linha em telas de 320 px.
          No Pavimento, Pavimentada passou a Asfalto e Desconhecido a Sem dados,
          mais curtos na legenda.
        </li>
        <li>
          Em celulares estreitos, o topo da Ajuda e das Novidades cabe na tela:
          o idioma aparece como EN ou PT, Voltar ao mapa não sai mais da borda e
          endereços longos no texto quebram a linha, então a página não rola
          mais para o lado.
        </li>
        <li>
          Depois de uma atualização, o app não abre mais só com texto e sem
          ícones; aberto de novo pela tela inicial, ele passa sozinho para a
          versão nova, sem precisar apagar e adicionar o ícone.
        </li>
        <li>
          Aberto por um ícone na tela inicial do iPhone, o mapa não aparece mais
          esmaecido atrás do relógio e da bateria: eles ficam sobre uma faixa
          branca, e os controles, as janelas, a navegação, a Ajuda e as
          Novidades começam logo abaixo; os botões de baixo ficam logo acima do
          indicador de início. Adicione o ícone de novo para ver.
        </li>
        <li>
          Em telas de toque, tocar em Baixar GPX antes de a rota ficar pronta
          não faz mais o botão parecer disponível.
        </li>
        <li>
          Leitores de tela anunciam os resultados da busca de cada ponto como um
          grupo nomeado, e no celular o painel da rota não pula mais para baixo
          enquanto a página carrega.
        </li>
        <li>
          Os ícones de clima não se empilham mais com o mapa afastado: ícones
          que se cobririam aparecem como um só (o pior alerta entre eles, senão
          uma partida, parada ou chegada, senão o pior tempo) com uma contagem
          +N dos outros, com borda vermelha quando incluem alertas; tocar na
          contagem ou aproximar o mapa mostra todos.
        </li>
        <li>
          O selo de vento dos marcadores de clima no mapa mostra a velocidade
          inteira ao lado da unidade, por exemplo 99,9 km/h; velocidades mais
          longas ficavam por cima da unidade.
        </li>
        <li>
          As amostras de clima são distribuídas por igual entre os pontos da
          rota, então nenhuma cai a poucas centenas de metros de uma parada ou
          da chegada repetindo o card dela; o card de clima mantém a data e o
          horário numa linha, mesmo nos celulares mais estreitos (uma faixa que
          termina no dia seguinte mostra +1), com a distância na linha seguinte
          e o nível de alerta como uma aba na borda de cima.
        </li>
        <li>
          O aviso "Clima amostrado em N de M paradas" não aparece mais quando
          todos os pontos da rota têm card; ele contava as amostras entre as
          paradas como se fossem paradas.
        </li>
        <li>
          No celular, tocar num marcador de clima no mapa não rola mais o
          planejador inteiro para cima, escondendo o topo do mapa sob a barra de
          endereço e deixando uma faixa em branco embaixo.
        </li>
        <li>
          No celular, a chegada mostra o horário em uma linha, com a data
          embaixo quando é em outro dia, e Adicionar parada, Inverter e Ida e
          volta ficam em uma só linha.
        </li>
        <li>
          Nos celulares mais estreitos, Definir no mapa mostra só o alfinete em
          vez de um rótulo cortado.
        </li>
        <li>
          O zoom com um dedo (tocar, tocar de novo e arrastar) não faz mais o
          mapa sumir por um instante.
        </li>
        <li>
          No celular, o botão de créditos do mapa fica visível acima do painel
          da rota; só o painel em altura total o esconde.
        </li>
        <li>
          Em inglês, a dica do mapa forma uma frase, por exemplo Set the start
          on the map.
        </li>
        <li>
          A temperatura e a chuva dos cards de clima usam o formato de número do
          idioma (24,1 °C em português), e o card mostra condições, temperatura
          e chuva em linhas separadas, com a chuva identificada (por exemplo
          Chuva 13% · 0,2 mm).
        </li>
        <li>
          Um alerta de UV no card de clima aparece na própria linha de UV, como
          uma faixa até a pior hora em torno da passagem, por exemplo UV 7–8 ·
          muito alto, em vez de um aviso separado ao lado de um valor menor.
        </li>
      </ul>
    </section>
    <section data-release="2026-11-11">
      <h2><time datetime="2026-11-11">11 de novembro de 2026</time></h2>
      <h3 data-kind="Added">Novo</h3>
      <ul>
        <li>
          Planejamento de rotas com origem, destino e paradas por endereço,
          coordenadas, clique ou toque longo no mapa ou pela sua localização,
          com sugestões de lugares ao digitar e busca com Enter.
        </li>
        <li>
          Edição da rota: mover e reordenar pontos, inverter a rota, adicionar a
          volta, desfazer mudanças e bloquear a rota contra edições acidentais.
        </li>
        <li>
          Rotas pelas ruas com o OSRM e o Valhalla como alternativa, com a opção
          Preferir vias principais.
        </li>
        <li>
          Resumo da rota com distância, tempo e chegada calculados pela sua
          velocidade média, guardada neste aparelho, em quilômetros ou milhas.
        </li>
        <li>
          Partida automática na próxima meia hora, ou uma partida escolhida por
          você.
        </li>
        <li>
          Itinerário com direções de conversão, também para trilhas importadas e
          rotas salvas antes, pedidas só quando ele é aberto.
        </li>
        <li>
          Clima ao longo da rota para a partida: condições, vento em relação à
          rota, índice UV e alertas de risco, em rotas com qualquer número de
          pontos.
        </li>
        <li>
          Perfil de elevação com ganho, perda e as subidas ao longo da rota.
        </li>
        <li>
          Luz do dia ao longo da rota: nascer e pôr do sol e a distância
          percorrida no escuro, também mostrada como coloração da rota.
        </li>
        <li>
          Percorrer a rota: um cursor que anda pela trilha com distância e
          horário de passagem.
        </li>
        <li>
          Camadas do mapa: mapa padrão, topográfico e de satélite, com setas de
          sentido, linhas de ida e volta e o ponto da metade da rota.
        </li>
        <li>
          Importação de GPX, FIT e TCX; editar um ponto de uma trilha importada
          recalcula só os trechos alterados.
        </li>
        <li>Exportação GPX 1.1 com a trilha completa e os pontos nomeados.</li>
        <li>
          Links curtos de compartilhamento; um link que sugere outros servidores
          de rota ou busca abre com os servidores padrão até você escolher
          usá-los.
        </li>
        <li>
          Rotas com nome salvas neste navegador, com exportação e importação de
          backup.
        </li>
        <li>
          Painel lateral em telas largas e folha inferior no celular, com zoom
          de um dedo em telas de toque.
        </li>
        <li>
          Interface em inglês e português, página de ajuda e página de
          Novidades.
        </li>
      </ul>
    </section>
  </article>
</template>
