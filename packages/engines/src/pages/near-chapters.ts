// The chapters around the reader, ready to be shown: the one he reads and at most the two beside it.
import type { Publication, Result, TurnWay } from "@app/core/contracts";
import { isBulgarianTag } from "@app/core/text";
import type { prepareChapter, ReadyPiece } from "./prepare-chapter.ts";

/** A piece and where in the book it stands. */
export interface PieceInBook {
  readonly chapter: number;
  readonly pieces: readonly ReadyPiece[];
  /** The number of the piece, from 0. */
  readonly piece: number;
}

/** Reads chapters and keeps those that are near. */
export interface NearChapters {
  /** How many the book has. */
  readonly count: number;
  /**
   * Returns the pieces of a chapter, at once when it was read ahead. A chapter that could not be read is tried anew the next
   * time.
   */
  readonly get: (chapter: number) => Promise<Result<readonly ReadyPiece[]>>;
  /** Reads a chapter ahead. A failure is not told: the reader hears of it when he goes there and it fails again. */
  readonly readAhead: (chapter: number) => void;
  /** Lets go of every chapter but this one and its neighbours. */
  readonly keepAround: (chapter: number) => void;
}

/** Creates an empty store of chapters. */
export function createNearChapters(
  {
    loadChapter,
    language,
    chapterCount,
  }: Pick<Publication, "loadChapter" | "language" | "chapterCount">,
  prepare: typeof prepareChapter,
): NearChapters {
  const chapters = new Map<number, Promise<Result<readonly ReadyPiece[]>>>();

  /** Bulgarian as soon as the letters of one chapter have said so: a book often names another language, or none. */
  let bookLanguage = language;

  const read = async (chapter: number): Promise<Result<readonly ReadyPiece[]>> => {
    const loaded = await loadChapter(chapter);
    if (!loaded.ok) return loaded;
    const pieces = prepare(loaded.value, bookLanguage);
    const found = pieces[0]?.language ?? "";
    if (isBulgarianTag(found)) bookLanguage = found;
    return { ok: true, value: pieces };
  };

  const get = async (chapter: number): Promise<Result<readonly ReadyPiece[]>> => {
    const reading = chapters.get(chapter) ?? read(chapter);
    chapters.set(chapter, reading);
    let isRead = false;
    try {
      const pieces = await reading;
      isRead = pieces.ok;
      return pieces;
    } finally {
      if (!isRead && chapters.get(chapter) === reading) chapters.delete(chapter);
    }
  };

  const readAhead = (chapter: number): void => {
    if (chapter >= chapterCount) return;
    get(chapter).catch(() => undefined); // because the same mistake comes again when he goes there, and is heard then
  };

  const keepAround = (chapter: number): void => {
    for (const kept of chapters.keys()) if (Math.abs(kept - chapter) > 1) chapters.delete(kept);
  };

  return { count: chapterCount, get, readAhead, keepAround };
}

/** Tells whether the book ends with this piece. */
export function isLastPiece(
  { chapter, pieces, piece }: PieceInBook,
  chapters: NearChapters,
): boolean {
  return chapter === chapters.count - 1 && piece === pieces.length - 1;
}

/**
 * Finds the piece beside this one, also in the next chapter or the one before.
 *
 * @returns Nothing at either end of the book, and a failure when the chapter there cannot be read.
 */
export async function findPieceBeside(
  from: PieceInBook,
  way: TurnWay,
  chapters: NearChapters,
): Promise<Result<PieceInBook | undefined>> {
  const step = way === "forward" ? 1 : -1;
  const piece = from.piece + step;
  if (piece >= 0 && piece < from.pieces.length) return { ok: true, value: { ...from, piece } };
  const chapter = from.chapter + step;
  if (chapter < 0 || chapter >= chapters.count) return { ok: true, value: undefined };
  const read = await chapters.get(chapter);
  if (!read.ok) return read;
  const pieces = read.value;
  return {
    ok: true,
    value: { chapter, pieces, piece: way === "forward" ? 0 : pieces.length - 1 },
  };
}
