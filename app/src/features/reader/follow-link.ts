// What a tap on a link of the book does. The mark of a note shows the note on a sheet over the page, as an e-reader does, with
// the way to the place where it stands. Every other link leads to its place, and Back returns.
import type { Locator, Result, TappedLink, TextPoint } from "@app/core/contracts";
import { openScreen } from "../../shell/layers/index.ts";
import type { OpenBook } from "../../shell/reading/index.ts";
import { noteTextAt } from "./note-text.ts";

/** A note of the book that the reader has tapped. */
export interface BookNote {
  readonly bookId: string;
  readonly words: string;
  /** The language of its chapter, so that a screen reader says it right. It can be empty. */
  readonly language: string;
  /** Where it stands in the book. */
  readonly place: Locator;
}

/** The ways through the open book that a link needs. */
export interface LinkWays {
  readonly bookId: string;
  /** Says where a link leads. Nothing when the book has closed. Whoever gives it tells the reader of a failure. */
  readonly findLink: (name: string) => Promise<Result<TextPoint> | undefined>;
  readonly readText: OpenBook["readText"];
  /** Writes the place of a letter. */
  readonly placeOf: (point: TextPoint) => Locator;
  readonly goTo: OpenBook["goTo"];
}

let shown: BookNote | undefined;

/** Returns the note that was tapped last. `undefined` after a new start, for a sheet that the history brings back. */
export const shownNote = (): BookNote | undefined => shown;

/**
 * Follows a link that was tapped. It rejects when the book did not give the link its name, which is a mistake of the engine.
 */
export async function followLink({ name, isNoteMark }: TappedLink, ways: LinkWays): Promise<void> {
  const found = await ways.findLink(name);
  if (found?.ok !== true) return;
  const place = ways.placeOf(found.value);
  const words = isNoteMark ? await readNote(found.value, ways) : undefined;
  if (words === undefined) {
    ways.goTo(place);
    return;
  }
  shown = { bookId: ways.bookId, ...words, place };
  openScreen("sheet.book-note", { bookId: ways.bookId });
}

/** Reads the words at the goal. Nothing when none stand there, or the chapter cannot be read: the jump then says why. */
async function readNote(
  { chapter, charactersBefore }: TextPoint,
  { readText }: Pick<LinkWays, "readText">,
): Promise<Pick<BookNote, "words" | "language"> | undefined> {
  const text = await readText(chapter);
  if (!text.ok) return undefined;
  const words = noteTextAt(text.value, charactersBefore);
  return words === "" ? undefined : { words, language: text.value.language };
}
