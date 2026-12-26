// What an FB2 says of itself, in the part before its text.
import { attributeOf, elementsIn, type MarkupElement, textOf } from "@app/engines/books";

/** What stands in the description of a book. */
export interface Fb2Description {
  readonly title: string;
  readonly authors: readonly string[];
  readonly language: string | undefined;
  readonly series: { readonly name: string; readonly number: number | undefined } | undefined;
  /** The id of the picture on the cover. */
  readonly cover: string | undefined;
  /** What the book is about. */
  readonly annotation: MarkupElement | undefined;
}

/** Reads the description out of everything that stands before the first body. */
export function describeFb2(head: MarkupElement): Fb2Description {
  // `src-title-info` beside it speaks of the book in the language from which it was translated.
  const info = elementsIn(head, "title-info")[0] ?? { name: "", attributes: "", content: [] };
  const first = (name: string): MarkupElement | undefined => elementsIn(info, name)[0];
  const language = tidy(first("lang"));
  const cover = elementsIn(first("coverpage") ?? info, "image", ["annotation"])[0];
  return {
    title: tidy(first("book-title")),
    authors: elementsIn(info, "author")
      .map(nameOf)
      .filter((name) => name !== ""),
    language: language === "" ? undefined : language,
    series: seriesOf(first("sequence")),
    cover: cover && idIn(attributeOf(cover, "href")),
    annotation: first("annotation"),
  };
}

/** Returns the id to which an address in the same file leads, or `undefined` for an address out of it. */
export function idIn(address: string | undefined): string | undefined {
  const written = address?.trim() ?? "";
  return written.startsWith("#") && written.length > 1 ? written.slice(1) : undefined;
}

/** A name stands in up to three parts, and beside them, or alone, the one under which the author is known. */
function nameOf(author: MarkupElement): string {
  const parts = ["first-name", "middle-name", "last-name"].map((name) =>
    tidy(elementsIn(author, name)[0]),
  );
  const name = parts.filter((part) => part !== "").join(" ");
  return name === "" ? tidy(elementsIn(author, "nickname")[0]) : name;
}

function seriesOf(sequence: MarkupElement | undefined): Fb2Description["series"] {
  const name = (sequence && attributeOf(sequence, "name"))?.trim() ?? "";
  if (sequence === undefined || name === "") return undefined;
  const number = Number.parseFloat(attributeOf(sequence, "number") ?? "");
  return { name, number: Number.isFinite(number) && number > 0 ? number : undefined };
}

function tidy(element: MarkupElement | undefined): string {
  return element === undefined ? "" : textOf(element).replace(/\s+/g, " ").trim();
}
