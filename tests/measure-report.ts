import type { Sent } from './measure-network';

// What the measured visits (measure.ts) say: the median of their rounds, how
// much they vary, and how far apart two halves of the same rounds are. Two
// versions no further apart than that are the same, as far as this can tell.

/** One visit: its times in milliseconds and what the site sent. */
export interface Result {
  site: string;
  /** The device and what the browser had of the site. */
  conditions: string;
  visit: string;
  round: number;
  times: Record<string, number>;
  files: Sent[];
}

/** The value `at` of the way through `values`, between the two nearest. */
function quantile(values: readonly number[], at: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const i = (sorted.length - 1) * at;
  const [low, high] = [sorted[Math.floor(i)], sorted[Math.ceil(i)]];
  return low + (high - low) * (i % 1);
}
const ms = (n: number) =>
  Math.round(n).toLocaleString('en-US').replace('-0', '0');
const kb = (bytes: number) => (bytes / 1000).toFixed(1);

/** The results that `of` gives the same name, in the order they came. */
function grouped(
  results: readonly Result[],
  of: (r: Result) => string,
): [string, Result[]][] {
  const groups = new Map<string, Result[]>();
  for (const r of results) groups.set(of(r), [...(groups.get(of(r)) ?? []), r]);
  return [...groups];
}
/** A table with a row for each visit of each site, its cells by `of`. */
const table = (
  results: readonly Result[],
  columns: readonly string[],
  of: (same: Result[]) => string[],
) =>
  [
    ['Visit', 'Site', ...columns],
    ['---', '---', ...columns.map(() => '---:')],
    ...grouped(results, ({ visit, site }) => `${visit} | ${site}`).map(
      ([name, same]) => [name, ...of(same)],
    ),
  ]
    .map((cells) => `| ${cells.join(' | ')} |`)
    .join('\n');

const KINDS = ['html', 'javascript', 'css'];
const ofKind = (kind: string) => (file: Sent) =>
  kind === 'other'
    ? !KINDS.some((k) => file.type.includes(k))
    : file.type.includes(kind);
const sum = (files: Sent[], of: 'bytes' | 'size' = 'bytes') =>
  files.reduce((total, file) => total + file[of], 0);
/** What each visit downloads; a range where its rounds differ. */
const downloads = (results: readonly Result[]) =>
  table(
    results,
    [
      'Total kB',
      'HTML',
      'JavaScript',
      'CSS',
      'Other',
      'JavaScript, decoded',
      'Answers',
    ],
    (same) => {
      const cell = (of: (files: Sent[]) => string) => [
        ...new Set(same.map(({ files }) => of(files))),
      ];
      return [
        cell((files) => kb(sum(files))),
        ...[...KINDS, 'other'].map((kind) =>
          cell((files) => kb(sum(files.filter(ofKind(kind))))),
        ),
        cell((files) => kb(sum(files.filter(ofKind('javascript')), 'size'))),
        cell((files) => String(files.length)),
      ].map((values) => {
        const sorted = values.sort((a, b) => Number(a) - Number(b));
        return sorted.length > 1
          ? `${sorted[0]} to ${sorted.at(-1)}`
          : values[0];
      });
    },
  );

/** Every moment of a visit, in the order a person meets them. */
const MOMENTS = [
  'text',
  'words',
  'largest',
  'usable',
  'list',
  'route',
  'found',
  'map',
  'moved',
  'parts',
  'shown',
  'blocked',
];
/** A table of `of` for each moment the visits have; one that a visit never
 * came to is said to be missing, not left out of the others. */
function moments(results: readonly Result[], of: (taken: number[]) => string) {
  const columns = MOMENTS.filter((m) =>
    results.some(({ times }) => m in times),
  );
  return table(results, columns, (same) =>
    columns.map((moment) => {
      const expected = results.some(
        ({ visit, times }) => visit === same[0].visit && moment in times,
      );
      if (!expected) return '';
      const taken = same
        .filter(({ times }) => Number.isFinite(times[moment]))
        .map(({ times }) => times[moment]);
      const never = same.length - taken.length;
      if (!taken.length) return 'never';
      return `${of(taken)}${never ? `, never in ${never} of ${same.length}` : ''}`;
    }),
  );
}
/** The median and, around it, the middle half of the rounds. */
const typical = (taken: number[]) =>
  `${ms(quantile(taken, 0.5))} (${ms(quantile(taken, 0.25))} to ${ms(quantile(taken, 0.75))})`;
/** How far apart the medians of the even and the odd rounds are. */
function apart(taken: number[]): string {
  const [even, odd] = [0, 1].map((half) =>
    taken.filter((_, i) => i % 2 === half),
  );
  if (!odd.length) return '';
  return ms(Math.abs(quantile(even, 0.5) - quantile(odd, 0.5)));
}

/**
 * How much later each moment comes than in the first site, round by round:
 * the median of the differences and their middle half.
 */
function later(results: readonly Result[]): string {
  const [{ site: base }] = results;
  const pairs = results
    .filter(({ site }) => site !== base)
    .flatMap((r) => {
      const pair = results.find(
        ({ site, visit, round }) =>
          site === base && visit === r.visit && round === r.round,
      );
      if (!pair) return [];
      const times = Object.fromEntries(
        Object.entries(r.times).map(([name, at]) => [
          name,
          at - pair.times[name],
        ]),
      );
      return [{ ...r, site: `${r.site} less ${base}`, times }];
    });
  return pairs.length ? moments(pairs, typical) : 'One site alone.';
}

/** The report of `results`, in Markdown, under what `about` says of them. */
export const reportOf = (results: readonly Result[], about: string[]) =>
  `${[
    '# What a visit downloads and how long it takes',
    about.map((line) => `- ${line}.`).join('\n'),
    ...grouped(results, ({ conditions }) => conditions).flatMap(
      ([conditions, all]) => [
        `## ${conditions}`,
        `Downloaded, in kB (1,000 bytes) of the bodies as sent:`,
        downloads(all),
        'When each moment comes, in ms: the median and the middle half of the rounds:',
        moments(all, typical),
        'How much later than in the first site, in the same round:',
        later(all),
        'How far apart the medians of the even and the odd rounds are, in ms:',
        moments(all, apart),
      ],
    ),
  ].join('\n\n')}\n`;
