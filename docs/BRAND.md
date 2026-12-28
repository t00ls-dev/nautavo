# Nautavo identity

Do not version project UI screenshots or embed them in the README. Use the project logo; keep local verification captures in an ignored `*.local/` folder.

The mark is a compass whose needle is a route: a curve from an orange start point to an arrow pointing north, inside a ring with north, east, south and west ticks. At 32 px and below a simplified mark drops the east, south and west ticks and thickens the strokes, so it stays legible. The wordmark is **nautavo** in lowercase, drawn from Sora SemiBold (SIL Open Font License 1.1) as outlined paths, so no font file is loaded; it is the one piece of text shown as an image, and the brand link carries its accessible name. Keep the interface light and compact.

| Brand color | Use                                         | Color     |
| ----------- | ------------------------------------------- | --------- |
| Sea green   | Icon background, primary interface color    | `#0f7a6b` |
| Navy        | Wordmark                                    | `#102a43` |
| Signal      | The start point of the mark, never for text | `#e8603c` |

The project was called route-gpx until 2026-11; identifiers stored in browsers and backups took the new name later that month, without migration (see `docs/ARCHITECTURE.md`).

| Role                    | Token                    | Color     |
| ----------------------- | ------------------------ | --------- |
| Primary / route mark    | `--color-primary`        | `#0f7a6b` |
| Primary, hover and text | `--color-primary-strong` | `#0b5e52` |
| Main text               | `--color-text`           | `#1b2934` |
| Secondary text          | `--color-text-muted`     | `#52616d` |
| Background              | `--color-surface`        | `#ffffff` |
| Subtle background       | `--color-subtle`         | `#f5f7f8` |
| Soft background         | `--color-soft`           | `#e7f3f1` |
| Dividers                | `--color-border`         | `#cbd4dc` |
| Control borders         | `--color-border-strong`  | `#8795a1` |
| Focus ring              | `--color-focus`          | `#0b72c6` |
| Errors                  | `--color-danger`         | `#a3262b` |
| Warnings                | `--color-warning`        | `#74420b` |
| Caution, a meter's fill | `--color-caution`        | `#b45309` |

Snackbars (`src/snackbar.ts`), one notice at a time in a compact bar fixed at the top of the screen, 8px below the safe area, 8px from the sides on phones and, from 760px wide, centered and 344px to 560px wide, over the screen or its open dialog: 14px words that say what happened (such as Link copied or Backup not saved) and a discreet × (Dismiss notification), its only action and the only part that takes a tap. Every kind (success, information, attention, error) looks the same, with no icon or color of its own: `--color-text` behind `--color-surface` words, the × in the same color. Nothing under it moves, scrolls or changes size; it may cover what is at the top of the screen (such as an area's title) for the 8 seconds it shows, or until its ×. An outcome the screen itself shows, such as a saved route opened or a favorite changed, shows no bar: its words go to screen readers alone (`say`), once, and a bar already showing stays.

Where an action says how it went, and how (#501):

- The screen shows it beyond doubt: words for screen readers alone.
- It has no visible effect (a copy, a download, a route saved): a snackbar.
- A problem that lasts, a result with details, or one that Undo takes back: a line beside what it concerns, which stays in view while it has an Undo or an error.
- Success is said only once it is confirmed: a download says it started, and a result nobody knows says so.
- Saved on this device and synced to the account are two facts, never one message.
- A dialog closes before its result is said, and the words wait until the page can be heard again.
- The live region is on the page, rendered, before its words come. The seconds of a wait are said as it starts and only shown from then on (`aria-busy`).
- What nobody asked for, such as a part loaded ahead, fails without a word.
- A line goes by its time, which for an Undo stops while the page is hidden (`src/shown-time.ts`), or for a newer one of its own subject; a problem of a list waits for the Undo showing in it.

The tokens are defined once at the top of `src/style.css` for a single light, high-contrast theme. Rules refer to a role by its `--color-*` token, never by another name or by the literal value; a literal that happens to match a token stays only where the role differs (white borders and text on colored marks, the white status strip, map graphics such as the elevation cursor and location accuracy, climb marks). Text uses the system font stack (no web font is loaded): 15px on wide screens and 16px on phones, with at least 13px for secondary text and 16px in editable fields on touch screens. Controls are at least 44px tall, with 8px and 12px corner radii.

The planner is a 400px side panel next to the map on wide screens and a bottom sheet over the map on phones (closed, half or full height). On phones held upright the brand heads every area in a 56px strip as wide as the screen; held sideways it is a card over the map. Export actions stay in a bar below the scrolling panel, and map tools are icon-only buttons with accessible names.

Brand files live in `src/brand/`. Use `icon.svg` (the simplified mark) for the favicon and the header, and `wordmark.svg` for the name. `icon-detail.svg` (the full mark) is the source of the larger PNG exports: Apple home-screen and browser metadata icons, and the maskable Android icon, which the script scales into the safe zone; the 32 px tab icon comes from `icon.svg`. `social-card.svg` is the editable source of the sharing preview.

The pages import these files, and the manifest names them by their `/src/brand/` path. The build gives each a hashed URL (`/assets/icon-180-<hash>.png`), the absolute social image in the sharing metadata included; `config/site-files.ts` puts those of the icons in the manifest. A redrawn icon therefore has a URL no browser, proxy or home-screen icon cache has seen; an icon already on someone's home screen keeps the image it was added with. Only files that must keep one address stay in `public/` (manifest, sitemap, robots, notices, and the sign-in email's pictures, which an email names from outside the build). `public/email/logo.png` is the email's logo, the header's mark and wordmark side by side, exported by `scripts/generate-brand.mjs` at three times its 32 px display height, since email clients do not show SVG; its `alt` is Nautavo, so the name reads with images blocked. The email is light only (`color-scheme: light only`; the maintainer's decision, 2026-12-14).

Regenerate PNG files with `node scripts/generate-brand.mjs` (requires Chromium installed through Playwright). These assets are generated locally from repository SVGs; Navi's pictures below are the one exception.

### Development icon

The development mode (`docs/HOSTING.md`) uses the same two drawings in the Midnight colors, with no text or badge on the icon, so the preview is told apart at a glance. `scripts/generate-brand.mjs` writes `icon-dev-midnight.svg` and `icon-dev-midnight-detail.svg` from `icon.svg` and `icon-detail.svg`, changing only their colors, then their PNGs and `maskable-dev-midnight.svg`; never edit them by hand. Only a development build carries them (`DEV_ICONS` in `src/dev-mode.ts`).

| Part                        | Official  | Midnight  |
| --------------------------- | --------- | --------- |
| Background                  | `#0f7a6b` | `#172147` |
| Route, arrow and north tick | `#ffffff` | `#c4f6ff` |
| Ring and the other ticks    | `#ffffff` | `#76d9ef` |
| Start point                 | `#e8603c` | `#ff916b` |

### Navi

Navi, a capybara with a sea-green and white scarf and the Nautavo mark as her pendant, is the mascot. She appears only in the help, beside Create a route, in Saved routes while none is saved (still, from `src/app/SavedArea.tsx`), in the sign-in code email, beside its title, and on the page not found (`src/pages/404.astro`), still, holding a folded map drawn in that page's markup apart from her picture, as decoration (empty `alt`, no tab stop), never over text or controls. Her files are copied from the maintainer's Brand in Frame repository, which is not needed to build or run Nautavo; never redraw her or take a frame from a video:

- `src/brand/navi.webp` (288 × 362, 24,544 bytes): the still pose, from the approved master `brands/nautavo/assets/navi/navi-master.png` (Brand in Frame commit `4d93ecc`), placed as the animation's generator places it, cropped to the animation's box and saved as WebP at quality 90.
- `src/brand/navi-wave.avif` (288 × 362, 72,678 bytes, 90 frames at 30 per second, 3 s): one wave, rendered by `scripts/nautavo/navi/make.mjs` at Brand in Frame commit `9f71bec` (the corrected wave, with the arm joined to the body, also used by the Grumari elevation Reel) from the same master, with the scene `{ "duration": 3, "blink": [], "look": [], "wave": [0.1] }`, then cropped like the still and encoded as AV1 with an alpha plane (FFmpeg, `libaom-av1`, CRF 30).

- `public/email/navi.png` (192 × 264, 21,079 bytes): the still pose for the sign-in code email (`src/account-email.ts`), shown at 72 × 99 on phones and 96 × 132 on wide screens, from the same master (Brand in Frame commit `4d93ecc`) trimmed to her outline, resized with `sharp` and saved as a palette PNG, since email clients do not all show WebP. Its address has no hash (`NAVI_PATH`), since an email names it from outside the build.

`src/navi-wave.ts` shows the wave once, the first time the picture comes into view, and then the still pose again; with reduced motion, or where the AVIF cannot be decoded, only the still pose shows. Both files have the same size, so nothing moves when one replaces the other.

The manifest supplies browser metadata and uses browser display mode. Its `theme_color` and `background_color` match the HTML `theme-color` (`#ffffff`), so the browser bar blends with the white header of the light theme; the primary green stays in the icons and route mark. This is a web tool with no install prompt and no service worker beyond the retired one (`docs/NAVIGATION.md`): the site needs a connection to open, and routing, search and map tiles require one.

SEO metadata is present in the initial HTML, with localized titles and descriptions after a language change. Canonical URLs and sharing images never include a route hash or user coordinates. The application, help and What's new have one canonical URL per language, English at the bare path (also `x-default`) and Portuguese with `?lang=pt`; `src/seo.ts` sets that canonical at runtime, so their raw HTML carries only the `hreflang` alternates. The sitemap lists each of these canonical URLs with its `lastmod` and the same alternates. Pages are published without their extension (`/plan`, `/help`, `/changelog`). `public/robots.txt` and the sitemap target the custom-domain root, https://nautavo.com/, which Cloudflare Workers serves over HTTPS (see `docs/HOSTING.md`).

A copy published at another domain root needs no edit: build it with `SITE_URL` set to that address ([self-hosting](SELF-HOSTING.md)), and the canonical and sharing URLs, `hreflang` alternates, sitemap and robots.txt name it. Changing the default domain means changing `DEFAULT_SITE_URL` in `src/site.ts` and the same URLs in `public/`; a path other than the root also needs Astro's base and the manifest `id`/`start_url`/`scope`.

## Name and writing

The name is **Nautavo**, a proper noun with a capital N in every text: page titles, metadata, help, What's new, README, documentation, alternative text, accessible names and the GPX `creator`. Only the drawn wordmark is lowercase (it is a logo, not text), and so are the domain, URLs and identifiers (`nautavo.com`, the npm package, the Workers). Names stored in browsers and backups use `nautavo` too (see `docs/ARCHITECTURE.md`).

Page titles read `Nautavo: <subject>` in both languages (`Nautavo: Route Planner & GPX Export`, `Nautavo: Novidades`), the same in the initial HTML and `src/seo.ts`.

Text should read as written by someone who knows the product and its users: plain, specific and short, saying what a control does or what happened. Avoid the marks of generated text:

- No em dash (U+2014) anywhere, in the product or the repository: use a colon, a comma, parentheses or two sentences. An en dash (–) only joins a range, without spaces (`UV 7–8`, `10:30–12:30`, `3–8%`). A value that is not known shows a plain hyphen (`MISSING` in `src/units.ts`).
- Straight quotes and apostrophes (`'` and `"`), never curly ones. Name a control as the interface shows it, without quotes (Calculate route, Prefer main roads); Markdown documentation sets it in bold.
- No filler or hype: seamless, robust, effortless, powerful, leverage, empower, unlock (the Unlock editing control aside), elevate, streamline, cutting-edge, journey, tailored, "whether you…", "at your fingertips". No rhetorical questions, no "not only … but also", no lists of three adjectives, no exclamation marks.
- No emoji, in text or as decoration (`docs/INTERFACE.md`).
- The ellipsis character (…) stays for work in progress (Loading…).

`tests/writing.test.ts` checks the em dash, curly quotes and the name's capital in every tracked text file, except third-party texts kept word for word (licenses, notices, the Code of Conduct).
