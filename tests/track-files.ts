import { random } from './random';

// Made-up GPX and TCX files for comparing two readers: strange, wrong and cut
// ones among the good ones. The same seed gives the same file.

const GPX = 'http://www.topografix.com/GPX/1/1';
const GARMIN = 'http://www.garmin.com/xmlschemas/TrackPointExtension/v2';
const TCX = 'http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2';
/** What a value may be written as, good or not. */
const VALUES = [
  '0',
  '-0',
  '12.5',
  '142',
  '1e2',
  '0x10',
  '+7',
  '.5',
  '88.123456789012345',
  '-499.999',
  '-500',
  '8999.9',
  '9000',
  '1e400',
  '251',
  '-61',
  'NaN',
  'none',
  '1,5',
  '1 2',
  '',
  '  ',
  '\n\t63\n',
  '\u00a064\u00a0',
  '<![CDATA[ 131 ]]>',
  '1<!-- a comment -->4',
  '<!-- 9 -->',
  '&#49;&#50;',
  '1<?and more?>5',
];
const TIMES = [
  '2026-11-15T09:40:00Z',
  '2026-11-15T09:40:00.123Z',
  ' 2026-11-15T09:40:00-03:00 ',
  '\n2026-11-15T09:40:07Z\n',
  '2026-11-15',
  '1969-12-31T23:59:59Z',
  '2026-02-30T09:40:00Z',
  '2026-13-45T00:00:00Z',
  'yesterday',
  '',
  ' ',
  '<![CDATA[2026-11-15T09:41:00Z]]>',
  '2026-11-15<!-- cut -->T09:42:00Z',
];
const NAMES = [
  'Serra &amp; mar',
  '',
  '  ',
  ' Avenida São João ',
  '<![CDATA[A <b> & c]]>',
  'One<!-- not this -->Two',
  '<b>Bold</b> hill',
  '001',
];

class Made {
  private next: () => number;
  constructor(seed: number) {
    this.next = random(seed);
  }
  chance = (p: number) => this.next() < p;
  upTo = (n: number) => Math.floor(this.next() * (n + 1));
  pick = <T>(list: readonly T[]): T => list[this.upTo(list.length - 1)];
  many = (n: number, one: () => string) =>
    Array.from({ length: n }, one).join('');
  /** A coordinate with any number of digits, seldom a wrong one. */
  degrees(middle: number, limit: number): string {
    if (this.chance(0.002))
      return this.pick(['', ' ', 'x', `${limit + 1}`, `-${limit}.01`, 'NaN']);
    if (this.chance(0.02)) return this.pick([`${limit}`, `-${limit}`, '0']);
    const at = middle + this.next() / 10;
    return this.pick([
      String(at),
      at.toFixed(this.upTo(15)),
      ` ${at} `,
      at.toExponential(),
    ]);
  }
  /** `<tag>` as some program may write it, with what others would confuse. */
  element(tag: string, prefix: string, inner?: string): string {
    const name = this.chance(0.03) ? tag.toUpperCase() : tag;
    const p = this.chance(0.1) ? this.pick(['', 'x:', 'n3:']) : prefix;
    const value =
      inner ??
      this.pick(/time/i.test(tag) ? TIMES : /name/i.test(tag) ? NAMES : VALUES);
    return `<${p}${name}${this.chance(0.05) ? ' unit="?"' : ''}>${value}</${p}${name}>`;
  }
  /** Some of `tags`, in any order, twice or inside one another at times. */
  children(tags: readonly string[], prefix: string, depth = 0): string {
    return this.many(this.upTo(tags.length), () => {
      const between = this.chance(0.05) ? '\n  <!-- between --> text ' : '';
      const inner =
        depth < 4 && this.chance(0.1)
          ? this.children(tags, prefix, depth + 1)
          : undefined;
      return between + this.element(this.pick(tags), prefix, inner);
    });
  }
  /** The file, after what may come before its root; seldom cut short. */
  file(root: string): string {
    const text =
      this.pick([
        '',
        '<?xml version="1.0" encoding="UTF-8"?>\n',
        ' \n<?xml version="1.0"?>',
        '\ufeff<?xml version="1.0" encoding="utf-8"?>',
      ]) + root;
    return this.chance(0.03) ? text.slice(0, this.upTo(text.length)) : text;
  }
}

const READINGS = [
  'hr',
  'cad',
  'power',
  'PowerInWatts',
  'atemp',
  'wtemp',
  'speed',
];
/** A GPX of tracks, of routes, of both or of neither. */
export function madeGpx(seed: number): string {
  const m = new Made(seed);
  const p = m.pick(['', '', 'g:']);
  const ext = m.pick(['gpxtpx:', 'x:', '']);
  const point = (tag: string, inside = ''): string => {
    const at = [
      m.chance(0.001) ? '' : ` lat="${m.degrees(-22.9, 90)}"`,
      m.chance(0.001) ? '' : ` lon="${m.degrees(-43.2, 180)}"`,
    ];
    const held = [
      m.children(['ele', 'time', 'name', 'desc'], p),
      m.chance(0.5)
        ? `<${p}extensions><${ext}TrackPointExtension>${m.children(READINGS, ext)}</${ext}TrackPointExtension>${m.children([...READINGS, 'ele', 'time'], ext)}</${p}extensions>`
        : '',
      inside,
    ];
    if (m.chance(0.2)) held.reverse();
    return `<${p}${tag}${at.join('')}>${held.join('')}</${p}${tag}>`;
  };
  const named = () => (m.chance(0.6) ? m.element('name', p) : '');
  const segment = () =>
    `<${p}trkseg>${m.many(m.upTo(8), () =>
      point('trkpt', m.chance(0.01) ? point('trkpt') : ''),
    )}</${p}trkseg>`;
  const track = () =>
    `<${p}trk>${named()}${m.many(m.upTo(3), segment)}</${p}trk>`;
  const path = () =>
    `<${p}extensions>${m.many(m.upTo(3), () => point('rpt'))}</${p}extensions>`;
  const route = () =>
    `<${p}rte>${named()}${m.many(m.upTo(5), () =>
      point('rtept', m.chance(0.5) ? path() : ''),
    )}</${p}rte>`;
  const body = [
    m.chance(0.5) ? `<${p}metadata>${named()}</${p}metadata>` : named(),
    m.many(m.upTo(3), () => point('wpt')),
    m.chance(0.7) ? m.many(m.upTo(2), track) : '',
    m.chance(0.5) ? m.many(m.upTo(2), route) : '',
  ];
  const space = p ? `xmlns:g="${GPX}"` : m.chance(0.8) ? `xmlns="${GPX}"` : '';
  return m.file(
    `<${p}gpx version="1.1" ${space} xmlns:gpxtpx="${GARMIN}" xmlns:x="urn:x" xmlns:n3="urn:n3">${body.join('')}</${p}gpx>`,
  );
}

/** A TCX activity or course. */
export function madeTcx(seed: number): string {
  const m = new Made(seed);
  const p = m.pick(['', '', 't:']);
  const inside = (tag: string, inner: string) =>
    `<${p}${tag}>${inner}</${p}${tag}>`;
  const position = () =>
    inside(
      'Position',
      (m.chance(0.01) ? '' : inside('LatitudeDegrees', m.degrees(-22.9, 90))) +
        inside('LongitudeDegrees', m.degrees(-43.2, 180)),
    );
  const point = () => {
    const held = [
      m.element('Time', p),
      m.chance(0.95) ? position() : '',
      m.chance(0.02) ? position() : '',
      m.children(['AltitudeMeters', 'Cadence', 'DistanceMeters', 'Value'], p),
      m.chance(0.6)
        ? inside('HeartRateBpm', m.children(['Value', 'Time'], p))
        : '',
      m.chance(0.5)
        ? inside(
            'Extensions',
            `<x:TPX>${m.children(['Speed', 'Watts', 'Cadence', 'RunCadence', 'Time'], 'x:')}</x:TPX>`,
          )
        : '',
      m.chance(0.05) ? inside('Extensions', m.children(['Watts'], p)) : '',
    ];
    if (m.chance(0.2)) held.reverse();
    return inside('Trackpoint', held.join(''));
  };
  const track = () => inside('Track', m.many(m.upTo(8), point));
  const named = () => (m.chance(0.7) ? m.element('Name', p) : '');
  const body = m.chance(0.5)
    ? inside('Lap', m.many(m.upTo(3), track))
    : inside(
        'Course',
        named() +
          m.many(m.upTo(2), track) +
          m.many(m.upTo(3), () =>
            inside('CoursePoint', named() + (m.chance(0.9) ? position() : '')),
          ),
      );
  const space = p ? `xmlns:t="${TCX}"` : m.chance(0.8) ? `xmlns="${TCX}"` : '';
  return m.file(
    `<${p}TrainingCenterDatabase ${space} xmlns:x="urn:x" xmlns:n3="urn:n3">${body}</${p}TrainingCenterDatabase>`,
  );
}
