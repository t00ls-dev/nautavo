// The code emails (docs/ACCOUNTS.md), the sign-in's and the deletion's, sent through Resend. The
// Worker cannot load src/i18n.ts (it reads Vite's import.meta.env), so the
// email's two languages live here, English first.

/** Resend's endpoint for one email (docs/SERVICES.md). */
export const RESEND_URL = 'https://api.resend.com/emails';
/** How long the Worker waits for Resend. */
const DEADLINE = 10_000;

export type EmailLanguage = 'en' | 'pt';
/** The language a request asks for: Portuguese when its first choice is. */
export function emailLanguage(acceptLanguage: string | null): EmailLanguage {
  const first = acceptLanguage?.split(',')[0]?.trim().toLowerCase() ?? '';
  return first === 'pt' || first.startsWith('pt-') ? 'pt' : 'en';
}

/** What a code is for: the email says so, and never one for the other. */
export type CodeFor = 'sign-in' | 'deletion';

const TEXTS = {
  en: {
    expiry: 'It expires in 10 minutes and works once.',
    share: 'Do not share this code.',
    'sign-in': {
      subject: (code: string) => `${code} is your Nautavo code`,
      intro: 'Your code to sign in to Nautavo:',
      ignore: 'If you did not ask for it, ignore this email.',
      title: 'Your sign-in code',
      lead: "Enter the code below on Nautavo's sign-in screen.",
      why: 'Sent because a sign-in code was asked for this address.',
    },
    deletion: {
      subject: (code: string) =>
        `${code} is your code to delete your Nautavo account`,
      intro: 'Your code to delete your Nautavo account:',
      ignore:
        'If you did not ask for it, ignore this email: your account stays as it is.',
      title: 'Your code to delete the account',
      lead: 'Enter the code below on Nautavo. The account is deleted only in the last step.',
      why: "Sent because the account's deletion was asked for from a signed-in browser.",
    },
  },
  pt: {
    expiry: 'Ele vale por 10 minutos e funciona uma vez.',
    share: 'Não compartilhe este código.',
    'sign-in': {
      subject: (code: string) => `${code} é o seu código do Nautavo`,
      intro: 'Seu código para entrar no Nautavo:',
      ignore: 'Se você não pediu, ignore este e-mail.',
      title: 'Seu código de entrada',
      lead: 'Digite o código abaixo na tela de entrada do Nautavo.',
      why: 'Enviado porque um código de entrada foi pedido para este endereço.',
    },
    deletion: {
      subject: (code: string) =>
        `${code} é o código para excluir sua conta do Nautavo`,
      intro: 'Seu código para excluir sua conta do Nautavo:',
      ignore:
        'Se você não pediu, ignore este e-mail: sua conta continua como está.',
      title: 'Seu código para excluir a conta',
      lead: 'Digite o código abaixo no Nautavo. A conta só é excluída na última etapa.',
      why: 'Enviado porque a exclusão da conta foi pedida em um navegador conectado a ela.',
    },
  },
} satisfies Record<EmailLanguage, unknown>;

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

/**
 * The email for `code` in `language`, for what `why` says: subject, text and HTML. The
 * HTML reads whole with images blocked, styles inline and no script, link
 * or tracking; its pictures come from `site`: the logo, named Nautavo by its
 * alt, and Navi, decoration with an empty alt. The six
 * digits stay one word, spaced by letter-spacing only, so a copy has no
 * spaces.
 */
function codeEmail(
  code: string,
  language: EmailLanguage,
  site: string,
  why: CodeFor,
) {
  const { expiry, share } = TEXTS[language];
  const text = { expiry, share, ...TEXTS[language][why] };
  const logo = new URL(LOGO_PATH, site).href;
  const navi = new URL(NAVI_PATH, site).href;
  return {
    subject: text.subject(code),
    text: `${text.intro}\n\n${code}\n\n${text.expiry}\n${text.share} ${text.ignore}\n`,
    html: `<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>${text.title}</title>
<style>
@media (max-width:480px){.n-pad{padding-left:16px!important;padding-right:16px!important}.n-hero-text{padding:20px 0 20px 16px!important}.n-title{font-size:24px!important;line-height:30px!important}.n-navi{width:72px!important;height:auto!important}.n-code{font-size:32px!important;letter-spacing:6px!important;padding-left:6px!important}}
</style>
</head>
<body style="margin:0;padding:0;background:${PAGE};font-family:${FONT}">
<div style="display:none;max-height:0;overflow:hidden">${text.expiry}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAGE}"><tr><td align="center" style="padding:24px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:${FONT};background:#ffffff;border:1px solid ${LINE};border-radius:20px">
<tr><td class="n-pad" style="padding:24px 28px 8px">
<div style="font-size:24px;line-height:32px;font-weight:700;color:${INK}"><img src="${logo}" width="166" height="32" alt="Nautavo" style="display:block;width:166px;height:32px;border:0;font-size:24px;line-height:32px;font-weight:700;color:${INK}"></div>
</td></tr>
<tr><td class="n-pad" style="padding:16px 28px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${MINT};border-radius:16px"><tr>
<td class="n-hero-text" valign="middle" style="padding:24px 0 24px 24px">
<h1 class="n-title" style="margin:0;font-size:28px;line-height:34px;font-weight:700;color:${INK}">${text.title}</h1>
<p style="margin:10px 0 0;font-size:16px;line-height:24px;color:${MUTED}">${text.lead}</p>
</td>
<td valign="bottom" align="right" width="96" style="padding:16px 20px 0 12px"><img class="n-navi" src="${navi}" width="96" height="132" alt="" style="display:block;width:96px;height:132px;border:0"></td>
</tr></table>
</td></tr>
<tr><td class="n-pad" style="padding:20px 28px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6faf9;border:2px solid #bfd9d2;border-radius:16px"><tr><td align="center" style="padding:20px 12px">
<p class="n-code" style="margin:0;padding-left:10px;font-size:40px;font-variant-numeric:tabular-nums;line-height:48px;font-weight:700;letter-spacing:10px;color:${INK}">${code}</p>
<p style="margin:12px 0 0;font-size:15px;line-height:22px;color:${MUTED}">${text.expiry}</p>
</td></tr></table>
</td></tr>
<tr><td class="n-pad" style="padding:20px 28px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${LINE};border-bottom:1px solid ${LINE}"><tr><td style="padding:16px 0">
<p style="margin:0;font-size:16px;line-height:24px;font-weight:700;color:${INK}">${text.share}</p>
<p style="margin:4px 0 0;font-size:15px;line-height:22px;color:${MUTED}">${text.ignore}</p>
</td></tr></table>
</td></tr>
<tr><td class="n-pad" style="padding:16px 28px 24px">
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
  language: EmailLanguage,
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
