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
      'In 400 meters, turn right onto Rue de Rivoli.',
      'Dans 400 mètres, tournez à droite sur Rue de Rivoli.',
    ],
    [
      'In 1,5 kilometers, you will arrive.',
      'Dans 1,5 kilomètre, vous arriverez à destination.',
    ],
    [
      'In 2,5 kilometers, you will arrive.',
      'Dans 2,5 kilomètres, vous arriverez à destination.',
    ],
    ['Turn left now.', 'Maintenant, tournez à gauche.'],
    ['Sharp right now.', 'Maintenant, tournez fortement à droite.'],
    [
      'In 90 meters, roundabout, exit 2 onto Rue Foch.',
      'Dans 90 mètres, au rond-point, prenez la deuxième sortie sur Rue Foch.',
    ],
    [
      'In 90 meters, you reach Annecy.',
      'Dans 90 mètres, vous arriverez à Annecy.',
    ],
    [
      'In 90 meters, you reach Stop 2.',
      "Dans 90 mètres, vous arriverez à l'étape 2.",
    ],
    [
      'In 90 meters, you reach Stop.',
      'Dans 90 mètres, vous arriverez à une étape.',
    ],
    [
      'In 90 meters, you reach Return to start.',
      'Dans 90 mètres, vous arriverez au point de départ.',
    ],
    ['You are off the route.', "Vous avez quitté l'itinéraire."],
    ['You have arrived.', 'Vous êtes arrivé à destination.'],
  ])('speaks French: %j', (text, own) => {
    expect(translate(text, 'fr-FR')).toBe(own);
  });

  it.each([
    [
      'In 400 meters, turn right onto Lindenstraße.',
      'In 400 Metern rechts abbiegen, Lindenstraße.',
    ],
    [
      'In 1,5 kilometers, you will arrive.',
      'In 1,5 Kilometern erreichst du dein Ziel.',
    ],
    ['In 1 kilometers, keep left.', 'In 1 Kilometer links halten.'],
    ['Turn left now.', 'Jetzt links abbiegen.'],
    ['Sharp right now.', 'Jetzt scharf rechts abbiegen.'],
    ['Straight now.', 'Jetzt geradeaus weiterfahren.'],
    [
      'In 90 meters, roundabout, exit 2 onto Seestraße.',
      'In 90 Metern im Kreisverkehr die zweite Ausfahrt nehmen, Seestraße.',
    ],
    ['In 90 meters, exit 12.', 'In 90 Metern die Ausfahrt 12 nehmen.'],
    ['In 90 meters, you reach Lindau.', 'In 90 Metern erreichst du Lindau.'],
    [
      'In 90 meters, you reach Stop 2.',
      'In 90 Metern erreichst du Zwischenstopp 2.',
    ],
    [
      'In 90 meters, you reach Stop.',
      'In 90 Metern erreichst du einen Zwischenstopp.',
    ],
    ['In 200 meters, take the ferry.', 'In 200 Metern die Fähre nehmen.'],
    [
      'In 90 meters, you reach Return to start.',
      'In 90 Metern erreichst du wieder den Start.',
    ],
    ['You are off the route.', 'Du hast die Route verlassen.'],
    ['You have arrived.', 'Du bist am Ziel angekommen.'],
  ])('speaks German: %j', (text, own) => {
    expect(translate(text, 'de-DE')).toBe(own);
  });

  it.each([
    [
      'In 400 meters, turn right onto Via Roma.',
      'Tra 400 metri, svolta a destra in Via Roma.',
    ],
    [
      'In 1,5 kilometers, you will arrive.',
      'Tra 1,5 chilometri, arriverai a destinazione.',
    ],
    ['In 1 kilometers, keep left.', 'Tra 1 chilometro, mantieni la sinistra.'],
    [
      'In 2 miles, slight right onto SS12.',
      'Tra 2 miglia, svolta leggermente a destra sulla SS12.',
    ],
    [
      'In 400 meters, keep left onto A1.',
      "Tra 400 metri, mantieni la sinistra sull'A1.",
    ],
    [
      'In 400 meters, turn right onto Strada Statale 12.',
      'Tra 400 metri, svolta a destra sulla Strada Statale 12.',
    ],
    [
      'In 400 meters, turn right onto Lungarno Corsini.',
      'Tra 400 metri, svolta a destra sul Lungarno Corsini.',
    ],
    [
      'In 400 meters, merge onto Grande Raccordo Anulare.',
      'Tra 400 metri, immettiti sul Grande Raccordo Anulare.',
    ],
    [
      'In 200 meters, sharp right.',
      'Tra 200 metri, svolta bruscamente a destra.',
    ],
    [
      'In 400 meters, turn right onto Lungotevere Testaccio.',
      'Tra 400 metri, svolta a destra sul Lungotevere Testaccio.',
    ],
    ['Turn left now.', 'Ora svolta a sinistra.'],
    ['Straight now.', 'Ora prosegui dritto.'],
    [
      'In 90 meters, roundabout, exit 2 onto Corso Italia.',
      'Tra 90 metri, alla rotatoria prendi la seconda uscita in Corso Italia.',
    ],
    ['In 90 meters, exit 12.', "Tra 90 metri, prendi l'uscita 12."],
    ['In 90 meters, you reach Lucca.', 'Tra 90 metri, arriverai a Lucca.'],
    [
      'In 90 meters, you reach Stop 2.',
      'Tra 90 metri, arriverai alla tappa 2.',
    ],
    ['In 90 meters, you reach Stop.', 'Tra 90 metri, arriverai a una tappa.'],
    [
      'In 90 meters, you reach Return to start.',
      'Tra 90 metri, arriverai al punto di partenza.',
    ],
    ['You are off the route.', 'Sei fuori percorso.'],
    ['You have arrived.', 'Sei a destinazione.'],
  ])('speaks Italian: %j', (text, own) => {
    expect(translate(text, 'it-IT')).toBe(own);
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

  it.each([
    [
      'In 400 meters, turn right onto 中央通り.',
      '400メートル先、中央通りへ、右折します。',
    ],
    [
      'In 1.5 kilometers, you will arrive.',
      '1.5キロメートル先、目的地に到着します。',
    ],
    ['In 1 kilometers, keep left.', '1キロメートル先、左方向に進みます。'],
    ['Turn left now.', 'ここで、左折します。'],
    ['Sharp right now.', 'ここで、大きく右折します。'],
    ['Slight left now.', 'ここで、斜め左方向に進みます。'],
    ['Straight now.', 'ここで、直進します。'],
    ['U-turn now.', 'ここで、Uターンします。'],
    ['In 90 meters, continue.', '90メートル先、道なりに進みます。'],
    ['In 90 meters, merge left.', '90メートル先、左に合流します。'],
    ['In 90 meters, ramp right.', '90メートル先、右のランプに進みます。'],
    ['In 90 meters, roundabout.', '90メートル先、環状交差点に入ります。'],
    [
      'In 90 meters, roundabout, exit 2 onto 湖岸通り.',
      '90メートル先、湖岸通りへ、環状交差点で2番目の出口に進みます。',
    ],
    ['In 90 meters, leave roundabout.', '90メートル先、環状交差点を出ます。'],
    ['In 90 meters, exit 12.', '90メートル先、出口12に進みます。'],
    ['In 90 meters, you reach 京都.', '90メートル先、京都に到着します。'],
    ['In 90 meters, you reach Stop 2.', '90メートル先、経由地2に到着します。'],
    [
      'In 90 meters, you reach Return to start.',
      '90メートル先、出発地に戻ります。',
    ],
    ['You are off the route.', 'ルートを外れました。'],
    ['You have arrived.', '到着しました。'],
  ])('speaks Japanese: %j', (text, own) => {
    expect(translate(text, 'ja-JP')).toBe(own);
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

  it.each([
    [
      'In 400 meters, turn right onto ถนนสายกลาง.',
      'อีก 400 เมตร เลี้ยวขวาเข้า ถนนสายกลาง',
    ],
    ['In 1.5 kilometers, you will arrive.', 'อีก 1.5 กิโลเมตร จะถึงจุดหมาย'],
    ['In 1 kilometers, keep left.', 'อีก 1 กิโลเมตร ชิดซ้าย'],
    ['Turn left now.', 'เลี้ยวซ้ายตอนนี้'],
    ['Sharp right now.', 'เลี้ยวขวาหักศอกตอนนี้'],
    ['Slight left now.', 'เบี่ยงซ้ายตอนนี้'],
    ['Straight now.', 'ตรงไปตอนนี้'],
    ['U-turn now.', 'กลับรถตอนนี้'],
    ['In 90 meters, continue.', 'อีก 90 เมตร ไปตามทางต่อไป'],
    ['In 90 meters, merge left.', 'อีก 90 เมตร รวมเข้าเลนซ้าย'],
    ['In 90 meters, ramp right.', 'อีก 90 เมตร เข้าทางเชื่อมด้านขวา'],
    ['In 90 meters, roundabout.', 'อีก 90 เมตร เข้าวงเวียน'],
    [
      'In 90 meters, roundabout, exit 2 onto ถนนเลียบทะเลสาบ.',
      'อีก 90 เมตร เข้าวงเวียน แล้วใช้ทางออกที่ 2 เข้า ถนนเลียบทะเลสาบ',
    ],
    ['In 90 meters, leave roundabout.', 'อีก 90 เมตร ออกจากวงเวียน'],
    ['In 90 meters, exit 12.', 'อีก 90 เมตร ใช้ทางออก 12'],
    ['In 90 meters, you reach ท่าเรือ.', 'อีก 90 เมตร จะถึง ท่าเรือ'],
    ['In 90 meters, you reach Stop 2.', 'อีก 90 เมตร จะถึงจุดแวะ 2'],
    ['In 90 meters, you reach Return to start.', 'อีก 90 เมตร จะกลับถึงจุดเริ่มต้น'],
    ['You are off the route.', 'คุณออกนอกเส้นทางแล้ว'],
    ['You have arrived.', 'ถึงที่หมายแล้ว'],
  ])('speaks Thai: %j', (text, own) => {
    expect(translate(text, 'th-TH')).toBe(own);
  });

  it.each([
    [
      'In 400 meters, turn right onto Центральная улица.',
      'Через 400 метров поверните направо, Центральная улица.',
    ],
    [
      'In 1.5 kilometers, you will arrive.',
      'Через 1.5 километра вы будете на месте.',
    ],
    ['In 1 kilometers, keep left.', 'Через 1 километр держитесь левее.'],
    ['Turn left now.', 'Сейчас поверните налево.'],
    ['Sharp right now.', 'Сейчас резко поверните направо.'],
    ['Slight left now.', 'Сейчас плавно поверните налево.'],
    ['Straight now.', 'Сейчас двигайтесь прямо.'],
    ['U-turn now.', 'Сейчас развернитесь.'],
    [
      'In 90 meters, continue.',
      'Через 90 метров продолжайте движение по дороге.',
    ],
    ['In 90 meters, merge left.', 'Через 90 метров влейтесь в поток слева.'],
    ['In 90 meters, ramp right.', 'Через 90 метров съезжайте направо.'],
    ['In 90 meters, roundabout.', 'Через 90 метров въезжайте на кольцо.'],
    [
      'In 90 meters, roundabout, exit 2 onto Озёрная улица.',
      'Через 90 метров въезжайте на кольцо, второй съезд, Озёрная улица.',
    ],
    ['In 90 meters, leave roundabout.', 'Через 90 метров съезжайте с кольца.'],
    ['In 90 meters, exit 12.', 'Через 90 метров используйте съезд 12.'],
    ['In 90 meters, take the ferry.', 'Через 90 метров садитесь на паром.'],
    ['In 90 meters, you reach Порт.', 'Через 90 метров будет Порт.'],
    ['In 90 meters, you reach Stop 2.', 'Через 90 метров остановка 2.'],
    [
      'In 90 meters, you reach Return to start.',
      'Через 90 метров вы вернётесь к старту.',
    ],
    ['You are off the route.', 'Вы отклонились от маршрута.'],
    ['You have arrived.', 'Вы на месте.'],
  ])('speaks Russian: %j', (text, own) => {
    expect(translate(text, 'ru-RU')).toBe(own);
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
  it('is said and shown in French', () => {
    expect(translate('Sunset in 30 minutes.', 'fr-FR')).toBe(
      'Le soleil se couche dans 30 minutes.',
    );
    expect(translate('Sunset in 1 minute.', 'fr-FR')).toBe(
      'Le soleil se couche dans une minute.',
    );
    expect(translate('Sunrise in 60 min', 'fr-FR')).toBe(
      'Lever du soleil dans 60\u00a0min',
    );
  });
  it('is said and shown in German', () => {
    expect(translate('Sunset in 30 minutes.', 'de-DE')).toBe(
      'Die Sonne geht in 30 Minuten unter.',
    );
    expect(translate('Sunset in 1 minute.', 'de-DE')).toBe(
      'Die Sonne geht in einer Minute unter.',
    );
    expect(translate('Sunrise in 60 min', 'de-DE')).toBe(
      'Sonnenaufgang in 60\u00a0min',
    );
  });
  it('is said and shown in Italian', () => {
    expect(translate('Sunset in 30 minutes.', 'it-IT')).toBe(
      'Il sole tramonta tra 30 minuti.',
    );
    expect(translate('Sunset in 1 minute.', 'it-IT')).toBe(
      'Il sole tramonta tra un minuto.',
    );
    expect(translate('Sunrise in 60 min', 'it-IT')).toBe(
      'Alba tra 60\u00a0min',
    );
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
  it('is said and shown in Russian', () => {
    expect(translate('Sunset in 30 minutes.', 'ru-RU')).toBe(
      'Закат через 30 минут.',
    );
    expect(translate('Sunset in 1 minute.', 'ru-RU')).toBe(
      'Закат через 1 минуту.',
    );
    expect(translate('Sunrise in 60 min', 'ru-RU')).toBe(
      'Восход через 60\u00a0мин',
    );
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
    // Android may name Indonesian by its old code.
    ['id-ID', ['in-ID'], voices('in_ID'), 'in-ID'],
  ] as const)('%s on a device in %j', (language, wanted, voices, spoken) => {
    expect(spokenLanguage(language, wanted, voices)).toBe(spoken);
  });
  it('is said and shown in Japanese', () => {
    expect(translate('Sunset in 30 minutes.', 'ja-JP')).toBe(
      'あと30分で日の入りです。',
    );
    expect(translate('Sunset in 1 minute.', 'ja-JP')).toBe(
      'あと1分で日の入りです。',
    );
    expect(translate('Sunrise in 60 min', 'ja-JP')).toBe('日の出まで60分');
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
  it('is said and shown in Thai', () => {
    expect(translate('Sunset in 30 minutes.', 'th-TH')).toBe(
      'ดวงอาทิตย์จะตกในอีก 30 นาที',
    );
    expect(translate('Sunset in 1 minute.', 'th-TH')).toBe(
      'ดวงอาทิตย์จะตกในอีก 1 นาที',
    );
    expect(translate('Sunrise in 60 min', 'th-TH')).toBe(
      'ดวงอาทิตย์ขึ้นในอีก 60\u00a0นาที',
    );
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
