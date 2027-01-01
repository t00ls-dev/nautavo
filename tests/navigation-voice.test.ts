import { describe, expect, it } from 'vitest';
import type { Step } from '../src/core';
import { translate } from '../src/i18n';
import type { NavigationReadout } from '../src/navigation';
import { spokenLanguage } from '../src/navigation-settings';
import {
  createVoiceSchedule,
  spokenDistance,
  VOICE_SUNSET_MINUTES,
  VOICE_THRESHOLDS,
} from '../src/navigation-voice';

const turn: Step = {
  name: 'Rua Uruguai',
  ref: '',
  distance: 500,
  duration: 60,
  kind: 'turn',
  modifier: 'right',
};
const arrive: Step = {
  name: '',
  ref: '',
  distance: 500,
  duration: 60,
  kind: 'arrive',
};
/** A readout `toNext` meters before `step`. */
const at = (
  toNext: number,
  step: Step = turn,
  extra: Partial<NavigationReadout> = {},
): NavigationReadout => ({
  progress: 0,
  remaining: toNext + 1000,
  offTrack: 2,
  next: { step, at: 1000 },
  toNext,
  after: null,
  afterGap: 0,
  arrived: false,
  weak: false,
  heading: 0,
  offRoute: false,
  rejoin: null,
  offSince: null,
  ...extra,
});
/** Everything said while approaching from `from` meters at `speed` m/s. */
function approach(from: number, speed: number, step: Step = turn) {
  const voice = createVoiceSchedule();
  const said: string[] = [];
  for (let d = from; d >= 0; d -= 5) {
    const text = voice.next(at(d, step), speed, 'metric', 'en-US');
    if (text) said.push(text);
  }
  return said;
}

describe('voice announcements', () => {
  it('announces a turn far, near and at the turn, once each', () => {
    expect(approach(1000, 5.5)).toEqual([
      'In 400 meters, turn right onto Rua Uruguai.',
      'In 100 meters, turn right onto Rua Uruguai.',
      'Turn right onto Rua Uruguai now.',
    ]);
  });

  it('announces earlier at higher speed', () => {
    const said = approach(2000, (60 / 3.6) * 2); // 120 km/h
    const far = VOICE_THRESHOLDS.far.seconds * ((60 / 3.6) * 2);
    expect(said[0]).toBe(
      `In ${spokenDistance(Math.floor(far / 5) * 5, 'metric', 'en-US')}, turn right onto Rua Uruguai.`,
    );
    expect(said).toHaveLength(3);
  });

  it('skips the far announcement for a turn first seen close by', () => {
    expect(approach(250, 5.5)).toEqual([
      'In 100 meters, turn right onto Rua Uruguai.',
      'Turn right onto Rua Uruguai now.',
    ]);
  });

  it('announces the destination, and the arrival once', () => {
    const voice = createVoiceSchedule();
    expect(voice.next(at(90, arrive), 5, 'metric', 'en-US')).toBe(
      'In 90 meters, you will arrive.',
    );
    const arrived = at(5, arrive, { arrived: true });
    expect(voice.next(arrived, 5, 'metric', 'en-US')).toBe('You have arrived.');
    expect(voice.next(arrived, 5, 'metric', 'en-US')).toBeNull();
  });

  it('names an intermediate stop instead of the arrival', () => {
    const voice = createVoiceSchedule();
    expect(voice.next(at(90, arrive), 5, 'metric', 'en-US', 'Lagoa')).toBe(
      'In 90 meters, you reach Lagoa.',
    );
    expect(translate('In 90 meters, you reach Lagoa.', 'pt-BR')).toBe(
      'Em 90 metros, você chega a Lagoa.',
    );
    expect(translate('In 90 meters, you reach Stop 2.', 'pt-BR')).toBe(
      'Em 90 metros, você chega a Parada 2.',
    );
  });

  it('says once when the route is left and when it is rejoined', () => {
    const voice = createVoiceSchedule();
    const off = at(800, turn, { offRoute: true });
    expect(voice.next(off, 5, 'metric', 'en-US')).toBe(
      'You are off the route.',
    );
    expect(voice.next(off, 5, 'metric', 'en-US')).toBeNull();
    expect(voice.next(at(800), 5, 'metric', 'en-US')).toBe(
      'Back on the route.',
    );
  });

  it('speaks distances in the chosen units, as words', () => {
    expect(spokenDistance(420, 'metric', 'en-US')).toBe('400 meters');
    expect(spokenDistance(1500, 'metric', 'pt-BR')).toBe('1,5 kilometers');
    expect(spokenDistance(2000, 'imperial', 'en-US')).toBe('1.2 miles');
    expect(spokenDistance(100, 'imperial', 'en-US')).toBe('350 feet');
  });

  it('speaks Portuguese, without the banner abbreviations', () => {
    expect(
      translate('In 400 meters, turn right onto Rua Uruguai.', 'pt-BR'),
    ).toBe('Em 400 metros, vire à direita na Rua Uruguai.');
    expect(translate('Turn left now.', 'pt-BR')).toBe('Vire à esquerda agora.');
    expect(translate('In 1,5 kilometers, you will arrive.', 'pt-BR')).toBe(
      'Em 1,5 quilômetros, você chega ao destino.',
    );
    expect(translate('You are off the route.', 'pt-BR')).toBe(
      'Você saiu da rota.',
    );
  });

  it.each([
    [
      'In 400 meters, turn right onto Calle Mayor.',
      'En 400 metros, gira a la derecha por Calle Mayor.',
    ],
    ['Turn left now.', 'Ahora, gira a la izquierda.'],
    [
      'In 1,5 kilometers, you will arrive.',
      'En 1,5 kilómetros, llegarás a tu destino.',
    ],
    ['In 90 meters, you reach Lagoa.', 'En 90 metros, llegarás a Lagoa.'],
    [
      'In 90 meters, you reach Stop 2.',
      'En 90 metros, llegarás a la parada 2.',
    ],
    [
      'In 90 meters, you reach Return to start.',
      'En 90 metros, llegarás al inicio.',
    ],
    [
      'Roundabout onto Calle Mayor now.',
      'Ahora, entra en la rotonda por Calle Mayor.',
    ],
    ['You are off the route.', 'Estás fuera de la ruta.'],
    ['Back on the route.', 'De vuelta en la ruta.'],
    ['You have arrived.', 'Has llegado.'],
  ])('speaks Spanish: %j', (text, spanish) => {
    expect(translate(text, 'es')).toBe(spanish);
  });

  it.each([
    [
      'In 400 meters, turn right onto 中央大道.',
      '400 米后右转，进入中央大道。',
    ],
    ['In 1.5 kilometers, you will arrive.', '1.5 公里后到达目的地。'],
    ['In 1 kilometers, keep left.', '1 公里后靠左行驶。'],
    ['Turn left now.', '现在左转。'],
    ['Sharp right now.', '现在向右急转。'],
    ['Slight left now.', '现在向左前方行驶。'],
    ['Straight now.', '现在直行。'],
    ['U-turn now.', '现在掉头。'],
    ['In 90 meters, continue.', '90 米后继续前行。'],
    ['In 90 meters, merge left.', '90 米后向左汇入。'],
    ['In 90 meters, ramp right.', '90 米后驶入右侧匝道。'],
    ['In 90 meters, roundabout.', '90 米后进入环岛。'],
    [
      'In 90 meters, roundabout, exit 2 onto 湖滨路.',
      '90 米后进入环岛，从第 2 个出口驶出，进入湖滨路。',
    ],
    ['In 90 meters, leave roundabout.', '90 米后驶出环岛。'],
    ['In 90 meters, exit 12.', '90 米后从 12 号出口驶出。'],
    ['In 90 meters, you reach 港口.', '90 米后到达港口。'],
    ['In 90 meters, you reach Stop 2.', '90 米后到达途经点 2。'],
    ['In 90 meters, you reach Return to start.', '90 米后回到起点。'],
    ['You are off the route.', '你已偏离路线。'],
    ['You have arrived.', '你已到达。'],
  ])('speaks Simplified Chinese: %j', (text, own) => {
    expect(translate(text, 'zh-Hans')).toBe(own);
  });

  it.each([
    [
      'In 400 meters, turn right onto 中央大道.',
      '400 公尺後右轉，進入中央大道。',
    ],
    ['In 1.5 kilometers, you will arrive.', '1.5 公里後到達目的地。'],
    ['In 1 kilometers, keep left.', '1 公里後靠左行駛。'],
    ['Turn left now.', '現在左轉。'],
    ['Sharp right now.', '現在向右急轉。'],
    ['Slight left now.', '現在向左前方行駛。'],
    ['Straight now.', '現在直行。'],
    ['U-turn now.', '現在迴轉。'],
    ['In 90 meters, continue.', '90 公尺後繼續前行。'],
    ['In 90 meters, merge left.', '90 公尺後向左匯入。'],
    ['In 90 meters, ramp right.', '90 公尺後駛入右側匝道。'],
    ['In 90 meters, roundabout.', '90 公尺後進入圓環。'],
    [
      'In 90 meters, roundabout, exit 2 onto 湖濱路.',
      '90 公尺後進入圓環，從第 2 個出口駛出，進入湖濱路。',
    ],
    ['In 90 meters, leave roundabout.', '90 公尺後駛出圓環。'],
    ['In 90 meters, exit 12.', '90 公尺後從 12 號出口駛出。'],
    ['In 90 meters, you reach 港口.', '90 公尺後到達港口。'],
    ['In 90 meters, you reach Stop 2.', '90 公尺後到達停靠點 2。'],
    ['In 90 meters, you reach Return to start.', '90 公尺後回到起點。'],
    ['You are off the route.', '你已偏離路線。'],
    ['You have arrived.', '你已到達。'],
  ])('speaks Traditional Chinese: %j', (text, own) => {
    expect(translate(text, 'zh-Hant')).toBe(own);
  });
});

describe('sunset ahead', () => {
  it('is said once, when it is 30 minutes away or less', () => {
    const voice = createVoiceSchedule();
    expect(voice.sunset(null)).toBeNull();
    expect(voice.sunset(VOICE_SUNSET_MINUTES + 1)).toBeNull();
    expect(voice.sunset(VOICE_SUNSET_MINUTES)).toBe('Sunset in 30 minutes.');
    expect(voice.sunset(20)).toBeNull();
  });
  it('says the minutes left when navigation starts closer to it', () => {
    expect(createVoiceSchedule().sunset(12.4)).toBe('Sunset in 12 minutes.');
    expect(createVoiceSchedule().sunset(0.6)).toBe('Sunset in 1 minute.');
  });
  it('is quiet off the route', () => {
    const voice = createVoiceSchedule();
    voice.next(at(5000, turn, { offRoute: true }), 0, 'metric', 'en-US');
    expect(voice.sunset(10)).toBeNull();
  });
  it('is said and shown in Portuguese', () => {
    expect(translate('Sunset in 30 minutes.', 'pt-BR')).toBe(
      'O sol se põe em 30 minutos.',
    );
    expect(translate('Sunset in 1 minute.', 'pt-BR')).toBe(
      'O sol se põe em 1 minuto.',
    );
    expect(translate('Sunset in 40 min', 'pt-BR')).toBe('Sol se põe em 40 min');
    expect(translate('Sunrise in 60 min', 'pt-BR')).toBe('Sol nasce em 60 min');
  });
  it('is said and shown in Spanish', () => {
    expect(translate('Sunset in 30 minutes.', 'es')).toBe(
      'El sol se pone en 30 minutos.',
    );
    expect(translate('Sunset in 1 minute.', 'es')).toBe(
      'El sol se pone en un minuto.',
    );
    expect(translate('Sunrise in 60 min', 'es')).toBe('El sol sale en 60 min');
  });
});

describe('the variant the voice speaks', () => {
  const voices = (...langs: string[]) =>
    langs.map((lang) => ({ lang, localService: true }));
  it.each([
    // The device's own, before the interface's.
    ['en-US', ['en-GB', 'en-US'], voices('en-US', 'en-GB'), 'en-GB'],
    ['es', ['ca-ES', 'es-MX'], voices('es-ES', 'es-MX'), 'es-MX'],
    ['pt-BR', ['pt-PT'], voices('pt_BR', 'pt_PT'), 'pt-PT'],
    // The interface's, where the person has it first, with a voice or not.
    ['pt-BR', ['pt-BR', 'pt-PT'], voices('pt-PT'), 'pt-BR'],
    ['en-US', ['en-US', 'en-GB'], voices('en-GB'), 'en-US'],
    // One it has no voice for leaves the interface's.
    ['pt-BR', ['pt-PT'], voices('pt_BR', 'en_US'), 'pt-BR'],
    // Another language of the device is never spoken.
    ['pt-BR', ['en-GB', 'fr-FR'], voices('en-GB', 'fr-FR'), 'pt-BR'],
    ['es', [], [], 'es'],
    // Chinese: a voice names a region, and the script decides which are of it.
    ['zh-Hant', ['zh-Hant-HK'], voices('zh-TW', 'zh-HK'), 'zh-HK'],
    ['zh-Hant', ['zh-CN'], voices('zh_CN', 'zh_TW'), 'zh-TW'],
    ['zh-Hans', ['en-US'], voices('en-US'), 'zh-CN'],
    ['zh-Hans', ['zh-TW', 'zh-SG'], voices('zh-TW', 'zh-CN'), 'zh-CN'],
    // A remote voice is the browser's choice alone.
    ['en-US', ['en-GB'], [{ lang: 'en-GB', localService: false }], 'en-US'],
  ] as const)('%s on a device in %j', (language, wanted, voices, spoken) => {
    expect(spokenLanguage(language, wanted, voices)).toBe(spoken);
  });
  it('is said and shown in Simplified Chinese', () => {
    expect(translate('Sunset in 30 minutes.', 'zh-Hans')).toBe(
      '30 分钟后日落。',
    );
    expect(translate('Sunset in 1 minute.', 'zh-Hans')).toBe('1 分钟后日落。');
    expect(translate('Sunrise in 60 min', 'zh-Hans')).toBe('60 分钟后日出');
  });
  it('is said and shown in Traditional Chinese', () => {
    expect(translate('Sunset in 30 minutes.', 'zh-Hant')).toBe(
      '30 分鐘後日落。',
    );
    expect(translate('Sunset in 1 minute.', 'zh-Hant')).toBe('1 分鐘後日落。');
    expect(translate('Sunrise in 60 min', 'zh-Hant')).toBe('60 分鐘後日出');
  });
});
