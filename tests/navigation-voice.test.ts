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

  it('keeps grouped thousands whole beside the unit', () => {
    expect(spokenDistance(1_250_000, 'metric', 'fr-FR')).toBe(
      '1\u202f250 kilometers',
    );
    expect(spokenDistance(1_250_000, 'metric', 'ru-RU')).toBe(
      '1\u00a0250 kilometers',
    );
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
      'In 400 meters, turn right onto Jalan Raya Tengah.',
      'Dalam 400 meter, belok kanan ke Jalan Raya Tengah.',
    ],
    [
      'In 1.5 kilometers, you will arrive.',
      'Dalam 1.5 kilometer, Anda akan sampai di tujuan.',
    ],
    ['In 1 kilometers, keep left.', 'Dalam 1 kilometer, tetap di kiri.'],
    ['Turn left now.', 'Sekarang belok kiri.'],
    ['Sharp right now.', 'Sekarang belok tajam ke kanan.'],
    ['Slight left now.', 'Sekarang serong kiri.'],
    ['Straight now.', 'Sekarang lurus terus.'],
    ['U-turn now.', 'Sekarang putar balik.'],
    ['In 90 meters, continue.', 'Dalam 90 meter, lanjutkan perjalanan.'],
    ['In 90 meters, merge left.', 'Dalam 90 meter, bergabung ke kiri.'],
    [
      'In 90 meters, ramp right.',
      'Dalam 90 meter, ambil jalur penghubung kanan.',
    ],
    ['In 90 meters, roundabout.', 'Dalam 90 meter, masuk bundaran.'],
    [
      'In 90 meters, roundabout, exit 2 onto Jalan Danau.',
      'Dalam 90 meter, di bundaran ambil jalan keluar kedua ke Jalan Danau.',
    ],
    [
      'In 90 meters, leave roundabout.',
      'Dalam 90 meter, keluar dari bundaran.',
    ],
    ['In 90 meters, exit 12.', 'Dalam 90 meter, ambil jalan keluar 12.'],
    [
      'In 90 meters, you reach Pelabuhan.',
      'Dalam 90 meter, Anda akan sampai di Pelabuhan.',
    ],
    [
      'In 90 meters, you reach Stop 2.',
      'Dalam 90 meter, Anda akan sampai di singgahan 2.',
    ],
    [
      'In 90 meters, you reach Return to start.',
      'Dalam 90 meter, Anda akan kembali ke titik awal.',
    ],
    ['You are off the route.', 'Anda keluar dari rute.'],
    ['You have arrived.', 'Anda sudah sampai.'],
  ])('speaks Indonesian: %j', (text, own) => {
    expect(translate(text, 'id-ID')).toBe(own);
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
    // Android may name Indonesian by its old code.
    ['id-ID', ['in-ID'], voices('in_ID'), 'in-ID'],
  ] as const)('%s on a device in %j', (language, wanted, voices, spoken) => {
    expect(spokenLanguage(language, wanted, voices)).toBe(spoken);
  });
  it('is said and shown in Indonesian', () => {
    expect(translate('Sunset in 30 minutes.', 'id-ID')).toBe(
      'Matahari terbenam dalam 30 menit.',
    );
    expect(translate('Sunset in 1 minute.', 'id-ID')).toBe(
      'Matahari terbenam dalam 1 menit.',
    );
    expect(translate('Sunrise in 60 min', 'id-ID')).toBe(
      'Matahari terbit dalam 60\u00a0menit',
    );
  });
});
