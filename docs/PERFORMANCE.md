# Performance, resources and CI: the audit of December 2026

The December 2026 audit measured how quickly Nautavo responds and where GitHub Actions spends time. This report records the findings and the changes that followed. The audit used synthetic tracks and routes. [Audit issue #551](https://github.com/t00ls-dev/nautavo/issues/551) and [testing methods](TESTING.md).

## In short

- A link's first route waited 0.9 s for nothing. It no longer does ([#583](https://github.com/t00ls-dev/nautavo/pull/583)).
- On a simulated slow phone, importing 100,000 points went from 12.5 s to 9.5 s, with status visible during the read. [#590](https://github.com/t00ls-dev/nautavo/pull/590)
- Switching to Saved took 69 ms with three routes and 245 ms with 500 routes on the simulated slow phone.
- CI took 6.7 minutes, decided by its slowest browser shard. With the tests of 2026-12-28 it took 8.2, and dividing the specs by their measured time made it some 35 s shorter, but missed two of the limits set before measuring, so it was not merged ([#594](https://github.com/t00ls-dev/nautavo/pull/594)).
- Nine of 105 CI attempts failed for causes independent of the change being checked. The unstable tests whose cause was reproduced were corrected in [#588](https://github.com/t00ls-dev/nautavo/pull/588), [#591](https://github.com/t00ls-dev/nautavo/pull/591) and [#593](https://github.com/t00ls-dev/nautavo/pull/593), which also corrects a fault of the app.

## Method

| What             | How                                                                                                                                           |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Code             | `d31a325`, 2026-12-27; each correction was compared with the commit before it                                                                 |
| Machine          | 4 cores (AMD EPYC-Milan), 8 GB, Chromium 158 without a window, the map drawn in software. CI: GitHub's `ubuntu-latest`, 4 cores, Chromium 161 |
| Slow phone       | 390 by 844 px, touch, a processor 4 times slower. For loading also 1.6 Mbit/s down, 0.75 up and 150 ms before each answer                     |
| Computer         | 1280 by 800 px, no limit                                                                                                                      |
| Loading          | `npm run measure`: the site's build on its real Worker, every service made up, 3 rounds in the study                                          |
| Use              | A script drove the page and read its long tasks (over 50 ms, when no press is answered): 3 rounds on the phone, 2 on the computer             |
| Before and after | Both builds in the same rounds, in turns; the difference is the median of the rounds' own                                                     |
| CI               | GitHub's own record of 105 attempts since 2026-12-25, 91 of them all green, and the reports of 45 runs for the time of each test              |

Numbers are medians, with the middle half in parentheses unless said otherwise.

## The app

### Loading, before any change

| Visit                     | Slow phone, first | Slow phone, third | Computer, first |
| ------------------------- | ----------------: | ----------------: | --------------: |
| Plan: text                |            560 ms |            280 ms |           64 ms |
| Plan: a field can be used |          1,691 ms |            476 ms |           96 ms |
| Plan: map drawn           |          4,346 ms |            969 ms |          247 ms |
| Route link: route ready   |          3,219 ms |          1,979 ms |        1,091 ms |
| Saved, 3 routes: list     |          1,810 ms |            619 ms |          137 ms |
| Help: text                |            996 ms |            312 ms |           68 ms |

A first visit to Plan downloads 879 kB, 815 of them JavaScript; some 169 kB are needed before the controls answer. A later one downloads nothing but the check of the page itself.

### Use on the slow phone, before any change

Extremes in parentheses.

| Action                                  |                         Time |    Longest task |
| --------------------------------------- | ---------------------------: | --------------: |
| Import a route of 1,000 points          |          456 ms (446 to 514) |          325 ms |
| Import a route of 100,000 points        | 12,575 ms (12,421 to 12,792) |       12,457 ms |
| Open an activity of 36,000 points       |    5,376 ms (5,348 to 5,402) |        5,267 ms |
| Go to Saved from Plan, 3 and 500 routes |                69 and 245 ms | none and 174 ms |
| Load Saved, 3 and 500 routes            |             476 and 1,498 ms |  135 and 597 ms |

JavaScript memory: 9 MB with 3 saved routes, 46 MB with a route of 100,000 points, 57 MB with 500 saved routes. The long files are extremes: nothing says how many people have them.

### A link's first route ([#583](https://github.com/t00ls-dev/nautavo/pull/583))

The 900 ms that join several edits into one request also held the first route of a link. Now a link asks at once, and edits, Undo, Back and Forward still wait. Route ready:

| Visit                      |   Before |    After |          Difference |
| -------------------------- | -------: | -------: | ------------------: |
| Phone, first (5 rounds)    | 3,240 ms | 2,411 ms | -840 (-842 to -833) |
| Phone, third (4 rounds)    | 2,025 ms | 1,350 ms | -698 (-849 to -624) |
| Computer, first (5 rounds) | 1,101 ms |   174 ms | -927 (-928 to -912) |
| Computer, third (4 rounds) | 1,092 ms |   162 ms | -932 (-934 to -929) |

What it costs: when the route arrives before the map's files, its work goes first and the map draws later, 354 ms on the phone's third visit and some 90 ms on the computer. The made-up router answers at once; with one that takes 300 or 1,000 ms, the map came within -17 to +68 ms of before.

It also let a link's route come before the device's units and speed were read, so it could show for a moment in km and at 20 km/h. A test failed for it on `main`, and [#593](https://github.com/t00ls-dev/nautavo/pull/593) corrected the app.

### Reading a long file

[#590](https://github.com/t00ls-dev/nautavo/pull/590) reduced repeated traversal of GPX and TCX point data. The import times below come from four paired rounds per file.

| Import                      |    Before (median and range) |  After (median and range) |
| --------------------------- | ---------------------------: | ------------------------: |
| GPX route, 100,000 points   | 12,529 ms (12,206 to 12,962) | 9,488 ms (9,436 to 9,683) |
| GPX activity, 36,000 points |    5,604 ms (5,544 to 5,687) | 4,470 ms (4,420 to 4,608) |
| GPX route, 1,000 points     |          487 ms (446 to 563) |       463 ms (448 to 498) |
| GPX activity, 1,000 points  |          469 ms (439 to 517) |       432 ms (409 to 456) |

The comparison found field-by-field equivalence, including errors, on synthetic GPX and TCX inputs across Chromium, Firefox and WebKit. The status painted 19 to 37 ms after file selection. About six seconds of the longest route's import still occurred after reading.

## CI

### Before

| One attempt                        | Median (middle half) |
| ---------------------------------- | -------------------: |
| From start to end                  |   404 s (382 to 428) |
| Runner time, all jobs              |    42 min (40 to 43) |
| The 8 browser shards of it         |    36 min (35 to 38) |
| Slowest shard over the average one |  1.35 (1.27 to 1.40) |

A browser shard was the last job to end in 91 of 91 attempts, some 3 minutes after the static checks and the publication rehearsal: making those faster shortens nothing. Playwright's `--shard` divides by number of tests in the order of the files' names, and files with long tests are neighbors.

### The specs divided by time

[#594](https://github.com/t00ls-dev/nautavo/pull/594) gave each file whole to the shard with the least time so far, longest first, by the seconds CI had measured. The same 1,903 tests ran, each once, with the same configuration. Ten complete attempts of each division were made in turns on 2026-12-28, all green, on trees that differ only in the division. The limits were written before the first of them. Medians, with the middle half in parentheses; the gains are the difference of the two medians (pair by pair, the median is 50 s for the run and 46 s for the slowest shard, and 2 of the 10 pairs were some 40 s slower):

| Measure                            |      By number of tests |                 By time | Limit                         | Met          |
| ---------------------------------- | ----------------------: | ----------------------: | ----------------------------- | ------------ |
| From start to end                  |      491 s (486 to 506) |      456 s (439 to 466) | shorter, and in 8 of 10 pairs | yes, 8 of 10 |
| Slowest shard                      |      451 s (443 to 457) |      410 s (398 to 422) | 25 s less                     | yes, 41 s    |
| Slowest shard over the average one |     1.42 (1.38 to 1.46) |     1.25 (1.22 to 1.29) | 1.20 or less                  | no           |
| Runner time, all jobs              | 48.0 min (46.8 to 48.9) | 48.6 min (47.5 to 49.6) | at most 2% more               | yes, 1.3%    |
| Runner time, the 8 shards          | 42.5 min (41.1 to 43.1) | 43.4 min (42.6 to 44.3) | at most 2% more               | no, 2.1%     |

The gain is real, half of what the simulation promised (75 to 80 s), and was not enough: a change that misses a limit is not merged, and two were missed, so no more pairs were run. The specs stay divided by number of tests.

### Tests that failed for no reason of the change

9 of the study's 105 attempts, and more in the runs that followed. Causes shown in both, each by forcing the one step that was late, or the hour of the run:

- a time read after the work it was to measure, or a result read once, before it was there;
- a press before the page answers;
- work of an earlier page of the same test still going on;
- the tests' one local database held for some 2 s by another worker;
- the real clock: a run that crosses midnight UTC, or in the minutes before the sun rises on the test's route.

Four tests that failed once are not explained yet: a long press on the map (`mobile-tools`), the check for robots that works by itself (`dev-mode`), `live-version` (unit) and a change made in another tab (`sync`).

## Looked at and left as it is

| What                                                                         | Why                                                                                                                          |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Reading Saved's list without the routes' points                              | 1 s and 48 MB, only with hundreds of routes, and the storage format would change                                             |
| Less JavaScript before the page answers                                      | 5 ms for each kB on the slow connection; dividing Settings out of the start gained nothing that could be told from the noise |
| Dividing the large modules                                                   | No cost was found that their size explains                                                                                   |
| Building the sites once for all the shards, or keeping Chromium between runs | The run would be longer, or at most 5 s shorter                                                                              |
| Removing tests                                                               | None was proved redundant                                                                                                    |
| Unused and repeated code                                                     | None unused by `npm run knip`; 42 repeated lines in the 31,487 of the site                                                   |

## Limits

- No real phone, Safari or Firefox for any time above. Memory is the JavaScript's alone.
- Every service is made up and answers at once: a real one adds its own time.
- Loading was measured in few rounds: on the phone's first visit, differences under some 2% are noise, and later visits vary more.
- Runners differ from hour to hour: attempts of one commit had slowest shards 100 s apart. Compare only attempts made in turns, on the same tests.

## Recommendations

1. Measure again before and after a change made for speed, with `npm run measure` and both builds in the same rounds. A change that does not show its gain is not kept for its promise.
2. If CI's time matters again, start from [#594](https://github.com/t00ls-dev/nautavo/pull/594) and measure the specs anew: its list of times is of these tests, and what is left to gain is in how evenly the longest files can be placed.
3. Tests: wait for the result itself, never for an amount of time; fix the clock wherever a date or the sun shows; and look for the cause of a failure before running it again.
4. If routes of 100,000 points turn out to matter, show the route first and place its arrows after: up to 2.1 s of the import, estimated and not tried.
5. Sending the pages compressed would save 17 kB in Plan and 104 kB in Help, by estimate. It touches a protection of the publication (`no-transform`), so it needs a decision of its own.
6. Repeating the complete CI on pull requests, up to three passes on one commit, was about half of all runner time (47%). The repeats also found several of the unstable tests, so fewer would trade protection: the maintainer decided to keep the three passes.
