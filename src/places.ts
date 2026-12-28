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
/** Fifth Avenue is 5th Avenue. */
const ORDINALS = new Map(
  (
    'first:1st second:2nd third:3rd fourth:4th fifth:5th sixth:6th ' +
    'seventh:7th eighth:8th ninth:9th tenth:10th'
  )
    .split(' ')
    .map((ordinal) => ordinal.split(':') as [string, string]),
);
const wordsOf = (text: string): string[] =>
  (fold(text).match(/[\p{L}\p{N}]+/gu) ?? []).map(
    (word) => ORDINALS.get(word) ?? word,
  );
const list = (words: string) => new Set(words.split(' '));

/** What a number follows when it is a name, a road's or a block's. */
const NUMBERED = list(
  'rua r avenida av alameda travessa beco viela praca largo via estrada ' +
    'rodovia br sp rj km us route highway interstate calle carrera setor ' +
    'conjunto conj quadra qd lote lt sqn sqs shin shis cln cls qi ql',
);
/** What comes after the house number, most with a number of its own. */
const UNIT = list(
  'apartamento apto apt ap bloco bl torre sala sl loja lj andar piso box ' +
    'fundos frente sobrado unit suite floor flat room',
);
/** Those whose number comes before: 4 andar. */
const FLOOR = list('andar piso floor');
/** As a unit, or the house number itself when the text has no other. */
const HOUSE = list('casa cs');
/** What a street's name is known without. */
const GENERIC = list(
  'rua r avenida av ave avenue street st road rd lane drive boulevard blvd ' +
    'travessa trav tv praca pca largo estrada est rodovia rod alameda calle ' +
    'plaza via ' +
    'the of and de da do das dos del la las los e y ' +
    'nossa senhora sra doutor dr general gal presidente pres professor prof ' +
    'coronel cel marechal mal north south east west northwest northeast ' +
    'southwest southeast',
);
/** What starts a street's name, and what ends one. */
const STARTS = list(
  'rua r avenida av alameda al travessa trav praca pca largo estrada ' +
    'rodovia rod beco viela calle via rue',
);
const SHORT = new Map(
  'r:rua av:avenida al:alameda trav:travessa pca:praca rod:rodovia'
    .split(' ')
    .map((kind) => kind.split(':') as [string, string]),
);
/** Rua, Avenida or another, whole, that `words` start with, if any. */
const kindOf = ([first = '']: string[]) =>
  STARTS.has(first) ? (SHORT.get(first) ?? first) : '';
const ENDS = list('street st avenue ave road rd lane drive boulevard blvd');

/** A search read as an address, by the order and the commas of its text. */
interface Asked {
  /**
   * The house numbers it may ask for, as they come. A street whose own name
   * has the first (Rua Projetada 5, 20) leaves the next one to ask for.
   */
  numbers: string[];
  /** The words that may be the street: one part of the text, when it is told. */
  streets: string[][];
  /** The words of what is neither: a district, a city, a state, a country. */
  rest: string[];
  /** Every word, the numbers with them. */
  words: string[];
}

/** One word of the text, or a number, with its letter: 100, 100a, 370-374. */
const NUMBER = /^\d{1,5}[a-z]?(-\d{1,5}[a-z]?)?$/;

function readAddress(query: string): Asked {
  const text = fold(query)
    // Postcodes of Brazil and Portugal, and n. or no. before a number.
    .replace(/\b\d{5}-?\d{3}\b|\b\d{4}-\d{3}\b/g, ' ')
    .replace(/(^|[\s,])n(?:o|ro|um)?[.º°]?\s*(?=\d)/g, '$1')
    // 1.500 and 100-A, or 100 A where a part ends.
    .replace(/\b(\d{1,3})\.(\d{3})\b/g, '$1$2')
    .replace(/\b(\d{1,5})-([a-z])\b/g, '$1$2')
    .replace(/\b(\d{1,5}) ([a-z])(?=\s*(?:[,;/]|\s-\s|$))/g, '$1$2');
  const parts = text
    .split(/[,;/]|\s[-–]\s/)
    .map((part) => part.match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*[ºª°]?/gu) ?? [])
    .filter((part) => part.length > 0);
  const named = parts.some((part) =>
    part.some((word) => /\p{L}{3}/u.test(word) || GENERIC.has(word)),
  );
  const at: { part: number; i: number; number: string }[] = [];
  const houses: typeof at = [];
  parts.forEach((part, p) =>
    part.forEach((number, i) => {
      const [before, after] = [part[i - 1], part[i + 1]];
      if (
        !named ||
        !NUMBER.test(number) ||
        NUMBERED.has(before) ||
        UNIT.has(before) ||
        FLOOR.has(after) ||
        after === 'de' ||
        // A postcode before its city, as in much of Europe.
        (p > 0 && i === 0 && /^\d{5}$/.test(number) && after !== undefined)
      )
        return;
      (HOUSE.has(before) ? houses : at).push({ part: p, i, number });
    }),
  );
  const found = at.length ? at : houses;
  const numbers = found.map(({ number }) => number);

  /** The words of a part: no unit, nor its number. */
  const plain = (part: string[]) =>
    part
      .filter(
        (word, i) =>
          !UNIT.has(word) &&
          !HOUSE.has(word) &&
          !(
            /^\d/.test(word) &&
            (UNIT.has(part[i - 1]) || FLOOR.has(part[i + 1]))
          ),
      )
      .flatMap(wordsOf);
  const said = (words: string[]) => words.some((word) => !/^\d/.test(word));
  const start = (part: string[]) => part.findIndex((word) => STARTS.has(word));
  const typed = (part: string[]) =>
    start(part) >= 0 || part.some((word) => ENDS.has(word));

  // Where the first number is, up to the last one there (17. Juni 135).
  const home = found[0]?.part ?? -1;
  const last = found.filter(({ part }) => part === home).at(-1)?.i ?? -1;
  const pieces = parts.flatMap((part, p) =>
    p === home && said(plain(part.slice(0, last)))
      ? [part.slice(0, last + 1), part.slice(last + 1)]
      : [part],
  );
  const read = pieces.map(plain);
  const near = [home, home - 1, home + 1, ...pieces.keys()].filter(
    (p) => p >= 0 && read[p] !== undefined && said(read[p]),
  );
  const own = home >= 0 && said(plain(parts[home].slice(0, last)));
  const sure = own ? home : near.find((p) => typed(pieces[p]));
  // With no word that tells a street, the part before the number, or its own.
  const maybe =
    sure !== undefined
      ? [sure]
      : home >= 0
        ? [...new Set([home - 1, home, home + 1])].filter((p) =>
            near.includes(p),
          )
        : near.slice(0, 1);
  const rest = read.filter((_, p) => !maybe.includes(p)).flat();
  const streets = maybe.map((p) => {
    // What comes before Rua is no part of its name.
    const from = Math.max(0, start(pieces[p]));
    rest.push(...plain(pieces[p].slice(0, from)).filter((w) => !/^\d/.test(w)));
    return plain(pieces[p].slice(from));
  });
  return { numbers, streets, rest, words: parts.flat().flatMap(wordsOf) };
}

/**
 * The house numbers `query` may ask for, wherever they are written: "Rua X,
 * 370", "370 Rua X", "370, Rua X". A number that belongs to a name (Rua 7,
 * Rua 25 de Março, 5th Avenue, SQN 205), a postcode or a unit is none.
 */
export const houseNumbers = (query: string): string[] =>
  readAddress(query).numbers;

/** Text meant as coordinates, though it may be none: no word in it. */
export const coordinatesMeant = (text: string): boolean =>
  /^[\s(+-]*\d/.test(text) && /[,;]/.test(text) && !/\p{L}{2}/u.test(text);

/** Whether a place's number (which may be a list or a range) is `asked`. */
function sameNumber(own: string, asked: string): boolean {
  return fold(own)
    .split(/[;,/]/)
    .map((part) => part.trim().replace(/^(\d+)[\s-]+(?=[a-z]$)/, '$1'))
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
  (!/\d/.test(asked + word) &&
    ((asked.length >= 3 && word.startsWith(asked)) ||
      (word.length >= 5 && oneApart(asked, word))));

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

/** The words of `words` that tell one name from another. */
const telling = (words: string[]) =>
  words.filter((word) => word.length > 2 && !GENERIC.has(word));

/**
 * Whether `road` is the street the search names. One that only shares its
 * words with the district or city typed (Avenida Nossa Senhora de Copacabana,
 * for Rua Barata Ribeiro, Copacabana) is not: `area` holds the words of the
 * place's own.
 */
function isStreetAsked(
  { streets, numbers }: Asked,
  road: string,
  area: string[],
): boolean {
  const own = wordsOf(road);
  const inRoad = (word: string) => own.some((name) => writes(word, name));
  const known = (word: string) =>
    inRoad(word) || area.some((name) => writes(word, name));
  return streets.some((street, i) => {
    const words = telling(street.filter((word) => !numbers.includes(word)));
    const whole = words.length > 0 && words.every(inRoad);
    if (!whole && !names(street, road)) return false;
    // With more than one part that may be the street, all fit this place.
    if (!streets.every((other, j) => j === i || telling(other).every(known)))
      return false;
    if (words.every(known)) return true;
    // Something typed is of neither: the name starts with what comes first,
    // and is not the place's district alone.
    return (
      inRoad(words[0]) &&
      !words
        .filter(inRoad)
        .every((word) => area.some((name) => writes(word, name)))
    );
  });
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

/** What a country is called in the languages of the interface. */
const countryNames = new Map<string, string[]>();
function countryCalled({ country, countryCode }: FoundPlace): string[] {
  const code = countryCode.toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return [country];
  let names = countryNames.get(code);
  if (!names) {
    names = ['en', 'pt'].map(
      (language) =>
        new Intl.DisplayNames([language], { type: 'region' }).of(code) ?? '',
    );
    countryNames.set(code, names);
  }
  return [country, ...names];
}

/** Texts that say something, each once. */
const distinct = (texts: string[]) => [...new Set(texts.filter(Boolean))];

const stateLetters = ({
  state,
  countryCode,
}: Pick<FoundPlace, 'state' | 'countryCode'>) =>
  countryCode.toLowerCase() === 'br' ? STATES.get(state) : undefined;
/** The city as an address writes it: Rio de Janeiro, RJ. */
function cityLine({ city, state, countryCode }: FoundPlace): string {
  const short = stateLetters({ state, countryCode });
  return city && short
    ? `${city}, ${short}`
    : distinct([city, state]).join(', ');
}

/**
 * The places a service found for `query`, as they are listed: those with the
 * number asked for first, then its street; in each, what is in a city, state
 * or country the search names, then what is near the map, then the rest in the
 * service's order. With the address itself near, all that is near comes first.
 * A search for a city, or `elsewhere`, is not drawn to the map, nor is one that
 * names an area none of the places is in. The same place found more than once
 * (the parts of a street) is listed once.
 */
export function rankPlaces(
  query: string,
  found: FoundPlace[],
  center?: Coord,
  elsewhere = false,
): SearchResult[] {
  const asked = readAddress(query);
  const { numbers, words } = asked;
  const searchesRegion = !numbers.length && found[0]?.kind === 'region';
  // SP is a state and Sé is not, though both are compared without accents.
  const letters = new Set(query.toLowerCase().match(/[\p{L}\p{N}]+/gu));

  const places = found.map((place, order) => {
    const { coord, name, street, number, district, city, country } = place;
    const isStreet = place.kind === 'street';
    const road = isStreet ? name : street;
    const roadWords = wordsOf(road);
    const countries = countryCalled(place);
    const areaWords = [district, city, place.state, ...countries].flatMap(
      wordsOf,
    );
    const inStreet = isStreetAsked(asked, road, areaWords);
    // Rua Brasil for Avenida Brasil: people mix them up, so it is only later.
    const typedKind = kindOf(asked.streets[0] ?? []);
    const ownKind = kindOf(roadWords);
    const otherKind =
      typedKind !== '' && ownKind !== '' && typedKind !== ownKind;
    // The first number that is not of the street's own name.
    const ofRoad = [...roadWords];
    const wanted = numbers.find((n) => {
      const i = ofRoad.indexOf(n);
      if (i >= 0) ofRoad.splice(i, 1);
      return i < 0;
    });
    const hasNumber = wanted !== undefined && sameNumber(number, wanted);
    const nameHasNumber = numbers.some((n) => wordsOf(name).includes(n));
    // A place known by its number (Terminal 2), unless its address has another.
    const known =
      nameHasNumber &&
      !isStreet &&
      (!number || !inStreet) &&
      names(words, name);
    const complete =
      known || (inStreet && (hasNumber || (wanted === undefined && !number)));
    const approximate =
      numbers.length > 0 &&
      !complete &&
      !(inStreet && wanted === undefined) &&
      (inStreet || isStreet || hasNumber || (!name && number !== ''));
    const address = distinct([street, street && number]).join(', ');
    // An address asked for is listed as one, with the shop there below it.
    const byAddress =
      !name ||
      (numbers.length > 0 &&
        inStreet &&
        address !== '' &&
        (nameHasNumber || !names(words, name)));
    const title = byAddress ? address || district || city || country : name;
    const away = center ? meters(center, coord) : 0;
    const near = center !== undefined && away <= NEAR;
    // What the text says of where it is: all but the street and its number.
    const where = [
      ...asked.rest,
      ...(inStreet || names(words, name)
        ? asked.streets.flat().filter((word) => !wordsOf(name).includes(word))
        : []),
    ].filter((word) => !roadWords.includes(word));
    const says = (area: string) => {
      const own = wordsOf(area);
      return (
        own.length > 0 &&
        own.every((word) => where.some((typed) => writes(typed, word)))
      );
    };
    const cityWords = wordsOf(city);
    const short = stateLetters(place)?.toLowerCase() ?? '';
    const named = [
      says(city) ||
        (cityWords.length > 0 &&
          cityWords.every((word) => words.includes(word)) &&
          !cityWords.every((word) => roadWords.includes(word))),
      says(place.state) || (where.includes(short) && letters.has(short)),
      countries.some(says),
      says(district),
    ].filter(Boolean).length;
    const own = [...areaWords, ...wordsOf(name), short];
    const elsewhereSaid = telling(where).some(
      (word) => !/^\d/.test(word) && !own.some((said) => writes(word, said)),
    );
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
      tier: !numbers.length ? 2 : complete ? 0 : inStreet ? 1 : 2,
      otherKind,
      named,
      elsewhereSaid,
      group: near === elsewhere ? 2 : 1,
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

  // An area is named that none of them is in, as Londres is London: being near
  // says nothing then.
  const drawn = !places.every(({ elsewhereSaid }) => elsewhereSaid);
  if (!searchesRegion)
    places.sort(
      (a, b) =>
        a.tier - b.tier ||
        Number(a.otherKind) - Number(b.otherKind) ||
        b.named - a.named ||
        (drawn ? a.group - b.group : 0) ||
        (numbers.length ? Number(b.plain) - Number(a.plain) : 0) ||
        (numbers.length && drawn ? a.away - b.away : 0) ||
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
  const [first] = shown;
  if (drawn && first?.tier === 0 && !first.named && first.group === 1)
    shown.sort(
      (a, b) => Number(b.named > 0) - Number(a.named > 0) || a.group - b.group,
    );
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
