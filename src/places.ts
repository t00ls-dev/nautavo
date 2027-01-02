import { type Coord, meters } from './core';
import { languages } from './languages';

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
  /** Near the middle of the map, or the device. */
  near?: boolean;
  /** Near the device alone. */
  nearDevice?: boolean;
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
/** A place within this of the middle of the map, or of the device where it may
 * be known, is near (meters). */
const NEAR = 100_000;

/** Lower case, without accents and with King's as Kings, to be compared. */
const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/['\u2019](?=s\b)/gi, '')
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

/** Words with the shorter forms each is written in, as whole:short,short. */
const written = (words: string) =>
  words.split(' ').map((entry): [string, string[]] => {
    const [whole, short] = entry.split(':');
    return [whole, short?.split(',') ?? []];
  });
/** What starts a street's name, and what ends one. */
const STARTING = written(
  'rua:r avenida:av alameda:al travessa:tv,trav praca:pca,pc largo:lgo,lg ' +
    'estrada:estr,est rodovia:rod ladeira:lad beco:bc viela calle via rue',
);
const ENDING = written(
  'street:st avenue:ave road:rd lane:ln drive:dr boulevard:blvd court:ct ' +
    'place:pl square:sq terrace:ter circle:cir crescent:cres highway:hwy ' +
    'parkway:pkwy close way plaza straße:str,strasse',
);
/** Not se, which is Sé too. */
const SIDE = written(
  'north:n south:s east:e west:w northwest:nw northeast:ne southwest:sw ' +
    'southeast',
);
/** What a street's name is known without, though it tells two names apart. */
const TITLE = written(
  'nossa:n,nsa senhora:s,sra doutor:dr doutora:dra general:gal,gen ' +
    'presidente:pres professor:prof professora:profa coronel:cel ' +
    'marechal:mal brigadeiro:brig almirante:alm capitao:cap tenente:ten ' +
    'major:maj comandante:cmte,cte visconde:visc,vde viscondessa barao:bar ' +
    'baronesa conde:cde condessa duque:dq duquesa marques:mq,marq marquesa ' +
    'principe princesa',
);
/** Other words of names that are written shorter, or in two ways. */
const NAMED = written(
  'senador:sen governador:gov ministro:min desembargador:des deputado:dep ' +
    'vereador:ver prefeito:pref embaixador:emb comendador:com ' +
    'sargento:sgto,sgt engenheiro:eng arquiteto:arq padre:pe monsenhor:mons ' +
    'senhor:sr dom:d dona:d sao:s santo:s,sto santa:s,sta saint:st vila:vl ' +
    'jardim:jd parque:pq conselheiro:cons vigario:vig republica:rep ' +
    'jornalista:jorn voluntarios:vol antonio:ant benjamin:benj ' +
    'frei:fr francisco:fco luiz:luis ruy:rui anna:ana mello:melo',
);
const everyForm = (words: [string, string[]][]) =>
  new Set(words.flatMap(([whole, short]) => [whole, ...short]));
const STARTS = everyForm(STARTING);
const ENDS = everyForm(ENDING);
const SIDES = everyForm(SIDE);
const TITLES = everyForm(TITLE);
/** Each shorter form with its whole, as dr:doutor and dr:drive. */
const SHORTER = new Set(
  [STARTING, ENDING, SIDE, TITLE, NAMED]
    .flat()
    .flatMap(([whole, forms]) => forms.map((short) => `${short}:${whole}`)),
);
const TRANSLATED = new Map([
  ['street', 'rua'],
  ['calle', 'rua'],
  ['rue', 'rua'],
  ['straße', 'rua'],
  ['avenue', 'avenida'],
  ['road', 'estrada'],
  ['square', 'praca'],
  ['plaza', 'praca'],
  ['highway', 'rodovia'],
]);
/** Each form of a side with its whole. */
const SIDE_OF = new Map(
  SIDE.flatMap(([whole, forms]) =>
    [whole, ...forms].map((form): [string, string] => [form, whole]),
  ),
);
/** Each form of a kind with its whole, the same one in every language. */
const KIND_OF = new Map(
  [...STARTING, ...ENDING].flatMap(([whole, forms]) =>
    [whole, ...forms].map((form): [string, string] => [
      form,
      TRANSLATED.get(whole) ?? whole,
    ]),
  ),
);

/** What a number follows when it is a name, a road's or a block's. */
const NUMBERED = list(
  'rua r avenida av alameda al travessa tv trav beco bc viela praca pca pc ' +
    'largo lgo via estrada estr est rodovia rod br sp rj us route highway ' +
    'hwy interstate calle carrera setor conjunto conj quadra qd lote lt sqn ' +
    'sqs shin shis cln cls qi ql',
);
/** What comes after the house number, most with a number of its own. */
const UNIT = list(
  'apartamento apto apt ap bloco bl torre sala sl loja lj andar piso box ' +
    'fundos frente sobrado unit suite floor flat room km',
);
/** Those whose number comes before: 4 andar. */
const FLOOR = list('andar piso floor');
/** As a unit, or the house number itself when the text has no other. */
const HOUSE = list('casa cs');
/** What ties the words of a name. */
const TIES = list('the of and de da do das dos del la las los e y');
const GENERIC = new Set([...TIES, ...STARTS, ...ENDS, ...SIDES, ...TITLES]);
/** Where a postcode has four digits, as a house number may elsewhere. */
const FOUR_DIGITS = list('at au be bg ch cy dk hu li lu no nz ph si za');

/** A search read as an address, by the order and the commas of its text. */
interface Asked {
  /**
   * The house numbers it may ask for, as they come. A street whose own name
   * has the first (Rua Projetada 5, 20) leaves the next one to ask for.
   */
  numbers: string[];
  /** The words that may be the street: one part of the text, when it is told. */
  streets: string[][];
  /** Whether a word tells a street, as Rua does. */
  told: boolean;
  /** Whether a number after the street's name says that the name is whole. */
  finished: boolean;
  /** The words typed with a period, as Rep. is: short forms. */
  dotted: Set<string>;
  /** The words of what is neither: a district, a city, a state, a country. */
  rest: string[];
  /** Every word, the numbers with them. */
  words: string[];
}

/** What may follow the digits of a number: a, a1, bis, ter. */
const SUFFIX = '(?:[a-z]\\d?|bis|ter|quater)';
/** A number, with its suffix: 100, 100a, 12bis, 370-374, 123456. None starts
 * with a zero and has six digits or more, which a postcode may. */
const NUMBER = new RegExp(
  `^(?!0\\d{5})\\d{1,7}${SUFFIX}?(-\\d{1,7}${SUFFIX}?)?$`,
);
/** 100-A, and 100 A or 12 bis where a part ends, as one word. */
const DASHED = new RegExp(`\\b(\\d{1,7})-(${SUFFIX})\\b`, 'g');
const SPACED = new RegExp(
  `\\b(\\d{1,7}) (${SUFFIX})(?=\\s*(?:[,;/]|\\s-\\s|$))`,
  'g',
);
/** A place's own number with its suffix apart: 12 bis, 100-A. */
const APART = new RegExp(`^(\\d+)[\\s-]+(?=${SUFFIX}$)`);

function readAddress(query: string): Asked {
  const text = fold(query)
    // Postcodes of Brazil and Portugal, and n. or no. before a number.
    .replace(/\b\d{5}-?\d{3}\b|\b\d{4}-\d{3}\b/g, ' ')
    .replace(
      /(^|[\s,])n(?:o|ro|um|umero|umber)?[.º°]?\s*(?=\d)(?!\d+(?:st|nd|rd|th))/g,
      '$1',
    )
    // 1.500, 1,500 at the start alone (elsewhere it may be two numbers) and
    // 100-A, or 100 A where a part ends.
    .replace(/\b(\d{1,3})\.(\d{3})\b/g, '$1$2')
    .replace(/^\s*(\d{1,3}),(\d{3})(?=\s\p{L})/u, '$1$2')
    .replace(DASHED, '$1$2')
    .replace(SPACED, '$1$2');
  const parts = text
    .split(/[,;/]|\s[-–]\s/)
    .map((part) => part.match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*[ºª°]?/gu) ?? [])
    .filter((part) => part.length > 0);
  const named = parts.some((part) =>
    part.some((word) => /\p{L}{3}/u.test(word) || GENERIC.has(word)),
  );
  /** A unit's word, but where it is a street's name: Rua da Torre. */
  const isUnit = (part: string[], i: number) =>
    UNIT.has(part[i]) && !STARTS.has(part[i - 1]) && !TIES.has(part[i - 1]);
  const tellsStreet = (part: string[] = []) =>
    part.some((word) => STARTS.has(word) || ENDS.has(word));
  /** Six digits are a postcode in much of the world, but beside the street. */
  const isPostcode = (p: number, i: number) =>
    /^\d{6,}$/.test(parts[p][i]) &&
    !tellsStreet(parts[p]) &&
    !(i === 0 && tellsStreet(parts[p - 1]));
  const at: { part: number; i: number; number: string }[] = [];
  const houses: typeof at = [];
  parts.forEach((part, p) =>
    part.forEach((number, i) => {
      const [before, after] = [part[i - 1], part[i + 1]];
      if (
        !named ||
        !NUMBER.test(number) ||
        isPostcode(p, i) ||
        NUMBERED.has(before) ||
        isUnit(part, i - 1) ||
        FLOOR.has(after) ||
        after === 'de' ||
        // A postcode before its city, as in much of Europe.
        (p > 0 && i === 0 && /^\d{5,}$/.test(number) && after !== undefined)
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
          !isUnit(part, i) &&
          !(HOUSE.has(word) && !STARTS.has(part[i - 1])) &&
          // apto45, in one word.
          !UNIT.has(/^(\p{L}+)\d+$/u.exec(word)?.[1] ?? '') &&
          !(
            /^\d/.test(word) &&
            (isUnit(part, i - 1) || FLOOR.has(part[i + 1]))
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
    const piece = pieces[p];
    const from = Math.max(0, start(piece));
    // Nor what follows Street, but its side: Park Avenue South.
    // CT is Connecticut after another: Main St Hartford CT.
    const ends = [...piece.keys()].filter(
      (i) =>
        ENDS.has(piece[i]) &&
        piece.slice(0, i).some((word) => !numbers.includes(word)),
    );
    if (ends.length > 1 && piece[ends.at(-1)!] === 'ct') ends.pop();
    const end = start(piece) < 0 ? (ends.at(-1) ?? 0) : 0;
    const to =
      end > 0 ? end + (SIDES.has(piece[end + 1]) ? 2 : 1) : piece.length;
    const around = [...piece.slice(0, from), ...piece.slice(to)];
    rest.push(
      ...plain(around).filter((w) => !/^\d/.test(w) || !numbers.includes(w)),
    );
    return plain(piece.slice(from, to));
  });
  return {
    numbers,
    streets,
    told: sure !== undefined && typed(pieces[sure]),
    finished: home >= 0 && (own || maybe[0] < home),
    dotted: new Set(text.match(/\p{L}{2,}(?=\.)/gu)),
    rest,
    words: parts.flat().flatMap(wordsOf),
  };
}

/**
 * The house numbers `query` may ask for, wherever they are written: "Rua X,
 * 370", "370 Rua X", "370, Rua X". A number that belongs to a name (Rua 7,
 * Rua 25 de Março, 5th Avenue, SQN 205), a postcode or a unit is none.
 */
export const houseNumbers = (query: string): string[] =>
  readAddress(query).numbers;

/** Two Chinese characters, or two whole Korean syllables, by code point. */
const HAN_PAIR = /^\p{Script=Han}{2}$/u;
const HANGUL_PAIR = /^[\uAC00-\uD7A3]{2}$/u;

/** Whether a trimmed text is long enough to be searched: 3 characters, or two
 * Chinese or Korean ones, which name many cities (北京, 서울). */
export const longEnough = (text: string): boolean =>
  text.length >= 3 ||
  [HAN_PAIR, HANGUL_PAIR].some((pair) => pair.test(text.normalize('NFC')));

/** Two Chinese characters, which a composition may still be converting. */
export const shortHan = (text: string): boolean =>
  text.length < 3 && HAN_PAIR.test(text.normalize('NFC'));

/** Text meant as coordinates, though it may be none: no word in it. */
export const coordinatesMeant = (text: string): boolean =>
  /^[\s(+-]*\d/.test(text) && /[,;]/.test(text) && !/\p{L}{2}/u.test(text);

/** Whether a place's number (which may be a list or a range) is `asked`. */
function sameNumber(own: string, asked: string): boolean {
  return fold(own)
    .split(/[;,/]/)
    .map((part) => part.trim().replace(APART, '$1'))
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

/** Whether two words differ by at most one letter, or two that trade places. */
function oneApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const skip = (word: string, by: number) => word.slice(i + by);
  return (
    (a[i] === b[i + 1] && a[i + 1] === b[i] && skip(a, 2) === skip(b, 2)) ||
    skip(a, 1) === skip(b, 1) ||
    skip(a, 1) === skip(b, 0) ||
    skip(a, 0) === skip(b, 1)
  );
}
/** Whether two words are the same one, which either may write shorter. */
const same = (a: string, b: string) =>
  a === b || SHORTER.has(`${a}:${b}`) || SHORTER.has(`${b}:${a}`);
/** Whether `asked` writes `word`: whole, half typed or with one letter off. */
const writes = (asked: string, word: string) =>
  same(asked, word) ||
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

/** Whether `name` has a number asked for beside the same word as the text. */
function hasNumberedName(
  words: string[],
  numbers: string[],
  name: string,
): boolean {
  const own = wordsOf(name);
  return numbers.some((number) =>
    words.some(
      (word, i) =>
        word === number &&
        own.some(
          (other, j) =>
            other === number &&
            ((i > 0 && own[j - 1] === words[i - 1]) ||
              (i === 0 && j === 0 && own[1] === words[1])),
        ),
    ),
  );
}

/** Rua and what ties the words of a name, which every name has. */
const isPlain = (word: string) =>
  TIES.has(word) || STARTS.has(word) || ENDS.has(word);
/** The words of `words` that tell one name from another. */
function telling(words: string[]): string[] {
  const own = words.filter((word) => word.length > 2 && !GENERIC.has(word));
  // Rua Marechal, half typed, and Rua B have no other.
  if (own.length) return own;
  const rest = words.filter((word) => !isPlain(word));
  return rest.some((word) => word.length > 1)
    ? rest.filter((word) => word.length > 1)
    : rest;
}
/** The numbers names are written with, in words or as XV, up to a month's 31. */
const NUMERALS = new Map(
  (
    '1:um,primeiro,primeira 2:dois,segundo,ii 3:tres,iii 4:quatro,iv 5:cinco ' +
    '6:seis,vi 7:sete,vii 8:oito,viii 9:nove,ix 10:dez 11:onze,xi ' +
    '12:doze,xii 13:treze,xiii 14:quatorze,catorze,xiv 15:quinze,xv ' +
    '16:dezesseis,xvi 17:dezessete,xvii 18:dezoito,xviii 19:dezenove,xix ' +
    '20:vinte,xx 30:trinta'
  )
    .split(' ')
    .map((numeral) => numeral.split(':'))
    .flatMap(([n, names]) =>
      names.split(',').map((name): [string, number] => [name, Number(n)]),
    ),
);
/** Rua Vinte e Cinco de Março as Rua 25 de Março, to compare the two. */
function inDigits(words: string[]): string[] {
  const read: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const n = NUMERALS.get(words[i]);
    const more = words[i + 1] === 'e' ? NUMERALS.get(words[i + 2]) : undefined;
    if (n !== undefined && n >= 20 && more !== undefined && more < 10) {
      read.push(String(n + more));
      i += 2;
    } else read.push(n?.toString() ?? words[i].replace(/^(\d+)[ºª°]$/, '$1'));
  }
  return read;
}
/** The middle of a city, which nearly every one has. */
const MIDDLE = list('centro center centre downtown');
/**
 * Whether `asked` writes a word of an area. Half typed it is none yet, for it
 * may be anything (cas, por), and short words are alike by chance (perto, Porto).
 */
const inArea = (asked: string, word: string) =>
  same(asked, word) ||
  (word.length >= 6 && !/\d/.test(asked + word) && oneApart(asked, word));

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

/**
 * A street's name by the place of each word: its kind, its sides and its own
 * words. Without `sided`, a side is a word as any other: S. Clemente is São.
 */
function readName(words: string[], sided = true) {
  const first = words[0] ?? '';
  // Rua and the like come first, and take no side.
  if (STARTS.has(first))
    return {
      first: true,
      kind: KIND_OF.get(first),
      sides: [],
      own: words.slice(1),
    };
  const own = [...words];
  const sides: string[] = [];
  // North Street, though, is a name.
  const side = (at: 0 | -1) => {
    while (sided && own.length > 1 && SIDES.has(own.at(at)!))
      sides.push(SIDE_OF.get(own.splice(at, 1)[0])!);
  };
  side(-1);
  let kind: string | undefined;
  const last = own.at(-1) ?? '';
  if (own.length > 1 && ENDS.has(last)) kind = KIND_OF.get(own.pop()!);
  // Avenue of the Americas, but St. James and Dr. Satamini.
  else if (own.length > 1 && ENDS.has(own[0]) && !/^(st|dr)$/.test(own[0]))
    kind = KIND_OF.get(own.shift()!);
  side(0);
  return { first: false, kind, sides: sides.sort(), own };
}

/** How the name of a street fits the one the search names. */
const FIT = {
  /** The whole name, as typed. */
  whole: 0,
  /** As whole, with a word more, of the place's own area. */
  withArea: 1,
  /** As either, but for a title: (Conde de) Bonfim. It is as good as whole,
   * unless the name is found with none (`rankPlaces`). */
  titled: 2,
  /** Half typed, a word short or cut (Rep. do Chile), or a letter off. */
  alike: 3,
  /** As alike, but the name typed, or a word before its last, is finished and
   * this one goes on: found in its place in the list, and marked. */
  longer: 4,
  /** The same name with another kind or side: Church Street, for Church Road. */
  namesake: 5,
  /** A word typed is not in it: Rua Maria, for Rua Maria Quitéria. */
  other: 6,
};

function fitOf(
  { streets, numbers, finished, dotted }: Asked,
  road: string,
  area: string[],
): number {
  const own = inDigits(wordsOf(road));
  const its = readName(own);
  const fits = streets.map((street) => {
    const all = inDigits(street).filter(
      (word) => !numbers.includes(word) || own.includes(word),
    );
    const said = readName(all, !its.first);
    const telling = said.own.filter((word) => !TIES.has(word));
    // Rua E, or Largo, half typed or whole: all there is of the name.
    const words = telling.length ? telling : said.own.length ? said.own : all;
    const whole = (word: string) => own.some((name) => same(word, name));
    const alike = (word: string) =>
      own.some(
        (name) =>
          writes(word, name) ||
          // An initial, or the last word half typed.
          ((word.length === 1 || word === words.at(-1) || dotted.has(word)) &&
            !/\d/.test(word) &&
            name.startsWith(word)),
      );
    const missing = words.filter((word) => !alike(word));
    if (
      missing.length === words.length ||
      !missing.every(
        (word) =>
          MIDDLE.has(word) ||
          // Not a letter alone, as in s/n.
          (word.length > 1 && area.some((name) => inArea(word, name))),
      )
    )
      return FIT.other;
    // A title comes before a name: Rua João Marques has none.
    const isTitle = (name: string, i: number) =>
      TITLES.has(name) && i < its.own.length - 1;
    const names = its.own.filter(
      (name, i) => !TIES.has(name) && !isTitle(name, i),
    );
    const lacks = names.some((name) => !words.some((word) => same(word, name)));
    // The name of another street goes on: with a word more (Santa Clara
    // Eugênia), or a longer one (Mar, Maranhão) that is no slip.
    const goesOn = names.some(
      (name) =>
        !words.some(
          (word) =>
            same(word, name) ||
            (word.length >= 3 && oneApart(word, name)) ||
            (((word.length === 1 && word !== words.at(-1)) ||
              dotted.has(word)) &&
              name.startsWith(word)),
        ),
    );
    if (
      (said.kind && its.kind && said.kind !== its.kind) ||
      said.sides.join() !== its.sides.join()
    )
      return FIT.namesake;
    // Only the last word may be half typed: Gil Vicente, with no period, is not
    // Gilberto Vicente cut short.
    const isAnother = words.slice(0, -1).some(
      (word) =>
        word.length > 1 &&
        !dotted.has(word) &&
        !missing.includes(word) &&
        !own.some(
          (name) =>
            same(word, name) ||
            // A slip, but not of a word typed too: Mill Hill.
            (oneApart(word, name) && !words.includes(name)),
        ),
    );
    if ((finished && goesOn) || isAnother) return FIT.longer;
    if (lacks || !words.every((word) => whole(word) || missing.includes(word)))
      return FIT.alike;
    if (
      its.own.some(
        (name, i) => isTitle(name, i) && !all.some((word) => same(word, name)),
      )
    )
      return FIT.titled;
    return missing.length ? FIT.withArea : FIT.whole;
  });
  return Math.min(FIT.other, ...fits);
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

/** What a country is called in the languages of the interface, asked once. */
const countryNames = new Map<string, string[]>();
let speakers: Intl.DisplayNames[] | undefined;
function namesOf(code: string): string[] {
  const known = countryNames.get(code);
  if (known) return known;
  speakers ??= languages.map(
    (language) =>
      new Intl.DisplayNames([language], { type: 'region', fallback: 'none' }),
  );
  const names = /^[A-Z]{2}$/.test(code)
    ? speakers.flatMap((speaker) => speaker.of(code) ?? [])
    : [];
  if (code === 'US') names.push('USA', 'EUA');
  if (code === 'GB') names.push('UK');
  countryNames.set(code, names);
  return names;
}
const countryCalled = ({ country, countryCode }: FoundPlace): string[] => [
  country,
  ...namesOf(countryCode.toUpperCase()),
];
/** Every country, looked up when a text first has words left over. */
let everyCountry: string[] | undefined;
function countries(): string[] {
  const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  return (everyCountry ??= letters.flatMap((a) =>
    letters.flatMap((b) => namesOf(a + b)),
  ));
}

/** Whether `said` has every word of `area`, a city, a state or a country. */
function namesArea(said: string[], area: string, alike = inArea): boolean {
  const own = wordsOf(area);
  return (
    own.length > 0 &&
    own.every((word) => said.some((typed) => alike(typed, word)))
  );
}
/** Whether `said` names a state of Brazil or a country, none's letters. */
const namesKnown = (said: string[]) =>
  said.length > 0 &&
  [...STATES.keys(), ...countries()].some((area) =>
    namesArea(said, area, same),
  );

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
 * number asked for first, then its street; in each, the street whose whole name
 * was typed, however far, then what is in a city, state or country the search
 * names, then what is near the map or the device, then the rest in the
 * service's order. With
 * the address itself near, all that is near comes first. A search for a city,
 * or `elsewhere`, is not drawn to the map, nor is one that names a state or
 * country none of the places is in; a word not known to be an area changes
 * nothing. The same place found more than once (the parts of a street) is
 * listed once. With the street of the whole name near, one far away whose name
 * only goes on (Rua André Ricardo Luchini) is left to `elsewhere`.
 */
export function rankPlaces(
  query: string,
  found: FoundPlace[],
  center?: Coord,
  elsewhere = false,
  device: Coord | null = null,
): SearchResult[] {
  const asked = readAddress(query);
  const { numbers, words } = asked;
  const searchesRegion = !numbers.length && found[0]?.kind === 'region';
  // SP is a state and Sé is not, though both are compared without accents.
  const typed: string[] = query.match(/[\p{L}\p{N}]+/gu) ?? [];
  const letters = new Set(typed.map((word) => word.toLowerCase()));

  /** Para is Portuguese for to, and only Pará the state. */
  const isSaid = (word: string) => word !== 'para' || letters.has('pará');

  // São Paulo and Rio de Janeiro name a city and a state: the state says
  // nothing of a place in another city, once that city is among the found.
  const cities = new Set(found.map(({ city }) => fold(city)));
  const roads = found.map((place) => {
    const { district, city, state, number } = place;
    const road = place.kind === 'street' ? place.name : place.street;
    const areaWords = [
      place.district,
      place.city,
      place.state,
      stateLetters(place) ?? '',
      ...countryCalled(place),
    ]
      .flatMap(wordsOf)
      .filter(isSaid);
    const inStreet = isStreetAsked(asked, road, areaWords);
    const roadWords = wordsOf(road);
    // What the text says beside the street, wherever its commas are.
    const said = [...asked.rest, ...asked.streets.flat()].filter(
      (word) =>
        isSaid(word) &&
        (TIES.has(word) || !roadWords.some((own) => same(word, own))),
    );
    const own = place.kind === 'street' ? [] : wordsOf(place.name);
    return {
      road,
      roadWords,
      inStreet,
      city: fold(city),
      numbered: number !== '' && numbers.some((n) => sameNumber(number, n)),
      /** How many names of this place's area the text has. */
      told: distinct([
        district,
        city,
        cities.has(fold(state)) ? '' : state,
        stateLetters(place) ?? '',
        ...countryCalled(place),
      ]).filter((area) => namesArea(said, area)).length,
      fit: inStreet ? fitOf(asked, road, [...areaWords, ...own]) : FIT.other,
    };
  });
  // Rua Bonfim is Rua Conde de Bonfim, unless there is a Rua Bonfim, in the
  // area typed as much as the other: with the number asked for, or in the same
  // city. A Rua Bonfim of another town, without it, says nothing of the other.
  const plain = roads.filter(({ fit }) => fit < FIT.titled);
  for (const place of roads)
    if (
      place.fit === FIT.titled &&
      !plain.some(
        ({ city, numbered, told }) =>
          told >= place.told &&
          (numbered || (city !== '' && city === place.city)),
      )
    )
      place.fit = FIT.whole;
  // Broadway, typed and found with no kind, is no Broadway Terrace.
  const hasKind = (words: string[]) => readName(words).kind !== undefined;
  if (
    !asked.streets.some(hasKind) &&
    roads.some(({ road, fit }) => fit === FIT.whole && !hasKind(wordsOf(road)))
  )
    for (const place of roads)
      if (hasKind(wordsOf(place.road)))
        place.fit = Math.max(place.fit, FIT.namesake);
  // With the whole name found, one only alike is another street.
  const whole = Math.min(...roads.map(({ fit }) => fit));
  const fitting = whole > FIT.withArea ? Math.max(whole, FIT.longer) : whole;

  // Whether the text is a street's: Rua or a number tells it, or a street found
  // has all of its words, more than one (Copacabana alone may be anything).
  const forStreet =
    asked.told ||
    numbers.length > 0 ||
    (words.filter((word) => !isPlain(word)).length > 1 &&
      found.some(
        ({ kind }, i) => kind === 'street' && roads[i].fit < FIT.other,
      ));

  const places = found.map((place, order) => {
    const { coord, name, street, number, district, city, country } = place;
    const isStreet = place.kind === 'street';
    const { roadWords, inStreet, fit } = roads[order];
    const isAsked = inStreet && fit <= fitting;
    const isSure = isAsked && fit < FIT.longer;
    // The first number that is not of the street's own name.
    const ofRoad = [...roadWords];
    const wanted = numbers.find((n) => {
      const i = ofRoad.indexOf(n);
      if (i >= 0) ofRoad.splice(i, 1);
      return i < 0;
    });
    const hasNumber = wanted !== undefined && sameNumber(number, wanted);
    const nameHasNumber = numbers.some((n) => wordsOf(name).includes(n));
    /** A postcode by its digits and country, with no street typed. */
    const isPostcode = (n: string) =>
      !asked.told &&
      (/^\d{5,}$/.test(n) ||
        (/^\d{4}$/.test(n) &&
          FOUR_DIGITS.has(place.countryCode.toLowerCase())));
    // A number neither the name nor the address has, as the house's beside
    // a district's own (Praha 3).
    const unmet = numbers.some(
      (n) =>
        !wordsOf(name).includes(n) && !sameNumber(number, n) && !isPostcode(n),
    );
    // A place known by its number (Terminal 2), unless its address has another.
    const known =
      !unmet &&
      nameHasNumber &&
      !isStreet &&
      (!number || !inStreet) &&
      names(words, name);
    const complete =
      known || (isAsked && (hasNumber || (wanted === undefined && !number)));
    // A name that has the number beside the word typed with it, as Terminal 2
    // Galeão does.
    const inName =
      !unmet &&
      !isStreet &&
      (!number || !inStreet) &&
      hasNumberedName(words, numbers, name);
    // The city found, with its postcode.
    const postcode = place.kind === 'region' && numbers.every(isPostcode);
    // Whatever else was found, a district or a shop, has not the number.
    const approximate =
      numbers.length > 0 &&
      !(complete && (known || isSure)) &&
      !(isSure && wanted === undefined) &&
      !inName &&
      !postcode;
    const address = distinct([street, street && number]).join(', ');
    // An address asked for is listed as one, with the shop there below it.
    const byAddress =
      !name ||
      (numbers.length > 0 &&
        inStreet &&
        address !== '' &&
        (nameHasNumber || !names(words, name)));
    const title = byAddress ? address || district || city || country : name;
    const fromMap = center ? meters(center, coord) : Infinity;
    const away = Math.min(fromMap, device ? meters(device, coord) : Infinity);
    const near = away <= NEAR;
    // What the text says of where it is: all but the street and its number.
    const where = [
      ...asked.rest,
      ...(inStreet || names(words, name)
        ? asked.streets.flat().filter((word) => !wordsOf(name).includes(word))
        : []),
    ].filter(
      (word) => !roadWords.some((own) => same(word, own)) && isSaid(word),
    );
    const says = (area: string) => namesArea(where, area);
    const cityWords = wordsOf(city);
    const short = stateLetters(place)?.toLowerCase() ?? '';
    const named = [
      says(city) ||
        (cityWords.length > 0 &&
          cityWords.every((word) => words.includes(word)) &&
          !cityWords.every((word) => roadWords.includes(word))),
      // São Paulo is a city and its state: one name, counted once, and the
      // city's while that city is among the places found.
      (says(place.state) &&
        fold(place.state) !== fold(city) &&
        (says(city) || !cities.has(fold(place.state)))) ||
        (where.includes(short) && letters.has(short)),
      countryCalled(place).some(says),
      says(district) && (near || !MIDDLE.has(fold(district))),
    ].filter(Boolean).length;
    const area = distinct([
      district === city ? '' : district,
      cityLine(place),
      near && city ? '' : country,
    ]).filter((part) => part !== title);
    const note = byAddress ? (nameHasNumber ? '' : name) : address;
    return {
      order,
      place,
      apart: !byAddress && place.kind === 'place',
      away,
      plain: !name || isStreet,
      tier: !numbers.length ? 2 : complete ? 0 : inStreet ? 1 : 2,
      // A place named by the text is as good as the street of that name.
      fit:
        known ||
        !forStreet ||
        (!numbers.length &&
          !isStreet &&
          fitOf(asked, name, roadWords) < FIT.other)
          ? FIT.whole
          : fit,
      named,
      where,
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
        ...(near && fromMap > NEAR && { nearDevice: true }),
      } satisfies SearchResult,
    };
  });

  // A state or a country is named that none of them is in: being near says
  // nothing then. The letters of a state are only told as SP, for se and to are
  // words.
  const drawn =
    places.some(({ named }) => named > 0) ||
    !places.every(
      ({ where }) =>
        namesKnown(where) ||
        [...STATES.values()].some(
          (short) =>
            typed.includes(short) && where.includes(short.toLowerCase()),
        ),
    );
  if (!searchesRegion)
    places.sort(
      (a, b) =>
        a.tier - b.tier ||
        a.fit - b.fit ||
        b.named - a.named ||
        // Asked for elsewhere, the far stay first whatever the text names.
        (drawn || elsewhere ? a.group - b.group : 0) ||
        (numbers.length ? Number(b.plain) - Number(a.plain) : 0) ||
        // Equal where neither is told, which no difference of Infinity is.
        (numbers.length && drawn && !elsewhere && a.away !== b.away
          ? a.away - b.away
          : 0) ||
        a.order - b.order,
    );
  // Another street of the same number is not what was asked for.
  const best = places.some(({ tier }) => tier < 2)
    ? places.filter(({ tier }) => tier < 2)
    : places;
  // Nor is a far one of a longer name, with the street itself near.
  const isHere = best.some(
    ({ tier, fit, result }) => tier < 2 && fit <= FIT.titled && result.near,
  );
  const wanted =
    isHere && numbers.length && !elsewhere
      ? best.filter(
          ({ fit, named, result }) =>
            fit < FIT.longer || named > 0 || result.near,
        )
      : best;
  // Streets and areas come in parts, and an address is listed once. A shop or
  // a station of the same name as another is one only where it is the same.
  const seen = new Map<string, FoundPlace[]>();
  const once = wanted.filter(({ key, place, apart, result }) => {
    if (result.title === '') return false;
    const same = seen.get(key);
    if (!same) seen.set(key, [place]);
    else if (apart && !same.some((other) => samePlace(other, place)))
      same.push(place);
    else return false;
    return true;
  });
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

/** Two entries of one name this near each other are one place (meters). */
const SAME_PLACE = 150;
/**
 * Whether two places of one name and area are the same one, found twice: at
 * one address, or with no address telling them apart, close together.
 */
function samePlace(a: FoundPlace, b: FoundPlace): boolean {
  if (a.number && b.number && a.street && b.street)
    return (
      fold(a.number) === fold(b.number) && fold(a.street) === fold(b.street)
    );
  return meters(a.coord, b.coord) <= SAME_PLACE;
}

/** The headings of a list of places, by the place each comes before. */
export function placeHeadings(results: SearchResult[]): Map<number, string> {
  const near = results.map((result) => result.near === true);
  const firstFar = near.indexOf(false);
  const nearby = results.some(({ nearDevice }) => nearDevice)
    ? 'Results near you or the map'
    : 'Results near the map';
  if (firstFar < 0) return new Map([[0, nearby]]);
  // Near, far and near again: no heading would hold for what follows it.
  if (firstFar === 0 || near.indexOf(true, firstFar) >= 0)
    return new Map([[0, 'Results']]);
  return new Map([
    [0, nearby],
    [firstFar, 'Other regions'],
  ]);
}
