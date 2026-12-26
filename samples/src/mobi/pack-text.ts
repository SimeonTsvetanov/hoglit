// Packs the text of a MOBI in one of the three ways that there are. The packing is as simple as the format allows: a test needs a right
// file, not a small one.
import { fillHeader, join, writeNumber } from "./big-numbers.ts";

/** Every program cuts the text into pieces of this size. */
const PIECE = 4096;

/** A packed text, and the records with the tables that unpack it. */
export interface PackedText {
  /** The number of the packing. */
  readonly number: number;
  readonly pieces: readonly Uint8Array[];
  readonly tables: readonly Uint8Array[];
}

/** A way to pack a text. */
export type Packing = "none" | "palm" | "huffman";

/** Packs a text. */
export function packText(text: Uint8Array, packing: Packing): PackedText {
  const pieces = Array.from({ length: Math.ceil(text.length / PIECE) }, (_, index) =>
    text.subarray(index * PIECE, (index + 1) * PIECE),
  );
  if (packing === "none") return { number: 1, pieces, tables: [] };
  if (packing === "palm") return { number: 2, pieces: pieces.map(packPalm), tables: [] };
  return { number: 17480, pieces: pieces.map(packHuffman), tables: makeTables() };
}

/** Packs a letter behind a space as one byte, and a letter that comes ten times as one and its distance. */
function packPalm(piece: Uint8Array): Uint8Array {
  const packed: number[] = [];
  let at = 0;
  while (at < piece.length) {
    const byte = piece[at] ?? 0;
    const next = piece[at + 1] ?? 0;
    if (piece.length >= at + 11 && piece.subarray(at, at + 11).every((one) => one === byte)) {
      packed.push(...(byte < 0x80 ? [byte] : [1, byte]), 0x80, (1 << 3) | 7);
      at += 11;
    } else if (byte === 0x20 && next >= 0x40 && next < 0x80) {
      packed.push(next ^ 0x80);
      at += 2;
    } else {
      packed.push(...(byte >= 9 && byte < 0x80 ? [byte] : [1, byte]));
      at += 1;
    }
  }
  return Uint8Array.from(packed);
}

/** This phrase has the short number of nine zeros, and stands packed itself in the dictionary. */
const PHRASE = "the sea";
/** How many phrases one record of the dictionary holds: all single bytes. */
const ROOM_BITS = 8;

function packHuffman(piece: Uint8Array): Uint8Array {
  const letters = Buffer.from(piece).toString("latin1");
  const bits = letters
    .split(new RegExp(`(${PHRASE})`))
    .map((part) => (part === PHRASE ? "000000000" : bitsOf(part)))
    .join("");
  const bytes = bits.match(/.{1,8}/g) ?? [];
  // Ones behind the end are the beginning of no whole number.
  return Uint8Array.from(bytes, (byte) => Number.parseInt(byte.padEnd(8, "1"), 2));
}

const bitsOf = (letters: string): string =>
  Array.from(Buffer.from(letters, "latin1"), (byte) => byte.toString(2).padStart(8, "0")).join("");

/** Makes the tables. A byte is its own number of eight bits, but for 0, which no text has: with it the phrase begins. */
function makeTables(): readonly Uint8Array[] {
  const byBeginning = Array.from({ length: 256 }, (_, byte) =>
    writeNumber(byte === 0 ? 8 : (255 << 8) | 0x80 | 8),
  );
  const byLength = Array.from({ length: 32 }, (_, index) => {
    if (index + 1 < 9) return join(writeNumber(1), writeNumber(0));
    return join(writeNumber(0), writeNumber(256));
  });
  const head = fillHeader(24, { 4: 24, 8: 24, 12: 24 + 1024 });
  head.set(join("HUFF"));
  const bytes = Array.from({ length: 256 }, (_, number) => writePhrase([255 - number], false));
  const phrase = writePhrase(packHuffmanLetters(PHRASE), true);
  return [
    join(head, ...byBeginning, ...byLength),
    writeDictionary(bytes),
    writeDictionary([phrase]),
  ];
}

const packHuffmanLetters = (letters: string): readonly number[] => [
  ...Buffer.from(letters, "latin1"),
];

const writePhrase = (bytes: readonly number[], isPacked: boolean): Uint8Array =>
  join(writeNumber(bytes.length + (isPacked ? 0 : 0x8000), 2), Uint8Array.from(bytes));

function writeDictionary(phrases: readonly Uint8Array[]): Uint8Array {
  const head = fillHeader(16, { 4: 16, 8: 257, 12: ROOM_BITS });
  head.set(join("CDIC"));
  let at = phrases.length * 2;
  const places = phrases.map((phrase) => {
    const place = writeNumber(at, 2);
    at += phrase.length;
    return place;
  });
  return join(head, ...places, ...phrases);
}
