// Where in a book a note is, and since when, as one line for the lists and the file.
import type { AppLanguage } from "@app/core/contracts";
import type { KeptNote } from "@app/core/notes";
import { chapterAt, type KnownBooks, pageAt } from "../../shell/reading/index.ts";
import { fillText } from "../../shell/words/index.ts";

/** How it is written. */
export interface PlaceWriting {
  readonly known: KnownBooks;
  readonly language: AppLanguage;
  /** The text for the number of a page, such as "Page {page}". */
  readonly page: string;
}

/** Writes "Chapter 3 · 24 December 2026", with the page in a comic, or only the day when nothing else is known. */
export function writePlace(
  { madeAt, editionId, from }: KeptNote,
  { known, language, page }: PlaceWriting,
): string {
  const number = pageAt(editionId, from, known);
  const day = new Intl.DateTimeFormat(language, { dateStyle: "long" }).format(madeAt);
  return [
    chapterAt(editionId, from, known),
    number === undefined ? undefined : fillText(page, { page: String(number) }),
    day,
  ]
    .filter((part) => part !== undefined)
    .join(" · ");
}
