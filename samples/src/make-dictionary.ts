// Makes a dictionary in the form of StarDict while a test runs. The script that makes the English dictionary of the app uses it too.
import { constants, crc32, deflateRawSync, gzipSync } from "node:zlib";

/** A word and its text. */
export interface DictionaryWord {
  readonly word: string;
  readonly text: string;
  /** Other words that lead to this one. */
  readonly others?: readonly string[];
}

/** How it is written. */
export interface DictionaryForm {
  readonly name: string;
  /** The letters of StarDict for the pieces of a text. Without them each text has to begin with its own. */
  readonly types?: string;
  /** Whether the texts are packed in pieces, as `dictzip` does it, or as a whole. */
  readonly packing?: "pieces" | "gzip";
}

const encoder = new TextEncoder();

function join(parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> {
  return new Uint8Array(Buffer.concat(parts));
}

/** A number as StarDict writes it: four bytes, the largest first. */
function long(number: number): Uint8Array {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, number);
  return bytes;
}

/** As `dictzip` cuts it. */
const PIECE = 58_315;

/** Packs a text in pieces, so that each can be unpacked for itself. */
function writePieces(text: Uint8Array): Uint8Array<ArrayBuffer> {
  const pieces: Uint8Array[] = [];
  for (let at = 0; at < text.length; at += PIECE) {
    const finishFlush = constants.Z_FULL_FLUSH;
    pieces.push(deflateRawSync(text.subarray(at, at + PIECE), { level: 9, finishFlush }));
  }
  const field = new DataView(new ArrayBuffer(10 + 2 * pieces.length));
  field.setUint16(0, 0x52_41); // "RA"
  field.setUint16(2, 6 + 2 * pieces.length, true);
  field.setUint16(4, 1, true);
  field.setUint16(6, PIECE, true);
  field.setUint16(8, pieces.length, true);
  for (const [i, { length }] of pieces.entries()) field.setUint16(10 + 2 * i, length, true);
  const head = new DataView(new ArrayBuffer(12));
  head.setUint32(0, 0x1f_8b_08_04); // a gzip, packed with deflate, with an extra field
  head.setUint16(10, field.byteLength, true);
  const end = new DataView(new ArrayBuffer(8));
  end.setUint32(0, crc32(text), true);
  end.setUint32(4, text.length, true);
  const [first, extra, last] = [head, field, end].map(({ buffer }) => new Uint8Array(buffer));
  return join([
    ...[first, extra].filter((part) => part !== undefined),
    ...pieces,
    new Uint8Array([3, 0]), // an empty last piece
    ...(last === undefined ? [] : [last]),
  ]);
}

/** Writes the files of a dictionary, by the endings of their names. The words come in the order of the program StarDict. */
export function makeStarDict(
  words: readonly DictionaryWord[],
  { name, types, packing }: DictionaryForm,
): ReadonlyMap<string, Uint8Array<ArrayBuffer>> {
  const inOrder = words.toSorted((one, other) => orderOf(one.word, other.word));
  const list: Uint8Array[] = [];
  const texts: Uint8Array[] = [];
  let at = 0;
  for (const { word, text } of inOrder) {
    const bytes = encoder.encode(text);
    list.push(encoder.encode(`${word}\0`), long(at), long(bytes.length));
    texts.push(bytes);
    at += bytes.length;
  }
  const others = inOrder
    .flatMap(({ others: more = [] }, index) => more.map((word) => ({ word, index })))
    .toSorted((one, other) => orderOf(one.word, other.word));
  const [index, dict] = [join(list), join(texts)];
  const about = [
    "StarDict's dict ifo file",
    "version=2.4.2",
    `bookname=${name}`,
    `wordcount=${String(inOrder.length)}`,
    ...(others.length > 0 ? [`synwordcount=${String(others.length)}`] : []),
    `idxfilesize=${String(index.length)}`,
    ...(types === undefined ? [] : [`sametypesequence=${types}`]),
    "",
  ];
  const packed = packing === "pieces" ? writePieces(dict) : new Uint8Array(gzipSync(dict));
  return new Map([
    [".ifo", new Uint8Array(encoder.encode(about.join("\n")))],
    [".idx", index],
    packing === undefined ? [".dict", dict] : [".dict.dz", packed],
    ...(others.length > 0
      ? [
          [
            ".syn",
            join(others.flatMap(({ word, index: of }) => [encoder.encode(`${word}\0`), long(of)])),
          ] as const,
        ]
      : []),
  ]);
}

function orderOf(one: string, other: string): number {
  const [a, b] = [one.toLowerCase(), other.toLowerCase()];
  if (a !== b) return a < b ? -1 : 1;
  return one < other ? -1 : Number(one > other);
}
