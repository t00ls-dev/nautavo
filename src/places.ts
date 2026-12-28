import { type Coord, meters } from './core';

/** A place as the search shows it, whichever service found it. */
export interface SearchResult {
  /** The whole name, the parts in the order they are read: street, number. */
  display_name: string;
  lat: string;
  lon: string;
  /** Its name in a list, and the line under it, as `rankPlaces` writes them. */
  title?: string;
  detail?: string;
  /** The number asked for was not found: a street, or another number of it. */
  approximate?: boolean;
  /** Near the middle of the map. */
  near?: boolean;
}

/** What a service says of a place it found, before it is ranked. */
export interface FoundPlace {
  coord: Coord;
  /** Its own name, as a shop or a street has; none for a plain address. */
  name: string;
  /** The street it is in and its number there. */
  street: string;
  number: string;
  district: string;
  city: string;
  state: string;
  country: string;
  countryCode: string;
  /** Whether it is a street itself, a city or anything larger, or a place. */
  kind: 'street' | 'region' | 'place';
}

/** The most places shown for one search. */
const SHOWN = 5;
/** A place within this of the middle of the map is near it (meters). */
const NEAR = 100_000;

/** Lower case and without accents, as searches are compared. */
const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
const wordsOf = (text: string): string[] =>
  fold(text).match(/[\p{L}\p{N}]+/gu) ?? [];
const list = (words: string) => new Set(words.split(' '));

/** What a number follows when it is a name or a unit, not a house's. */
const NUMBERED = list(
  'rua r avenida av travessa estrada rodovia br sp rj km quadra qd lote lt ' +
    'apartamento apto apt ap bloco bl sala sl loja andar unit suite floor ' +
    'route highway interstate calle carrera',
);
/** What a street's name is known without. */
const GENERIC = list(
  'rua r avenida av ave avenue street st road rd lane drive boulevard blvd ' +
    'travessa tv praca largo estrada rodovia alameda calle plaza via ' +
    'the of and de da do das dos del la las los e y ' +
    'nossa senhora doutor dr general gal presidente pres professor prof ' +
    'coronel cel marechal mal north south east west northwest northeast ' +
    'southwest southeast',
);

/**
 * The house numbers `query` may ask for, wherever they are written: "Rua X,
 * 370", "370 Rua X", "370, Rua X". A number that belongs to a name (Rua 7,
 * Rua 25 de Março, 5th Avenue), a postcode or a unit is none.
 */
export function houseNumbers(query: string): string[] {
  const text = fold(query)
    // Postcodes of Brazil and Portugal, and n. or no. before a number.
    .replace(/\b\d{5}-?\d{3}\b|\b\d{4}-\d{3}\b/g, ' ')
    .replace(/(^|[\s,])n(?:o|ro|um)?[.º°]?\s*(?=\d)/g, '$1');
  if (!/\p{L}{3}/u.test(text)) return [];
  const parts = text.match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*[ºª°]?|,/gu) ?? [];
  return parts.filter(
    (part, i) =>
      /^\d{1,5}[a-z]?(-\d{1,5}[a-z]?)?$/.test(part) &&
      !NUMBERED.has(parts[i - 1]) &&
      parts[i + 1] !== 'de',
  );
}

/** Text meant as coordinates, though it may be none: no word in it. */
export const coordinatesMeant = (text: string): boolean =>
  /^[\s(+-]*\d/.test(text) && /[,;]/.test(text) && !/\p{L}{2}/u.test(text);

/** Whether a place's number (which may be a list or a range) is `asked`. */
function sameNumber(own: string, asked: string): boolean {
  return fold(own)
    .split(/[;,/]/)
    .map((part) => part.trim())
    .some((part) => {
      if (part === asked) return true;
      const [, from, to] = /^(\d+)\s*-\s*(\d+)$/.exec(part) ?? [];
      return (
        /^\d+$/.test(asked) &&
        Number(asked) >= Number(from) &&
        Number(asked) <= Number(to)
      );
    });
}

/** Whether two words differ by at most one letter. */
function oneApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const skip = (word: string, by: number) => word.slice(i + by);
  return (
    skip(a, 1) === skip(b, 1) ||
    skip(a, 1) === skip(b, 0) ||
    skip(a, 0) === skip(b, 1)
  );
}
/** Whether `asked` writes `word`: whole, shortened or with one letter off. */
const writes = (asked: string, word: string) =>
  asked === word ||
  (asked.length >= 3 && word.startsWith(asked)) ||
  (word.length >= 5 && oneApart(asked, word));

/** Whether the search names `name`, whose words that say little may lack. */
function names(asked: string[], name: string): boolean {
  const all = wordsOf(name);
  const own = all.filter((word) => !GENERIC.has(word));
  const needed = own.length ? own : all;
  return (
    needed.length > 0 &&
    needed.every((word) => asked.some((typed) => writes(typed, word)))
  );
}

/** The states of Brazil, whose addresses are written with their letters. */
const STATES = new Map(
  (
    'Acre:AC,Alagoas:AL,Amapá:AP,Amazonas:AM,Bahia:BA,Ceará:CE,' +
    'Distrito Federal:DF,Federal District:DF,Espírito Santo:ES,Goiás:GO,' +
    'Maranhão:MA,Mato Grosso:MT,Mato Grosso do Sul:MS,Minas Gerais:MG,' +
    'Pará:PA,Paraíba:PB,Paraná:PR,Pernambuco:PE,Piauí:PI,' +
    'Rio de Janeiro:RJ,Rio Grande do Norte:RN,Rio Grande do Sul:RS,' +
    'Rondônia:RO,Roraima:RR,Santa Catarina:SC,São Paulo:SP,Sergipe:SE,' +
    'Tocantins:TO'
  )
    .split(',')
    .map((state) => state.split(':') as [string, string]),
);

/** Texts that say something, each once. */
const distinct = (texts: string[]) => [...new Set(texts.filter(Boolean))];

/** The city as an address writes it: Rio de Janeiro, RJ. */
function cityLine({ city, state, countryCode }: FoundPlace): string {
  const short =
    countryCode.toLowerCase() === 'br' ? STATES.get(state) : undefined;
  return city && short
    ? `${city}, ${short}`
    : distinct([city, state]).join(', ');
}

/**
 * The places a service found for `query`, as they are listed: those with the
 * number asked for first, then its street; in each, what is in a city the
 * search names, then what is near the map, then the rest in the service's
 * order. With the address itself near, all that is near comes first. A search for a city, or `elsewhere`, is not drawn to the map. The
 * same place found more than once (the parts of a street) is listed once.
 */
export function rankPlaces(
  query: string,
  found: FoundPlace[],
  center?: Coord,
  elsewhere = false,
): SearchResult[] {
  const numbers = houseNumbers(query);
  const asked = wordsOf(query).filter((word) => !numbers.includes(word));
  const searchesRegion = !numbers.length && found[0]?.kind === 'region';

  const places = found.map((place, order) => {
    const { coord, name, street, number, district, city, country } = place;
    const isStreet = place.kind === 'street';
    const road = isStreet ? name : street;
    const inStreet = names(asked, road);
    const hasNumber = numbers.some((n) => sameNumber(number, n));
    const nameHasNumber = numbers.some((n) => wordsOf(name).includes(n));
    // A place known by its number (Terminal 2), unless its address has another.
    const complete =
      (hasNumber && inStreet) ||
      (nameHasNumber && !number && !isStreet && names(asked, name));
    const approximate =
      numbers.length > 0 &&
      !complete &&
      !hasNumber &&
      (inStreet || isStreet || (!name && number !== ''));
    const address = distinct([street, street && number]).join(', ');
    // An address asked for is listed as one, with the shop there below it.
    const byAddress =
      !name ||
      (numbers.length > 0 &&
        inStreet &&
        address !== '' &&
        (nameHasNumber || !names(asked, name)));
    const title = byAddress ? address || district || city || country : name;
    const away = center ? meters(center, coord) : 0;
    const near = center !== undefined && away <= NEAR;
    const cityWords = wordsOf(city);
    const named =
      cityWords.length > 0 &&
      cityWords.every((word) => asked.includes(word)) &&
      !cityWords.every((word) => wordsOf(road).includes(word));
    const area = distinct([
      district === city ? '' : district,
      cityLine(place),
      near && city ? '' : country,
    ]).filter((part) => part !== title);
    const note = byAddress ? (nameHasNumber ? '' : name) : address;
    return {
      order,
      away,
      plain: !name || isStreet,
      tier: complete ? 0 : inStreet && numbers.length ? 1 : 2,
      group: named ? 0 : near === elsewhere ? 2 : 1,
      key: fold([title, ...area].join('|')),
      result: {
        display_name: distinct([
          title,
          byAddress ? '' : address,
          district,
          city,
          place.state,
          country,
        ]).join(', '),
        lat: String(coord[0]),
        lon: String(coord[1]),
        title,
        detail: distinct([note === title ? '' : note, ...area]).join(' · '),
        approximate,
        near,
      } satisfies SearchResult,
    };
  });

  if (!searchesRegion)
    places.sort(
      (a, b) =>
        a.tier - b.tier ||
        a.group - b.group ||
        (numbers.length
          ? Number(b.plain) - Number(a.plain) || a.away - b.away
          : 0) ||
        a.order - b.order,
    );
  // Another street of the same number is not what was asked for.
  const best = places.some(({ tier }) => tier < 2)
    ? places.filter(({ tier }) => tier < 2)
    : places;
  const seen = new Set<string>();
  const once = best.filter(
    ({ key, result }) =>
      result.title !== '' && !seen.has(key) && Boolean(seen.add(key)),
  );
  const shown = once.slice(0, SHOWN);
  // What the service holds likeliest stays, however much there is near.
  const likeliest = once.reduce<(typeof once)[number] | undefined>(
    (first, place) => (first && first.order < place.order ? first : place),
    undefined,
  );
  if (likeliest && !shown.includes(likeliest)) shown[SHOWN - 1] = likeliest;
  // The very address near: what else is near stays with it, the rest after.
  if (numbers.length && shown[0]?.tier === 0 && shown[0].group === 1)
    shown.sort((a, b) => a.group - b.group);
  return shown.map(({ result }) => result);
}

/** The headings of a list of places, by the place each comes before. */
export function placeHeadings(results: SearchResult[]): Map<number, string> {
  const near = results.map((result) => result.near === true);
  const firstFar = near.indexOf(false);
  if (firstFar < 0) return new Map([[0, 'Results near the map']]);
  // Near, far and near again: no heading would hold for what follows it.
  if (firstFar === 0 || near.indexOf(true, firstFar) >= 0)
    return new Map([[0, 'Results']]);
  return new Map([
    [0, 'Results near the map'],
    [firstFar, 'Other regions'],
  ]);
}
