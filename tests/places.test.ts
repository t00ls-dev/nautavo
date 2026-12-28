import { describe, expect, it } from 'vitest';
import {
  coordinatesMeant,
  type FoundPlace,
  houseNumbers,
  placeHeadings,
  rankPlaces,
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
  const at = (street: string, number = '', over: Partial<FoundPlace> = {}) =>
    place({ street, number, ...over });
  const road = (name: string, over: Partial<FoundPlace> = {}) =>
    street({ name, ...over });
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
  const listed = (query: string, found: FoundPlace[]) =>
    rankPlaces(query, found, RIO).map(
      ({ title, detail, approximate }) =>
        `${approximate ? '~ ' : ''}${title}${/Lisboa|São Paulo/.exec(detail ?? '')?.[0].replace(/^/, ' in ') ?? ''}`,
    );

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

  it('an area that none is in leaves the order of the service', () => {
    const london = at('Baker Street', '221', {
      coord: [51.52, -0.16],
      city: 'London',
      state: 'England',
      country: 'United Kingdom',
      countryCode: 'GB',
    });
    const found = [london, at('Baker Street', '221')];
    expect(
      rankPlaces('Baker Street 221, Londres', found, RIO)[0].detail,
    ).toContain('London');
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
        'Rua Brasil, 500',
      ]);
  });

  it('another street with the number is never the address', () => {
    for (const query of ['Rua das Acácias, 134', '134 Rua das Acácias'])
      expect(
        listed(query, [
          at('Rua Seis', '134', { district: 'Parque das Acácias' }),
        ]),
        query,
      ).toEqual(['~ Rua Seis, 134']);
    // Part of the name is enough.
    expect(listed('Rua Miguel 134', [at('Rua Miguel Lemos', '134')])).toEqual([
      'Rua Miguel Lemos, 134',
    ]);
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
