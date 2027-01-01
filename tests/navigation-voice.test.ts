import { describe, expect, it } from 'vitest';
import type { Step } from '../src/core';
import { translate } from '../src/i18n';
import type { NavigationReadout } from '../src/navigation';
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
      'In 400 meters, turn right onto Kerkstraat.',
      'Sla over 400 meter rechtsaf naar Kerkstraat.',
    ],
    [
      'In 1,5 kilometers, you will arrive.',
      'Over 1,5 kilometer bereik je je bestemming.',
    ],
    ['In 1 kilometers, keep left.', 'Houd over 1 kilometer links aan.'],
    ['Turn left now.', 'Sla nu linksaf.'],
    ['Sharp right now.', 'Sla nu scherp rechtsaf.'],
    ['Straight now.', 'Ga nu rechtdoor.'],
    ['U-turn now.', 'Keer nu om.'],
    ['In 400 meters, merge onto A2.', 'Voeg over 400 meter in op A2.'],
    ['In 90 meters, merge left.', 'Voeg over 90 meter links in.'],
    ['In 90 meters, ramp right.', 'Neem over 90 meter de oprit rechts.'],
    [
      'In 90 meters, roundabout, exit 2 onto Dorpsweg.',
      'Neem over 90 meter op de rotonde de tweede afslag naar Dorpsweg.',
    ],
    ['In 90 meters, leave roundabout.', 'Verlaat over 90 meter de rotonde.'],
    ['In 90 meters, exit 12.', 'Neem over 90 meter afrit 12.'],
    ['In 400 meters, continue onto N201.', 'Ga over 400 meter verder op N201.'],
    ['Continue now.', 'Ga nu verder.'],
    ['In 400 meters, take the ferry.', 'Neem over 400 meter de veerboot.'],
    ['Take the ferry now.', 'Neem nu de veerboot.'],
    ['In 90 meters, you reach Utrecht.', 'Over 90 meter bereik je Utrecht.'],
    [
      'In 90 meters, you reach Stop 2.',
      'Over 90 meter bereik je Tussenstop 2.',
    ],
    [
      'In 90 meters, you reach Stop.',
      'Over 90 meter bereik je een tussenstop.',
    ],
    [
      'In 90 meters, you reach Return to start.',
      'Over 90 meter bereik je weer de start.',
    ],
    ['You are off the route.', 'Je bent van de route af.'],
    ['You have arrived.', 'Je bent er.'],
  ])('speaks Dutch: %j', (text, own) => {
    expect(translate(text, 'nl-NL')).toBe(own);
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
  it('is said and shown in Dutch', () => {
    expect(translate('Sunset in 30 minutes.', 'nl-NL')).toBe(
      'De zon gaat over 30 minuten onder.',
    );
    expect(translate('Sunset in 1 minute.', 'nl-NL')).toBe(
      'De zon gaat over een minuut onder.',
    );
    expect(translate('Sunrise in 60 min', 'nl-NL')).toBe(
      'Zonsopkomst over 60\u00a0min',
    );
  });
});
