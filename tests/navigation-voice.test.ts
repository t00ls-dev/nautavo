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
      'In 400 meters, turn right onto 중앙로.',
      '400미터 앞에서 중앙로 방면으로 우회전하세요.',
    ],
    [
      'In 1.5 kilometers, you will arrive.',
      '목적지까지 1.5킬로미터 남았습니다.',
    ],
    ['In 1 kilometers, keep left.', '1킬로미터 앞에서 왼쪽 길로 계속 가세요.'],
    ['Turn left now.', '지금 좌회전하세요.'],
    ['Sharp right now.', '지금 오른쪽으로 크게 꺾으세요.'],
    ['Slight left now.', '지금 약간 왼쪽으로 가세요.'],
    ['Straight now.', '지금 직진하세요.'],
    ['U-turn now.', '지금 유턴하세요.'],
    ['In 90 meters, continue.', '90미터 앞에서 계속 진행하세요.'],
    ['In 90 meters, merge left.', '90미터 앞에서 왼쪽으로 합류하세요.'],
    ['In 90 meters, ramp right.', '90미터 앞에서 오른쪽 램프로 가세요.'],
    ['In 90 meters, roundabout.', '90미터 앞에서 회전교차로로 들어가세요.'],
    [
      'In 90 meters, roundabout, exit 2 onto 호수길.',
      '90미터 앞 회전교차로에서 호수길 방면 두 번째 출구로 나가세요.',
    ],
    [
      'In 90 meters, leave roundabout.',
      '90미터 앞에서 회전교차로를 빠져나가세요.',
    ],
    ['In 90 meters, exit 12.', '90미터 앞에서 12번 출구로 나가세요.'],
    ['In 90 meters, take the ferry.', '90미터 앞에서 페리를 이용하세요.'],
    ['In 90 meters, you reach 항구.', '90미터 뒤 항구에 도착합니다.'],
    ['In 90 meters, you reach Stop 2.', '90미터 뒤 2번 경유지에 도착합니다.'],
    [
      'In 90 meters, you reach Return to start.',
      '90미터 뒤 출발지에 도착합니다.',
    ],
    ['You are off the route.', '경로를 벗어났습니다.'],
    ['You have arrived.', '도착했습니다.'],
  ])('speaks Korean: %j', (text, own) => {
    expect(translate(text, 'ko-KR')).toBe(own);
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
    // A remote voice is the browser's choice alone.
    ['en-US', ['en-GB'], [{ lang: 'en-GB', localService: false }], 'en-US'],
  ] as const)('%s on a device in %j', (language, wanted, voices, spoken) => {
    expect(spokenLanguage(language, wanted, voices)).toBe(spoken);
  });
  it('is said and shown in Korean', () => {
    expect(translate('Sunset in 30 minutes.', 'ko-KR')).toBe(
      '30분 뒤에 해가 집니다.',
    );
    expect(translate('Sunset in 1 minute.', 'ko-KR')).toBe(
      '1분 뒤에 해가 집니다.',
    );
    expect(translate('Sunrise in 60 min', 'ko-KR')).toBe('일출까지 60분');
  });
});
