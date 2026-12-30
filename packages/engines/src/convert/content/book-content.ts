// An opened book as the writers of all formats get it: clean chapters, the lines of the contents, and links that lead somewhere.
import type { ContentsEntry, Publication, Result, TextPoint } from "@app/core/contracts";
import { readLinkName } from "@app/engines/books";
import type { BookElement } from "../tree/node.ts";
import { anchorAt, placeAnchors } from "../tree/place-anchors.ts";
import { idToday } from "../tree/tidy-attributes.ts";
import { type FirstLook, lookThrough, type Piece, type Reading, readPieces } from "./first-look.ts";

/** A place in the new book. Without an id it is the beginning of the chapter. */
export interface Goal {
  /** The number of a chapter of the new book. */
  readonly chapter: number;
  readonly id: string | undefined;
}

/** A line of the contents. */
export interface ContentsLine extends Goal {
  readonly title: string;
  /** How deep it is nested, from 0. A line is never more than one step deeper than the one above it. */
  readonly depth: number;
}

/** One chapter of the new book, ready to be written. */
export interface Chapter {
  /** The element `body` with everything in it. */
  readonly body: BookElement;
  /** The style sheets of the publisher, in their order. */
  readonly styles: readonly string[];
}

/** The whole book. */
export interface BookContent {
  readonly about: Pick<Publication, "title" | "authors" | "language" | "series">;
  /** The name of the picture on the cover. Missing when the book has none. */
  readonly cover: string | undefined;
  /** Whether the first chapter is nothing but a picture. Then it is the page of the cover. */
  readonly beginsWithPicture: boolean;
  /** Which way the pages follow one another: `"rtl"` in a manga. */
  readonly direction: "ltr" | "rtl";
  /** How many chapters the new book has: a very long one of the old book has become several. */
  readonly chapterCount: number;
  readonly contents: readonly ContentsLine[];
  /** How many pictures stand in the text. */
  readonly pictureCount: number;
  /** Reads a chapter of the new book anew each time, so that a book of any length has one in memory. */
  readonly loadChapter: (chapter: number) => Promise<Result<Chapter>>;
  /** Returns where a link of a chapter leads, or `undefined` when it leads nowhere. */
  readonly goalOf: (link: string) => Goal | undefined;
}

/**
 * Goes through a book once, and says what a writer has to know before it writes the first chapter.
 *
 * @returns The content, `undefined` after a stop, or why the book cannot be read.
 */
export async function readContent(
  book: Publication,
  reading: Reading,
): Promise<Result<BookContent | undefined>> {
  const outline = await book.countOutline();
  if (!outline.ok) return outline;
  const look = await lookThrough(book, reading);
  if (!look.ok) return look;
  const goals = await findGoals(book, look.value, reading.signal);
  if (!goals.ok) return goals;
  if (reading.signal.aborted) return { ok: true, value: undefined };
  const { pieces, pictures, onlyPicture } = look.value;
  const { title, authors, language, series } = book;
  const entries = levelOut(outline.value.contents);
  const points = [...goals.value.points, ...entries].map((point) => placeOf(point, pieces));
  return {
    ok: true,
    value: {
      about: { title, authors, language, series },
      cover: book.cover ?? onlyPicture,
      beginsWithPicture: onlyPicture !== undefined,
      direction: "ltr",
      chapterCount: pieces.length,
      pictureCount: pictures.size,
      contents: entries.map((entry) => ({
        title: entry.title,
        depth: entry.depth,
        ...goalAt(placeOf(entry, pieces)),
      })),
      goalOf: (link) => goals.value.byLink.get(link),
      loadChapter: createLoader(book, pieces, points),
    },
  };
}

/** A letter of the new book. */
interface Place {
  readonly chapter: number;
  readonly charactersBefore: number;
}

function createLoader(
  book: Publication,
  pieces: readonly Piece[],
  points: readonly Place[],
): BookContent["loadChapter"] {
  // The parts of a long chapter are asked for one after another, and it is read once for all of them.
  let last: { readonly source: number; readonly read: ReturnType<typeof readPieces> } | undefined;
  return async (chapter) => {
    const piece = pieces[chapter];
    if (piece === undefined) throw new Error(`The new book has no chapter ${String(chapter)}.`);
    if (last?.source !== piece.source) {
      last = { source: piece.source, read: readPieces(book, piece.source) };
    }
    const read = await last.read;
    if (!read.ok) return read;
    const body = read.value.bodies[piece.index];
    if (body === undefined) throw new Error("A chapter was cut in another way than before.");
    const own = points.filter((point) => point.chapter === chapter && point.charactersBefore > 0);
    const placed = placeAnchors(
      body,
      own.map(({ charactersBefore }) => charactersBefore),
    );
    return { ok: true, value: { body: placed, styles: read.value.styles } };
  };
}

/** Finds a letter of the old book in the new one. */
function placeOf({ chapter, charactersBefore }: TextPoint, pieces: readonly Piece[]): Place {
  const at = pieces.findLastIndex(
    ({ source, from }) => source === chapter && from <= charactersBefore,
  );
  return { chapter: Math.max(0, at), charactersBefore: charactersBefore - (pieces[at]?.from ?? 0) };
}

const goalAt = ({ chapter, charactersBefore }: Place): Goal => ({
  chapter,
  id: charactersBefore === 0 ? undefined : anchorAt(charactersBefore),
});

/** Where the links lead, and the letters of the old book that need an id for it. */
interface Goals {
  readonly byLink: ReadonlyMap<string, Goal>;
  readonly points: readonly TextPoint[];
}

/** Most links lead to an element that is still there. For the others the book is asked for the letter, which reads a chapter. */
async function findGoals(
  book: Publication,
  { links, pieces }: FirstLook,
  signal: AbortSignal,
): Promise<Result<Goals>> {
  const byLink = new Map<string, Goal>();
  const points: TextPoint[] = [];
  for (const link of links) {
    if (signal.aborted) break;
    const goal = goalWithId(link, pieces);
    if (goal !== undefined) {
      byLink.set(link, goal);
      continue;
    }
    const point = await book.findLink?.(link);
    if (point === undefined) continue;
    if (!point.ok) return point;
    byLink.set(link, goalAt(placeOf(point.value, pieces)));
    points.push(point.value);
  }
  return { ok: true, value: { byLink, points } };
}

function goalWithId(link: string, pieces: readonly Piece[]): Goal | undefined {
  const goal = readLinkName(link);
  if (goal === undefined) return undefined;
  const id = goal.id === "" ? undefined : idToday(goal.id);
  const chapter = pieces.findIndex(
    ({ source, ids }) => source === goal.chapter && (id === undefined || ids.has(id)),
  );
  return chapter === -1 ? undefined : { chapter, id };
}

/** Leaves out lines without a title, and closes gaps in the depth: a list inside no line cannot be written. */
function levelOut(
  entries: readonly ContentsEntry[],
): readonly (TextPoint & Pick<ContentsLine, "title" | "depth">)[] {
  let above = -1;
  return entries.flatMap(({ title, depth, chapter, charactersBefore }) => {
    const shown = title.replaceAll(/\s+/g, " ").trim();
    if (shown === "") return [];
    above = Math.min(depth, above + 1);
    return [{ title: shown, depth: above, chapter, charactersBefore }];
  });
}
