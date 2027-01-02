// @vitest-environment node
import { execFile } from 'node:child_process';
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { getMigrations } from 'better-auth/db/migration';
import { unstable_readConfig } from 'wrangler';
import { codeKey, createAuth, exportKey, syncKey } from '../src/auth';
import {
  DELETION_CODE_PATH,
  DELETION_CONFIRM_PATH,
  DELETION_PATH,
  EXPORT_PATH,
  TURNSTILE_HEADER,
} from '../src/account-format';
import { LOGO_PATH, NAVI_PATH, RESEND_URL } from '../src/account-email';
import { consume, limitKey, LIMITS } from '../src/rate-limit';
import {
  ACCOUNT_BYTES,
  ACCOUNT_ROWS,
  base64Bytes,
  CLOCK_SLACK_MS,
  ENTRY_BYTES,
  SYNC_PATH,
  type SyncEntry,
  type SyncPage,
  type SyncReply,
} from '../src/sync-format';
import { RESERVE_BYTES } from '../src/sync-server';
import { CLEANUP, cleanUp } from '../src/account-cleanup';
import { DailyCount, FLUSH_EVERY, untilNextDay } from '../src/daily-count';
import worker from '../src/worker';
import previewWorker from '../src/worker-preview';
import {
  ask,
  askCode,
  askDeletionCode,
  confirmDeletion,
  count,
  ctx,
  deleteWith,
  emailOf,
  env,
  lastCode,
  mocks,
  PASS,
  passCodeWait,
  resetAccounts,
  sent,
  signedIn,
  signIn,
  startAccounts,
  stopAccounts,
  turnstileForms,
  userId,
} from './account-harness';
import { onPreview } from './preview-env';
import { readRepoFile } from './repo-files';
import { siteProfile } from '../config/profile';
import { publicFiles } from '../config/site-files';

beforeAll(startAccounts, 60_000);
afterAll(stopAccounts);
beforeEach(resetAccounts);

const ROUTE = '0b6f1a52-7c1e-4f6a-9a3e-2d5b8c4e1f70';
const FAVORITE = '5e2d9c41-3b7a-4c8e-8f1d-6a0b2e9c7d35';
const GONE = '9a4c7e13-1d2b-4e5f-a6b7-c8d9e0f1a2b3';
/** A time a few seconds into 2026-12-01, before every test's clock. */
const at = (second: number) =>
  new Date(Date.UTC(2026, 11, 1, 12, 0, second)).toISOString();
/** A body that holds `bytes` bytes (base64url text of zeros). */
const bodyOf = (bytes: number) => 'A'.repeat(Math.ceil((bytes * 4) / 3));
/** A change as a device sends it, a route's by default. */
const entry = (id: string, change: Partial<SyncEntry> = {}): SyncEntry => ({
  id,
  kind: 'route',
  changedAt: at(1),
  deleted: false,
  body: 'AAAA',
  ...change,
});
/** A deletion mark as a device sends it. */
const mark = (id: string, changedAt = at(1)): SyncEntry => ({
  id,
  kind: 'route',
  changedAt,
  deleted: true,
});
const push = (cookie: string, changes: SyncEntry[]) =>
  ask(SYNC_PATH, { body: { changes }, cookie });
const pull = (after: string, cookie?: string) =>
  ask(`${SYNC_PATH}?after=${encodeURIComponent(after)}`, {
    ...(cookie ? { cookie } : {}),
  });
const page = async (cookie: string, after = '') =>
  (await (await pull(after, cookie)).json()) as SyncPage;
const results = async (cookie: string, changes: SyncEntry[]) =>
  ((await (await push(cookie, changes)).json()) as SyncReply).results;
const statuses = async (cookie: string, changes: SyncEntry[]) =>
  (await results(cookie, changes)).map((result) => result.status);

describe('account routes', () => {
  it('answer 404 where accounts are off, as in prod until launch', async () => {
    for (const path of ['/api/auth/get-session', EXPORT_PATH]) {
      const response = await ask(path, { on: { ...env, ACCOUNTS: 'off' } });
      expect(response.status).toBe(404);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    }
    const response = await askCode('ana@example.com');
    expect(response.status).toBe(200);
  });

  it('sign in with a 6-digit code by email, keeping no IP or browser', async () => {
    const response = await askCode('Ana@Example.com');
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Security-Policy')).toContain(
      "default-src 'none'",
    );
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toEqual(['ana@example.com']);
    expect(sent[0].subject).toBe(
      `${lastCode()} is your Nautavo verification code`,
    );
    // The code is never stored as sent.
    const stored = await env.DB.prepare(
      'SELECT value FROM verification',
    ).first<{ value: string }>();
    expect(stored!.value).not.toContain(lastCode());
    const signed = await signIn('ana@example.com', lastCode());
    expect(signed.status).toBe(200);
    const cookie = signed.headers.get('Set-Cookie')!;
    expect(cookie).toMatch(/^__Secure-better-auth\.session_token=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Max-Age=2592000/);
    expect(cookie).toMatch(/Path=\/api(;|$)/);
    const session = await env.DB.prepare(
      'SELECT ipAddress, userAgent FROM session',
    ).first();
    expect(session).toEqual({ ipAddress: null, userAgent: null });
    const current = await ask('/api/auth/get-session', {
      cookie: cookie.split(';')[0],
    });
    expect(
      ((await current.json()) as { user: { email: string } }).user.email,
    ).toBe('ana@example.com');
    // Signing out clears the same cookie and ends the session.
    const out = await ask('/api/auth/sign-out', {
      body: {},
      cookie: cookie.split(';')[0],
    });
    expect(out.headers.get('Set-Cookie')).toMatch(
      /Max-Age=0.*Path=\/api|Path=\/api.*Max-Age=0/,
    );
    expect(await count('session')).toBe(0);
  });

  it('write the email in Spanish for any country that speaks it', async () => {
    await ask('/api/auth/email-otp/send-verification-otp', {
      body: { email: 'ana@example.com', type: 'sign-in' },
      headers: {
        [TURNSTILE_HEADER]: PASS,
        'Accept-Language': 'es-MX,es;q=0.9',
      },
    });
    expect(sent[0].subject).toBe(
      `${lastCode()} es tu código de verificación de Nautavo`,
    );
    expect(sent[0].html).toContain('lang="es"');
  });

  it('write the email in Indonesian for the old code of the language', async () => {
    await ask('/api/auth/email-otp/send-verification-otp', {
      body: { email: 'ana@example.com', type: 'sign-in' },
      headers: { [TURNSTILE_HEADER]: PASS, 'Accept-Language': 'in-ID,in' },
    });
    expect(sent[0].html).toContain('lang="id-ID"');
  });

  it('write the email in Portuguese when the request asks for it', async () => {
    await ask('/api/auth/email-otp/send-verification-otp', {
      body: { email: 'ana@example.com', type: 'sign-in' },
      headers: {
        [TURNSTILE_HEADER]: PASS,
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
    });
    expect(sent[0].subject).toBe(
      `${lastCode()} é o seu código de verificação do Nautavo`,
    );
    expect(sent[0].html).toContain('lang="pt-BR"');
  });

  it('write the email to read whole with images blocked, without links, scripts or tracking', async () => {
    for (const [language, expiry, ignore] of [
      [
        'en-US',
        'It expires in 10 minutes and works once.',
        'If you did not ask for it, ignore this email.',
      ],
      [
        'pt-BR',
        'Ele vale por 10 minutos e funciona uma vez.',
        'Se você não pediu, ignore este e-mail.',
      ],
      [
        'es',
        'Caduca en 10 minutos y sirve una sola vez.',
        'Si no lo pediste, ignora este correo.',
      ],
    ] as const) {
      sent.length = 0;
      await passCodeWait();
      await ask('/api/auth/email-otp/send-verification-otp', {
        body: { email: 'ana@example.com', type: 'sign-in' },
        headers: { [TURNSTILE_HEADER]: PASS, 'Accept-Language': language },
      });
      const { html, text } = sent[0];
      const code = lastCode();
      expect(code).toMatch(/^\d{6}$/);
      // The six digits together, as one word to select and copy.
      expect(html).toContain(`>${code}<`);
      expect(text).toContain(`\n${code}\n`);
      for (const body of [html, text]) {
        expect(body).toContain(expiry);
        expect(body).toContain(ignore);
      }
      expect(html).toContain(`lang="${language}"`);
      // The logo, named by its alt, and Navi, decorative: the site's own
      // files, the same for everyone.
      const images = [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
      expect(images).toEqual([
        expect.stringContaining(`src="https://nautavo.com${LOGO_PATH}"`),
        expect.stringContaining(`src="https://nautavo.com${NAVI_PATH}"`),
      ]);
      expect(images[0]).toContain('alt="Nautavo"');
      expect(images[1]).toContain('alt=""');
      expect(html).not.toMatch(
        /<a\b|<script|<link|@import|url\(|<form|<button/i,
      );
    }
  });

  it.each([
    {
      why: 'sign-in',
      language: 'en-US',
      subject: '012345 is your Nautavo verification code',
      purpose: 'Your verification code to sign in to Nautavo:',
      lead: "Enter this code on Nautavo's sign-in screen.",
      expiry: 'It expires in 10 minutes and works once.',
      share: 'Do not share this code.',
      ignore: 'If you did not ask for it, ignore this email.',
    },
    {
      why: 'sign-in',
      language: 'pt-BR',
      subject: '012345 é o seu código de verificação do Nautavo',
      purpose: 'Seu código de verificação para entrar no Nautavo:',
      lead: 'Digite este código na tela de entrada do Nautavo.',
      expiry: 'Ele vale por 10 minutos e funciona uma vez.',
      share: 'Não compartilhe este código.',
      ignore: 'Se você não pediu, ignore este e-mail.',
    },
    {
      why: 'deletion',
      language: 'en-US',
      subject:
        '012345 is your verification code to delete your Nautavo account',
      purpose: 'Your verification code to delete your Nautavo account:',
      lead: 'Enter this code on Nautavo. The account is deleted only in the last step.',
      expiry: 'It expires in 10 minutes and works once.',
      share: 'Do not share this code.',
      ignore:
        'If you did not ask for it, ignore this email: your account stays as it is.',
    },
    {
      why: 'deletion',
      language: 'pt-BR',
      subject:
        '012345 é o código de verificação para excluir sua conta do Nautavo',
      purpose: 'Seu código de verificação para excluir sua conta do Nautavo:',
      lead: 'Digite este código no Nautavo. A conta só é excluída na última etapa.',
      expiry: 'Ele vale por 10 minutos e funciona uma vez.',
      share: 'Não compartilhe este código.',
      ignore:
        'Se você não pediu, ignore este e-mail: sua conta continua como está.',
    },
    {
      why: 'sign-in',
      language: 'es',
      subject: '012345 es tu código de verificación de Nautavo',
      purpose: 'Tu código de verificación para iniciar sesión en Nautavo:',
      lead: 'Escribe este código en la pantalla de inicio de sesión de Nautavo.',
      expiry: 'Caduca en 10 minutos y sirve una sola vez.',
      share: 'No compartas este código.',
      ignore: 'Si no lo pediste, ignora este correo.',
    },
    {
      why: 'deletion',
      language: 'es',
      subject:
        '012345 es tu código de verificación para eliminar tu cuenta de Nautavo',
      purpose: 'Tu código de verificación para eliminar tu cuenta de Nautavo:',
      lead: 'Escribe este código en Nautavo. La cuenta solo se elimina en el último paso.',
      expiry: 'Caduca en 10 minutos y sirve una sola vez.',
      share: 'No compartas este código.',
      ignore:
        'Si no lo pediste, ignora este correo: tu cuenta sigue como está.',
    },
    {
      why: 'sign-in',
      language: 'fr-FR',
      subject: '012345 est votre code de vérification Nautavo',
      purpose:
        'Votre code de vérification pour vous connecter à Nautavo\u00a0:',
      lead: "Saisissez ce code sur l'écran de connexion de Nautavo.",
      expiry: "Il expire dans 10 minutes et ne sert qu'une fois.",
      share: 'Ne partagez pas ce code.',
      ignore: "Si vous ne l'avez pas demandé, ignorez cet e-mail.",
    },
    {
      why: 'deletion',
      language: 'fr-FR',
      subject:
        '012345 est votre code de vérification pour supprimer votre compte Nautavo',
      purpose:
        'Votre code de vérification pour supprimer votre compte Nautavo\u00a0:',
      lead: "Saisissez ce code dans Nautavo. Le compte n'est supprimé qu'à la dernière étape.",
      expiry: "Il expire dans 10 minutes et ne sert qu'une fois.",
      share: 'Ne partagez pas ce code.',
      ignore:
        "Si vous ne l'avez pas demandé, ignorez cet e-mail\u00a0: votre compte reste tel quel.",
    },
    {
      why: 'sign-in',
      language: 'de-DE',
      subject: '012345 ist dein Bestätigungscode für Nautavo',
      purpose: 'Dein Bestätigungscode für die Anmeldung bei Nautavo:',
      lead: 'Gib diesen Code auf dem Anmeldebildschirm von Nautavo ein.',
      expiry: 'Er läuft in 10 Minuten ab und gilt nur einmal.',
      share: 'Gib diesen Code nicht weiter.',
      ignore: 'Wenn du ihn nicht angefordert hast, ignoriere diese E-Mail.',
    },
    {
      why: 'deletion',
      language: 'de-DE',
      subject:
        '012345 ist dein Bestätigungscode zum Löschen deines Nautavo-Kontos',
      purpose: 'Dein Bestätigungscode zum Löschen deines Nautavo-Kontos:',
      lead: 'Gib diesen Code in Nautavo ein. Das Konto wird erst im letzten Schritt gelöscht.',
      expiry: 'Er läuft in 10 Minuten ab und gilt nur einmal.',
      share: 'Gib diesen Code nicht weiter.',
      ignore:
        'Wenn du ihn nicht angefordert hast, ignoriere diese E-Mail: Dein Konto bleibt, wie es ist.',
    },
    {
      why: 'sign-in',
      language: 'it-IT',
      subject: '012345 è il tuo codice di verifica Nautavo',
      purpose: 'Il tuo codice di verifica per accedere a Nautavo:',
      lead: 'Inserisci questo codice nella schermata di accesso di Nautavo.',
      expiry: 'Scade tra 10 minuti e si può usare una sola volta.',
      share: 'Non condividere questo codice.',
      ignore: "Se non l'hai richiesto, ignora questa e-mail.",
    },
    {
      why: 'deletion',
      language: 'it-IT',
      subject:
        '012345 è il tuo codice di verifica per eliminare il tuo account Nautavo',
      purpose:
        'Il tuo codice di verifica per eliminare il tuo account Nautavo:',
      lead: "Inserisci questo codice in Nautavo. L'account viene eliminato solo nell'ultimo passaggio.",
      expiry: 'Scade tra 10 minuti e si può usare una sola volta.',
      share: 'Non condividere questo codice.',
      ignore:
        "Se non l'hai richiesto, ignora questa e-mail: il tuo account resta com'è.",
    },
    {
      why: 'sign-in',
      language: 'nl-NL',
      subject: '012345 is je verificatiecode voor Nautavo',
      purpose: 'Je verificatiecode om in te loggen bij Nautavo:',
      lead: 'Voer deze code in op het inlogscherm van Nautavo.',
      expiry: 'Hij verloopt over 10 minuten en werkt maar één keer.',
      share: 'Deel deze code niet.',
      ignore: 'Heb je hem niet aangevraagd, negeer deze e-mail dan.',
    },
    {
      why: 'deletion',
      language: 'nl-NL',
      subject:
        '012345 is je verificatiecode om je Nautavo-account te verwijderen',
      purpose: 'Je verificatiecode om je Nautavo-account te verwijderen:',
      lead: 'Voer deze code in Nautavo in. Het account wordt pas bij de laatste stap verwijderd.',
      expiry: 'Hij verloopt over 10 minuten en werkt maar één keer.',
      share: 'Deel deze code niet.',
      ignore:
        'Heb je hem niet aangevraagd, negeer deze e-mail dan: je account blijft zoals het is.',
    },
    {
      why: 'sign-in',
      language: 'ja-JP',
      subject: '012345 はNautavoの確認コードです',
      purpose: 'Nautavoにログインするための確認コード：',
      lead: 'このコードをNautavoのログイン画面に入力してください。',
      expiry: '有効期間は10分で、1回だけ使えます。',
      share: 'このコードを他人に教えないでください。',
      ignore: '心当たりがない場合は、このメールを無視してください。',
    },
    {
      why: 'deletion',
      language: 'ja-JP',
      subject: '012345 はNautavoアカウントを削除するための確認コードです',
      purpose: 'Nautavoアカウントを削除するための確認コード：',
      lead: 'このコードをNautavoに入力してください。アカウントは最後の手順で初めて削除されます。',
      expiry: '有効期間は10分で、1回だけ使えます。',
      share: 'このコードを他人に教えないでください。',
      ignore:
        '心当たりがない場合は、このメールを無視してください。アカウントはそのまま残ります。',
    },
    {
      why: 'sign-in',
      language: 'zh-Hans',
      subject: '012345 是你的 Nautavo 验证码',
      purpose: '用于登录 Nautavo 的验证码：',
      lead: '请在 Nautavo 的登录界面输入此验证码。',
      expiry: '验证码 10 分钟内有效，只能使用一次。',
      share: '请勿将此验证码告诉他人。',
      ignore: '如果不是你本人请求的，请忽略此邮件。',
    },
    {
      why: 'deletion',
      language: 'zh-Hans',
      subject: '012345 是用于删除 Nautavo 账户的验证码',
      purpose: '用于删除 Nautavo 账户的验证码：',
      lead: '请在 Nautavo 中输入此验证码。只有完成最后一步，账户才会被删除。',
      expiry: '验证码 10 分钟内有效，只能使用一次。',
      share: '请勿将此验证码告诉他人。',
      ignore: '如果不是你本人请求的，请忽略此邮件，你的账户不会有任何变化。',
    },
    {
      why: 'sign-in',
      language: 'zh-Hant',
      subject: '012345 是你的 Nautavo 驗證碼',
      purpose: '用於登入 Nautavo 的驗證碼：',
      lead: '請在 Nautavo 的登入畫面輸入此驗證碼。',
      expiry: '驗證碼 10 分鐘內有效，只能使用一次。',
      share: '請勿將此驗證碼告訴他人。',
      ignore: '如果不是你本人要求的，請忽略此郵件。',
    },
    {
      why: 'deletion',
      language: 'zh-Hant',
      subject: '012345 是用於刪除 Nautavo 帳號的驗證碼',
      purpose: '用於刪除 Nautavo 帳號的驗證碼：',
      lead: '請在 Nautavo 中輸入此驗證碼。只有完成最後一步，帳號才會被刪除。',
      expiry: '驗證碼 10 分鐘內有效，只能使用一次。',
      share: '請勿將此驗證碼告訴他人。',
      ignore: '如果不是你本人要求的，請忽略此郵件，你的帳號不會有任何變化。',
    },
    {
      why: 'sign-in',
      language: 'th-TH',
      subject: '012345 คือรหัส Nautavo ของคุณ',
      purpose: 'รหัสสำหรับเข้าสู่ระบบ Nautavo:',
      lead: 'ป้อนรหัสนี้ในหน้าเข้าสู่ระบบของ Nautavo',
      expiry: 'รหัสใช้ได้ 10 นาทีและใช้ได้ครั้งเดียว',
      share: 'อย่าบอกรหัสนี้กับผู้อื่น',
      ignore: 'หากคุณไม่ได้ขอรหัสนี้ ไม่ต้องสนใจอีเมลฉบับนี้',
    },
    {
      why: 'deletion',
      language: 'th-TH',
      subject: '012345 คือรหัสสำหรับลบบัญชี Nautavo ของคุณ',
      purpose: 'รหัสสำหรับลบบัญชี Nautavo ของคุณ:',
      lead: 'ป้อนรหัสนี้ใน Nautavo บัญชีจะถูกลบเมื่อถึงขั้นตอนสุดท้ายเท่านั้น',
      expiry: 'รหัสใช้ได้ 10 นาทีและใช้ได้ครั้งเดียว',
      share: 'อย่าบอกรหัสนี้กับผู้อื่น',
      ignore: 'หากคุณไม่ได้ขอรหัสนี้ ไม่ต้องสนใจอีเมลฉบับนี้ บัญชีของคุณจะยังคงเดิม',
    },
    {
      why: 'sign-in',
      language: 'ru-RU',
      subject: '012345: ваш код для Nautavo',
      purpose: 'Код для входа в Nautavo:',
      lead: 'Введите этот код на экране входа в Nautavo.',
      expiry: 'Код действует 10 минут и подходит только один раз.',
      share: 'Никому не сообщайте этот код.',
      ignore:
        'Если вы его не запрашивали, просто не обращайте внимания на это письмо.',
    },
    {
      why: 'deletion',
      language: 'ru-RU',
      subject: '012345: код для удаления аккаунта Nautavo',
      purpose: 'Код для удаления вашего аккаунта Nautavo:',
      lead: 'Введите этот код в Nautavo. Аккаунт будет удалён только на последнем шаге.',
      expiry: 'Код действует 10 минут и подходит только один раз.',
      share: 'Никому не сообщайте этот код.',
      ignore:
        'Если вы его не запрашивали, просто не обращайте внимания на это письмо: с аккаунтом ничего не произойдёт.',
    },
    {
      why: 'sign-in',
      language: 'ko-KR',
      subject: '012345: Nautavo 코드',
      purpose: 'Nautavo에 로그인하기 위한 코드:',
      lead: 'Nautavo 로그인 화면에 이 코드를 입력하세요.',
      expiry: '코드는 10분 동안 유효하며 한 번만 사용할 수 있습니다.',
      share: '이 코드를 다른 사람에게 알려 주지 마세요.',
      ignore: '요청하지 않았다면 이 이메일을 무시하세요.',
    },
    {
      why: 'deletion',
      language: 'ko-KR',
      subject: '012345: Nautavo 계정 삭제 코드',
      purpose: 'Nautavo 계정을 삭제하기 위한 코드:',
      lead: 'Nautavo에 이 코드를 입력하세요. 계정은 마지막 단계에서만 삭제됩니다.',
      expiry: '코드는 10분 동안 유효하며 한 번만 사용할 수 있습니다.',
      share: '이 코드를 다른 사람에게 알려 주지 마세요.',
      ignore:
        '요청하지 않았다면 이 이메일을 무시하세요. 계정은 그대로 유지됩니다.',
    },
    {
      why: 'sign-in',
      language: 'id-ID',
      subject: '012345 adalah kode verifikasi Nautavo Anda',
      purpose: 'Kode verifikasi untuk masuk ke Nautavo:',
      lead: 'Masukkan kode ini di layar masuk Nautavo.',
      expiry: 'Kode berlaku 10 menit dan hanya bisa dipakai sekali.',
      share: 'Jangan berikan kode ini kepada siapa pun.',
      ignore: 'Jika Anda tidak memintanya, abaikan email ini.',
    },
    {
      why: 'deletion',
      language: 'id-ID',
      subject:
        '012345 adalah kode verifikasi untuk menghapus akun Nautavo Anda',
      purpose: 'Kode verifikasi untuk menghapus akun Nautavo Anda:',
      lead: 'Masukkan kode ini di Nautavo. Akun baru dihapus pada langkah terakhir.',
      expiry: 'Kode berlaku 10 menit dan hanya bisa dipakai sekali.',
      share: 'Jangan berikan kode ini kepada siapa pun.',
      ignore:
        'Jika Anda tidak memintanya, abaikan email ini: akun Anda tetap seperti semula.',
    },
  ] as const)(
    'give the six digits alone in both parts of the $why email, in $language',
    async ({ why, language, subject, purpose, ...says }) => {
      const { subject: line, text, html } = await emailOf(why, language);
      // No space after a full-width stop.
      const together = (...said: string[]) =>
        said.join(' ').replaceAll('。 ', '。');
      expect(line).toBe(subject);
      // The plain text: what the code is for, then the code on its own line.
      expect(text).toBe(
        `${purpose}\n\n012345\n\n${says.expiry}\n${together(says.share, says.ignore)}\n`,
      );
      // The HTML: once, whole and alone in its element.
      expect(html.split('012345')).toHaveLength(2);
      expect(html).toMatch(/<p class="n-code"[^>]*>012345<\/p>/);
      for (const words of Object.values(says)) expect(html).toContain(words);
      // The preview text starts with the hidden line, which has no code.
      const hidden = `overflow:hidden">${together(says.expiry, says.lead)}</div>`;
      expect(html).toContain(hidden);
      expect(html.indexOf(hidden)).toBeLessThan(html.indexOf('012345'));
    },
  );

  it('take a code once, within 3 tries and 10 minutes, and only the latest', async () => {
    await askCode('ana@example.com');
    const first = lastCode();
    await askCode('ana@example.com');
    const second = lastCode();
    if (first !== second)
      expect((await signIn('ana@example.com', first)).status).not.toBe(200);
    // Three wrong tries spend the code.
    await askCode('ana@example.com', PASS, '198.51.100.1');
    const third = lastCode();
    const wrong = third === '000000' ? '111111' : '000000';
    for (let i = 0; i < 3; i++)
      expect((await signIn('ana@example.com', wrong)).status).not.toBe(200);
    expect((await signIn('ana@example.com', third)).status).not.toBe(200);
    // An expired code is refused.
    await env.DB.prepare('DELETE FROM rate_limit').run();
    await askCode('ana@example.com');
    await env.DB.prepare('UPDATE verification SET expiresAt = ?1')
      .bind(new Date(Date.now() - 1000).toISOString())
      .run();
    expect((await signIn('ana@example.com', lastCode())).status).not.toBe(200);
  });

  it('send a code only with a Turnstile pass, then within the limit of the address', async () => {
    for (const token of [null, 'forged']) {
      expect((await askCode('ana@example.com', token)).status).toBe(403);
    }
    expect(sent).toHaveLength(0);
    // Refused requests spent nothing of the address's 3 codes.
    for (let i = 0; i < 3; i++) {
      expect((await askCode('ana@example.com')).status).toBe(200);
      await passCodeWait();
    }
    const refused = await askCode('ana@example.com');
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get('Retry-After'))).toBeGreaterThan(11 * 60);
    expect(sent).toHaveLength(3);
    // Turnstile is asked without the IP address.
    expect(turnstileForms.length).toBeGreaterThan(0);
    for (const form of turnstileForms) expect(form.has('remoteip')).toBe(false);
  });

  describe('in the development mode', () => {
    let dev: typeof env;
    beforeEach(() => void (dev = onPreview(env)));
    const code = (email: string, on: typeof env, pass = PASS) =>
      ask('/api/auth/email-otp/send-verification-otp', {
        body: { email, type: 'sign-in' },
        headers: { [TURNSTILE_HEADER]: pass },
        on,
      });
    const attempt = (otp: string, on: typeof env) =>
      ask('/api/auth/sign-in/email-otp', {
        body: { email: 'ana@example.com', otp },
        on,
      });

    it('have no request limit, with no token or other setting asked for', async () => {
      // Past 3 an address and 10 and 20 a connection.
      for (let i = 0; i <= LIMITS.signInIp.max; i++)
        expect((await code('ana@example.com', dev)).status).toBe(200);
      for (let i = 0; i <= LIMITS.signInIp.max; i++)
        expect((await attempt('x', dev)).status).not.toBe(429);
      const cookie = await signedIn('bob@example.com');
      await env.DB.prepare('DELETE FROM rate_limit').run();
      for (let i = 0; i <= LIMITS.export.max; i++)
        expect((await ask(EXPORT_PATH, { cookie, on: dev })).status).toBe(200);
      for (let i = 0; i <= LIMITS.sync.max; i++)
        expect((await ask(SYNC_PATH, { cookie, on: dev })).status).toBe(200);
      expect(await count('rate_limit')).toBe(0);
    }, 20_000);

    it("keep Turnstile, Resend's quota, a code's tries and time, and the sizes", async () => {
      expect((await code('ana@example.com', dev, 'forged')).status).toBe(403);
      expect(sent).toHaveLength(0);
      mocks.resendStatus = 429;
      expect((await code('ana@example.com', dev)).status).toBe(503);
      mocks.resendStatus = 200;
      await code('ana@example.com', dev);
      const right = lastCode();
      const wrong = right === '000000' ? '111111' : '000000';
      for (let i = 0; i < 3; i++)
        expect((await attempt(wrong, dev)).status).not.toBe(200);
      expect((await attempt(right, dev)).status).not.toBe(200);
      await code('ana@example.com', dev);
      await env.DB.prepare('UPDATE verification SET expiresAt = ?1')
        .bind(new Date(Date.now() - 1000).toISOString())
        .run();
      expect((await attempt(lastCode(), dev)).status).not.toBe(200);
      await code('ana@example.com', dev);
      expect((await attempt(lastCode(), dev)).status).toBe(200);
      const cookie = await signedIn('bob@example.com');
      const body = 'x'.repeat(3_000_000);
      expect((await ask(SYNC_PATH, { body, cookie, on: dev })).status).toBe(
        413,
      );
    });

    /** Expects every limit on a code to one address, the minute included. */
    const limited = async (next: () => Promise<Response>, label: string) => {
      await env.DB.prepare('DELETE FROM rate_limit').run();
      for (let i = 0; i < LIMITS.codeEmail.max; i++) {
        expect((await next()).status, label).toBe(200);
        // A minute between codes, whose end the next one needs.
        const early = await next();
        expect(early.status, label).toBe(429);
        expect(Number(early.headers.get('Retry-After')), label).toBeGreaterThan(
          50,
        );
        expect(await early.json()).toMatchObject({ code: 'CODE_WAIT' });
        await passCodeWait();
      }
      const refused = await next();
      expect(refused.status, label).toBe(429);
      expect(await refused.json()).not.toHaveProperty('code');
    };
    const request = {
      body: { email: 'ana@example.com', type: 'sign-in' },
      headers: { [TURNSTILE_HEADER]: PASS },
    };
    const CODE = '/api/auth/email-otp/send-verification-otp';

    it('is what the profile runs: the preview alone, with the variables it has', async () => {
      const read = (env?: string) =>
        unstable_readConfig({ config: 'wrangler.jsonc', ...(env && { env }) });
      // Wrangler runs no profile it does not know.
      expect(() => read('unknown')).toThrow('No environment found');
      for (const profile of [undefined, 'prod', 'preview']) {
        const { main, vars } = read(profile);
        const { default: by } = (await import(main!)) as {
          default: typeof worker;
        };
        // The address and sender are the tests' own (Deploy's and
        // .dev.vars.preview's elsewhere).
        const { AUTH_URL, EMAIL_FROM } = env;
        const on = { ...env, ...vars, AUTH_URL, EMAIL_FROM };
        const next = () => ask(CODE, { ...request, on, by });
        if (profile !== 'preview') {
          await limited(next, String(profile));
          continue;
        }
        await env.DB.prepare('DELETE FROM rate_limit').run();
        for (let i = 0; i <= LIMITS.codeIp.max; i++)
          expect((await next()).status).toBe(200);
        expect(await count('rate_limit')).toBe(0);
        // Turnstile stays, and refuses a request without its pass.
        const bare = await ask(CODE, { body: request.body, on, by });
        expect(bare.status).toBe(403);
      }
    });

    describe("is not turned on by a variable or a visitor's request", () => {
      /** Expects every limit on codes to `email`, this case's own address,
       * asked for with `options`, and no email but those allowed. */
      const keepsLimits = async (
        email: string,
        { path = CODE, headers = {}, ...options }: LimitedRequest,
      ) => {
        expect(sent).toEqual([]);
        await limited(
          () =>
            ask(path, {
              body: { ...request.body, email },
              headers: { ...request.headers, ...headers },
              ...options,
            }),
          email,
        );
        expect(sent.map(({ to }) => to)).toEqual(
          Array.from({ length: LIMITS.codeEmail.max }, () => [email]),
        );
      };
      type LimitedRequest = NonNullable<Parameters<typeof ask>[1]> & {
        path?: string;
      };

      // ENV's old variable included.
      it.each([
        ['env', { ENV: 'dev' }],
        ['access', { BEHIND_ACCESS: 'on' }],
        [
          'profile',
          { CLOUDFLARE_ENV: 'preview', 'Symbol(development mode)': true },
        ],
      ])("on the site's entry, variables: %s %j", (name, vars) =>
        keepsLimits(`site-${name}@example.com`, { on: { ...env, ...vars } }),
      );

      it.each([
        ['missing', undefined],
        ['empty', ''],
        ['off', 'off'],
        ['upper', 'ON'],
        ['space', 'on '],
        ['boolean', true],
      ])(
        "on the preview's entry without Access, BEHIND_ACCESS: %s %j",
        (name, BEHIND_ACCESS) =>
          keepsLimits(`preview-${name}@example.com`, {
            on: { ...env, BEHIND_ACCESS } as typeof env,
            by: previewWorker,
          }),
      );

      it("on the site's entry, the visitor's query, headers and cookies", () =>
        keepsLimits('visitor@example.com', {
          path: `${CODE}?ENV=dev&env=preview&CLOUDFLARE_ENV=preview`,
          headers: {
            'X-Forwarded-Host': 'preview.example.com',
            'Cf-Access-Jwt-Assertion': 'header.claims.signature',
            'CLOUDFLARE-ENV': 'preview',
          },
          cookie: 'ENV=dev; CF_Authorization=header.claims.signature',
        }));
    });
  });

  it('take a Turnstile pass only from the site itself', async () => {
    mocks.turnstileHostname = 'elsewhere.example';
    expect((await askCode('ana@example.com')).status).toBe(403);
    expect(sent).toHaveLength(0);
  });

  describe('one minute apart', () => {
    const NOW = Date.UTC(2026, 11, 20, 12);
    beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: NOW }));
    afterEach(() => void vi.useRealTimers());
    const at = (seconds: number) => vi.setSystemTime(NOW + seconds * 1000);
    const waits = async (response: Response, seconds: number) => {
      expect(response.status).toBe(429);
      expect(response.headers.get('Retry-After')).toBe(String(seconds));
      expect(await response.json()).toMatchObject({ code: 'CODE_WAIT' });
    };

    it('after each one sent, the first included, saying how long is left', async () => {
      const first = await askCode('ana@example.com');
      expect(first.status).toBe(200);
      expect(first.headers.get('X-Code-Wait')).toBe('60');
      await waits(await askCode('ana@example.com'), 60);
      at(45.5);
      // As the same address, however it is written; another one waits nothing.
      await waits(await askCode(' ANA@example.com '), 15);
      expect((await askCode('bia@example.com')).status).toBe(200);
      at(59.999);
      await waits(await askCode('ana@example.com'), 1);
      at(60);
      expect((await askCode('ana@example.com')).status).toBe(200);
      await waits(await askCode('ana@example.com'), 60);
      // What waited counted nothing against the address's 3 codes.
      at(120);
      expect((await askCode('ana@example.com')).status).toBe(200);
      at(180);
      const refused = await askCode('ana@example.com');
      expect(refused.status).toBe(429);
      expect(Number(refused.headers.get('Retry-After'))).toBe(12 * 60);
      expect(sent).toHaveLength(4);
      // Nor does the address's own limit start a minute.
      at(15 * 60);
      expect((await askCode('ana@example.com')).status).toBe(200);
    });

    // Each from a first code of its own, so nothing but the minute decides.
    it.each(
      (['sign-in', 'deletion'] as const).flatMap((why) => [
        { why, ms: 59_000, sends: false },
        { why, ms: 59_999, sends: false },
        { why, ms: 60_000, sends: true },
      ]),
    )(
      'to the millisecond: $ms ms after one for the $why, sends $sends',
      async ({ why, ms, sends }) => {
        const cookie = why === 'deletion' ? await signedIn() : '';
        const another = () =>
          cookie ? askDeletionCode(cookie) : askCode('ana@example.com');
        // The sign-in's own code, before the deletion's, counts as well.
        const before = cookie ? 1 : 0;
        const calls = vi.spyOn(globalThis, 'fetch');
        const emails = () =>
          calls.mock.calls.filter(([url]) => url === RESEND_URL).length;
        const counted = async () =>
          (await env.DB.prepare('SELECT count FROM rate_limit WHERE key = ?1')
            .bind(
              await limitKey(env.RATE_LIMIT_KEY, codeKey('ana@example.com')),
            )
            .first<{ count: number }>())!.count;
        expect((await another()).status).toBe(200);
        expect([emails(), await counted()]).toEqual([1, before + 1]);
        const first = lastCode();

        vi.setSystemTime(NOW + ms);
        const again = await another();
        if (sends) {
          expect(again.status).toBe(200);
          expect(again.headers.get('X-Code-Wait')).toBe('60');
        } else {
          await waits(again, 1);
          expect(lastCode()).toBe(first);
        }
        // Of the address's 3 codes in 15 minutes, only those sent count.
        const total = sends ? 2 : 1;
        expect([emails(), await counted()]).toEqual([total, before + total]);
        expect(sent).toHaveLength(before + total);
        calls.mockRestore();
      },
    );

    it('keeping the code already sent good, to sign in with meanwhile', async () => {
      await askCode('ana@example.com');
      const code = lastCode();
      at(10);
      await waits(await askCode('ana@example.com'), 50);
      expect((await signIn('ana@example.com', code)).status).toBe(200);
    });

    it('only once the email is sent: one that fails starts no minute', async () => {
      mocks.resendStatus = 500;
      const failed = await askCode('ana@example.com');
      expect(failed.status).toBe(503);
      expect(failed.headers.has('X-Code-Wait')).toBe(false);
      mocks.resendStatus = 200;
      expect((await askCode('ana@example.com', 'forged')).status).toBe(403);
      expect((await askCode('ana@example.com')).status).toBe(200);
    });

    it('counted from the email sent, not from its request', async () => {
      const answer = globalThis.fetch;
      const slow = vi
        .spyOn(globalThis, 'fetch')
        .mockImplementation((url, init) => {
          if (url === RESEND_URL) at(8);
          return answer(url, init);
        });
      expect((await askCode('ana@example.com')).status).toBe(200);
      slow.mockRestore();
      await waits(await askCode('ana@example.com'), 60);
    });

    it('also for requests at once: one sends, the others wait', async () => {
      const answers = await Promise.all(
        Array.from({ length: 5 }, () => askCode('ana@example.com')),
      );
      expect(answers.map(({ status }) => status).sort()).toEqual([
        200, 429, 429, 429, 429,
      ]);
      expect(sent).toHaveLength(1);
    });

    it('not in the development mode, nor with any row kept for it', async () => {
      const dev = onPreview(env);
      for (let i = 0; i < 3; i++) {
        const response = await ask(
          '/api/auth/email-otp/send-verification-otp',
          {
            body: { email: 'ana@example.com', type: 'sign-in' },
            headers: { [TURNSTILE_HEADER]: PASS },
            on: dev,
          },
        );
        expect(response.status).toBe(200);
        expect(response.headers.has('X-Code-Wait')).toBe(false);
      }
      expect(await count('rate_limit')).toBe(0);
    });

    it("for the deletion's codes too, apart from the sign-in's", async () => {
      const cookie = await signedIn();
      // The sign-in's minute does not hold the deletion's first code.
      const first = await askDeletionCode(cookie);
      expect(first.status).toBe(200);
      expect(first.headers.get('X-Code-Wait')).toBe('60');
      const code = lastCode();
      const emails = sent.length;
      await waits(await askDeletionCode(cookie), 60);
      at(45);
      const answers = await Promise.all(
        Array.from({ length: 3 }, () => askDeletionCode(cookie)),
      );
      for (const answer of answers) await waits(answer, 15);
      expect(sent).toHaveLength(emails);
      // Nor does the deletion's hold the sign-in's, its own minute over.
      at(60);
      expect((await askCode('ana@example.com')).status).toBe(200);
      // The code received is taken all along.
      expect((await confirmDeletion(cookie, code)).status).toBe(200);
    });

    it("not after a deletion's code that was not sent", async () => {
      const cookie = await signedIn();
      mocks.resendStatus = 429;
      const refused = await askDeletionCode(cookie);
      expect(refused.status).toBe(503);
      expect(refused.headers.has('X-Code-Wait')).toBe(false);
      mocks.resendStatus = 200;
      expect((await askDeletionCode(cookie)).status).toBe(200);
    });

    it("not for the deletion's codes in the development mode", async () => {
      const cookie = await signedIn();
      const dev = onPreview(env);
      for (let i = 0; i < 3; i++) {
        const response = await askDeletionCode(cookie, { on: dev });
        expect(response.status).toBe(200);
        expect(response.headers.has('X-Code-Wait')).toBe(false);
      }
    });

    it('gone with the account', async () => {
      const cookie = await signedIn();
      await askDeletionCode(cookie);
      const confirmed = await confirmDeletion(cookie, lastCode());
      const { authorization } = (await confirmed.json()) as {
        authorization: string;
      };
      expect((await deleteWith(cookie, authorization)).status).toBe(200);
      expect((await askCode('ana@example.com')).status).toBe(200);
      const again = await signedIn();
      expect((await askDeletionCode(again)).status).toBe(200);
    });
  });

  it('say when the email could not be sent', async () => {
    mocks.resendStatus = 429;
    const response = await askCode('ana@example.com');
    expect(response.status).toBe(503);
    expect(sent).toHaveLength(0);
  });

  it('send at most 10 codes an hour to one connection, before asking Turnstile', async () => {
    for (let i = 0; i < 10; i++)
      expect((await askCode(`rider${i}@example.com`)).status).toBe(200);
    expect(turnstileForms).toHaveLength(10);
    const refused = await askCode('rider10@example.com');
    expect(refused.status).toBe(429);
    expect(turnstileForms).toHaveLength(10);
    expect(
      (await askCode('rider10@example.com', PASS, '198.51.100.2')).status,
    ).toBe(200);
  });

  it('keep the limit rows free of addresses and IPs', async () => {
    await askCode('ana@example.com');
    const rows = await env.DB.prepare('SELECT key FROM rate_limit').all<{
      key: string;
    }>();
    expect(rows.results.length).toBeGreaterThan(0);
    for (const { key } of rows.results) expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(rows.results)).not.toMatch(/example|203\.0\.113/);
  });

  it('open only the paths of the sign-in by code', async () => {
    for (const path of [
      '/api/auth/sign-up/email',
      '/api/auth/sign-in/email',
      '/api/auth/email-otp/reset-password',
      '/api/auth/update-user',
    ])
      expect((await ask(path, { body: {} })).status).toBe(404);
    const other = await ask('/api/auth/email-otp/send-verification-otp', {
      body: { email: 'ana@example.com', type: 'forget-password' },
      headers: { [TURNSTILE_HEADER]: PASS },
    });
    expect(other.status).toBe(400);
  });

  it('export the account, its sessions and its synced entries as sent', async () => {
    expect((await ask(EXPORT_PATH)).status).toBe(401);
    const cookie = await signedIn();
    await push(cookie, [entry(ROUTE, { body: bodyOf(30) })]);
    const response = await ask(EXPORT_PATH, { cookie });
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Disposition')).toContain('attachment');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const data = (await response.json()) as Record<string, unknown>;
    expect(data).toMatchObject({
      account: { email: 'ana@example.com' },
      sessions: [
        {
          createdAt: expect.any(String) as unknown,
          expiresAt: expect.any(String) as unknown,
        },
      ],
      synced: {
        encoding: expect.stringContaining('nautavo-library') as unknown,
        entries: [{ id: ROUTE, kind: 'route', body: bodyOf(30) }],
      },
    });
  });

  it('export an account at most 10 times an hour', async () => {
    const cookie = await signedIn();
    for (let i = 0; i < LIMITS.export.max; i++)
      expect((await ask(EXPORT_PATH, { cookie })).status).toBe(200);
    const refused = await ask(EXPORT_PATH, { cookie });
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get('Retry-After'))).toBeGreaterThan(0);
  });
});

describe('the deletion', () => {
  /** An authorization for `cookie`'s session, through a code of its own. */
  const authorized = async (cookie: string, email?: string) => {
    expect((await askDeletionCode(cookie, { email })).status).toBe(200);
    const answer = await confirmDeletion(cookie, lastCode());
    expect(answer.status).toBe(200);
    return ((await answer.json()) as { authorization: string }).authorization;
  };
  const refusalOf = async (answer: Response) =>
    ((await answer.json()) as { code: string }).code;
  /** Moves the end of every code and authorization into the past. */
  const expire = () =>
    env.DB.prepare('UPDATE verification SET expiresAt = ?1')
      .bind(new Date(Date.now() - 1000).toISOString())
      .run();
  const clearLimits = () => env.DB.prepare('DELETE FROM rate_limit').run();

  it('takes the final authorization, however recent the sign-in', async () => {
    const cookie = await signedIn();
    for (const authorization of [undefined, '', 'a'.repeat(32)]) {
      const refused = await deleteWith(cookie, authorization);
      expect(refused.status).toBe(403);
      expect(await refusalOf(refused)).toBe('DELETION_EXPIRED');
    }
    // Better Auth's own deletion is closed, its link by email too.
    for (const path of ['/delete-user', '/delete-user/callback?token=x'])
      expect(
        (await ask(`/api/auth${path}`, { body: {}, cookie })).status,
        path,
      ).toBe(404);
    expect(await count('user')).toBe(1);
  });

  it('sends a code only to the signed-in account, from the site, past Turnstile', async () => {
    const cookie = await signedIn();
    const before = sent.length;
    for (const path of [
      DELETION_CODE_PATH,
      DELETION_CONFIRM_PATH,
      DELETION_PATH,
    ]) {
      expect((await ask(path, { body: {} })).status, path).toBe(401);
      expect((await ask(path, { cookie })).status, path).toBe(405);
      expect(
        (
          await ask(path, {
            body: {},
            cookie,
            headers: { Origin: 'https://example.org' },
          })
        ).status,
        path,
      ).toBe(403);
    }
    // Another address, as when another tab signed in to another account.
    expect(
      (await askDeletionCode(cookie, { email: 'bia@example.com' })).status,
    ).toBe(401);
    for (const token of [null, 'forged'])
      expect((await askDeletionCode(cookie, { token })).status).toBe(403);
    expect(sent).toHaveLength(before);
    expect((await askDeletionCode(cookie)).status).toBe(200);
    expect(sent).toHaveLength(before + 1);
    expect(sent.at(-1)!.to).toEqual(['ana@example.com']);
  });

  it('says in its email, in both languages, that the code is to delete the account', async () => {
    const cookie = await signedIn();
    await askDeletionCode(cookie);
    expect(sent.at(-1)!.subject).toBe(
      `${lastCode()} is your verification code to delete your Nautavo account`,
    );
    expect(sent.at(-1)!.text).toContain('your account stays as it is');
    expect(sent.at(-1)!.html).not.toContain('sign-in');
    await passCodeWait();
    await askDeletionCode(cookie, { language: 'pt-BR' });
    expect(sent.at(-1)!.subject).toBe(
      `${lastCode()} é o código de verificação para excluir sua conta do Nautavo`,
    );
    expect(sent.at(-1)!.html).toContain('A conta só é excluída na última');
  });

  it('keeps its code and the sign-in code apart, and neither in clear', async () => {
    const cookie = await signedIn();
    await passCodeWait();
    await askCode('ana@example.com');
    const signInCode = lastCode();
    await askDeletionCode(cookie);
    const code = lastCode();
    if (signInCode !== code) {
      expect(await refusalOf(await confirmDeletion(cookie, signInCode))).toBe(
        'INVALID_OTP',
      );
      expect((await signIn('ana@example.com', code)).status).toBe(400);
    }
    const { results } = await env.DB.prepare(
      'SELECT * FROM verification',
    ).all();
    expect(results).toHaveLength(2);
    expect(JSON.stringify(results)).not.toContain(code);
    expect((await confirmDeletion(cookie, code)).status).toBe(200);
    expect(await count('user')).toBe(1);
  });

  it('deletes nothing as the code is confirmed, then everything once', async () => {
    const cookie = await signedIn();
    const accountId = await userId();
    await push(cookie, [entry(ROUTE, { body: bodyOf(900_000) })]);
    expect((await ask(EXPORT_PATH, { cookie })).status).toBe(200);
    const authorization = await authorized(cookie);
    expect(await count('user')).toBe(1);
    expect(await count('sync_entry')).toBe(1);
    expect((await pull('', cookie)).status).toBe(200);
    // A sign-in code still waiting goes with the account.
    await clearLimits();
    await askCode('ana@example.com');

    const deleted = await deleteWith(cookie, authorization);
    expect(deleted.status).toBe(200);
    expect(await deleted.json()).toEqual({ success: true });
    expect(deleted.headers.getSetCookie().join()).toMatch(
      /session_token=;.*Max-Age=0/i,
    );
    for (const table of [
      'user',
      'session',
      'verification',
      'sync_entry',
      'sync_part',
      'sync_state',
    ])
      expect(await count(table), table).toBe(0);
    for (const key of [
      syncKey(accountId),
      exportKey(accountId),
      'code-email:ana@example.com',
    ])
      expect(
        await env.DB.prepare('SELECT key FROM rate_limit WHERE key = ?1')
          .bind(await limitKey(env.RATE_LIMIT_KEY, key))
          .first(),
        key,
      ).toBeNull();
    // The session is over, so the same request again finds no account.
    expect((await deleteWith(cookie, authorization)).status).toBe(401);
  });

  it("keeps another account, its entries and its address's code", async () => {
    const cookie = await signedIn('a_b@example.com');
    const other = await signedIn('bia@example.com');
    await push(other, [entry(ROUTE)]);
    // An address the deleted one would match if `_` were a wildcard.
    await askCode('axb@example.com');
    const authorization = await authorized(cookie, 'a_b@example.com');
    // Neither the code nor the authorization serves another account.
    expect((await deleteWith(other, authorization)).status).toBe(403);
    expect(await count('user')).toBe(2);
    expect((await deleteWith(cookie, authorization)).status).toBe(200);
    const left = await env.DB.prepare(
      'SELECT identifier FROM verification',
    ).all<{ identifier: string }>();
    expect(left.results.map((row) => row.identifier)).toEqual([
      'sign-in-otp-axb@example.com',
    ]);
    expect(await count('user')).toBe(1);
    expect((await pull('', other)).status).toBe(200);
    expect(await count('sync_entry')).toBe(1);
  });

  it('takes a code and an authorization only in the session that asked', async () => {
    const cookie = await signedIn();
    const elsewhere = await signedIn();
    await askDeletionCode(cookie);
    const code = lastCode();
    expect(await refusalOf(await confirmDeletion(elsewhere, code))).toBe(
      'OTP_EXPIRED',
    );
    const answer = await confirmDeletion(cookie, code);
    const { authorization } = (await answer.json()) as {
      authorization: string;
    };
    expect((await deleteWith(elsewhere, authorization)).status).toBe(403);
    // Signed out, the session that confirmed cannot delete either.
    await ask('/api/auth/sign-out', { body: {}, cookie });
    expect((await deleteWith(cookie, authorization)).status).toBe(401);
    expect(await count('user')).toBe(1);
  });

  it('takes a code once, for 10 minutes, and an authorization for 5', async () => {
    const cookie = await signedIn();
    const lasts = async () => {
      const row = await env.DB.prepare(
        "SELECT expiresAt FROM verification WHERE identifier LIKE 'account-deletion:%'",
      ).first<{ expiresAt: string }>();
      return Math.round((Date.parse(row!.expiresAt) - Date.now()) / 60_000);
    };
    await askDeletionCode(cookie);
    const code = lastCode();
    expect(await lasts()).toBe(10);
    const { authorization } = (await (
      await confirmDeletion(cookie, code)
    ).json()) as { authorization: string };
    expect(await lasts()).toBe(5);
    expect(await refusalOf(await confirmDeletion(cookie, code))).toBe(
      'OTP_EXPIRED',
    );
    await expire();
    expect(await refusalOf(await deleteWith(cookie, authorization))).toBe(
      'DELETION_EXPIRED',
    );
    await askDeletionCode(cookie);
    await expire();
    expect(await refusalOf(await confirmDeletion(cookie, lastCode()))).toBe(
      'OTP_EXPIRED',
    );
    expect(await count('user')).toBe(1);
  });

  it('allows 3 tries a code, at once or in turn', async () => {
    const cookie = await signedIn();
    await askDeletionCode(cookie);
    const wrong = lastCode() === '000000' ? '111111' : '000000';
    const codes: string[] = [];
    for (let i = 0; i < 3; i++)
      codes.push(await refusalOf(await confirmDeletion(cookie, wrong)));
    expect(codes).toEqual(['INVALID_OTP', 'INVALID_OTP', 'TOO_MANY_ATTEMPTS']);
    expect(await refusalOf(await confirmDeletion(cookie, lastCode()))).toBe(
      'TOO_MANY_ATTEMPTS',
    );
    // A new code has its own tries: the third, right, is taken.
    await passCodeWait();
    await askDeletionCode(cookie);
    const other = lastCode() === '000000' ? '111111' : '000000';
    const atOnce = await Promise.all(
      Array.from({ length: 6 }, () => confirmDeletion(cookie, other)),
    );
    const refusals = await Promise.all(atOnce.map(refusalOf));
    expect(refusals.filter((code) => code === 'INVALID_OTP')).toHaveLength(2);
    expect((await confirmDeletion(cookie, lastCode())).status).toBe(400);
    expect(await count('user')).toBe(1);
  });

  it('confirms and deletes once when asked several times at once', async () => {
    const cookie = await signedIn();
    await askDeletionCode(cookie);
    const code = lastCode();
    const confirmed = await Promise.all(
      [1, 2, 3].map(() => confirmDeletion(cookie, code)),
    );
    const given = confirmed.filter((answer) => answer.status === 200);
    expect(given).toHaveLength(1);
    const { authorization } = (await given[0].json()) as {
      authorization: string;
    };
    const deleted = await Promise.all(
      [1, 2, 3].map(() => deleteWith(cookie, authorization)),
    );
    expect(deleted.filter((answer) => answer.status === 200)).toHaveLength(1);
    expect(await count('user')).toBe(0);
  });

  it('replaces the last code only once the new one was sent', async () => {
    const cookie = await signedIn();
    await askDeletionCode(cookie);
    const first = lastCode();
    await passCodeWait();
    mocks.resendStatus = 429;
    expect((await askDeletionCode(cookie)).status).toBe(503);
    mocks.resendStatus = 200;
    await clearLimits();
    await askDeletionCode(cookie);
    const second = lastCode();
    if (first !== second)
      expect(await refusalOf(await confirmDeletion(cookie, first))).toBe(
        'INVALID_OTP',
      );
    // Not sent: the second still works.
    await passCodeWait();
    mocks.resendStatus = 429;
    expect((await askDeletionCode(cookie)).status).toBe(503);
    expect((await confirmDeletion(cookie, second)).status).toBe(200);
  });

  it('counts its codes with the sign-in ones and its tries, but not in the development mode', async () => {
    const cookie = await signedIn();
    const dev = onPreview(env);
    for (let i = 1; i < LIMITS.codeEmail.max; i++) {
      expect((await askDeletionCode(cookie)).status).toBe(200);
      await passCodeWait();
    }
    expect((await askDeletionCode(cookie)).status).toBe(429);
    expect((await askDeletionCode(cookie, { on: dev })).status).toBe(200);
    for (let i = 0; i < LIMITS.signInIp.max; i++)
      expect((await confirmDeletion(cookie, '')).status).toBe(400);
    expect((await confirmDeletion(cookie, '')).status).toBe(429);
    expect((await confirmDeletion(cookie, '', dev)).status).toBe(400);
    // Turnstile is asked for there too.
    expect(
      (await askDeletionCode(cookie, { on: dev, token: 'forged' })).status,
    ).toBe(403);
  });
});

describe('the sync', () => {
  it('asks for a sign-in, and takes changes only from the site', async () => {
    expect((await pull('')).status).toBe(401);
    const cookie = await signedIn();
    expect(
      (
        await ask(SYNC_PATH, {
          body: { changes: [entry(ROUTE)] },
          cookie,
          headers: { Origin: 'https://example.org' },
        })
      ).status,
    ).toBe(403);
    expect((await ask(SYNC_PATH, { method: 'PUT', cookie })).status).toBe(405);
  });

  it('keeps the latest write of each entry and gives the changes since a cursor', async () => {
    const cookie = await signedIn();
    expect(
      await statuses(cookie, [entry(ROUTE, { changedAt: at(1) })]),
    ).toEqual(['accepted']);
    const first = await page(cookie);
    expect(first.account).toBe(await userId());
    expect(first.entries).toEqual([entry(ROUTE, { changedAt: at(1) })]);
    expect(first.more).toBe(false);
    // An older write loses; a newer one wins and comes after the cursor.
    expect(
      await statuses(cookie, [
        entry(ROUTE, { changedAt: at(0), body: 'BBBB' }),
      ]),
    ).toEqual(['stale']);
    expect(
      await statuses(cookie, [
        entry(ROUTE, { changedAt: at(2), body: 'CCCC' }),
      ]),
    ).toEqual(['accepted']);
    const next = await page(cookie, first.cursor);
    expect(next.entries).toEqual([
      entry(ROUTE, { changedAt: at(2), body: 'CCCC' }),
    ]);
    expect((await page(cookie, next.cursor)).entries).toEqual([]);
  });

  it("cuts a change's time to the server's clock and 5 minutes", async () => {
    const cookie = await signedIn();
    const ahead = new Date(Date.now() + 60 * 60_000).toISOString();
    const [result] = await results(cookie, [
      entry(ROUTE, { changedAt: ahead }),
    ]);
    expect(result.status).toBe('accepted');
    expect(Date.parse(result.changedAt!)).toBeLessThanOrEqual(
      Date.now() + CLOCK_SLACK_MS,
    );
  });

  it('keeps each account apart, even under the same entry id', async () => {
    const ana = await signedIn();
    await push(ana, [entry(ROUTE, { body: 'AAAA' })]);
    const bob = await signedIn('bob@example.com');
    expect(await statuses(bob, [entry(ROUTE, { body: 'BBBB' })])).toEqual([
      'accepted',
    ]);
    expect((await page(ana)).entries[0].body).toBe('AAAA');
    expect((await page(bob)).entries[0].body).toBe('BBBB');
  });

  it('keeps an entry of 1.5 MB in parts, and gives the changes in pages', async () => {
    const cookie = await signedIn();
    const big = bodyOf(ENTRY_BYTES);
    expect(await statuses(cookie, [entry(ROUTE, { body: big })])).toEqual([
      'accepted',
    ]);
    expect(await count('sync_part')).toBeGreaterThan(1);
    expect(
      await statuses(cookie, [
        entry(FAVORITE, { kind: 'favorite', body: 'AAAA' }),
        mark(GONE),
      ]),
    ).toEqual(['accepted', 'accepted']);
    const first = await page(cookie);
    expect(first.entries.map((e) => e.id)).toEqual([ROUTE]);
    expect(first.entries[0].body).toBe(big);
    expect(first.more).toBe(true);
    const rest = await page(cookie, first.cursor);
    expect(rest.entries).toEqual([
      entry(FAVORITE, { kind: 'favorite', body: 'AAAA' }),
      mark(GONE),
    ]);
    expect(rest.more).toBe(false);
  });

  it('keeps a deletion mark without its entry', async () => {
    const cookie = await signedIn();
    await push(cookie, [entry(ROUTE, { body: bodyOf(600_000) })]);
    expect(await statuses(cookie, [mark(ROUTE, at(5))])).toEqual(['accepted']);
    expect(await count('sync_part')).toBe(0);
    expect((await page(cookie)).entries).toEqual([mark(ROUTE, at(5))]);
  });

  it('refuses entries over 1.5 MB, accounts over 2 MB and new data near the database limit', async () => {
    const cookie = await signedIn();
    expect(
      await statuses(cookie, [entry(ROUTE, { body: bodyOf(ENTRY_BYTES + 3) })]),
    ).toEqual(['too-large']);
    expect(
      await statuses(cookie, [entry(ROUTE, { body: bodyOf(ENTRY_BYTES) })]),
    ).toEqual(['accepted']);
    expect(
      await statuses(cookie, [
        entry(FAVORITE, { body: bodyOf(ACCOUNT_BYTES - ENTRY_BYTES + 3) }),
      ]),
    ).toEqual(['quota']);
    // Near D1's free limit, a deletion still passes and new data does not.
    await env.DB.prepare(
      `INSERT INTO "sync_meta" ("name", "value") VALUES ('size', ?1)
       ON CONFLICT ("name") DO UPDATE SET "value" = excluded."value"`,
    )
      .bind(RESERVE_BYTES + 1)
      .run();
    expect(await statuses(cookie, [entry(FAVORITE, { body: 'AAAA' })])).toEqual(
      ['full'],
    );
    expect(await statuses(cookie, [mark(ROUTE, at(9))])).toEqual(['accepted']);
  });

  it('says of each refused change whether the account holds a copy that is not a deletion', async () => {
    const cookie = await signedIn();
    await push(cookie, [
      entry(ROUTE, { body: bodyOf(ENTRY_BYTES) }),
      mark(GONE),
    ]);
    const answered = (changes: SyncEntry[]) =>
      results(cookie, changes).then((list) =>
        list.map(({ id, status, held }) => ({ id, status, held })),
      );
    // No write in the request: an edit of a route the account has, over
    // the entry limit, then a new place and a route the account holds only
    // as a deletion, over the quota.
    const tooLarge = bodyOf(ENTRY_BYTES + 3);
    const overQuota = bodyOf(ACCOUNT_BYTES - ENTRY_BYTES + 3);
    expect(
      await answered([entry(ROUTE, { changedAt: at(2), body: tooLarge })]),
    ).toEqual([{ id: ROUTE, status: 'too-large', held: true }]);
    expect(
      await answered([
        entry(FAVORITE, { kind: 'favorite', body: overQuota }),
        entry(GONE, { changedAt: at(2), body: overQuota }),
      ]),
    ).toEqual([
      { id: FAVORITE, status: 'quota', held: false },
      { id: GONE, status: 'quota', held: false },
    ]);
    // With a write in the same request, read in the same batch once the
    // writes are done; accepted changes say nothing of it.
    expect(
      await answered([
        entry(FAVORITE, { kind: 'favorite', body: 'AAAA' }),
        entry(ROUTE, { changedAt: at(3), body: tooLarge }),
      ]),
    ).toEqual([
      { id: FAVORITE, status: 'accepted', held: undefined },
      { id: ROUTE, status: 'too-large', held: true },
    ]);
    // Nor do stale ones: the account has a newer copy.
    expect(await answered([mark(ROUTE, at(0))])).toEqual([
      { id: ROUTE, status: 'stale', held: undefined },
    ]);
  });

  it("gives the account's space as its quota counts it, after the request's writes", async () => {
    const cookie = await signedIn();
    const reply = async (changes: SyncEntry[]) =>
      ((await (await push(cookie, changes)).json()) as SyncReply).space;
    const space = (used: number) => ({ used, limit: ACCOUNT_BYTES });
    expect((await page(cookie)).space).toEqual(space(0));
    const route = bodyOf(1_000_000);
    expect(await reply([entry(ROUTE, { body: route })])).toEqual(
      space(base64Bytes(route)),
    );
    // A refused change adds nothing, with a write in the request or none.
    const overQuota = bodyOf(ACCOUNT_BYTES - 1_000_000 + 10);
    expect(
      await reply([entry(FAVORITE, { kind: 'favorite', body: overQuota })]),
    ).toEqual(space(base64Bytes(route)));
    expect(
      await reply([
        entry(GONE, { body: 'AAAA' }),
        entry(FAVORITE, { kind: 'favorite', body: overQuota }),
      ]),
    ).toEqual(space(base64Bytes(route) + 3));
    // Nor does a stale one, and a deletion mark weighs nothing.
    expect(await reply([entry(ROUTE, { changedAt: at(0) })])).toEqual(
      space(base64Bytes(route) + 3),
    );
    expect(await reply([mark(ROUTE, at(2))])).toEqual(space(3));
    expect((await page(cookie)).space).toEqual(space(3));
    // Each account counts its own.
    expect((await page(await signedIn('bob@example.com'))).space).toEqual(
      space(0),
    );
  });

  it('keeps at most 10,000 rows an account', async () => {
    const cookie = await signedIn();
    await env.DB.prepare(
      `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ?2)
       INSERT INTO "sync_entry" SELECT ?1, printf('row-%d', i), 'route', ?3, 1, 0, 1 FROM n`,
    )
      .bind(await userId(), ACCOUNT_ROWS, at(0))
      .run();
    expect(await statuses(cookie, [entry(ROUTE)])).toEqual(['limit']);
  });

  it('refuses what it cannot read', async () => {
    const cookie = await signedIn();
    expect((await pull('nope', cookie)).status).toBe(400);
    expect((await push(cookie, [entry(ROUTE), entry(ROUTE)])).status).toBe(400);
    expect((await push(cookie, [])).status).toBe(400);
    expect((await ask(SYNC_PATH, { body: 'not json', cookie })).status).toBe(
      400,
    );
    await push(cookie, [entry(ROUTE)]);
    expect(
      await statuses(cookie, [
        entry(ROUTE, { kind: 'favorite', changedAt: at(3) }),
        entry(FAVORITE, { body: 'not base64url!' }),
        entry(GONE, { deleted: true }),
        entry(FAVORITE, { body: '' }),
      ]),
    ).toEqual(['invalid', 'invalid', 'invalid', 'invalid']);
  });

  it('keeps its copy when a change that is not a deletion comes with an empty body', async () => {
    const cookie = await signedIn();
    await push(cookie, [entry(ROUTE, { body: 'AAAABBBB' })]);
    const index = () =>
      env.DB.prepare(
        'SELECT "changedAt", "deleted", "size", "revision" FROM "sync_entry" WHERE "id" = ?1',
      )
        .bind(ROUTE)
        .first();
    const before = await index();
    expect(
      await statuses(cookie, [entry(ROUTE, { changedAt: at(2), body: '' })]),
    ).toEqual(['invalid']);
    expect(await index()).toEqual(before);
    expect((await page(cookie)).entries).toEqual([
      entry(ROUTE, { body: 'AAAABBBB' }),
    ]);
    // A deletion, which has no body, still passes.
    expect(await statuses(cookie, [mark(ROUTE, at(3))])).toEqual(['accepted']);
    expect((await page(cookie)).entries).toEqual([mark(ROUTE, at(3))]);
    expect(await count('sync_part')).toBe(0);
  });

  it('refuses a body over the longest request before reading it all', async () => {
    const cookie = await signedIn();
    const body = JSON.stringify({
      changes: [entry(ROUTE, { body: bodyOf(ENTRY_BYTES + 100_000) })],
    });
    expect((await ask(SYNC_PATH, { body, cookie })).status).toBe(413);
    // A length declared over the limit is refused without the body.
    expect(
      (
        await ask(SYNC_PATH, {
          body: JSON.stringify({ changes: [entry(ROUTE)] }),
          headers: { 'Content-Length': String(3_000_000) },
          cookie,
        })
      ).status,
    ).toBe(413);
    expect(await count('sync_entry')).toBe(0);
  });

  it('answers at most 120 requests an account an hour', async () => {
    const cookie = await signedIn();
    for (let i = 0; i < LIMITS.sync.max; i++)
      expect((await pull('', cookie)).status).toBe(200);
    const refused = await pull('', cookie);
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get('Retry-After'))).toBeGreaterThan(0);
  }, 60_000);
});

describe('the daily cleanup', () => {
  const past = new Date(Date.now() - 60_000).toISOString();
  /** `n` expired codes of addresses nobody asked again, in one statement. */
  const expiredCodes = (n: number) =>
    env.DB.prepare(
      `WITH RECURSIVE i(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM i WHERE n < ?1)
       INSERT INTO verification (id, identifier, value, expiresAt, createdAt, updatedAt)
       SELECT 'old-' || n, 'sign-in-otp-' || n || '@example.com', 'x', ?2, ?2, ?2 FROM i`,
    )
      .bind(n, past)
      .run();

  it('deletes expired codes and sessions only, and records the database size', async () => {
    await signedIn();
    await askCode('bia@example.com');
    const [{ userId }] = (
      await env.DB.prepare('SELECT userId FROM session').all<{
        userId: string;
      }>()
    ).results;
    await env.DB.prepare(
      `INSERT INTO session (id, expiresAt, token, createdAt, updatedAt, userId)
       VALUES ('gone', ?1, 'gone-token', ?1, ?1, ?2)`,
    )
      .bind(past, userId)
      .run();
    await expiredCodes(3);
    const done = await cleanUp(env.DB, Date.now());
    expect(done).toMatchObject({ verification: 3, session: 1 });
    expect(done.size).toBeGreaterThan(0);
    // The live session and the code just sent stay.
    expect(await count('session')).toBe(1);
    expect(await count('verification')).toBe(1);
    expect(
      await env.DB.prepare(
        `SELECT value FROM sync_meta WHERE name = 'size'`,
      ).first('value'),
    ).toBe(done.size);
  });

  it('deletes in batches and leaves past its rounds for the next day', async () => {
    await expiredCodes(CLEANUP.batch * CLEANUP.rounds + 1);
    const statements: string[] = [];
    const db = new Proxy(env.DB, {
      get: (target, name) =>
        name === 'prepare'
          ? (sql: string) => (statements.push(sql), target.prepare(sql))
          : (Reflect.get(target, name) as unknown),
    });
    expect((await cleanUp(db, Date.now())).verification).toBe(
      CLEANUP.batch * CLEANUP.rounds,
    );
    expect(await count('verification')).toBe(1);
    // Within the 50 queries of one invocation: the rounds of both tables
    // and the size.
    expect(statements.length).toBeLessThanOrEqual(2 * CLEANUP.rounds + 1);
    expect((await cleanUp(env.DB, Date.now())).verification).toBe(1);
  });

  it('runs from the Cron Trigger only where accounts are on', async () => {
    await expiredCodes(2);
    const tasks: Promise<unknown>[] = [];
    const later = {
      waitUntil: (task: Promise<unknown>) => void tasks.push(task),
    } as unknown as typeof ctx;
    await worker.scheduled({}, { ...env, ACCOUNTS: 'off' }, later);
    expect(tasks).toHaveLength(0);
    await worker.scheduled({}, env, later);
    await Promise.all(tasks);
    expect(await count('verification')).toBe(0);
  });
});

describe("the terrain proxy's daily count", () => {
  const noon = Date.UTC(2026, 11, 11, 12);
  const rows = async () =>
    (
      await env.DB.prepare(
        'SELECT name, day, count FROM daily_count ORDER BY day',
      ).all()
    ).results;
  /** `n` requests to `count` at `now`, each write awaited as the Worker's
   * background task; how many were allowed. */
  const take = async (count: DailyCount, n: number, now = noon) => {
    let allowed = 0;
    for (let i = 0; i < n; i++) {
      const taken = count.take(env.DB, now);
      await taken.write;
      if (taken.allowed) allowed++;
    }
    return allowed;
  };

  it("writes an isolate's first request, then one write every FLUSH_EVERY", async () => {
    const count = new DailyCount('terrain', 1000);
    await take(count, 1);
    expect(await rows()).toEqual([
      { name: 'terrain', day: '2026-12-11', count: 1 },
    ]);
    await take(count, FLUSH_EVERY - 1);
    expect((await rows())[0]).toMatchObject({ count: 1 });
    await take(count, 1);
    expect((await rows())[0]).toMatchObject({ count: 1 + FLUSH_EVERY });
  });

  it('adds every isolate to one count of the day and refuses past the cap', async () => {
    const cap = 3 * FLUSH_EVERY;
    const [a, b] = [
      new DailyCount('terrain', cap),
      new DailyCount('terrain', cap),
    ];
    await take(a, 1 + FLUSH_EVERY);
    await take(b, 1 + FLUSH_EVERY);
    expect((await rows())[0]).toMatchObject({ count: 2 + 2 * FLUSH_EVERY });
    // Each isolate refuses once its own count and the total it read reach
    // the cap; what it served before writing again is the room kept.
    const served = (await take(a, cap)) + (await take(b, cap));
    expect(served).toBeLessThanOrEqual(cap);
    expect(served).toBeGreaterThan(FLUSH_EVERY);
    expect(a.take(env.DB, noon).allowed).toBe(false);
    expect(b.take(env.DB, noon).allowed).toBe(false);
  });

  it('starts again at the next UTC day and deletes the days before', async () => {
    const count = new DailyCount('terrain', FLUSH_EVERY);
    await take(count, 2 * FLUSH_EVERY);
    expect(count.take(env.DB, noon).allowed).toBe(false);
    const tomorrow = Date.UTC(2026, 11, 12, 0, 0, 1);
    expect(untilNextDay(Date.UTC(2026, 11, 11, 23, 59, 59))).toBe(1);
    expect(await take(count, 1, tomorrow)).toBe(1);
    expect(await rows()).toEqual([
      { name: 'terrain', day: '2026-12-12', count: 1 },
    ]);
  });

  it('counts nothing and refuses nothing without a database', () => {
    const count = new DailyCount('terrain', 0);
    expect(count.take(undefined, noon)).toEqual({ allowed: true });
  });
});

describe('the migration', () => {
  it("holds every table and column Better Auth's configuration needs", async () => {
    const { toBeCreated, toBeAdded } = await getMigrations(
      createAuth(env, ctx).options,
    );
    expect([...toBeCreated, ...toBeAdded]).toEqual([]);
  });
});

/** The Worker's secrets, as `scripts/worker-secrets.mjs` names them. */
const WORKER_SECRETS = [
  'BETTER_AUTH_SECRET',
  'RESEND_API_KEY',
  'TURNSTILE_SECRET_KEY',
  'RATE_LIMIT_KEY',
];

/** Runs a Deploy script of `scripts/` in `cwd`, with `env` over an environment
 * that holds none of the Worker's secrets. */
function runScript(
  script: string,
  args: string[],
  env: Record<string, string>,
  cwd = process.cwd(),
) {
  const base = Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => !WORKER_SECRETS.includes(name),
    ),
  );
  return promisify(execFile)(
    process.execPath,
    [path.resolve('scripts', script), ...args],
    { cwd, env: { ...base, ...env } },
  );
}

/** The `_headers` a build writes with CLOUDFLARE_ENV as `profile`, from the
 * build's own plugin. */
async function builtHeaders(profile: string | undefined): Promise<string> {
  vi.stubEnv('CLOUDFLARE_ENV', profile);
  try {
    const { generateBundle } = publicFiles(await siteProfile(true), false);
    const files: Record<string, string> = {};
    await (generateBundle as () => Promise<void>).call({
      emitFile: (file: { fileName: string; source: string }) =>
        void (files[file.fileName] = file.source),
    } as never);
    return files._headers;
  } finally {
    vi.unstubAllEnvs();
  }
}

describe('the environments', () => {
  const read = (env?: string, config = 'wrangler.jsonc') =>
    unstable_readConfig({ config, ...(env && { env }) });

  it('turn accounts on in prod, on its own D1 on Cloudflare', () => {
    const prod = read('prod');
    // The maintainer's infrastructure is not in the repository.
    expect(prod.vars).toEqual({
      ACCOUNTS: 'on',
      AUTH_URL: '',
      EMAIL_FROM: '',
    });
    expect(prod.routes).toBeUndefined();
    expect(prod.d1_databases).toEqual([
      {
        binding: 'DB',
        database_name: 'nautavo-prod',
        migrations_dir: 'migrations',
      },
    ]);
  });

  it("run the preview's entry, behind Access, in the preview only", () => {
    const entry = (env?: string) => path.relative('', read(env).main!);
    expect(entry()).toBe('src/worker.ts');
    expect(entry('prod')).toBe('src/worker.ts');
    expect(entry('preview')).toBe('src/worker-preview.ts');
    for (const env of [undefined, 'prod'])
      expect(read(env).vars).not.toHaveProperty('BEHIND_ACCESS');
  });

  it('run the daily cleanup in prod only (5 Cron Triggers per account)', () => {
    expect(read('prod').triggers).toEqual({ crons: ['0 0 * * *'] });
    for (const env of [undefined, 'preview'])
      expect(read(env).triggers.crons ?? []).toEqual([]);
  });

  describe('published by Deploy', () => {
    const values = {
      CLOUDFLARE_ENV: 'prod',
      SITE_ORIGIN: 'https://example.com',
      EMAIL_FROM: 'Example <no-reply@example.com>',
      D1_DATABASE_ID: '00000000-0000-4000-8000-000000000000',
    };
    let dir: string;
    let out: string;
    /** A checkout of its own, with the build made for prod. */
    beforeEach(async () => {
      dir = await mkdtemp(path.join(tmpdir(), 'worker-config-'));
      out = path.join(dir, '.deploy.local/wrangler.json');
      await copyFile('wrangler.jsonc', path.join(dir, 'wrangler.jsonc'));
      await mkdir(path.join(dir, 'dist'));
      await build(await builtHeaders('prod'));
    });
    afterEach(() => rm(dir, { recursive: true }));
    const build = (headers: string) =>
      writeFile(path.join(dir, 'dist/_headers'), headers);
    const write = (env: Record<string, string> = {}) =>
      runScript('worker-config.mjs', [], { ...values, ...env }, dir);
    /** Expects the script to stop for `reason`, with nothing written. */
    const refuses = async (reason: string, env?: Record<string, string>) => {
      await expect(write(env)).rejects.toThrow(reason);
      await expect(stat(out)).rejects.toThrow();
    };

    it("get prod's domain, sender and D1 from its environment, with every limit", async () => {
      await write();
      const prod = read('prod', out);
      expect(prod.routes).toEqual([
        { pattern: 'example.com', custom_domain: true },
      ]);
      expect(prod.vars).toEqual({
        ACCOUNTS: 'on',
        AUTH_URL: 'https://example.com',
        EMAIL_FROM: 'Example <no-reply@example.com>',
      });
      expect(prod.d1_databases[0]).toMatchObject({
        database_name: 'nautavo-prod',
        database_id: values.D1_DATABASE_ID,
      });
      // Its paths still lead to the checkout's files, and its Worker is the
      // site's, whose limits the profiles' test above measures.
      const from = (file: string) =>
        path.relative(dir, path.resolve(path.dirname(out), file));
      expect(from(prod.d1_databases[0].migrations_dir!)).toBe('migrations');
      expect(from(prod.assets!.directory!)).toBe('dist');
      expect(from(prod.main!)).toBe('src/worker.ts');
      for (const { name, simple } of prod.ratelimits)
        expect(simple, name).toEqual({
          limit: name === 'GEOCODE_LIMIT' ? 30 : 60,
          period: 60,
        });
      // The daily cleanup's trigger is published with it.
      expect(prod.triggers).toEqual({ crons: ['0 0 * * *'] });
    });

    it.each([
      ['SITE_ORIGIN', { SITE_ORIGIN: '' }],
      ['SITE_ORIGIN', { SITE_ORIGIN: 'http://example.com' }],
      ['EMAIL_FROM', { EMAIL_FROM: 'no-reply@example.com' }],
      ['D1_DATABASE_ID', { D1_DATABASE_ID: 'prod' }],
      ['CLOUDFLARE_ENV', { CLOUDFLARE_ENV: '' }],
      ['no environment', { CLOUDFLARE_ENV: 'unknown' }],
    ])(
      'not with a missing or malformed value: %s, by %o',
      (reason, env: Record<string, string>) => refuses(reason, env),
    );

    it("never the preview's build or profile", async () => {
      const preview = await builtHeaders('preview');
      expect(preview).toContain('X-Robots-Tag: noindex');
      await build(preview);
      await refuses('not of a build for the environment prod');
      await refuses('never published', { CLOUDFLARE_ENV: 'preview' });
    });

    it('never a build that names no profile, or none at all', async () => {
      await build(readRepoFile('public/_headers'));
      await refuses('not of a build');
      await rm(path.join(dir, 'dist/_headers'));
      await refuses('not of a build');
    });

    it("never prod with the preview's entry, though built for prod", async () => {
      const file = path.join(dir, 'wrangler.jsonc');
      const config = await readFile(file, 'utf8');
      const name = '"name": "nautavo-prod",';
      expect(config).toContain(name);
      await writeFile(
        file,
        config.replace(name, `${name} "main": "src/worker-preview.ts",`),
      );
      await refuses('does not agree');
      await writeFile(file, config);
      await write();
    });

    it('after the builds, which are made for prod, and before anything is sent', () => {
      const steps = readRepoFile('.github/workflows/deploy.yml')
        .replace(/^ *#.*$/gm, '')
        .split(/^ {6}- /m);
      const at = (command: string) =>
        steps.flatMap((step, i) => (step.includes(command) ? [i] : []));
      const [sent, published] = at('npm run deploy');
      const order = [
        at('build-versions.mjs'),
        at('.publish.local/live\n'),
        at('keep-versions.mjs "$SITE_ORIGIN" "$PREVIOUS" "$SHA"'),
        at('worker-config.mjs'),
        [sent],
        // The version just sent, then what is live by now.
        at('.publish.local/previous/dist\n'),
        at('live-version.mjs "$SHA" "$PREVIOUS"'),
        at('npm run migrate'),
        [published],
        at('"$SITE_ORIGIN" dist\n'),
      ];
      expect(order.map(({ length }) => length)).toEqual(order.map(() => 1));
      expect(order.flat()).toEqual(order.flat().sort((a, b) => a - b));
      // The build without a name is prod's (dev-mode.test.ts).
      expect(steps[order[0][0]]).not.toContain('CLOUDFLARE_ENV');
      expect(steps[order[3][0]]).toContain('CLOUDFLARE_ENV: prod');
      for (const step of [...at('npm run migrate'), sent, published]) {
        expect(steps[step]).toContain('CLOUDFLARE_ENV: prod');
        expect(steps[step]).toContain('--config .deploy.local/wrangler.json');
      }
    });
  });

  it("check the Worker's secrets and write them for its version, never printing them", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'worker-secrets-'));
    const out = path.join(dir, 'secrets.json');
    // Made-up values, each one easy to find in any output.
    const values = Object.fromEntries(
      WORKER_SECRETS.map((name) => [name, `made-up-${name.toLowerCase()}`]),
    );
    const printed = ({ stdout, stderr }: { stdout: string; stderr: string }) =>
      Object.values(values).filter((value) =>
        `${stdout}${stderr}`.includes(value),
      );
    try {
      // Checked only: nothing written.
      expect(
        printed(await runScript('worker-secrets.mjs', [], values)),
      ).toEqual([]);
      await expect(stat(out)).rejects.toThrow();

      // Written: exactly the four, readable by its owner only.
      expect(
        printed(await runScript('worker-secrets.mjs', [out], values)),
      ).toEqual([]);
      expect(JSON.parse(await readFile(out, 'utf8'))).toEqual(values);
      expect((await stat(out)).mode & 0o777).toBe(0o600);
      // Never over a file already there.
      await expect(
        runScript('worker-secrets.mjs', [out], values),
      ).rejects.toThrow();
      await rm(out);

      // A missing or empty one stops it, naming only the missing ones and
      // writing nothing.
      // RESEND_API_KEY not in the environment at all, RATE_LIMIT_KEY empty.
      const withoutResend = Object.fromEntries(
        Object.entries(values).filter(([name]) => name !== 'RESEND_API_KEY'),
      );
      const refused = (await runScript('worker-secrets.mjs', [out], {
        ...withoutResend,
        RATE_LIMIT_KEY: '',
      }).then(
        () => null,
        (error: unknown) => error,
      )) as { stdout: string; stderr: string } | null;
      expect(refused?.stderr).toContain(
        "Set these secrets in Deploy's environment: RESEND_API_KEY, RATE_LIMIT_KEY.",
      );
      expect(printed(refused!)).toEqual([]);
      await expect(stat(out)).rejects.toThrow();
    } finally {
      await rm(dir, { recursive: true });
    }
  });

  it('run the preview on a local D1 of its own, never published', () => {
    const preview = read('preview');
    // Its address and sender come from .dev.vars.preview on its server.
    expect(preview.vars).toEqual({
      BEHIND_ACCESS: 'on',
      ACCOUNTS: 'on',
      AUTH_URL: '',
      EMAIL_FROM: '',
    });
    expect(preview.routes).toBeUndefined();
    const ids = [undefined, 'preview'].map(
      (env) => read(env).d1_databases[0].database_id,
    );
    expect(new Set(ids).size).toBe(ids.length);
    expect(preview.d1_databases[0].migrations_dir).toBe('migrations');
  });
});

describe('request limits', () => {
  it('count in fixed windows that start again once over', async () => {
    const rule = { window: 60, max: 2 };
    const at = (now: number) => consume(env.DB, 'secret', 'key', rule, now);
    expect((await at(0)).allowed).toBe(true);
    expect((await at(1000)).allowed).toBe(true);
    expect(await at(2000)).toEqual({ allowed: false, retryAfter: 58 });
    expect((await at(60_000)).allowed).toBe(true);
  });
});
