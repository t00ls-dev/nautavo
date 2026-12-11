// The sign-in code email (docs/agents/ACCOUNTS.md), sent through Resend. The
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
  },
  pt: {
    subject: (code: string) => `${code} é o seu código do Nautavo`,
    intro: 'Seu código para entrar no Nautavo:',
    expiry: 'Ele vale por 10 minutos e funciona uma vez.',
    ignore: 'Se você não pediu, ignore este e-mail.',
  },
} satisfies Record<EmailLanguage, unknown>;

/** The sign-in email for `code` in `language`: subject, text and HTML. */
function codeEmail(code: string, language: EmailLanguage) {
  const text = TEXTS[language];
  return {
    subject: text.subject(code),
    text: `${text.intro}\n\n${code}\n\n${text.expiry}\n${text.ignore}\n`,
    html: `<!DOCTYPE html><html lang="${language}"><body style="font-family:sans-serif;color:#1d2433">
<p>${text.intro}</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p>
<p>${text.expiry}<br>${text.ignore}</p>
</body></html>`,
  };
}

/** Sends the sign-in code; throws when Resend refuses it. */
export async function sendCode(
  apiKey: string,
  from: string,
  to: string,
  code: string,
  language: EmailLanguage,
): Promise<void> {
  const response = await fetch(RESEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: [to], ...codeEmail(code, language) }),
    signal: AbortSignal.timeout(DEADLINE),
  });
  if (!response.ok) throw new Error(`Resend answered ${response.status}`);
}
