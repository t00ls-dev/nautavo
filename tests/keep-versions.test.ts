// @vitest-environment node
import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  AFTER,
  BRIDGE,
  pass,
  publication,
  recordOf,
  type VersionsRecord,
} from './publication';

// Which files each deployment has over many publications, a rollback, a
// correction and what may go wrong (CONTRIBUTING.md, Publication): Deploy's own
// scripts on sites of a few files, against a server that has, as Cloudflare,
// only the files of the one live. Time passes by making its record older.
describe('the files of the versions replaced', () => {
  /** A commit for each letter. */
  const commitOf = (letter: string) =>
    letter.charCodeAt(0).toString(16).repeat(20);
  let dir: string;
  let server: Server;
  let origin: string;
  /** The version live, by its letter. */
  let live: string;
  /** What the server answers in place of a file, some times. */
  let instead: Map<
    string,
    { body?: string; status?: number; type?: string; times?: number }
  >;
  let asked: string[];
  const at = (...names: string[]) => path.join(dir, ...names);

  /** The build of a version: a file all have, one of its own and one it
   * shares with the version before. */
  async function build(letter: string, to: string) {
    await rm(at(to), { recursive: true, force: true });
    await mkdir(at(to, 'assets'), { recursive: true });
    /** One that it and the version after it have. */
    const shared = (code: number) =>
      `assets/part-${String(code).padStart(8, '0')}.css`;
    const code = letter.charCodeAt(0);
    const files = {
      _headers: '# Built for the Wrangler profile: prod\n',
      'plan.html': `page ${letter}`,
      'THIRD_PARTY_NOTICES.txt': 'notices'.padEnd(
        // The longest is an old one's.
        letter === 'a' ? 100 : 50,
        letter,
      ),
      'assets/base-00000000.js': 'base',
      [`assets/print-${letter.repeat(8)}.js`]: `print ${letter}`,
      [shared(code - 1)]: 'part',
      [shared(code)]: 'part',
    };
    for (const [name, contents] of Object.entries(files))
      await writeFile(at(to, name), contents);
  }
  const ownFiles = async (letter: string) => {
    await build(letter, 'own');
    return readdir(at('own/assets'));
  };
  const deploy = async (folder: string) => {
    await rm(at('site'), { recursive: true, force: true });
    await cp(at(folder), at('site'), { recursive: true });
  };
  const commits = async (folder: string) =>
    (await recordOf(at(folder))).versions.map(({ commit }) => commit);
  /** Changes the record of the site live. */
  const change = async (edit: (record: VersionsRecord) => void) => {
    const record = await recordOf(at('site'));
    edit(record);
    await writeFile(at('site/versions.json'), JSON.stringify(record));
  };
  const later = (hours: number) => change((record) => pass(record, hours));

  /** Makes the two sites of a publication of `next`, sending neither. */
  async function prepare(
    next: string,
    env: Record<string, string> = {},
    tries = 1,
  ) {
    const [own, after] = await Promise.all(
      [live, next].map(async (letter) => {
        await build(letter, `built/${letter}`);
        return {
          commit: commitOf(letter),
          site: at('built', letter),
          unrecorded: letter === 'a',
        };
      }),
    );
    const said = await publication(dir, origin, own, after, { env, tries });
    // Every file of the record is there as it says, and no other.
    for (const folder of [BRIDGE, AFTER]) {
      const { versions, files } = await recordOf(at(folder));
      expect((await readdir(at(folder, 'assets'))).sort()).toEqual(
        Object.keys(files),
      );
      expect(new Set(versions.flatMap(({ files }) => files))).toEqual(
        new Set(Object.keys(files)),
      );
    }
    return said;
  }
  async function publish(next: string, env?: Record<string, string>) {
    const said = await prepare(next, env);
    await deploy(AFTER);
    live = next;
    return said;
  }
  /** Publishes nothing: neither site has a record. */
  const refuses = async (
    reason: string,
    ...run: Parameters<typeof prepare>
  ) => {
    await expect(prepare(...run)).rejects.toThrow(reason);
    expect(await readdir(at(AFTER))).not.toContain('versions.json');
    expect(await readdir(at(BRIDGE))).not.toContain('versions.json');
  };
  const has = async (letter: string, folder = 'site') => {
    const there = await readdir(at(folder, 'assets'));
    return (await ownFiles(letter)).every((name) => there.includes(name));
  };

  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'keep-versions-'));
    server = createServer((request, response) => {
      const name = request.url!.slice(1);
      asked.push(name);
      const other = instead.get(name);
      if (other?.times !== undefined && --other.times < 0) instead.delete(name);
      else if (other)
        return void (other.status
          ? response
              .writeHead(other.status, {
                'Content-Type': other.type ?? 'text/html',
              })
              .end()
          : response.end(other.body));
      readFile(at('site', name)).then(
        (body) => response.end(body),
        () =>
          response
            .writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
            .end('Not found'),
      );
    });
    await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(async () => {
    server.close();
    server.closeAllConnections();
    await rm(dir, { recursive: true });
  });
  // A is live, published before there was any record.
  beforeEach(async () => {
    instead = new Map();
    asked = [];
    live = 'a';
    await build('a', 'site');
  });

  it('start with the version live and the next one, on a site with no record', async () => {
    await prepare('b');
    expect(await commits(BRIDGE)).toEqual(['a', 'b'].map(commitOf));
    expect(await commits(AFTER)).toEqual(['b', 'a'].map(commitOf));
    const [b, a] = (await recordOf(at(AFTER))).versions;
    expect(b.replacedAt).toBeNull();
    expect(Date.now() - Date.parse(a.replacedAt!)).toBeLessThan(60_000);
  });

  it('stay over many publications in a day, the same in both deployments', async () => {
    for (const next of 'bcdefg') await publish(next);
    for (const letter of 'abcdefg') expect(await has(letter)).toBe(true);
    const [bridge, after] = await Promise.all(
      [BRIDGE, AFTER].map((folder) => recordOf(at(folder))),
    );
    expect(bridge.files).toEqual(after.files);
    expect(bridge.notices).toEqual(after.notices);
    // Those of A, which hold what no later one does.
    expect(String(await readFile(at('site/THIRD_PARTY_NOTICES.txt')))).toBe(
      'notices'.padEnd(100, 'a'),
    );
    expect(String(await readFile(at('site/plan.html')))).toBe('page g');
  });

  it.each([
    [24, true],
    [24.5, false],
  ])('are there %s hours after it was replaced: %s', async (hours, there) => {
    await publish('b');
    await later(hours);
    await publish('c');
    expect(await has('a')).toBe(there);
  });

  it('leave 24 hours after each was replaced, but for what others have', async () => {
    await publish('b');
    await later(23);
    await publish('c');
    expect(await has('a')).toBe(true);
    await later(2);
    asked = [];
    await publish('d');
    expect(await commits('site')).toEqual(['d', 'c', 'b'].map(commitOf));
    expect(await has('b')).toBe(true);
    const there = await readdir(at('site/assets'));
    expect(there).not.toContain('print-aaaaaaaa.js');
    expect(there).toContain('part-00000097.css');
    expect(asked).not.toContain('assets/print-aaaaaaaa.js');
  });

  it('stay when a publication stops halfway and another follows', async () => {
    await publish('b');
    await prepare('c');
    await deploy(BRIDGE);
    // B is live still, with the files of C.
    await publish('d');
    expect(await commits('site')).toEqual(
      expect.arrayContaining(['d', 'c', 'b', 'a'].map(commitOf)),
    );
    for (const letter of 'abcd') expect(await has(letter)).toBe(true);
  });

  it('stay through a rollback and its correction, those of the version taken out too', async () => {
    await publish('b');
    await prepare('c');
    await cp(at(BRIDGE), at('rollback'), {
      recursive: true,
    });
    await publish('c');
    await deploy('rollback');
    live = 'b';
    for (const letter of 'abc') expect(await has(letter)).toBe(true);
    await later(20);
    await publish('d', { OVER: 'true' });
    for (const letter of 'abcd') expect(await has(letter)).toBe(true);
    // C counts from the correction, which is when the site last had it.
    await later(10);
    await publish('e');
    expect(await has('c')).toBe(true);
    expect(await commits('site')).not.toContain(commitOf('a'));
  });

  it('have the same version once, published again after it was taken out', async () => {
    await publish('b');
    await prepare('c');
    await deploy(BRIDGE);
    await publish('c');
    expect(await commits('site')).toEqual(['c', 'b', 'a'].map(commitOf));
  });

  it('are of the version live as it was, when it is built with other keys, also after a rollback', async () => {
    await publish('b');
    await publish('c');
    // One of C's files, by the name it had with the other key.
    const [name, old] = ['print-cccccccc.js', 'print-c0c0c0c0.js'];
    await rename(at('site/assets', name), at('site/assets', old));
    await change((record) => {
      record.files[old] = record.files[name];
      delete record.files[name];
      record.versions[0].files = record.versions[0].files.map((file) =>
        file === name ? old : file,
      );
    });
    await prepare('d', { OVER: 'true' });
    for (const folder of [BRIDGE, AFTER]) {
      const there = await readdir(at(folder, 'assets'));
      expect(there).toContain(old);
      expect(there).toContain(name);
    }
    // D is taken out, or never came; and then published again.
    await deploy(BRIDGE);
    for (const next of 'ed') {
      await publish(next);
      expect(await readdir(at('site/assets'))).toContain(old);
      for (const letter of 'abcd') expect(await has(letter)).toBe(true);
    }
  });

  it('leave with a version withdrawn', async () => {
    for (const next of 'bc') await publish(next);
    const { stderr } = await publish('d', {
      WITHDRAWN: `${commitOf('a').slice(0, 12)}, 1234567`,
    });
    expect(stderr).toContain('1234567 is not of a version kept');
    expect(stderr).not.toContain(commitOf('a').slice(0, 12));
    expect(await commits('site')).toEqual(['d', 'c', 'b'].map(commitOf));
    expect(await readdir(at('site/assets'))).not.toContain('print-aaaaaaaa.js');
    await refuses('WITHDRAWN_VERSIONS must be', 'e', { WITHDRAWN: 'all' });
  });

  it('give way at the limit from the one replaced first', async () => {
    for (const next of 'bc') await publish(next);
    await change(({ files }) => {
      files['print-aaaaaaaa.js'].bytes = 150_000_000;
    });
    expect((await publish('d')).stderr).toContain(
      `::warning::${commitOf('a')} passes the limit`,
    );
    expect(await commits('site')).toEqual(['d', 'c', 'b'].map(commitOf));
  });

  it('give way at the limit of their number too', async () => {
    await publish('b');
    // 1,993 more of A: with the 8 of the three, one too many.
    await change(({ versions, files }) => {
      for (let i = 0; i < 1993; i++) {
        const name = `part-${String(i).padStart(8, 'x')}.js`;
        files[name] = files['base-00000000.js'];
        versions[1].files.push(name);
      }
    });
    expect((await publish('c')).stderr).toContain('passes the limit');
    expect(await commits('site')).toEqual(['c', 'b'].map(commitOf));
  });

  describe('stop the publication, before anything is written,', () => {
    beforeEach(async () => {
      for (const next of 'bc') await publish(next);
    });
    const FILE = 'assets/print-aaaaaaaa.js';

    it.each([
      ['has other contents', { body: 'print x' }, 'not as it was built'],
      ['is a page', { body: '<!doctype html>' }, 'not as it was built'],
      ['is not there', { status: 404 }, '404'],
      ['is refused', { status: 503 }, '503'],
    ])('when a file %s', async (_, answer, reason) => {
      instead.set(FILE, answer);
      await refuses(reason, 'd');
      // Allowed once, it leaves out that version alone.
      expect((await prepare('d', { OVER: 'true' })).stderr).toContain(
        'has lost files.',
      );
      expect(await commits(AFTER)).toEqual(['d', 'c', 'b'].map(commitOf));
    });

    it.each([
      ['is refused', { status: 500 }, '500'],
      ['is not there', { status: 404, type: 'text/plain' }, '404'],
      ['is a page not found', { body: '<!doctype html>' }, 'JSON'],
      ['is cut', { body: '{"versions":[' }, 'JSON'],
      ['has no versions', { body: '{"versions":[],"files":{}}' }, 'notices'],
    ])('when the record %s', async (_, answer, reason) => {
      instead.set('versions.json', answer);
      await refuses(reason, 'd');
      expect((await prepare('d', { OVER: 'true' })).stderr).toContain(
        '::warning::No version before is kept',
      );
      expect(await commits(AFTER)).toEqual(['d', 'c'].map(commitOf));
    });

    it.each<[string, (record: VersionsRecord) => void, string]>([
      ['is of another version', ({ versions }) => versions.shift(), 'is of'],
      [
        'names a file out of the folder',
        ({ files }) => {
          files['../../plan-00000000.js'] = Object.values(files)[0];
        },
        'no such file',
      ],
      [
        'names a page',
        ({ files }) => {
          files['plan-00000000.html'] = Object.values(files)[0];
        },
        'no such file',
      ],
      [
        'has no digest for a file',
        ({ files }) => {
          files['print-aaaaaaaa.js'].sha256 = '';
        },
        'no such file',
      ],
      [
        'lacks a file of a version',
        ({ files }) => {
          delete files['print-aaaaaaaa.js'];
        },
        'not whole',
      ],
      [
        'has no time',
        ({ versions }) => {
          versions[2].replacedAt = 'yesterday';
        },
        'not whole',
      ],
      [
        'has other contents for a file of the next one',
        ({ files }) => {
          files['base-00000000.js'].bytes++;
        },
        'other contents now',
      ],
    ])('when the record %s', async (_, edit, reason) => {
      await change(edit);
      await refuses(reason, 'd');
    });

    it('when the notices are not those published', async () => {
      instead.set('THIRD_PARTY_NOTICES.txt', { body: 'others' });
      await refuses('not as they were published', 'd');
    });

    it('when the site does not answer', async () => {
      const there = origin;
      origin = 'http://127.0.0.1:1';
      try {
        await refuses('fetch failed', 'd');
      } finally {
        origin = there;
      }
    });
  });

  it('start again only on a site that says it has no record', async () => {
    instead.set('versions.json', { status: 404, type: 'text/html' });
    await refuses('404', 'b');
    instead.clear();
    expect((await prepare('b')).stderr).toContain('has no record yet');
  });

  it('are asked for no more once a version lost one', async () => {
    for (const next of 'bc') await publish(next);
    // A alone has 40 more, and none is there.
    await change(({ versions, files }) => {
      for (let i = 0; i < 40; i++) {
        const name = `part-${String(i).padStart(8, 'x')}.js`;
        files[name] = files['base-00000000.js'];
        versions[2].files.push(name);
      }
    });
    asked = [];
    await prepare('d', { OVER: 'true' });
    expect(await commits(AFTER)).toEqual(['d', 'c', 'b'].map(commitOf));
    expect(asked.filter((name) => name.includes('xx')).length).toBeLessThan(5);
  });

  it('take no time from a clock ahead of this one', async () => {
    await publish('b');
    await later(-48);
    await publish('c');
    const [, , a] = (await recordOf(at('site'))).versions;
    expect(Date.parse(a.replacedAt!)).toBeLessThanOrEqual(Date.now());
  });

  it('are asked for again after a passing problem', async () => {
    await publish('b');
    instead.set('versions.json', { status: 503, times: 1 });
    await prepare('c', {}, 2);
    expect(await commits(AFTER)).toEqual(['c', 'b', 'a'].map(commitOf));
  }, 30_000);
});
