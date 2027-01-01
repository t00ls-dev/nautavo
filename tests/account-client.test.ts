import { describe, expect, it } from 'vitest';
import { readableExport, refusal, retryWait } from '../src/account-client';
import { setLanguage, translate, translatedLanguages } from '../src/i18n';
import { parseLibraryBackup } from '../src/saved-routes';
import { syncEntry } from '../src/sync';
import { widgetSize } from '../src/turnstile';
import { favorite, record, uuid } from './library-fixture';

describe("the account's answers", () => {
  it('say what each refusal means, in every language', () => {
    const said = [
      refusal(400, 'INVALID_OTP', null),
      refusal(400, 'OTP_EXPIRED', null),
      refusal(403, 'TOO_MANY_ATTEMPTS', null),
      refusal(429, undefined, 900_000),
      refusal(429, undefined, null),
      refusal(429, undefined, 900_000, 'Too many codes were requested.'),
      refusal(429, undefined, null, 'Too many codes were requested.'),
      refusal(401, undefined, null),
      refusal(403, undefined, null),
      refusal(503, undefined, null),
      refusal(500, undefined, null),
    ];
    expect(said).toEqual([
      'Wrong code. Check it and try again.',
      'This code has expired. Ask for a new one.',
      'Too many tries. Ask for a new code.',
      // The time only when the answer says it.
      'Too many attempts. Try again in 15 min.',
      'Too many attempts. Try again later.',
      'Too many codes were requested. Try again in 15 min.',
      'Too many codes were requested. Try again later.',
      'Your session ended. Sign in again.',
      'The check did not pass. Try again.',
      'The code could not be sent. Try again later.',
      'Something went wrong. Try again.',
    ]);
    for (const language of translatedLanguages) {
      setLanguage(language);
      for (const message of said)
        expect(translate(message, language), message).not.toBe(message);
    }
    setLanguage('en-US');
  });

  it.each([
    ['Retry-After', { 'Retry-After': '900' }, 900_000],
    ["Better Auth's X-Retry-After", { 'X-Retry-After': '3600' }, 3_600_000],
    ['both', { 'Retry-After': '30', 'X-Retry-After': '60' }, 30_000],
    [
      'an unreadable one and a valid one',
      { 'Retry-After': 'soon', 'X-Retry-After': '60' },
      60_000,
    ],
    ['none', {}, null],
    ['an empty one', { 'Retry-After': '' }, null],
    ['zero', { 'Retry-After': '0' }, null],
    ['a negative one', { 'X-Retry-After': '-5' }, null],
    ['a fraction', { 'Retry-After': '1.5' }, null],
    ['a date', { 'Retry-After': 'Sat, 19 Dec 2026 12:00:00 GMT' }, null],
    ['over a day', { 'Retry-After': '99999999' }, null],
  ])('give the time to wait with %s', (_, headers, wait) => {
    expect(retryWait(new Headers(headers))).toBe(wait);
  });

  it('say a code was just sent, in both languages', () => {
    const said = refusal(429, 'CODE_WAIT', 30_000);
    expect(said).toBe('A code was sent to this email less than a minute ago.');
    expect(
      [said, 'New code in 60s', 'New code in 9s.'].map((text) =>
        translate(text, 'pt-BR'),
      ),
    ).toEqual([
      'Um código foi enviado para este e-mail há menos de um minuto.',
      'Novo código em 60s',
      'Novo código em 9s.',
    ]);
  });

  it('make the export a backup that imports, with the account and its deletion marks', () => {
    const route = record();
    const place = favorite();
    const { text, unreadable } = readableExport({
      exportedAt: '2026-12-09T08:00:00.000Z',
      account: {
        email: 'ana@example.com',
        createdAt: '2026-12-01T08:00:00.000Z',
      },
      sessions: [
        {
          createdAt: '2026-12-09T07:00:00.000Z',
          expiresAt: '2027-01-08T07:00:00.000Z',
        },
      ],
      synced: {
        encoding: 'nautavo-library entry as JSON, raw DEFLATE, base64url',
        entries: [
          syncEntry('route', route),
          syncEntry('favorite', place),
          syncEntry('route', {
            id: uuid(9),
            deleted: true,
            changedAt: '2026-12-08T08:00:00.000Z',
          }),
        ],
      },
    });
    const data = JSON.parse(text) as Record<string, unknown>;
    expect(data).toMatchObject({
      format: 'nautavo-library',
      account: { email: 'ana@example.com' },
      sessions: [{ createdAt: '2026-12-09T07:00:00.000Z' }],
      deleted: [
        { id: uuid(9), kind: 'route', changedAt: '2026-12-08T08:00:00.000Z' },
      ],
    });
    const library = parseLibraryBackup(text);
    expect(library.routes.map((r) => [r.id, r.name])).toEqual([
      [route.id, route.name],
    ]);
    expect(library.favorites.map((f) => [f.id, f.name])).toEqual([
      [place.id, place.name],
    ]);
    // All read: nothing kept raw, nothing to say.
    expect(unreadable).toBe(0);
    expect(data).not.toHaveProperty('unreadable');
  });

  it('keep an entry this version cannot read as the account stores it, and count it', () => {
    const route = record();
    const garbled = {
      id: uuid(7),
      kind: 'route' as const,
      changedAt: '2026-12-08T09:00:00.000Z',
      deleted: false,
      body: 'bm90IGRlZmxhdGU',
    };
    const otherId = { ...syncEntry('favorite', favorite()), id: uuid(8) };
    const encoding = 'nautavo-library entry as JSON, raw DEFLATE, base64url';
    const { text, unreadable } = readableExport({
      exportedAt: '2026-12-09T08:00:00.000Z',
      account: {
        email: 'ana@example.com',
        createdAt: '2026-12-01T08:00:00.000Z',
      },
      sessions: [],
      synced: {
        encoding,
        entries: [syncEntry('route', route), garbled, otherId],
      },
    });
    expect(unreadable).toBe(2);
    const data = JSON.parse(text) as Record<string, unknown>;
    // The body that does not inflate and the one naming another id, as sent.
    expect(data.unreadable).toEqual({ encoding, entries: [garbled, otherId] });
    // The readable route is still a backup entry that imports.
    const library = parseLibraryBackup(text);
    expect(library.routes.map((r) => r.id)).toEqual([route.id]);
    expect(library.favorites).toEqual([]);
  });
});

it("chooses Turnstile's compact widget where the full one does not fit", () => {
  expect(widgetSize(300)).toBe('normal');
  expect(widgetSize(264)).toBe('compact');
});
