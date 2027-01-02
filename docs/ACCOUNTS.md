# Agent rules: Accounts

Part of the instructions for coding agents. [`AGENTS.md`](../AGENTS.md) holds the rules that always apply and says when to read this document; what this document says is as binding as `AGENTS.md` itself when a task touches its subject.

## Accounts (optional)

The account syncs only saved routes and favorite places (2026-12, the maintainer's decision; preferences stay on the device), with sign-in by a 6-digit email code and no password; the app stays complete without it. It is on at nautavo.com. Turning `ACCOUNTS` off makes `/api/auth/*` and `/api/account/*` answer 404 and keeps what D1 stores. Accounts are for people 18 or older (the terms); privacy requests go to privacy@nautavo.com. Analytics count only `account_used` with its action. Services and their terms: [Services](SERVICES.md#account).

## Server rules

- Better Auth (`src/auth.ts`) runs per request on D1 (`DB`), with only the paths in `OPEN_PATHS` open (code, sign-in, session, sign-out) and telemetry off. Its own deletion (`deleteUser`) is off.
- Worker code makes its requests with `fetch` and a deadline (`src/http.ts` is the browser's) and logs nothing.
- Nothing paid and nothing that asks for a card (2026-12, the maintainer's decision): Workers, D1, Turnstile and Resend on free tiers, no R2. The free plan allows 10 ms of CPU a request, which Better Auth and larger sync payloads may pass at times: keep the work per request small (one instance, `validateSchema: false`).
- A new table or column is a new migration in `migrations/`, applied to prod before the code is published: it only adds and keeps the published code working, never a rename or drop in the same change. `tests/account.test.ts` checks that the migrations hold Better Auth's tables.

### Build

The build reads `ACCOUNTS` from the Wrangler environment it is made for (`config/profile.ts`) and Turnstile's site key from `VITE_PUBLIC_TURNSTILE_SITE_KEY`, kept out of the repository (2026-12): the preview and Deploy pass their own, and the browser tests Cloudflare's test key. Only with both does the build have My account and Turnstile and allow `https://challenges.cloudflare.com` in `script-src` and `frame-src`. Deploy stops a build without My account.

### Codes and sessions

- A code has 6 digits, lasts 10 minutes, allows 3 tries and is stored hashed. The first code creates the account.
- Sessions last 30 days, renewed daily, keep no IP address or user agent; the cookie (`__Secure-`, HttpOnly, SameSite=Lax) has the path `/api`.
- A daily Cron Trigger (prod only, 00:00 UTC) deletes expired codes and sessions in batches of 500, at most 10 statements a table (`CLEANUP`; the rest goes the next day), and records D1's size in `sync_meta`. `consume` deletes old limit rows as it counts.

### Limits

In this order, so nobody spends another's codes without passing Turnstile: 10 codes a connection an hour, then a Turnstile pass (checked without the IP address, only for a token passed on the host of `AUTH_URL`; the local test secrets answer `example.com`), then 3 codes an address in 15 minutes.

- Between the last two, a code waits 60 s after the last one to the same address for the same purpose (sign-in and deletion each have their own, `codeWaitKey`; `LIMITS.codeWait`, #522). The Worker takes the minute in one atomic write before sending and gives it back if nothing was sent. A request within it gets 429 `CODE_WAIT` with `Retry-After`, counts nothing and leaves the sent code good. `X-Code-Wait` on a sent code is the only thing that starts the page's countdown: New code shows the seconds left (a screen reader hears its plain name, and the time when it is tapped) while the sent code keeps working, and Sign in with that address goes back to the code step. The deletion's Send a new code counts down the same way, and its Send code goes back to the code sent within that minute, or counts down too when that code was already used or refused.
- 20 requests a connection an hour on each sign-in path, 10 exports and 120 syncs an account an hour.
- Limits live in D1's `rate_limit`, one row per HMAC-named key, never an address or IP in clear.
- The email is sent after Better Auth answers and awaited; every address gets a code, so timing tells nothing about accounts; a refused email answers 503.

The preview's [development mode](HOSTING.md#request-limits) turns these request limits off; Turnstile, the 3 tries and 10 minutes, the session and size limits and Resend's quota stay.

### The code email

`src/account-email.ts`, in the language of `Accept-Language`: the code in the subject, a plain text part and a light HTML part that reads whole with images blocked, inline styles (style blocks only enlarge on wide screens and select the whole code), no script, link, button or tracking. The code follows the title, its digits contiguous and alone in their element and line, named a verification code (código de verificação) beside it, in the hope that email apps offer it; Gmail's did not (#547), so promise nothing. The preview text starts with the expiry, never the code. Its pictures (`public/email/logo.png` with `alt` Nautavo, and the decorative `navi.png`) are the site's own, and its text uses the system font stack.

## Sign-in interface

- Signed out, My account itself shows the sign-in, with no field focused on entering. Turnstile's script loads only then, checks while the person types and goes when another area shows; a kept pass serves the first code, a new one is asked only for another code, never reusing a token. The widget shows, and takes room, only when Cloudflare asks for an interaction.
- The email field starts with the last address that signed in with a code in this browser (`sign-in-email`, 2026-12), always editable, never synced, exported, counted or sent before Sign in. Sign-out and an ended session keep it; a deletion confirmed in this browser removes it. Another sign-in method (#552) does not write it, and then the fallback to the account's address (`rememberedEmail`) must go.
- The button says each step (waiting for the check, then Sending code) and takes no second tap. A refusal's time comes only from a valid `Retry-After` or `X-Retry-After` and holds the button (for a code, only for that address). Outcomes show only in the snackbar, never in a line of the form (the deletion says its own in its sheet).
- The sent address is an Edit email button back to the email step, which sends nothing. An address is plain text (`format-detection` `email=no`), never a mail link.

### Code field

The sign-in and the deletion share it (`CodeField.tsx`, `code-entry.ts`):

- One text field (numeric, `one-time-code`, no `maxlength`) under six drawn boxes, so paste, suggestions and screen readers work. Hide it with a cover, never `opacity` or transparent text (WebKit loses the selection). Nothing reads the clipboard.
- A whole pasted or suggested code replaces what was there, without the words around it (`codeOf`).
- No button sends a code: each whole code typed, corrected, pasted or suggested goes by itself, and so does the one Enter is pressed on. One request at a time: a code entered while another is checked, or while New code is asked for, goes only once that request failed, if still there and the sent code is not over (expired or out of tries). While a code is checked, a digit too many changes nothing.
- Nothing says a code is being checked but New code (Send a new code), held and saying Signing in or Checking the code. In both places that button is its icon and words alone, also while held, and takes a soft color only while pressed or under a mouse, never while held (2026-12-30, the maintainer's decision).
- A refused code shows only a red border, with nothing selected (an iPhone would draw the selection over the page), and the next input replaces it all (`typeOver`) until the person moves the caret or selects; a digit a keyboard composes selects it first (`selectRefused`). In a whole code each box selects its digit (`followSelection`). A code answered `INVALID_OTP` is refused locally if entered again, with the same words and no request. Another failure keeps the code and marks nothing: Enter, a paste or typing it again sends it once more, which the notice says; what is typed then replaces the whole code, and the first tap on the boxes only comes back to it. Nothing is sent later by itself or when the connection returns; repeats within 1 s (`REPEAT_MS`) are one request.
- A digit corrected among six waits 1 s (`CORRECTION_MS`), the sixth box or Enter. A code in doubt (two codes, a longer number, a date or time beside it, `isClearCode`) is not sent until entered clearly or a digit is corrected, which a notice asks for.

## Deleting the account

`src/account-deletion.ts` (2026-12). Deletion always needs a new code made for it, also right after signing in.

- Three `POST` routes, same origin and with the session: `/api/account/deletion/code` sends a code only to the session's own address (same Turnstile check and limits as sign-in codes); `.../confirm` spends it and returns a random authorization; `/api/account/deletion` spends that and deletes.
- Code and authorization are stored in `verification` only as HMACs, under names with the account and session, so no other code or session works. The code lasts 10 minutes with 3 tries, counted before comparing, and is replaced only once the new email is sent. The authorization lasts 5 minutes, works once and is checked in the same D1 batch that deletes. Neither is logged.
- It deletes the user, sessions, codes, authorizations (matched by exact address, never `LIKE`), limit rows and, by foreign keys, synced entries.
- The sheet has four steps: what leaves and stays (with the download), the address (not editable), the code, then the word DELETE (EXCLUIR) and the red button, the only control that deletes (Enter there only ends the typing). Cancel and Escape work until deletion is asked, cancelling a check or answer on its way and starting over next time. In the code step, Cancel is alone and as wide as the sheet; a code taken erases nothing and only shows the last step. An expired authorization asks for a code again; an ended session closes the sheet on the sign-in.
- The sheet keeps one height, has no handle, scrolls only a step's content and stays above the keyboard. Focus: each step's title takes it; errors are alerts in the step; the download is held (`aria-disabled`, not disabled) while it runs; a Turnstile check that leaves with the focus gives it to the button that asked for the code; a sheet closed once its button is gone leaves it on My account's title (#565). Code sent shows once in the snackbar. Account deleted shows only after the Worker confirms; a lost answer says it could not be confirmed and is never repeated on its own.

## Export

`GET /api/account/export` returns account, sessions and synced entries as sent (compressed: the Worker never decompresses). The app builds the readable backup from its own copies (`readableExport`), keeping entries it cannot read under `unreadable` with their `encoding` and count, so the file never leaves one out. D1 keeps 7 days of point-in-time history, stated in the privacy page.

## Sync

Protocol: `src/sync-format.ts`; Worker: `src/sync-server.ts`; device: `src/sync.ts`.

### Storage and quotas

Each route or favorite is one `sync_entry` row (user, id, kind, change time, deletion mark, size, revision; never names or coordinates) and the entry itself, compressed on the device (raw DEFLATE of its backup JSON, unpadded base64url), kept as opaque text in `sync_part` rows of 500,000 characters. An entry may take 1.5 MB compressed, an account 2 MB and 10,000 rows. Above 450 MB of D1's 500 MB (`RESERVE_BYTES`) the Worker refuses new data, never a deletion. The device validates downloads like a backup (`readRoute`, `readFavorite`, at most 50 MB inflated).

### Exchange

- `GET /api/account/sync?after=<cursor>` gives changes in revision order (one counter per account), pages of at most 256 KB (`PAGE_BYTES`, a larger entry alone) and 500 rows. `POST` takes at most 50 changes, same origin only, with the body capped (413); the device sends at most 256 KB at a time (`batches`).
- The latest write wins: the Worker keeps a change only if newer than its copy, in one D1 batch with the revision, after capping its time at its clock plus 5 minutes (`CLOCK_SLACK_MS`). Each change is answered accepted, stale, too large, over quota, near the database limit or invalid (an empty body that is not a deletion). Deletion marks stay until the account is deleted.
- The device reads and applies newer changes (`takesSynced`), then sends pending entries (`pendingEntries`) and records what was kept (`confirmSent`). A name already taken keeps both, the arriving one renamed "name (2)". At sign-in the device's entries join the account; at sign-out it keeps its copies; a refused session turns sync off the same way.
- Requests run only while signed in: when the page opens, 2 s after a change, when shown again after 10 minutes and once on `online`, one tab at a time (`nautavo-sync` Web Lock), with no retry. The email row in My account asks for the same exchange (`requestSync`), at most one a press, none while syncing or offline.

### Refusals, space and status

- A refused or oversized entry stays pending with its reason (`syncOutcome`), and one over `ENTRY_BYTES` is never sent. Each refusal carries `held` (#464) when the Worker can say whether the account holds a copy that is not a deletion: read in the same D1 batch after the request's own writes (so a write that won the race counts), or from the first read when the request writes nothing; absent for an entry never sent and from an older Worker. The device keeps reason, `held`, id, `changedAt` and time in the `sync` store, never a name or place, so they survive a reload offline; an answer clears only the refusal of its own entry and revision. Saved routes marks a refused route and says whether the account has an earlier version, none, or unknown.
- Every answer carries the account's `space` (compressed bytes of live entries and the limit), read in the same batch as a page or after a request's writes. The device keeps the last one for the account it came from (never a late answer of another) and shows a meter in decimal KB, orange from 70% and red from 90%; nothing is counted on the device.
- "Synced at" shows only for a sync this page recorded (`markSynced`), with nothing pending or unread and the same sign-in it began with (`isSettled`); a change made while it ran, or answered stale, leaves the last time as it was, and a refused deletion with `held` false does not count as pending. Otherwise it shows Last synced and why the last one did not settle. Other tabs' syncs are learned from the device's record and the held lock, with no request.
- The `sync` store also keeps the account's `email`, `signedInAt` and `lastSync`; sign-out clears the last two, deletion all three and `space`.

### Unread entries

An entry that did not read is recorded (kind, id, time, page cursor; never a name or place) in the transaction that keeps the cursor, and My account says how many. Each page load re-reads at most 3 of those pages (`RECHECKS`), starting after the last one read again (`recheckAfter`) and going round, so every page has its turn, without moving the cursor or retrying. A page that fails ends the re-reads for that load, keeps its entries unread and passes the turn to the next, and the exchange's sends go on; a 401, a sign-out or another account's page stops the exchange before any send, and another sign-in meanwhile stops only the re-reads. A re-read applies only the unread entry, at that version or later, through `takesSynced`, so a newer change or deletion here is never overwritten or undone. It is settled when it reads, a later version arrives, or the account keeps a later change of it from this device (`confirmSent`), never by the local change alone; an older local copy is not sent. Entries skipped before this record existed (2026-12) are not found again by themselves.

### Imported backups

On a device with an account record, a backup keeps each entry's own date (`entryDate`, [Contracts](CONTRACTS.md)) and, if it added anything, sets the cursor back to the start in the same transaction (#441), so the next sync reads the whole account once before sending (at most 20 requests). A page applies only if the cursor is where it started, and sends go out only with the cursor the last read ended at (a send under way leaves out what a backup added after it began). Older or undated copies give way to the account's changes and deletions; a deletion on this device at or after the backup's copy stays; an entry deleted on the account cannot be restored by a backup.

### Version a change was made on (#559)

Each change waiting to be sent keeps the version of the account it was made on, its `syncedAt`, for conflict rules to come. Nothing decides by it yet, it is never sent, and what is sent, when and which write wins do not depend on it. It is written only when certain, since a wrong one would say the person knew a version they never saw; absence means unknown.

- A save over the route opened, a favorite's edit and a deletion name it when the entry is still the version opened, last saved from here or shown (the `changedAt` the page kept, `isSeen`; directions the app added since and the time the account kept count as the same version). A save over the entry that has its name, one after a reload and one over a version that arrived meanwhile name none.
- Undo names the version its deletion's mark has, and none once that mark is gone (the account took the deletion) or was made from an outdated list. An entry renamed as it arrives names the version that arrived.
- What this page changed while its earlier version was being sent is made on what the account then kept (`confirmSent`, from what the page itself wrote, `madeFrom`, in page memory only); another tab's change keeps the version it had. An account version that loses to a waiting change does not touch it. Another account signing in clears all, deletions included.

### Late answers from another account

Only the account the device syncs with now writes entries, and only a current sign-in. After a sign-in to another account, a late answer to a send settles nothing (`confirmSent`), so the entries still wait and reach the new account; a late page of changes is neither applied (`applySynced`, `applyRechecked`) nor binds the device back (`bindDuringSync`, checked in its own transaction against the account and sign-in time the request was made for), and the same exchange goes on from the account now signed in (`pull`). A page that comes after the sign-out applies nothing, moves no cursor and ends the exchange, and the device stays signed out; the next sign-in reads it. Each request of a send checks the sign-in first (`push`): after a sign-out nothing more is sent, and after another sign-in its account is read before anything is. When an exchange ends, whatever came of it, a sign-in made since, whose account it did not read, has one more of its own (`syncOnce`), as the tab it was made in may have left its sync to this one. A 401 turns syncing off only while the device has the sign-in the request was made for (`endSyncSession`), so a late one of a former session leaves a later sign-in syncing (#564).

Known limits: a send's answer does not name its account, so while the session is already the new one and the device still on the earlier, entries settle under the earlier until the bind clears them; a 401 answering an action of My account (the data's download, the deletion) still turns sync off whichever sign-in it was made for; a page loaded before 2027-01-02 has only the earlier checks, of the account, in `confirmSent` and `applySynced`. A page older than #559 may leave edits without the version at any time, so no rule may assume every device is updated; it can date added directions 1 ms before `syncedAt`, so the change is never sent, and its Undo can keep a version of an earlier account.

### Load

A few dozen requests a day per active account, plus at most 3 per page load while an entry is unread: within the free plan's 100,000 requests and rows written a day for a few thousand active accounts.
