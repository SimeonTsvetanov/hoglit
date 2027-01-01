// Draws the pictures and the shapes of a made DOC: records, each with its kind and its length in front.
import { type Bytes, fillPlaces, joinAll, little } from "../little-numbers.ts";

/** A shape that hangs at a letter. */
export interface DrawnShape {
  readonly at: number;
  readonly picture?: Uint8Array;
}

/** Writes a record. */
const record = (sign: number, kind: number, ...content: readonly Uint8Array[]): Bytes => {
  const inside = joinAll(...content);
  return joinAll(little(sign, 2), little(kind, 2), little(inside.length), inside);
};

/** The bytes of a picture, behind its fingerprint and a mark. */
const drawPicture = (picture: Uint8Array): Bytes =>
  record(0x6e00, 0xf01e, new Uint8Array(17), picture);

/** Writes a picture that stands in a line, as it lies in the stream of the data. */
export function drawInLine(picture: Uint8Array): Bytes {
  const shape = record(0xf, 0xf004, record(0x4b2, 0xf00a, little(1024), little(0)));
  const drawn = joinAll(shape, record(0x62, 0xf007, new Uint8Array(36), drawPicture(picture)));
  const head = fillPlaces(0x44, { 0: 0x44 + drawn.length, 4: 0x0064_0044 });
  return joinAll(head, drawn);
}

/** What the shapes of a document become. */
interface DrawnShapes {
  /** Where each hangs, and its number. */
  readonly places: Bytes;
  /** All that is said of them. */
  readonly drawings: Bytes;
  /** The bytes of their pictures. */
  readonly pictures: Bytes;
  readonly idOf: (number: number) => number;
}

/**
 * Writes the shapes.
 *
 * @param from - Where in the stream with the text their pictures begin.
 */
export function drawShapes(shapes: readonly DrawnShape[], from: number): DrawnShapes {
  const idOf = (number: number): number => 1025 + number;
  const pictures: Bytes[] = [];
  const facts: Bytes[] = [];
  let at = from;
  const drawn = shapes.map(({ picture }, number) => {
    const settings: Bytes[] = [];
    if (picture !== undefined) {
      const bytes = drawPicture(picture);
      pictures.push(bytes);
      facts.push(record(0x62, 0xf007, fillPlaces(36, { 20: bytes.length, 28: at })));
      at += bytes.length;
      settings.push(joinAll(little(0x4104, 2), little(pictures.length)));
    }
    return record(
      0xf,
      0xf004,
      record(0x4b2, 0xf00a, little(idOf(number)), little(0)),
      record(settings.length * 16 + 3, 0xf00b, ...settings),
    );
  });
  const places = [...shapes.map((shape) => shape.at), shapes.at(-1)?.at ?? 0];
  return {
    places: joinAll(
      ...places.map((place) => little(place)),
      ...shapes.map((_, number) => fillPlaces(26, { 0: idOf(number) })),
    ),
    drawings: joinAll(
      record(0xf, 0xf000, record(0xf, 0xf001, ...facts)),
      Uint8Array.of(0),
      record(0xf, 0xf002, record(0xf, 0xf003, ...drawn)),
    ),
    pictures: joinAll(...pictures),
    idOf,
  };
}
