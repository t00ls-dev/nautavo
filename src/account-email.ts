// The code emails (docs/ACCOUNTS.md), the sign-in's and the deletion's, sent through Resend. The
// Worker cannot load src/i18n.ts (it reads Vite's import.meta.env), so the
// email's texts live here, in each language.
import { detectLanguage, type Language } from './languages.ts';

/** Resend's endpoint for one email (docs/SERVICES.md). */
export const RESEND_URL = 'https://api.resend.com/emails';
/** How long the Worker waits for Resend. */
const DEADLINE = 10_000;

/** The language a request asks for: that of its first choice, if there is one. */
export const emailLanguage = (acceptLanguage: string | null): Language =>
  detectLanguage([acceptLanguage?.split(/[,;]/)[0].trim() ?? '']);

/** What a code is for: the email says so, and never one for the other. */
export type CodeFor = 'sign-in' | 'deletion';

/**
 * The subject, the plain text and the title of the HTML each say "verification
 * code" right beside the digits, the common name for it in every language. That
 * it helps an email app offer the code was inferred, as none documents what it
 * looks for, and it was not enough for Gmail (#547, docs/ACCOUNTS.md).
 */
const TEXTS = {
  'en-US': {
    expiry: 'It expires in 10 minutes and works once.',
    share: 'Do not share this code.',
    'sign-in': {
      subject: (code: string) => `${code} is your Nautavo verification code`,
      intro: 'Your verification code to sign in to Nautavo:',
      ignore: 'If you did not ask for it, ignore this email.',
      title: 'Your verification code',
      lead: "Enter this code on Nautavo's sign-in screen.",
      why: 'Sent because a sign-in code was asked for this address.',
    },
    deletion: {
      subject: (code: string) =>
        `${code} is your verification code to delete your Nautavo account`,
      intro: 'Your verification code to delete your Nautavo account:',
      ignore:
        'If you did not ask for it, ignore this email: your account stays as it is.',
      title: 'Your verification code to delete the account',
      lead: 'Enter this code on Nautavo. The account is deleted only in the last step.',
      why: "Sent because the account's deletion was asked for from a signed-in browser.",
    },
  },
  'pt-BR': {
    expiry: 'Ele vale por 10 minutos e funciona uma vez.',
    share: 'Não compartilhe este código.',
    'sign-in': {
      subject: (code: string) =>
        `${code} é o seu código de verificação do Nautavo`,
      intro: 'Seu código de verificação para entrar no Nautavo:',
      ignore: 'Se você não pediu, ignore este e-mail.',
      title: 'Seu código de verificação',
      lead: 'Digite este código na tela de entrada do Nautavo.',
      why: 'Enviado porque um código de entrada foi pedido para este endereço.',
    },
    deletion: {
      subject: (code: string) =>
        `${code} é o código de verificação para excluir sua conta do Nautavo`,
      intro: 'Seu código de verificação para excluir sua conta do Nautavo:',
      ignore:
        'Se você não pediu, ignore este e-mail: sua conta continua como está.',
      title: 'Seu código de verificação para excluir a conta',
      lead: 'Digite este código no Nautavo. A conta só é excluída na última etapa.',
      why: 'Enviado porque a exclusão da conta foi pedida em um navegador conectado a ela.',
    },
  },
  es: {
    expiry: 'Caduca en 10 minutos y sirve una sola vez.',
    share: 'No compartas este código.',
    'sign-in': {
      subject: (code: string) =>
        `${code} es tu código de verificación de Nautavo`,
      intro: 'Tu código de verificación para iniciar sesión en Nautavo:',
      ignore: 'Si no lo pediste, ignora este correo.',
      title: 'Tu código de verificación',
      lead: 'Escribe este código en la pantalla de inicio de sesión de Nautavo.',
      why: 'Enviado porque se pidió un código de inicio de sesión para esta dirección.',
    },
    deletion: {
      subject: (code: string) =>
        `${code} es tu código de verificación para eliminar tu cuenta de Nautavo`,
      intro: 'Tu código de verificación para eliminar tu cuenta de Nautavo:',
      ignore:
        'Si no lo pediste, ignora este correo: tu cuenta sigue como está.',
      title: 'Tu código de verificación para eliminar la cuenta',
      lead: 'Escribe este código en Nautavo. La cuenta solo se elimina en el último paso.',
      why: 'Enviado porque se pidió eliminar la cuenta desde un navegador con la sesión iniciada.',
    },
  },
  'fr-FR': {
    expiry: "Il expire dans 10 minutes et ne sert qu'une fois.",
    share: 'Ne partagez pas ce code.',
    'sign-in': {
      subject: (code: string) =>
        `${code} est votre code de vérification Nautavo`,
      intro: 'Votre code de vérification pour vous connecter à Nautavo\u00a0:',
      ignore: "Si vous ne l'avez pas demandé, ignorez cet e-mail.",
      title: 'Votre code de vérification',
      lead: "Saisissez ce code sur l'écran de connexion de Nautavo.",
      why: "Envoyé parce qu'un code de connexion a été demandé pour cette adresse.",
    },
    deletion: {
      subject: (code: string) =>
        `${code} est votre code de vérification pour supprimer votre compte Nautavo`,
      intro:
        'Votre code de vérification pour supprimer votre compte Nautavo\u00a0:',
      ignore:
        "Si vous ne l'avez pas demandé, ignorez cet e-mail\u00a0: votre compte reste tel quel.",
      title: 'Votre code de vérification pour supprimer le compte',
      lead: "Saisissez ce code dans Nautavo. Le compte n'est supprimé qu'à la dernière étape.",
      why: 'Envoyé parce que la suppression du compte a été demandée depuis un navigateur connecté.',
    },
  },
  'de-DE': {
    expiry: 'Er läuft in 10 Minuten ab und gilt nur einmal.',
    share: 'Gib diesen Code nicht weiter.',
    'sign-in': {
      subject: (code: string) =>
        `${code} ist dein Bestätigungscode für Nautavo`,
      intro: 'Dein Bestätigungscode für die Anmeldung bei Nautavo:',
      ignore: 'Wenn du ihn nicht angefordert hast, ignoriere diese E-Mail.',
      title: 'Dein Bestätigungscode',
      lead: 'Gib diesen Code auf dem Anmeldebildschirm von Nautavo ein.',
      why: 'Gesendet, weil für diese Adresse ein Anmeldecode angefordert wurde.',
    },
    deletion: {
      subject: (code: string) =>
        `${code} ist dein Bestätigungscode zum Löschen deines Nautavo-Kontos`,
      intro: 'Dein Bestätigungscode zum Löschen deines Nautavo-Kontos:',
      ignore:
        'Wenn du ihn nicht angefordert hast, ignoriere diese E-Mail: Dein Konto bleibt, wie es ist.',
      title: 'Dein Bestätigungscode zum Löschen des Kontos',
      lead: 'Gib diesen Code in Nautavo ein. Das Konto wird erst im letzten Schritt gelöscht.',
      why: 'Gesendet, weil das Löschen des Kontos in einem angemeldeten Browser angefordert wurde.',
    },
  },
  'it-IT': {
    expiry: 'Scade tra 10 minuti e si può usare una sola volta.',
    share: 'Non condividere questo codice.',
    'sign-in': {
      subject: (code: string) => `${code} è il tuo codice di verifica Nautavo`,
      intro: 'Il tuo codice di verifica per accedere a Nautavo:',
      ignore: "Se non l'hai richiesto, ignora questa e-mail.",
      title: 'Il tuo codice di verifica',
      lead: 'Inserisci questo codice nella schermata di accesso di Nautavo.',
      why: 'Inviata perché è stato richiesto un codice di accesso per questo indirizzo.',
    },
    deletion: {
      subject: (code: string) =>
        `${code} è il tuo codice di verifica per eliminare il tuo account Nautavo`,
      intro: 'Il tuo codice di verifica per eliminare il tuo account Nautavo:',
      ignore:
        "Se non l'hai richiesto, ignora questa e-mail: il tuo account resta com'è.",
      title: "Il tuo codice di verifica per eliminare l'account",
      lead: "Inserisci questo codice in Nautavo. L'account viene eliminato solo nell'ultimo passaggio.",
      why: "Inviata perché in un browser con l'accesso effettuato è stata richiesta l'eliminazione dell'account.",
    },
  },
  'nl-NL': {
    expiry: 'Hij verloopt over 10 minuten en werkt maar één keer.',
    share: 'Deel deze code niet.',
    'sign-in': {
      subject: (code: string) => `${code} is je verificatiecode voor Nautavo`,
      intro: 'Je verificatiecode om in te loggen bij Nautavo:',
      ignore: 'Heb je hem niet aangevraagd, negeer deze e-mail dan.',
      title: 'Je verificatiecode',
      lead: 'Voer deze code in op het inlogscherm van Nautavo.',
      why: 'Verstuurd omdat er voor dit adres een inlogcode is aangevraagd.',
    },
    deletion: {
      subject: (code: string) =>
        `${code} is je verificatiecode om je Nautavo-account te verwijderen`,
      intro: 'Je verificatiecode om je Nautavo-account te verwijderen:',
      ignore:
        'Heb je hem niet aangevraagd, negeer deze e-mail dan: je account blijft zoals het is.',
      title: 'Je verificatiecode om het account te verwijderen',
      lead: 'Voer deze code in Nautavo in. Het account wordt pas bij de laatste stap verwijderd.',
      why: 'Verstuurd omdat in een ingelogde browser is gevraagd het account te verwijderen.',
    },
  },
  'ja-JP': {
    expiry: '有効期間は10分で、1回だけ使えます。',
    share: 'このコードを他人に教えないでください。',
    'sign-in': {
      subject: (code: string) => `${code} はNautavoの確認コードです`,
      intro: 'Nautavoにログインするための確認コード：',
      ignore: '心当たりがない場合は、このメールを無視してください。',
      title: '確認コード',
      lead: 'このコードをNautavoのログイン画面に入力してください。',
      why: 'このメールアドレスでログインコードの送信がリクエストされたため、お送りしています。',
    },
    deletion: {
      subject: (code: string) =>
        `${code} はNautavoアカウントを削除するための確認コードです`,
      intro: 'Nautavoアカウントを削除するための確認コード：',
      ignore:
        '心当たりがない場合は、このメールを無視してください。アカウントはそのまま残ります。',
      title: 'アカウントを削除するための確認コード',
      lead: 'このコードをNautavoに入力してください。アカウントは最後の手順で初めて削除されます。',
      why: 'ログイン中のブラウザでアカウントの削除手続きが行われたため、お送りしています。',
    },
  },
  'zh-Hans': {
    expiry: '验证码 10 分钟内有效，只能使用一次。',
    share: '请勿将此验证码告诉他人。',
    'sign-in': {
      subject: (code: string) => `${code} 是你的 Nautavo 验证码`,
      intro: '用于登录 Nautavo 的验证码：',
      ignore: '如果不是你本人请求的，请忽略此邮件。',
      title: '你的验证码',
      lead: '请在 Nautavo 的登录界面输入此验证码。',
      why: '你收到此邮件，是因为有人请求向此邮箱发送登录验证码。',
    },
    deletion: {
      subject: (code: string) => `${code} 是用于删除 Nautavo 账户的验证码`,
      intro: '用于删除 Nautavo 账户的验证码：',
      ignore: '如果不是你本人请求的，请忽略此邮件，你的账户不会有任何变化。',
      title: '用于删除账户的验证码',
      lead: '请在 Nautavo 中输入此验证码。只有完成最后一步，账户才会被删除。',
      why: '你收到此邮件，是因为有人在已登录的浏览器中请求删除账户。',
    },
  },
  'zh-Hant': {
    expiry: '驗證碼 10 分鐘內有效，只能使用一次。',
    share: '請勿將此驗證碼告訴他人。',
    'sign-in': {
      subject: (code: string) => `${code} 是你的 Nautavo 驗證碼`,
      intro: '用於登入 Nautavo 的驗證碼：',
      ignore: '如果不是你本人要求的，請忽略此郵件。',
      title: '你的驗證碼',
      lead: '請在 Nautavo 的登入畫面輸入此驗證碼。',
      why: '你收到此郵件，是因為有人要求向此電子郵件地址寄送登入驗證碼。',
    },
    deletion: {
      subject: (code: string) => `${code} 是用於刪除 Nautavo 帳號的驗證碼`,
      intro: '用於刪除 Nautavo 帳號的驗證碼：',
      ignore: '如果不是你本人要求的，請忽略此郵件，你的帳號不會有任何變化。',
      title: '用於刪除帳號的驗證碼',
      lead: '請在 Nautavo 中輸入此驗證碼。只有完成最後一步，帳號才會被刪除。',
      why: '你收到此郵件，是因為有人在已登入的瀏覽器中要求刪除帳號。',
    },
  },
  'th-TH': {
    expiry: 'รหัสใช้ได้ 10 นาทีและใช้ได้ครั้งเดียว',
    share: 'อย่าบอกรหัสนี้กับผู้อื่น',
    'sign-in': {
      subject: (code: string) => `${code} คือรหัส Nautavo ของคุณ`,
      intro: 'รหัสสำหรับเข้าสู่ระบบ Nautavo:',
      ignore: 'หากคุณไม่ได้ขอรหัสนี้ ไม่ต้องสนใจอีเมลฉบับนี้',
      title: 'รหัสของคุณ',
      lead: 'ป้อนรหัสนี้ในหน้าเข้าสู่ระบบของ Nautavo',
      why: 'คุณได้รับอีเมลนี้เพราะมีการขอรหัสเข้าสู่ระบบสำหรับที่อยู่อีเมลนี้',
    },
    deletion: {
      subject: (code: string) => `${code} คือรหัสสำหรับลบบัญชี Nautavo ของคุณ`,
      intro: 'รหัสสำหรับลบบัญชี Nautavo ของคุณ:',
      ignore: 'หากคุณไม่ได้ขอรหัสนี้ ไม่ต้องสนใจอีเมลฉบับนี้ บัญชีของคุณจะยังคงเดิม',
      title: 'รหัสสำหรับลบบัญชีของคุณ',
      lead: 'ป้อนรหัสนี้ใน Nautavo บัญชีจะถูกลบเมื่อถึงขั้นตอนสุดท้ายเท่านั้น',
      why: 'คุณได้รับอีเมลนี้เพราะมีการขอลบบัญชีจากเบราว์เซอร์ที่เข้าสู่ระบบอยู่',
    },
  },
  'ru-RU': {
    expiry: 'Код действует 10 минут и подходит только один раз.',
    share: 'Никому не сообщайте этот код.',
    'sign-in': {
      subject: (code: string) => `${code}: ваш код для Nautavo`,
      intro: 'Код для входа в Nautavo:',
      ignore:
        'Если вы его не запрашивали, просто не обращайте внимания на это письмо.',
      title: 'Ваш код',
      lead: 'Введите этот код на экране входа в Nautavo.',
      why: 'Вы получили это письмо, потому что для этого адреса запросили код входа.',
    },
    deletion: {
      subject: (code: string) => `${code}: код для удаления аккаунта Nautavo`,
      intro: 'Код для удаления вашего аккаунта Nautavo:',
      ignore:
        'Если вы его не запрашивали, просто не обращайте внимания на это письмо: с аккаунтом ничего не произойдёт.',
      title: 'Код для удаления аккаунта',
      lead: 'Введите этот код в Nautavo. Аккаунт будет удалён только на последнем шаге.',
      why: 'Вы получили это письмо, потому что в браузере, где выполнен вход, запросили удаление аккаунта.',
    },
  },
  'ko-KR': {
    expiry: '코드는 10분 동안 유효하며 한 번만 사용할 수 있습니다.',
    share: '이 코드를 다른 사람에게 알려 주지 마세요.',
    'sign-in': {
      subject: (code: string) => `${code}: Nautavo 코드`,
      intro: 'Nautavo에 로그인하기 위한 코드:',
      ignore: '요청하지 않았다면 이 이메일을 무시하세요.',
      title: '로그인 코드',
      lead: 'Nautavo 로그인 화면에 이 코드를 입력하세요.',
      why: '이 주소로 로그인 코드가 요청되어 이 이메일을 보냈습니다.',
    },
    deletion: {
      subject: (code: string) => `${code}: Nautavo 계정 삭제 코드`,
      intro: 'Nautavo 계정을 삭제하기 위한 코드:',
      ignore:
        '요청하지 않았다면 이 이메일을 무시하세요. 계정은 그대로 유지됩니다.',
      title: '계정 삭제 코드',
      lead: 'Nautavo에 이 코드를 입력하세요. 계정은 마지막 단계에서만 삭제됩니다.',
      why: '로그인된 브라우저에서 계정 삭제가 요청되어 이 이메일을 보냈습니다.',
    },
  },
  'id-ID': {
    expiry: 'Kode berlaku 10 menit dan hanya bisa dipakai sekali.',
    share: 'Jangan berikan kode ini kepada siapa pun.',
    'sign-in': {
      subject: (code: string) => `${code} adalah kode verifikasi Nautavo Anda`,
      intro: 'Kode verifikasi untuk masuk ke Nautavo:',
      ignore: 'Jika Anda tidak memintanya, abaikan email ini.',
      title: 'Kode verifikasi Anda',
      lead: 'Masukkan kode ini di layar masuk Nautavo.',
      why: 'Dikirim karena ada permintaan kode masuk untuk alamat email ini.',
    },
    deletion: {
      subject: (code: string) =>
        `${code} adalah kode verifikasi untuk menghapus akun Nautavo Anda`,
      intro: 'Kode verifikasi untuk menghapus akun Nautavo Anda:',
      ignore:
        'Jika Anda tidak memintanya, abaikan email ini: akun Anda tetap seperti semula.',
      title: 'Kode verifikasi untuk menghapus akun Anda',
      lead: 'Masukkan kode ini di Nautavo. Akun baru dihapus pada langkah terakhir.',
      why: 'Dikirim karena ada permintaan penghapusan akun dari browser yang sudah masuk.',
    },
  },
} satisfies Record<Language, unknown>;

/**
 * Where the email's pictures are served on the site (`public/email/`,
 * docs/BRAND.md): the logo and Navi, the same files for everyone, with
 * nothing about who opens them.
 */
export const LOGO_PATH = '/email/logo.png';
export const NAVI_PATH = '/email/navi.png';

/** The brand's colors, as the site and Navi's kit use them (docs/BRAND.md). */
const INK = '#102a43',
  MUTED = '#52616d',
  MINT = '#e7f3f1',
  LINE = '#d6e6e1',
  PAGE = '#f1f7f5';
/** The site's system font stack (docs/BRAND.md): no web font is loaded. */
const FONT = "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif";

/** Sentences one after the other: a full-width stop takes no space after it. */
const together = (...sentences: string[]) =>
  sentences.join(' ').replaceAll('。 ', '。');

/**
 * The email for `code` in `language`, for what `why` says: subject, text and HTML. The
 * HTML reads whole with images blocked, styles inline and no script, link
 * or tracking; its pictures come from `site`: the logo, named Nautavo by its
 * alt, and Navi, decoration with an empty alt. The inline sizes are a
 * phone's, for the clients that drop the style blocks; a wide screen gets
 * larger ones. The code comes right after the title, but not sooner in the
 * preview text, which starts with the hidden line. Its six digits are one
 * word, spaced by letter-spacing only and alone in their element, so a double
 * click takes them and nothing else, and `speak-as` asks a screen reader for
 * one digit at a time. With a mouse, `user-select` lets a click take
 * them too, and keeps the line break out of WebKit's triple click; Firefox
 * keeps its own selection, already exact, since a double click there would
 * take nothing. That rule has a style block of its own: a client that refuses
 * it keeps the other.
 */
function codeEmail(
  code: string,
  language: Language,
  site: string,
  why: CodeFor,
) {
  const { expiry, share } = TEXTS[language];
  const text = { expiry, share, ...TEXTS[language][why] };
  const logo = new URL(LOGO_PATH, site).href;
  const navi = new URL(NAVI_PATH, site).href;
  return {
    subject: text.subject(code),
    text: `${text.intro}\n\n${code}\n\n${text.expiry}\n${together(text.share, text.ignore)}\n`,
    html: `<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>${text.title}</title>
<style>
@media (min-width:481px){.n-pad{padding-left:28px!important;padding-right:28px!important}.n-hero-text{padding:24px 0 24px 24px!important}.n-title{font-size:28px!important;line-height:34px!important}.n-navi{width:96px!important;height:132px!important}.n-code{font-size:40px!important;letter-spacing:10px!important;padding-left:10px!important}}
</style>
<style>
@media (hover:hover) and (pointer:fine){.n-code{-webkit-user-select:all;user-select:all;-moz-user-select:text}}
</style>
</head>
<body style="margin:0;padding:0;background:${PAGE};font-family:${FONT}${language === 'ko-KR' ? ';word-break:keep-all' : ''}">
<div style="display:none;max-height:0;overflow:hidden">${together(text.expiry, text.lead)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAGE}"><tr><td align="center" style="padding:24px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:${FONT};background:#ffffff;border:1px solid ${LINE};border-radius:20px">
<tr><td class="n-pad" style="padding:24px 16px 8px">
<div style="font-size:24px;line-height:32px;font-weight:700;color:${INK}"><img src="${logo}" width="166" height="32" alt="Nautavo" style="display:block;width:166px;height:32px;border:0;font-size:24px;line-height:32px;font-weight:700;color:${INK}"></div>
</td></tr>
<tr><td class="n-pad" style="padding:16px 16px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${MINT};border-radius:16px"><tr>
<td class="n-hero-text" valign="middle" style="padding:20px 0 20px 16px">
<h1 class="n-title" style="margin:0;font-size:20px;line-height:26px;font-weight:700;color:${INK}">${text.title}</h1>
</td>
<td valign="bottom" align="right" width="72" style="padding:16px 20px 0 12px"><img class="n-navi" src="${navi}" width="72" height="99" alt="" style="display:block;width:72px;height:99px;border:0"></td>
</tr></table>
</td></tr>
<tr><td class="n-pad" style="padding:20px 16px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6faf9;border:2px solid #bfd9d2;border-radius:16px"><tr><td align="center" style="padding:20px 12px">
<p class="n-code" style="margin:0;padding-left:6px;font-size:32px;font-variant-numeric:tabular-nums;line-height:48px;font-weight:700;letter-spacing:6px;speak-as:digits;color:${INK}">${code}</p>
<p style="margin:12px 0 0;font-size:15px;line-height:22px;color:${MUTED}">${text.expiry}</p>
</td></tr></table>
</td></tr>
<tr><td class="n-pad" style="padding:16px 16px 0">
<p style="margin:0;font-size:16px;line-height:24px;color:${INK}">${text.lead}</p>
</td></tr>
<tr><td class="n-pad" style="padding:16px 16px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${LINE};border-bottom:1px solid ${LINE}"><tr><td style="padding:16px 0">
<p style="margin:0;font-size:16px;line-height:24px;font-weight:700;color:${INK}">${text.share}</p>
<p style="margin:4px 0 0;font-size:15px;line-height:22px;color:${MUTED}">${text.ignore}</p>
</td></tr></table>
</td></tr>
<tr><td class="n-pad" style="padding:16px 16px 24px">
<p style="margin:0;font-size:13px;line-height:20px;color:${MUTED}">${text.why}</p>
</td></tr>
</table>
</td></tr></table>
</body>
</html>`,
  };
}

/** Sends a code; throws when Resend refuses it. */
export async function sendCode(
  apiKey: string,
  from: string,
  to: string,
  code: string,
  language: Language,
  site: string,
  why: CodeFor,
): Promise<void> {
  const response = await fetch(RESEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      ...codeEmail(code, language, site, why),
    }),
    signal: AbortSignal.timeout(DEADLINE),
  });
  if (!response.ok) throw new Error(`Resend answered ${response.status}`);
}
