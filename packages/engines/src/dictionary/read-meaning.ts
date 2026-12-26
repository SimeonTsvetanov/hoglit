// What stands in the texts of a dictionary for one word: one or more pieces, each with a letter that says how it is written.
import type { Bytes } from "@app/core/contracts";
import { type Line, readMarkedLines, readPlainLines } from "./lines.ts";

/** How a piece is written, by its letter in StarDict. What is not here is a sound, a picture or a list of files. */
const READERS: Readonly<Partial<Record<string, (text: string) => readonly Line[]>>> = {
  m: readPlainLines,
  l: readPlainLines,
  w: readPlainLines,
  n: readPlainLines,
  y: readSound,
  t: readSound,
  g: (text) => readMarkedLines(text, true),
  x: (text) => readMarkedLines(text, true),
  h: (text) => readMarkedLines(text, false),
  k: (text) => readMarkedLines(text, false),
};

/** How a word is spoken, in signs for it. */
function readSound(text: string): readonly Line[] {
  return text.trim() === "" ? [] : [[{ text: `[${text.trim()}]`, tone: "quiet" }]];
}

/**
 * Reads the pieces of a text.
 *
 * @param types - The letters of its pieces. Empty when each begins with its own.
 */
export function readMeaning(bytes: Bytes, types: string): readonly Line[] {
  const lines: Line[] = [];
  const decoder = new TextDecoder();
  let at = 0;
  for (let i = 0; at < bytes.length; i += 1) {
    if (types !== "" && i >= types.length) break;
    const letter = types === "" ? String.fromCharCode(bytes[at] ?? 0) : (types[i] ?? "");
    const from = types === "" ? at + 1 : at;
    const isLast = types !== "" && i === types.length - 1;
    const { begin, end, next } = findPiece(bytes, { from, isBinary: /[A-Z]/.test(letter), isLast });
    lines.push(...(READERS[letter]?.(decoder.decode(bytes.subarray(begin, end))) ?? []));
    at = next;
  }
  return lines;
}

interface WherePiece {
  readonly from: number;
  /** A capital letter: its length stands before it. Every other piece ends with a zero. */
  readonly isBinary: boolean;
  /** The last piece of a known list has neither. */
  readonly isLast: boolean;
}

function findPiece(bytes: Bytes, { from, isBinary, isLast }: WherePiece) {
  if (isLast) return { begin: from, end: bytes.length, next: bytes.length };
  if (isBinary) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    const length = from + 4 <= bytes.length ? view.getUint32(from) : 0;
    return { begin: from + 4, end: from + 4 + length, next: from + 4 + length };
  }
  const zero = bytes.indexOf(0, from);
  const end = zero === -1 ? bytes.length : zero;
  return { begin: from, end, next: end + 1 };
}
