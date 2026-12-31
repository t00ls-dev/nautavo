# Agent rules: Interface, text, assets and SEO

Part of the instructions for coding agents. [`AGENTS.md`](../AGENTS.md) holds the rules that always apply and says when to read this document; what this document says is as binding as `AGENTS.md` itself when a task touches its subject.

## Interface, text and assets

Do not add project UI screenshots to the repository or the README. Use the project logo for presentation; existing icon and social metadata brand assets are allowed. Keep local acceptance captures in an ignored `*.local/` directory.

Write the name as Nautavo and follow the writing rules in `docs/BRAND.md` (Name and writing) in everything the project ships or keeps, code comments, commits and pull requests included: no em dash, straight quotes, page titles as `Nautavo: <subject>`, and none of the filler or hype that marks generated text; `tests/writing.test.ts` checks the dash, the quotes and the name. Never use emoji characters as authored interface icons or decoration. Use the shared inline SVG system in `src/icons.ts`, with a 24-unit viewBox, 2-unit strokes, rounded ends and `currentColor`. Apply it to weather cards/markers, alerts and controls. Decorative SVGs must be hidden from assistive technology; retain meaningful text and accessible names. Preserve user-provided route names and required copyright attribution as text.

Check every interface change at its extremes before it is called done or offered for approval: the narrowest supported phone width (320 px) through 360, 390 and 430 px phones to wide desktop, both languages, the longest realistic values (time ranges across midnight, long place and route names, imperial units, alerts) and fonts wider than the local one (CI renders with DejaVu Sans). Text that wraps where it should stay on one line, overflows, overlaps or is clipped at any of them is a failure: adjust the layout until it passes, then keep the case in a browser test that measures it.

Use at least 16px text in editable touch controls to avoid iOS focus zoom. On phones only the maps zoom (#131): `touch-action: manipulation` on every page removes double-tap page zoom, and the planner page (`body.planner`) also blocks pinch zoom of the page, since everything fits from 320 px; Help and What's new keep pinch zoom. Never lock the viewport (`user-scalable=no` or `maximum-scale`), so browser text size and forced-zoom accessibility settings keep working. Keep the compact mobile layout, keyboard-accessible controls and high-contrast light theme, including when the OS prefers dark mode. Use the separate help page for detailed usage instructions; it is for site users only, so keep development, build, test and deployment information in the README and repository documentation.

Keep each translation beside its English source key in `src/translations/<code>/` ([Internationalization](INTERNATIONALIZATION.md)); check both language directions. Keep redistributed dependency notices in `public/THIRD_PARTY_NOTICES.txt` and link them from the README and help; when a redistributed dependency's version or license changes, update its entry in the same change (what the test checks and what is read by hand is in [Third-party notices](#third-party-notices)). Adding or changing an external service requires updating the README, help, privacy disclosures and required source/license credits.

When changing English UI text, update its exact key or dynamic pattern in `src/translations/pt-BR/app.ts` (and `home.ts`) and verify switching back and forth. Translation caches original DOM text and selected attributes (`placeholder`, `aria-label`, `title`); an attribute the code sets later to another value becomes its new source instead of turning back into the old one; do not replace this mechanism casually. Update the README and help instructions when user-visible behavior changes, and add the change to `CHANGELOG.md` under the date of the merge, newest first, in the matching Keep a Changelog section; internal changes get no entry. What's new and the help take only what [What the public site says](#what-the-public-site-says) asks for.

The language is chosen in Settings and nowhere else (2026-12, the maintainer's decision): no page, header, menu or text offers another control or link for it, with JavaScript or without, the page not found included. A page opens in the language of its address (`?lang=pt-BR`, the exact code), else the one chosen in Settings, else the device's. `tests/languages.spec.ts` and `tests/languages.test.ts` look every screen and every built page over for such a control.

What's new (`/changelog`) has only the newest month with an entry of its own; each month before it has a page of its own (`/changelog-2026-11`), which stays at that address. The first entry of a new month in What's new moves the month before out, in the same change (`tests/changelog.test.ts` and `tests/seo.test.ts` fail until it is done, by the dates of the entries, never by today's):

1. Move its `<section data-release>` blocks, as they are, from `src/articles/changelog/` to `src/articles/changelog-<year>-<month>/`, in both languages, with the title and the line of the months already there. In Portuguese, a link to Help or to What's new names that text (`./changelog#changelog-pt`), so its reader without JavaScript stays in Portuguese (`tests/help.test.ts`).
2. Add its page (`src/pages/`), its name in `src/help.ts`, its English texts and path in `src/seo.ts`, the Portuguese ones in `src/translations/pt-BR/app.ts`, its entry in `public/sitemap.xml`, its lines in `public/llms.txt` and its rule in `public/_headers`.
3. Put it first in `MONTHS` (`src/articles/changelog/months.ts`), and in `separatePages` (`tests/app-helpers.ts`) and `pages` (`tests/seo.test.ts`).

### What the public site says

The maintainer's criteria (2026-12) for every page the site serves, now and in later changes. `tests/public-text.test.ts`, `tests/changelog.test.ts` and `tests/help.test.ts` check what a test can tell; the choice of what matters is made by a person, in review.

**Help** answers how to do something, for who is planning a route:

- Each section says what the part is for, how to use it and what to be careful with, in a few short paragraphs, or a list when the reader picks one of several actions. One paragraph, one subject.
- What the screen already shows by itself stays out, as do layout, colors with no meaning, icon styles, request counts, caches, thresholds, formulas and fallbacks. Those are in `docs/` for who works on the code.
- A limit is there when it changes what a person does: a file of up to 10 MB, a forecast of up to 16 days, a dirt road that may show as Paved.
- It keeps the warnings about safety and about estimates, what each service receives and when, the links the privacy page promises, and the credits and licenses.
- The address of a section stays when its title changes (`open-source` still opens Credits and licenses), and both languages have the same sections, paragraphs, lists and links.

**What's new** tells who uses the site what is worth knowing, not everything that changed:

- In: a new feature, or an improvement that significantly changes how something is done or what can be done.
- Out: fixes, small visual adjustments, changed words, maintenance, dependencies, performance nobody would notice, and technical detail. They stay in `CHANGELOG.md`, which is complete and is never cut to match.
- In as well: what the terms of use and the privacy page promise to announce there, which are changes to those pages and the end of the account service.
- An entry says what the person can do now, in one to three short sentences (320 characters at most), with no internals. Changes of one feature on one day are one entry, and one replaced soon after leaves the page.
- A day with nothing to tell has no section. Every date is one of `CHANGELOG.md`, and both languages have the same dates, kinds and entries.

**Nautavo's own code** is not a subject of the public site: no page, footer, metadata, structured data, sharing image, manifest or `llms.txt` links to Nautavo's repository or presents Nautavo as open source. The repository, its README and its license are not affected. The credits, attributions and licenses of others are required and stay whole: the help's Credits and licenses, the map credits and `THIRD_PARTY_NOTICES.txt`, links to their repositories included.

**Price and account** are not selling points: no page, metadata, structured data, sharing image, manifest or `llms.txt`, nor the README's introduction, promises that Nautavo is free, needs no account or has an optional one. In their place goes something Nautavo does, such as route weather, elevation profiles, road surface or GPX export. What the account does, who it is for and what is kept only after signing in stay stated as facts in the help, the terms and the privacy page. The limits of the services' own free plans may be named where they explain what the app does.

### Main navigation and areas

- Wide screens have a rail on the left: the four areas, with Help and What's new at its foot. Phones have a bottom bar with Plan, Saved, My account (only in builds with accounts) and More (Settings, Help, What's new); from 600 px the bar has Settings too. No place shows twice. Held sideways the bar is compact, with 44 px targets.
- The bar hides only while an on-screen keyboard is open (`keyboard-open`, from the visual viewport), never for focus alone. The first tap after a keyboard that left its field focused is finished on release, only when it is a tap. With the keyboard open, a tap beside the field, or a drag of what cannot scroll, puts it down without preventing any touch (#511, `src/screen-keyboard.ts`). `#app` is the browser's fixed area, as the bar is.
- Every point of the bar answers to a control for a screen reader, without enlarging what a tap presses.
- Plan stays laid out under the other areas, inert, so route, view and scroll stay and nothing is routed again. Every map control is inside one `fieldset` (`MapControls`) that disables them all: a new one belongs in it, and a tool's own state is styled with `[disabled]`.
- Focus returns to where it was in each area, except to a field, then to the area's title; an area shown as the page opens takes none. Rings show only when the keyboard was used last (`focusQuietly`, `src/focus-ring.ts`).
- An area shows its title at once; what loads holds its place (`.skeleton`), drawn after 250 ms. A modal menu (More) makes the page inert and closes on any outside press.

### Panel and map

- The panel is a side panel on wide screens and a bottom sheet on phones (closed, half, full; toggled or dragged); in phone landscape it is a panel at the left. Order: summary, Trip options, route tabs, points. Opening an analysis tab is the explicit choice that loads its data.
- Actions: Save route, Export (one route file in the last format, then Copy link, Route image and Print route) and Import last. Simulate and Navigate never show words alone (`fitRouteActions`).
- Map tools are three groups (Use my location and Layers; Undo and Redo; Full screen, Fit route and Lock editing), folded into More map tools where they do not fit; the compass shows only on a turned map, which never tilts. A popup pans the map only as much as needed to be clear of the interface.
- Marks never hide each other: close points share a pin, forecasts take a clear side or are counted, labels go where there is room, and crossings together are one mark.

### Plan and the search of a point

The maintainer's drawings of 2026-12-28 are the reference; `tests/plan-search.spec.ts` measures them.

- Start and destination are rows of one box (`.point-box`), 55 px each, with a line between; with two points, Reverse is on that line, and with more it is a tile below, never both, while each row has its grip and its x. The empty Plan has the ways to start below the box and no favorites (those are in the search): Choose on map and Import a file, two rows alike in one box drawn as that of the points, with a line between them. Choose on map ends with the chevron; Import a file has none, there or in the collapsed phone sheet, as it opens the device's files. That sheet keeps its prompt and a compact Import a file row with the same outline and icon.
- The header, its brand, the map tools and the main bar are not part of this design: they stay as the rest of the app draws them.
- A point's row and its search are one listbox. On phones the field's row takes the whole screen with the same field, so the keyboard stays; Back and Escape close it and no history step is added. A finger chooses only by a tap that stayed in place on a list at rest. Enter commits valid coordinates; on wide screens the list opens under the row and covers nothing.
- The search is a list of rows: an icon, a name in bold, a second line, a line below. My location and Choose on map come first, then Favorites; once something is typed, the matching favorites, the places found, Choose on map with its second line, and Search in another region in a border of its own. A choice that goes on elsewhere ends with the chevron. Each row is pressed, and marked, over the whole width of the list, its words and line keeping the edge of 16 px; it is marked under a pointer that hovers or a finger that presses, never left marked after a touch.
- A place without the number asked for, or with it in another street, even one of a similar name, has "Number not found" under it, in the warning color, in its accessible name too. It shows its own street and number, in the list and as the point's name, never the ones typed.
- Leaving the search ends it: Plan says of its points what it said before, and no late answer opens anything. On a computer, the places Enter asked for still show when the field was left before they came.
- The rows wrap with a larger text rather than cut a word; only the address below a place's name may end in an ellipsis. Under 360 px wide the empty field asks for "Address or place", which fits.
- Waiting, nothing found, a failure, a limit and no connection are said in a line above the rows, heard once; "Choose a place." is only heard.

### Third-party notices

`tests/third-party-notices.test.ts` builds the browser and Worker bundles with `scripts/bundled-packages.mjs` and compares `public/THIRD_PARTY_NOTICES.txt` with them. A pass is not proof that the notices are complete.

What it proves:

- Each npm package with code in a bundle, and each one the browser packages' source maps name inside them, has an entry with its version, source and license text as installed.
- The copyright lines found in the bundled files' comments are in the notices.
- The comments that say code came from elsewhere are the known ones (`DECLARED_ORIGINS`), and the fragments traced below are only in the files listed (`FRAGMENTS`). A new one fails until it is read. A package that `maplibre-gl` carries inside may have lost its comments when it was built, as `@maplibre/mlt` has since 1.5, so they are read from that package's own source map too, when it has one. PostHog's map names its own packages only by folder, so comments they lost that way are not looked for.

What is read by hand:

- Which version of a package another one carries inside. The notices name the installed one, and the carried one may be a little older: for example, `maplibre-gl` 6.23.1 holds `@maplibre/mlt` 1.6.0, with 1.6.1 installed and the same license.
- Whether the notice under a "Contains code from" line is the right one. The test sees only the name, so trace the origin and take the license of the revision copied, not of the origin's current version.
- What the browser packages without a source map carry (`READ_BY_HAND`), at each new version.
- The Worker's packages. None of them has a source map, so the test knows their names and their comments, not what they carry inside. Their comments were searched; their code was not read in full.
- Code copied with no comment, or with one worded in a way the search does not know. Nothing detects it. The sources that `maplibre-gl` and `posthog-js` leave out of their source maps are not searched either.

Fragments traced on 2026-12-19:

| Origin                     | In the bundles                                                                                                             | Origin's revision and license                                                                                                                                  | Notice                                                       |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Wreck, `parseCacheControl` | Code, in the main `maplibre-gl` chunk                                                                                      | Entered Mapbox GL JS in `67fc7df` (2017-01-24), when Wreck was at `e37802b`: BSD-3-Clause. The revision copied is not recorded                                 | In the MapLibre entry                                        |
| cheap-ruler, `CheapRuler`  | Code, in the main `maplibre-gl` chunk and the map's worker: the distances of the `distance` expression                     | Entered the style spec in `1a9a08b` (2024-05-04), when the origin was at `c34d08b`: ISC. The revision copied is not recorded. Traced on 2026-12-29             | In the `@maplibre/maplibre-gl-style-spec` entry              |
| JavaFastPFOR               | Code, in the main `maplibre-gl` chunk and the map's worker: `IntWrapper`, the delta decoding and a FastPFOR codec          | Apache 2.0, the same text since 2013, with no NOTICE file. The revision copied is not recorded, and the codec names no origin although it follows the Java one | In the `@maplibre/mlt` entry, for the two parts that name it |
| Bazel, `VarInt`            | Code, in the main `maplibre-gl` chunk and the map's worker: the 64-bit varint decoding                                     | Apache 2.0, from the header of the file `@maplibre/mlt` names as its source. The revision used is not recorded                                                 | In the `@maplibre/mlt` entry                                 |
| Valibot, `isLuhnAlgo`      | Not there: only a comment in Zod's source                                                                                  | Not needed while the code is left out                                                                                                                          | None                                                         |
| node-buffer-more-ints      | Code (`readFixed64`), in the main `maplibre-gl` chunk, the map's worker and the `maplibre-contour` chunk                   | Entered pbf in `4dc069c` (2014-12-25), when the origin was at `67af1fd`: MIT                                                                                   | In the pbf and `maplibre-contour` entries                    |
| feross/buffer              | Code, UTF-8 writing in the map's worker and the `maplibre-contour` chunk, and reading also in the main `maplibre-gl` chunk | Entered pbf in `0e221d5` (2014-12-24), when the origin was at `580e303`, and again in `bb62ad4` (2016-08-25): MIT, the same text in both                       | In the pbf, `maplibre-contour` and `@maplibre/mlt` entries   |

Still open, declared in comments and not traced: cookie-es in `better-call`, poly1305-donna in `@noble/ciphers` (named as public domain), two Stack Overflow answers in Zod, and delaunator in `earcut` (in `refine`, which MapLibre does not import).

### Repository language and README scope

All repository documentation, templates, code comments, commit messages, pull request titles and bodies, and GitHub repository text must be in English only. Portuguese is supported only in the website interface, including `src/translations/`, help and localized metadata. Preserve tests and acceptance scripts that exercise Portuguese UI text, language options that describe the website interface, and user-provided names and required attribution.

Maintain a single, short English `README.md`: what Nautavo is, its main features, the link to the app, the essential limits and privacy, development, links to the documents, and the complete credits and licenses. Detail belongs in the help or in the document of its subject. Keep public introductions neutral.

When editing the README, check local links, documented paths, commands and npm script names against the repository, and run `npm run format:check`.

For public-description changes, review the title and description of the app, the help, What's new, the comparison pages and the guides (`src/seo.ts`), their Open Graph and Twitter tags (`src/components/Head.astro`), JSON-LD (`src/components/schema.ts`), manifest, social card, README openings and related tests. Keep initial HTML and runtime metadata consistent.

Check whether SEO needs an update without being asked. Do it for every change that adds, removes or renames a main feature, external service, supported file format or public page, or that changes what the help or What's new page covers. Read the current metadata against the shipped behavior. That means the title and description, canonical URL, Open Graph and Twitter tags and JSON-LD of the app, the help, What's new, the comparison pages and the guides (an Article and the visible FAQ in each language, which `tests/seo.test.ts` compares), the English texts in `src/seo.ts` and the Portuguese in `src/translations/pt-BR/app.ts`, `public/manifest.webmanifest`, `public/sitemap.xml`, `public/robots.txt`, `public/llms.txt` (the pages listed for AI crawlers) and the social card. The app (at `/plan`, which is also the canonical of `/saved`, `/account` and `/settings`, areas of the same page that are not in the sitemap), help, What's new and its earlier months, the comparison pages and the guides each have one canonical URL per language (English at the bare path, also `x-default`, and Portuguese with `?lang=pt-BR`), set at runtime by `src/seo.ts` and declared as `hreflang` alternates in their HTML and the sitemap; their raw HTML has no canonical, so the English URL is never canonical for the Portuguese page. In the app, `?lang=` wins over the language in a route link and the device preference, and the address keeps it in sync with the chosen language (`?lang=pt-BR`, or none for English unless the device would open the bare address in another language) without touching the route hash; it is not route state and never enters the `#v2=` format. The sitemap is part of SEO: `public/sitemap.xml` has each page once and the build lists every canonical URL with the same alternates (`src/sitemap.ts`), and a page's `<lastmod>` moves to the date of the change whenever that page's visible content changes (a What's new entry, help text, app features or metadata), so a change that edits those pages updates the sitemap too. Update them in the same change when they are no longer accurate: they must not name removed features or omit a main one that a description lists alongside its peers. Descriptions name only shipped features, stay neutral about transport mode and languages, stay concise (titles about 60 characters, descriptions about 160) and match between the initial HTML and `src/seo.ts` in both languages. A new or removed public page also needs its page in `src/pages/`, sitemap entry, canonical and social URLs, a `src/seo.ts` entry and coverage in `tests/seo.test.ts` (its `pages` list must match the pages built and the sitemap, which a test enforces) and `metadata.spec.ts`; the sitemap entry is also what adds the page to the Lighthouse audit, so run `npm run lighthouse` against the preview and meet the script's minimums before calling the page done. Minor fixes and internal changes usually need no SEO update; say in the report or PR whether SEO was checked and why it did or did not change.

Keep the GitHub repository About section (description, website and topics) current without being asked: after a change that adds, removes or renames a main feature, service or file format reaches `main`, review it and update it with `gh repo edit`. The description starts with the README tagline, stays neutral about transport mode and languages, and names only shipped features; the website is `https://nautavo.com/`; topics name real technologies, services and formats used by the project.

Edit the SVG brand sources in `src/brand/`, then run `node scripts/generate-brand.mjs` to regenerate PNGs (requires Playwright Chromium). Reference brand files by their `/src/brand/` path in pages and the manifest, never from `public/`: the build gives them hashed URLs, so a redrawn icon reaches browsers and new home-screen icons instead of a cached copy. Review the diff: the script also regenerates icons. Do not hand-edit generated images or `dist/`.
