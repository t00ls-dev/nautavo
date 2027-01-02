import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  codeOf,
  isClearCode,
  syncedLine,
  syncNote,
} from '../src/account-words';
import { emailLanguage } from '../src/account-email';
import { translate } from '../src/i18n';
import type { SyncAccount } from '../src/saved-routes';
import type { SyncOutcome, SyncReason } from '../src/sync';

// What My account says of the sync, from the device's record and what the
// page knows of its own syncs (docs/ACCOUNTS.md).

const EARLIER = '2026-12-20T12:00:00.000Z';
const AT = '2026-12-20T12:05:00.000Z';
const LATER = '2026-12-20T12:10:00.000Z';
const account = (lastSync?: string): SyncAccount => ({
  id: 'account',
  active: true,
  cursor: '',
  ...(lastSync ? { lastSync } : {}),
});
const ended = (reason?: SyncReason): SyncOutcome => ({
  state: reason ? 'unconfirmed' : 'done',
  ...(reason ? { reason } : {}),
  at: AT,
  onlyHere: [],
});

beforeAll(() => {
  vi.useFakeTimers({ now: new Date(LATER) });
});
afterAll(() => {
  vi.useRealTimers();
});

it.each([
  ['zh-TW,zh;q=0.9', 'zh-Hant'],
  ['zh-CN,zh;q=0.9', 'zh-Hans'],
])('writes the emails of a browser in %s in %s', (asked, language) => {
  expect(emailLanguage(asked)).toBe(language);
});

describe("the sync's line", () => {
  const line = (known: SyncAccount, outcome: SyncOutcome, syncing = false) =>
    syncedLine(known, outcome, syncing).text;

  it('says it is syncing only while the page is at it', () => {
    expect(line(account(AT), ended(), true)).toBe('Syncing…');
    const none: SyncOutcome = { state: 'pending', onlyHere: [] };
    expect(line(account(), none)).toBe('Not synced yet');
    expect(line(account(AT), none)).toMatch(/^Last synced at /);
  });

  it('shows another tab only while the lock is verified, with an alert', () => {
    const outcome = ended('other-tab');
    expect(syncedLine(account(AT), outcome, false, true)).toEqual({
      text: 'Sync active in another tab',
      icon: 'alert',
    });
    expect(syncedLine(account(AT), outcome, true, true).text).toBe('Syncing…');
    expect(line(account(AT), outcome)).toMatch(/^Last synced at /);
    expect(translate('Sync active in another tab', 'pt-BR')).toBe(
      'Sincronização ativa em outra aba',
    );
  });

  it("confirms only the time of this page's own whole sync", () => {
    expect(line(account(AT), ended())).toMatch(/^Synced at /);
    expect(line(account(LATER), ended())).toMatch(/^Last synced at /);
    for (const reason of ['failed', 'limited', 'other-tab', 'changes'] as const)
      expect(line(account(EARLIER), ended(reason))).toMatch(/^Last synced at /);
  });
});

describe("Sync now's note", () => {
  it('says why a sync left something unconfirmed, in every language', () => {
    const words = {
      failed: [
        'Did not finish. Try again.',
        'Não terminou. Tente de novo.',
        'No terminó. Inténtalo de nuevo.',
        'Non terminé. Réessayez.',
        'Nicht abgeschlossen. Versuche es erneut.',
        'Non completato. Riprova.',
        'Niet voltooid. Probeer het opnieuw.',
        '完了しませんでした。もう一度お試しください。',
        '未完成。请重试。',
        '未完成。請重試。',
        'ทำไม่เสร็จ ลองอีกครั้ง',
        'Не завершено. Повторите попытку.',
        '완료하지 못했습니다. 다시 시도하세요.',
        'Tidak selesai. Coba lagi.',
      ],
      limited: [
        'Too many requests. Try later.',
        'Muitos pedidos. Tente depois.',
        'Demasiadas solicitudes. Inténtalo más tarde.',
        'Trop de demandes. Réessayez plus tard.',
        'Zu viele Anfragen. Versuche es später.',
        'Troppe richieste. Riprova più tardi.',
        'Te veel verzoeken. Probeer het later.',
        'リクエストが多すぎます。しばらくしてからお試しください。',
        '请求过多。请稍后再试。',
        '請求過多。請稍後再試。',
        'คำขอมากเกินไป ลองใหม่ภายหลัง',
        'Слишком много запросов. Повторите позже.',
        '요청이 너무 많습니다. 나중에 시도하세요.',
        'Terlalu banyak permintaan. Coba nanti.',
      ],
      'other-tab': [
        'Another tab was syncing',
        'Outra aba estava sincronizando',
        'Otra pestaña estaba sincronizando',
        'Un autre onglet synchronisait',
        'Ein anderer Tab hat synchronisiert',
        "Un'altra scheda stava sincronizzando",
        'Een ander tabblad was aan het synchroniseren',
        '別のタブが同期していました',
        '另一个标签页刚才在同步',
        '另一個分頁剛才在同步',
        'แท็บอื่นกำลังซิงค์อยู่',
        'Синхронизация шла в другой вкладке',
        '다른 탭에서 동기화하고 있었습니다',
        'Tab lain sedang menyinkronkan',
      ],
      changes: [
        'Some changes not synced',
        'Há alterações não sincronizadas',
        'Hay cambios sin sincronizar',
        'Modifications non synchronisées',
        'Einige Änderungen nicht synchronisiert',
        'Alcune modifiche non sincronizzate',
        'Sommige wijzigingen niet gesynchroniseerd',
        '一部の変更が同期されていません',
        '部分更改未同步',
        '部分變更未同步',
        'การเปลี่ยนแปลงบางส่วนยังไม่ซิงค์',
        'Не все изменения синхронизированы',
        '일부 변경 사항이 동기화되지 않음',
        'Sebagian perubahan belum disinkronkan',
      ],
    } satisfies Record<
      SyncReason,
      [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
      ]
    >;
    for (const [
      reason,
      [en, pt, es, fr, de, it, nl, ja, zhHans, zhHant, th, ru, ko, idID],
    ] of Object.entries(words)) {
      const note = syncNote(
        account(EARLIER),
        ended(reason as SyncReason),
        false,
      );
      expect(note).toBe(en);
      expect(translate(en, 'pt-BR')).toBe(pt);
      expect(translate(en, 'es')).toBe(es);
      expect(translate(en, 'fr-FR')).toBe(fr);
      expect(translate(en, 'de-DE')).toBe(de);
      expect(translate(en, 'it-IT')).toBe(it);
      expect(translate(en, 'nl-NL')).toBe(nl);
      expect(translate(en, 'ja-JP')).toBe(ja);
      expect(translate(en, 'zh-Hans')).toBe(zhHans);
      expect(translate(en, 'zh-Hant')).toBe(zhHant);
      expect(translate(en, 'th-TH')).toBe(th);
      expect(translate(en, 'ru-RU')).toBe(ru);
      expect(translate(en, 'ko-KR')).toBe(ko);
      expect(translate(en, 'id-ID')).toBe(idID);
    }
  });

  it('has nothing to say after a whole sync, of this page or a later one', () => {
    expect(syncNote(account(AT), ended(), false)).toBeNull();
    expect(syncNote(account(LATER), ended('other-tab'), false)).toBeNull();
    expect(syncNote(account(), ended('other-tab'), false)).not.toBeNull();
  });

  it('needs a connection first of all', () => {
    expect(syncNote(account(AT), ended(), true)).toBe('Needs a connection');
    expect(syncNote(account(), ended('failed'), true)).toBe(
      'Needs a connection',
    );
  });
});

describe("A code's field keeps", () => {
  it.each([
    ['', ''],
    ['012', '012'],
    ['0123456', '012345'],
    ['012 345', '012345'],
    ['01a 345', '01345'],
    ['no digits', ''],
    ['Expires in 10 minutes.\n012345\n', '012345'],
    ['1234567 012345', '012345'],
  ])('the digits of %j', (typed, code) => {
    expect(codeOf(typed)).toBe(code);
  });
});

describe('whether the text entered can be only one code', () => {
  it.each([
    '012345',
    ' 012 345\n',
    '0 1 2 3 4 5',
    '012\u202f345',
    '\ufeff\u200b012345\u200b',
    '012-345',
    '012\u2013345',
    '012345 is your Nautavo verification code',
    'It expires in 10 minutes: 012345.',
    'Your code is 012 345.',
  ])('yes: %j', (text) => {
    expect(isClearCode(text)).toBe(true);
  });
  it.each([
    '',
    '01234',
    '0123456',
    '1234567890',
    '012345678901',
    '012345 987654',
    '012345\n012345',
    'Codes: 012345, 987654 and 555555',
    '012 345 678',
    '012 345 987 654',
    '012345, or 987 654',
    '012345, call 5551234567',
    '10 min, 2026',
    '12.345,6',
    '01632 960123',
    '0171-123456',
    '+49 (30) 123456',
    '012345-67',
    '012345\u200b67',
    'R$ 123456,78',
    '10:30 012345',
    '27-12-26',
    '2026-12',
    'Dec 10 2026',
    '10:30:45',
  ])('no: %j', (text) => {
    expect(isClearCode(text)).toBe(false);
  });
});
