// What each of the three readers gives to the opener.
import type { WrittenPictures, WrittenText } from "@app/engines/books";

/** A document that was read, with what its pictures come from. */
export interface OfficeText {
  readonly text: Omit<WrittenText, "styles">;
  readonly pictures: WrittenPictures;
}

/** What programs write as the author when nobody has told them a name. */
const NOBODY =
  /^(?:|user|admin|administrator|owner|author|unknown|(?:microsoft|windows|ms|office|microsoft office)[ -]?user|потребител|user\d+|python-docx)$/i;

/** Returns the authors that a document names. Several stand in one line, with ";" between them. */
export function authorsIn(line: string | undefined): readonly string[] {
  return (line ?? "")
    .split(";")
    .map((name) => name.replaceAll(/\s+/g, " ").trim())
    .filter((name) => !NOBODY.test(name));
}

/** A title that a program made of the name of a file says less than that name on the shelf. */
export function titleIn(line: string | undefined): string {
  const title = (line ?? "").replaceAll(/\s+/g, " ").trim();
  return /^(?:microsoft word\b.*|.*\.(?:docx?|odt|rtf)|untitled|без име|(?:document|документ) ?\d*)$/i.test(
    title,
  )
    ? ""
    : title;
}
