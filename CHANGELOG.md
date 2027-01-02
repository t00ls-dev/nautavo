# Changelog

All notable user-visible changes to [Nautavo](https://nautavo.com/) are documented in this file, by the date of their merge and by kind, as in [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Internal changes (CI, dependencies, tests and repository documentation) are not listed.

The site is deployed from `main` after every merge, so there are no versions: an entry goes under the date of its merge, newest first. The [What's new](https://nautavo.com/changelog) page and those of the months before it (`src/articles/changelog/` and its neighbors) show only the new features and improvements among them that matter most to who uses the site, in short words, in each language of the site (`docs/INTERFACE.md`, What the public site says). This file keeps the complete record.

## 2027-01-02

### Added

- Nautavo is in French too, whole: the app and its voice directions, the home page and its pictures, the help, the guides and the other pages of text, and the account's emails. Settings lists it as Français, and a device in French opens in it by itself; its addresses end in `?lang=fr-FR`. Units go on following the device, not the language.
- Nautavo is in German too, whole: the app and its voice directions, the home page and its pictures, the help, the guides and the other pages of text, and the account's emails. Settings lists it as Deutsch, and a device in German opens in it by itself; its addresses end in `?lang=de-DE`. Units go on following the device, not the language.
- Nautavo is in Italian too, whole: the app and its voice directions, the home page and its pictures, the help, the guides and the other pages of text, and the account's emails. Settings lists it as Italiano, and a device in Italian opens in it by itself; its addresses end in `?lang=it-IT`. Units go on following the device, not the language.
- Nautavo is in Dutch too, whole: the app and its voice directions, the home page and its pictures, the help, the guides and the other pages of text, and the account's emails. Settings lists it as Nederlands, and a device in Dutch opens in it by itself; its addresses end in `?lang=nl-NL`. The map of a device in the Netherlands opens there when no other place is known. Units go on following the device, not the language.
- Nautavo is in Japanese too, whole: the app and its voice directions, the home page and its pictures, the help, the guides and the other pages of text, and the account's emails. Settings lists it as 日本語, and a device in Japanese opens in it by itself; its addresses end in `?lang=ja-JP`. Units go on following the device, not the language.
- Nautavo is in Simplified Chinese too, whole: the app and its voice directions, the home page and its pictures, the help, the guides and the other pages of text, and the account's emails. Settings lists it as 简体中文, and a device in Simplified Chinese opens in it by itself; its addresses end in `?lang=zh-Hans`. Units go on following the device, not the language.
- Nautavo is in Traditional Chinese too, whole: the app and its voice directions, the home page and its pictures, the help, the guides and the other pages of text, and the account's emails. Settings lists it as 繁體中文, and a device in Traditional Chinese opens in it by itself; its addresses end in `?lang=zh-Hant`. In any language, the map opens over Hong Kong, Macau or Taiwan on a device there. Units go on following the device, not the language.
- Nautavo is in Thai too, whole: the app and its voice directions, the home page and its pictures, the help, the guides and the other pages of text, and the account's emails. Settings lists it as ไทย, and a device in Thai opens in it by itself; its addresses end in `?lang=th-TH`. Units go on following the device, not the language.
- Nautavo is in Russian too, whole: the app and its voice directions, the home page and its pictures, the help, the guides and the other pages of text, and the account's emails. Settings lists it as Русский, and a device in Russian opens in it by itself; its addresses end in `?lang=ru-RU`. Units go on following the device, not the language.
- Nautavo is in Korean too, whole: the app and its voice directions, the home page and its pictures, the help, the guides and the other pages of text, and the account's emails. Settings lists it as 한국어, and a device in Korean opens in it by itself; its addresses end in `?lang=ko-KR`. Units go on following the device, not the language.
- Nautavo is in Indonesian too, whole: the app and its voice directions, the home page and its pictures, the help, the guides and the other pages of text, and the account's emails. Settings lists it as Bahasa Indonesia, and a device in Indonesian opens in it by itself; its addresses end in `?lang=id-ID`. Units go on following the device, not the language.

### Changed

- Settings lists the languages as English (US), Português (Brasil), Español, Français, Deutsch, Italiano, Nederlands, 日本語, 简体中文, 繁體中文, ไทย, Русский, 한국어 and Bahasa Indonesia. The voice directions use the variant of your device where it has a voice for it, such as British English, and the texts stay as they are.

### Fixed

- Signing out, or signing in to another account, while your saved routes and favorites are syncing now stays as you left it: a late answer no longer signs the device back in, brings entries after the sign-out or turns off the new sign-in's sync.
- Two Chinese characters or two Korean syllables, such as 北京, 서울 or 東京, now show suggestions and can be searched with Enter, as the names of many cities are that short.
- A weather card chosen while the map is still loading shows its place and gives it the focus once the map is there, unless something else was used since.
- In a TCX or FIT file, the name of a stop too long for the format keeps the number it ends in, such as 12 in Roadside viewpoint 12, so stops with the same words stay apart.
- Signing out right as the first sync is answered stays signed out: a late answer no longer shows the account again on the device.

## 2027-01-01

### Added

- Nautavo is in Spanish too, neutral for every country: the whole app, its voice directions, the home page and its pictures, the help, the guides and the other pages of text, and the account's emails. Settings lists it as Español, and a device in Spanish opens in it by itself; its addresses end in `?lang=es`. Units go on following the device, not the language.

### Changed

- The home page and the pages of text now come whole in the language of their address, and in that one alone: `help?lang=pt-BR` is in Portuguese from its first byte, title and description included, also without JavaScript, and its links keep the language. Each is about half its earlier size. An address without `?lang=` is in English and changes to your language as before. Without JavaScript, the earlier address of a text in Portuguese (`help#help-pt`) shows a line in Portuguese with the way to it.

### Fixed

- In Portuguese, a stop without a name in an imported file is now called Parada, as a stop, and no longer Parar.
- On the map, a control of an open popup that takes the keyboard's focus out of sight, as its Close button could after the map moved to a mark, comes into view.

## 2026-12-31

### Added

- The new home page introduces route planning with an example map and screenshots. Select Plan a route to open the planner.

### Changed

- The addresses in Portuguese now end in `?lang=pt-BR`, and English is `?lang=en-US` where an address needs to say it. `?lang=pt` and `?lang=en` no longer choose the language: those links open the same page and the same route, in the language of the route's link, of your Settings or of your device. The language you chose stays.
- When signing in, every whole code signs you in at its sixth digit, typed or pasted, also after one was refused. Confirm code left the sign-in, and Paste code left My account; pasting in the boxes works as before. New code has an icon, and no box around it until it is pressed.
- When deleting the account, a whole code is checked by itself too, with no Confirm code. It only opens the last step: nothing is deleted before you type DELETE and tap Delete account.
- Help is about a quarter of its earlier length: what each part does and how to use it, in short answers and lists. Its addresses are the same, and Open source is now Credits and licenses.
- What's new and the page of November 2026 show the main new features and improvements alone, in short entries.
- The pages of text, their descriptions and the sharing image no longer speak of the project's code and license. The terms of use and the privacy page were revised for it: Map data and services takes the place of Open source in the terms, and the privacy page adds the time of the last search to what stays on the device, which the help said before. The credits and licenses of others are the same.
- The home page, the descriptions of the pages and the sharing image speak of what Nautavo does, such as route weather and elevation profiles, and no longer of price or of using it without an account. How the account works is the same.

### Removed

- Nautavo's server no longer counts how it answers route, search and elevation tile requests in Cloudflare Workers Analytics Engine, and the privacy page no longer describes those counts. How visits are counted is the same.

### Fixed

- On the pages of text opened on their own, such as Help and the guides, the Nautavo logo opens the planner in the language of the page and with the route and the other parameters of its address, as Plan does.

## 2026-12-30

### Added

- In My account, Paste code enters the code you just copied from the email in one tap.

### Changed

- A tab left open while the site is updated goes on opening what it had not loaded yet, such as the printed route, for 24 hours after its version was replaced.

### Fixed

- In My account, the keyboard and screen readers keep their place: closing Delete account after the session ended goes to the title of the page, and the buttons that download the account's data or ask for another code keep the focus while they work.
- On a phone, the list of points that share a pin no longer stays partly under the Nautavo name when the map is slow to move.

## 2026-12-29

### Changed

- My account shows when another tab is syncing in the last-sync row and restores the time when it finishes.
- Plan opens with the start and the destination in one box, with the button that trades them between the two, and two ways to start in a box below it: Choose on map and Import a file. The collapsed sheet keeps the prompt and a compact Import a file row.
- On phones, the search for a point takes the whole screen, with your location, the map and your favorites one tap away. On wider screens it opens right below the field.
- The search lists the address you type, with its number, first; the street and the number may come in either order. What is near you, where the browser allows location, or near the map comes before the rest, a city, state or country in the text goes before that, and Search in another region looks everywhere.
- An address without a confirmed number is marked as approximate. Choose it to adjust the exact spot on the map in Plan or Favorite places.
- On a phone, touching beside a field, or dragging what does not scroll, puts the keyboard down and keeps what you typed.
- Points of a route at the same place, as on a round trip, or too close together share one pin with their numbers. Tap it to list them and choose one, or to zoom in until those at different places have their own.
- On the map, the weather icons and the highest and lowest altitudes no longer cover the points, each other or the map's tools: each stands on a clear side of its place, an altitude with a line to it where it has to go farther, and stays steady as the map moves.
- Crossings too close together show as one icon with a count; tap it to list them.

### Removed

- Settings no longer shows Services, the diagnostics of the servers behind routes, search, weather and the map. How the app uses them does not change.

### Fixed

- An address typed with the number first and a comma, such as 370, Main Street, is searched instead of being refused as wrong coordinates.
- With editing locked, Choose on map and Import a file show as off, and closing the file chooser without a file returns to the button that opened it.
- On a phone or tablet, dragging over a search suggestion, or touching a list to stop it scrolling, no longer chooses a place.
- On a phone, the bar at the bottom stays at the end of what shows as the browser's address bar folds away and comes back.
- In the empty Plan, the arrow of Choose on map is at the end of its row instead of over the icon, and Import a file has its icon alone.
- The popup of a point moves the map until it is whole and clear of the map's tools, and on a small phone the route panel makes room for it.
- With Elevation open on a computer, every map tool can be reached: the ones that do not fit are in More map tools, and the map credits no longer cover the zoom buttons.
- With the keyboard, the map brings into view the point or weather icon that takes the focus.
- A chosen climb is shown whole, clear of what is over the map, and the trash for a dragged point is no longer under the Elevation button.

## 2026-12-28

### Changed

- A route opened by a link is calculated at once, almost a second sooner.
- Long GPX and TCX files open sooner, and Plan says Reading file… while a file is read.
- Add favorite no longer replaces a favorite that has the same name without asking: choose Replace favorite or Use another name. Cancel keeps everything as it was.
- Undo, after deleting a saved route or a favorite place, waits while the page is hidden, such as when you switch apps, and its 8 seconds go on when you return.
- Favorite places deleted one after another share one Undo, which brings them all back, for 8 seconds after the last one. If one cannot come back, such as when its name is in use again, the message says which.
- Open another route? has its two buttons side by side, of the same width.
- In My account, the email row is a little shorter and grows only when its message needs more room.

### Fixed

- Before you go has a close button, which returns to planning without starting navigation. Closed that way or with Escape, it no longer keeps the options changed in it.
- A route opened by a link shows its distance, times and speed in your units and at your speed from the start, instead of changing them a moment later.
- With the phone sideways, the legend of the route's colors shows beside the open route panel.
- A wrong code is marked by the red border of its boxes alone, no longer by a dark band over the digits. Typing still replaces it.
- Screen readers now say what they missed: Plan's status while the route panel is closed, how Grade, Surface, Crossings, Shoulder and Attention load or fail on the map, the points of a route that are off the road, and each answer of Elevation here. The wait for the weather's usage limit is no longer read again every second.
- Grade says on the map that its elevation is loading, or that it failed, with Try again, instead of showing its scale with no colors on the route. Elevation here has Try again too.
- The notice of an imported route says how many points of the file were left out. Plan no longer says that something needs a connection when nobody asked for it.
- A file, an image or a PDF now says when something is missing: a TCX or FIT asked for while its route changes says that there is no file, and an image or a PDF says that its map is missing or incomplete.
- The sheet of a favorite says that it searches or finds your location, and an import of a backup keeps its result when a list cannot be read right after it.
- Download my account data says that the download started. Signing out without a connection says that the account's session still has to end, with the page open.
- On a slow phone or connection, a button pressed while the page is still starting is no longer ignored. More and Import open at once, and the others do their work as soon as the page can.
- On a phone with a keyboard, a link reached with Tab in Help, What's new and the other pages of text no longer stays hidden behind the bar at the bottom.
- Beside Saved, My account, Settings and Help, the map's tools are gray, menus and hint included, since the map answers only in Plan. They come back as they were there.

## 2026-12-27

### Added

- Each route in Saved shows a small drawing of its own line, to find it at a glance. It is made on your device from the saved route, with no map and no request, so it works offline and without an account.

### Changed

- In My account, tap the email row to sync saved routes and favorites now.
- What's new shows the latest month and loads less; each earlier month has a page of its own, linked at the top and the bottom of What's new.
- Help starts with what most people look for: creating, saving, exporting and importing a route, and the account. Its index has five groups, long paragraphs are now shorter ones, and importing a file has a section of its own.
- Help and What's new can also be read in Portuguese with JavaScript off.
- The language is chosen only in Settings. The page not found follows that choice, unless its address names a language, and has no language menu of its own. With JavaScript off, Help and What's new no longer show links to the other language; the address of a text in Portuguese, such as /help#help-pt, still opens it.
- The color of the wind on the map shows how strong it is, no longer its direction: gray for calm and light, amber for moderate and red for strong and very strong wind. The arrow and the words tell the direction, and the cards say both, such as Light headwind. Wind with no direction or no speed in the forecast has a dashed border.
- Printed route: the wind arrows on the map are thicker the stronger the wind and, in color, use the same colors.
- The email with the code to sign in or to delete the account shows the code sooner, right after its title, and fits small phones in email apps that drop part of its styles. With a mouse, where the email app allows it, one click selects the six digits.
- My account fills in the email you last signed in with in this browser, until you delete that account here; you can type another one.
- The code to sign in or to delete the account has a box for each of its six digits. Pasting the code fills them all, also when it comes with the words around it, and tapping a box corrects its digit alone.
- When signing in, the last digit of the code signs you in, with no other tap. If the code is refused, correct it and tap Confirm code. Deleting the account still asks for Confirm code.
- The email with that code calls it a verification code beside the digits, in its subject and its text, the usual name for such codes, which may help email apps and phones offer to copy or fill it in. Whether they do is up to each app.

### Fixed

- If you sign in to another account while the earlier one is still syncing, your saved routes and favorites are no longer taken as already synced with the new account, and those of the earlier account no longer show up in the new one.
- The share image and the PDF of Print route are made as soon as they are drawn. In Chrome and similar browsers, a change such as from Feed to Stories could wait almost 7 seconds with nothing left to do.

## 2026-12-26

### Added

- Sync now, in My account, syncs saved routes and favorites at once, such as before you change device. When a sync does not finish, My account says so.

### Changed

- Import backup, in Settings, has an icon of its own: a page with an arrow going into it, no longer nearly the one of Save backup.
- Changing a favorite place no longer shows a notice over the screen, as its row already shows the change; screen readers still say it was saved.

### Fixed

- Actions say how they went where it was missing or lost: Save backup says that its download started, a link that could not be copied says so, a deleted route or favorite place keeps its Undo in view in a long list, and an answer that comes late to the sheet of a favorite place no longer changes the one opened after it.
- My account says Synced at only when everything saved on this device is on the account. It could say so with a change still to be sent.
- While navigating or simulating, on a road the route uses both ways, the way travelled and the way ahead both show at every zoom, the green inside a wider gray line on the road itself.
- On the map of a recorded activity, the labels of the top speed, the highest heart rate and the highest point no longer cover one another, the start or the end; one with no room beside its point stands farther, with a thin line to it.

## 2026-12-25

### Changed

- An imported track stays as it was recorded. Aligning it to the roads starts only with Calculate route, as a step of its own that Undo takes back, and no longer by itself after the import.
- On a first visit over a slow connection, Plan shows its text sooner, above all in Portuguese, while the rest of the page still loads.

### Fixed

- Going to another area before the page of a route link has finished loading keeps the route.
- A file chosen in Import before the page has finished loading is imported.
- On an imported track, Try again after an edit that could not be calculated keeps the rest of the track as it was, instead of calculating the whole route anew.
- The weather icons on the map are centered also when the forecast comes before the map.

## 2026-12-22

### Fixed

- On wide screens, Plan with no point set no longer shows an empty green strip below Import.

## 2026-12-21

### Fixed

- On phones, Saved, My account and Settings show the logo in the same place and size as Plan, and never twice.
- With the system's high contrast on, switches can be seen again and show whether they are on or off: filled when on, only an outline when off.
- From the keyboard, the ring round the chosen file format in Export, and round the chosen format in Route image, is white over the green, where the blue one could barely be seen.

## 2026-12-20

### Changed

- Deleting the account now takes four steps: what leaves the account and what stays, a code sent to your email, that code, and the word DELETE typed before the red button, the only one that deletes. The code is always asked for, also right after signing in, works only for the deletion, and confirming it only moves on; Cancel works in every step before the end. The first step also offers a copy of your data. A receipt says Account deleted only once the server confirms it.
- Plan, Saved, My account and Settings now have their own addresses (`/plan`, `/saved`, `/account` and `/settings`), which a reload, a bookmark or a new tab opens, and the browser's Back and Forward go over the areas you opened, keeping the route you are editing. The old address goes to Plan for now, and the links you have shared keep working.
- The terms, the privacy page, the comparisons and the guides have the main navigation, as Help does, in place of Back to map and the language menu; the language is chosen in Settings. From Sign in, the terms and the privacy page open in the same tab, and the browser's Back returns to the form with the email you typed.
- In My account, the icon of Delete account is red too, as its name.
- After each code sent, to sign in or to delete the account, asking for another one waits 60 seconds and says how long is left; the code already sent keeps working meanwhile.
- Cloudflare Turnstile's check in My account now shows only when it needs you to answer something: signing in, asking for a new code and deleting the account check in the background otherwise, with no box and no empty room.

### Fixed

- Going from one area to another by touch no longer draws a blue outline round the area's title or a button of the navigation; it shows only for who uses a keyboard.
- On phones, dragging the route panel down stops at its closed height; before, it went on over the navigation at the bottom and cut off Save route, Export and Import until it was let go.
- Reloading the page in Settings in Portuguese no longer shows Move points and the units in English.

## 2026-12-19

### Changed

- Nautavo now has four areas: Plan, Saved, Settings and My account. Phones have a bar at the bottom with Plan, Saved, My account and More, whose menu holds Settings, Help and What's new; wide screens have a rail on the left with the four areas, Help and What's new. Saved shows your routes and favorite places in two tabs, Routes and Favorite places, which are no longer listed in Plan; Settings and My account, where you sign in, open as areas of their own instead of over the planner. Going to another area and back leaves the route, its points, the map and the panel as they were. Opening a saved route while the route on screen has unsaved changes first asks, and Undo brings that route back.
- Help and What's new open in the same tab, as part of the main navigation: Plan, or the browser's Back, returns to the route you were editing, with what you had typed. Opened from their own address, they have the same navigation in place of Back to map and the language menu; the language is chosen in Settings.
- Reloading the page in Saved, My account or Settings opens the same area again.
- Signing in says what it is doing: Wait for the check, then Sending code, also to a screen reader. The code can be pasted with spaces, a wrong one is selected to type over, a tap on the address it was sent to lets you correct it, and after too many requests the time to wait shows only when it is known. A code sent, a wrong one, a limit, a failure, signing out and deleting the account are said in a notice at the top, which moves nothing in the form.
- On the map, a road the route uses both ways, as on a round trip, is now one line with two-way arrows instead of two parallel lines; the two carriageways of a divided road show where they run, each with arrows its own way, and arrows no longer crowd in tight bends. With a route coloring, each pass colors its own half of a road used both ways, at every zoom.

## 2026-12-18

### Added

- My account shows the account's space, such as "100 KB of 2,000 KB", with a bar that turns orange from 70% and red from 90%. It is the space the account itself confirmed for its saved routes and places, kept while a sync runs and with no connection, and a dash until the account first answers.
- In Saved routes, a route the account did not take shows a warning sign beside its name; tapping it says, below the route, whether the account has an earlier version of it or the route is only on this device, and why. The warning stays after a reload, also with no connection, with the time it was last checked, until the account takes that route.

### Changed

- Every route in Saved routes takes the same height, with up to two lines of name and its distance below; the list no longer shows each route's date, which still orders it.

### Fixed

- Opening a saved route no longer moves the route panel a few pixels up or down, which happened in Portuguese at some scroll positions, on wide screens and in the sheet on phones.

## 2026-12-17

### Fixed

- A route with many points and long names opens again after a reload, a change of language or a return from Help or What's new, instead of saying its link is invalid; when its link is too long to share, Copy link, Route image and Print route leave it out and say to share its GPX, TCX or FIT file instead.
- Copy link on a route too long for a link now says Link not copied in a bar at the top of the screen, over Export, which stays open on the files to share.
- Notices of the planner, Export, Settings, saved routes, favorites and location now show in one bar floating at the top of the screen, centered, without moving, scrolling or resizing what is under it, in one dark look for every kind: its words say what happened, such as Link copied or Backup not saved, and it stays 8 seconds or until its × dismisses it.
- The closed route panel shows the route's name on one line and its distance and time on the next.
- Print route no longer says Printed without turns when its download or share is cancelled, and downloads say they started rather than that the file was saved.
- Opening a saved route no longer shows a notice at the top of the screen, as the route on the map shows it: screen readers still say Saved route opened, once, and a notice already showing stays.
- On a track in separate segments, the elevation cursor, the chosen climb on the map and the climbs in Route image stay on their own segment, and exports and repaired tracks keep each segment's own elevation at a break.
- Opening a saved route keeps keyboard focus on that route so the next Tab reaches its Delete button.
- In Print route, the elevation profile of a track in separate segments fills each segment down to its own base, with no slope joining them.
- In Print route, a climb that ends where the next segment of a track starts is highlighted up to its summit, without a line climbing to the next segment.
- Saving the edit of a favorite that another tab deleted no longer says Favorite saved: the edit stays open and says the favorite was deleted in another tab, and the favorite leaves the list without being saved again.
- In Chrome on an iPhone, dragging in Sign in, Edit favorite, Save route or any other window that opens from the bottom of the screen while the keyboard is open no longer leaves a blank band at the bottom of the screen after the keyboard closes.

## 2026-12-16

### Fixed

- In Chrome on an iPhone, editing the message of Share image no longer leaves a blank band at the bottom of the screen after the keyboard closes.
- On iPhones, the page with a route is no longer wider than the screen, so it can no longer be left shifted to the side with a blank strip at the right edge.

## 2026-12-15

### Fixed

- Save backup no longer saves a file missing saved routes or places when they could not be read: Settings says so at once beside the button, the lists keep the last ones shown instead of looking empty, and a tap shows Backup not saved at the bottom of the screen and reads them again, so the next tap saves.
- Import backup keeps the date each saved route and place has in the backup, so with an account an older backup no longer overwrites a newer change or brings back an entry deleted on another device, also when you sign in after importing; with a sign-in, the import says that newer changes on the account prevail.
- My account no longer says Synced at when the account did not take some saved routes or places, or for a sync from before this visit: a notice says how many are only on this device and lists each with why, such as over the size limit or no room on the account.
- Download my account data keeps an entry this version cannot read in the file as stored, and says how many, instead of leaving it out.
- A saved route or place on the account that this version cannot read is no longer passed over for good: the copy on this device stays, My account says how many, and Nautavo tries again each time the app is reopened, as after an update.
- Navigation keeps an unvisited stop as the recalculation target after returning to the route beyond it.
- Navigation no longer announces the arrival from an imprecise position beside the destination, and a recalculated route no longer skips a stop that was only passed on another road.
- Without a departure, the Attention row no longer says the route has no stretch in the dark, which it could not check.
- The automatic departure stays the next half hour also in the hour that repeats when daylight saving time ends.
- A TCX or FIT course exported while the Itinerary is still finding directions waits for them, directions that failed are asked again the next time you open the Itinerary or export a course, and a cancelled share of a course no longer says it was exported.
- An address search shows its complete results even when the search server sends an incomplete one, instead of saying search is unavailable, and a search the site could not keep in its cache is no longer asked again directly.
- Very long tracks, such as a recording of more than 100,000 points, open as an activity and draw in the route image, the printed route and the navigation overview instead of failing, and the Grade coloring and Attention stay quick on long recorded profiles.
- Elevation stays within each part of a route made of separate segments: exported files and the profile no longer show a climb or drop across the break between them.
- A turn the router gives without a location no longer appears before the turn ahead of it in the Itinerary, navigation and TCX and FIT courses.
- Importing a file keeps up to 48 of its waypoints as stops, as many as a route may have, and the summary counts those left out past the limit; FIT courses keep their separate segments, and a blank coordinate in a TCX file is skipped instead of read as 0.
- The privacy page, the help and the comparison pages and guides now say exactly what is kept and sent: no saved route on the server without an account, every choice that asks for road attributes, the browser details counted with visits, and which exports need directions, elevation or a forecast.
- Route image with Start and destination hidden leaves out everything within 500 m of each end, also where the route passes near them again, and no longer falls back to the whole line on a short or sparse route; its title no longer names the ends, and the suggested message leaves out the link.

## 2026-12-14

### Added

- An address that does not exist on the site shows a page not found, with Navi holding a map and Plan a route, in English or Portuguese, instead of a plain text line.
- The help opens Create a route with Navi, Nautavo's mascot, who waves once when she comes into view and then keeps still; with reduced motion she does not move.
- Saved routes with none saved show Navi with what the section is for.

### Changed

- The sign-in code email shows the code in a large box with Navi beside its title, and reads whole with images blocked.

## 2026-12-13

### Changed

- Travel the route is now Simulate route, and on phones Simulate and Navigate show their icons with their names beside the route's name while they fit, then Navigate's icon and name with Simulate's icon, then both icons, without taking room from the route's name. A simulation says as it opens that it uses no location.
- On phones, the map tools take less room: held sideways too, More map tools (…) holds Full screen, Fit route and Lock editing, and Undo and Redo show only when there is a change to undo or redo, without moving the other tools.
- On phones, Undo and Redo appear only when available, between Layers and analyses and More map tools. The compass appears last on a turned map. More map tools holds Full screen, Fit route and Lock editing.

### Fixed

- On phones held upright, the map credits button stays at the right edge just above the route panel and follows it as it moves, stepping beside the map tools only where it would come too close to them; with the panel open it stood beside them even with room to spare.
- With the keyboard, Undo or Redo pressed for the last time hands focus to the other one, or to Lock editing or a point field when neither is left, instead of losing it.
- On phones held sideways, Export opens as a card over the route panel with its title and Close, so Download is in view on the shortest screens; the other exports scroll below it.
- On phones held sideways, a point's field stays in view while you type or paste into it, instead of moving up under the top of the panel when the route summary steps aside.
- Place suggestions in a point's menu show the whole name, on the full width of the menu, with the distance beside the address below it; long names were cut to a few letters on narrow phones and beside the route panel of a phone held sideways.
- My account shows the profile icon of the Account button beside your address instead of its first letter.
- On a computer, an unnamed route's title shows its generated ends in the page's language (Início → Volta ao início in Portuguese) instead of in English.
- A kind's share of the route in the Surface and Shoulder legends and in the printed route shows 100% or 0% only when it covers all or none of the route: nearly all of it shows >99%, a short stretch <1%, the same on paper as on the map.
- On phones held sideways, the map tools keep clear of the open route panel: where the map beside it is too narrow for one row, they take two, and the map's notices and Layers and analyses move below them.
- On phones held sideways, Layers and analyses opens whole beside the route panel, open or closed, instead of partly behind it or off the screen, and scrolls to its last option on short screens.
- On phones, the map credits button no longer crosses the map tools or hides behind the route panel for an instant while the panel opens or closes.

## 2026-12-11

### Changed

- The Topographic map's relief and contour tiles now come through Nautavo's server too, which asks Amazon S3 for them without your IP address and keeps them in Cloudflare's cache, with nothing about who asked. If that server fails, or has served its share of tiles for the day, the app asks Amazon S3 directly for the rest of the visit.
- Routes, the check of imported tracks against the roads, road data and the way back while navigating now go through Nautavo's server too, which asks OSRM and Valhalla without your IP address, at most once a second for everyone together, and keeps each route request and its answer up to 6 hours, with nothing about who asked; the way back from your position is never kept. If that server fails, the app asks the routing server directly once.
- Address searches and the names of moved points now go through Nautavo's server, which asks Nominatim without your IP address and keeps each answer up to 7 days, with nothing about who asked, so the same search is not asked again. If that server fails, the app asks Nominatim directly once.

## 2026-12-10

### Changed

- On a computer, Sign in opens as a window in the middle of the screen. Phones and tablets keep it at the bottom.

### Fixed

- On a computer, filling the email field in Sign in with a mouse or trackpad no longer raises an alert that disabled the suggestions of a password manager such as Bitwarden.

## 2026-12-09

### Added

- An optional account, behind a profile icon beside Settings, syncs your saved routes and favorite places between your devices. You sign in with a code sent to your email, with no password; preferences stay on each device.
- Download my account data downloads what the account keeps as a backup file, and Delete account removes it after two confirmations.

### Changed

- The privacy page says what the optional account keeps and how to ask about your data; the terms add the account's rules, for people 18 or older.
- Saved routes keep only Open and Delete: an opened route's files come from Export. Export backup is now Save backup.

## 2026-12-07

### Added

- The help starts with an index of its sections.
- Settings says what Backup and Services are for, in a line under each title.
- Attention while navigating: a chip over the map names a steep or unpaved stretch within 1 km ahead, and what is left of it while on it, from the grades and surface the planner already loaded. It is not spoken and leaves the directions as they are.
- Attention in the printed route: its stretches in route order, with where each starts, its length and passage time, from what is already loaded. The print sheet says when surface, crossings and shoulders are not loaded yet.
- Attention in Map layers: steep grades, unpaved roads, the dark and stretches with no surface data in one route coloring, from the Grade, Surface and Daylight analyses, with each kind counted and framed on the map.

### Changed

- Import GPX, FIT or TCX is always the last button of the action bar, before and after a route is planned; it left Saved routes and the phone's More actions menu.
- On a computer, the route's name is the summary's title: click it to edit it. Unnamed, it shows the route's start and destination.
- On a phone, Travel the route is a play button beside Navigate.
- The Export menu says beforehand when the file will go without elevation.
- A saved route's download button reads GPX, the format of its file.
- TCX and FIT courses are timed from the departure, as the planner's times are, rather than from the moment of the download.
- Attention has a row in the route panel, below the trip line, with what is known of the route's steep grades, unpaved roads and dark stretches; a tap shows them on the map. It takes the place of the dark and unpaved road notices.
- Map layers is now Layers and analyses, since the route colorings live there too.
- In Portuguese, the Crossings coloring is called Travessias (it was Passagens, also the word for passage times), and Backup keeps one name.
- The help no longer says that the weather server can be changed in Settings, and names the Settings sections as they are.
- Weather samples where conditions change: where two neighbouring samples have different alerts, up to 20 more samples between them show where the change happens. Nothing more is asked where the alerts are the same all along.

### Fixed

- Imported tracks are aligned to the roads in more of their length: where the map matching lost the track for a moment, the rest of it no longer keeps its GPS noise.
- Travel the route and Play activity run more smoothly on very long tracks: the map no longer receives the whole track again as the replay moves.
- On an iPhone, a pinch no longer zooms the planner page instead of the map, and a page left zoomed, even after a reload, can be pinched back out.

## 2026-12-05

### Added

- A × inside a point's field clears its text; the × beside the field still removes the point.
- Two comparison pages: Nautavo and Komoot side by side, and route planners compared (Nautavo, Komoot, Strava, Ride with GPS and Plotaroute). The help links to both.
- Two guides: how to create a GPX file and how to plan a cycling route. The help links to both.
- Privacy and Terms of use pages, linked from the help: what stays on your device, what the app sends to its services and how visits are counted.
- Visits and how often each feature is used are counted with PostHog, in the European Union, without cookies and without identifying anyone. Page addresses are sent without the route; places, routes and what you type never are.

### Changed

- Once you type in a point's field, My location and Choose on map give way to the suggestions, and come back when the field is empty. The field's menu is now as wide as the field, with a line between its two choices.
- Save as favorite is no longer in a point's field menu: add favorites with Add favorite in Favorite places.

### Fixed

- On iPhones, the first tap on Start or Destination no longer opens the field's menu cut off above the screen.
- A slow server answering for the surface, crossings or shoulders of a route no longer holds up the next route, import or track check once the route changes.
- Buttons whose label changes now give screen readers and tooltips the new label too: Try again after a failed route, Play and Pause in a replay and Recalculate route while navigating, as does the legend of the route coloring.

## 2026-12-04

### Added

- When the routing server is slow, the status says so after 8 seconds and offers Cancel; the answer is still awaited.
- Redo, beside Undo in the map tools, brings back a change taken back with Undo.

### Changed

- On phones held upright, Full screen, Fit route and Lock editing are in a … button of the map tools, which makes room for Redo.

### Fixed

- A change to the route while the routing server is slow no longer waits for the slow answer to the route's calculation.
- A slow server no longer holds up the next route after a new import or route change, whether it was answering the track check, the directions of an imported track, the detour comparison or the directions update of an older saved route; ending navigation no longer leaves a slow recalculation in the way either.
- Travel the route plays long tracks more smoothly.
- An imported file keeps the names of its start and end, so a route exported and imported again shows them instead of coordinates, and gets no stops it did not have.
- A stop without a name shows its coordinates, also after Undo and Redo; only the automatic stops of an imported track show their place on the route.
- A compressed file with more than 10 MB inside is refused at once, even when it states a smaller size; a valid one stating the wrong size now opens whole.
- A long recorded activity opens in seconds less: its speed coloring no longer holds up the page.
- A long imported track with recorded elevation no longer holds up the page for seconds after it shows.
- The map's point menu no longer closes on its own when the map finishes loading.
- The highest heart rate, cadence and power of a recorded activity leave out the readings taken while stopped, as their averages do.
- Save route fits its button on phones in landscape.
- The speed of a recording with more than 10 seconds between its points is no longer 0.
- Screen readers are told when the route is ready.
- GPX routes made by Garmin programs follow their detailed path instead of straight lines between the stops.

## 2026-12-03

### Added

- A notice below the trip line when avoiding unpaved roads makes the route much longer: it says by how much, and a tap allows them.
- A notice when the route takes a ferry, which a tap shows on the map, and Take the ferry in the directions.

### Changed

- Names on the map are easier to read: white with a dark edge on Satellite, and darker rivers, lakes, seas and paths on the other maps, including while navigating.
- The notes about estimated elevation and about a file saved without elevation are shorter.
- On computers, the open Elevation makes the map smaller instead of covering it, so the whole route stays in view, with a taller profile and the numbers beside it.
- On computers, Travel the route is a button beside the route's name, instead of loose text above Route name.
- Routes take a short ferry instead of a long way around by road more often.
- The first route of a page is framed on the map once calculated, when its points were typed or searched. Points placed on the map keep the view, unless part of the route is hidden. Later edits never move it.
- Settings has a new look: each group is a card, with every name on the left and its choice or switch on the right. Navigation comes right above Backup, the region option is in Map and points as Open near me, and the explanations are gone.

### Removed

- Settings no longer has Advanced: the app chooses its servers and satellite imagery, always EOX 2025, the most recent, and the JSON editor is gone. A link or a saved route that names other servers opens with the app's own.

### Fixed

- The values shown while an activity plays fill every line evenly, and a time with AM or PM fits its place.
- On the narrowest phones, Save route no longer runs past its button.
- Waypoints of an imported file become stops in the order the track passes them, instead of the file's order. Those more than 1 km from the track are left out, and the summary says how many.
- Services, in Settings, says Refused, and why, when a service works but could not answer what it was asked, such as a route with a point away from any road. It said Failed, as if the service were down.
- An imported GPX is named after its file or track, never after its first waypoint, and a point with empty coordinates is refused instead of landing at 0, 0.
- Moving a point with a place's name, by its marker or on the map, no longer keeps the old name: the point shows its new coordinates at once, then the name of the street or place it is now on, when there is one. The list, the link, the saved route and the exported files agree.
- Files of a route that was reversed, reordered or made a round trip call its ends Start and Destination by their place now, instead of by where they began.

## 2026-11-30

### Added

- Services, in Settings: for routes, search, weather and the map, the last result this page got from each service (answered, failed with its HTTP status, over its limit with the wait, or offline), whether the last route came from the fallback router, the requests sent and the limit each service publishes, with Open-Meteo's budget of coordinates as bars. Only what the page already asked: nothing more is requested, stored or sent.
- Shoulder, in Route coloring: the stretches of the route where a road shoulder is mapped in OpenStreetMap, in green, with their share of the route. The rest shows as not mapped, never as without a shoulder, since the map rarely says a road has none. It uses the same request as Surface and Crossings, and the printed booklet gives the share too.
- Avoid unpaved roads, in Trip options and on by default, like Prefer main roads: the route avoids the unpaved roads mapped in OpenStreetMap where it can, and turning it off is kept in the route's link and saved routes. Roads with no surface mapped count as paved, and the start and end may still be on one. When the route had to be calculated without the option, a notice below the trip line says so and shows the Surface coloring.
- Crossings, in Route coloring: the route's bridges, tunnels and ferries drawn on the map, with an icon on the line for each tunnel, ferry, toll, gate and border crossing. The legend counts each kind with the length of the bridges, tunnels and ferries, and a tap on one shows them on the map. It uses the same request as Surface, made once for both, and the printed booklet lists them too.
- The elevation profile runs straight through tunnels and over bridges, from the entrance to the exit, instead of over the hill above a tunnel or down the valley under a bridge, so the highest point, the ascent, the climbs and the Grade coloring are those of the road. Opening Elevation looks them up with the same request as Surface and Crossings.
- Print route, in the Export menu: a PDF of the route for A4 paper, made on the device and shared or downloaded. Booklet prints on both sides and folds in half into an A5 booklet; Pocket puts 8 small pages on one sheet that you fold, cut once and fold into a book. It has the map, distance, time, arrival and ascent, the elevation profile with its climbs, the route points with their passage times, sunrise and sunset, turn by turn, the weather on the way with the wind's direction, lines for notes and a QR code of the route's link. The map can be gray, the route alone or in color.

### Changed

- Changing Prefer main roads or Avoid unpaved roads calculates the route again at once; before, Prefer main roads only applied at the next change of the route. The closed Trip options shows the road options on a line of their own, below the departure and speed, and Route coloring lists its six choices in two columns. In Trip options, Automatic departure and the road options, under Roads with an icon each, are switches. The closed Trip options and its notices share one card: the departure and speed, the road options below them, and each notice, such as the distance in the dark, on a row of its own with its advice below.
- The Export menu is shorter: GPX, TCX and FIT are one route file, chosen with a switch that remembers your last choice, followed by Copy link, Route image and Print route, each on one line. On a phone held upright it opens from the bottom of the screen, as Map layers does.
- A route coloring's legend always stays on one line over the map: when its kinds do not fit, it shows the coloring's icon and name, and a tap opens the list.
- The message after deleting a saved route or a favorite place goes away together with its Undo button, after 8 seconds.
- Help, What's new and GitHub are centered below the panel on computers too, as on phones.

### Fixed

- The closed Trip options shows the date of a departure a week or more away, or in the past, such as 12/16 3:30 PM, instead of only its weekday, which could be any week.
- The dark notice no longer suggests a departure in the dark, or the day before, for a trip longer than the daylight at your speed: it says that no departure avoids the dark.
- A route coloring's message, such as Surface or Crossings being unavailable for a very long route, wraps inside the map on a phone instead of running past the edge of the screen, and says simply that the route is too long.

## 2026-11-29

### Fixed

- Update saved route always updates the saved route on screen, even when its name changed, instead of saving a second route and keeping the first.

## 2026-11-28

### Fixed

- On a phone, dragging a point down from near the top of the route panel moves it where you drop it; before, the list could scroll up under your finger and the point fell back in place.

## 2026-11-27

### Added

- Route image, in the Export menu, and Share image, in a recorded activity: a picture for messages and social media, in feed (4:5) or stories (9:16) size, made on the device and shared through the system share sheet or downloaded. A route becomes a boarding pass with the map, its start and destination marked and its stops as small dots, the day, the departure and expected arrival, the distance, ascent and travel time, the weather on the way and the climbs, with its link in the message; an activity shows its map colored by speed, its values and the time in each zone of speed, heart rate, cadence and power. You choose what to show, and hiding the start and end leaves out their first and last 500 m.

## 2026-11-26

### Added

- Download TCX with turns and Download FIT with turns, in the Export menu: a TCX or FIT course for GPS devices and watches that announce turns, with the complete track and a point at each turn and each route point. An imported track first gets its turns as the Itinerary does. Download GPX is unchanged.

### Changed

- Navigation is marked experimental: the start notice says it is still being tested and can go wrong, especially without signal, and for long trips offers to export the route to a navigation app.
- The empty planner shows the ways to start a plan: choose the start on the map with the crosshair, import a GPX, FIT or TCX file, open a saved route or use or add a favorite place. Save route, Export and the other route actions appear once there is a route.
- Below the route summary, tabs show Points, Itinerary, Weather and Elevation one at a time, instead of a list of folded sections; each still loads its data only when you open it. On a computer, Elevation opens in a strip under the map, as wide as the map, from its button or from Show in Ascent. Travel the route is in More actions on a phone, and below the route's actions on a computer.
- The map credits button is smaller.
- On a phone, the route sheet moves by dragging the panel itself, not only its handle.
- Surface is shown on the map only, through its route coloring, whose legend now gives each surface's share of the route. Daylight has no section of its own either: when part of the trip falls in the dark, a notice below the trip line says how far and when to leave, and a tap shows the dark stretches on the map.
- Map layers shows the base maps side by side with a small preview, then the route coloring and the route marks as switches. On a phone held upright it opens from the bottom of the screen and fits without scrolling.
- The route's actions put planning first: Save route and Export are the main buttons, on phones and computers. Save route asks for the route's name in its own sheet, and Export opens a menu with Download GPX, the TCX and FIT courses with turns and Copy link, each saying what it is for. On a phone, Navigate moves to the route summary, beside the route's start and end; on a computer, Import is below Saved routes.
- The route summary is headed by the route's name, or its start and end, and shows Distance, Ascent and Arrival, with the time of the trip below the arrival. Ascent appears when you tap Show, which loads the elevation as opening Elevation does, and stays on for the next routes; a file with recorded elevation shows it at once.
- Once the route shows, Trip options folds into one line with the departure, the speed and Main roads; tap it to change them.
- The language selector moves from the header to the top of Settings, and Settings lists Navigation after Backup, below the planning settings, with shorter labels for its switches.

### Removed

- Settings no longer has Add to home screen; the browser's own menu can still add Nautavo to the home screen.
- Nautavo no longer opens without a connection: it keeps no copy of itself for offline use, and a browser that kept one deletes it on the next visit. A page already open keeps working without a connection as before, and a reload during navigation continues it once the connection is back.

## 2026-11-25

### Added

- Downloaded GPX, TCX and FIT files include the elevation of every point when the page already has it: recorded in an imported file, or the profile loaded by opening Elevation. Nothing more is requested for it; a file saved without it says so, and how to include it.

### Changed

- Calculate route shows only where it does something: as Try again after a calculation fails, and on an imported track, which it matches to the roads again. The route is still calculated on its own after every change.
- With Prefer main roads, the summary counts the local roads left on the route with their length (15 local road sections · 6.2 km) in a neutral line instead of a warning, and a route point placed away from a road says how far it is and that the route uses the nearest road; it is a warning only beyond 500 m.
- Weather cards no longer raise a rain alert for light rain that is only likely: below 1 mm an hour, a high chance of rain is named Light rain likely, in the card's neutral color.
- Portuguese uses Elevação for elevation everywhere, as the Elevation section does.
- Saved routes, favorite places and backups use Nautavo's name now. Routes and places saved before this change, and backups exported before it, do not carry over: save them again.

### Fixed

- The highest and lowest point labels of the elevation profile stay inside the map near its edges instead of being cut.
- On a computer, a click on the map no longer moves the start of a route whose points are all set: it sets the next empty point, or the point whose number you chose in the list, and the hint on the map shows only while a click would set one.

## 2026-11-24

### Added

- Drag the route line to add a stop: a handle appears on the line under the pointer, or where you tap it on a touch screen, and dragging or tapping it adds a stop between the two route points of that part of the route, so the route takes the road you choose without adding a stop and moving it in the list. With three points or more, a point leaves the route from the map too: drag it onto the trash that appears at the bottom of the map, or tap it (right click on a computer) and choose Remove; Undo brings it back.
- Turn directions name the route number and first destination on the road's sign where it is mapped, such as RJ-071 toward Ilha do Governador, in the Itinerary, the list of turns ahead and the navigation banner, so ramps and forks without a road name say where they lead. Spoken directions are unchanged.
- When navigation starts on a road the route uses more than once, such as halfway along an out-and-back route, and cannot tell which way you are going, it asks, showing the next route point and the distance left for each way; once you move, your direction of travel answers on its own. Before, it took the first way, and its directions could be those of the other one.

### Changed

- While navigating, traveling the route or playing an activity, your position is a green dot with a cone pointing the way, in Nautavo's colors, instead of a blue arrow.

### Fixed

- In Chrome and Brave on iPhone and iPad, Nautavo's pages no longer say the connection is not secure. The connection always was secure; two things confused those browsers: a security header that isolates the page from other windows, now removed, and pages answered by the copy kept for offline use, which is no longer kept.
- While navigating, the way ahead always draws above the way travelled, so on a road the route uses both ways it no longer disappears under the gray; close up, the two passes draw side by side, as on the planning map, and with the whole route in view the lines are thinner and the way travelled lighter.
- A point menu opened on the map right after the page opens, with a right click or the keyboard, stays open; before, the map could still move to your approximate region and close it.
- While navigating, the distance to the next turn and the distance left no longer lag up to 30 m behind your position.

## 2026-11-23

### Changed

- The Itinerary shows each step's instruction on its own line, with the road and its distance below it, so on a phone a long road name no longer hides the instruction or the distance.

### Fixed

- A number and its unit, such as 1,308 m or 18 min, always stay together on the same line.
- When a second file failed to import while the first one was still being checked against the roads, the error now stays in view; before, the first file's message replaced it.

## 2026-11-21

### Changed

- Zooming the map while navigating, traveling the route or playing an activity works as on the route planner: a pinch or a double tap zooms around your fingers, and a tap with two fingers zooms out. When you let go, the map slides back to your position and keeps following you.

### Fixed

- On an iPhone, a tap followed by a touch and hold, such as zooming the map with one finger or dragging a point right after tapping it, no longer opens the browser's magnifier over the map, its points, the activity view or the navigation screen.

## 2026-11-20

### Added

- Recorded activities: importing a GPX, FIT or TCX file with recorded times, such as an activity from a bike computer, watch or app, opens it apart from the route you are planning, with its distance, moving and total time, average and maximum speed and the heart rate, cadence, power and temperature it carries. Charts of its altitude, speed, heart rate, cadence and power share one cursor that shows the point on the map, the map marks the top speed, the highest heart rate and the highest point, and Map layers colors the track by its speed, heart rate, power or grade, in five zones of the activity itself. Play activity replays it at its own pace (1× to 300× real time) with the recorded clock and the values you choose to show, including altitude, grade, climb so far and left/right power balance, noting the top speed and the highest heart rate, cadence, power and point as it passes them and skipping stops of a minute or more; Use as route imports it as a route as before. The activity is read on the device only and is not saved or sent.
- The list of turns ahead while navigating starts with the road you are on, highlighted, with its stage of the route (Step 2 of 6).

### Changed

- With a phone held sideways, navigation and Travel the route fill the screen with the map and show the guidance as two cards on its left, the next turns at the top and the time with End (or the replay controls) at the bottom, with the map in view between them; the bottom card's handle opens the list of turns ahead. The route planner's panel moves to the left of the map instead of covering its lower half, with the route's distance and time and Navigate always in view. Travel the route no longer keeps a phone's narrow shape on a wide window, and its Replay label no longer covers the map: the play button, slider and arrival show the replay.

### Fixed

- On a phone, tapping an address suggestion sets that point only; before, the tap could also press the button that ended up under the finger as the list closed, such as Reverse, which moved the address to the other end of the route.
- On a phone, tapping the bottom sheet's handle only opens or closes it; before, the same tap could also open or close a section of the route panel, or tap the map, that ended up under the finger.
- In the list of turns ahead while navigating, right turns show a right arrow; they showed a left one.

## 2026-11-19

### Changed

- The name is written Nautavo, with a capital N, in page titles and every text; the logo is unchanged. A value that is not known shows a hyphen.
- When the connection returns, weather, elevation, surface and the Itinerary's directions that could not load without it load once on their own, saying so meanwhile, instead of showing an error with Try again.
- On a computer without a graphics processor, or one the browser does not use, the map draws at standard resolution so it stays responsive; screens with a graphics processor are unchanged.
- Downloaded GPX files no longer name a means of transport in their keywords, only Nautavo.

### Fixed

- Map areas that failed to load while the connection was down, such as after moving the map offline, load when it returns, on the route planner and while navigating, instead of staying blank; a navigation started offline also gets its map when the connection returns.
- In Settings, a server address over plain HTTP is refused when you apply it on nautavo.com, which connects only to HTTPS servers, instead of being accepted and then failing on every request; Nautavo run on your own computer still accepts a server there.
- For part of November 18, Cloudflare, which hosts the site, added its visitor analytics script to nautavo.com's pages through a hosting setting, against the site's no-analytics promise; the setting was turned off the same day, and the site's security policy now blocks such scripts.

## 2026-11-18

### Added

- While navigating, a chip says when the sun sets or rises before the arrival, within the hour (Sunset in 40 min), worked out on the device with no request; with the voice on, the sunset is said once, 30 minutes before.
- Favorite places: choose Save as favorite in a point's field menu, or Add favorite in Favorite places, name it and pick its icon (Home, Work or Favorite), then pick the place in any point's menu, with its address and distance, no search and offline; edit or delete them in Favorite places. Backups now include favorites (format version 2); older backups still import.
- While navigating, tap or drag up the bottom bar, a sheet with a handle like the route panel, to list the turns and route points ahead, with their distances and arrival times; navigation goes on underneath.
- Spoken directions while navigating, off by default: turn them on in the start notice, in Settings or with the speaker button on the navigation screen, and the phone's own voice says each turn ahead, the arrival, leaving the route and a recalculated route, in the interface language, with no request.
- If the page reloads during navigation (a phone discarding the tab, an accidental refresh), it offers to continue on the same route with one tap, even without a connection; this tab keeps the route and the distance travelled for that, never your position, until you end the navigation, arrive or after 30 minutes.
- Imported tracks follow the road actually taken: after an import, the track is aligned to the roads wherever they match it closely, without GPS noise and glitches, with Keep the recorded track to undo it, and stretches no road follows are listed and highlighted on the map as places where the route cannot be followed exactly.
- Turn the planner map with two fingers, as the navigation map already turns (a pinch with a small twist only zooms), or on a computer with a right or Ctrl drag. A compass below the map tools shows on a turned map and puts north up again; labels and markers stay upright, and Fit route keeps the turn.
- A point's field opens a menu with My location (your exact position) and Choose on map (move the map under a fixed marker and Confirm); place suggestions show their name, the rest of the address and the distance from the point before or after.
- Moving a point on the map is precise on touch screens: while you drag a marker, a magnifier above your finger shows the exact spot under it. In Settings, Moving points on the map can instead be Tap, then move the map: tap a marker, move the map under a fixed marker and Confirm.
- Speed while navigating: a round badge shows your current speed (0 when stopped), and the time left and the arrival start from your average speed and move to the trip's own average, stops included, over the first 10 minutes. Simulate navigation shows the trip's clock next to Replay.
- Navigate, on phones: follow the route on screen with your live position, the next turn and its road, the turn after it, the remaining distance and time and the arrival time, on a map that turns with your direction of travel, or with the compass, corrected to true north, when you stop, and keeps the screen on. Pinch, double tap or double tap and drag to zoom, drag or turn the map with your fingers, and Re-center, at the bottom left, to follow you again; on a turned map, the compass puts north up. The next turn shows on a card floating over the map. A short safety notice shows when navigation starts and can be turned off, also in Settings. Your location is watched only until End, pauses while the page is hidden and is never stored; it is sent only for a recalculation of the way back to the route; without map tiles the route and your position still show.
- Add to home screen, in More actions on phones, shows your browser's steps to open Nautavo from an icon on the home screen; there is nothing to install. Help explains it for each platform.
- After one visit with a connection, the app opens without one in the same browser: saved routes open, show their summary and directions and download as GPX, with a notice that you are offline; map tiles, routing, search, weather, elevation and surface still need a connection.
- Surface in the route summary: how much of the route is paved or unpaved, the unpaved stretches to check, each shown on the map when selected, and a Surface route coloring in Map layers; the route's road attributes are requested from Valhalla only on these choices.
- Elevation marks the highest and lowest points of the route on the map with their altitude while it is open, and Elevation here in the map point menu shows the approximate altitude of any point, requested only on that choice.
- Grade route coloring, in Map layers: descents in blue, flat stretches in gray and climbs in orange and red, with a color scale marking −8%, −3%, +3% and +8% in the legend; it requests the route's elevation only when chosen, and none for files with recorded elevation.
- Weather on the map, in Map layers › Route marks, hides or shows the weather icons and wind arrows on the map, remembered on the device; the weather cards stay in the panel.
- On roads the route uses both ways, weather cards say Outbound or Return, and the return markers sit beside the outbound ones instead of on top of them.

### Changed

- nautavo.com sends security headers that let it connect only to HTTPS servers: a routing, search or weather server on your own computer over plain HTTP now works only when you run Nautavo there yourself.
- route-gpx is now Nautavo, at nautavo.com, with a new compass logo and a sea-green interface; Help and What's new are at nautavo.com/help and nautavo.com/changelog.
- The approximate region for the first map view now comes from the site's own server instead of ipwho.is, so no other service sees your IP address for it; the region service address is no longer a setting.
- Weather cards are compact: the time and place, then the sky, temperature and rain, then the wind and UV, with other risks on one more line only when there are any; the date shows only when the day changes, and the tab on the card names the main risk (Heavy rain) instead of a level number.
- Settings come in sections: Units, Map and points, Navigation and Backup apply at once, and Advanced, folded, holds the servers, satellite imagery, the IP region and the JSON editor, with Apply servers.
- The automatic stops of an imported track are named by their place on the route (Stop · km 1.2) instead of coordinates cut short on phones.
- Without WebGL, the map's tools (layers, location, full screen, fit and lock) are hidden with the map; Undo and the notice stay.
- Error messages say what failed in plain words, without server names or HTTP codes: when a route cannot be calculated, Calculate route becomes Try again, and the Itinerary no longer shows the routing service and point count.
- Results of an Enter search look like the suggestions shown while typing, with the name, the rest of the address and the distance.
- While navigating, reaching an intermediate stop shows and says its name instead of Arrive.
- In Portuguese, each concept has one name: Partida for the departure time (Saída is only a roundabout exit), Início for the first point and Clima for the weather.
- On the navigation screen, the bottom bar keeps to the time, the distance and End; a chip on the map says when the GPS is awaited, as it already did for a weak signal.
- Saved routes and Favorite places share one row: tap the name to open the route or see the place on the map, with icon buttons for download, edit and delete; long names take two lines. A deleted saved route or favorite can be brought back with Undo for 8 seconds. With no point set, both lists come right below the points. The GPX name field is now Route name.
- On phones, the route's distance, time and arrival come first in the panel, on one row even at 320 px; tapping a point's field raises the panel to full height with the field and its menu in view, and lowers it again when you leave the field.
- Prefer main roads now changes the route, not only the review: with it on (the default), routes come from the Valhalla router favoring highways, where OSRM sometimes cut through local roads, with OSRM if Valhalla fails. Turn it off for OSRM's route. In Settings, Valhalla fallback is now Valhalla server.
- Export backup and Import backup moved from Saved routes to Settings, where one file keeps your saved routes and favorite places.
- On an imported track, Calculate route keeps that track and adds directions from its roads, instead of recalculating the whole route through its points; editing a point recalculates only about 1 km on each side of it; and Copy link says that the link recalculates the route, so share the GPX for the exact track.
- Satellite always shows the map's labels: the Labels switch and the note about non-commercial imagery left the Map layers menu (the imagery license stays in the map credits, and Settings still offers the EOX 2016 edition).
- The planner map is drawn by MapLibre GL JS alone, like the navigation map, instead of inside Leaflet: one map engine, with the route, colorings and arrows drawn by the map itself. A double tap and drag zooms with one finger as before. A browser without WebGL now shows a notice instead of the map, and the panel still plans, calculates and exports the route.
- Once location is allowed for the site, a blue dot shows your position on the map whenever the page is open, with a circle for its margin of error and a grey dot when the position stops updating; the first press of Use my location asks for permission. The button centers the map on the dot and follows it until you move the map; it no longer turns location off (block location for the site in the browser to stop it). With location already allowed, the map opens on your position at street zoom as soon as the GPS finds it, however long that takes, instead of falling back to the IP region. When the browser cannot tell whether location is allowed, as iPhone browsers other than Safari, the map opens where you last left it (kept in this browser only); the app never asks for location when it opens. The card with Set as start and Add as stop was removed: My location in a point's field sets a route point.
- Add stop, Reverse and Round trip are tiles of the same size below the points. On wide screens, Copy link and Import are icon buttons beside Download GPX, so no label wraps in the sidebar.
- The route points list is more compact: each point is a numbered circle joined by dots to the next, with its field and ×, and an empty field names its role (Starting point, Add a stop, Destination); hold the ≡ grip at the end of a field and drag to reorder (or focus it and use the arrow keys), the numbers following as you drag. The up and down buttons and the Set on map button below the selected point were removed; tap a point's number to show it on the map.
- The average speed starts at 20 km/h (13 mph in miles) instead of 60 km/h, goes up to 120 km/h or 75 mph, and its slider moves 1 by 1 up to 40 km/h (25 mph). A speed you already chose is kept, and one above the new top becomes the top.
- Travel the route replays the route on the navigation screen, in place of the cursor on the planner map: the next turn and the one after it, the distance and time left and the arrival, at 1×, 2×, 5× or 10× or by dragging a slider, always from the start. A Replay label stays at the top; on a wide window it keeps a phone's 9:16 shape, and it uses no location and sends no request besides the map.
- The planner draws the same map as navigation, OpenFreeMap vector map data from OpenStreetMap, with names as on the street signs. Topographic adds relief shading and contour lines to it, and Satellite shows that map's labels on top of the imagery. No map source needs an account.
- Online, after 15 seconds off the route, navigation recalculates a way back to the planned route, at most once a minute, and Recalculate route asks right away within the same limit; only your current position is sent, and the planned route does not change. Automatic recalculation can be turned off in the start notice, in Settings or from the reminder shown when navigation starts, to follow the planned track exactly, as in an event; Recalculate route still works.
- Off the route while navigating, the card turns amber and says Back to route, with an arrow and the straight-line distance to a point on the route ahead, and the map shows a dashed line to it; it needs no connection and does not know the roads.
- On the navigation map, street names stay upright whatever your direction: the map is now drawn by your browser from OpenFreeMap vector map data, with wider streets that hold their names, in the local language, and its credits sit behind an i button, as on the planner map.
- On phones, only the map zooms: a double tap or a stray pinch no longer enlarges the planner page, and buttons respond without the double-tap delay. Help and What's new still zoom with a pinch, and the browser's text size and zoom settings keep working.
- In Portuguese, the address of the app, Help and What's new ends in ?lang=pt, so a shared address opens in that language.
- Help moved from the header to the bottom of the route panel, beside What's new and GitHub, each with its icon; Settings has a gear icon, and the line about public servers left the panel (Help describes them).
- Editing route points keeps the map where it is instead of zooming out to the whole route after each change; Fit route frames the whole route, and opening a link, file or saved route still frames it.
- Weather is also sampled just past sharp bends of the route, using points left free under the maximum of 20, so the headwind, tailwind or crosswind follows the new direction.
- Consecutive weather samples with the same conditions share one card and one map marker, with time, distance and value ranges; the start, stops and destination keep their own cards.
- Distance units (km or mi) and the new temperature units (°C or °F, with rain in mm or in) are chosen in Settings, start as Automatic from the device's time zone or, when it names no place, the browser's language region, and are remembered on the device; route links and saved routes no longer carry units.
- On phones, the status message shows only at the top of the route panel, up to two lines, and Calculate route takes the full width of its row.
- The Departure label sits above its field, and the automatic option is labeled Automatic departure.

### Removed

- Weather on the navigation screen: it stays in the planner, where it is current, since a forecast from when the route was planned may be hours old on the way.
- The map point menu no longer sets route points: Set as start, Add as stop and Set as destination were removed, and it keeps Elevation here. Type points, click the map on desktop or move a marker.
- The Halfway point route mark, the ½ badge at the middle of the route.

### Fixed

- Locking the route disables opening saved routes at once, and unlocking enables it again; before, Saved routes could keep the state it was last drawn with.
- The status names the point still to set (Set your destination., Set point 2.) instead of always asking for the start and destination.
- On the navigation screen, the speed badge no longer covers Recalculate route, the upcoming list opens above the map's buttons and badges instead of under them, the whole bottom bar opens it, and on small phones Start navigation shows at once in the shorter start notice.
- Favorite messages show in Favorite places instead of Saved routes, saving a route says so once, and deleting the saved route on screen no longer leaves its status saying it is saved.
- Accessibility on touch screens: the language selector of Help and What's new no longer zooms the page, disabled buttons keep enough contrast, the point number and remove buttons answer across 44 px, and Navigate is announced by the name it shows.
- A fitted route (a new, opened or imported route, and Fit route) now stays clear of the map tools, the header and the route panel with its markers and weather icons whole, and is fitted again when the panel opens, closes or changes height, unless you have moved the map since.
- Navigation on a route that ends where it starts no longer says you have arrived as it begins: the first position counts from the start of the route.
- On iPhones with a notch or Dynamic Island, the route panel at full height stops below the header instead of covering the logo, language and Settings when the page is drawn under the status bar, as in a home-screen web app or an app's web view.
- On a phone or tablet whose browser can share files, Download GPX becomes Share GPX: it opens the share sheet with the file named after the route, so Firefox on iPhone no longer saves it under a random name without .gpx. Saved routes share their GPX the same way and Export backup becomes Share backup; cancelling does nothing, and if sharing fails the file downloads. Sharing sends only the file, so Save to Files no longer adds a text file with its name. Share GPX left More actions on these devices.
- On phones, the map opens on your location (when already allowed) or region above the route panel instead of under it, and the Daylight legend keeps Day, Twilight and Dark on one line on 320 px screens.
- On narrow phones, the top of Help and What's new fits the screen: the language shows as EN or PT, Back to map no longer runs off the edge and long addresses in the text wrap, so the page no longer scrolls sideways.
- After an update, the app no longer opens with plain text and no icons; opened again from the home screen, it switches to the new version by itself, without removing and adding the icon.
- Opened from an icon on the iPhone home screen, the map no longer shows faded behind the clock and battery: they sit on a white strip and the controls, dialogs, navigation, Help and What's new start below it; the buttons at the bottom sit right above the home indicator. Add the icon again to get it.
- On touch screens, tapping Download GPX before the route is ready no longer makes it look available.
- Screen readers announce each point's search results as a named group, and on phones the route panel no longer jumps down while the page loads.
- Weather icons no longer pile up when the map is zoomed out: icons that would cover each other show as one (the worst alert among them, otherwise a start, stop or destination, otherwise the worst weather) with a +N count of the others, bordered in red when they include alerts; tapping the count or zooming in shows them all.
- The wind badge on map weather markers shows the whole speed beside its unit, for example 99.9 km/h; longer speeds overlapped the unit.
- Weather samples are spaced evenly between route points, so a sample no longer lands a few hundred metres from a stop or the destination and repeats its card; a weather card keeps its date and time on one line, even on the narrowest phones (a range ending the next day shows +1), with the distance on the next line and the alert level as a tab on its top border.
- The weather note "Weather sampled at N of M stops" no longer appears when every route point has a card; it counted the samples between stops as stops.
- On phones, selecting a weather marker on the map no longer scrolls the whole planner up, hiding the top of the map under the address bar and leaving a blank band at the bottom.
- On phones, the arrival shows the time on one line, with the date below it when it is on another day, and Add stop, Reverse and Round trip stay on one row.
- On the narrowest phones, Set on map shows only its pin instead of a cut-off label.
- Zooming with one finger (tap, then touch again and drag) no longer makes the map disappear for a moment.
- On phones, the map credits button stays visible above the route panel; only the full-height panel hides it.
- The English map hint reads as a sentence, for example Set the start on the map.
- Weather card temperature and precipitation use the language's number format (24,1 °C in Portuguese), and the card shows conditions, temperature and rain on separate lines, with rain labeled (for example Rain 13% · 0.2 mm).
- A UV alert on a weather card shows on its UV line as a range up to the worst hour around the passage, for example UV 7–8 · Very high, instead of a separate warning next to a lower value.

## 2026-11-11

### Added

- Route planning with start, destination and stops from addresses, coordinates, a map click or long press, or your location, with place suggestions while typing and search with Enter.
- Route editing: move and reorder points, reverse the route, add a return trip, undo changes and lock the route against accidental edits. ([#57](https://github.com/t00ls-dev/nautavo/pull/57))
- Routing along real roads with OSRM and a Valhalla fallback, with a Prefer main roads option.
- A route summary with distance, time and arrival from your own average speed, kept on this device, in kilometers or miles. ([#60](https://github.com/t00ls-dev/nautavo/pull/60), [#67](https://github.com/t00ls-dev/nautavo/pull/67))
- An automatic departure at the next half hour, or a departure you choose. ([#78](https://github.com/t00ls-dev/nautavo/pull/78))
- An itinerary with turn directions, also for imported tracks and earlier saved routes, requested only when it is opened. ([#77](https://github.com/t00ls-dev/nautavo/pull/77), [#81](https://github.com/t00ls-dev/nautavo/pull/81))
- Weather along the route for the departure: conditions, wind relative to the route, UV index and risk alerts, on routes with any number of points. ([#68](https://github.com/t00ls-dev/nautavo/pull/68), [#76](https://github.com/t00ls-dev/nautavo/pull/76))
- An elevation profile with gain, loss and the climbs along the route. ([#72](https://github.com/t00ls-dev/nautavo/pull/72), [#79](https://github.com/t00ls-dev/nautavo/pull/79))
- Daylight along the route: sunrise, sunset and the distance travelled in the dark, also shown as a route coloring. ([#59](https://github.com/t00ls-dev/nautavo/pull/59), [#70](https://github.com/t00ls-dev/nautavo/pull/70))
- Travel the route: a cursor that plays along the track with distance and passage time. ([#69](https://github.com/t00ls-dev/nautavo/pull/69))
- Map layers: standard, topographic and satellite maps, with direction arrows, out-and-back lines and the halfway point on the route. ([#71](https://github.com/t00ls-dev/nautavo/pull/71))
- GPX, FIT and TCX import; editing a point of an imported track recalculates only the changed legs. ([#17](https://github.com/t00ls-dev/nautavo/pull/17), [#75](https://github.com/t00ls-dev/nautavo/pull/75))
- GPX 1.1 export with the complete track and named waypoints.
- Short share links; a link that suggests other routing or search servers opens with the default servers until you choose to use them. ([#10](https://github.com/t00ls-dev/nautavo/pull/10), [#13](https://github.com/t00ls-dev/nautavo/pull/13))
- Named routes saved in this browser, with backup export and import.
- A side panel on wide screens and a bottom sheet on phones, with one-finger zoom on touch screens. ([#82](https://github.com/t00ls-dev/nautavo/pull/82), [#63](https://github.com/t00ls-dev/nautavo/pull/63))
- English and Portuguese interface, a help page and a What's new page. ([#83](https://github.com/t00ls-dev/nautavo/issues/83))
