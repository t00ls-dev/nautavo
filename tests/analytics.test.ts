import { gunzipSync, strFromU8 } from 'fflate';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CaptureResult } from 'posthog-js/dist/module.slim.no-external';
import { languages, type Language } from '../src/languages';
import { readPageIn } from './repo-files';

/** A route in the address, as a shared link carries it. */
const ROUTE_HASH = '#v2=eJyrVkosLcnXzcnPS1eyUlAqzy_KSVGqBQBOOgdV';
const KEY = 'phc_test';

interface Sent {
  event: string;
  properties: Record<string, unknown>;
}

/** The events in a request body, gzip or plain JSON. */
async function events(body: unknown): Promise<Sent[]> {
  const bytes =
    body instanceof Blob
      ? new Uint8Array(await body.arrayBuffer())
      : typeof body === 'string'
        ? new TextEncoder().encode(body)
        : new Uint8Array(body as ArrayBuffer);
  const text =
    bytes[0] === 0x1f && bytes[1] === 0x8b
      ? strFromU8(gunzipSync(bytes))
      : strFromU8(bytes);
  const json = JSON.parse(text) as { batch: Sent[] } | Sent[] | Sent;
  return Array.isArray(json) ? json : 'batch' in json ? json.batch : [json];
}

let bodies: unknown[];
let urls: string[];
beforeEach(() => {
  vi.resetModules();
  bodies = [];
  urls = [];
  history.replaceState(null, '', `/help?lang=pt-BR&section=x${ROUTE_HASH}`);
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      urls.push(String(url));
      bodies.push(init?.body);
      return Promise.resolve(new Response('{}'));
    }),
  );
  Object.defineProperty(navigator, 'sendBeacon', {
    configurable: true,
    value: (url: string, body: unknown) => {
      urls.push(url);
      bodies.push(body);
      return true;
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('analytics', () => {
  it('do nothing without the key: nothing loaded, sent or stored', async () => {
    const analytics = await import('../src/analytics');
    analytics.startAnalytics();
    analytics.track('route_shared');
    analytics.trackLanguage('pt-BR');
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    expect(urls).toEqual([]);
    expect(document.cookie).toBe('');
  });

  it('send the page view and the events with the clean address only', async () => {
    vi.stubEnv('VITE_PUBLIC_POSTHOG_KEY', KEY);
    const analytics = await import('../src/analytics');
    analytics.startAnalytics();
    // Before the SDK loads: kept and sent after the page view.
    analytics.track('route_planned', { points: analytics.pointsRange(4) });
    analytics.trackLanguage('en-US');
    await expect
      .poll(async () => (await Promise.all(bodies.map(events))).flat().length, {
        timeout: 10_000,
      })
      .toBeGreaterThanOrEqual(3);
    const sent = (await Promise.all(bodies.map(events))).flat();
    expect(sent.map((e) => e.event)).toEqual([
      '$pageview',
      'route_planned',
      'language_changed',
    ]);
    expect(new Set(urls.map((url) => new URL(url).origin))).toEqual(
      new Set([analytics.ANALYTICS_HOST]),
    );
    const clean = `${location.origin}/help?lang=pt-BR`;
    for (const { properties } of sent) {
      expect(properties.$current_url).toBe(clean);
      expect(properties.$pathname).toBe('/help');
      expect(properties.distinct_id).toBe('$posthog_cookieless');
      expect(properties.$process_person_profile).toBe(false);
      expect(properties).not.toHaveProperty('title');
    }
    // The route never leaves the page, in any property.
    const text = JSON.stringify(sent);
    expect(text).not.toContain('v2=');
    expect(text).not.toContain('section');
    expect(text).not.toContain('#');
    expect(sent[1].properties.points).toBe('3-5');
    expect(sent[2].properties.language).toBe('en-US');
    // Cookieless: nothing kept on the device.
    expect(document.cookie).toBe('');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
});

describe('the events that may leave the page', () => {
  const result = (
    event: string,
    properties: Record<string, unknown>,
  ): CaptureResult => ({
    uuid: '0',
    event,
    properties: {
      token: KEY,
      $browser: 'Firefox',
      $current_url: `${location.origin}/help${ROUTE_HASH}`,
      $referrer: `${location.origin}/?lang=pt-BR&x=1`,
      title: 'Nautavo',
      $set: { name: 'x' },
      ...properties,
    },
  });

  it('are the listed ones, with only their listed properties', async () => {
    const { beforeSend } = await import('../src/analytics');
    expect(beforeSend(result('$autocapture', {}))).toBeNull();
    expect(beforeSend(result('$web_vitals', {}))).toBeNull();
    expect(beforeSend(result('route_planned', { points: '4' }))).toBeNull();
    expect(beforeSend(result('route_planned', {}))).toBeNull();
    expect(beforeSend(result('track_imported', { format: 'kml' }))).toBeNull();
    // The account's event carries what was done, never who.
    expect(
      beforeSend(result('account_used', { action: 'renamed' })),
    ).toBeNull();
    const account = beforeSend(
      result('account_used', {
        action: 'signed_in',
        email: 'ana@example.com',
        $set: { email: 'ana@example.com' },
      }),
    );
    expect(account?.properties.action).toBe('signed_in');
    expect(JSON.stringify(account)).not.toContain('example.com');
    const kept = beforeSend(
      result('file_exported', {
        format: 'fit',
        kind: 'course',
        name: 'Home to work',
        coordinates: [1, 2],
      }),
    )!;
    expect(kept.properties).toEqual({
      token: KEY,
      $browser: 'Firefox',
      format: 'fit',
      kind: 'course',
      $current_url: `${location.origin}/help?lang=pt-BR`,
      $pathname: '/help',
      $referrer: `${location.origin}/?lang=pt-BR`,
    });
    expect(kept).not.toHaveProperty('$set');
  });

  it('are named on the privacy page in every language (#456)', async () => {
    const { beforeSend } = await import('../src/analytics');
    const kept = beforeSend(
      result('route_shared', {
        $timezone: 'Europe/Lisbon',
        $browser_language: 'pt-PT',
        $viewport_width: 390,
        $screen_width: 390,
      }),
    )!.properties;
    expect(Object.keys(kept)).toEqual(
      expect.arrayContaining([
        '$timezone',
        '$browser_language',
        '$viewport_width',
        '$screen_width',
      ]),
    );
    const NAMED: Record<Language, string[]> = {
      'en-US': ['time zone', "browser's language", 'window size'],
      'pt-BR': [
        'fuso horário',
        'idioma e o fuso',
        'tamanho da tela e da janela',
      ],
      es: ['zona horaria', 'idioma y la zona', 'tamaño de la pantalla'],
      'fr-FR': [
        'la langue et le fuseau horaire du navigateur',
        "taille de l'écran et de la fenêtre",
      ],
      'de-DE': [
        'Zeitzone',
        'Sprache des Browsers',
        'Größe von Bildschirm und Fenster',
      ],
      'it-IT': [
        'fuso orario',
        'lingua del browser',
        'dimensioni dello schermo',
      ],
      'nl-NL': [
        'tijdzone',
        'taal van de browser',
        'grootte van scherm en venster',
      ],
      'ja-JP': ['タイムゾーン', 'ブラウザの言語', '画面とウィンドウのサイズ'],
      'zh-Hans': ['时区', '浏览器的语言', '屏幕和窗口大小'],
      'zh-Hant': ['時區', '瀏覽器的語言', '螢幕和視窗大小'],
      'th-TH': ['เขตเวลา', 'ภาษา', 'ขนาดหน้าจอและหน้าต่าง'],
      'ru-RU': ['часовой пояс', 'язык браузера', 'размер экрана и окна'],
      'ko-KR': ['시간대', '브라우저의 언어', '화면과 창 크기'],
      'id-ID': ['zona waktu', 'bahasa browser', 'ukuran layar'],
    };
    for (const language of languages) {
      const page = readPageIn('privacy.html', language)
        .querySelector('article')!
        .textContent.replace(/\s+/g, ' ');
      for (const words of NAMED[language]) expect(page).toContain(words);
    }
  });

  it("keep only another site's origin as the referrer", async () => {
    const { beforeSend } = await import('../src/analytics');
    const sent = (referrer: unknown) =>
      beforeSend(result('route_shared', { $referrer: referrer }))!.properties
        .$referrer as unknown;
    expect(sent('https://search.example/q?route=home#x')).toBe(
      'https://search.example',
    );
    expect(sent('$direct')).toBe('$direct');
    expect(sent(undefined)).toBe('$direct');
  });

  it('cut every address to its path and language', async () => {
    const { cleanUrl } = await import('../src/analytics');
    expect(cleanUrl('https://nautavo.com/#v2=abc')).toBe(
      'https://nautavo.com/',
    );
    expect(cleanUrl('https://nautavo.com/?lang=pt-BR&v=1#v1=abc')).toBe(
      'https://nautavo.com/?lang=pt-BR',
    );
    expect(
      cleanUrl('https://nautavo.com/plan?lang=en-US&ref=locale-test#v2=abc'),
    ).toBe('https://nautavo.com/plan?lang=en-US');
    expect(cleanUrl('https://nautavo.com/help?lang=xx')).toBe(
      'https://nautavo.com/help',
    );
  });

  it('count route points in ranges', async () => {
    const { pointsRange } = await import('../src/analytics');
    expect([2, 3, 5, 6, 30].map(pointsRange)).toEqual([
      '2',
      '3-5',
      '3-5',
      '6+',
      '6+',
    ]);
  });
});
