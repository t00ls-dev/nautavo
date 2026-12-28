import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAX_IMPORT_BYTES, readTrackFile } from '../src/core';
import { activityGpx, extremeRide, ride } from './activity-fixture';
import { madeGpx, madeTcx } from './track-files';
import { referenceTrack } from './track-reference';

// The reader of long files goes through each point once. Here it gives what
// the plain reading gives, to the last digit, or refuses with the same words.

const bytes = (text: string) => new TextEncoder().encode(text);
/** What `read` gives, or why it refuses. */
function outcome(read: () => unknown) {
  try {
    return { track: read() };
  } catch (error) {
    return { refused: (error as Error).message };
  }
}
const read = (xml: string) => outcome(() => readTrackFile(bytes(xml)));
/** Both read `xml` the same: `toStrictEqual` tells 0 from -0, and a value
 * that is missing from one that is undefined. */
function agree(xml: string, what: string) {
  const track = read(xml);
  expect(track, what).toStrictEqual(outcome(() => referenceTrack(xml)));
  return track;
}
const GPX = (inside: string, attributes = '') =>
  `<gpx xmlns:a="urn:a" ${attributes}>${inside}</gpx>`;
/** A track of two points, `held` in the first. */
const point = (held: string) =>
  GPX(
    `<trk><trkseg><trkpt lat="-22.9" lon="-43.2">${held}</trkpt><trkpt lat="-22.91" lon="-43.21"/></trkseg></trk>`,
  );
/** What the first point of `xml` records. */
function firstOf(xml: string) {
  const track = readTrackFile(bytes(xml));
  return { ele: track.elevations[0][0], ...track.recorded[0][0] };
}

describe('the one walk through a GPX point', () => {
  it.each([
    [
      'the first of equal tags wins, blank or wrong as it may be',
      '<ele>5</ele><ele>6</ele><hr/><hr>90</hr><cad>x</cad><cad>80</cad>',
      { ele: 5, time: null, values: {} },
    ],
    [
      'in the order of the file, at any depth',
      '<extensions><b><ele>7</ele></b></extensions><ele>8</ele>',
      { ele: 7, time: null, values: {} },
    ],
    [
      'also one inside another',
      '<ele>1<ele>2</ele></ele><desc><hr>1<cad>70</cad></hr></desc>',
      { ele: 12, time: null, values: { hr: 170, cadence: 70 } },
    ],
    [
      'whatever the namespace, but not the case',
      '<a:ele>9</a:ele><a:Hr>99</a:Hr><HR>98</HR><a:hr>97</a:hr>',
      { ele: 9, time: null, values: { hr: 97 } },
    ],
    [
      'the second name of a value only where the first is missing or blank',
      '<PowerInWatts>210</PowerInWatts><power> </power><wtemp>9</wtemp><atemp>99</atemp>',
      { ele: null, time: null, values: { power: 210 } },
    ],
    [
      'a text in pieces is one',
      '<ele>1<!-- 5 -->2<![CDATA[3]]></ele><time> 2026-11-15T09:40:00Z\n</time>',
      { ele: 123, time: Date.UTC(2026, 10, 15, 9, 40), values: {} },
    ],
    [
      'nothing of the next point is taken',
      '<extensions/>',
      { ele: null, time: null, values: {} },
    ],
  ])('%s', (_, held, expected) => {
    const xml = point(held).replace(
      'lon="-43.21"/>',
      'lon="-43.21"><ele>50</ele><hr>150</hr></trkpt>',
    );
    expect(firstOf(xml)).toStrictEqual(expected);
    agree(xml, held);
  });
});

it('reads the known files as the plain reading does', () => {
  const segments = '<trkseg/><trkseg><trkpt lat="1" lon="2"/></trkseg>';
  const files = {
    example: readFileSync('docs/example.gpx', 'utf8'),
    ride: activityGpx(ride()),
    extremes: activityGpx(extremeRide()),
    'no times': activityGpx(ride(), { times: false }),
    empty: '',
    'no point': GPX(''),
    'segments too short': GPX(`<trk>${segments}</trk>`),
    'a point with no place': point('').replace('lat="-22.91" ', ''),
    'a point off the Earth': point('').replace('-22.91', '90.0001'),
    'every digit': point('').replace('-22.91', '-22.910000000000001234'),
    'cut short': activityGpx(ride()).slice(0, -30),
    'another root': '<kml/>',
    'a byte order mark': `\ufeff${point('<ele>3</ele>')}`,
  };
  for (const [name, xml] of Object.entries(files)) agree(xml, name);
});

it('reads bytes that are not UTF-8 as unknown letters, and loses no point', () => {
  const xml = point('<ele>3</ele>').replace(
    '<trk>',
    '<trk><name>S\u00e3o</name>',
  );
  const latin = Uint8Array.from(xml, (letter) => letter.charCodeAt(0));
  expect(readTrackFile(latin)).toStrictEqual(
    referenceTrack(xml.replace('\u00e3', '\ufffd')),
  );
});

it('refuses a file over the limit before reading it, and reads one at it', () => {
  const xml = point('<ele>4</ele>');
  const at = xml + ' '.repeat(MAX_IMPORT_BYTES - xml.length);
  expect(read(`${at} `)).toEqual({
    refused: 'Choose a file smaller than 10 MB.',
  });
  expect(read(at)).toStrictEqual(read(xml));
});

for (const [format, made] of [
  ['GPX', madeGpx],
  ['TCX', madeTcx],
] as const)
  it(`reads 400 made-up ${format} files as the plain reading does`, () => {
    let tracks = 0;
    const refused = new Set<string>();
    for (let seed = 0; seed < 400; seed++) {
      const result = agree(made(seed), `${format} of seed ${seed}`);
      if ('refused' in result) refused.add(result.refused!);
      else tracks++;
    }
    // They are worth comparing: most can be read, and some cannot, each for
    // its reason.
    expect(tracks).toBeGreaterThan(300);
    expect([...refused].sort()).toEqual(
      [
        ...(format === 'GPX' ? ['GPX point without coordinates.'] : []),
        `The ${format} contains invalid coordinates.`,
        'This file is not a valid GPX, TCX or FIT file.',
      ].sort(),
    );
  });
