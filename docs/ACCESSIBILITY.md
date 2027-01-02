# Agent rules: Accessibility checks

Part of the instructions for coding agents. [`AGENTS.md`](../AGENTS.md) holds the rules that always apply and says when to read this document; what this document says is as binding as `AGENTS.md` itself when a task touches its subject.

What a test can tell and what needs a person are kept apart: a pass of the tests says nothing of the second list, and nothing in it counts as done until someone did it, on the device it names.

## What the tests check

- `tests/page-accessibility.spec.ts` runs axe-core over every screen of the site: its rules for WCAG 2.2, levels A and AA, on a phone (390 by 844 px) and on a computer (1280 by 800 px), in every language of the site, each panel scrolled view by view, with less motion asked for, so a notice that fades is never read half gone. My account past its sign-in runs on the site's Worker. `@axe-core/playwright` is a dependency of the tests alone; nothing of it reaches the site.
- `tests/keyboard.spec.ts` goes round the same screens with Tab: every control is reached, in the page's order, in sight and with a ring. The focus stays in sight at the foot of a page of text and on a map the arrows moved. What the keyboard opens takes the focus and gives it back, and a route is made, saved, opened from Saved and exported with nothing but the keyboard. The first comment of the file says which specs hold the rest of the focus and of the keyboard.
- `tests/screens.ts` is the list of those screens and of how a person gets to each. A new screen, sheet or menu joins it in the change that adds it.

## Known problems

`tests/accessibility-problems.ts` lists the problems the published version has, each with its rule, its criterion in WCAG 2.2, the controls and screens that have it, who meets it and what would solve it.

- An entry records what was already published when it was found (2026-12, `75cb191`). What a change brings is solved in that change, never added to the list to make the tests pass.
- The tests fail on a problem that is not in the list (another rule, control, name, reason or screen) and on an entry they no longer find, so whoever solves one takes it out in the same change.
- What axe-core leaves undecided is there too (`FOR_A_PERSON`), and is the first item below.

## What needs a person

**Nothing in this list has been tested** for `75cb191` or any version since. The boxes stay empty here: copy the list into the pull request or issue that asks for it, with the version, the date, the device, its system and its browser beside each result.

### By eye, in any browser

- [ ] Text over the map, a picture, a gradient or a sheet has enough contrast, which axe-core cannot tell (`FOR_A_PERSON`).
- [ ] Text at 200%, by the browser's zoom and by the system's text size, is whole in Plan, Saved, Settings, My account and Help.
- [ ] More contrast and less motion, chosen in the system, are respected.

### With a keyboard, outside Chromium

- [ ] Safari on a Mac, with "Press Tab to highlight each item on a webpage" on: the round of each area, the sheets and the whole task of `keyboard.spec.ts`.
- [ ] Firefox on a computer: the same.

### With VoiceOver on an iPhone, in Safari

- [ ] The main navigation, by swipes and by touch: each area says its name and which one is open; More reads its own choices alone and gives the place back.
- [ ] A change of area says the new title, once.
- [ ] A point's field says its name and that it has suggestions; each one is read and can be chosen, My location and Choose on map included.
- [ ] Calculating, a route ready, an error and a notice are said once each.
- [ ] Save route, Export, Share image, Print route and Add favorite: the title is read, nothing behind is reached, and closing returns to the button.
- [ ] The map's tools, the points on it and the weather marks are reached and say what they do.
- [ ] A route is made, saved, opened from Saved and exported.
- [ ] Each known problem, as it is heard.

### With VoiceOver on a Mac, in Safari

- [ ] The rail, the route's tabs, the Layers menu and the dialogs, by the VoiceOver keys and by the rotor (headings, links, form controls).
- [ ] A route is made, saved, opened from Saved and exported.

### With TalkBack on an Android phone, in Chrome

- [ ] The main navigation, a point's field with its suggestions and the sheets, as on the iPhone.
- [ ] A route is made, saved, opened from Saved and exported.

### On real phones, by touch: an iPhone (Safari and Chrome) and an Android phone (Chrome)

- [ ] The first tap after the on-screen keyboard closes does what is under the finger.
- [ ] The panel is dragged through its heights, and a long press on the map, a point and the route's line answer to the finger, with the loupe in sight.
- [ ] The bar and the panel clear the notch and the home indicator, upright and sideways.
- [ ] The system's gesture to go back keeps the route being edited.
