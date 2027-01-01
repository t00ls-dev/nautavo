import type { Channel, Coord, Recorded } from './core';

/**
 * Minimal FIT decoder: course and activity positions, altitude, course
 * points and the course name, and for each position its recorded time and
 * sensor values (heart rate, cadence, power, temperature, speed), which only
 * the activity view reads (#156). Every other message and field (developer
 * data included) is skipped. Input is untrusted: sizes are bounded and the
 * file CRC is checked. `encodeFit` writes the messages of a FIT file, for the
 * FIT course export (`src/course-export.ts`).
 */

export interface FitTrack {
  name: string;
  segments: Coord[][];
  /** Altitude per position, parallel to `segments`. */
  elevations: (number | null)[][];
  /** Recorded time and raw sensor values per position, parallel to `segments`. */
  recorded: Recorded[][];
  /** Course points with a position. */
  waypoints: { name: string; coord: Coord }[];
}

const MAX_POSITIONS = 200_000,
  /** Positions missing for a stretch longer than this start a new segment. */
  GAP_METERS = 1000,
  /**
   * After the timer stops, the next position this far away starts a new
   * segment (as Nautavo's own courses mark theirs, #447); a pause in place,
   * with GPS noise, stays one segment.
   */
  STOPPED_METERS = 50,
  SEMICIRCLE = 180 / 2 ** 31;

const RECORD = 20,
  EVENT = 21,
  COURSE = 31,
  COURSE_POINT = 32,
  /** Field number of the timestamp in every message. */
  TIMESTAMP = 253,
  /** Record field of the left/right power balance. */
  LEFT_RIGHT_BALANCE = 30,
  /** Event field values: the timer, and its stop types (stop, stop all, stop and disable, stop and disable all). */
  TIMER_EVENT = 0,
  TIMER_STOPS = new Set([1, 4, 8, 9]),
  /** FIT times count seconds from 1989-12-31T00:00:00Z. */
  FIT_EPOCH_MS = Date.UTC(1989, 11, 31);

/** Record fields read for the activity view: number, channel, scale. */
const RECORD_CHANNELS: [number, Channel, number][] = [
  [3, 'hr', 1],
  [4, 'cadence', 1],
  [7, 'power', 1],
  [13, 'temperature', 1],
  [6, 'speed', 1000],
  [73, 'speed', 1000],
];

const CRC_TABLE = [
  0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401, 0xa001,
  0x6c00, 0x7800, 0xb401, 0x5000, 0x9c01, 0x8801, 0x4400,
];
function crc(bytes: Uint8Array, start: number, end: number): number {
  let value = 0;
  for (let i = start; i < end; i++) {
    const byte = bytes[i];
    let tmp = CRC_TABLE[value & 0xf];
    value = ((value >> 4) & 0x0fff) ^ tmp ^ CRC_TABLE[byte & 0xf];
    tmp = CRC_TABLE[value & 0xf];
    value = ((value >> 4) & 0x0fff) ^ tmp ^ CRC_TABLE[(byte >> 4) & 0xf];
  }
  return value;
}

/** True when the bytes start with a FIT file header. */
export function isFit(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 12 &&
    (bytes[0] === 12 || bytes[0] === 14) &&
    String.fromCharCode(...bytes.subarray(8, 12)) === '.FIT'
  );
}

interface Definition {
  global: number;
  little: boolean;
  fields: { num: number; size: number; type: number }[];
  /** Total size of the developer fields, which are skipped. */
  developer: number;
}

const invalid = 'This file is not a valid FIT.';

export function decodeFit(
  bytes: Uint8Array,
  meters: (a: Coord, b: Coord) => number,
): FitTrack {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = new TextDecoder();
  const track: FitTrack = {
    name: '',
    segments: [],
    elevations: [],
    recorded: [],
    waypoints: [],
  };
  let positions = 0,
    missing = false,
    stopped = false,
    last: Coord | null = null,
    /** Latest full timestamp, for compressed-timestamp headers (seconds). */
    lastTime: number | null = null;

  const addPosition = (coord: Coord, ele: number | null, record: Recorded) => {
    if (++positions > MAX_POSITIONS)
      throw new Error('This file has too many track points.');
    if (
      !last ||
      (missing && meters(last, coord) > GAP_METERS) ||
      (stopped && meters(last, coord) > STOPPED_METERS)
    ) {
      track.segments.push([]);
      track.elevations.push([]);
      track.recorded.push([]);
    }
    track.segments.at(-1)!.push(coord);
    track.elevations.at(-1)!.push(ele);
    track.recorded.at(-1)!.push(record);
    last = coord;
    missing = false;
    stopped = false;
  };

  let offset = 0;
  // A file may chain several FIT files one after another.
  while (offset < bytes.length) {
    if (!isFit(bytes.subarray(offset))) {
      if (offset === 0) throw new Error(invalid);
      break;
    }
    const headerSize = bytes[offset];
    const dataSize = view.getUint32(offset + 4, true);
    const start = offset + headerSize,
      end = start + dataSize;
    if (end + 2 > bytes.length) throw new Error('This FIT file is truncated.');
    if (crc(bytes, offset, end) !== view.getUint16(end, true))
      throw new Error('This FIT file is damaged (checksum mismatch).');

    const definitions = new Map<number, Definition>();
    let at = start;
    const need = (n: number) => {
      if (at + n > end) throw new Error('This FIT file is truncated.');
    };
    while (at < end) {
      const header = bytes[at++];
      let local: number;
      /** Seconds of a compressed-timestamp header, from the last full time. */
      let compressed: number | null = null;
      if (header & 0x80) {
        local = (header >> 5) & 0x3;
        const offset = header & 0x1f;
        if (lastTime !== null) {
          compressed = (lastTime & ~0x1f) + offset;
          if (offset < (lastTime & 0x1f)) compressed += 0x20;
          lastTime = compressed;
        }
      } else {
        local = header & 0x0f;
        if (header & 0x40) {
          // Definition message.
          need(5);
          const little = bytes[at + 1] === 0;
          const global = view.getUint16(at + 2, little);
          const count = bytes[at + 4];
          at += 5;
          need(count * 3);
          const fields = [];
          for (let i = 0; i < count; i++, at += 3)
            fields.push({
              num: bytes[at],
              size: bytes[at + 1],
              type: bytes[at + 2] & 0x1f,
            });
          let developer = 0;
          if (header & 0x20) {
            need(1);
            const devCount = bytes[at++];
            need(devCount * 3);
            for (let i = 0; i < devCount; i++, at += 3)
              developer += bytes[at + 1];
          }
          definitions.set(local, { global, little, fields, developer });
          continue;
        }
      }
      const definition = definitions.get(local);
      if (!definition) throw new Error(invalid);
      const values = new Map<number, number | string>();
      for (const field of definition.fields) {
        need(field.size);
        const value = readField(
          view,
          text,
          bytes,
          at,
          field,
          definition.little,
        );
        if (value !== null) values.set(field.num, value);
        at += field.size;
      }
      need(definition.developer);
      at += definition.developer;
      const stamp = values.get(TIMESTAMP);
      if (typeof stamp === 'number') lastTime = stamp;
      const seconds = typeof stamp === 'number' ? stamp : compressed;

      if (definition.global === RECORD) {
        const coord = position(values.get(0), values.get(1));
        if (!coord) {
          if (last) missing = true;
          continue;
        }
        const raw = values.get(78) ?? values.get(2);
        const ele = typeof raw === 'number' ? raw / 5 - 500 : null;
        const readings: Recorded['values'] = {};
        for (const [num, channel, scale] of RECORD_CHANNELS) {
          const value = values.get(num);
          if (typeof value === 'number') readings[channel] = value / scale;
        }
        // Left/right balance: the right leg's share when bit 7 is set (the
        // side is unknown otherwise), kept as the left leg's share.
        const balance = values.get(LEFT_RIGHT_BALANCE);
        if (typeof balance === 'number' && balance & 0x80)
          readings.balance = 100 - (balance & 0x7f);
        addPosition(
          coord,
          ele !== null && ele > -500 && ele < 9000 ? ele : null,
          {
            time: seconds === null ? null : FIT_EPOCH_MS + seconds * 1000,
            values: readings,
          },
        );
      } else if (definition.global === EVENT) {
        const type = values.get(1);
        if (
          last &&
          values.get(0) === TIMER_EVENT &&
          typeof type === 'number' &&
          TIMER_STOPS.has(type)
        )
          stopped = true;
      } else if (definition.global === COURSE_POINT) {
        const coord = position(values.get(2), values.get(3));
        const name = values.get(6);
        if (coord)
          track.waypoints.push({
            name: typeof name === 'string' ? name.trim() : '',
            coord,
          });
      } else if (definition.global === COURSE && !track.name) {
        const name = values.get(5);
        if (typeof name === 'string') track.name = name.trim();
      }
    }
    offset = end + 2;
  }
  return track;
}

function position(lat: unknown, lon: unknown): Coord | null {
  if (typeof lat !== 'number' || typeof lon !== 'number') return null;
  const coord: Coord = [lat * SEMICIRCLE, lon * SEMICIRCLE];
  return Math.abs(coord[0]) <= 90 && Math.abs(coord[1]) <= 180 ? coord : null;
}

/** One field value, or null when it is invalid or of a type not needed here. */
function readField(
  view: DataView,
  text: TextDecoder,
  bytes: Uint8Array,
  at: number,
  field: { size: number; type: number },
  little: boolean,
): number | string | null {
  switch (field.type) {
    case 0x01: // sint8
      if (field.size !== 1) return null;
      return nonInvalid(view.getInt8(at), 0x7f);
    case 0x00: // enum
    case 0x02: // uint8
      if (field.size !== 1) return null;
      return nonInvalid(view.getUint8(at), 0xff);
    case 0x07: {
      // Null-terminated UTF-8 string.
      const raw = bytes.subarray(at, at + field.size);
      const zero = raw.indexOf(0);
      const value = text.decode(zero < 0 ? raw : raw.subarray(0, zero));
      return value ? value.slice(0, 240) : null;
    }
    case 0x04: // uint16
      if (field.size !== 2) return null;
      return nonInvalid(view.getUint16(at, little), 0xffff);
    case 0x05: // sint32
      if (field.size !== 4) return null;
      return nonInvalid(view.getInt32(at, little), 0x7fffffff);
    case 0x06: // uint32
      if (field.size !== 4) return null;
      return nonInvalid(view.getUint32(at, little), 0xffffffff);
    default:
      return null;
  }
}

const nonInvalid = (value: number, sentinel: number) =>
  value === sentinel ? null : value;

/** The messages the course export writes, by their global number. */
export const FIT_MESSAGE = {
  fileId: 0,
  lap: 19,
  record: RECORD,
  event: 21,
  course: COURSE,
  coursePoint: COURSE_POINT,
} as const;
/** Field number of the timestamp, shared by every message. */
export const FIT_TIMESTAMP = TIMESTAMP;

/** FIT base types the encoder writes, with their size in bytes. */
const BASE_TYPES = {
  enum: [0x00, 1],
  uint8: [0x02, 1],
  uint16: [0x84, 2],
  sint32: [0x85, 4],
  uint32: [0x86, 4],
} as const;
type FitValue =
  | readonly [num: number, type: keyof typeof BASE_TYPES, value: number]
  | readonly [num: number, type: 'string', value: string, size: number];
export interface FitMessage {
  global: number;
  fields: readonly FitValue[];
}

/** A time as FIT seconds. */
export const fitTime = (ms: number) => Math.round((ms - FIT_EPOCH_MS) / 1000);
/** Degrees as FIT semicircles. */
export const semicircles = (degrees: number) =>
  Math.round(degrees / SEMICIRCLE);
/**
 * The bytes of a string field: composed, so a cut never falls inside a
 * decomposed Hangul syllable.
 */
const utf8 = (text: string) => new TextEncoder().encode(text.normalize('NFC'));
/** Bytes a string field needs: its UTF-8 and the terminating zero. */
export const fitStringSize = (text: string) => utf8(text).length + 1;

/**
 * A FIT file of these messages, in order, little-endian, with the header
 * and file CRCs. A message reuses the local definition of an earlier one
 * with the same fields; at most 16 are kept, the oldest replaced first.
 */
export function encodeFit(messages: FitMessage[]): Uint8Array<ArrayBuffer> {
  const chunks: Uint8Array[] = [];
  const locals: string[] = [];
  let next = 0,
    size = 0;
  const push = (chunk: Uint8Array) => {
    chunks.push(chunk);
    size += chunk.length;
  };
  for (const message of messages) {
    const sizes = message.fields.map((f) =>
      f[1] === 'string' ? f[3] : BASE_TYPES[f[1]][1],
    );
    const key = `${message.global}:${message.fields.map((f, i) => `${f[0]}.${f[1]}.${sizes[i]}`).join()}`;
    let local = locals.indexOf(key);
    if (local < 0) {
      local = next;
      next = (next + 1) % 16;
      locals[local] = key;
      const definition = new Uint8Array(6 + message.fields.length * 3);
      definition.set([0x40 | local, 0, 0, message.global & 0xff]);
      definition[4] = message.global >> 8;
      definition[5] = message.fields.length;
      message.fields.forEach((f, i) =>
        definition.set(
          [f[0], sizes[i], f[1] === 'string' ? 0x07 : BASE_TYPES[f[1]][0]],
          6 + i * 3,
        ),
      );
      push(definition);
    }
    const data = new Uint8Array(1 + sizes.reduce((a, b) => a + b, 0));
    const view = new DataView(data.buffer);
    data[0] = local;
    let at = 1;
    message.fields.forEach((f, i) => {
      if (f[1] === 'string') {
        // Cut at a character, leaving room for the terminating zero.
        const chars = [...f[2].normalize('NFC')];
        let bytes = utf8(f[2]);
        while (bytes.length >= f[3]) {
          chars.pop();
          bytes = utf8(chars.join(''));
        }
        data.set(bytes, at);
      } else if (f[1] === 'sint32') view.setInt32(at, f[2], true);
      else if (f[1] === 'uint32') view.setUint32(at, f[2], true);
      else if (f[1] === 'uint16') view.setUint16(at, f[2], true);
      else view.setUint8(at, f[2]);
      at += sizes[i];
    });
    push(data);
  }
  const file = new Uint8Array(14 + size + 2);
  const view = new DataView(file.buffer);
  // Header: protocol 1.0, which every device reads, and profile 21.00.
  file.set([14, 0x10]);
  view.setUint16(2, 2100, true);
  view.setUint32(4, size, true);
  file.set(
    [...'.FIT'].map((c) => c.charCodeAt(0)),
    8,
  );
  view.setUint16(12, crc(file, 0, 12), true);
  let at = 14;
  for (const chunk of chunks) {
    file.set(chunk, at);
    at += chunk.length;
  }
  view.setUint16(at, crc(file, 0, at), true);
  return file;
}
