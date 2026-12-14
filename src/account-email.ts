// The sign-in code email (docs/ACCOUNTS.md), sent through Resend. The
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

const TEXTS = {
  en: {
    subject: (code: string) => `${code} is your Nautavo code`,
    intro: 'Your code to sign in to Nautavo:',
    expiry: 'It expires in 10 minutes and works once.',
    ignore: 'If you did not ask for it, ignore this email.',
    account: 'My account',
    access: 'Account access',
    title: 'Your sign-in code',
    lead: "Enter the code below on Nautavo's sign-in screen.",
    label: 'Verification code',
    share: 'Do not share this code.',
    why: 'Sent because a sign-in code was asked for this address.',
  },
  pt: {
    subject: (code: string) => `${code} é o seu código do Nautavo`,
    intro: 'Seu código para entrar no Nautavo:',
    expiry: 'Ele vale por 10 minutos e funciona uma vez.',
    ignore: 'Se você não pediu, ignore este e-mail.',
    account: 'Minha conta',
    access: 'Acesso à conta',
    title: 'Seu código de entrada',
    lead: 'Digite o código abaixo na tela de entrada do Nautavo.',
    label: 'Código de verificação',
    share: 'Não compartilhe este código.',
    why: 'Enviado porque um código de entrada foi pedido para este endereço.',
  },
} satisfies Record<EmailLanguage, unknown>;

/**
 * Where the email's picture of Navi is served on the site (`public/email/`,
 * docs/BRAND.md): the same file for everyone, with nothing about who opens it.
 */
export const NAVI_PATH = '/email/navi.png';

/** The brand's colors, as the site and Navi's kit use them (docs/BRAND.md). */
const INK = '#102a43',
  MUTED = '#52616d',
  GREEN = '#0b5e52',
  MINT = '#e7f3f1',
  LINE = '#d6e6e1',
  PAGE = '#f1f7f5';
const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
/** Small capitals above a title or a value. */
const EYEBROW = `margin:0;font-size:12px;line-height:16px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${GREEN}`;

/**
 * The sign-in email for `code` in `language`: subject, text and HTML. The
 * HTML reads whole with images blocked, styles inline and no script, link
 * or tracking; Navi, from `site`, is decoration with an empty alt. The six
 * digits stay one word, spaced by letter-spacing only, so a copy has no
 * spaces.
 */
function codeEmail(code: string, language: EmailLanguage, site: string) {
  const text = TEXTS[language];
  const navi = new URL(NAVI_PATH, site).href;
  return {
    subject: text.subject(code),
    text: `${text.intro}\n\n${code}\n\n${text.expiry}\n${text.share} ${text.ignore}\n`,
    html: `<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${text.title}</title>
<style>
@media (max-width:480px){.n-pad{padding-left:16px!important;padding-right:16px!important}.n-hero-text{padding:20px 0 20px 16px!important}.n-title{font-size:24px!important;line-height:30px!important}.n-navi{width:72px!important;height:auto!important}.n-code{font-size:32px!important;letter-spacing:6px!important;padding-left:6px!important}}
@media (prefers-color-scheme:dark){.n-page{background:#0e1a20!important}.n-card{background:#15242c!important;border-color:#2a3c45!important}.n-hero{background:#183530!important}.n-box{background:#0e1a20!important;border-color:#2f5a52!important}.n-ink{color:#eef4f3!important}.n-muted{color:#b4c2c9!important}.n-green{color:#7fd1c0!important}.n-line{border-color:#2a3c45!important}}
</style>
</head>
<body class="n-page" style="margin:0;padding:0;background:${PAGE};font-family:${FONT}">
<div style="display:none;max-height:0;overflow:hidden">${text.expiry}</div>
<table role="presentation" class="n-page" width="100%" cellpadding="0" cellspacing="0" style="background:${PAGE}"><tr><td align="center" style="padding:24px 8px">
<table role="presentation" class="n-card" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid ${LINE};border-radius:20px">
<tr><td class="n-pad" style="padding:24px 28px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td class="n-ink" style="font-size:26px;line-height:32px;font-weight:700;color:${INK}">Nautavo</td>
<td class="n-muted" align="right" style="font-size:12px;line-height:16px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${MUTED}">${text.account}</td>
</tr></table>
</td></tr>
<tr><td class="n-pad" style="padding:16px 28px 0">
<table role="presentation" class="n-hero" width="100%" cellpadding="0" cellspacing="0" style="background:${MINT};border-radius:16px"><tr>
<td class="n-hero-text" valign="middle" style="padding:24px 0 24px 24px">
<p class="n-green" style="${EYEBROW}">${text.access}</p>
<h1 class="n-title n-ink" style="margin:8px 0 0;font-size:28px;line-height:34px;font-weight:700;color:${INK}">${text.title}</h1>
<p class="n-muted" style="margin:10px 0 0;font-size:16px;line-height:24px;color:${MUTED}">${text.lead}</p>
</td>
<td valign="bottom" align="right" width="96" style="padding:16px 20px 0 12px"><img class="n-navi" src="${navi}" width="96" height="132" alt="" style="display:block;width:96px;height:132px;border:0"></td>
</tr></table>
</td></tr>
<tr><td class="n-pad" style="padding:20px 28px 0">
<table role="presentation" class="n-box" width="100%" cellpadding="0" cellspacing="0" style="background:#f6faf9;border:2px solid #bfd9d2;border-radius:16px"><tr><td align="center" style="padding:20px 12px">
<p class="n-green" style="${EYEBROW}">${text.label}</p>
<p class="n-code n-ink" style="margin:12px 0 0;padding-left:10px;font-family:'SF Mono',Menlo,Consolas,'Liberation Mono',monospace;font-size:40px;line-height:48px;font-weight:700;letter-spacing:10px;color:${INK}">${code}</p>
<p class="n-muted" style="margin:12px 0 0;font-size:15px;line-height:22px;color:${MUTED}">${text.expiry}</p>
</td></tr></table>
</td></tr>
<tr><td class="n-pad" style="padding:20px 28px 0">
<table role="presentation" class="n-line" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${LINE};border-bottom:1px solid ${LINE}"><tr><td style="padding:16px 0">
<p class="n-ink" style="margin:0;font-size:16px;line-height:24px;font-weight:700;color:${INK}">${text.share}</p>
<p class="n-muted" style="margin:4px 0 0;font-size:15px;line-height:22px;color:${MUTED}">${text.ignore}</p>
</td></tr></table>
</td></tr>
<tr><td class="n-pad" style="padding:16px 28px 24px">
<p class="n-green" style="margin:0;font-size:15px;line-height:22px;font-weight:700;color:${GREEN}">Nautavo</p>
<p class="n-muted" style="margin:2px 0 0;font-size:13px;line-height:20px;color:${MUTED}">${text.why}</p>
</td></tr>
</table>
</td></tr></table>
</body>
</html>`,
  };
}

/** Sends the sign-in code; throws when Resend refuses it. */
export async function sendCode(
  apiKey: string,
  from: string,
  to: string,
  code: string,
  language: EmailLanguage,
  site: string,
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
      ...codeEmail(code, language, site),
    }),
    signal: AbortSignal.timeout(DEADLINE),
  });
  if (!response.ok) throw new Error(`Resend answered ${response.status}`);
}
