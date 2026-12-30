// The first way through a book that is converted: how its chapters are cut, which links and pictures are in them, and where each
// id stands. Nothing of the text is kept.
import type { Publication, Result } from "@app/core/contracts";
import { countCharacters } from "@app/core/text";
import { type BookElement, elementsOf, isGap, textIn } from "../tree/node.ts";
import { splitChapter } from "../tree/split-chapter.ts";
import { idsIn, tidyChapter } from "../tree/tidy-chapter.ts";

/** A chapter of the new book: all of an old one, or a part of a very long one. */
export interface Piece {
  /** The number of the old chapter. */
  readonly source: number;
  /** Which part of it this is. */
  readonly index: number;
  /** How many characters of the old chapter stand before it. */
  readonly from: number;
  readonly ids: ReadonlySet<string>;
}

/** What was found. */
export interface FirstLook {
  readonly pieces: readonly Piece[];
  readonly links: ReadonlySet<string>;
  readonly pictures: ReadonlySet<string>;
  /** The picture of the first chapter when that is all it has. */
  readonly onlyPicture: string | undefined;
}

/** How a long reading is followed and stopped. */
export interface Reading {
  /** Hears after each chapter how many of how many are read. */
  readonly onChapter: (done: number, all: number) => void;
  readonly signal: AbortSignal;
}

/** Reads one chapter of the old book, clean and cut into its parts. */
export async function readPieces(
  book: Publication,
  chapter: number,
): Promise<
  Result<{ readonly bodies: readonly BookElement[]; readonly styles: readonly string[] }>
> {
  const read = await book.loadChapter(chapter);
  if (!read.ok) return read;
  const { html, styles } = read.value;
  return { ok: true, value: { bodies: splitChapter(tidyChapter(html)), styles } };
}

/** Goes through the whole book. After a stop the answer is of no use. */
export async function lookThrough(
  book: Publication,
  { onChapter, signal }: Reading,
): Promise<Result<FirstLook>> {
  const links = new Set<string>();
  const pictures = new Set<string>();
  const pieces: Piece[] = [];
  let onlyPicture: string | undefined;
  for (let source = 0; source < book.chapterCount && !signal.aborted; source += 1) {
    const read = await readPieces(book, source);
    if (!read.ok) return read;
    let from = 0;
    for (const [index, body] of read.value.bodies.entries()) {
      collectNames(body, { links, pictures });
      pieces.push({ source, index, from, ids: idsIn(body) });
      from += countCharacters(textIn(body));
    }
    if (source === 0) onlyPicture = onlyPictureOf(read.value.bodies);
    onChapter(source + 1, book.chapterCount);
  }
  return { ok: true, value: { pieces, links, pictures, onlyPicture } };
}

function collectNames(
  body: BookElement,
  { links, pictures }: { readonly links: Set<string>; readonly pictures: Set<string> },
): void {
  for (const { attributes } of elementsOf(body)) {
    const [link, picture] = [attributes.get("data-link"), attributes.get("data-picture")];
    if (link !== undefined) links.add(link);
    if (picture !== undefined) pictures.add(picture);
  }
}

function onlyPictureOf([body, ...further]: readonly BookElement[]): string | undefined {
  if (body === undefined || further.length > 0 || !isGap(textIn(body))) return undefined;
  const names = [...elementsOf(body)].flatMap(
    ({ attributes }) => attributes.get("data-picture") ?? [],
  );
  return names.length === 1 ? names[0] : undefined;
}
