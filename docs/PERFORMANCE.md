# Performance, resources and CI: the audit of December 2026

The December 2026 audit measured how quickly Nautavo responds and where GitHub Actions spends time. This report records the findings and the changes that followed. The audit used synthetic tracks and routes. [Audit issue #551](https://github.com/t00ls-dev/nautavo/issues/551) and [testing methods](TESTING.md).

## In short

- A link's first route waited 0.9 s for nothing. It no longer does ([#583](https://github.com/t00ls-dev/nautavo/pull/583)).
- On a simulated slow phone, importing 100,000 points went from 12.5 s to 9.5 s, with status visible during the read. [#590](https://github.com/t00ls-dev/nautavo/pull/590)
- Switching to Saved took 69 ms with three routes and 245 ms with 500 routes on the simulated slow phone.
- CI took 6.7 minutes, decided by its slowest browser shard. With the tests of 2026-12-28 it took 8.2, and dividing the specs by their measured time made it some 35 s shorter, but missed two of the limits set before measuring, so it was not merged ([#594](https://github.com/t00ls-dev/nautavo/pull/594)).
- Nine of 105 CI attempts failed for causes independent of the change being checked. The unstable tests whose cause was reproduced were corrected in [#588](https://github.com/t00ls-dev/nautavo/pull/588), [#591](https://github.com/t00ls-dev/nautavo/pull/591) and [#593](https://github.com/t00ls-dev/nautavo/pull/593), which also corrects a fault of the app.

## Method

Code `d31a325` (2026-12-27), each correction compared with the commit before it, in the same rounds. A 4-core, 8 GB machine with headless Chromium 158 and software map drawing; CI on `ubuntu-latest` with 161. The slow phone is 390 by 844 px with a 4 times slower processor (and, for loading, 1.6 Mbit/s and 150 ms latency); the computer is 1280 by 800 px. Every service is made up and answers at once. CI figures come from 105 attempts. Times are medians.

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

### Changes made

| Change                                                                                        | Effect                                                                                                                                                                                                                                  |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A link's first route is asked at once ([#583](https://github.com/t00ls-dev/nautavo/pull/583)) | Route ready 0.7 to 0.9 s sooner; the map can draw up to 354 ms later when the route arrives before its files. It exposed a route shown before units and speed were read, fixed in [#593](https://github.com/t00ls-dev/nautavo/pull/593) |
| One walk over each GPX and TCX point ([#590](https://github.com/t00ls-dev/nautavo/pull/590))  | 100,000 points: 12.5 s to 9.5 s on the slow phone; 36,000-point activity: 5.6 s to 4.5 s; same results in Chromium, Firefox and WebKit                                                                                                  |

## CI

A run took 404 s, ended by its slowest browser shard (1.35 times the average) in every attempt. Dividing specs by measured time ([#594](https://github.com/t00ls-dev/nautavo/pull/594), ten paired attempts) gave a 41 s shorter slowest shard, but missed two limits set beforehand (slowest shard over average 1.25 against 1.20; shard runner time 2.1% more against 2%), so it was not merged.

Flaky failures came from reading a time or result before it was ready, pressing before the page answers, leftover work of an earlier page, the shared local database held by another worker and the real clock (midnight UTC, sunrise). Four failures that happened once stayed unexplained: a long press on the map (`mobile-tools`), the self-running robot check (`dev-mode`), `live-version` and a change from another tab (`sync`).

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
