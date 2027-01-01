// The drawings in an old file of Office. They are records, each with its kind and its length in front, and many hold further records. All
// that counts here is which picture belongs to which shape.
import type { Bytes } from "@app/core/contracts";
import { u16, u32, u8 } from "@app/engines/books";
import type { Region } from "./doc-map.ts";

/** A record. */
interface DrawnRecord {
  readonly kind: number;
  /** A number whose meaning depends on the kind. */
  readonly detail: number;
  readonly from: number;
  readonly to: number;
}

/** Where the bytes of a picture stand in a stream. */
export interface PicturePlace {
  readonly from: number;
  readonly to: number;
}

const HEAD = 8;
const KIND = {
  allPictures: 0xf001,
  picture: 0xf007,
  shapeFacts: 0xf00a,
  shapeSettings: 0xf00b,
  firstBytes: 0xf018,
  lastBytes: 0xf117,
} as const;
/** In front of the bytes of a picture stand its fingerprint, sometimes a second one, and a mark. */
const MOST_BEFORE = 33;
/** The facts of a picture, in front of the record with its bytes. */
const PICTURE_FACTS = 36;
/** The setting of a shape that says which picture fills it. Its two upper bits say something else. */
const [PICTURE_OF_SHAPE, SETTING_NAME] = [0x104, 0x3fff];

/** Finds the first picture that a browser can show in records that stand one after another. */
export function findPicture(bytes: Bytes, from: number, to: number): PicturePlace | undefined {
  for (const record of walkRecords(bytes, from, to)) {
    const isOne = record.kind >= KIND.firstBytes && record.kind <= KIND.lastBytes;
    const place = isOne ? findBytes(bytes, record) : undefined;
    if (place !== undefined) return place;
  }
  return undefined;
}

/**
 * Reads which picture each floating shape shows, by the number of the shape.
 *
 * @param tables - The stream with the drawings.
 * @param main - The stream in which the bytes of their pictures stand.
 */
export function readShapes(
  tables: Bytes,
  region: Region,
  main: Bytes,
): ReadonlyMap<number, PicturePlace> {
  const shapes = new Map<number, PicturePlace>();
  if (region.length === 0) return shapes;
  const end = Math.min(tables.length, region.from + region.length);
  const pictures: (PicturePlace | undefined)[] = [];
  let shape = 0;
  const read = (from: number, to: number): void => {
    for (const record of walkRecords(tables, from, to)) {
      if (record.kind === KIND.picture) {
        const at = u32(tables, record.from + 28);
        pictures.push(findPicture(main, at, at + HEAD + u32(main, at + 4)));
      } else if (record.kind === KIND.shapeFacts) shape = u32(tables, record.from);
      else if (record.kind === KIND.shapeSettings) {
        const place = pictures[pictureOf(tables, record) - 1];
        if (place !== undefined) shapes.set(shape, place);
      }
    }
  };
  const first = region.from + HEAD + u32(tables, region.from + 4);
  read(region.from, first);
  // Each page of drawings has one byte in front, which says whether it belongs to the text or to the edge of the paper.
  for (let at = first; at < end; at += 1 + HEAD + u32(tables, at + 5)) {
    read(at + 1, Math.min(end, at + 1 + HEAD + u32(tables, at + 5)));
  }
  return shapes;
}

/** Goes through the records, and through those that stand in them. */
function* walkRecords(bytes: Bytes, from: number, to: number): Generator<DrawnRecord> {
  const end = Math.min(to, bytes.length);
  let at = from;
  while (at + HEAD <= end) {
    const sign = u16(bytes, at);
    const kind = u16(bytes, at + 2);
    const inside = at + HEAD;
    const next = inside + u32(bytes, at + 4);
    yield { kind, detail: sign >> 4, from: inside, to: next };
    at = (sign & 0xf) === 0xf ? inside : skip(bytes, { kind, from: inside, to: next });
  }
}

/** The facts of a picture can have its bytes behind them, in a record of their own. */
function skip(bytes: Bytes, { kind, from, to }: Omit<DrawnRecord, "detail">): number {
  const behind = from + PICTURE_FACTS + u8(bytes, from + 33);
  return kind === KIND.picture && to > behind ? behind : to;
}

function pictureOf(tables: Bytes, { detail, from }: DrawnRecord): number {
  for (let number = 0; number < detail; number += 1) {
    const at = from + number * 6;
    if ((u16(tables, at) & SETTING_NAME) === PICTURE_OF_SHAPE) return u32(tables, at + 2);
  }
  return 0;
}

/** PNG, JPEG and GIF. The drawings of Windows (EMF, WMF) no browser can show. */
function findBytes(bytes: Bytes, { from, to }: DrawnRecord): PicturePlace | undefined {
  for (let at = from; at <= from + MOST_BEFORE; at += 1) {
    const isPng = u32(bytes, at) === 0x47_4e_50_89;
    const isJpeg = (u32(bytes, at) & 0xff_ff_ff) === 0xff_d8_ff;
    if (isPng || isJpeg) return { from: at, to };
  }
  return undefined;
}
