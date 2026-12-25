// Where in a book a note is, and since when, as one line for the lists and the file.
import type { AppLanguage } from "@app/core/contracts";
import type { KeptNote } from "@app/core/notes";

/** Writes "Chapter 3 · 24 December 2026", or only the day when the chapter has no title. */
export function writePlace(
  { madeAt }: KeptNote,
  chapter: string | undefined,
  language: AppLanguage,
): string {
  const day = new Intl.DateTimeFormat(language, { dateStyle: "long" }).format(madeAt);
  return chapter === undefined ? day : `${chapter} · ${day}`;
}
