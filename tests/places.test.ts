import { describe, expect, it } from 'vitest';
import {
  coordinatesMeant,
  type FoundPlace,
  houseNumbers,
  placeHeadings,
  longEnough,
  rankPlaces,
  shortHan,
} from '../src/places';
import type { Coord } from '../src/core';

const RIO: Coord = [-22.95, -43.2];
const SAO_PAULO: Coord = [-23.55, -46.65];

/** A plain address in Rio, with what `over` says otherwise. */
const place = (over: Partial<FoundPlace> = {}): FoundPlace => ({
  coord: RIO,
  name: '',
  street: 'Rua das Laranjeiras',
  number: '',
  district: 'Laranjeiras',
  city: 'Rio de Janeiro',
  state: 'Rio de Janeiro',
  country: 'Brasil',
  countryCode: 'BR',
  kind: 'place',
  ...over,
});
const street = (over: Partial<FoundPlace> = {}) =>
  place({ name: 'Rua das Laranjeiras', street: '', kind: 'street', ...over });
const at = (street: string, number = '', over: Partial<FoundPlace> = {}) =>
  place({ street, number, ...over });
const road = (name: string, over: Partial<FoundPlace> = {}) =>
  street({ name, ...over });
const inSaoPaulo = {
  coord: SAO_PAULO,
  district: 'Bela Vista',
  city: 'São Paulo',
  state: 'São Paulo',
};
const titles = (query: string, found: FoundPlace[], elsewhere?: boolean) =>
  rankPlaces(query, found, RIO, elsewhere).map(
    ({ title, detail, approximate }) =>
      `${title} | ${detail}${approximate ? ' | approximate' : ''}`,
  );
/** The titles in their order, the marked ones with ~. */
const listed = (query: string, found: FoundPlace[]) =>
  rankPlaces(query, found, RIO).map(
    ({ title, detail, approximate }) =>
      `${approximate ? '~ ' : ''}${title}${/Lisboa|São Paulo/.exec(detail ?? '')?.[0].replace(/^/, ' in ') ?? ''}`,
  );

describe('the number asked for', () => {
  it.each([
    ['Rua das Laranjeiras, 370', ['370']],
    ['370 Rua das Laranjeiras', ['370']],
    ['370, Rua das Laranjeiras', ['370']],
    ['rua das laranjeiras 370 flamengo', ['370']],
    ['Rua das Laranjeiras nº 370', ['370']],
    ['Rua das Laranjeiras, 370, 22240-003', ['370']],
    ['Rua das Laranjeiras, 370, apto 45', ['370']],
    ['Rua Augusta 25, 1100-148 Lisboa', ['25']],
    ['221B Baker Street', ['221b']],
    ['350 5th Avenue', ['350']],
    ['Rua 7, 45', ['45']],
    ['Rua 25 de Março', []],
    ['Rua 25 de Março, 100', ['100']],
    ['Avenida 9 de Julho', []],
    ['BR 101 km 20', []],
    ['Rua das Laranjeiras', []],
    ['-22.9, -43.2', []],
    // A unit after the number, or before it, is none.
    ['Rua Augusta, 100, casa 3', ['100']],
    ['casa 3, 100 Rua Augusta', ['100']],
    ['Rua Augusta, 100 - 4 andar', ['100']],
    ['Rua Augusta 100 bloco 2 apto 45', ['100']],
    ['Rua Augusta, 100 fundos', ['100']],
    ['100 Augusta Street, floor 4', ['100']],
    ['100 Augusta Street, unit 7', ['100']],
    ['Rua Augusta, casa 3', ['3']],
    // A name, a block or a postcode has its own.
    ['SQN 205', []],
    ['US 101 California', []],
    ['Unter den Linden, 10117 Berlin', []],
    ['Unter den Linden 77, 10117 Berlin', ['77']],
    ['12345 Main Street', ['12345']],
    ['Avenida Brasil, 12345', ['12345']],
    // With its letter, and with a thousands separator.
    ['Rua Augusta 100-A', ['100a']],
    ['100-A Rua Augusta', ['100a']],
    ['Rua Augusta, 100 A, Centro', ['100a']],
    ['Rua Augusta, 1.500', ['1500']],
    ['1,500 Main Street', ['1500']],
    ['Rua Augusta, número 100', ['100']],
    // The name of a street may be a word of a unit.
    ['Rua da Torre, 100', ['100']],
    ['Avenida da Torre 100', ['100']],
    ['Ladeira 100', ['100']],
    ['Tv. 7, 12', ['12']],
  ])('of %s is %j', (query, numbers) => {
    expect(houseNumbers(query)).toEqual(numbers);
  });

  it('is not taken for coordinates when words come with it', () => {
    for (const text of ['-22.9, -43.2x', '12, 200', '22.9 S, 43.2 W'])
      expect(coordinatesMeant(text), text).toBe(true);
    for (const text of ['370, Rua das Laranjeiras', '370 Main Street', 'Rio'])
      expect(coordinatesMeant(text), text).toBe(false);
  });
});

describe('a search for an address', () => {
  it('lists the address itself first, then the one farther away', () => {
    const found = [
      place({ number: '370', ...inSaoPaulo }),
      place({ name: 'Bakery', number: '370' }),
      place({ number: '370' }),
    ];
    const listed = [
      'Rua das Laranjeiras, 370 | Laranjeiras · Rio de Janeiro, RJ',
      'Rua das Laranjeiras, 370 | Bela Vista · São Paulo, SP · Brasil',
    ];
    for (const query of [
      'Rua das Laranjeiras, 370',
      '370 rua das laranjeiras',
      'R. Laranjeira 370',
    ])
      expect(titles(query, found), query).toEqual(listed);
  });

  it('keeps what is near together below the address found there', () => {
    const found = [
      place({ number: '370', ...inSaoPaulo }),
      street(),
      place({ number: '370' }),
    ];
    const near = (query: string, from: FoundPlace[]) =>
      rankPlaces(query, from, RIO).map(({ near, approximate }) => [
        near,
        approximate,
      ]);
    expect(near('Rua das Laranjeiras, 370', found)).toEqual([
      [true, false],
      [true, true],
      [false, false],
    ]);
    // Only the street near: the address itself comes first, from elsewhere.
    expect(near('Rua das Laranjeiras, 370', found.slice(0, 2))).toEqual([
      [false, false],
      [true, true],
    ]);
  });

  it('puts the city it names before what is near', () => {
    const found = [
      place({ number: '370' }),
      place({ number: '370', ...inSaoPaulo }),
    ];
    expect(titles('Rua das Laranjeiras 370 São Paulo', found)[0]).toContain(
      'Bela Vista',
    );
    expect(titles('Rua das Laranjeiras 370', found, true)[0]).toContain(
      'Bela Vista',
    );
  });

  it('marks a street without the number, and never gives it that number', () => {
    const results = rankPlaces(
      'Rua das Laranjeiras, 9999',
      [
        street(),
        street({ coord: [-22.94, -43.19] }),
        place({ number: '12' }),
        place({ street: 'Rua Seis', number: '9999' }),
      ],
      RIO,
    );
    expect(results.map(({ title }) => title)).toEqual([
      'Rua das Laranjeiras',
      'Rua das Laranjeiras, 12',
    ]);
    for (const result of results) {
      expect(result.approximate).toBe(true);
      expect(JSON.stringify(result)).not.toContain('9999');
    }
  });

  it("trusts a place's own number over the one in its name", () => {
    expect(
      titles('Rua das Laranjeiras, 370', [
        place({ name: 'Rua das Laranjeiras, 370', number: '392' }),
      ]),
    ).toEqual([
      'Rua das Laranjeiras, 392 | Laranjeiras · Rio de Janeiro, RJ | approximate',
    ]);
  });

  it('names the shop at the address below it, and reads lists of numbers', () => {
    expect(
      titles('Rua das Laranjeiras, 372', [
        place({ name: 'Bakery', number: '370-374' }),
      ]),
    ).toEqual([
      'Rua das Laranjeiras, 370-374 | Bakery · Laranjeiras · Rio de Janeiro, RJ',
    ]);
  });
});

describe('the text of an address, read by its order', () => {
  const lisbon: Partial<FoundPlace> = {
    coord: [38.71, -9.14],
    district: '',
    city: 'Lisboa',
    state: '',
    country: 'Portugal',
    countryCode: 'PT',
  };
  const copacabana = { district: 'Copacabana' };
  const avenue = 'Avenida Nossa Senhora de Copacabana';
  it.each([
    'Rua Barata Ribeiro, 370, Copacabana',
    '370, Rua Barata Ribeiro, Copacabana',
    '370 Rua Barata Ribeiro, Copacabana',
    '370 rua barata ribeiro copacabana',
    'rua barata ribeiro 370 copacabana',
    'Copacabana, Rua Barata Ribeiro 370',
    'Copacabana, 370, Rua Barata Ribeiro',
    'Barata Ribeiro 370, Copacabana',
    'copacabana barata ribeiro 370',
  ])('a district is no other street: %s', (query) => {
    const street = at('Rua Barata Ribeiro', '370', copacabana);
    const other = at(avenue, '370', copacabana);
    expect(listed(query, [other, street])).toEqual(['Rua Barata Ribeiro, 370']);
    // The number is only in the other street.
    expect(
      listed(query, [other, road('Rua Barata Ribeiro', copacabana)]),
    ).toEqual(['~ Rua Barata Ribeiro']);
    // And with nothing of the street asked for, the other is not exact.
    expect(listed(query, [other])).toEqual([`~ ${avenue}, 370`]);
  });

  it('the street named as its district is still found', () => {
    const found = [at(avenue, '370', copacabana)];
    for (const query of [
      'Avenida Copacabana, 370',
      '370 Avenida Copacabana, Copacabana',
      'Av. N. Sra. de Copacabana 370',
    ])
      expect(listed(query, found), query).toEqual([`${avenue}, 370`]);
  });

  it.each([
    'Rua Augusta, 100, casa 3',
    'Rua Augusta, 100, apto 3',
    'Rua Augusta 100 bloco 3',
    'Rua Augusta, 100 - 3 andar',
    'Rua Augusta, 100, 3º andar',
    '100 Rua Augusta, casa 3',
    '100, Rua Augusta, apto 3',
    '100 Rua Augusta, unit 3',
    '100 Rua Augusta, 3 floor',
  ])('a unit is no house number: %s', (query) => {
    const unit = at('Rua Augusta', '3');
    expect(listed(query, [unit, at('Rua Augusta', '100')])).toEqual([
      'Rua Augusta, 100',
      '~ Rua Augusta, 3',
    ]);
    expect(listed(query, [unit])).toEqual(['~ Rua Augusta, 3']);
  });

  it('a number of the name, a block or a postcode asks for none', () => {
    const berlin = {
      city: 'Berlin',
      state: '',
      country: 'Deutschland',
      countryCode: 'DE',
    };
    for (const [query, found, first] of [
      ['Rua Projetada 5', road('Rua Projetada 5'), 'Rua Projetada 5'],
      ['Rua 7', road('Rua 7'), 'Rua 7'],
      ['SQN 205', road('SQN 205'), 'SQN 205'],
      [
        'Unter den Linden, 10117 Berlin',
        road('Unter den Linden', berlin),
        'Unter den Linden',
      ],
      [
        'Straße des 17. Juni 135, Berlin',
        at('Straße des 17. Juni', '135', berlin),
        'Straße des 17. Juni, 135',
      ],
      [
        'Rua Projetada 5, 20',
        at('Rua Projetada 5', '20'),
        'Rua Projetada 5, 20',
      ],
      [
        '20 Rua Projetada 5',
        at('Rua Projetada 5', '20'),
        'Rua Projetada 5, 20',
      ],
      ['350 Fifth Avenue', at('5th Avenue', '350'), '5th Avenue, 350'],
    ] as const)
      expect(listed(query, [found]), query).toEqual([first]);
    // It may be a number too: the street without it is marked.
    for (const query of ['Rua Projetada 5', 'Rua Projetada 5, 20'])
      expect(listed(query, [road('Rua Projetada')]), query).toEqual([
        '~ Rua Projetada',
      ]);
    expect(listed('Rua Projetada 5, 20', [road('Rua Projetada 5')])).toEqual([
      '~ Rua Projetada 5',
    ]);
  });

  it('a letter is of the number', () => {
    for (const query of ['Rua Augusta 100-A', '100-A Rua Augusta']) {
      expect(listed(query, [road('Rua Augusta')]), query).toEqual([
        '~ Rua Augusta',
      ]);
      expect(
        listed(query, [at('Rua Augusta', '100'), at('Rua Augusta', '100-A')]),
        query,
      ).toEqual(['Rua Augusta, 100-A', '~ Rua Augusta, 100']);
      expect(listed(query, [at('Rua Augusta', '100A')]), query).toEqual([
        'Rua Augusta, 100A',
      ]);
    }
  });

  it.each([
    ['Rua Augusta, 25, Portugal', 'Lisboa'],
    ['25 Rua Augusta, Portugal', 'Lisboa'],
    ['Portugal, Rua Augusta 25', 'Lisboa'],
    ['rua augusta 25 portugal', 'Lisboa'],
    ['25 rua augusta portugal', 'Lisboa'],
    ['Rua Augusta 25, Lisboa', 'Lisboa'],
    ['Rua Augusta 25, Lisbon', 'Lisboa'],
    ['Rua Augusta, 25, SP', 'São Paulo'],
    ['Rua Augusta, 25 - SP', 'São Paulo'],
    ['25 rua augusta sp', 'São Paulo'],
    ['Rua Augusta, 25, São Paulo', 'São Paulo'],
  ])('an area named goes before nearness: %s', (query, city) => {
    const found = [
      at('Rua Augusta', '25'),
      at('Rua Augusta', '25', inSaoPaulo),
      at('Rua Augusta', '25', lisbon),
    ];
    expect(listed(query, found)[0]).toBe(`Rua Augusta, 25 in ${city}`);
    const streets = [
      road('Rua Augusta'),
      road('Rua Augusta', inSaoPaulo),
      road('Rua Augusta', lisbon),
    ];
    // The same with no number in the text.
    expect(listed(query.replace(/,? ?25,?/, ','), streets)[0]).toBe(
      `Rua Augusta in ${city}`,
    );
  });

  it('a country is named in either language, whichever the service speaks', () => {
    const found = [
      at('Hauptstraße', '5'),
      at('Hauptstraße', '5', {
        coord: [52.5, 13.4],
        city: 'Berlin',
        state: '',
        country: 'Deutschland',
        countryCode: 'DE',
      }),
    ];
    for (const country of ['Germany', 'Alemanha', 'Deutschland'])
      expect(
        rankPlaces(`Hauptstraße 5, ${country}`, found, RIO)[0].detail,
        country,
      ).toContain('Berlin');
  });

  it('only a country or a state known sets nearness aside unmatched', () => {
    const london = at('Baker Street', '221', {
      coord: [51.52, -0.16],
      city: 'London',
      state: 'England',
      country: 'United Kingdom',
      countryCode: 'GB',
    });
    const found = [london, at('Baker Street', '221')];
    const first = (text: string) =>
      rankPlaces(`Baker Street 221, ${text}`, found, RIO)[0].detail;
    // None is there: the service's order, as nearness says nothing.
    for (const text of ['Portugal', 'Estados Unidos', 'USA', 'Bahia', 'BA'])
      expect(first(text), text).toContain('London');
    for (const text of ['London', 'UK', 'Reino Unido'])
      expect(first(text), text).toContain('London');
    // Londres is not known to be London, and these are no areas at all.
    for (const text of ['Londres', 'Portug', 'ba', 'para casa'])
      expect(first(text), text).toContain('Rio');
    // Nor does Sé name Sergipe, SE, or a country the street's own name.
    const se = { coord: SAO_PAULO, city: 'Aracaju', state: 'Sergipe' };
    expect(
      rankPlaces(
        'Rua Augusta, 25, Sé',
        [
          at('Rua Augusta', '25', se),
          at('Rua Augusta', '25', { district: 'Sé' }),
        ],
        RIO,
      )[0].detail,
    ).toContain('Rio');
    expect(
      listed('Rua Portugal, 25', [
        at('Rua Portugal', '25', lisbon),
        at('Rua Portugal', '25'),
      ])[0],
    ).toBe('Rua Portugal, 25');
  });

  it('the kind of street typed goes first, however near the other is', () => {
    const found = [
      at('Rua Brasil', '500'),
      at('Av. Brasil', '500', { coord: [-22.8, -43.3] }),
    ];
    for (const query of ['Avenida Brasil, 500', '500 av brasil'])
      expect(listed(query, found), query).toEqual([
        'Av. Brasil, 500',
        '~ Rua Brasil, 500',
      ]);
  });

  it.each(['Rua das Acácias,134', '134 Rua das Acácias'])(
    'distinguishes a confirmed number from a street-only result for %s',
    (query) => {
      const found = [road('Rua das Acácias'), at('Rua das Acácias', '134')];
      expect(listed(query, found)).toEqual([
        'Rua das Acácias, 134',
        '~ Rua das Acácias',
      ]);
      expect(listed(query, found.slice(0, 1))).toEqual(['~ Rua das Acácias']);
    },
  );

  it('another street with the number is never the address', () => {
    for (const query of ['Rua das Acácias, 134', '134 Rua das Acácias'])
      expect(
        listed(query, [
          at('Rua Seis', '134', { district: 'Parque das Acácias' }),
        ]),
        query,
      ).toEqual(['~ Rua Seis, 134']);
    // Part of the name is enough to find it, but not to be sure of it.
    expect(listed('Rua Miguel 134', [at('Rua Miguel Lemos', '134')])).toEqual([
      '~ Rua Miguel Lemos, 134',
    ]);
  });
});

describe('what is near, and the whole name of the street', () => {
  const far = { ...inSaoPaulo, district: '' };
  const near = { district: '' };
  /** The first place listed, and whether it is marked. */
  const first = (query: string, found: FoundPlace[]) => {
    const [result] = rankPlaces(query, found, RIO);
    return `${result.near ? 'near' : 'far'} ${result.approximate ? '~ ' : ''}${result.title}`;
  };
  /** An address in each order it is written in. */
  const orders = (street: string, number: string) => [
    `${street}, ${number}`,
    `${street} ${number}`,
    `${number} ${street}`,
    `${number}, ${street}`,
  ];
  /** Every text on the way to `text`, from its third letter. */
  const typed = (text: string) =>
    Array.from({ length: text.length - 2 }, (_, i) => text.slice(0, i + 3));

  it.each([
    'cobertura',
    'cobertura 2',
    'condomínio Sol',
    'edifício Sol',
    'térreo',
    'portaria B',
    'perto do metrô',
    'prédio 2',
    'ap12',
    'cas',
    'casa 2',
    'Centro',
    'para casa',
    'penthouse',
    'building B',
    'near the station',
    'downtown',
    'back door',
  ])('a word that names no area changes nothing: %s', (said) => {
    const streets = ['Rua Augusta', 'Augusta Street'];
    for (const street of streets) {
      // The far one has all a text may hint at by chance.
      const found = [
        at(street, '100', { ...far, district: 'Centro' }),
        at(street, '100', { ...far, city: 'Cascavel', state: 'Paraná' }),
        at(street, '100', { ...far, city: 'Porto', state: 'Pará' }),
        at(street, '100', near),
      ];
      for (const query of orders(street, '100'))
        expect(first(`${query}, ${said}`, found), `${query}, ${said}`).toBe(
          `near ${street}, 100`,
        );
      // With no comma it may be of the name, and is only near.
      for (const query of orders(street, '100'))
        expect(first(`${query} ${said}`, found), `${query} ${said}`).toContain(
          'near',
        );
    }
  });

  it.each([
    ['Rua Maria Quitéria', 'Rua Maria'],
    ['Rua Santa Clara', 'Rua Santa'],
    ['Rua Santa Clara', 'Rua Santa Clara Eugênia'],
    ['Rua Miguel Lemos', 'Rua Miguel Lemes'],
    ['Rua Marechal Deodoro', 'Rua General Deodoro'],
    ['Rua Doutor Deodoro', 'Rua Deodoro'],
    ['Rua Mar', 'Rua Maranhão'],
    ['Rua Sá Ferreira', 'Rua Ferreira'],
    ['Rua B', 'Rua Barão'],
    ['Rua 7 de Setembro', 'Rua 9 de Setembro'],
    ['North Main Street', 'South Main Street'],
    ['Elm Court', 'Elm Street'],
    ['Park Avenue South', 'Park Avenue'],
  ])('%s is not %s', (asked, other) => {
    const found = [at(asked, '50', far), at(other, '50', near)];
    for (const query of orders(asked, '50')) {
      const results = rankPlaces(query, found, RIO);
      expect(
        results
          .map(({ title, approximate }) => [title, approximate])
          .slice(0, 2),
        query,
      ).toEqual(
        [
          [`${asked}, 50`, false],
          [`${other}, 50`, true],
        ].slice(0, results.length),
      );
      // Without the number there, the street itself is still before the other.
      expect(first(query, [road(asked, far), found[1]]), query).toBe(
        `far ~ ${asked}`,
      );
    }
    // The same with no number, which marks nothing.
    expect(first(asked, [road(asked, far), road(other, near)])).toBe(
      `far ${asked}`,
    );
  });

  it.each([
    ['Rua Santa Clara', 'Rua Santa Clara Eugênia'],
    ['Rua Mar', 'Rua Maranhão'],
    ['Rua João', 'Rua João Marques'],
    ['Rua Barata Rib', 'Rua Barata Ribeiro'],
    ['Rua Barata R', 'Rua Barata Ribeiro'],
    ['Rua Marechal D', 'Rua Marechal Deodoro'],
  ])('a number after %s ends the name, so %s is marked', (typed, street) => {
    const found = [at(street, '50', far), at(street, '50')];
    for (const query of [`${typed}, 50`, `${typed} 50`])
      // R 50 is a road's own number, as in Rodovia BR 101.
      if (!query.includes('R 50'))
        expect(first(query, found), query).toBe(`near ~ ${street}, 50`);
    // Its number is still found before the street alone, and it before a
    // street that lacks what was typed.
    expect(first(`${typed}, 50`, [road(street), ...found]), typed).toBe(
      `near ~ ${street}, 50`,
    );
    // Before it, or with none, the name may still go on.
    for (const query of [`50 ${typed}`, `50, ${typed}`])
      expect(first(query, found), query).toBe(`near ${street}, 50`);
    expect(first(typed, [road(street)])).toBe(`near ${street}`);
  });

  it.each([
    ['Rua Maria Quitéria', 'Rua Maria'],
    ['Rua Santa Clara', 'Rua Santa'],
    ['Rua Marechal Deodoro', 'Rua General Deodoro'],
    ['Rua Doutor Deodoro', 'Rua Deodoro'],
    ['North Main Street', 'South Main Street'],
  ])('looking for %s, %s alone is marked', (asked, other) => {
    for (const query of orders(asked, '50'))
      expect(first(query, [at(other, '50')]), query).toBe(
        `near ~ ${other}, 50`,
      );
  });

  it.each([
    ['Barata Ribeiro', 'Rua Barata Ribeiro'],
    ['Rua Barata Ribero', 'Rua Barata Ribeiro'],
    ['Rua Barata Ribiero', 'Rua Barata Ribeiro'],
    ['Rua Miguel Lemso', 'Rua Miguel Lemos'],
    ['Faria Lima', 'Avenida Brigadeiro Faria Lima'],
    ['Av. Faria Lima', 'Avenida Brigadeiro Faria Lima'],
    ['Av Brig Faria Lima', 'Avenida Brigadeiro Faria Lima'],
    ['R. Dr. Satamini', 'Rua Doutor Satamini'],
    ['Rua Doutor Satamini', 'R. Dr. Satamini'],
    ['Rua Satamini', 'Rua Doutor Satamini'],
    ['Rua Pirajá', 'Rua Visconde de Pirajá'],
    ['Rua Visconde Pirajá', 'Rua Visconde de Pirajá'],
    ['Rua Mesquita', 'Rua Barão de Mesquita'],
    ['Rua Abrantes', 'Rua Marquês de Abrantes'],
    ['Avenida Barroso', 'Avenida Almirante Barroso'],
    ['Berliner Str.', 'Berliner Straße'],
    ['Av. Pres. Vargas', 'Avenida Presidente Vargas'],
    ['Rua Mal. Deodoro', 'Rua Marechal Deodoro'],
    ['Rua Sta. Clara', 'Rua Santa Clara'],
    ['Rua da Torre', 'Rua da Torre'],
    ['Rua 7 de Setembro', 'Rua Sete de Setembro'],
    ['Rua Sete de Setembro', 'Rua 7 de Setembro'],
    ['Rua XV de Novembro', 'Rua Quinze de Novembro'],
    ['Rua 25 de Março', 'Rua Vinte e Cinco de Março'],
    ['Rua 1º de Maio', 'Rua Primeiro de Maio'],
    ['Rua D. Pedro II', 'Rua Dom Pedro II'],
    ['N Main St', 'North Main Street'],
    ['Main St', 'Main Street'],
    ['Elm Ct', 'Elm Court'],
    ['Sunset Dr', 'Sunset Drive'],
    ['St James Street', "St James's Street"],
    ['Kings Road', "King's Road"],
    ['Avenue of the Americas', 'Avenue of the Americas'],
    ['Place Vendôme', 'Place Vendôme'],
    ['West End Ave', 'West End Avenue'],
    ['Old St Johns Rd', 'Old Saint Johns Road'],
  ])('%s finds %s', (text, street) => {
    for (const query of orders(text, '50')) {
      expect(first(query, [at(street, '50')]), query).toBe(
        `near ${street}, 50`,
      );
      // And near before far, as it is the same street.
      expect(
        first(query, [at(street, '50', far), at(street, '50')]),
        query,
      ).toBe(`near ${street}, 50`);
    }
  });

  it.each([
    'Rua Barata Ribeiro, 370, Copacabana',
    '370 Rua Barata Ribeiro, casa 2',
    'Rua Barata Ribeiro 370 perto do metrô',
    'Rua Barata Ribeiro, 370, portaria B',
    'Barata Ribeiro, 370, cobertura',
    '370 Barata Ribeiro Street, near the station',
    'Barata Ribeiro Street 370, apartment 12',
  ])('typed letter by letter, what is near stays first: %s', (text) => {
    const street = text.includes('Street')
      ? 'Barata Ribeiro Street'
      : 'Rua Barata Ribeiro';
    const found = [
      ...['São Paulo', 'Cascavel', 'Porto', 'Perth', 'Coimbra'].flatMap(
        (city) => [
          at(street, '370', { ...far, city }),
          road(street, { ...far, city }),
        ],
      ),
      at('Rua Barata', '370', near),
      at(street, '370', { district: 'Copacabana' }),
      road(street, { district: 'Copacabana' }),
    ];
    for (const query of typed(text))
      expect(first(query, found), query).toContain('near');
  });

  it.each([
    'Rua Maria Quitéria, 50',
    '50 Rua Maria Quitéria',
    '50 Maria Quitéria Street',
    'Maria Quitéria Street 50, apartment 3',
  ])('typed letter by letter, the street found stays first: %s', (text) => {
    const [asked, other] = text.includes('Street')
      ? ['Maria Quitéria Street', 'Maria Street']
      : ['Rua Maria Quitéria', 'Rua Maria'];
    const found = [
      at(asked, '50', far),
      road(asked, far),
      at(other, '50', near),
      road(other, near),
    ];
    const seen = typed(text).map((query) => first(query, found).slice(0, 3));
    // Rua Maria itself is near, until what is typed can only be the other: at
    // the Q (the texts start at their third letter).
    const told = seen.indexOf('far');
    expect(told).toBe(text.indexOf('Maria Q') + 'Maria Q'.length - 3);
    expect(new Set(seen.slice(told))).toEqual(new Set(['far']));
  });

  it.each([
    ['Rua do Bonfim', 'Rua Conde de Bonfim'],
    ['Rua Deodoro', 'Rua Marechal Deodoro'],
    ['Rua Osório', 'Rua General Osório'],
    ['Rua da Penha', 'Rua Nossa Senhora da Penha'],
    ['Rua Caxias', 'Rua Duque de Caxias'],
    ['Rua Silva', 'Rua Doutor Silva'],
    ['Rua Marechal Silva', 'Rua Marechal Doutor Silva'],
    ['Bonfim', 'Rua Conde de Bonfim', 'Rua do Bonfim'],
  ])(
    '%s comes before %s, which has a title more',
    (asked, titled, whole = asked) => {
      // The titled one is nearer, and the service may list either first.
      const own = at(whole, '10', { coord: [-22.93, -43.23] });
      const other = at(titled, '10');
      for (const query of orders(asked, '10')) {
        for (const found of [
          [own, other],
          [other, own],
        ])
          expect(listed(query, found), query).toEqual([
            `${whole}, 10`,
            `~ ${titled}, 10`,
          ]);
        expect(
          listed(query, [other, road(whole, { district: '' })]),
          query,
        ).toEqual([`~ ${whole}`, `~ ${titled}, 10`]);
        // Alone, it is what was meant, as Rua Pirajá is Visconde de Pirajá.
        expect(listed(query, [other]), query).toEqual([`${titled}, 10`]);
        // So it is in the city typed, with the plain name in another one.
        expect(
          first(`${query}, Rio de Janeiro`, [at(whole, '10', far), other]),
          query,
        ).toBe(`near ${titled}, 10`);
      }
      // With no number, a word alone may be anything.
      if (asked.includes(' '))
        expect(listed(asked, [road(titled), road(whole)])).toEqual([
          whole,
          titled,
        ]);
    },
  );

  it('a street far away with no such number casts no doubt on a title', () => {
    const avenue = at('Avenida Brigadeiro Faria Lima', '3477', inSaoPaulo);
    const plain = road('Avenida Faria Lima');
    for (const query of orders('Avenida Faria Lima', '3477'))
      expect(listed(query, [avenue, plain]), query).toEqual([
        'Avenida Brigadeiro Faria Lima, 3477 in São Paulo',
        '~ Avenida Faria Lima',
      ]);
  });

  // The state's whole name is the capital's too.
  it.each([
    ['Rua Augusta', '100', 'Campinas', 'São Paulo'],
    ['Rua do Bonfim', '10', 'Niterói', 'Rio de Janeiro'],
  ])(
    '%s, %s in %s, %s goes before the one of the capital',
    (street, number, city, state) => {
      const { coord } = place({});
      const capital = at(street, number, { city: state, state, coord });
      const town = at(street, number, {
        city,
        state,
        coord: [coord[0] + 0.5, coord[1]],
      });
      const leads = (text: string) =>
        rankPlaces(text, [capital, town], coord)[0].display_name;
      for (const query of orders(street, number)) {
        expect(leads(`${query}, ${city}, ${state}`), query).toContain(city);
        expect(leads(`${query}, ${city}`), query).toContain(city);
        for (const text of [query, `${query}, ${state}`])
          expect(leads(text), text).not.toContain(city);
      }
    },
  );

  // The plain name without the number, in another town: in the state too, whose
  // name is the city's.
  it.each([
    ['Avenida Faria Lima', 'Avenida Brigadeiro Faria Lima', '3477', 'Campinas'],
    ['Rua Pirajá', 'Rua Visconde de Pirajá', '100', 'Niterói'],
    ['Rua Pirajá', 'Rua Visconde de Pirajá', '100', ''],
  ])(
    '%s does not displace %s, %s, from the town %j',
    (asked, titled, number, town) => {
      const { city, state, coord } =
        town === 'Campinas' ? inSaoPaulo : place({ city: 'Rio de Janeiro' });
      const near: Coord = [coord[0] + 0.05, coord[1]];
      const own = at(titled, number, { city, state, coord });
      const plain = { city: town, state, coord: near };
      for (const query of orders(asked, number))
        for (const text of [query, `${query}, ${city}`, `${query} ${city}`]) {
          const [first, second] = rankPlaces(
            text,
            [road(asked, plain), own],
            coord,
          );
          expect([first.title, first.approximate], text).toEqual([
            `${titled}, ${number}`,
            false,
          ]);
          expect(second.approximate, text).toBe(true);
          // With the number, it is another address: the city typed decides.
          const both = rankPlaces(text, [own, at(asked, number, plain)], coord);
          expect(both[0].title, text).toBe(
            `${text === query ? asked : titled}, ${number}`,
          );
        }
      // With no city said of either, nothing tells that they are together.
      const nowhere = { city: '', state: '', district: '', coord };
      const [alone] = rankPlaces(
        `${asked}, ${number}`,
        [road(asked, nowhere), at(titled, number, nowhere)],
        coord,
      );
      expect([alone.title, alone.approximate]).toEqual([
        `${titled}, ${number}`,
        false,
      ]);
    },
  );

  // A word with a period is a short form of the word it begins; without one,
  // only those in src/places.ts, with the contractions that begin none.
  it.each([
    ['Av. Rep. do Chile', 'Avenida República do Chile'],
    ['Av. Repúb. do Chile', 'Avenida República do Chile'],
    ['R. Cons. Lafaiete', 'Rua Conselheiro Lafaiete'],
    ['R. Cons Lafaiete', 'Rua Conselheiro Lafaiete'],
    ['R. Vol. da Pátria', 'Rua Voluntários da Pátria'],
    ['Rua Vol da Pátria', 'Rua Voluntários da Pátria'],
    ['Av. Jorn. Roberto Marinho', 'Avenida Jornalista Roberto Marinho'],
    ['R. Benj. Constant', 'Rua Benjamin Constant'],
    ['R. Ant. Carlos', 'Rua Antônio Carlos'],
    ['R. Vig. Silva', 'Rua Vigário Silva'],
    ['Rua Barata Rib.', 'Rua Barata Ribeiro'],
    ['10th Reg. Way', '10th Regiment Way'],
    ['R. Cde. de Bonfim', 'Rua Conde de Bonfim'],
    ['R. Vde. de Pirajá', 'Rua Visconde de Pirajá'],
    ['Av. Dq. de Caxias', 'Avenida Duque de Caxias'],
    ['R. Fr. Caneca', 'Rua Frei Caneca'],
    ['Av. Cel. Fco. Alves', 'Avenida Coronel Francisco Alves'],
  ])('%s is a short form of %s', (short, whole) => {
    for (const query of orders(short, '12')) {
      expect(first(query, [at(whole, '12')]), query).toBe(`near ${whole}, 12`);
      expect(first(query, [road(whole)]), query).toBe(`near ~ ${whole}`);
    }
  });

  it.each([
    // The last word with no period is half typed.
    ['Rua Barata Rib', 'Rua Barata Ribeiro'],
    // One letter alone may be anything.
    ['Rua B.', 'Rua Barão'],
    // A short form is still a word of the name.
    ['R. Rep. do Peru', 'Rua República do Chile'],
    ['R. Cons. Lafaiete', 'Rua Lafaiete'],
    ['R. Cons. Lafaiete', 'Rua Conselheiro Lafaiete Coutinho'],
  ])('%s does not end as %s', (asked, other) => {
    expect(first(`${asked}, 12`, [at(other, '12')])).toBe(
      `near ~ ${other}, 12`,
    );
  });

  // No word before the last is half typed, wherever the number is.
  it.each([
    ['Rua Gil Vicente', 'Rua Gilberto Vicente'],
    ['Rua Dom Pedro', 'Rua Domingos Pedro'],
    ['Rua Mar Azul', 'Rua Maranhão Azul'],
    ['Rua Ana Costa', 'Rua Anastácio Costa'],
    ['Mill Hill Road', 'Miller Hill Road'],
  ])('%s, with no period, is not %s', (asked, other) => {
    for (const query of orders(asked, '12'))
      expect(first(query, [at(other, '12')]), query).toBe(
        `near ~ ${other}, 12`,
      );
  });

  it('a short form is second choice to the word itself', () => {
    const found = [at('Rua Marcos Azul', '12'), at('Rua Marc Azul', '12', far)];
    for (const query of orders('Rua Marc. Azul', '12')) {
      expect(first(query, found), query).toBe('far Rua Marc Azul, 12');
      expect(rankPlaces(query, found, RIO)[1]?.approximate, query).toBe(true);
    }
  });

  // Each short form in use, with a street of its own: a pair that lacks in
  // src/places.ts marks the right address as not found.
  it.each(
    [
      'Sen. Senador, Gov. Governador, Min. Ministro, Des. Desembargador',
      'Dep. Deputado, Ver. Vereador, Pe. Padre, Pref. Prefeito',
      'Emb. Embaixador, Cmte. Comandante, Com. Comendador, Cap. Capitão',
      'Ten. Tenente, Maj. Major, Sgto. Sargento, Sgt. Sargento, Cel. Coronel',
      'Gal. General, Gen. General, Mal. Marechal, Alm. Almirante',
      'Brig. Brigadeiro, Eng. Engenheiro, Arq. Arquiteto, Prof. Professor',
      'Profa. Professora, Dr. Doutor, Dra. Doutora, Pres. Presidente',
      'S. São, S. Santo, S. Santa, Sto. Santo, Sta. Santa, D. Dom, D. Dona',
      'Visc. Visconde, Bar. Barão, Mq. Marquês, Marq. Marquês, Frei Frei',
      'Mons. Monsenhor, Vl. Vila, Jd. Jardim, Pq. Parque, Sr. Senhor',
      'N. Sra. Nossa Senhora, N. S. Nossa Senhora, St. Saint',
      'Luis Luiz, Rui Ruy, Ana Anna, Melo Mello',
    ].flatMap((line) =>
      line.split(', ').map((pair) => {
        const words = pair.split(' ');
        const half = words.length / 2;
        return [words.slice(0, half).join(' '), words.slice(half).join(' ')];
      }),
    ),
  )('%s is %s', (short, whole) => {
    for (const [asked, own] of [
      [short, whole],
      [whole, short],
    ])
      for (const query of orders(`Rua ${asked} Vergueiro`, '12'))
        expect(first(query, [at(`Rua ${own} Vergueiro`, '12')]), query).toBe(
          `near Rua ${own} Vergueiro, 12`,
        );
  });

  const STARTING =
    'R. Rua, Av. Avenida, Tv. Travessa, Trav. Travessa, Al. Alameda, ' +
    'Pça. Praça, Pc. Praça, Lad. Ladeira, Estr. Estrada, Est. Estrada, ' +
    'Rod. Rodovia, Lgo. Largo';
  const ENDING =
    'St. Street, Rd. Road, Ave. Avenue, Blvd. Boulevard, Dr. Drive, ' +
    'Ln. Lane, Ct. Court, Pl. Place, Sq. Square, Hwy. Highway, ' +
    'Pkwy. Parkway, Str. Straße';
  const pairs = (text: string) =>
    text.split(', ').map((pair) => pair.split(' ') as [string, string]);
  it.each([
    ...pairs(STARTING).map(([short, whole], i) => [
      `${short} dos Tabajaras`,
      `${whole} dos Tabajaras`,
      `${i ? 'Rua' : 'Avenida'} dos Tabajaras`,
    ]),
    ...pairs(ENDING).map(([short, whole], i) => [
      `Church ${short}`,
      `Church ${whole}`,
      `Church ${i ? 'Street' : 'Road'}`,
    ]),
  ])('%s is %s, and not %s', (short, whole, other) => {
    // Straße is a street in its own language.
    const another = whole.endsWith('Straße') ? 'Church Avenue' : other;
    for (const asked of [short, whole])
      for (const query of orders(asked, '10')) {
        // Hwy 10 is a road's own number, as in US Hwy 61.
        if (/(Hwy\.|Highway) 10$/.test(query)) continue;
        const found = [at(whole, '10', far), at(another, '10', near)];
        expect(first(query, found), query).toBe(`far ${whole}, 10`);
        expect(first(query, [found[1]]), query).toBe(`near ~ ${another}, 10`);
      }
  });

  it.each([
    ['Church Road', 'Church Street'],
    ['Church Rd', 'Church Lane', 'Church Road'],
    ['5th Avenue', '5th Street'],
    ['Park Avenue', 'Park Avenue South'],
    ['Park Avenue South', 'Park Avenue'],
    ['Broadway', 'East Broadway'],
    ['E Broadway', 'Broadway', 'East Broadway'],
    ['Broadway', 'Broadway Terrace'],
    ['W 42nd St', 'East 42nd Street', 'West 42nd Street'],
    ['N 5th Ave', '5th Avenue', 'North 5th Avenue'],
    ['Oak Drive', 'Oak Court'],
    ['Rua Augusta', 'Avenida Augusta'],
    ['Avenida Augusta', 'Travessa Augusta'],
    ['Rua Nova', 'Rua da Estrada Nova'],
  ])('%s is no %s', (asked, other, whole = asked) => {
    const right = at(whole, '10', { coord: [-22.8, -43.3] });
    for (const query of orders(asked, '10')) {
      const results = rankPlaces(query, [right, at(other, '10')], RIO);
      expect(
        results.map(({ title, approximate }) => [title, approximate]),
        query,
      ).toEqual([
        [`${whole}, 10`, false],
        [`${other}, 10`, true],
      ]);
      // The street asked for goes first without the number too.
      expect(first(query, [road(whole), at(other, '10')]), query).toBe(
        `near ~ ${whole}`,
      );
    }
  });

  it('with no kind typed all kinds are equal, and any names one street', () => {
    const avenue = at('Avenida Augusta', '100');
    const street = at('Rua Augusta', '100', { coord: [-22.8, -43.3] });
    for (const query of orders('Augusta', '100')) {
      const results = rankPlaces(query, [street, avenue], RIO);
      expect(
        results.map(({ title, approximate }) => [title, approximate]),
        query,
      ).toEqual([
        ['Avenida Augusta, 100', false],
        ['Rua Augusta, 100', false],
      ]);
    }
    // North Street has no side: that is its name.
    expect(first('10 North Street', [at('North Street', '10')])).toBe(
      'near North Street, 10',
    );
    // The same kind in another language is the same.
    expect(first('Augusta Street 100', [street])).toBe('near Rua Augusta, 100');
    // CT is Connecticut there, and St. is Saint before a name.
    expect(first('10 Main St Hartford CT', [at('Main Street', '10')])).toBe(
      'near Main Street, 10',
    );
    expect(first('10 St. James St.', [at('Saint James Street', '10')])).toBe(
      'near Saint James Street, 10',
    );
  });

  it('a name half typed, though marked, keeps its place in the list', () => {
    const found = [
      at('Rua Maria Quitéria', '50', far),
      at('Rua Maria', '50', near),
    ];
    for (const query of ['Rua Maria Quit, 50', 'Rua Maria Quit 50'])
      expect(first(query, found), query).toBe('far ~ Rua Maria Quitéria, 50');
  });

  it('a place near stays before a street far away of the same name', () => {
    const found = [
      road('Rua Maria Quitéria', far),
      place({ ...near, name: 'Hostel Maria Quitéria' }),
    ];
    expect(first('Maria Quitéria', found)).toBe('near Hostel Maria Quitéria');
    // One word may be anything, so only what is near counts.
    expect(
      first('Copacabana', [
        road('Rua Copacabana', far),
        place({ ...near, name: 'Copacabana Palace' }),
      ]),
    ).toBe('near Copacabana Palace');
  });

  it('a letter alone names no area, and S. Paulo does', () => {
    const found = [road('Rua Augusta', far), road('Rua Augusta', near)];
    expect(first('Rua Augusta s/n', found)).toBe('near Rua Augusta');
    expect(first('Rua Augusta, S. Paulo', found)).toBe('far Rua Augusta');
  });

  it('an area named whole goes first, and only then', () => {
    const found = [
      at('Rua Augusta', '100', near),
      at('Rua Augusta', '100', far),
    ];
    for (const query of orders('Rua Augusta', '100')) {
      expect(first(`${query}, São Paulo`, found), query).toContain('far');
      expect(first(`${query}, São Pau`, found), query).toContain('near');
    }
  });
});

describe('a search for a place', () => {
  it('lists what is near first, always with the likeliest', () => {
    const far = place({ name: 'Bakery', ...inSaoPaulo });
    const near = Array.from({ length: 6 }, (_, i) =>
      place({ name: `Bakery ${'abcdef'[i]}` }),
    );
    const results = rankPlaces('bakery', [far, ...near], RIO);
    expect(results.map(({ near }) => near)).toEqual([
      true,
      true,
      true,
      true,
      false,
    ]);
  });

  it('keeps the order of the service for a city', () => {
    const lisbon = place({
      coord: [38.71, -9.14],
      name: 'Lisboa',
      street: '',
      district: '',
      city: '',
      state: '',
      country: 'Portugal',
      countryCode: 'PT',
      kind: 'region',
    });
    expect(titles('Lisboa', [lisbon, place({ name: 'Lisboa' })])).toEqual([
      'Lisboa | Portugal',
      'Lisboa | Rua das Laranjeiras · Laranjeiras · Rio de Janeiro, RJ',
    ]);
  });

  it('takes a place known by its number as found', () => {
    expect(
      rankPlaces('Terminal 2', [place({ name: 'Terminal 2', street: '' })])[0]
        .approximate,
    ).toBe(false);
  });

  it.each([
    [
      'a district alone',
      place({ name: 'Laranjeiras', street: '', kind: 'region' }),
    ],
    ['a named place', place({ name: 'Praia Mansa', street: '' })],
    [
      'a named place with another number',
      place({ name: 'Praia Mansa', street: '', number: '10' }),
    ],
  ])('is not found in %s', (_, found) => {
    const [result] = rankPlaces('Praia Mansa, Laranjeiras, 370', [found], RIO);
    expect(result.approximate).toBe(true);
  });

  it.each([
    ['Terminal 2', 'Terminal 2 Galeão', 'place'],
    ['Posto 9 Ipanema', 'Posto 9 - Praia de Ipanema', 'place'],
    ['75001 Paris', 'Paris', 'region'],
    ['10115 Berlin', 'Berlin', 'region'],
    ['New York 10001', 'New York', 'region'],
  ] as const)('is found, not marked, for %s', (query, name, kind) => {
    const [result] = rankPlaces(
      query,
      [place({ name, street: '', city: '', district: '', kind })],
      RIO,
    );
    expect(result.approximate).toBe(false);
  });

  it.each([
    ['1010 Wien', 'Wien', 'AT'],
    ['8001 Zürich', 'Zürich', 'CH'],
    ['Sydney 2000', 'Sydney', 'AU'],
  ])('takes %s for a postcode by its country', (query, name, countryCode) => {
    const [result] = rankPlaces(
      query,
      [
        place({
          name,
          street: '',
          city: '',
          district: '',
          countryCode,
          kind: 'region',
        }),
      ],
      RIO,
    );
    expect(result.approximate).toBe(false);
  });

  it.each([
    ['Vinohradská 12, Praha 3', 'Praha 3', 'region'],
    ['12 Main Street, Dublin 4', 'Dublin 4', 'region'],
    ['Nguyen Trai 120, District 5', 'District 5', 'region'],
    ['Rua das Flores, 120, Terminal 2', 'Terminal 2', 'place'],
    ['Rua das Flores, 120, Terminal 2', 'Terminal 2 Galeão', 'place'],
  ] as const)('keeps %s marked at %s', (query, name, kind) => {
    const [result] = rankPlaces(
      query,
      [place({ name, street: '', kind })],
      RIO,
    );
    expect(result.approximate).toBe(true);
  });

  it.each(['Praha 3', 'Dublin 4'])('takes %s alone as found', (name) => {
    const [result] = rankPlaces(
      name,
      [place({ name, street: '', kind: 'region' })],
      RIO,
    );
    expect(result.approximate).toBe(false);
  });

  it.each([
    ['Copacabana 370', 'Copacabana', 'region'],
    ['Rua das Laranjeiras, 370', 'Cantina 370', 'place'],
    ['Rua das Flores, 12345', 'Flores', 'region'],
  ] as const)('stays marked for %s', (query, name, kind) => {
    const [result] = rankPlaces(
      query,
      [place({ name, street: '', kind })],
      RIO,
    );
    expect(result.approximate).toBe(true);
  });

  it.each([
    ['six digits', 'Ridge Road, 123456', ['123456']],
    ['a postcode before its city', 'MG Road, 560001 Bangalore', []],
    ['a postcode before its town', 'Orchard Road, 238801 Singapore', []],
    ['six digits beside the street', '123456 Ridge Road', ['123456']],
    ['a second letter', 'Rua das Laranjeiras, 12bis', ['12bis']],
    ['a spaced suffix', 'Rua das Laranjeiras, 12 ter', ['12ter']],
    ['a letter and a digit', 'Rua das Laranjeiras, 100-A1', ['100a1']],
    ['a postcode after its city', 'MG Road, Bangalore 560001', []],
    ['a postcode alone at the end', 'MG Road, Bangalore, 560001', []],
    ['a postcode with a leading zero', 'Anson Road, 079903', []],
    ['a long number in a road name', 'Rodovia 123456', []],
    ['an ordinal', '5th Avenue', []],
  ])('reads %s', (_, query, numbers) => {
    expect(houseNumbers(query)).toEqual(numbers);
  });

  it('matches a suffix however the place writes it', () => {
    for (const number of ['12bis', '12 bis', '12-BIS'])
      expect(
        rankPlaces('Rua das Laranjeiras, 12 bis', [
          at('Rua das Laranjeiras', number),
        ])[0].approximate,
        number,
      ).toBe(false);
  });
});

describe('places alike in name and area', () => {
  const shop = (number: string, lat: number) =>
    place({
      name: 'Padaria Aurora',
      number,
      coord: [lat, RIO[1]],
    });
  const count = (...found: FoundPlace[]) =>
    rankPlaces('Padaria Aurora', found, RIO).length;

  it('are each listed where they are apart', () => {
    expect(count(shop('10', -22.95), shop('900', -22.94))).toBe(2);
    expect(count(shop('', -22.95), shop('', -22.94))).toBe(2);
    expect(count(shop('10', -22.95), shop('12', -22.9501))).toBe(2);
  });

  it('are each listed with a number of another street close by', () => {
    const one = shop('10', -22.95);
    const other = { ...shop('5', -22.9507), street: 'Rua Nova' };
    expect(count(one, other)).toBe(2);
    expect(count(one, { ...other, number: '10' })).toBe(2);
  });

  it('are one where they are the same', () => {
    expect(count(shop('10', -22.95), shop('10', -22.9501))).toBe(1);
    expect(count(shop('10', -22.95), shop('10', -22.94))).toBe(1);
    expect(count(shop('', -22.95), shop('', -22.9501))).toBe(1);
    expect(count(shop('10', -22.95), shop('', -22.9501))).toBe(1);
  });
});

describe('another region', () => {
  const far = at('Rua das Laranjeiras', '134', inSaoPaulo);
  const here = at('Rua das Laranjeiras', '134');
  const first = (query: string) =>
    rankPlaces(query, [here, far], RIO, true)[0].detail;

  it('comes before the map though the area typed is not found', () => {
    expect(first('Rua das Laranjeiras, 134, Bahia')).toContain('São Paulo');
  });

  it('keeps the order of the service, not the map, among the far', () => {
    const lisbon = at('Rua das Laranjeiras', '134', {
      coord: [38.71, -9.14],
      district: 'Baixa',
      city: 'Lisboa',
      state: 'Lisboa',
      country: 'Portugal',
      countryCode: 'PT',
    });
    const [result] = rankPlaces(
      'Rua das Laranjeiras, 134',
      [lisbon, far],
      RIO,
      true,
    );
    expect(result.detail).toContain('Lisboa');
  });
});

describe('near the device', () => {
  const inBoth = [
    at('Rua das Laranjeiras', '134'),
    at('Rua das Laranjeiras', '134', inSaoPaulo),
  ];
  const order = (center: Coord, device: Coord | null) =>
    rankPlaces('Rua das Laranjeiras, 134', inBoth, center, false, device).map(
      ({ detail, near, nearDevice }) => [
        /São Paulo/.test(detail!) ? 'São Paulo' : 'Rio',
        near,
        nearDevice ?? false,
      ],
    );
  const LISBON: Coord = [38.71, -9.14];

  it('goes first with the map elsewhere', () => {
    expect(order(LISBON, SAO_PAULO)).toEqual([
      ['São Paulo', true, true],
      ['Rio', false, false],
    ]);
    expect(order(LISBON, null)).toEqual([
      ['Rio', false, false],
      ['São Paulo', false, false],
    ]);
  });

  it('leaves what is near the map as near', () => {
    expect(order(RIO, SAO_PAULO).map(([, near]) => near)).toEqual([true, true]);
  });

  it('says so in the heading, only where the map is not near', () => {
    const heading = (center: Coord, device: Coord) =>
      placeHeadings(
        rankPlaces('Rua das Laranjeiras, 134', inBoth, center, false, device),
      ).get(0);
    expect(heading(LISBON, SAO_PAULO)).toBe('Results near you or the map');
    expect(heading(RIO, RIO)).toBe('Results near the map');
  });
});

describe('a far street whose name only goes on', () => {
  const found = [
    road('Rua das Laranjeiras'),
    at('Rua das Laranjeiras Bravas', '134', inSaoPaulo),
  ];

  it('is left out with the street itself near', () => {
    expect(titles('Rua das Laranjeiras, 134', found)).toHaveLength(1);
  });

  it.each([
    ['in another region', 'Rua das Laranjeiras, 134', found, true],
    ['in its city', 'Rua das Laranjeiras, 134, São Paulo', found, false],
    ['with no street near', 'Rua das Laranjeiras, 134', [found[1]], false],
    [
      'near too',
      'Rua das Laranjeiras, 134',
      [found[0], { ...found[1], coord: RIO }],
      false,
    ],
  ])('is kept %s', (_, query, places, elsewhere) => {
    expect(titles(query, places, elsewhere).join()).toContain('Bravas');
  });
});

it('heads the places by what holds for all below', () => {
  const headings = (...near: boolean[]) => [
    ...placeHeadings(
      near.map((n) => ({ display_name: '', lat: '', lon: '', near: n })),
    ),
  ];
  expect(headings(true, true)).toEqual([[0, 'Results near the map']]);
  expect(headings(false)).toEqual([[0, 'Results']]);
  expect(headings(true, false)).toEqual([
    [0, 'Results near the map'],
    [1, 'Other regions'],
  ]);
  expect(headings(true, false, true)).toEqual([[0, 'Results']]);
});

describe('how short a search may be', () => {
  it.each([
    ['three characters of any kind', 'Lis'],
    ['two Han characters', '北京'],
    ['two traditional ones', '東京'],
    ['two whole Hangul syllables', '서울'],
    ['the first and last syllable there are', '가힣'],
    ['two astral Han characters, longer than two as before', '𠮷𠮷'],
    // Three jamo are three characters, as they were.
    ['a decomposed syllable', '한'.normalize('NFD')],
    ['two decomposed syllables', '서울'.normalize('NFD')],
  ])('takes %s', (_, text) => {
    expect(longEnough(text)).toBe(true);
  });
  it.each([
    ['nothing', ''],
    ['one Han character', '京'],
    ['one astral Han character, two code units', '𠮷'],
    ['two jamo', 'ㅅㅇ'],
    ['one syllable decomposed into two jamo', '서'.normalize('NFD')],
    ['a syllable and a jamo', '서ㅇ'],
    ['a Han character and a syllable', '京서'],
    ['a Han and a Latin letter', '京A'],
    ['a digit and a Han character', '1京'],
    ['two hiragana', 'とう'],
    ['two katakana', 'トウ'],
    ['a kana and a Han character', 'お台'],
    ['two Latin letters', 'Li'],
    ['two Cyrillic letters', 'Уф'],
    ['two Thai letters', 'ตา'],
    ['two digits', '12'],
  ])('refuses %s', (_, text) => {
    expect(longEnough(text)).toBe(false);
  });
  it('holds back only two Han characters while they are composed', () => {
    expect(shortHan('東京')).toBe(true);
    for (const text of ['서울', '京', '東京都', 'とう', 'Li'])
      expect(shortHan(text)).toBe(false);
  });
});

it.each([
  ['北京', '北京市', '中国'],
  ['서울', '서울특별시', '대한민국'],
  ['東京', '東京都', '日本'],
])(
  'lists every answer for %s, a city first among them',
  (query, name, country) => {
    const city = place({
      name,
      street: '',
      district: '',
      city: '',
      state: '',
      country,
      countryCode: '',
      kind: 'region',
      coord: [39.9, 116.4],
    });
    const others = [`${query}路`, `${query}駅`].map((other, i) => ({
      ...city,
      name: other,
      city: name,
      kind: i ? ('place' as const) : ('street' as const),
    }));
    // As Photon answers and Nominatim does, far from the map, the city first.
    expect(
      rankPlaces(query, [city, ...others], RIO).map((r) => r.title),
    ).toEqual([name, `${query}路`, `${query}駅`]);
    // A street first: none is dropped, and the service's order stays.
    expect(
      rankPlaces(query, [...others, city], RIO).map((r) => r.title),
    ).toEqual([`${query}路`, `${query}駅`, name]);
  },
);
