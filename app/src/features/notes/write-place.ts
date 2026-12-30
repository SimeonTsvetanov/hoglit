// Where in a book a note is, and since when, as one line for the lists and the file.
import type { AppLanguage } from "@app/core/contracts";
import type { KeptNote } from "@app/core/notes";
import { chapterAt, heardAt, type KnownBooks, pageAt } from "../../shell/reading/index.ts";
import { writeClock } from "../../shell/sound/index.ts";
import { fillText } from "../../shell/words/index.ts";

/** How it is written. */
export interface PlaceWriting {
  readonly known: KnownBooks;
  readonly language: AppLanguage;
  /** The text for the number of a page, such as "Page {page}". */
  readonly page: string;
  /** The text for a chapter of a recording that has no title, such as "Chapter {number}". */
  readonly chapter: string;
}

/** Writes "Chapter 3 · 24 December 2026", with the page in a comic and the time in a recording, or only the day when nothing else is known. */
export function writePlace(
  { madeAt, editionId, from }: KeptNote,
  { known, language, page, chapter }: PlaceWriting,
): string {
  const day = new Intl.DateTimeFormat(language, { dateStyle: "long" }).format(madeAt);
  const heard = heardAt(editionId, from, known);
  if (heard !== undefined) {
    const { title, number, seconds } = heard;
    const numbered = number === undefined ? "" : fillText(chapter, { number: String(number) });
    return [title || numbered, writeClock(seconds), day].filter((part) => part !== "").join(" · ");
  }
  const number = pageAt(editionId, from, known);
  return [
    chapterAt(editionId, from, known),
    number === undefined ? undefined : fillText(page, { page: String(number) }),
    day,
  ]
    .filter((part) => part !== undefined)
    .join(" · ");
}
