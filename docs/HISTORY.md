# History of the app's structure

What the code no longer says of how it came to be. Nothing here is a rule or describes the site as it is: that is in [Architecture](ARCHITECTURE.md).

## The name

The project was called route-gpx (on GitHub Pages at `route-gpx.t00ls.dev`, retired without a redirect) until 2026-11; the repository is now `t00ls-dev/nautavo` and GitHub redirects the old address. The identifiers stored in browsers and backups (the IndexedDB database, the backup format, the storage key, the lock and the cache prefix) were renamed then without migration, while the app had no users: saved data and backups under the former names do not carry over.

## Before React and Astro

Until 2026-12-25 (last commit `05eea17`) the app was one page of HTML written by hand, `plan.html`, wired by modules of plain TypeScript (`src/main.ts` and the `*-ui.ts` ones beside it), and every other page an `.html` file at the root, all built by Vite. `git show 05eea17:<file>` reads any of them.

The app of today, its areas in React and its pages in Astro, was written beside that one, in a folder of its own, over the same modules of rules and calculations, and tested against it: the same browser specs ran on both, and what a person keeps (links, saved routes, favorites, choices, backups, the account's sync, the entries of an open tab) was opened by each after the other. It replaced the first in `bfc0571` ([#540](https://github.com/t00ls-dev/nautavo/pull/540)), published on 2026-12-25 without a change of any address, stored format or service.

The next change took the first app out and gave the repository the structure it has now. Where what it had went:

| Until then                                                     | Now                                                                                                              |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `src/main.ts`                                                  | `src/session/planner-session.ts` (the route, its calculation and its undo steps), `src/app/main.tsx` (the start) |
| `src/map-view.ts`, `src/map-controls.ts`                       | `src/map/maplibre-port.ts`, `src/app/plan/MapTools.tsx`, `src/map-corner.ts`                                     |
| `src/library-ui.ts`, `src/account-ui.ts`                       | `src/app/SavedArea.tsx`, `src/app/account/` and the stores of `src/session/`                                     |
| `src/weather-ui.ts`, `src/activity-ui.ts`                      | `src/session/weather-session.ts`, `src/session/activity-store.ts` and their sections in `src/app/plan/`          |
| `src/area-history.ts`, `src/app-areas.ts`                      | `src/app/address.ts`, `src/app/App.tsx`, `src/app/use-area-focus.ts`, `src/screen-keyboard.ts`                   |
| `plan.html`                                                    | the components of `src/app/`, the dialogs of `src/app/dialogs/` and `src/layouts/AppLayout.astro`                |
| `help.html`, `changelog.html` and the other pages, `404.html`  | `src/articles/`, `src/pages/` and `src/layouts/TextLayout.astro`                                                 |
| `vite.config.ts`                                               | `astro.config.ts` and `config/`                                                                                  |
| `npm run test:react`, the browser specs on the published build | `npm run test:browser`                                                                                           |

## What changed for a person

Two differences were decided on purpose. A track is compared with the roads only by Calculate route, no longer by the import itself, so what was recorded opens as it was recorded. And each area beside Plan has a first HTML of its own, so a page opened on Saved, Settings or My account shows that area at once.
