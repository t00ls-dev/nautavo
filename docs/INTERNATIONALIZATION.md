# Internationalization

How Nautavo has more than one language: where each decision lives, every point that depends on the language and how to add one. The texts themselves follow [Interface](INTERFACE.md) and [Brand](BRAND.md).

## Languages

| Code    | Language            | State                                  |
| ------- | ------------------- | -------------------------------------- |
| `en-US` | English (US)        | Shipped, the source and default        |
| `pt-BR` | Portuguese (Brazil) | Shipped                                |
| `es`    | Spanish (neutral)   | Shipped                                |
| `fr-FR` | French              | Shipped                                |
| `de-DE` | German              | Planned, not in the code until written |
| `it-IT` | Italian             | Planned, not in the code until written |
| `nl-NL` | Dutch               | Planned, not in the code until written |
| `ja-JP` | Japanese            | Planned, not in the code until written |

`src/languages.ts` is the registry and the only place that lists languages. It imports nothing, so the app, the Worker, the build and the scripts share it. A language enters it only whole: never a partial translation, nor a code that nobody can choose yet.

## Rules

- One code everywhere: `?lang=`, `lang`, `hreflang`, the stored choice, `Intl`, the names of files and folders, and the analytics. Never compare a language with a literal to choose a text: use a `Record` by `Language` (or by `TranslatedLanguage`, all but English), so a new language fails the type check until every text exists.
- **Address.** English is the bare address, the international default (`x-default`); any other is `?lang=<code>`, exact. There are no aliases: `?lang=pt` and `?lang=en`, from before the variants, name no language, and the page opens as if they were not there, with its route, its section and the other parameters intact. `withLanguage` changes the language of a query and nothing else in it. English is named in the address (`?lang=en-US`) wherever this device would open the bare one in another language, in the app's areas and in the pages of text (`pageQuery`): with no route, nothing else keeps it through a reload. The other parameters go along in the links from every page of the site to the next (`otherParameters`), also those pressed before React, but for `section`, which is only for the visit; the analytics cut them all (`cleanUrl`).
- **Which language a page opens in.** The address, in the app then the route link's own, then the choice in Settings, then the device's list (`detectLanguage`: for each of its languages in order, the exact variant, then another of the same language, as `pt-BR` for `pt-PT`), then English. A route link opened by its hash alone, in a page already open, shows in its own language, which the address then names. Where the words of the language do not come as the page opens, it shows in English and the address still names the one wanted, so a reload asks for them again.
- **Route links.** `State.language` keeps the short codes `en` and `pt` for good, so links open in every version, old and new (`shortCode`, `ofShortCode`). No new language joins them: `validateState` of an earlier version would refuse the link. Such a route is shared by its `?lang=`.
- **Stored choice.** The key `language` holds the code. `en` and `pt` of earlier versions are read and written again as `en-US` and `pt-BR` (`storedLanguage`). A version from before the variants does not know the new codes: after a rollback, the device decides until the person chooses again.
- **Parts of a page** keep their addresses (`#help-pt`, `#import-en`), with the language alone (`partId`, `partOf`). Two variants of one language would need another form.
- **Units never follow the language.** They come from the time zone, then the browser's region ([Contracts](CONTRACTS.md)). The language decides only how a number or a date is written.

## Words and files

- Spanish is neutral, for every country: it says "tú", and prefers the word most of them share (the glossary at the top of `src/translations/es/app.ts`). `es-MX`, `es-419` and `es-ES` on a device all open it.
- French is the one of France, for every country: it says "vous", and a no-break space goes before `:`, `;`, `?` and `!` (`\u00a0` in the code, `&nbsp;` in the pages), but not in the titles `Nautavo: <subject>`. Its glossary is at the top of `src/translations/fr-FR/app.ts`. `fr-CA`, `fr-BE` and `fr-CH` on a device open it. The pages write a percentage with a no-break space (`8 %`); the app writes `8%`, as in every language.
- `src/translations/<code>/app.ts` has the app's dictionary, by its English source: the exact texts, the patterns for texts with values, and the titles and descriptions of all pages. `home.ts` beside it has the home page's own, apart because the same English there may have another translation.
- `src/dictionary.ts` is `translate`, `src/language.ts` the page's language, and `src/i18n.ts` what the code imports: with every dictionary for the build, the development server and the unit tests, and with none in the site's files (`wordsApart` in `config/app-files.ts`).
- The app loads one dictionary at a time (`src/app/words.ts`), each a file of its own (`app-i18n-<code>`), as it does the drawn first screen (`app-words-<code>`). An English page needs none. `KEPT_AHEAD` lists those brought after the first screen of every visit, so they can be chosen without a connection: Portuguese alone. A new language stays out of it unless the maintainer decides otherwise: it comes when it is the page's or is chosen, and choosing it for the first time needs a connection.
- Text pages and the home page are whole in the HTML of each language, its title, description, canonical, sharing metadata, JSON-LD and links to the other pages included, and load no dictionary. Astro makes each one once per language: English at its own file, any other in `languages/<code>` (`src/pages/languages/`), from the same page, layout and `src/articles/<page>/<code>.astro`.
  - The Worker gives the file of the language the address names, exact, at the page's own address (`src/language-pages.ts`, `pageAnswer` in `src/worker.ts`), as the static file it is, with its headers and ETag. The bare address is the English file. The folder is no address (404). Nothing else decides: not `Accept-Language`, a cookie or the device, so an address always has the same HTML.
  - The bare address on a device that reads another language: `src/text-first.ts`, in the head, asks at once for the same page in that language and hides the English text meanwhile (`html[data-text]`); `src/page-text.ts` puts its text and its head in the place of those of the page. The address of a page of text then names the language; the home page keeps its bare one. If it cannot load, takes more than 15 seconds or comes from a version of the site without that language or with other parts, the page shows in English; if the page's own script cannot load, the English text shows once everything else has. An address that names its language asks for nothing.
  - Without JavaScript a page is in the language of its address, and its links keep it. The earlier address of an article in another language (`#help-pt`, on the bare page) shows a line in that language with the way to its page (`src/components/TextPlace.astro`); that of a part of it (`#import-pt`) shows the English page from its top.
  - In the app, Help, What's new, the privacy page and the terms are read from the same pages (`src/app-pages.ts`), by an address that always names the language (`?lang=en-US` too): the one in use first, then English and `KEPT_AHEAD`, so changing to those needs no connection. A version of the site without that language, after a rollback, gives its English.
  - A tab opened before these files (2027-01) reads `./help` without a language and looks in it for the text in its own. The Worker tells it by `Sec-Fetch-Dest: empty` on a bare address and gives the file with every text (`languages/all`), which nothing else loads. Only its English shows, as the browser may keep that file for the bare address and open it on Back. It can go once no such tab can be left.
  - The app's own page (`/plan` and its areas) has one HTML for every language, in English, which a script changes before it shows: it needs JavaScript anyway, and as a static file it does not depend on the Worker's daily requests ([Services](SERVICES.md#the-worker-and-its-proxies)).

## What depends on the language

| Point                      | Where                                                                                                                                                                                                                                   |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Interface                  | `src/translations/<code>/app.ts`, through `t` and `translateDocument`; the first HTML of each area, `config/pages.ts` and `src/app/first.ts`                                                                                            |
| Choice                     | Settings lists the registry (`src/app/SettingsArea.tsx`); nowhere else ([Interface](INTERFACE.md))                                                                                                                                      |
| Numbers, dates, durations  | `locale()` to `Intl` and `toLocaleString`; `src/units.ts` formats                                                                                                                                                                       |
| Voice                      | The phrases of `src/navigation-voice.ts` through `t`; `speechSynthesis` gets the code as its language and chooses the voice                                                                                                             |
| Maneuvers                  | Made from the router's data and translated here (`src/maneuvers.ts`); Valhalla is always asked in `en-US`                                                                                                                               |
| Search                     | Asked with a fixed `accept-language` (`en`), so the caches and results serve every language; the kinds of place are translated here. Street words in `src/places.ts` are data about addresses                                           |
| Map                        | Place names as OpenStreetMap has them; the map's own controls through `t` (`src/map/maplibre-port.ts`)                                                                                                                                  |
| Emails and account         | `src/account-email.ts` has its texts by language and follows `Accept-Language` through `detectLanguage`; errors come as codes and are written by the app                                                                                |
| Turnstile                  | `WIDGET_LANGUAGES` in `src/turnstile.ts`                                                                                                                                                                                                |
| Public pages               | `src/articles/<page>/<code>.astro`, their questions in `faq.ts`, the line at an earlier address in `src/components/TextPlace.astro`, the page not found in `src/not-found-words.ts`, the home page in `src/translations/<code>/home.ts` |
| Titles and descriptions    | English in `src/seo.ts`, the others in `src/translations/<code>/app.ts`; `og:locale` from the registry                                                                                                                                  |
| Canonical and `hreflang`   | `src/seo.ts` and `src/components/Head.astro`, from the registry                                                                                                                                                                         |
| Sitemap                    | `public/sitemap.xml` has each page once; the build writes an entry per language with its alternates (`src/sitemap.ts`)                                                                                                                  |
| JSON-LD                    | `src/components/schema.ts`, an Article and its questions per language                                                                                                                                                                   |
| `llms.txt`, manifest       | `public/llms.txt` lists each address by hand; the manifest is in English                                                                                                                                                                |
| Pictures of the home page  | `src/home/img/<picture>-<code>`; the social card has no language                                                                                                                                                                        |
| Analytics                  | `language_changed` and the `?lang=` of an address have the code; until the variants they had `en` and `pt`                                                                                                                              |
| Printed route, share image | Through `t` and `locale()`                                                                                                                                                                                                              |

What does not: GPX, TCX and FIT files, backups, units, saved names, and the comparisons of names in the library (`toLocaleLowerCase('en')`).

## Adding a language

Each language is one pull request of its own, whole and reviewed by someone who reads it:

1. Write `src/translations/<code>/app.ts` and `home.ts`, the articles (`src/articles/*/<code>.astro` and each `faq.ts`), the email, the texts of the page not found and the home page's pictures.
2. Add the code to `LANGUAGES`. The type check in `npm run build` then names each `Record` still without it; the pages' own code (`.astro`) is not type checked, so the build itself stops at a missing article or the home page's words (`src/pages/index.astro`). Keep texts by language in `.ts` files for that reason.
3. Add its addresses to `public/llms.txt`, and update what names the languages: the README, the help, `docs/INTERFACE.md` and the table above.
4. Add it to the language lists of the tests (`tests/i18n.test.ts` checks the coverage of the dictionary, `tests/fit.spec.ts` goes over every screen for words cut or left in English) and check every screen at the widths of [Interface](INTERFACE.md): German, French and Dutch are longer than English. Japanese also needs a look at line breaks, fonts, the length of the texts and the search's typing with an input method editor.
5. Run `npm run lighthouse`, which reads the new pages from the sitemap, and compare `npm run measure` with `main`.
