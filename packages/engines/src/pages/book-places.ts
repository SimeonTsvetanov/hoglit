// The way between a place in a book and the piece that is shown: a `Locator` counts in the chapter of the file, and only this
// module knows that a long chapter is cut.
import type { Locator, PlaceStart, Result } from "@app/core/contracts";
import { findPlace, writeLocator } from "@app/core/locator";
import { LONG_WAY_BACK } from "./choose-place.ts";
import { nextLetter } from "./frame-text.ts";
import type { NearChapters, PieceInBook } from "./near-chapters.ts";
import type { ReadyPiece } from "./prepare-chapter.ts";

/**
 * Where a piece is shown from: a letter with which the page begins, an offset in the text of the piece, or its first or last
 * page.
 */
export type PageStart = number | "start" | "end";

/** A piece, and where it is shown from. */
export interface Opening {
  readonly at: PieceInBook;
  readonly from: PageStart;
}

/** How many letters may stand before a place that is shown with its sentence: more, and it could be on the next page. */
const SHORT_WAY_BACK = 200;

/**
 * Finds the piece and the letter of a place. Without a place it is the first letter of the book.
 *
 * @param begin - What the page begins with: the place, or the sentence around it.
 * @returns The failure of the publication when it cannot give the chapter.
 */
export async function findOpening(
  place: Locator | undefined,
  chapters: Pick<NearChapters, "get">,
  begin: PlaceStart = "place",
): Promise<Result<Opening>> {
  const chapter = place?.chapter ?? 0;
  const read = await chapters.get(chapter);
  if (!read.ok) return read;
  const pieces = read.value;
  const text = textOf(pieces);
  const wanted = nextLetter(
    text,
    place === undefined ? 0 : findLetter(place, begin, { text, pieces }),
  );

  const found = findPiece(pieces, wanted);
  if (found !== undefined) {
    const { index: piece, start } = found;
    return { ok: true, value: { at: { chapter, pieces, piece }, from: wanted - start } };
  }
  // Behind the last letter, or in a chapter that only has pictures.
  const [piece, from] = /\S/.test(text)
    ? ([pieces.length - 1, "end"] as const)
    : ([0, "start"] as const);
  return { ok: true, value: { at: { chapter, pieces, piece }, from } };
}

/** Writes down the place of a letter in a piece. */
export function writePlace({ chapter, pieces, piece }: PieceInBook, letter: number): Locator {
  const offset = textOf(pieces.slice(0, piece)).length + letter;
  return writeLocator(textOf(pieces), { chapter, offset });
}

/**
 * Returns the offset of a place in its chapter: exactly while its words are there, else that of a sentence near it, or of a
 * word when that sentence began far before it. With `"sentence"` it is the beginning of that sentence, unless it is far.
 */
function findLetter(
  place: Locator,
  begin: PlaceStart,
  { text, pieces }: { readonly text: string; readonly pieces: readonly ReadyPiece[] },
): number {
  const { offset, words } = findPlace(text, place);
  const isThere = words === "same" || words === "moved";
  if (isThere && begin === "place") return offset;
  const found = findPiece(pieces, offset);
  if (found === undefined) return offset;
  // It can have slipped into the middle of a word, with which no page should begin.
  const { piece, start } = found;
  const inPiece = offset - start;
  if (isThere) {
    const sentence = piece.findSentenceStart(inPiece);
    return start + (inPiece - sentence <= SHORT_WAY_BACK ? sentence : inPiece);
  }
  const isNear = (letter: number): boolean => inPiece - letter <= LONG_WAY_BACK;
  // A language without spaces has no such word: there the letter itself is good enough.
  const near = [piece.findSentenceStart(inPiece), findWordStart(piece.text, inPiece)].find(isNear);
  return start + (near ?? inPiece);
}

/** Returns the offset behind the last space before a letter. */
function findWordStart(text: string, letter: number): number {
  let start = letter;
  while (start > 0 && /\S/.test(text.charAt(start - 1))) start -= 1;
  return start;
}

/** A piece among those of its chapter. */
interface FoundPiece {
  readonly piece: ReadyPiece;
  readonly index: number;
  /** How many characters of the chapter stand before it. */
  readonly start: number;
}

/** Finds the piece in which a letter of the chapter stands. */
function findPiece(pieces: readonly ReadyPiece[], letter: number): FoundPiece | undefined {
  let start = 0;
  for (const [index, piece] of pieces.entries()) {
    if (letter < start + piece.text.length) return { piece, index, start };
    start += piece.text.length;
  }
  return undefined;
}

/** Returns the text of these pieces, one after another. */
export function textOf(pieces: readonly ReadyPiece[]): string {
  return pieces.map(({ text }) => text).join("");
}
