import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { expect, it } from 'vitest';
import { readRepoFile, repoPath, trackedTextFiles } from './repo-files';

// The agent instructions (AGENTS.md): a root every agent tool reads in full,
// and the documents of docs/agents/ it sends to.

/** The root's limit, below the 32 KiB some agent tools read of it. */
const ROOT_BYTES = 24 * 1024;
const DOCS = readdirSync(repoPath('docs/agents'))
  .filter((file) => file.endsWith('.md'))
  .map((file) => `docs/agents/${file}`);

/** The relative Markdown links of a file, resolved from the repository root. */
const links = (file: string): string[] =>
  [...readRepoFile(file).matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)]
    .map((match) => match[1])
    .filter((target) => !/^[a-z]+:/.test(target))
    .map((target) => normalize(join(dirname(file), target)));

it('keeps AGENTS.md within the bytes every agent tool reads', () => {
  expect(Buffer.byteLength(readRepoFile('AGENTS.md'), 'utf8')).toBeLessThan(
    ROOT_BYTES + 1,
  );
});

it('keeps CLAUDE.md an import of AGENTS.md only', () => {
  expect(readRepoFile('CLAUDE.md').trim()).toBe('@AGENTS.md');
});

it('links every document of docs/agents/ from AGENTS.md', () => {
  const linked = new Set(links('AGENTS.md'));
  expect(DOCS.filter((doc) => !linked.has(doc))).toEqual([]);
});

it('points only at files that exist', () => {
  const broken = ['AGENTS.md', ...DOCS].flatMap((file) =>
    links(file)
      .filter((target) => !existsSync(repoPath(target)))
      .map((target) => `${file}: ${target}`),
  );
  const cited = trackedTextFiles().flatMap((file) =>
    [...readRepoFile(file).matchAll(/docs\/agents\/[A-Z]+\.md/g)]
      .map((match) => match[0])
      .filter((target) => !existsSync(repoPath(target)))
      .map((target) => `${file}: ${target}`),
  );
  expect([...broken, ...cited]).toEqual([]);
});

/** The sections that moved from AGENTS.md to docs/agents/ (2026-12). */
const MOVED = [
  'Purpose and scope',
  'Where changes belong',
  'Contracts to preserve',
  'Network behavior and privacy',
  'Guided navigation',
  'Accounts',
  'Interface, text and assets',
  'Repository language and README scope',
  'Local validation',
  'Hosting and publication',
];
/** A heading's anchor as GitHub writes it. */
const anchor = (heading: string): string =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N} -]/gu, '')
    .replace(/ /g, '-');

it('cites no section that moved out of AGENTS.md', () => {
  // The root file named with a moved section, even across comment lines, or a
  // link to the anchor it had there.
  const words = (name: string) =>
    name.split(' ').join('\\s+(?:\\/\\/|--|#|\\*)?\\s*');
  const old = new RegExp(
    `AGENTS\\.md(?:,\\s+(?:\\/\\/|--|#|\\*)?\\s*(?:${MOVED.map(words).join('|')})|#(?:${MOVED.map(anchor).join('|')}))`,
  );
  const cited = trackedTextFiles().filter((file) =>
    old.test(readRepoFile(file)),
  );
  expect(cited).toEqual([]);
});

it('links only to headings that docs/agents/ has', () => {
  const missing = trackedTextFiles()
    .filter((file) => file.endsWith('.md'))
    .flatMap((file) =>
      [
        ...readRepoFile(file).matchAll(
          /\]\(([^)\s]*docs\/agents\/[A-Z]+\.md)#([^)\s]+)\)/g,
        ),
      ].map(([, target, hash]) => ({
        link: `${file}: ${target}#${hash}`,
        doc: normalize(join(dirname(file), target)),
        hash,
      })),
    )
    .filter(
      ({ doc, hash }) =>
        !readRepoFile(doc)
          .split('\n')
          .some(
            (line) =>
              /^#+ /.test(line) && anchor(line.replace(/^#+ /, '')) === hash,
          ),
    )
    .map(({ link }) => link);
  expect(missing).toEqual([]);
});
