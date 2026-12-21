<script setup lang="ts">
/** The text of Help, one article per language. */
</script>

<template>
  <article id="help-en" lang="en">
    <h1>Help</h1>
    <p>
      See <a href="./changelog" data-page-link>What's new</a> for recent
      changes. To compare Nautavo with other planners, see
      <a href="./komoot-alternative" data-page-link>Nautavo and Komoot</a>
      and
      <a href="./compare-route-planners" data-page-link
        >route planners compared</a
      >. Guides show how to
      <a href="./create-a-gpx-file" data-page-link>create a GPX file</a> and
      <a href="./plan-a-cycling-route" data-page-link>plan a cycling route</a>.
      <a href="./privacy" data-page-link>Privacy</a> says what the app keeps and
      sends, and the <a href="./terms" data-page-link>terms of use</a> how it is
      offered.
    </p>
    <nav class="help-index" aria-label="Contents">
      <ul>
        <li>
          <a href="?section=create" data-section="create">Create a route</a>
        </li>
        <li>
          <a href="?section=layers" data-section="layers"
            >Layers and analyses</a
          >
        </li>
        <li>
          <a href="?section=touch" data-section="touch"
            >Touch, suggestions and GPX sharing</a
          >
        </li>
        <li>
          <a href="?section=map" data-section="map">Map and location</a>
        </li>
        <li>
          <a href="?section=main-roads" data-section="main-roads"
            >Choose main roads</a
          >
        </li>
        <li>
          <a href="?section=saved" data-section="saved">Saved routes</a>
        </li>
        <li>
          <a href="?section=account" data-section="account">Account and sync</a>
        </li>
        <li>
          <a href="?section=gpx" data-section="gpx">GPX, import and sharing</a>
        </li>
        <li>
          <a href="?section=image" data-section="image">Share an image</a>
        </li>
        <li>
          <a href="?section=print" data-section="print">Print a route</a>
        </li>
        <li>
          <a href="?section=weather" data-section="weather"
            >Departure and weather</a
          >
        </li>
        <li>
          <a href="?section=elevation" data-section="elevation">Elevation</a>
        </li>
        <li>
          <a href="?section=surface" data-section="surface">Surface</a>
        </li>
        <li>
          <a href="?section=crossings" data-section="crossings">Crossings</a>
        </li>
        <li>
          <a href="?section=shoulder" data-section="shoulder">Shoulder</a>
        </li>
        <li>
          <a href="?section=attention" data-section="attention">Attention</a>
        </li>
        <li>
          <a href="?section=navigate" data-section="navigate">Navigate</a>
        </li>
        <li>
          <a href="?section=travel" data-section="travel">Simulate route</a>
        </li>
        <li>
          <a href="?section=activities" data-section="activities"
            >Recorded activities</a
          >
        </li>
        <li>
          <a href="?section=daylight" data-section="daylight">Daylight</a>
        </li>
        <li><a href="?section=time" data-section="time">Travel time</a></li>
        <li>
          <a href="?section=units" data-section="units">Units and undo</a>
        </li>
        <li>
          <a href="?section=lock" data-section="lock">Lock editing</a>
        </li>
        <li>
          <a href="?section=settings" data-section="settings">Settings</a>
        </li>
        <li>
          <a href="?section=privacy" data-section="privacy"
            >Public services and privacy</a
          >
        </li>
        <li>
          <a href="?section=open-source" data-section="open-source"
            >Open source</a
          >
        </li>
      </ul>
    </nav>
    <div class="help-navi">
      <div>
        <p class="help-navi-hello">Hi, I'm Navi</p>
        <h2 id="create-en">Create a route</h2>
        <p class="help-navi-lead">
          Set the start and the destination. Then shape the way to suit you.
        </p>
      </div>
      <img
        class="help-navi-art"
        src="/src/brand/navi.webp"
        width="288"
        height="362"
        alt=""
        data-wave
      />
    </div>
    <p>
      Enter an address or latitude, longitude directly in Start and Destination.
      Coordinates are applied automatically; for addresses, choose a suggestion
      while typing, or press Enter for an explicit search. A focused field also
      offers My location and Choose on map (move the map under the fixed marker
      in the center and choose Confirm), which give way to the suggestions once
      you type; the × inside the field clears its text, while the × beside it
      removes the point. Suggestions show the distance from the point before, or
      after, in the route. On desktop, a click on the map also sets the next
      empty point, or the point whose number you chose in the list; once every
      point is set, a click elsewhere on the map changes nothing. Drag markers
      to adjust: a point that had a place's name takes the name of its new
      place, or shows its coordinates when there is none; on a touch screen, a
      magnifier above your finger shows the exact spot under the marker while
      you drag. In Settings, Move points can instead be Crosshair: tap a marker,
      move the map under the fixed marker in the center and choose Confirm, or
      Cancel to keep the point where it was. To make the route take another
      road, drag its line: on a computer, a handle appears where the pointer
      nears the line; on a touch screen, tap the line to show the handle, then
      drag it, or tap it to add a stop right there (with Crosshair, tapping it
      places the stop that way). The new stop goes between the two points of
      that part of the route. With three points or more, you can also remove one
      on the map: drag it onto the trash that appears at the bottom of the map,
      or tap it (right click on a computer) and choose Remove stop; with
      Crosshair, the same tap offers Move point. A focused point also leaves
      with the Delete key. The route is calculated on its own after every
      change; when a calculation fails, Try again repeats it. A slow server is
      still awaited: after 8 seconds the status says so and offers Cancel, and
      any change to the route replaces the calculation under way. Each point
      shows its number: 1 is the start, the last one the destination and the
      ones between are stops; an empty field names its role (Starting point, Add
      a stop, Destination); tap a number to select the point and show it on the
      map. To reorder, hold the ≡ grip at the end of a field and drag it up or
      down, or focus it and use the arrow keys. Use Undo, in the map tools, to
      restore a change, Redo to bring it back, or × to remove a point.
    </p>
    <p>
      On small screens, the map tools are location, layers, Undo and Redo when
      available, More map tools (…), and the compass when the map is turned.
      More map tools contains Full screen, Fit route and Lock editing. Each tool
      has a tooltip and accessible name. Zoom with a two-finger pinch or a
      double tap. With one finger, double tap and keep the finger down on the
      second tap, then drag down to zoom in or up to zoom out. Twist two fingers
      to turn the map (a pinch with a small twist only zooms); on a computer,
      drag with the right mouse button or with Ctrl held. On a turned map, the
      compass puts north up again; labels and markers stay upright, and Fit
      route keeps the turn. Fit route frames the whole route; editing points
      keeps the map where it is, and only opening a route (link, file, saved
      route) frames it on its own. Help, in the main navigation (in More, on
      phones), opens these instructions; address fields suggest places as you
      type; the pin icon selects the point on the map.
    </p>
    <h2 id="layers-en">Layers and analyses</h2>
    <p>
      Layers and analyses shows the base maps side by side, each with a small
      preview, then Route coloring and Route marks, which are switches; on a
      phone held upright it opens from the bottom of the screen. Route marks add
      direction arrows along the route (on by default). Where the route uses the
      same road both ways, as on a round trip, it is drawn as one line with
      two-way arrows; where the two passes run apart, as on the two carriageways
      of a divided road, each is drawn where it runs, with arrows its own way.
      Arrows keep apart in tight bends, and with a route coloring each pass
      colors its own half of a road used both ways, at every zoom. Weather on
      the map (on by default) shows or hides the weather icons and wind arrows
      on the map; the weather cards in the panel stay either way. These marks
      are only drawn on the map and are remembered on this device.
    </p>
    <p>
      Route coloring, in Layers and analyses, colors the route line by one theme
      at a time, with a legend at the bottom left of the map. Daylight shows,
      after you choose a departure date, which stretches you would ride in
      daylight (amber), civil twilight (violet) or dark (navy), using the same
      passage times as the Attention row in the summary. Grade shows where the
      route climbs or descends: blue for descents (darker at 8% or more), gray
      for flat stretches under 3%, orange for climbs of 3 to 8% and red at 8% or
      more, measured over 500 m of terrain elevation (100 m for elevation
      recorded in an imported file). Choosing it requests the route's elevation,
      as opening Elevation does; a file with recorded elevation needs no
      request. Surface colors the route by road surface, with each surface's
      share of the route in the legend; choosing it requests the surface (see
      Surface below). None returns to the plain route. The choice is remembered
      on this device only and is never part of links or saved routes.
    </p>
    <p>
      Tap the round i button at the bottom right of the map to open the active
      layer's full map credits and licenses. Links open in a new tab. Close,
      Escape or a tap outside the card closes the modal and returns focus to the
      button. Changing layers closes it and updates its contents. On small
      screens it sits just above the route panel, and only the full-height panel
      hides it.
    </p>
    <p>
      The planner and navigation draw the same map, OpenFreeMap vector tiles
      from OpenStreetMap data, with names as on the street signs. Open Map
      layers to choose Standard, Topographic (the same map with relief shading
      and contour lines from Terrain Tiles on AWS Open Data) or Satellite (EOX
      Sentinel-2 cloudless 2025, CC BY-NC-SA 4.0, non-commercial only), with the
      map's labels on top. Satellite imagery is a regional mosaic, not live or
      street-level imagery; zooming beyond its native level enlarges pixels.
      Without access to the map, the route still shows on a plain background. A
      browser without WebGL cannot draw the map; the panel still plans,
      calculates and exports the route, and the map tools are hidden.
    </p>
    <p>
      Only the active layer requests tiles. Their providers receive your IP and
      visible map area. Keep the credits visible and follow fair-use limits; no
      availability is guaranteed. The device remembers your choice outside
      shared routes; changing layers leaves the complete GPX untouched. Use
      arrows and Enter in the layer menu, or Escape to close it. Sources and
      license links are listed in the map's credits, behind the i button.
    </p>
    <h2 id="touch-en">Touch, suggestions and GPX sharing</h2>
    <p>
      Hold a map point for about half a second, without dragging, or right-click
      it on desktop (Shift+F10 from the keyboard), then choose Elevation here
      for its approximate altitude, also while editing is locked; a tap or
      Escape closes the menu. Route points are not set from this menu: type
      them, click the map on desktop or move a marker.
    </p>
    <p>
      On phones, only the map zooms: a double tap or a pinch outside it does not
      enlarge the page, so it never zooms by accident, and everything fits on
      the screen. Help and What's new still zoom with a pinch, and the text size
      and zoom settings of your browser and phone keep working.
    </p>
    <p>
      After 3 address characters, Photon offers up to five suggestions. Numeric
      coordinates, including incomplete input, stay local. Use arrows and Enter
      or touch a suggestion; Escape closes the list. Typed text and an
      approximate map-center bias go to the Photon service. If it fails, press
      Enter for an explicit Nominatim search. Public services have limited
      capacity.
    </p>
    <p>
      On a phone or tablet whose browser can share files, Download GPX becomes
      Share GPX: it opens the system share sheet with the file named after the
      route, from which you can send it or save it to Files. Save backup, in
      Settings, opens the share sheet the same way. This keeps the file name in
      browsers that would save a download under a random name, such as Firefox
      on iPhone. On a computer that can share files, Share is beside the
      download. Sharing uses the same full track and filename as the download;
      cancelling is silent, and if sharing fails the file is downloaded instead.
      Only the map drawing is simplified at each zoom; exports and saved
      geometry retain every point.
    </p>
    <h2 id="map-en">Map and location</h2>
    <p>
      Nautavo has four areas: Plan, Saved, Settings and My account. On phones, a
      bar at the bottom of the screen has Plan, Saved, My account and More, each
      icon above its name (beside it with the phone sideways); More opens a menu
      with Settings, Help and What's new, and where the bar has room Settings is
      in it instead. On wide screens a rail on the left has the four areas at
      the top and Help and What's new at its foot. Plan is the route panel and
      the map. Another area shows in their place and leaves the route, its
      points, the map and the panel as they were, so going back to Plan
      continues where you left off. Each area has its own address, such as
      /saved, so a reload or a bookmark opens it, and your browser's Back and
      Forward go over the areas you opened, with your route kept. The bar steps
      aside while the keyboard is open or you place a point with the crosshair,
      and the navigation screen covers it. Help and What's new open in the same
      place: Plan, or your browser's Back, returns to the route you were
      editing, with what you had typed. If you opened Help or What's new from
      its own address, or reloaded it, the planner opens with the route in that
      address, calculated again. My account shows only where accounts are
      offered.
    </p>
    <p>
      The route panel is a side panel on wide screens, with a button in its
      header to hide it, and a bottom sheet on phones. Tap the handle of the
      sheet to open or close it, or drag it, or the panel itself, to half or
      full height (with a keyboard, the Up and Down arrow keys on the handle);
      with the phone sideways, the sheet is a panel on the left of the map
      instead, and closed it keeps only its header and buttons. Its header
      always shows the route distance and time and the latest status, and
      closed, the sheet still shows Save route and Export once there is a route.
      The route's name (on a phone, with Simulate and Navigate beside it), its
      distance, ascent and arrival, Trip options and the route's tabs come
      first, above the points, which are the first tab; tapping a point's field
      raises the sheet to full height with the field and its menu in view, then
      lowers it again when you leave the field. Import GPX, FIT or TCX is always
      the last button of the action bar, with or without a route. With no point
      set, the panel shows Plan a route with the ways to start: Choose on map
      (the crosshair places the start) and Import; Save route and Export appear
      once the route is ready. Your saved routes and favorite places are in
      Saved, and a favorite is also in every point's menu. The panel state is
      remembered in this tab session. Full screen expands the map; press it
      again or Escape to leave.
    </p>
    <p>
      Use my location requests your position directly. The browser asks for
      permission when needed, without a preliminary confirmation screen. Once
      location is allowed for this site, a blue dot shows your position on the
      map whenever the page is open, with no press needed, and a lighter circle
      shows its margin of error: the wider the circle, the less precise the
      location. The dot turns grey when no new position arrives for 30 seconds.
      Press the button to center the map on the dot; the map then follows it
      until you move the map, and the button centers it again. The button does
      not turn location off: to stop it, block location for this site in your
      browser settings. The dot pauses while the page is hidden or while
      navigating and changes nothing in the route; to use it as a route point,
      choose My location in a point's field, which uses the exact position, like
      a tap on the map; like every route point, it is sent to the services that
      calculate the route and its weather, and links carry it. If permission is
      denied, open this site's permissions in your browser settings and allow
      Location, then try again. You can keep using the map without GPS.
    </p>
    <p>
      The initial view prefers the URL route, then already authorized GPS, which
      opens the map on you at street zoom as soon as the first position arrives
      (without asking for the IP region). Already authorized means the browser
      reports location as allowed for this site without asking; on iPhone,
      Safari does so only when the site is set to Allow in its settings, and
      other iPhone browsers usually cannot tell. When the browser cannot tell,
      the map opens where you last left it in this browser (its center and zoom
      are kept on the device only and never sent); when location is denied, or
      there is no last view, it uses the approximate IP region, then the browser
      timezone/language. The app never asks for location on its own. To stop IP
      requests, open Settings › Map and points and disable Open near me. The
      site's own server estimates the region from your IP address and keeps
      nothing. The location dot is never stored or sent; GPS only leaves the
      device as a route point you chose or as the current position of a
      navigation recalculation; tile requests reveal the visible area.
    </p>
    <h2 id="main-roads-en">Choose main roads</h2>
    <p>
      Add stops directly on the roads you want. The road list shows the router's
      names and references. The Prefer main roads option, on by default, asks
      the Valhalla router for a route that favors highways (OSRM if Valhalla
      fails; with the option off, OSRM first) and flags the local sections of
      500 m or more left; it does not exclude all local roads. Major avenues
      without a reference may also be flagged. Access roads can be necessary.
    </p>
    <p>
      Avoid unpaved roads, below it, asks Valhalla for a route without the
      unpaved roads mapped in OpenStreetMap, whatever Prefer main roads says.
      Roads with no surface mapped count as paved, and the start and end may
      still be on an unpaved road. If Valhalla fails and OSRM, which cannot
      avoid them, calculates the route, the Attention row below the trip line
      says the route may use unpaved roads; tap it to see where. When avoiding
      them makes the route at least half as long again and 5 km longer, a notice
      says how much; tap it to allow them. A route that takes a ferry says so in
      the same place; tap it to see the Crossings coloring. Both options are on
      by default; turning one off is kept in the route's link and saved routes,
      and changing either calculates the route again.
    </p>
    <p>
      Recent router results stay in page memory for 15 minutes, up to 20 routes.
      Returning to the same points and routing settings reuses them; Try again,
      after a failed calculation, requests a fresh result. Reloading clears this
      cache.
    </p>
    <h2 id="saved-en">Saved routes</h2>
    <p>
      Press Save route and give the route a name; on a computer the route's
      name, the title of the summary, fills it in: click it to edit it. Routes
      are never saved automatically. A route you opened from Saved routes, or
      saved, is updated by Update saved route, under a new name if you change
      it. Another route given a saved route's name updates that one, and the
      save sheet says so. Saved, in the main navigation, has two tabs, Routes
      and Favorite places. Routes lists each saved route with its distance: tap
      its name to open the original geometry in Plan, whose files then come from
      Export, and the bin to delete it, with Undo for a few seconds. If the
      route on screen has changes no saved route keeps, opening another one
      first asks, and Undo brings the replaced route back; with editing locked,
      a saved route does not open. Backup, in Settings, exports your saved
      routes and favorite places in one file and restores them on this or
      another device. To keep a place you use often, use Add favorite in
      Favorite places and search the place; name it and pick its icon (Home,
      Work or Favorite). Your favorites then appear in every point's menu, in
      their own section below My location and Choose on map, with their address
      and distance, Home and Work first (typing filters them by name), set the
      point with one tap and work offline. Favorite places shows each one with
      its address; tap the name to see it on the map in Plan, which changes no
      point, the pencil to change its name, icon or place (search it, paste
      coordinates or use My location) and the bin to delete it, with Undo for a
      few seconds. Backups include favorites. They stay in this browser profile
      unless you sign in to an account (below). Clearing browser data can remove
      them; keep a backup. Matching names in a backup keep your existing saved
      route. If saved routes or favorite places cannot be read, they keep the
      last list shown and Settings says no backup was saved. Save backup then
      saves nothing, shows Backup not saved at the top of the screen and reads
      them again; once they are read, tap Save backup again.
    </p>
    <p>
      Nautavo needs a connection to open. A page already open keeps working
      without one: a saved route opens with its geometry, summary and directions
      and downloads as GPX, and a notice says you are offline. Map tiles,
      routing, search, weather, elevation and surface still need a connection,
      so the map background may be empty. Offline, Calculate route keeps the
      route on screen. When the connection returns, what could not load
      meanwhile loads once on its own: a route changed offline is calculated,
      and the map, weather, elevation, surface and directions asked for without
      a connection are fetched.
    </p>
    <h2 id="account-en">Account and sync</h2>
    <p>
      An account is optional and syncs your saved routes and favorite places
      between your devices; preferences stay on each device. Open My account in
      the main navigation, enter your email and tap Sign in, then type or paste
      the 6-digit code sent to you and tap Confirm code; there is no password.
      New code sends another one; it waits 60 seconds after each code sent and
      says how long is left, and the code you already have keeps working
      meanwhile. Cloudflare Turnstile checks your browser while My account asks
      for your email or code, and shows only when it needs you to answer
      something. My account then shows your address and when it last synced;
      changes sync on their own while you are online. Account space says how
      many of the account's 2,000 KB its saved routes and places take, as the
      account last confirmed it, also while a sync runs or with no connection (a
      dash until it first answers); its bar turns orange from 70% and red from
      90%, and a change waiting on this device or one the account did not take
      does not count. Synced at means this visit's sync is done; Last synced
      gives the time of one from before. When the account does not take a saved
      route or place, such as one over the size limit or with no room left on
      the account, a notice below the account says how many are only on this
      device, and See routes lists each with why; Save backup keeps a copy. In
      Saved routes, a warning sign beside such a route opens why: either the
      account has an earlier version of it, or the route is only on this device;
      it stays after a reload, also with no connection, with the time it was
      last checked, until the account takes the route. A saved route or place on
      the account that this version cannot read, such as one from a newer
      version, keeps the copy on this device, and another notice says how many;
      Nautavo tries again when you reopen the app, as after an update. Download
      my account data, under Privacy in My account, downloads what the account
      keeps, synced entries included, as a backup file that Import backup reads;
      an entry this version cannot read stays in the file as stored, and the
      page says how many. Import backup keeps the date each entry has in the
      backup: a newer change on the account, a deletion included, wins over it,
      also when you sign in later, and an entry with no date never wins over the
      account's copy. Sign out stops syncing on that device and keeps its
      routes. If My account asks for your email again without you signing out,
      the session ended: sign in again to sync. Delete account, also under
      Privacy, first says what leaves the account and what stays, and offers to
      download your data. Tap Next, then Send code, and type or paste the code
      sent to your email, also when you have just signed in; Send a new code
      waits 60 seconds after each code sent, as New code does, and Confirm code
      only moves on. Last, type DELETE and tap Delete account, the only button
      that deletes; Cancel works in every step before it. If the confirmation
      expires, ask for a new code. If Nautavo cannot confirm that the account
      was deleted, open My account again to check. The routes on your devices
      stay, and the server's recovery copies are erased within 7 days. The
      account is for people 18 or older; the
      <a href="./privacy" data-page-link>privacy</a> page says what it keeps.
    </p>
    <h2 id="gpx-en">GPX, import and sharing</h2>
    <p>
      The route's name (the summary's title on a computer, or the name you saved
      it under) names the file and track; without one, the start and destination
      do. Export opens a menu: choose GPX, TCX or FIT under Route file (the menu
      remembers your last choice), then download it; below are Copy link, Route
      image and Print route. GPX exports the complete road geometry and your
      stops. TCX and FIT export a course for GPS devices and watches that
      announce turns: the same track with a point at each turn and at each route
      point, timed from the departure at your average speed. Choose FIT for a
      device that opens only FIT courses; a FIT course point carries a short
      name, while TCX also keeps the whole instruction. An imported track first
      gets its turns as the Itinerary does. These files include the elevation
      the page already has: recorded in an imported file, or the profile loaded
      when you open Elevation, so open it before downloading to include it;
      until then the Export menu says the file goes without elevation. Import
      GPX, FIT or TCX reads GPX files, FIT courses and activities (Garmin, Wahoo
      and similar devices) and TCX files, detected by content, up to 10 MB, also
      compressed as .gz (such as Strava original files) or in a .zip (such as
      Garmin Connect exports). A file whose points carry recorded times (an
      activity from a bike computer, watch or app) opens as a recorded activity:
      see Recorded activities. Imported as a route, only the track, its name,
      waypoints or course points and recorded elevation are kept, in your
      browser; heart rate, power, times and other sensor data are left out. In
      FIT files, a stretch without positions longer than 1 km starts a new track
      segment, and so does a timer stop followed by a position more than 50 m
      away; in TCX files each track (for example each lap) is a segment. Export
      writes a new GPX, TCX or FIT file. Import preserves the original geometry.
      Waypoints become stops in the order the track passes them, up to 48 (a
      route has at most 50 points); those more than 1 km from it, and those past
      the limit, are left out, and the summary says how many. A waypoint within
      30 m of the start or the end gives it its name, unless the name has no
      letter (devices number their points, as in 001); in a file of routes only,
      its first and last route points do the same where no waypoint does. A
      track whose file names none of its points gets stops where its shape needs
      them (loops, out-and-back sections and large bends), each named by its
      place on the route, for example Stop · km 12.3. After the import, the
      track is checked once against the roads (Valhalla map matching, by car
      and, where a road is closed to cars, by bicycle): wherever the road
      matches the recording closely, the track is aligned to the road actually
      taken, without GPS noise, glitches or the straight line to where the
      recording started indoors, and the summary says Track aligned to the
      roads, with Keep the recorded track to undo it (Undo does the same).
      Elsewhere the recording stays, with only its GPS glitches corrected.
      Stretches no road follows, such as an unmapped path or off-road, stay as
      recorded and are listed as places where the route cannot be followed
      exactly, highlighted on the map; choose one to see it. Stretches the
      matching cannot check stay as recorded with no warning, and a result that
      would leave out any part of the track is never used. Without a connection
      the check runs when it returns. Editing a point recalculates only about 1
      km of track on each side of it; the rest of the imported track stays
      exact. Removing a stop, Reverse and Round trip reuse the imported track
      without a new request; a recalculated section joins any gap between track
      segments. On an imported track, Calculate route keeps that same track and
      adds directions from the roads it follows; it never takes another road in
      its place or adds distance you did not cover. Shared links store points
      and settings, then recalculate against current road data; they do not
      embed an imported track, so Copy link says so: share the GPX for the exact
      track. A route with many points and long names can be too long to share as
      a link: Copy link, Route image and Print route then leave the link out,
      and its GPX, TCX or FIT file shares it.
    </p>
    <p>
      Round trip adds the return itinerary. On divided roads, check that stops
      fall on the intended carriageway. Estimated times exclude stops and live
      traffic.
    </p>
    <h2 id="image-en">Share an image</h2>
    <p>
      Route image, in the Export menu, draws the route as a boarding pass to
      send to the people coming along: the map with the start and the
      destination marked (one mark when the route returns to its start) and the
      stops as small dots, leaving out a dot that would cover another mark, the
      day, the departure and the expected arrival with the start and destination
      names, the distance, ascent and travel time, the weather on the way at the
      passage times and the climbs on the profile. Share image, in a recorded
      activity, draws its map colored by speed with the top speed, the highest
      heart rate and the highest point, its distance, moving time, average speed
      and the other values the file carries, and the time spent in each zone of
      speed, heart rate, cadence and power. Choose Feed 4:5 or Stories 9:16 and
      what to show: Day and departure, Start and destination, Weather on the way
      and Climbs for a route; Start and end, Speed, Heart rate, Cadence and
      Power for an activity. Unchecking the start and the destination (or end)
      leaves out their names, the marks on the map and the line within 500 m of
      each, also where the route passes near them again; a route too short to
      keep any line shows none, and no map. The title is then the route's own
      name, or Route, and the suggested message leaves out the link, which opens
      the whole route. The weather shows once Weather has the forecast for the
      departure, and the climbs once Elevation is open: nothing is requested for
      the image. Share sends the PNG through the system share sheet, for a route
      with an editable message. With Start and destination hidden, the suggested
      message leaves out the link; a link you add yourself still reveals the
      route points. Download saves it. The image is made on this device: only
      the map of its own area is loaded, from the same map service, with the
      OpenStreetMap and OpenMapTiles credit drawn on it.
    </p>
    <h2 id="print-en">Print a route</h2>
    <p>
      Print route, in the Export menu, makes a PDF of the route for A4 paper.
      Booklet prints on both sides of the sheets with the printer's usual
      two-sided setting; stack them as they come out and fold them together in
      half into an A5 booklet. Pocket puts 8 small pages on one side of a single
      sheet: fold it in eight, open it, cut along the bold line in the middle,
      by the scissors, and fold it into a book. The cover has the map, distance,
      time, arrival and ascent; then come the elevation profile with its climbs
      and the route points with their passage times and, in the booklet, the
      weather in a line, sunrise and sunset, the distance in the dark, the
      surface, the crossings, the shoulders and the main roads. Attention lists
      its stretches in route order, where each starts, its length and passage
      time. Turn by turn lists the instructions with their distance and time,
      and Weather on the way repeats the Weather cards with where the wind comes
      from and a map whose arrows show where it blows. Space left on a page
      becomes lines for notes, and the back cover has a QR code of the route's
      link. The map can be Gray (streets in light gray and the route in black,
      for any printer), Line (the route alone with a scale and north, which
      needs no connection) or Color. The profile, the weather, Attention and the
      surface, crossings and shoulders show once Elevation, Weather, the
      Attention row and the colorings have them (the sheet says when they are
      not loaded yet), and an imported track gets its turns as the Itinerary
      does; nothing else is requested for the PDF but the map of its own area.
      The pocket book holds three weather cards and about twenty instructions:
      print a booklet for longer routes. Share sends the PDF through the system
      share sheet, from where it can be printed or saved; Download saves it.
    </p>
    <h2 id="weather-en">Departure and weather</h2>
    <p>
      Choose Departure in Trip options. Once the route is ready, weather loads
      automatically after a short pause. There is no request without a date.
      Without a departure you chose, Automatic departure, below the field,
      leaves at the next half hour (10:07 becomes 10:30) and moves forward every
      30 minutes while you plan, so weather, arrival and daylight are ready
      without a click. Editing or clearing the field fixes your choice and
      switches it off; switch it on again to return to the next half hour.
      Switching it off yourself keeps it off on this device, and then there is
      no weather request until you choose a date; Weather says so. Links and
      saved routes keep only a departure you chose. Choosing a date sends
      sampled points and expected dates/times to Open-Meteo. Weather passage
      times use your Average speed. Adjust it to how you travel. Stops and
      traffic are excluded. All displayed times use the device timezone.
      Departures in the last 90 UTC calendar days are accepted. Older departures
      and arrival windows beyond 16 UTC calendar days including today are
      rejected. For past dates, values are archived model estimates, not exact
      observations at each route point. Imported GPX, FIT and TCX tracks work
      too. Samples include endpoints and waypoints, approximately every 20 km,
      evenly spaced between route points so none lands right beside one. Below
      20 km/h, spacing is reduced to about one hour of travel (5 km at 5 km/h,
      for example). Points left free under the maximum go to sharp bends (a turn
      of 60° or more), just past each turn and at least 2 km from other samples,
      so the wind relation follows the new direction. The maximum of 20 points
      takes priority and may require larger gaps. Where the alerts of two
      neighbouring samples differ, one more request adds up to 20 samples
      between them, at least 2.5 km apart, so the cards show where the
      conditions change. A route with more than 20 points keeps the start and
      destination and samples the stops closest to an even spread along the
      route, preferring named stops; the panel says how many stops were sampled.
      Select a weather icon on the map to open its weather card in the panel.
      Selecting a card centers the map on its point and collapses the mobile
      panel; Enter and Space work too. On a road the route uses both ways, such
      as an out-and-back or a round trip, each card says Outbound or Return, and
      return icons hang to the left of their point so both passes stay visible.
      When the map is zoomed out, icons that would cover each other show as one:
      the worst alert among them, otherwise a start, stop or destination,
      otherwise the worst weather, with a +N count of the others (a red border
      when they include alerts). Tap the count, or zoom in, to see them all; the
      cards always list every sample.
    </p>
    <p>
      Speed changes recalculate locally if coverage permits; use Try again if
      the interval is exceeded. Slower travel automatically requests additional
      points if needed for the shorter spacing; faster travel reuses the
      existing points without another request. Track or date changes
      automatically update the weather. Errors allow a manual retry, never
      automatic retry loops. Weather data and sample coordinates stay only in
      page memory, never in storage, application logs or links. Only departure
      is new persisted trip data, in normal links and explicitly saved routes.
      Reopening requests weather again. GPX point timestamps are not added.
    </p>
    <p>
      Hourly temperature, precipitation probability/volume, weather code, wind
      speed/direction, gusts and visibility come from
      <a href="https://open-meteo.com/">Open-Meteo</a>, under
      <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
      Weather data by Open-Meteo; passage times and risk summaries calculated by
      Nautavo. The free API is non-commercial only, no key, HTTPS/CORS; the app
      chooses its address. Limits: 600 calls/minute, 5,000/hour, 10,000/day and
      300,000/month. Every location counts even in one grouped request; over 10
      variables or two weeks increases call accounting. Requests are at least
      six seconds apart with conservative memory budgets, a ten-minute memory
      cache and a 20-second timeout. The cache holds up to 200 locations and
      100,000 hourly entries, reusing covered locations and grouping only
      missing ones. Hits do not extend freshness. Page limits cannot enforce
      aggregate usage. <a href="https://open-meteo.com/en/terms">Terms</a> ·
      <a href="https://open-meteo.com/en/pricing">Call accounting</a> ·
      <a href="https://open-meteo.com/en/docs">Documentation</a>.
    </p>
    <p>
      Forecasts are approximate, on a grid of several kilometres, and may miss
      local showers; passage times depend on stops and traffic. Risk alerts are
      review aids, not official warnings: worst case within ±1 hour, rounded
      outward. Rain: ≥1 mm/h (≥60% probability with less is named Light rain
      likely, without an alert); heavy rain ≥10 mm/h; thunderstorm codes
      95/96/99; fog codes 45/48 or visibility ≤1,000 m; gusts ≥60 km/h;
      cold/possible ice ≤2 °C or freezing codes; extreme heat ≥40 °C; very high
      UV index ≥8 and extreme ≥11. Alerts are ordered by severity; missing data
      is flagged. Real forecast accuracy has not been evaluated.
    </p>
    <p>
      Each sampled point has one card combining weather and risk, without a
      separate alert list, in three lines: the time and the distance along the
      route (with Outbound or Return on a road used both ways); the conditions,
      the temperature and rain (chance and amount, for example 13% · 0.2 mm);
      the wind relative to the route and, in daylight, UV. Other risks take one
      more line, only when there are any, and the date shows only when the day
      changes from the card before (or from the departure). In daylight the card
      also shows the UV index with its WHO category (low 0–2, moderate 3–5, high
      6–7, very high 8–10, extreme 11+); it is a model estimate for open sky,
      without shade or reflection, and is omitted when the service has no value.
      When the UV alert applies, the UV line carries it and shows the range from
      the passage hour to the worst hour around it, for example UV 7–8 · very
      high. Cards with risks use yellow, orange and red by level, and a tab on
      the card names the main risk (for example Heavy rain); cards without risks
      are neutral and have no tab. Consecutive samples with the same conditions
      share one card and one map marker, with time, distance and value ranges (a
      range ending the next day shows the end time with +1) (for example
      10:30–12:30 · 4–9 km and 22–23 °C): the same condition, alerts, wind
      relation and UV category, and temperature within 2 °C, rain chance within
      20 points and wind within 10 km/h of the first of them. The start, stops
      and destination always keep their own card. All cards use the main panel
      scroll.
    </p>
    <p>
      Cards use matching outline SVG icons; map markers use colored, centered
      weather icons. The wind icon accompanies the relative direction and speed.
      Wind compares the direction it comes from with the local track direction:
      headwind within 45° ahead, tailwind within 45° behind, otherwise
      crosswind. Below 1 km/h is calm. The nearest weather hour is used, with
      speed in km/h or mph. Bends use the outgoing edge; the destination uses
      the incoming edge. This is model wind at 10 m, not apparent wind or
      resistance experienced by a vehicle. Terrain and shelter can change local
      wind. Missing direction or speed is reported explicitly. Map arrows point
      toward where wind blows and show speed. Colors indicate headwind (red),
      tailwind (green), crosswind (amber), or calm/unavailable (gray), also
      identified by text. Accessible labels classify mean wind as calm &lt;1
      km/h, light 1–&lt;20, moderate 20–&lt;39, strong 39–&lt;62 and very strong
      ≥62: simplified Beaufort bands, separate from gust alerts. Direction
      follows the
      <a
        href="https://confluence.ecmwf.int/pages/viewpage.action?pageId=133262398"
        >meteorological convention</a
      >.
    </p>
    <h2 id="elevation-en">Elevation</h2>
    <p>
      Open the Elevation tab (on a computer, Elevation at the bottom of the map,
      which opens a strip as wide as the map) to see the elevation profile with
      minimum, maximum and distance-weighted average altitude and the estimated
      elevation gain and loss for the whole route. Move over the chart to see
      the point on the map, its altitude and the elevation gain and loss up to
      there. An imported GPX, FIT or TCX file that records elevation is used as
      is, with no request. Otherwise, only when you open Elevation, up to about
      300 points along the route are sent to Open-Meteo, in groups of 100, and
      the results stay in page memory for ten minutes. After an edit, only the
      legs next to the changed point need new points; while the route is still
      being recalculated, Elevation waits two seconds before asking. Weather and
      elevation share a usage budget for Open-Meteo; when it runs out, a
      countdown shows how long to wait, then the app tries once more on its own.
      If it is still refused, Try again appears when the next countdown ends.
      That data comes from the Copernicus DEM GLO-90 terrain model (about 90 m),
      so bridges, viaducts and tunnels show the ground below or above the road,
      and short steep ramps are smoothed. To remove noise from trees, buildings
      and the model grid, terrain elevation is smoothed over about 850 m and
      gain and loss ignore changes under 2 m; recorded elevation is lightly
      smoothed and ignores changes under 0.3 m. Totals are estimates. Elevation
      recorded by a GPS can be offset or noisy.
    </p>
    <p>
      Climbs, below the statistics, lists each sustained climb in route order:
      where it starts, its length, the elevation gain, the average grade, the
      steepest grade and, with a departure, when you get there. A climb runs
      from a low point to the summit; it ends when the route drops more than 15
      m or stays below its summit for 1.5 km, so short dips do not split it.
      Only climbs with at least 40 m of gain, 400 m of length and a 2.5% average
      are listed. The steepest grade is measured over 500 m with terrain
      elevation, which exaggerates short ramps, and over 100 m with recorded
      elevation. A summit icon marks the hardest climb, the one with the highest
      gain × average grade, a planning aid that does not depend on how you
      travel. Climb stretches are shaded in the chart; select one to see it on
      the map with its start and summit. The terrain model reads the hill above
      a tunnel and the valley under a bridge, so the route's tunnels and bridges
      are looked up with the same request as Surface, Crossings and Shoulder,
      and the profile runs straight through them, from the entrance to the exit;
      the highest point, the ascent, the climbs and the Grade coloring follow.
      Where a tunnel or bridge is not mapped, a climb steeper than 15% over 500
      m is still marked Check: tunnel or bridge? and is never the hardest. On a
      track with separate segments, the cursor and the climb highlights stay in
      their own segment, including the climb highlights in Route image.
    </p>
    <p>
      While Elevation is open, the map marks the highest and lowest points of
      the route with their altitude. To check any point on the map, choose
      Elevation here in the point menu: that one point is sent to Open-Meteo,
      only on that choice, and its approximate altitude from the same terrain
      model appears at the point. Values near cliffs, buildings or water can be
      off. A tap on the map or the close button dismisses it.
    </p>
    <h2 id="surface-en">Surface</h2>
    <p>
      Choose Surface in Route coloring, in Layers and analyses, to color the
      route paved (asphalt, concrete, paving stones or cobblestones) or unpaved
      (compacted, gravel, dirt or impassable); the legend shows each one's share
      of the route. Only when you choose the Surface, Crossings, Shoulder or
      Attention coloring, or open Elevation with a terrain profile (to level it
      through tunnels and over bridges), the route's geometry, routed or
      imported, is sent to the configured Valhalla server in pieces of up to 190
      km, at least 1.5 seconds apart, and the answer stays in page memory for 15
      minutes; after an edit, the pieces before the changed point are not asked
      again. A route that would need more than 10 pieces (about 1,900 km, or an
      imported file in many separate parts) gets no surface. The surface comes
      from OpenStreetMap. Where it is not mapped, Valhalla assumes one from the
      road type: ordinary roads, including small rural ones, count as paved, and
      only farm and forest tracks count as unpaved. So a dirt road without a
      mapped surface shows as Paved, while unpaved stretches are almost always
      mapped ones; the app cannot tell which stretches were assumed. Stretches
      it cannot match to a road, or a piece that fails, show as Unknown. On
      noisy tracks, a parallel road can be matched instead. Check before you
      leave.
    </p>
    <h2 id="crossings-en">Crossings</h2>
    <p>
      Choose Crossings in Route coloring to see the bridges (blue), tunnels
      (dark, dotted) and ferries (purple, dashed) on the route, with an icon on
      the line for each tunnel, ferry, toll, gate and border crossing. The
      legend gives how many of each there are and the length of the bridges,
      tunnels and ferries; tap one to see them on the map. A legend too long for
      one line shows a summary instead; tap it to open the list. Crossings come
      from the same request as Surface, made once for both when you choose
      either coloring. They come from OpenStreetMap: a crossing not mapped there
      does not show, and a parallel road can be matched by mistake, so check
      before you leave. The booklet you print lists them too once the coloring
      has loaded them.
    </p>
    <h2 id="shoulder-en">Shoulder</h2>
    <p>
      Choose Shoulder in Route coloring to see, in green, the stretches where a
      road shoulder is mapped in OpenStreetMap, with their share of the route.
      The rest shows as Not mapped, never as without a shoulder: the router
      cannot tell a road without one from a road whose shoulder was never
      mapped, and most roads have none mapped. Shoulders come from the same
      request as Surface and Crossings, and the booklet you print gives their
      share when some are mapped.
    </p>
    <h2 id="attention-en">Attention</h2>
    <p>
      Every route has an Attention row below the trip line, for the stretches
      worth a look before you leave: steep grades (8% or more, as in Grade),
      unpaved roads (as in Surface), the dark at your departure time (as in
      Daylight) and stretches with no surface data. The dark is calculated on
      your device and shows at once; grades and surface show once loaded. Tap
      the row, or choose Attention in Route coloring, to see them on the map;
      that loads what is missing. The legend counts each kind and frames it on
      the map. Where they overlap the line shows the first in that order, and
      each is still counted. Attention makes the same requests as Grade and
      Surface, and it shows only what those analyses find: unpaved roads not
      mapped in OpenStreetMap show as paved, as in Surface.
    </p>
    <h2 id="navigate-en">Navigate</h2>
    <p>
      Navigation is experimental. Nautavo is made for planning routes: following
      one in the browser works, but it is still being tested and can go wrong.
      Browsers stop following you with the screen off or the tab hidden, iOS
      Safari especially, and without signal your position and the route can be
      lost; the page does not open without a connection. For long trips or
      places with little signal, you can plan here and follow the route with a
      navigation app or device: tap Export, download the GPX, or the TCX or FIT
      course with turns for bike computers and watches, and open the file in
      that app. Open source apps such as OsmAnd and Organic Maps import GPX and
      work offline with maps you download. The start notice says this too and
      its export the route link opens the Export menu.
    </p>
    <p>
      On a phone, press Navigate in the route summary, beside the route's start
      and end, to follow the route on screen. The top of the screen shows the
      next turn, the distance to it and its road, with the turn after it below;
      the bottom shows the time and distance left and the arrival time, using
      your average speed, and End. With the phone sideways, the map fills the
      screen and these show as two cards on its left, with the map in view
      between them; the bottom card's handle opens the list of turns ahead. The
      map turns with you and keeps you in its lower part: while you move it
      follows your direction of travel, and when you stop it follows the
      compass, turning as you point the phone (iOS asks for permission to use
      motion and orientation). Phone compasses point to magnetic north, so the
      app turns their reading to true north, the north of the map, with the
      World Magnetic Model calculated on your phone. If the compass is
      imprecise, iPhones say so and the app asks you to move the phone in a
      figure 8; metal and magnets nearby, such as car mounts, also throw it off.
      Zoom as on the planning map: pinch, double tap, tap with two fingers to
      zoom out, or double tap and hold and drag up or down; when you let go, the
      map slides back to your position and keeps following you. Drag the map
      with one finger to look around, or turn it with two fingers. The route
      ahead is green and the part you have travelled gray, with the way ahead
      always on top; where the route uses a road both ways, close up the two
      passes show side by side, each on the right of its direction. You are the
      green dot, its cone pointing the way. The route button shows the whole
      route, where you can zoom and drag too. Whenever the map is not following
      you as usual, Re-center at the bottom left goes back to it. On a turned
      map, the compass shows where north is; tap it to put north up (while
      following, the map then keeps north up until Re-center). A chip on the map
      says when the GPS is awaited or its signal is weak. The navigation map is
      drawn by your browser from OpenFreeMap vector data, so street names stay
      upright however the map turns; its credits are behind the i button at the
      bottom right. Without the map data the route and your position still show
      over a plain background, and a browser that cannot draw maps (no WebGL)
      shows only the directions.
    </p>
    <p>
      A short safety notice shows each time navigation starts: avoid handling
      the phone while moving, put it in a mount you can see and check the route
      before you leave. Check Don't show this notice again to skip it, and turn
      it back on in Settings.
    </p>
    <p>
      Keep the tab open and the screen on: browsers stop following your location
      with the screen off or in another tab, iOS Safari especially. The app asks
      the browser to keep the screen on while navigating, where the browser
      allows it. Routes without turn directions, such as imported tracks before
      their Itinerary is opened, count down to the destination. When you start
      on a road the route uses more than once, such as halfway along an
      out-and-back route, and you are not moving along it yet, the top of the
      screen asks Which way are you going?, with the next route point and the
      distance left for each way: tap yours, or start moving and the app tells
      from your direction. Near the start of the route it never asks. If you
      leave the route for a few seconds (farther than 50 m, or more when the GPS
      is imprecise), the card turns amber and says Back to route, with an arrow
      and the straight-line distance to a point on the route ahead of you, and
      the map shows a dashed line to it. The arrow does not know the roads: take
      the streets that lead there. It needs no connection. Online, after 15
      seconds off the route the app recalculates a way back to the planned
      route, at most once a minute; Recalculate route asks right away within the
      same limit. The new path is used only during this navigation; the planned
      route does not change. To follow the planned track exactly, as in an
      event, uncheck Recalculate the route automatically in the start notice or
      in Settings, or tap Turn off on the reminder shown when navigation starts
      without the notice; Recalculate route still asks when you tap it. Tap or
      drag up the bottom bar (a sheet with a handle, like the route panel) to
      list the turns and route points ahead, with their distance and, for route
      points, the arrival time; the road you are on comes first, highlighted,
      with its stage of the route (Step 2 of 6). Drag it down, tap it again or
      press Escape to close it, while navigation goes on underneath. To hear the
      directions, check Speak the directions in the start notice or in Settings,
      or tap the speaker button on the navigation screen: the browser's speech
      synthesis says each turn ahead, the arrival, leaving the route and a
      recalculated route, in the interface language; it is off by default and
      stays quiet while the page is hidden. The browser and the system choose
      the voice, and some voices are processed by a remote service, so Nautavo
      does not guarantee that the speech stays on your device or works without a
      connection. On an iPhone, the browser's voice follows the ring/silent
      switch, so turn silent mode off to hear it, and it pauses music or
      podcasts playing in other apps; only native apps can mix their voice with
      them. A round badge at the bottom left shows your current speed (0 when
      stopped, hidden with a weak signal). The time left and the arrival start
      from your average speed and, over the first 10 minutes, move to the trip's
      own average with stops, measured on your device. Weather is shown in the
      planner, where it is current, not while navigating. When the sun sets or
      rises before you arrive, within the hour, a chip at the top left says so
      (Sunset in 40 min); it is worked out on your device from the route and
      your speed, with no request. With the voice on, the sunset is said once,
      30 minutes before. When the planner has loaded Attention's grades or
      surface, a chip also names a steep or unpaved stretch within 1 km ahead,
      and what is left of it while you are on it (Steep in 600 m); it is never
      spoken and leaves the directions as they are. There is no live traffic.
      Your location is watched only from Start navigation until End, pauses
      while the page is hidden and is never stored; if the page reloads during
      navigation, it offers Continue navigation, on the same route, because this
      tab keeps the route and the distance travelled until you end, arrive or 30
      minutes pass; a recalculation sends only your current position to the
      routing server.
    </p>
    <p>
      Before a reload, a stop passed only during a deviation stays a target for
      recalculation.
    </p>
    <h2 id="travel-en">Simulate route</h2>
    <p>
      Press Simulate route (beside the route's name; on a phone, Simulate beside
      Navigate, or a play button where the route's name needs the room) to
      replay the route on the navigation screen before you leave, as it will
      look on the way: the next turn and the one after it, the distance to them,
      the time and distance left and the arrival. It always opens paused at the
      start. Press play and choose 1×, 2×, 5× or 10× (1× moves 250 m per second,
      10× 2.5 km per second), or drag the slider at the bottom; the arrival
      follows your departure at your average speed, or the current time without
      one. It has the same layout as navigation, with the guidance in cards over
      the map on a screen held sideways. It uses no location, as a notice says
      when it opens, and sends no request besides the map; End returns to the
      planner.
    </p>
    <h2 id="activities-en">Recorded activities</h2>
    <p>
      Import a GPX, FIT or TCX file with recorded times, such as an activity
      from a bike computer, watch or app, and it opens as a recorded activity,
      apart from the route you are planning: the panel shows its distance,
      moving and total time, average and maximum speed, and the heart rate,
      cadence, power, left/right power balance and temperature the file carries,
      with the climb from its recorded elevation; values the file does not have
      are not shown. Stops are times standing still or paused (auto-pause, a
      stopped timer). Charts, below the values, draws altitude, speed, heart
      rate, cadence and power over the distance, with a tick where each stop of
      a minute or more happened (open on a computer, closed on a phone); moving
      the pointer or a finger across them shows every value at that point, the
      time since the start and the time of day, and marks the point on the map.
      The map labels the top speed, the highest heart rate and the highest
      point. In Layers and analyses, Route coloring colors the track by speed,
      heart rate, power or grade: five zones evenly spaced within the activity's
      own values (the slowest and fastest 5 % left out), with their limits in
      the legend, since Nautavo keeps no rider profile such as a maximum heart
      rate. Surface and Daylight need the planner's route and are off while an
      activity is open; the coloring chosen here is not kept, and the planner's
      returns on close. Play activity replays it on a clear map at the recorded
      pace, at 1×, 10×, 60× or 300× real time. The card below is a data page, as
      on a bike computer: the time ridden and the distance, then fields for
      speed, heart rate, cadence, power, left/right power balance, altitude,
      grade and climb so far, with temperature and time of day to add; the
      fields share as few lines as the screen allows. Values shown, beside the
      map buttons, picks the fields, remembered on this device. A short notice
      marks the top speed and the highest heart rate, cadence, power and point
      as the replay passes them, in the color of its label on the map; notices
      that come together stack and each leaves after a few seconds. Stops of a
      minute or more are skipped, with a short notice. Use as route imports the
      same file as a route, as above. Close activity returns to the planner
      exactly as you left it. The activity is read on this device only and kept
      only while the page is open: it is not saved, linked or sent anywhere, and
      no request is made besides the map.
    </p>
    <h2 id="daylight-en">Daylight</h2>
    <p>
      When part of the trip falls in the dark, the Attention row says how far,
      with the departure that avoids it: when daylight starts at the start, for
      a start in the dark, or the latest departure that arrives before sunset.
      When the trip takes longer than the daylight at your speed, no departure
      avoids it, and the row says so. Tap it to see the dark stretches on the
      map.
    </p>
    <p>
      Everything is calculated on your device, with no request. Sunrise and
      sunset are when the sun's upper edge crosses a sea-level horizon (0.833°
      below it, including refraction); civil twilight lasts until the sun is 6°
      below the horizon, and after that the route counts as dark. Passage times
      use the same speed as weather, without stops, and times use your device's
      time zone. Mountains, valleys, clouds and street lighting change the real
      light. Near the poles the sun may stay up or down all day.
    </p>
    <h2 id="time-en">Travel time</h2>
    <p>
      Time, arrival, weather passage times and daylight all come from the route
      distance and your average speed, not from the routing service. In Trip
      options, drag the Average speed slider: values go 1 by 1 up to 40 km/h (25
      mph), then in larger steps up to 120 km/h or 75 mph, starting at 20 km/h
      (13 mph). The speed is remembered on this device and changes only when you
      move the slider; switching units converts it to the nearest position.
      Route links and saved routes do not carry it, so opening one never changes
      your speed. The estimate excludes stops and traffic. The route summary
      shows the distance, the ascent and, when a departure is set, the arrival
      time with the time of the trip below it (else the time alone), with the
      speed used. Ascent shows Show until you tap it: the tap loads the
      elevation, as opening Elevation does (on a computer it also opens the
      Elevation strip), and later routes show it too; a file with recorded
      elevation shows it at once. Trip options, right below, holds the departure
      date, the average speed, Prefer main roads and Avoid unpaved roads; it
      shows from the first point on and, once the route shows, folds into those
      values, the road options on a line of their own (tap it to change them).
      Itinerary, the tab after Points, shows the highway references, each road
      with its distance. When the router provides it, each step shows its
      maneuver and an arrow, with the road and its distance on the line below:
      turn left or right (slightly, sharp), U-turn, keep left or right, ramps
      and exits, and the roundabout exit to take. Where the road's sign is
      mapped, a step also shows the route number on the sign and its first
      destination (toward Ilha do Governador), in place of a road without a name
      or on a line of its own below a named one; navigation shows them the same
      way. Each instruction also shows its position along the route (for example
      km 12.3, or mi in miles); select it to center the map on that spot, which
      stays marked until you click the map. With Prefer main roads, long local
      roads are highlighted; the summary counts them with their length (15 local
      road sections · 6.2 km), and selecting that line opens the itinerary at
      the first one. A route point placed away from a road, such as inside a
      park, is routed from the nearest road, and the summary says how far it is.
      To keep each road on one line beside its distance, common words in road
      names are abbreviated (R., Av., Estr., Prof., St, Ave) and a name still
      too long ends in an ellipsis; the full name appears when you hover and is
      read by screen readers. When you open the Itinerary of an imported track,
      the app asks the OSRM server to match the track to the roads (points about
      every 300 to 400 m, 10 per request, so long tracks take up to a minute;
      after an edit, only the stretches next to the changed point are asked
      again) and shows the directions on the exact imported track; stretches off
      the road network have none. A route saved before turn directions existed
      gets them with one request when you open its Itinerary, only if the road
      is the same; the saved route keeps its geometry and stores the directions;
      if the road has changed, it remembers that and does not ask again.
      Instructions follow the driving profile and describe the road network.
    </p>
    <h2 id="units-en">Units and undo</h2>
    <p>
      In Settings, choose Distance (kilometers or miles: distances, speeds, wind
      and altitude) and Temperature (Celsius or Fahrenheit: weather temperature,
      with rain in millimeters or inches). Each starts as Auto, which follows
      your device's time zone or, when the time zone names no place (such as
      UTC), your browser's language region, and shows what it chose, for example
      Auto (km). Units are remembered on this device and apply at once,
      independently of language; route links and saved routes do not carry them,
      so a shared route opens in the units of whoever opens it. GPX coordinates
      are unchanged. Undo restores up to 50 changes in this tab, including
      moved, removed or reordered points, and Redo brings back what Undo took
      away, until the next change. Ctrl+Z or ⌘Z, and Ctrl+Shift+Z, Ctrl+Y or ⇧⌘Z
      to redo, work outside text fields, which keep the normal text undo.
    </p>
    <h2 id="lock-en">Lock editing</h2>
    <p>
      The padlock in the map tools locks the route against accidental changes.
      While it is locked, points cannot be added, moved, edited, reordered or
      removed, and undo, redo, Calculate route, GPX import and opening a saved
      route are paused. Zoom, map layers, weather, the route summary, download,
      sharing and saving still work. The lock lasts until you unlock it or
      reload the page.
    </p>
    <h2 id="settings-en">Settings</h2>
    <p>
      Open Settings in the main navigation (in More, on phones). General
      (language, distance and temperature), Map and points, Navigation and
      Backup apply at once; the account has its own area, My account (above).
      Services shows, for each group of services (routes, search, weather and
      map), the last result this page got, the requests it sent and the limit
      each service publishes, with Open-Meteo's budget of coordinates; nothing
      there is stored or sent, and the counts are this page's only, while the
      limits apply to your whole connection. The app chooses the servers.
    </p>
    <h2 id="privacy-en">Public services and privacy</h2>
    <p>
      The default servers are public and shared, with limited capacity. Photon
      suggests addresses while typing; Nominatim is only used by Enter without a
      selected suggestion, including if suggestions fail, and to name the new
      place of a point you moved. Those requests go through this site's server,
      which asks Nominatim at most once every 1.1 seconds for all users
      together, as its one-request-per-second limit requires, and answers a
      repeated search from its cache; when it is busy, the search asks you to
      try again later. Use your own service before scaling. Routing changes are
      debounced and serialized; with Prefer main roads (the default) or Avoid
      unpaved roads Valhalla routes and OSRM is the fallback, and without them
      the other way round. Route requests also go through this site's server,
      which asks each routing server at most once every 1.1 seconds for all
      users together and answers a repeated route from its cache.
    </p>
    <p>
      Without an account there are no cookies; the optional account uses one
      session cookie of this site, and keeps your email and synced routes on its
      server. Visits and how often each feature is used are counted without
      cookies and without identifying you, never with places or routes (<a
        href="./privacy"
        data-page-link
        >privacy</a
      >). Coordinates, searches and visible map tiles are sent to the selected
      services. Links include your locations. The browser stores a search
      timestamp to coordinate tabs, and the named routes and favorite places you
      explicitly save in local IndexedDB. It also remembers your preferences and
      the panel state; the only location among them is the map view you last
      left (center and zoom), and while navigating this tab keeps the route and
      the distance travelled, never your position, until navigation ends. A
      recorded activity's times, heart rate and other sensor values are read on
      this device and kept only while the page is open. Do not enter
      confidential addresses.
    </p>
    <p>
      <a href="https://operations.osmfoundation.org/policies/nominatim/"
        >Nominatim policy</a
      >
      ·
      <a href="https://openfreemap.org/tos/">OpenFreeMap terms</a>
    </p>
    <p>
      Routing sends control coordinates and options to
      https://valhalla1.openstreetmap.de (with Prefer main roads or Avoid
      unpaved roads) or https://router.project-osrm.org, and to the other one if
      the first fails, through this site's server, which asks them without your
      IP address and keeps each route request and its answer up to 6 hours in
      Cloudflare's cache, with nothing about who asked; a route back from your
      position while navigating is never kept. If that server fails, the page
      asks the routing server directly once. The route data uses
      OpenStreetMap/ODbL. The
      <a href="https://routing.openstreetmap.de/about.html">OSRM operator</a>
      documents a one-request/second limit and server-side route logs; the page
      spaces routing starts by at least 1.5 seconds. A separate Valhalla numeric
      quota was not verified; when the Surface coloring is chosen, the route's
      geometry goes to the Valhalla server in pieces of up to 190 km. Address
      text goes to https://photon.komoot.io while typing or, on Enter, to this
      site's server, which asks https://nominatim.openstreetmap.org without your
      IP address, and a moved point's coordinates go the same way for the name
      of its new place; that server keeps each search and its answer up to 7
      days in Cloudflare's cache, with nothing about who asked, and if it fails
      the page asks Nominatim directly once. Both use OSM/ODbL data.
    </p>
    <p>
      The approximate region comes from the site's own server (Cloudflare),
      which reads it from the request's IP address, rounds it to about 11 km and
      keeps nothing; no other service is asked. Weather and, when Elevation is
      opened, Show is tapped in the summary's Ascent, the Grade coloring is
      chosen or Elevation here is asked for a point, elevation use
      https://api.open-meteo.com. The planner and navigation maps request their
      style, fonts, icons and the vector data of the area shown from
      https://tiles.openfreemap.org; Topographic adds terrain images, asked
      through Nautavo's server, which fetches them from
      https://s3.amazonaws.com/elevation-tiles-prod without your IP address and
      keeps them in Cloudflare's cache (if it fails, or has served its share of
      tiles for the day, the app asks that address directly for the rest of the
      visit), and Satellite imagery from https://tiles.maps.eox.at. Only the
      active layer requests images. Cloudflare receives requests for the site
      files. External providers receive the request IP and normal browser
      metadata and may keep their own logs. URL fragments are not sent in HTTP
      requests. Browser HTTP caching of ordinary map tiles follows provider
      headers; there is no added offline storage. A share image and a printed
      route's PDF are made on this device and leave it only when you share or
      download them.
    </p>
    <h2 id="open-source-en">Open source</h2>
    <p>
      Nautavo's code is open source under the MIT license. MapLibre GL JS and
      maplibre-contour use BSD 3-Clause and fflate MIT; see the
      <a href="./THIRD_PARTY_NOTICES.txt">complete third-party notice</a>. Map
      data ©
      <a href="https://www.openstreetmap.org/copyright"
        >OpenStreetMap contributors</a
      >. Built with MapLibre GL JS, OSRM, Valhalla, Nominatim and Photon. The
      map by MapLibre GL JS and OpenFreeMap, © OpenMapTiles; relief from Terrain
      Tiles (Mapzen) and satellite imagery by EOX. Weather data by Open-Meteo
      (CC BY 4.0); elevation data from the Copernicus DEM GLO-90 via Open-Meteo.
      Compass headings are corrected to true north with the World Magnetic Model
      (NOAA NCEI and BGS, public domain). Source and license links appear in the
      respective sections above and in the map's credits.
    </p>
  </article>
  <article id="help-pt" lang="pt-BR" hidden>
    <h1>Ajuda</h1>
    <p>
      Veja as <a href="./changelog" data-page-link>Novidades</a> para as
      mudanças recentes. Para comparar o Nautavo com outros planejadores, veja
      <a href="./komoot-alternative" data-page-link>Nautavo e Komoot</a>
      e o
      <a href="./compare-route-planners" data-page-link
        >comparativo de planejadores de rotas</a
      >. Os guias mostram como
      <a href="./create-a-gpx-file" data-page-link>criar um arquivo GPX</a>
      e
      <a href="./plan-a-cycling-route" data-page-link
        >planejar uma rota de ciclismo</a
      >. A página de <a href="./privacy" data-page-link>privacidade</a> diz o
      que o app guarda e envia, e os
      <a href="./terms" data-page-link>termos de uso</a> como ele é oferecido.
    </p>
    <nav class="help-index" aria-label="Conteúdo">
      <ul>
        <li>
          <a href="?section=create" data-section="create">Criar uma rota</a>
        </li>
        <li>
          <a href="?section=layers" data-section="layers">Camadas e análises</a>
        </li>
        <li>
          <a href="?section=touch" data-section="touch"
            >Toque, sugestões e compartilhamento de GPX</a
          >
        </li>
        <li>
          <a href="?section=map" data-section="map">Mapa e localização</a>
        </li>
        <li>
          <a href="?section=main-roads" data-section="main-roads"
            >Escolher vias principais</a
          >
        </li>
        <li>
          <a href="?section=saved" data-section="saved">Rotas salvas</a>
        </li>
        <li>
          <a href="?section=account" data-section="account"
            >Conta e sincronização</a
          >
        </li>
        <li>
          <a href="?section=gpx" data-section="gpx">GPX, importação e links</a>
        </li>
        <li>
          <a href="?section=image" data-section="image"
            >Compartilhar uma imagem</a
          >
        </li>
        <li>
          <a href="?section=print" data-section="print">Imprimir uma rota</a>
        </li>
        <li>
          <a href="?section=weather" data-section="weather">Partida e clima</a>
        </li>
        <li>
          <a href="?section=elevation" data-section="elevation">Elevação</a>
        </li>
        <li>
          <a href="?section=surface" data-section="surface">Pavimento</a>
        </li>
        <li>
          <a href="?section=crossings" data-section="crossings">Travessias</a>
        </li>
        <li>
          <a href="?section=shoulder" data-section="shoulder">Acostamento</a>
        </li>
        <li>
          <a href="?section=attention" data-section="attention">Atenção</a>
        </li>
        <li>
          <a href="?section=navigate" data-section="navigate">Navegar</a>
        </li>
        <li>
          <a href="?section=travel" data-section="travel">Simular percurso</a>
        </li>
        <li>
          <a href="?section=activities" data-section="activities"
            >Atividades gravadas</a
          >
        </li>
        <li>
          <a href="?section=daylight" data-section="daylight">Luz do dia</a>
        </li>
        <li>
          <a href="?section=time" data-section="time">Tempo de viagem</a>
        </li>
        <li>
          <a href="?section=units" data-section="units">Unidades e desfazer</a>
        </li>
        <li>
          <a href="?section=lock" data-section="lock">Bloquear edição</a>
        </li>
        <li>
          <a href="?section=settings" data-section="settings">Ajustes</a>
        </li>
        <li>
          <a href="?section=privacy" data-section="privacy"
            >Serviços públicos e privacidade</a
          >
        </li>
        <li>
          <a href="?section=open-source" data-section="open-source"
            >Código aberto</a
          >
        </li>
      </ul>
    </nav>
    <div class="help-navi">
      <div>
        <p class="help-navi-hello">Oi, eu sou a Navi</p>
        <h2 id="create-pt">Criar uma rota</h2>
        <p class="help-navi-lead">
          Marque o início e o destino. Depois, ajuste o caminho do seu jeito.
        </p>
      </div>
      <img
        class="help-navi-art"
        src="/src/brand/navi.webp"
        width="288"
        height="362"
        alt=""
        data-wave
      />
    </div>
    <p>
      Informe endereço ou latitude, longitude nos campos Início e Destino.
      Coordenadas são aplicadas automaticamente; para endereços, toque em
      escolha uma sugestão enquanto digita, ou pressione Enter para uma busca
      explícita. Um campo em foco também oferece Minha localização e Escolher no
      mapa (mova o mapa sob o marcador fixo no centro e escolha Confirmar), que
      dão lugar às sugestões quando você digita; o × dentro do campo apaga o
      texto, e o × ao lado remove o ponto. As sugestões mostram a distância até
      o ponto anterior, ou o seguinte, da rota. No desktop, um clique no mapa
      também define o próximo ponto vazio, ou o ponto cujo número você escolheu
      na lista; com todos os pontos definidos, um clique em outro lugar do mapa
      não muda nada. Arraste marcadores para ajustar: um ponto com nome de lugar
      passa a ter o nome do novo lugar, ou mostra as coordenadas se não houver
      um; em telas de toque, uma lupa acima do dedo mostra o ponto exato sob o
      marcador enquanto você arrasta. Em Ajustes, Mover pontos pode ser Mira:
      toque num marcador, mova o mapa sob o marcador fixo no centro e escolha
      Confirmar, ou Cancelar para deixar o ponto onde estava. Para a rota passar
      por outra via, arraste a linha dela: no computador, uma alça aparece onde
      o ponteiro chega perto da linha; em telas de toque, toque na linha para
      mostrar a alça e arraste-a, ou toque nela para adicionar uma parada ali
      mesmo (com Mira, o toque posiciona a parada desse jeito). A nova parada
      entra entre os dois pontos daquele trecho da rota. Com três pontos ou
      mais, também dá para remover um pelo mapa: arraste-o até a lixeira que
      aparece embaixo do mapa, ou toque nele (clique direito no computador) e
      escolha Remover parada; com Mira, o mesmo toque oferece Mover ponto. Um
      ponto em foco também sai com a tecla Delete. A rota é calculada sozinha
      após cada mudança; quando um cálculo falha, Tentar novamente o repete. Um
      servidor lento continua sendo esperado: depois de 8 segundos o status
      avisa e oferece Cancelar, e qualquer mudança na rota substitui o cálculo
      em andamento. Cada ponto mostra seu número: o 1 é o início, o último é o
      destino e os do meio são paradas; um campo vazio mostra o seu papel
      (Início, Adicionar parada, Destino); toque num número para selecionar o
      ponto e vê-lo no mapa. Para reordenar, segure a alça ≡ no fim de um campo
      e arraste para cima ou para baixo, ou dê foco a ela e use as setas do
      teclado. Use Desfazer, nas ferramentas do mapa, para recuperar uma
      alteração, Refazer para trazê-la de volta ou × para remover um ponto.
    </p>
    <p>
      Em telas pequenas, a ordem das ferramentas do mapa é localização, camadas,
      Desfazer e Refazer quando disponíveis, Mais ferramentas do mapa (…) e a
      bússola quando o mapa estiver girado. Mais ferramentas do mapa reúne Tela
      cheia, Ver rota e Bloquear edição. Cada ferramenta tem dica e nome
      acessível. Use o gesto de pinça com dois dedos ou um toque duplo para o
      zoom. Com um dedo só, toque duas vezes e mantenha o dedo no segundo toque,
      depois arraste para baixo para aproximar ou para cima para afastar. Gire
      dois dedos para girar o mapa (uma pinça com pouco giro só amplia); no
      computador, arraste com o botão direito do mouse ou segurando Ctrl. Com o
      mapa girado, a bússola volta o norte para cima; rótulos e marcadores ficam
      em pé, e Ver rota mantém o giro. Ver rota enquadra a rota inteira; editar
      pontos mantém o mapa onde está, e só abrir uma rota (link, arquivo, rota
      salva) a enquadra sozinho. Ajuda, na navegação principal (em Mais, no
      celular), abre estas instruções; os campos de endereço sugerem locais ao
      digitar; o ícone de pin seleciona o ponto no mapa.
    </p>
    <h2 id="layers-pt">Camadas e análises</h2>
    <p>
      Camadas e análises mostra os mapas base lado a lado, cada um com uma
      pequena prévia, e depois Colorir a rota e Marcas da rota, que são chaves
      liga e desliga; no celular em pé, abre a partir do rodapé da tela. Marcas
      da rota acrescentam setas de direção ao longo da rota (ligadas por
      padrão). Onde a rota usa a mesma estrada nos dois sentidos, como numa ida
      e volta, ela aparece como uma só linha com setas de dois sentidos; onde as
      duas passagens se afastam, como nas duas pistas de uma estrada duplicada,
      cada uma aparece onde passa, com setas no seu sentido. As setas não se
      amontoam nas curvas fechadas, e ao colorir a rota cada passagem pinta a
      sua metade da estrada usada nos dois sentidos, em qualquer zoom. Clima no
      mapa (ligado por padrão) mostra ou esconde os ícones de clima e as setas
      de vento no mapa; os cards de clima no painel continuam de qualquer forma.
      Essas marcas só aparecem no mapa e ficam guardadas neste aparelho.
    </p>
    <p>
      Colorir a rota, em Camadas e análises, colore a linha da rota por um tema
      de cada vez, com uma legenda no canto inferior esquerdo do mapa. Luz do
      dia mostra, depois que você escolhe a data de partida, os trechos
      percorridos de dia (âmbar), no crepúsculo civil (violeta) ou no escuro
      (azul-escuro), com os mesmos horários de passagem da linha Atenção no
      resumo. Inclinação mostra onde a rota sobe ou desce: azul nas descidas
      (mais escuro a partir de 8%), cinza nos trechos planos, abaixo de 3%,
      laranja nas subidas de 3 a 8% e vermelho a partir de 8%, medida em 500 m
      de elevação do terreno (100 m para a elevação gravada num arquivo
      importado). Escolhê-la pede a elevação da rota, como abrir Elevação; um
      arquivo com elevação gravada não precisa de pedido. Pavimento colore a
      rota pelo pavimento da via, com a parte da rota de cada pavimento na
      legenda; escolhê-lo pede o pavimento (veja Pavimento abaixo). Nenhuma
      volta à rota simples. A escolha fica guardada só neste aparelho e nunca
      entra em links nem em rotas salvas.
    </p>
    <p>
      Toque no botão redondo i no canto inferior direito do mapa para abrir os
      créditos completos e as licenças da camada ativa. Os links abrem em nova
      aba. Fechar, Escape ou um toque fora do card fecha o modal e devolve o
      foco ao botão. Trocar de camada fecha o modal e atualiza seu conteúdo. Em
      telas pequenas, ele fica logo acima do painel da rota, e só o painel em
      altura total o esconde.
    </p>
    <p>
      O planejador e a navegação desenham o mesmo mapa, os blocos vetoriais do
      OpenFreeMap com dados do OpenStreetMap, com os nomes das placas das ruas.
      Abra Camadas e análises e escolha Padrão, Topográfico (o mesmo mapa com
      sombreamento do relevo e curvas de nível do Terrain Tiles no AWS Open
      Data) ou Satélite (EOX Sentinel-2 cloudless 2025, CC BY-NC-SA 4.0, apenas
      uso não comercial), com os rótulos do mapa por cima. O satélite é um
      mosaico regional, não uma imagem ao vivo nem em nível de rua; o zoom acima
      do nível nativo amplia os pixels. Sem acesso ao mapa, a rota ainda aparece
      sobre um fundo neutro. Um navegador sem WebGL não consegue desenhar o
      mapa; o painel continua planejando, calculando e exportando a rota, e as
      ferramentas do mapa somem.
    </p>
    <p>
      Só a camada ativa requisita tiles. Seus provedores recebem seu IP e a área
      visível do mapa. Mantenha os créditos visíveis e respeite os limites de
      uso justo; não há garantia de disponibilidade. O aparelho lembra sua
      escolha fora das rotas compartilhadas; trocar camadas mantém o GPX
      completo intacto. Use setas e Enter no menu ou Escape para fechá-lo.
      Fontes e links das licenças estão nos créditos do mapa, no botão i.
    </p>
    <h2 id="touch-pt">Toque, sugestões e compartilhamento de GPX</h2>
    <p>
      Segure um ponto do mapa por cerca de meio segundo, sem arrastar, ou clique
      com o botão direito no desktop (Shift+F10 pelo teclado), e escolha
      Elevação aqui para ver a altitude aproximada, mesmo com a edição
      bloqueada; um toque ou Escape fecha o menu. Os pontos da rota não são
      definidos por esse menu: digite-os, clique no mapa no desktop ou mova um
      marcador.
    </p>
    <p>
      No celular, só o mapa amplia: um toque duplo ou uma pinça fora dele não
      aumenta a página, que assim nunca amplia sem querer, e tudo cabe na tela.
      A Ajuda e as Novidades continuam ampliando com a pinça, e os ajustes de
      tamanho de texto e zoom do navegador e do celular continuam funcionando.
    </p>
    <p>
      Após 3 caracteres de endereço, Photon oferece até cinco sugestões.
      Coordenadas numéricas, inclusive incompletas, ficam no aparelho. Use setas
      e Enter ou toque em uma sugestão; Escape fecha a lista. O texto digitado e
      um viés aproximado do centro do mapa vão ao serviço Photon configurado. Se
      falhar, pressione Enter para uma busca explícita no Nominatim. Os serviços
      públicos têm capacidade limitada.
    </p>
    <p>
      Num celular ou tablet cujo navegador permite compartilhar arquivos, Baixar
      GPX vira Compartilhar GPX: abre a janela de compartilhamento do sistema
      com o arquivo nomeado pela rota, de onde você pode enviá-lo ou salvá-lo em
      Arquivos. Do mesmo jeito, Salvar backup, em Ajustes, abre a janela de
      compartilhamento. Assim o nome do arquivo se mantém em navegadores que
      salvariam o download com um nome aleatório, como o Firefox no iPhone. Num
      computador que permite compartilhar arquivos, Compartilhar fica ao lado do
      download. O compartilhamento usa o mesmo traçado completo e nome do
      download; cancelar não mostra erro, e, se o compartilhamento falhar, o
      arquivo é baixado. Apenas o desenho no mapa é simplificado a cada zoom;
      exportações e rotas salvas mantêm todos os pontos.
    </p>
    <h2 id="map-pt">Mapa e localização</h2>
    <p>
      O Nautavo tem quatro áreas: Planejar, Salvos, Ajustes e Minha conta. No
      celular, uma barra embaixo da tela tem Planejar, Salvos, Minha conta e
      Mais, cada ícone acima do nome (ao lado dele com o celular deitado); Mais
      abre um menu com Ajustes, Ajuda e Novidades, e onde a barra tem espaço
      Ajustes fica nela. Em telas largas, um trilho à esquerda tem as quatro
      áreas no topo e Ajuda e Novidades no pé. Planejar é o painel da rota e o
      mapa. Outra área aparece no lugar deles e deixa a rota, os pontos, o mapa
      e o painel como estavam, e voltar a Planejar continua de onde você parou.
      Cada área tem seu próprio endereço, como /saved, que recarregar a página
      ou um favorito do navegador abre, e o Voltar e o Avançar do navegador
      passam pelas áreas que você abriu, com a sua rota mantida. A barra sai do
      caminho enquanto o teclado está aberto ou você marca um ponto com a mira,
      e a tela de navegação a cobre. Ajuda e Novidades abrem no mesmo lugar:
      Planejar, ou o Voltar do navegador, leva de volta à rota que você estava
      editando, com o que você tinha digitado. Se você abriu Ajuda ou Novidades
      pelo endereço próprio, ou recarregou a página, o planejador abre com a
      rota desse endereço, calculada de novo. Minha conta só aparece onde há
      contas.
    </p>
    <p>
      O painel da rota é um painel lateral em telas largas, com um botão no
      cabeçalho para ocultá-lo, e uma folha inferior no celular. Toque na alça
      da folha para abrir ou fechar, ou arraste a alça ou o próprio painel para
      meia altura ou altura cheia (no teclado, as setas para cima e para baixo
      na alça); com o celular deitado, a folha vira um painel à esquerda do mapa
      e, fechada, mantém só o topo e os botões. O topo dela sempre mostra a
      distância e o tempo da rota e o último status, e, fechada, ela ainda
      mostra Salvar rota e Exportar quando há uma rota. O nome da rota (no
      celular, com Simular e Navegar ao lado), a distância, a subida e a
      chegada, Opções da viagem e as abas da rota vêm primeiro, acima dos
      pontos, que são a primeira aba; tocar no campo de um ponto sobe a folha
      para altura cheia com o campo e o menu à vista, e ela volta a descer
      quando você sai do campo. Importar GPX, FIT ou TCX é sempre o último botão
      da barra de ações, com ou sem rota. Sem nenhum ponto, o painel mostra
      Planeje uma rota com os jeitos de começar: Escolher no mapa (a mira marca
      o início) e Importar; Salvar rota e Exportar aparecem quando a rota
      estiver pronta. Suas rotas salvas e seus lugares favoritos ficam em
      Salvos, e um favorito também aparece no menu de todos os pontos. O estado
      do painel é lembrado durante a sessão desta aba. Tela cheia expande o
      mapa; toque novamente ou pressione Escape para sair.
    </p>
    <p>
      Usar minha localização solicita a posição diretamente. O navegador pede
      permissão quando necessário, sem tela preliminar de confirmação. Depois
      que a localização é permitida para este site, um ponto azul mostra sua
      posição no mapa sempre que a página está aberta, sem precisar tocar, e um
      círculo mais claro mostra a margem de erro: quanto maior o círculo, menos
      precisa a localização. O ponto fica cinza quando nenhuma posição nova
      chega por 30 segundos. Toque no botão para centralizar o mapa no ponto; o
      mapa passa a acompanhá-lo até você movê-lo, e o botão centraliza de novo.
      O botão não desliga a localização: para parar, bloqueie a localização
      deste site nas configurações do navegador. O ponto pausa enquanto a página
      está oculta ou durante a navegação e não altera a rota; para usá-la como
      ponto da rota, escolha Minha localização no campo de um ponto, que usa a
      posição exata, como um toque no mapa; como todo ponto da rota, ela é
      enviada aos serviços que calculam a rota e o clima, e os links a levam. Se
      a permissão for negada, abra as permissões deste site nas configurações do
      navegador e libere Localização, depois tente novamente. O mapa continua
      utilizável sem GPS.
    </p>
    <p>
      A vista inicial prioriza a rota da URL, depois o GPS já autorizado, que
      abre o mapa em você com zoom de rua assim que chega a primeira posição
      (sem consultar a região por IP). Já autorizado quer dizer que o navegador
      informa a localização como permitida para este site sem perguntar; no
      iPhone, o Safari só faz isso quando o site está como Permitir nos ajustes,
      e os outros navegadores do iPhone em geral não conseguem informar. Quando
      o navegador não informa, o mapa abre onde você o deixou da última vez
      neste navegador (o centro e o zoom ficam só no aparelho e nunca são
      enviados); com a localização negada, ou sem essa última vista, usa a
      região aproximada por IP e depois o fuso/idioma do navegador. O app nunca
      pede a localização sozinho. Para impedir consultas por IP, abra Ajustes ›
      Mapa e pontos e desative Abrir perto de mim. O próprio servidor do site
      estima a região pelo seu endereço IP e não guarda nada. O ponto de
      localização nunca é guardado nem enviado; o GPS só sai do aparelho como um
      ponto da rota que você escolheu ou como a posição atual num recálculo da
      navegação; as requisições de tiles revelam a área visível.
    </p>
    <h2 id="main-roads-pt">Escolher vias principais</h2>
    <p>
      Adicione paradas diretamente nas vias desejadas. A lista mostra os nomes e
      referências retornados pelo roteador. A opção Preferir vias principais,
      ligada por padrão, pede ao roteador Valhalla uma rota que favorece
      rodovias (o OSRM se o Valhalla falhar; com a opção desligada, o OSRM
      primeiro) e sinaliza os trechos locais com 500 m ou mais que restarem; não
      exclui todas as vias locais. Avenidas principais sem referência também
      podem ser sinalizadas. Vias de acesso podem ser necessárias.
    </p>
    <p>
      Evitar vias sem asfalto, logo abaixo, pede ao Valhalla uma rota sem as
      vias sem asfalto mapeadas no OpenStreetMap, com ou sem Preferir vias
      principais. Vias sem pavimento mapeado contam como asfaltadas, e o início
      e o fim ainda podem ficar numa via sem asfalto. Se o Valhalla falhar e o
      OSRM, que não consegue evitá-las, calcular a rota, a linha Atenção abaixo
      da linha da viagem diz que a rota pode passar por vias sem asfalto; toque
      nela para ver onde. Quando evitá-las deixa a rota pelo menos 50% e 5 km
      mais longa, um aviso diz quanto; toque nele para permiti-las. Uma rota que
      usa balsa avisa no mesmo lugar; toque para ver a coloração Travessias. As
      duas opções vêm ligadas; desligar uma fica no link da rota e nas rotas
      salvas, e mudar qualquer uma delas calcula a rota de novo.
    </p>
    <p>
      Resultados recentes do roteador ficam na memória da página por 15 minutos,
      até 20 rotas. Voltar aos mesmos pontos e configurações reaproveita o
      resultado; Tentar novamente, após um cálculo que falhou, solicita um novo.
      Recarregar limpa esse cache.
    </p>
    <h2 id="saved-pt">Rotas salvas</h2>
    <p>
      Toque em Salvar rota e dê um nome à rota; no computador, o nome da rota,
      título do resumo, já o preenche: clique nele para editar. Nenhuma rota é
      salva automaticamente. Uma rota aberta em Rotas salvas, ou já salva, é
      atualizada por Atualizar rota, com o novo nome se você o mudar. Outra rota
      com o nome de uma rota salva atualiza essa rota, e a janela de salvar
      avisa isso. Salvos, na navegação principal, tem duas abas, Rotas e Lugares
      favoritos. Rotas mostra cada rota salva com a distância: toque no nome
      para reabrir a geometria original em Planejar, cujos arquivos saem então
      de Exportar, e na lixeira para excluir, com Desfazer por alguns segundos.
      Se a rota na tela tem mudanças que nenhuma rota salva guarda, abrir outra
      pergunta antes, e Desfazer traz de volta a rota substituída; com a edição
      travada, uma rota salva não abre. Backup, em Ajustes, exporta suas rotas
      salvas e seus lugares favoritos em um arquivo e os restaura neste ou em
      outro aparelho. Para guardar um lugar que você usa sempre, use Adicionar
      favorito em Lugares favoritos e busque o lugar; dê um nome e escolha o
      ícone (Casa, Trabalho ou Favorito). Os favoritos passam a aparecer no menu
      de todos os pontos, em uma seção própria abaixo de Minha localização e
      Escolher no mapa, com o endereço e a distância, Casa e Trabalho primeiro
      (digitar filtra pelo nome), definem o ponto com um toque e funcionam sem
      conexão. Lugares favoritos mostra cada um com o endereço; toque no nome
      para vê-lo no mapa em Planejar, sem mudar nenhum ponto, no lápis para
      mudar nome, ícone ou lugar (busque, cole coordenadas ou use Minha
      localização) e na lixeira para excluir, com Desfazer por alguns segundos.
      O backup inclui os favoritos. Eles ficam neste perfil do navegador, a não
      ser que você entre numa conta (abaixo). Limpar os dados do navegador pode
      apagá-los; guarde um backup. Nomes iguais no backup mantêm a rota que já
      está salva. Se as rotas salvas ou os lugares favoritos não puderem ser
      lidos, a última lista mostrada fica na tela e Ajustes avisa que nenhum
      backup foi salvo. Salvar backup então não salva nada, mostra Backup não
      salvo no topo da tela e os lê de novo; depois de lidos, toque em Salvar
      backup novamente.
    </p>
    <p>
      O Nautavo precisa de conexão para abrir. Uma página já aberta continua
      funcionando sem ela: uma rota salva abre com geometria, resumo e
      instruções e pode ser baixada em GPX, e um aviso diz que você está sem
      conexão. Os blocos do mapa, o roteamento, a busca, o clima, a elevação e o
      pavimento continuam precisando de conexão, então o fundo do mapa pode
      ficar vazio. Sem conexão, Calcular rota mantém a rota na tela. Quando a
      conexão volta, o que não pôde carregar nesse meio-tempo carrega uma vez
      sozinho: uma rota alterada sem conexão é calculada, e o mapa, o clima, a
      elevação, o pavimento e as direções pedidos sem conexão são buscados.
    </p>
    <h2 id="account-pt">Conta e sincronização</h2>
    <p>
      A conta é opcional e sincroniza as rotas salvas e os lugares favoritos
      entre os seus aparelhos; as preferências ficam em cada aparelho. Abra
      Minha conta na navegação principal, digite o seu e-mail e toque em Entrar,
      depois digite ou cole o código de 6 dígitos que você recebeu e toque em
      Confirmar código; não há senha. Novo código envia outro; ele espera 60
      segundos depois de cada código enviado e diz quanto falta, e o código que
      você já tem continua valendo enquanto isso. O Cloudflare Turnstile
      verifica o seu navegador enquanto Minha conta pede o e-mail ou o código, e
      só aparece quando precisa que você responda a algo. Minha conta passa
      então a mostrar o seu e-mail e quando sincronizou pela última vez; as
      mudanças sincronizam sozinhas enquanto você está on-line. Espaço na conta
      diz quantos dos 2.000 KB da conta as rotas salvas e os lugares ocupam,
      como a conta confirmou pela última vez, também durante a sincronização ou
      sem conexão (um traço até ela responder pela primeira vez); a barra fica
      laranja a partir de 70% e vermelha a partir de 90%, e uma alteração que
      espera neste aparelho ou que a conta não aceitou não conta. Sincronizado
      às quer dizer que a sincronização desta visita terminou; Última
      sincronização dá a hora de uma anterior. Quando a conta não aceita uma
      rota salva ou um lugar, como um acima do limite de tamanho ou sem espaço
      na conta, um aviso abaixo da conta diz quantos estão só neste aparelho, e
      Ver rotas lista cada um com o motivo; Salvar backup guarda uma cópia. Em
      Rotas salvas, um sinal de aviso ao lado dessa rota abre o motivo: a conta
      tem uma versão anterior dela, ou a rota está só neste aparelho; ele
      continua depois de recarregar, também sem conexão, com a hora da última
      verificação, até a conta aceitar a rota. Uma rota salva ou um lugar da
      conta que esta versão não consegue ler, como um de uma versão mais nova,
      mantém a cópia deste aparelho, e outro aviso diz quantos; o Nautavo tenta
      de novo ao reabrir o app, como depois de uma atualização. Baixar meus
      dados da conta, em Privacidade na Minha conta, baixa o que a conta guarda,
      com o que já foi sincronizado, como um arquivo de backup que Importar
      backup lê; um item que esta versão não consegue ler fica no arquivo como
      guardado, e a página diz quantos. Importar backup mantém a data de cada
      item no backup: uma alteração mais recente da conta, inclusive uma
      exclusão, prevalece sobre ele, também se você entrar depois, e um item sem
      data nunca prevalece sobre a cópia da conta. Sair para a sincronização
      naquele aparelho e mantém as rotas dele. Se Minha conta pedir o seu e-mail
      de novo sem você ter saído, a sessão terminou: entre de novo para
      sincronizar. Excluir conta, também em Privacidade, primeiro diz o que sai
      da conta e o que fica, e oferece baixar os seus dados. Toque em Continuar
      e em Enviar código, e digite ou cole o código enviado ao seu e-mail, mesmo
      que você tenha acabado de entrar; Enviar novo código espera 60 segundos
      depois de cada código enviado, como Novo código, e Confirmar código só
      avança. Por fim, digite EXCLUIR e toque em Excluir conta, o único botão
      que exclui; Cancelar funciona em todas as etapas antes disso. Se a
      confirmação expirar, peça um novo código. Se o Nautavo não conseguir
      confirmar que a conta foi excluída, abra Minha conta de novo para
      conferir. As rotas nos seus aparelhos continuam, e as cópias de
      recuperação do servidor são apagadas em até 7 dias. A conta é para maiores
      de 18 anos; a página de
      <a href="./privacy" data-page-link>privacidade</a> diz o que ela guarda.
    </p>
    <h2 id="gpx-pt">GPX, importação e links</h2>
    <p>
      O nome da rota (o título do resumo no computador, ou o nome com que você a
      salvou) dá nome ao arquivo e ao trajeto; sem ele, valem o início e o
      destino. Exportar abre um menu: escolha GPX, TCX ou FIT em Arquivo da rota
      (o menu lembra a última escolha) e baixe; abaixo ficam Copiar link, Imagem
      da rota e Imprimir rota. O GPX exporta o trajeto completo e suas paradas.
      O TCX e o FIT exportam um curso para aparelhos GPS e relógios que avisam
      as curvas: o mesmo trajeto com um ponto em cada curva e em cada ponto da
      rota, com horários a partir da saída na sua velocidade média. Escolha FIT
      para um aparelho que só abre cursos FIT; um ponto de curso FIT leva um
      nome curto, enquanto o TCX guarda também a instrução inteira. Uma trilha
      importada antes busca as curvas, como o Itinerário faz. Esses arquivos
      incluem a elevação que a página já tem: a gravada no arquivo importado, ou
      o perfil carregado ao abrir a Elevação; abra-a antes de baixar para
      incluí-la. Até lá, o menu Exportar avisa que o arquivo vai sem elevação.
      Importar GPX, FIT ou TCX lê arquivos GPX, cursos e atividades FIT
      (aparelhos Garmin, Wahoo e similares) e arquivos TCX, reconhecidos pelo
      conteúdo, até 10 MB, também compactados em .gz (como os arquivos originais
      do Strava) ou em .zip (como as exportações do Garmin Connect). Um arquivo
      cujos pontos têm horários gravados (uma atividade de ciclocomputador,
      relógio ou app) abre como atividade gravada: veja Atividades gravadas.
      Importado como rota, só ficam o trajeto, o nome, as paradas ou pontos do
      curso e a elevação gravada, no seu navegador; frequência cardíaca,
      potência, horários e outros dados de sensores ficam de fora. Em arquivos
      FIT, um trecho sem posições maior que 1 km inicia um novo segmento, assim
      como uma parada do cronômetro seguida de uma posição a mais de 50 m; em
      arquivos TCX, cada trajeto (por exemplo, cada volta) é um segmento.
      Exportar gera um novo arquivo GPX, TCX ou FIT. Importar preserva a
      geometria original. Os pontos de interesse viram paradas na ordem em que a
      trilha passa por eles, até 48 (uma rota tem no máximo 50 pontos); os que
      ficam a mais de 1 km dela, e os que passam do limite, são deixados de
      fora, e o resumo diz quantos. Um ponto de interesse a até 30 m do início
      ou do fim dá a ele o seu nome, a não ser que o nome não tenha nenhuma
      letra (aparelhos numeram seus pontos, como em 001); num arquivo só de
      rotas, o primeiro e o último ponto da rota fazem o mesmo onde nenhum ponto
      de interesse o faz. Uma trilha cujo arquivo não dá nome a nenhum ponto
      ganha paradas onde o formato precisa delas (laços, idas e voltas e curvas
      grandes), cada uma com o nome do seu lugar na rota, por exemplo Parada ·
      km 12,3. Depois da importação, a trilha é conferida uma vez com as ruas
      (map matching do Valhalla, por carro e, onde uma via é fechada a carros,
      por bicicleta): onde a rua acompanha a gravação de perto, a trilha é
      alinhada à rua realmente percorrida, sem o ruído e as falhas do GPS nem a
      linha reta até onde a gravação começou dentro de casa, e o resumo diz
      Trilha alinhada às ruas, com Manter a trilha gravada para desfazer
      (Desfazer faz o mesmo). No resto fica a gravação, só com as falhas de GPS
      corrigidas. Trechos que nenhuma rua acompanha, como um caminho não mapeado
      ou fora de estrada, ficam como gravados e aparecem como lugares onde a
      rota não pode ser seguida exatamente, destacados no mapa; escolha um para
      vê-lo. Trechos que a conferência não consegue verificar ficam como
      gravados, sem aviso, e um resultado que deixaria de fora qualquer parte da
      trilha nunca é usado. Sem conexão, a conferência roda quando ela voltar.
      Editar um ponto recalcula só cerca de 1 km da trilha de cada lado dele; o
      resto da trilha importada continua exata. Remover uma parada, Inverter e
      Ida e volta reaproveitam a trilha importada sem nova solicitação; um
      trecho recalculado une eventuais intervalos entre segmentos da trilha.
      Numa trilha importada, Calcular rota mantém essa mesma trilha e acrescenta
      instruções das ruas que ela percorre; nunca põe outra rua no lugar nem
      acrescenta distância que você não percorreu. Links compartilhados guardam
      pontos e opções e recalculam com os dados atuais; não incluem a geometria
      original de um arquivo importado, e Copiar link avisa isso: compartilhe o
      GPX para a trilha exata. Uma rota com muitos pontos e nomes longos pode
      ser longa demais para compartilhar por link: Copiar link, Imagem da rota e
      Imprimir rota deixam o link de fora, e o arquivo GPX, TCX ou FIT a
      compartilha.
    </p>
    <p>
      Ida e volta adiciona o retorno ao itinerário. Em vias de pistas separadas,
      confira se os pontos estão na pista desejada. As durações não incluem
      paradas nem trânsito em tempo real.
    </p>
    <h2 id="image-pt">Compartilhar uma imagem</h2>
    <p>
      Imagem da rota, no menu Exportar, desenha a rota como um cartão de
      embarque para mandar a quem vai junto: o mapa com o início e o destino
      marcados (uma marca só quando a rota volta ao início) e as paradas como
      pontos pequenos, deixando de fora um ponto que cobriria outra marca, o
      dia, a partida e a chegada prevista com os nomes do início e do destino, a
      distância, a subida e o tempo de viagem, o clima no caminho na hora de
      passar e as subidas no perfil. Compartilhar imagem, numa atividade
      gravada, desenha o mapa dela colorido pela velocidade, com a velocidade
      máxima, a frequência cardíaca mais alta e o ponto mais alto, a distância,
      o tempo em movimento, a velocidade média e os outros valores do arquivo, e
      o tempo em cada faixa de velocidade, frequência cardíaca, cadência e
      potência. Escolha Feed 4:5 ou Stories 9:16 e o que mostrar: Dia e partida,
      Início e destino, Clima no caminho e Subidas numa rota; Início e fim,
      Velocidade, Frequência cardíaca, Cadência e Potência numa atividade.
      Desmarcar o início e o destino (ou o fim) tira os nomes, as marcas no mapa
      e a linha a até 500 m de cada um, também onde a rota volta a passar perto
      deles; uma rota curta demais para sobrar linha não mostra linha nem mapa.
      O título passa a ser o nome da própria rota, ou Rota, e a mensagem
      sugerida deixa de fora o link, que abre a rota inteira. O clima aparece
      quando o Clima já tem a previsão para a partida, e as subidas quando a
      Elevação está aberta: nada é pedido para a imagem. Compartilhar envia o
      PNG pela folha de compartilhamento do sistema, numa rota com uma mensagem
      que você pode editar. Com Início e destino ocultos, a mensagem sugerida
      não inclui o link; um link adicionado por você ainda revela os pontos da
      rota. Baixar salva o arquivo. A imagem é feita neste aparelho: só o mapa
      da área dela é carregado, do mesmo serviço de mapas, com o crédito do
      OpenStreetMap e do OpenMapTiles desenhado nela.
    </p>
    <h2 id="print-pt">Imprimir uma rota</h2>
    <p>
      Imprimir rota, no menu Exportar, gera um PDF da rota para papel A4.
      Livreto imprime nos dois lados das folhas com o frente e verso padrão da
      impressora; empilhe as folhas na ordem em que saem e dobre todas juntas ao
      meio, formando um livreto A5. Bolso põe 8 páginas pequenas num lado de uma
      folha só: dobre em oito, abra, corte a linha grossa do meio, junto à
      tesoura, e dobre em livrinho. A capa tem o mapa, a distância, o tempo, a
      chegada e a subida; depois vêm o perfil de elevação com as subidas e os
      pontos da rota com os horários de passagem e, no livreto, o clima numa
      linha, o nascer e o pôr do sol, a distância no escuro, o pavimento, as
      travessias, os acostamentos e as estradas principais. Atenção lista os
      trechos dela na ordem da rota, com onde cada um começa, a extensão e o
      horário de passagem. O passo a passo lista as instruções com distância e
      horário, e Clima no caminho repete os cartões do Clima com a direção de
      onde vem o vento e um mapa com setas para onde ele sopra. O espaço que
      sobra numa página vira pauta para anotações, e a contracapa tem um QR code
      com o link da rota. O mapa pode ser Cinza (ruas em cinza claro e a rota em
      preto, para qualquer impressora), Traçado (só a rota, com escala e norte,
      que não precisa de conexão) ou Cor. O perfil, o clima, a Atenção e o
      pavimento, as travessias e os acostamentos aparecem quando a Elevação, o
      Clima, a linha Atenção e as colorações já os têm (a folha avisa quando
      ainda não foram carregados), e uma trilha importada ganha as instruções
      como no Itinerário; nada mais é pedido para o PDF além do mapa da área
      dele. O livrinho de bolso tem espaço para três cartões de clima e cerca de
      vinte instruções: imprima um livreto para rotas mais longas. Compartilhar
      envia o PDF pela folha de compartilhamento do sistema, de onde dá para
      imprimir ou salvar; Baixar salva o arquivo.
    </p>
    <h2 id="weather-pt">Partida e clima</h2>
    <p>
      Escolha Partida em Opções da viagem. Quando a rota está pronta, o clima
      carrega automaticamente após uma breve pausa. Sem data não há consulta.
      Sem uma partida escolhida por você, Partida automática, abaixo do campo,
      parte na próxima meia hora (10:07 vira 10:30) e avança a cada 30 minutos
      enquanto você planeja, então clima, chegada e luz do dia ficam prontos sem
      clique. Editar ou apagar o campo fixa a sua escolha e a desliga; ligue de
      novo para voltar à próxima meia hora. Desligá-la você mesmo a mantém
      desligada neste aparelho, e aí não há consulta de clima até você escolher
      uma data; o Clima avisa. Links e rotas salvas guardam só a partida que
      você escolheu. Escolher uma data envia pontos de amostragem e
      datas/horários previstos ao Open-Meteo. Os horários de passagem do clima
      usam a sua Velocidade média. Ajuste ao seu deslocamento. Paradas e
      trânsito não são incluídos. Todos os horários usam o fuso do aparelho. São
      aceitas partidas nos últimos 90 dias de calendário UTC. Partidas
      anteriores e janelas de chegada além de 16 dias de calendário UTC
      incluindo hoje são rejeitadas. Para datas passadas, os valores são
      estimativas arquivadas dos modelos, não observações exatas em cada ponto
      da rota. Também funciona com trajetos GPX, FIT e TCX importados. As
      amostras incluem início, destino e paradas, aproximadamente a cada 20 km,
      distribuídas por igual entre os pontos da rota para nenhuma cair colada a
      um deles. Abaixo de 20 km/h, o espaçamento é reduzido para cerca de uma
      hora de deslocamento (5 km a 5 km/h, por exemplo). Os pontos que sobram
      abaixo do máximo vão para as curvas fechadas (mudança de direção de 60° ou
      mais), logo depois de cada curva e a pelo menos 2 km das outras amostras,
      para a relação com o vento acompanhar a nova direção. O máximo de 20
      pontos tem prioridade e pode exigir intervalos maiores. Onde os alertas de
      duas amostras vizinhas diferem, uma requisição a mais acrescenta até 20
      amostras entre elas, a pelo menos 2,5 km uma da outra, para os cards
      mostrarem onde as condições mudam. Uma rota com mais de 20 pontos mantém
      início e destino e amostra as paradas mais próximas de uma distribuição
      uniforme ao longo da rota, preferindo as paradas com nome; o painel
      informa quantas paradas foram amostradas. Selecione um ícone de tempo no
      mapa para abrir seu card de clima no painel. Selecionar um card centraliza
      o mapa no ponto e recolhe o painel no celular; Enter e Espaço também
      funcionam. Numa via que a rota usa nos dois sentidos, como uma ida e
      volta, cada card diz Ida ou Volta, e os ícones da volta ficam à esquerda
      do ponto, para as duas passagens continuarem visíveis. Com o mapa
      afastado, ícones que se cobririam aparecem como um só: o pior alerta entre
      eles, senão uma partida, parada ou chegada, senão o pior tempo, com uma
      contagem +N dos outros (com borda vermelha quando incluem alertas). Toque
      na contagem, ou aproxime o mapa, para ver todos; os cards sempre listam
      todas as amostras.
    </p>
    <p>
      Alterar a velocidade recalcula localmente se houver cobertura; use Tentar
      novamente se ultrapassar o intervalo. Deslocamentos mais lentos consultam
      automaticamente pontos adicionais se o espaçamento menor exigir;
      deslocamentos mais rápidos reaproveitam os pontos existentes sem nova
      consulta. Alterar traçado ou data atualiza automaticamente o clima. Erros
      permitem tentar manualmente, sem ciclos automáticos de repetição. Dados do
      clima e coordenadas de amostragem ficam só na memória da página, nunca em
      armazenamento, logs ou links. Apenas a partida é um novo dado da viagem
      persistido, nos links normais e rotas salvas explicitamente. Ao reabrir, o
      clima é consultado novamente. Não são adicionados horários aos pontos do
      GPX.
    </p>
    <p>
      Temperatura horária, probabilidade/volume de precipitação, código do
      tempo, velocidade/direção do vento, rajadas e visibilidade vêm do
      <a href="https://open-meteo.com/">Open-Meteo</a>, sob
      <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
      Dados de clima por Open-Meteo; horários de passagem e resumos de risco
      calculados pelo Nautavo. A API gratuita é só para uso não comercial, sem
      chave, com HTTPS/CORS; o app escolhe o endereço. Limites: 600
      chamadas/minuto, 5.000/hora, 10.000/dia e 300.000/mês. Cada localização
      conta mesmo numa requisição agrupada; mais de 10 variáveis ou duas semanas
      aumenta a contagem. Consultas têm intervalo mínimo de seis segundos com
      orçamentos conservadores em memória, cache em memória de dez minutos e
      timeout de 20 segundos. Limites por página não controlam uso agregado. O
      cache guarda até 200 localizações e 100.000 registros horários,
      reaproveitando locais cobertos e agrupando somente os ausentes. Reutilizar
      não prolonga a validade.
      <a href="https://open-meteo.com/en/terms">Termos</a> ·
      <a href="https://open-meteo.com/en/pricing">Contagem de chamadas</a> ·
      <a href="https://open-meteo.com/en/docs">Documentação</a>.
    </p>
    <p>
      A previsão é aproximada, em grade de alguns quilômetros, e pode não captar
      pancadas locais; a hora de passagem depende de paradas e trânsito. Alertas
      de risco auxiliam a revisão, não são avisos oficiais: pior caso em ±1
      hora, arredondada para fora. Chuva: ≥1 mm/h (probabilidade ≥60% com menos
      aparece como Garoa provável, sem alerta); chuva forte ≥10 mm/h; códigos de
      trovoada 95/96/99; códigos de neblina 45/48 ou visibilidade ≤1.000 m;
      rajadas ≥60 km/h; frio/possível gelo ≤2 °C ou códigos de congelamento;
      calor extremo ≥40 °C; índice UV muito alto ≥8 e extremo ≥11. Alertas são
      ordenados por gravidade; dados ausentes são sinalizados. A precisão real
      da previsão não foi avaliada.
    </p>
    <p>
      Cada ponto amostrado tem um único card com condições e riscos, sem lista
      separada de alertas, em três linhas: o horário e a distância na rota (com
      Ida ou Volta numa via usada nos dois sentidos); as condições, a
      temperatura e a chuva (chance e quantidade, por exemplo 13% · 0,2 mm); o
      vento em relação à rota e, durante o dia, o UV. Outros riscos ganham mais
      uma linha, só quando existem, e a data só aparece quando o dia muda em
      relação ao card anterior (ou à partida). Durante o dia, o card também
      mostra o índice UV com a categoria da OMS (baixo 0–2, moderado 3–5, alto
      6–7, muito alto 8–10, extremo 11+); é uma estimativa do modelo para céu
      aberto, sem sombra nem reflexo, e é omitido quando o serviço não tem o
      valor. Quando há alerta de UV, a própria linha de UV o indica e mostra a
      faixa da hora da passagem até a pior hora em torno dela, por exemplo UV
      7–8 · muito alto. Cards com riscos usam amarelo, laranja e vermelho
      conforme o nível, e uma aba no card diz o risco principal (por exemplo
      Chuva forte); sem riscos, o card é neutro e não tem aba. Amostras seguidas
      com as mesmas condições dividem um card e um marcador no mapa, com faixas
      de horário, distância e valores (uma faixa que termina no dia seguinte
      mostra o horário final com +1) (por exemplo 10:30–12:30 · 4–9 km e 22–23
      °C): mesma condição, mesmos alertas, mesma relação com o vento e mesma
      categoria de UV, com temperatura até 2 °C, chance de chuva até 20 pontos e
      vento até 10 km/h da primeira delas. A partida, as paradas e a chegada
      sempre têm card próprio. Todos usam a rolagem do painel principal.
    </p>
    <p>
      Os cards usam ícones SVG em traço no mesmo estilo; o mapa usa ícones de
      clima coloridos e centralizados. O ícone de vento acompanha a direção
      relativa e a velocidade. O vento compara a direção de onde vem com o
      sentido local do traçado: contra até 45° pela frente, a favor até 45° por
      trás e lateral nos demais casos. Abaixo de 1 km/h é calmo. Usa-se a hora
      de clima mais próxima, com velocidade em km/h ou mph. Em curvas usa-se o
      trecho de saída; no destino, o de chegada. É vento do modelo a 10 m, não
      vento aparente nem resistência sentida por um veículo. Relevo e abrigo
      podem alterar o vento local. A falta de direção ou velocidade é indicada
      explicitamente. As setas no mapa apontam para onde o vento sopra e mostram
      a velocidade. As cores indicam vento contra (vermelho), a favor (verde),
      lateral (âmbar) ou calmo/indisponível (cinza), também identificados por
      texto. Os rótulos acessíveis classificam o vento médio em calmo &lt;1
      km/h, fraco 1–&lt;20, moderado 20–&lt;39, forte 39–&lt;62 e muito forte
      ≥62: faixas simplificadas de Beaufort, separadas dos alertas de rajadas. A
      direção segue a
      <a
        href="https://confluence.ecmwf.int/pages/viewpage.action?pageId=133262398"
        >convenção meteorológica</a
      >.
    </p>
    <h2 id="elevation-pt">Elevação</h2>
    <p>
      Abra a aba Elevação (no computador, Elevação no pé do mapa, que abre uma
      faixa da largura do mapa) para ver o perfil de elevação com as altitudes
      mínima, máxima e média ponderada pela distância e o ganho e a perda de
      elevação estimados para a rota inteira. Passe sobre o gráfico para ver o
      ponto no mapa, a altitude e o ganho e a perda de elevação até ali. Um
      arquivo GPX, FIT ou TCX importado que já grava a elevação é usado como
      está, sem requisição. Caso contrário, só quando você abre Elevação, até
      cerca de 300 pontos da rota são enviados ao Open-Meteo, em grupos de 100,
      e os resultados ficam na memória da página por dez minutos. Depois de uma
      edição, só os trechos vizinhos ao ponto alterado precisam de pontos novos;
      enquanto a rota ainda está sendo recalculada, a Elevação espera dois
      segundos antes de pedir. O clima e a elevação dividem uma cota de uso do
      Open-Meteo; quando ela acaba, uma contagem regressiva mostra quanto
      esperar, e então o app tenta de novo sozinho uma vez. Se ainda for
      recusado, Tentar novamente aparece quando a próxima contagem termina.
      Esses dados vêm do modelo de terreno Copernicus DEM GLO-90 (cerca de 90
      m), então pontes, viadutos e túneis mostram o solo abaixo ou acima da via,
      e rampas curtas e íngremes são suavizadas. Para remover o ruído de
      árvores, prédios e da grade do modelo, a elevação do relevo é suavizada em
      cerca de 850 m e ganho e perda ignoram variações menores que 2 m; a
      elevação gravada é suavizada de leve e ignora variações menores que 0,3 m.
      Os totais são estimativas. A elevação gravada por um GPS pode ter desvio
      ou ruído.
    </p>
    <p>
      Subidas, abaixo das estatísticas, lista cada subida contínua na ordem da
      rota: onde começa, a extensão, o ganho de elevação, a inclinação média, a
      inclinação máxima e, com uma partida, quando você chega lá. Uma subida vai
      de um ponto baixo até o topo; ela termina quando a rota desce mais de 15 m
      ou fica abaixo do topo por 1,5 km, então pequenas descidas não a dividem.
      Só aparecem subidas com pelo menos 40 m de ganho, 400 m de extensão e 2,5%
      de média. A inclinação máxima é medida em 500 m com a elevação do relevo,
      que exagera rampas curtas, e em 100 m com a elevação gravada. Um ícone de
      topo marca a subida mais difícil, a de maior ganho × inclinação média, uma
      ajuda para planejar que não depende de como você se desloca. Os trechos de
      subida ficam sombreados no gráfico; selecione um para vê-lo no mapa com o
      início e o topo. O modelo do relevo lê o morro acima de um túnel e o vale
      sob uma ponte, então os túneis e as pontes da rota são buscados com o
      mesmo pedido do Pavimento, das Travessias e do Acostamento, e o perfil
      passa reto por eles, da entrada à saída; o ponto mais alto, a subida, as
      subidas e a coloração de Inclinação acompanham. Onde um túnel ou uma ponte
      não está mapeado, uma subida mais íngreme que 15% em 500 m continua
      marcada Confira: túnel ou ponte? e nunca é a mais difícil. Em uma trilha
      com segmentos separados, o cursor e os destaques de subida ficam em seu
      próprio segmento, inclusive os destaques na Imagem da rota.
    </p>
    <p>
      Com Elevação aberta, o mapa marca os pontos mais alto e mais baixo da rota
      com a altitude. Para conferir qualquer ponto do mapa, escolha Elevação
      aqui no menu de pontos: só esse ponto é enviado ao Open-Meteo, só nessa
      escolha, e a altitude aproximada do mesmo modelo de relevo aparece no
      ponto. Valores perto de penhascos, prédios ou água podem errar. Um toque
      no mapa ou o botão de fechar a dispensa.
    </p>
    <h2 id="surface-pt">Pavimento</h2>
    <p>
      Escolha Pavimento em Colorir a rota, em Camadas e análises, para colorir a
      rota em pavimentada (asfalto, concreto, bloquete ou paralelepípedo) ou sem
      asfalto (compactada, cascalho, terra ou intransitável); a legenda mostra a
      parte da rota de cada um. Só quando você escolhe a coloração Pavimento,
      Travessias, Acostamento ou Atenção, ou abre a Elevação com um perfil do
      terreno (para nivelá-lo em túneis e pontes), a geometria da rota,
      calculada ou importada, é enviada ao servidor Valhalla configurado em
      partes de até 190 km, com ao menos 1,5 segundo entre elas, e a resposta
      fica na memória da página por 15 minutos; depois de uma edição, as partes
      antes do ponto alterado não são pedidas de novo. Uma rota que precisaria
      de mais de 10 partes (cerca de 1.900 km, ou um arquivo importado em muitas
      partes separadas) fica sem pavimento. O pavimento vem do OpenStreetMap.
      Onde não está mapeado, o Valhalla supõe um pelo tipo de via: vias comuns,
      inclusive vicinais pequenas, contam como pavimentadas, e só estradas de
      fazenda ou florestais contam como sem asfalto. Assim, uma estrada de terra
      sem pavimento mapeado aparece como Asfalto, enquanto os trechos sem
      asfalto são quase sempre mapeados; o app não consegue saber quais trechos
      foram supostos. Trechos que não casam com uma via, ou uma parte que falha,
      aparecem como Sem dados. Em trilhas com ruído, uma via paralela pode ser
      escolhida. Confira antes de sair.
    </p>
    <h2 id="crossings-pt">Travessias</h2>
    <p>
      Escolha Travessias em Colorir a rota para ver as pontes (em azul), os
      túneis (escuros, pontilhados) e as balsas (roxas, tracejadas) da rota, com
      um ícone sobre a linha em cada túnel, balsa, pedágio, portão e fronteira.
      A legenda mostra quantos há de cada tipo e a extensão das pontes, túneis e
      balsas; toque num deles para vê-los no mapa. Uma legenda que não cabe numa
      linha mostra um resumo; toque nele para abrir a lista. As travessias vêm
      do mesmo pedido do Pavimento, feito uma vez só para os dois quando você
      escolhe qualquer uma das colorações. Elas vêm do OpenStreetMap: uma
      travessia que não está mapeada lá não aparece, e uma via paralela pode ser
      escolhida por engano, então confira antes de sair. O livreto impresso
      também as lista quando a coloração já as carregou.
    </p>
    <h2 id="shoulder-pt">Acostamento</h2>
    <p>
      Escolha Acostamento em Colorir a rota para ver, em verde, os trechos com
      acostamento mapeado no OpenStreetMap, com a parte da rota que ocupam. O
      resto aparece como Não informado, nunca como sem acostamento: o roteador
      não distingue uma via sem acostamento de uma cujo acostamento nunca foi
      mapeado, e a maioria das vias não tem nenhum mapeado. O acostamento vem do
      mesmo pedido do Pavimento e das Travessias, e o livreto impresso mostra
      essa parte quando há algum mapeado.
    </p>
    <h2 id="attention-pt">Atenção</h2>
    <p>
      Toda rota tem uma linha Atenção abaixo da linha da viagem, com os trechos
      que merecem um olhar antes de sair: inclinações fortes (8% ou mais, como
      em Inclinação), vias sem asfalto (como em Pavimento), o escuro no horário
      da sua partida (como em Luz do dia) e trechos sem dados de pavimento. O
      escuro é calculado no seu aparelho e aparece na hora; inclinações e
      pavimento aparecem depois de carregados. Toque na linha, ou escolha
      Atenção em Colorir a rota, para vê-los no mapa; isso carrega o que falta.
      A legenda conta cada tipo e o enquadra no mapa. Onde eles se sobrepõem, a
      linha mostra o primeiro nessa ordem, e cada um continua contado. Atenção
      faz os mesmos pedidos que Inclinação e Pavimento, e mostra só o que essas
      análises encontram: vias sem asfalto não mapeadas no OpenStreetMap
      aparecem como asfaltadas, como em Pavimento.
    </p>
    <h2 id="navigate-pt">Navegar</h2>
    <p>
      A navegação é experimental. O Nautavo é feito para planejar rotas: seguir
      uma no navegador funciona, mas ainda está em teste e pode errar. Os
      navegadores param de acompanhar você com a tela apagada ou a aba em
      segundo plano, o Safari do iOS principalmente, e sem sinal a sua posição e
      a rota podem se perder; a página não abre sem conexão. Para trajetos
      longos ou lugares com pouco sinal, você pode planejar aqui e seguir a rota
      num app ou aparelho de navegação: toque em Exportar, baixe o GPX, ou o
      curso TCX ou FIT com as curvas para ciclocomputadores e relógios, e abra o
      arquivo nesse app. Apps de código aberto como OsmAnd e Organic Maps
      importam GPX e funcionam sem conexão com mapas baixados. O aviso inicial
      diz isso também, e o link exportar a rota abre o menu Exportar.
    </p>
    <p>
      No celular, toque em Navegar no resumo da rota, ao lado do início e do
      fim, para seguir a rota na tela. No alto aparecem a próxima conversão, a
      distância até ela e a via, com a conversão seguinte logo abaixo; embaixo
      ficam o tempo e a distância restantes e o horário de chegada, pela sua
      velocidade média, e o botão Sair. Com o celular deitado, o mapa ocupa a
      tela toda e essas informações ficam em dois cards à esquerda, com o mapa à
      vista entre eles; a alça do card de baixo abre a lista das próximas
      curvas. O mapa gira com você e o mantém na parte de baixo: em movimento,
      segue a direção do deslocamento e, parado, segue a bússola, girando
      conforme você aponta o celular (no iOS, o navegador pede permissão para
      movimento e orientação). A bússola do celular aponta para o norte
      magnético; o app converte a leitura para o norte verdadeiro, o norte do
      mapa, com o World Magnetic Model calculado no seu celular. Se a bússola
      estiver imprecisa, o iPhone avisa e o app pede que você movimente o
      celular em forma de 8; metal e ímãs por perto, como os de suportes de
      carro, também a desviam. O zoom funciona como no mapa de planejamento:
      faça pinça, toque duas vezes, toque com dois dedos para afastar, ou toque
      duas vezes, segure e arraste para cima ou para baixo; ao soltar, o mapa
      volta para a sua posição e continua seguindo você. Arraste o mapa com um
      dedo para olhar em volta, ou gire-o com dois dedos. A rota à frente é
      verde e a parte já percorrida, cinza, com o caminho à frente sempre por
      cima; onde a rota usa uma via nos dois sentidos, de perto as duas
      passagens aparecem lado a lado, cada uma à direita do seu sentido. Você é
      o ponto verde, com o cone apontando o caminho. O botão da rota mostra a
      rota inteira, onde também dá para ampliar e arrastar. Sempre que o mapa
      não estiver seguindo você como de costume, Centralizar, no canto inferior
      esquerdo, volta ao normal. Com o mapa girado, a bússola mostra onde fica o
      norte; toque nela para pôr o norte para cima (seguindo você, o mapa fica
      com o norte para cima até Centralizar). Um aviso no mapa diz quando o GPS
      está sendo aguardado ou o sinal está fraco. O mapa da navegação é
      desenhado pelo navegador a partir dos dados vetoriais do OpenFreeMap,
      então os nomes das ruas ficam na posição de leitura, por mais que o mapa
      gire; os créditos ficam no botão i, no canto inferior direito. Sem os
      dados do mapa, a rota e a sua posição continuam na tela sobre um fundo
      neutro, e um navegador que não consegue desenhar mapas (sem WebGL) mostra
      só as indicações.
    </p>
    <p>
      Um aviso curto de segurança aparece sempre que a navegação começa: evite
      mexer no celular em movimento, prenda-o num suporte à vista e confira a
      rota antes de sair. Marque Não exibir mais este aviso para pulá-lo e
      religue-o em Ajustes.
    </p>
    <p>
      Deixe a aba aberta e a tela acesa: os navegadores param de acompanhar a
      localização com a tela apagada ou em outra aba, principalmente o Safari no
      iOS. O app pede ao navegador que mantenha a tela acesa durante a
      navegação, quando o navegador permite. Rotas sem instruções de conversão,
      como trilhas importadas antes de abrir o Itinerário, contam a distância
      até o destino. Quando você começa numa via que a rota percorre mais de uma
      vez, como no meio de uma rota de ida e volta, e ainda não está se movendo
      por ela, o topo da tela pergunta Para que lado você vai?, com o próximo
      ponto da rota e a distância restante de cada sentido: toque no seu, ou
      comece a se mover e o app descobre pelo seu sentido. Perto do início da
      rota, nunca pergunta. Se você sair da rota por alguns segundos (mais de 50
      m, ou mais quando o GPS está impreciso), o cartão fica âmbar e diz Volte à
      rota, com uma seta e a distância em linha reta até um ponto da rota à sua
      frente, e o mapa mostra uma linha tracejada até ele. A seta não conhece as
      ruas: siga pelas ruas que levam até lá. Não precisa de conexão. Com
      conexão, depois de 15 segundos fora da rota o app recalcula um caminho de
      volta à rota planejada, no máximo uma vez por minuto; Recalcular rota pede
      na hora, dentro do mesmo limite. O novo caminho vale só nesta navegação; a
      rota planejada não muda. Para seguir exatamente o trajeto planejado, como
      numa prova, desmarque Recalcular a rota automaticamente no aviso inicial
      ou em Ajustes, ou toque em Desativar no lembrete que aparece ao iniciar a
      navegação sem o aviso; Recalcular rota continua pedindo quando você toca.
      Toque ou arraste para cima a barra inferior (uma folha com alça, como o
      painel da rota) para ver as próximas curvas e os pontos da rota, com a
      distância e, nos pontos, o horário de chegada; a via em que você está vem
      primeiro, destacada, com a etapa do trajeto (Etapa 2 de 6). Arraste para
      baixo, toque de novo ou pressione Esc para fechar, com a navegação
      continuando por baixo. Para ouvir as instruções, marque Falar as
      instruções no aviso inicial ou em Ajustes, ou toque no botão de
      alto-falante na tela de navegação: a síntese de voz do navegador fala cada
      curva adiante, a chegada, quando você sai da rota e um recálculo, no
      idioma da interface; vem desligada e fica em silêncio com a página oculta.
      O navegador e o sistema escolhem a voz, e algumas vozes são processadas
      por um serviço remoto, então o Nautavo não garante que a fala fique no seu
      aparelho ou funcione sem conexão. No iPhone, a voz do navegador obedece à
      chave do modo silencioso, então desligue o modo silencioso para ouvir, e
      ela pausa a música ou o podcast tocando em outros apps; só apps nativos
      conseguem misturar a voz com eles. Um selo redondo no canto inferior
      esquerdo mostra a sua velocidade atual (0 parado, escondido com sinal
      fraco). O tempo restante e a chegada começam pela sua velocidade média e,
      nos primeiros 10 minutos, passam a seguir a média da própria viagem, com
      as paradas, medida no seu aparelho. O clima aparece no planejador, onde
      está atualizado, e não durante a navegação. Quando o sol se põe ou nasce
      antes da sua chegada, dentro de uma hora, um chip no topo à esquerda avisa
      (Sol se põe em 40 min); ele é calculado no seu aparelho a partir da rota e
      da sua velocidade, sem nenhum pedido. Com a voz ligada, o pôr do sol é
      falado uma vez, 30 minutos antes. Quando o planejador já carregou as
      inclinações ou o pavimento da Atenção, um chip também avisa um trecho
      íngreme ou sem asfalto a menos de 1 km à frente, e quanto falta dele
      enquanto você está nele (Íngreme em 600 m); ele nunca é falado e não muda
      as instruções. Não há trânsito ao vivo. Sua localização é acompanhada só
      de Iniciar navegação até Sair, pausa com a página oculta e nunca é
      guardada; se a página recarregar durante a navegação, ela oferece
      Continuar navegação, na mesma rota, porque esta aba guarda a rota e a
      distância percorrida até você encerrar, chegar ou passarem 30 minutos; um
      recálculo envia ao roteador só a sua posição atual.
    </p>
    <p>
      Antes de recarregar a página, uma parada passada só durante um desvio
      continua como alvo do recálculo.
    </p>
    <h2 id="travel-pt">Simular percurso</h2>
    <p>
      Toque em Simular percurso (ao lado do nome da rota; no celular, Simular ao
      lado de Navegar, ou um botão de reproduzir onde o nome da rota precisa do
      espaço) para reproduzir a rota na tela de navegação antes de sair, como
      ela vai aparecer no caminho: a próxima conversão e a seguinte, a distância
      até elas, o tempo e a distância restantes e a chegada. Ela sempre abre
      pausada no início. Toque em reproduzir e escolha 1×, 2×, 5× ou 10× (1×
      anda 250 m por segundo, 10× anda 2,5 km por segundo), ou arraste o
      controle embaixo; a chegada segue a sua partida na sua velocidade média,
      ou o horário atual sem ela. Tem o mesmo layout da navegação, com as
      instruções em cards sobre o mapa com a tela deitada. Não usa a
      localização, como um aviso diz ao abrir, e não faz pedidos além do mapa;
      Sair volta ao planejador.
    </p>
    <h2 id="activities-pt">Atividades gravadas</h2>
    <p>
      Importe um arquivo GPX, FIT ou TCX com horários gravados, como uma
      atividade de ciclocomputador, relógio ou app, e ele abre como atividade
      gravada, separada da rota que você está planejando: o painel mostra a
      distância, o tempo em movimento e o total, as velocidades média e máxima,
      e a frequência cardíaca, a cadência, a potência, o equilíbrio de potência
      esquerda/direita e a temperatura que o arquivo tiver, com a subida pela
      elevação gravada; valores que o arquivo não tem não aparecem. Paradas são
      os tempos parado ou em pausa (pausa automática, cronômetro parado).
      Gráficos, abaixo dos valores, desenha altitude, velocidade, frequência
      cardíaca, cadência e potência ao longo da distância, com um traço onde
      houve cada parada de um minuto ou mais (aberto no computador, fechado no
      celular); passar o ponteiro ou o dedo sobre eles mostra cada valor naquele
      ponto, o tempo desde a partida e a hora, e marca o ponto no mapa. O mapa
      indica a velocidade máxima, a maior frequência cardíaca e o ponto mais
      alto. Em Camadas do mapa, Colorir a rota colore o trajeto pela velocidade,
      frequência cardíaca, potência ou inclinação: cinco faixas espaçadas por
      igual dentro dos valores da própria atividade (sem os 5 % mais lentos e
      mais rápidos), com os limites na legenda, já que o Nautavo não guarda um
      perfil do ciclista, como a frequência cardíaca máxima. Pavimento e Luz do
      dia precisam da rota do planejador e ficam desligadas com uma atividade
      aberta; a coloração escolhida aqui não fica guardada, e a do planejador
      volta ao fechar. Reproduzir atividade reproduz sobre o mapa livre, no
      ritmo gravado, a 1×, 10×, 60× ou 300× do tempo real. O cartão embaixo é
      uma página de dados, como num ciclocomputador: o tempo pedalado e a
      distância, e campos de velocidade, frequência cardíaca, cadência,
      potência, equilíbrio de potência esquerda/direita, altitude, inclinação e
      subida acumulada, com temperatura e hora para acrescentar; os campos
      ocupam o menor número de linhas que a tela permite. Dados exibidos, ao
      lado dos botões do mapa, escolhe os campos, lembrados neste aparelho. Um
      aviso curto marca a velocidade máxima e a maior frequência cardíaca,
      cadência, potência e altitude quando o replay passa por elas, na cor do
      seu rótulo no mapa; avisos que chegam juntos se empilham e cada um some
      após alguns segundos. Paradas de um minuto ou mais são puladas, com um
      aviso curto. Usar como rota importa o mesmo arquivo como rota, como acima.
      Fechar atividade volta ao planejador exatamente como você deixou. A
      atividade é lida só neste aparelho e fica só enquanto a página está
      aberta: não é salva, nem vai para links ou para qualquer serviço, e nenhum
      pedido é feito além do mapa.
    </p>
    <h2 id="daylight-pt">Luz do dia</h2>
    <p>
      Quando parte da viagem cai no escuro, a linha Atenção diz quanto, com a
      partida que evita isso: quando a luz do dia começa no início, para quem
      sai no escuro, ou a partida mais tarde que chega antes do pôr do sol.
      Quando a viagem leva mais que a luz do dia na sua velocidade, nenhuma
      partida evita o escuro, e a linha diz isso. Toque nela para ver os trechos
      no escuro no mapa.
    </p>
    <p>
      Tudo é calculado no seu aparelho, sem nenhuma requisição. O nascer e o pôr
      do sol são os momentos em que a borda superior do sol cruza um horizonte
      ao nível do mar (0,833° abaixo dele, incluindo a refração); o crepúsculo
      civil dura até o sol ficar 6° abaixo do horizonte, e a partir daí a rota
      conta como escura. Os horários de passagem usam a mesma velocidade do
      clima, sem paradas, e o fuso horário do seu aparelho. Serras, vales,
      nuvens e iluminação pública mudam a luz real. Perto dos polos, o sol pode
      ficar acima ou abaixo do horizonte o dia todo.
    </p>
    <h2 id="time-pt">Tempo de viagem</h2>
    <p>
      Tempo, chegada, horários de passagem do clima e luz do dia vêm da
      distância da rota e da sua velocidade média, não do serviço de rotas. Em
      Opções da viagem, arraste o controle de Velocidade média: os valores vão
      de 1 em 1 até 40 km/h (25 mph) e depois em passos maiores até 120 km/h ou
      75 mph, começando em 20 km/h (13 mph). A velocidade fica guardada neste
      aparelho e só muda quando você mexe no controle; trocar a unidade converte
      para a posição mais próxima. Links e rotas salvas não levam a velocidade,
      então abrir um deles nunca muda a sua. A estimativa não inclui paradas nem
      trânsito. O resumo da rota mostra a distância, a subida e, quando há
      partida, o horário de chegada com o tempo da viagem embaixo (senão, só o
      tempo), com a velocidade usada. Subida mostra Mostrar até você tocar: o
      toque carrega a elevação, como abrir a Elevação (no computador, abre
      também a faixa de Elevação), e as rotas seguintes também a mostram; um
      arquivo com elevação gravada a mostra na hora. Opções da viagem, logo
      abaixo, traz a data de partida, a velocidade média, Preferir vias
      principais e Evitar vias sem asfalto; aparece a partir do primeiro ponto
      e, quando a rota aparece, se fecha nesses valores, com as opções de vias
      numa linha própria (toque para mudá-los). Itinerário, a aba depois de
      Pontos, mostra as rodovias, cada via com sua distância. Quando o roteador
      informa, cada passo mostra a manobra e uma seta, com a via e sua distância
      na linha de baixo: virar à esquerda ou à direita (levemente,
      acentuadamente), retorno, manter-se à esquerda ou à direita, acessos e
      saídas e a saída a pegar na rotatória. Onde a placa da via está mapeada, o
      passo também mostra a rodovia indicada na placa e o primeiro destino (em
      direção a Ilha do Governador), no lugar de uma via sem nome ou numa linha
      própria abaixo de uma via com nome; a navegação mostra do mesmo jeito.
      Cada instrução também mostra sua posição na rota (por exemplo km 12,3, ou
      mi em milhas); selecione-a para centralizar o mapa no local, que fica
      marcado até você clicar no mapa. Com Preferir vias principais, vias locais
      longas ficam destacadas; o resumo as conta com o comprimento (15 trechos
      em vias locais · 6,2 km), e selecionar essa linha abre o itinerário no
      primeiro deles. Um ponto da rota colocado longe de uma via, como dentro de
      um parque, é roteado a partir da via mais próxima, e o resumo diz a que
      distância ele está. Para cada via caber em uma linha ao lado da distância,
      palavras comuns dos nomes das vias são abreviadas (R., Av., Estr., Prof.,
      St, Ave) e um nome ainda longo demais termina em reticências; o nome
      completo aparece ao passar o mouse e é lido por leitores de tela. Ao abrir
      o Itinerário de uma trilha importada, o app pede ao servidor OSRM para
      ajustar a trilha às vias (pontos a cada cerca de 300 a 400 m, 10 por
      pedido, então trilhas longas levam até um minuto; depois de uma edição, só
      os trechos vizinhos ao ponto alterado são pedidos de novo) e mostra as
      direções sobre a trilha importada exata; trechos fora da malha viária
      ficam sem elas. Uma rota salva antes das direções de manobra as recebe com
      um pedido ao abrir o Itinerário, só se a via for a mesma; a rota salva
      mantém a geometria e guarda as direções; se a via mudou, ela registra isso
      e não pede de novo. As instruções seguem o perfil de carro e descrevem a
      malha viária.
    </p>
    <h2 id="units-pt">Unidades e desfazer</h2>
    <p>
      Em Ajustes, escolha Distância (quilômetros ou milhas: distâncias,
      velocidades, vento e altitude) e Temperatura (Celsius ou Fahrenheit:
      temperatura do clima, com a chuva em milímetros ou polegadas). Cada uma
      começa em Auto, que segue o fuso horário do aparelho ou, quando o fuso não
      indica um lugar (como UTC), a região do idioma do navegador, e mostra o
      que escolheu, por exemplo Auto (km). As unidades ficam guardadas neste
      aparelho e valem na hora, independente do idioma; links e rotas salvas não
      as levam, então uma rota compartilhada abre nas unidades de quem a abre.
      As coordenadas do GPX permanecem iguais. Desfazer recupera até 50
      alterações nesta aba, incluindo pontos movidos, removidos ou reordenados,
      e Refazer traz de volta o que Desfazer tirou, até a próxima alteração.
      Ctrl+Z ou ⌘Z, e Ctrl+Shift+Z, Ctrl+Y ou ⇧⌘Z para refazer, funcionam fora
      dos campos de texto, que mantêm a função de desfazer a digitação.
    </p>
    <h2 id="lock-pt">Bloquear edição</h2>
    <p>
      O cadeado nas ferramentas do mapa protege a rota contra alterações
      acidentais. Enquanto estiver bloqueada, não é possível adicionar, mover,
      editar, reordenar ou remover pontos, e ficam pausados desfazer, refazer,
      Calcular rota, importar GPX, abrir rota salva. Zoom, camadas do mapa,
      clima, resumo da rota, download, compartilhamento e salvar continuam
      funcionando. O bloqueio dura até você desbloquear ou recarregar a página.
    </p>
    <h2 id="settings-pt">Ajustes</h2>
    <p>
      Abra Ajustes na navegação principal (em Mais, no celular). Geral (idioma,
      distância e temperatura), Mapa e pontos, Navegação e Backup valem na hora;
      a conta tem a sua própria área, Minha conta (acima). Serviços mostra, para
      cada grupo de serviços (rotas, busca, clima e mapa), o último resultado
      que esta página recebeu, os pedidos que ela fez e o limite que cada
      serviço publica, com o orçamento de coordenadas do Open-Meteo; nada ali é
      salvo nem enviado, e as contagens são só desta página, enquanto os limites
      valem para toda a sua conexão. O app escolhe os servidores.
    </p>
    <h2 id="privacy-pt">Serviços públicos e privacidade</h2>
    <p>
      Os servidores padrão são públicos, compartilhados e têm capacidade
      limitada. Photon sugere endereços ao digitar; Nominatim só é usado por
      Enter sem sugestão selecionada, inclusive se as sugestões falharem, e para
      dar nome ao novo lugar de um ponto que você moveu. Essas consultas passam
      pelo servidor deste site, que consulta o Nominatim no máximo uma vez a
      cada 1,1 s para todos os usuários juntos, como pede o limite de uma
      requisição por segundo, e responde uma busca repetida pelo cache; quando
      ele está ocupado, a busca pede para tentar mais tarde. Use uma instância
      própria antes de ampliar o uso. O roteamento tem debounce e fila; com
      Preferir vias principais (o padrão) ou Evitar vias sem asfalto o Valhalla
      calcula e o OSRM é a alternativa, e sem elas o contrário. Os pedidos de
      rota também passam pelo servidor deste site, que consulta cada servidor de
      rotas no máximo uma vez a cada 1,1 s para todos os usuários juntos e
      responde uma rota repetida pelo cache.
    </p>
    <p>
      Sem conta, não há cookies; a conta opcional usa um cookie de sessão deste
      site e guarda o seu e-mail e as rotas sincronizadas no servidor dela. As
      visitas e o uso de cada recurso são contados sem cookies e sem identificar
      você, nunca com lugares ou rotas (<a href="./privacy" data-page-link
        >privacidade</a
      >). Coordenadas, buscas e área visível do mapa são enviados aos serviços
      escolhidos. Links incluem seus locais. O navegador guarda um horário de
      busca para coordenar abas e as rotas nomeadas e os lugares favoritos que
      você salvar explicitamente no IndexedDB local. Também lembra suas
      preferências e o estado do painel; o único local entre eles é a vista do
      mapa onde você parou (centro e zoom), e durante a navegação esta aba
      guarda a rota e a distância percorrida, nunca a sua posição, até a
      navegação acabar. Os horários, a frequência cardíaca e os outros valores
      de sensores de uma atividade gravada são lidos neste aparelho e ficam só
      enquanto a página está aberta. Não informe endereços confidenciais.
    </p>
    <p>
      <a href="https://operations.osmfoundation.org/policies/nominatim/"
        >Política do Nominatim</a
      >
      ·
      <a href="https://openfreemap.org/tos/">Termos do OpenFreeMap</a>
    </p>
    <p>
      O roteamento envia coordenadas de controle e opções a
      https://valhalla1.openstreetmap.de (com Preferir vias principais ou Evitar
      vias sem asfalto) ou https://router.project-osrm.org, e ao outro se o
      primeiro falhar, pelo servidor deste site, que os consulta sem o seu
      endereço IP e guarda cada pedido de rota e a resposta por até 6 horas no
      cache da Cloudflare, sem nada de quem pediu; uma rota de volta a partir da
      sua posição durante a navegação nunca é guardada. Se esse servidor falhar,
      a página consulta o servidor de rotas diretamente uma vez. Os dados usam
      OpenStreetMap/ODbL. O
      <a href="https://routing.openstreetmap.de/about.html">operador OSRM</a>
      documenta o limite de uma requisição/segundo e logs de rotas no servidor;
      a página espaça inícios de roteamento por ao menos 1,5 segundo. Não foi
      verificada uma cota numérica separada para o Valhalla; quando a coloração
      Pavimento é escolhida, a geometria da rota vai ao servidor Valhalla em
      partes de até 190 km. O texto de endereço vai a https://photon.komoot.io
      ao digitar ou, por Enter, ao servidor deste site, que consulta
      https://nominatim.openstreetmap.org sem o seu endereço IP, e as
      coordenadas de um ponto movido seguem o mesmo caminho para saber o nome do
      novo lugar; esse servidor guarda cada busca e a resposta por até 7 dias no
      cache da Cloudflare, sem nada de quem buscou, e se ele falhar a página
      consulta o Nominatim diretamente uma vez. Ambos usam dados OSM/ODbL.
    </p>
    <p>
      A região aproximada vem do próprio servidor do site (Cloudflare), que a
      obtém do endereço IP da requisição, arredonda para cerca de 11 km e não
      guarda nada; nenhum outro serviço é consultado. O clima e, quando Elevação
      é aberta, Mostrar é tocado na Subida do resumo, a coloração por Inclinação
      é escolhida ou Elevação aqui é pedida para um ponto, a elevação usam
      https://api.open-meteo.com. Os mapas do planejador e da navegação pedem o
      estilo, as fontes, os ícones e os dados vetoriais da área exibida a
      https://tiles.openfreemap.org; o Topográfico acrescenta imagens de relevo,
      pedidas ao servidor do Nautavo, que as busca em
      https://s3.amazonaws.com/elevation-tiles-prod sem o seu endereço IP e as
      guarda no cache da Cloudflare (se ele falhar, ou já tiver servido a sua
      cota de tiles do dia, o app pede os tiles diretamente a esse endereço pelo
      resto da visita), e o Satélite, imagens de https://tiles.maps.eox.at. Só a
      camada ativa solicita imagens. A Cloudflare recebe pedidos dos arquivos do
      site. Provedores externos recebem o IP da requisição e metadados normais
      do navegador e podem manter logs próprios. Fragmentos de URL não são
      enviados nas requisições HTTP. O cache HTTP comum dos tiles segue os
      cabeçalhos dos provedores; não há armazenamento offline adicional. A
      imagem para compartilhar e o PDF de uma rota impressa são feitos neste
      aparelho e só saem dele quando você os compartilha ou baixa.
    </p>
    <h2 id="open-source-pt">Código aberto</h2>
    <p>
      O código do Nautavo é aberto, sob a licença MIT. MapLibre GL JS e
      maplibre-contour usam BSD de 3 cláusulas e fflate MIT; veja o
      <a href="./THIRD_PARTY_NOTICES.txt">aviso completo de terceiros</a>. Dados
      ©
      <a href="https://www.openstreetmap.org/copyright"
        >OpenStreetMap e colaboradores</a
      >. Feito com MapLibre GL JS, OSRM, Valhalla, Nominatim e Photon. Mapa por
      MapLibre GL JS e OpenFreeMap, © OpenMapTiles; relevo do Terrain Tiles
      (Mapzen) e satélite da EOX. Dados de clima por Open-Meteo (CC BY 4.0);
      dados de elevação do Copernicus DEM GLO-90 via Open-Meteo. A bússola é
      corrigida para o norte verdadeiro com o World Magnetic Model (NOAA NCEI e
      BGS, domínio público). Links das fontes e licenças estão nas respectivas
      seções acima e nos créditos do mapa.
    </p>
  </article>
</template>
