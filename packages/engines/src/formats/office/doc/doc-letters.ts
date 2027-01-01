// The letters of a DOC. Word saved quickly: it left the text where it was, put what was new behind it, and wrote a list of pieces that says
// in which order they are read.
import type { Bytes } from "@app/core/contracts";
import { u16, u32, u8 } from "@app/engines/books";
import { decodePage, USUAL_PAGE } from "../rtf/rtf-letters.ts";
import type { Region } from "./doc-map.ts";
import { readPlaces, text16 } from "./numbers.ts";

/** Letters that stand together in the file. */
export interface LetterPiece {
  /** Which letters of the text these are. */
  readonly from: number;
  readonly to: number;
  /** Where in the stream the first one stands. */
  readonly place: number;
  /** 1 or 2 bytes for a letter. */
  readonly width: number;
  /** Settings that hold for the whole piece, as Word noted them when it saved quickly. */
  readonly settings: Bytes;
}

/** The whole text, and where it comes from. */
export interface DocLetters {
  /** All texts of the document in one line. A letter stands here at the place that the lists of the document name. */
  readonly text: string;
  /** Finds the piece of a letter. */
  readonly pieceAt: (at: number) => LetterPiece | undefined;
}

const NONE = new Uint8Array();
/** One bit says that the letters have one byte each. Their place is written twice as large then. */
const ONE_BYTE = 0x40_00_00_00;

/** Puts the pieces together. */
export function readDocLetters(main: Bytes, tables: Bytes, region: Region): DocLetters {
  const end = Math.min(tables.length, region.from + region.length);
  const settings: Bytes[] = [];
  let at = region.from;
  for (; at < end && u8(tables, at) === 1; at += 3 + u16(tables, at + 1)) {
    settings.push(tables.subarray(at + 3, at + 3 + u16(tables, at + 1)));
  }
  const list = readPlaces(tables, { from: at + 5, length: u32(tables, at + 1) }, 8);
  const pieces: LetterPiece[] = [];
  let text = "";
  list.things.forEach((thing, number) => {
    const written = u32(tables, thing + 2);
    const isOneByte = (written & ONE_BYTE) !== 0;
    const width = isOneByte ? 1 : 2;
    const place = isOneByte ? (written & ~ONE_BYTE) >>> 1 : written;
    const count = (list.places[number + 1] ?? 0) - (list.places[number] ?? 0);
    const length = Math.min(
      Math.max(0, count),
      Math.floor(Math.max(0, main.length - place) / width),
    );
    const change = u16(tables, thing + 6);
    pieces.push({
      from: text.length,
      to: text.length + length,
      place,
      width,
      settings: (change & 1) === 1 ? (settings[change >> 1] ?? NONE) : NONE,
    });
    text += isOneByte
      ? decodePage(main.subarray(place, place + length), USUAL_PAGE)
      : text16(main, place, length);
  });
  return { text, pieceAt: (letter) => findPart(pieces, letter) };
}

/** Finds the part in which a place lies. The parts stand in their order. */
export function findPart<Part extends { readonly from: number; readonly to: number }>(
  parts: readonly Part[],
  place: number,
): Part | undefined {
  let [low, high] = [0, parts.length - 1];
  while (low <= high) {
    const middle = (low + high) >> 1;
    const part = parts[middle];
    if (part === undefined) return undefined;
    if (place < part.from) high = middle - 1;
    else if (place >= part.to) low = middle + 1;
    else return part;
  }
  return undefined;
}
