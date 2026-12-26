// What a MOBI says of itself: its title, its authors and its language. It is given as it stands in the file; `core.library` makes it
// fit to be shown.
import type { Bytes, Publication } from "@app/core/contracts";
import { readHtml, textOf } from "@app/engines/books";
import { languageOf } from "./languages.ts";
import { DETAIL, type MobiHeader } from "./read-header.ts";

/** The part of a publication that this file finds. */
export type MobiDescription = Pick<Publication, "title" | "authors" | "language">;

/** Reads the details of a book. */
export function describeMobi({ details, title, locale, encoding }: MobiHeader): MobiDescription {
  const decoder = new TextDecoder(encoding);
  // Some programs write "&amp;" there.
  const read = (bytes: Bytes): string => textOf(readHtml(decoder.decode(bytes))).trim();
  const textsOf = (detail: number): readonly string[] =>
    (details.get(detail) ?? []).map((bytes) => read(bytes)).filter((text) => text !== "");
  const [ownTitle = read(title)] = textsOf(DETAIL.title);
  const [language = languageOf(locale)] = textsOf(DETAIL.language);
  return {
    title: ownTitle,
    // Several authors stand in one line, or in a line each.
    authors: textsOf(DETAIL.author).flatMap((line) => line.split(/\s*[;&]\s*/).filter(Boolean)),
    language,
  };
}
