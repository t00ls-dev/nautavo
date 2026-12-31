## Summary

<!-- What does this change and why? Keep it short. -->

Related issue: <!-- #123, or "none" -->

## Checklist

- [ ] Validation commands run locally, with real results (lint, format check, unused code check, build and the unit test files and browser specs covering the change; or format check only for documentation):

<!-- paste commands and results, including failures or skipped checks -->

- [ ] CI: this pull request's run, with the complete unit and browser suites, passes (or say what failed or is still running).
- Manual testing, if applicable: <!-- what was checked and the result -->

- [ ] UI text changes are in `src/translations/`, checked in both language directions (or not applicable).
- [ ] The README is updated and the help (`src/articles/help/`) reflects any behavior change (or not applicable).
- [ ] User-visible changes have an entry in `CHANGELOG.md`, and those that meet the criteria of `docs/INTERFACE.md` (What the public site says) also one in both languages of What's new (`src/articles/changelog/`) (or not applicable).
- [ ] SEO checked: metadata in both languages, `src/seo.ts`, sitemap entries and `lastmod`, still accurate for this change (or not applicable; say why it changed or not).
- [ ] Service, privacy and credit texts are updated for new or changed external services (or not applicable).
- [ ] Consistency reviewed on the diff: no copied blocks, no names borrowed from another feature, no duplicated test helpers; findings and fixes listed above.
- [ ] No UI screenshots, temporary build output or test reports are committed (screenshots may be attached here; official assets the project generates and versions are allowed).
