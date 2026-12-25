// A note for tests, with what the test says of it.
import type { Locator } from "../../contracts/index.ts";
import type { KeptNote } from "../index.ts";

/** Returns a place so many characters into a chapter. */
export const placeAt = (chapter: number, charactersBefore: number): Locator => ({
  chapter,
  charactersBefore,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
});

/** Returns a yellow highlight at the beginning of a book, changed as the test wants. */
export const madeUpNote = (changes: Partial<KeptNote> = {}): KeptNote => ({
  id: "n1",
  version: 26,
  bookId: "walden",
  editionId: "walden",
  what: "highlight",
  from: placeAt(0, 0),
  to: placeAt(0, 9),
  quote: "The sea.",
  colour: "yellow",
  madeAt: 1,
  changedAt: 1,
  ...changes,
});
