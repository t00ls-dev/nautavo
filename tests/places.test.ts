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
