// Opens small made-up books, for the tests of chapters and contents.
import type { Publication } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { epubOpener } from "../opener.ts";
import { fileOf } from "@app/engines/books/kit";
import { type EpubParts, makeEpub } from "./epub-files.ts";

/** Opens a book that `makeEpub` packs. */
export async function openMade(parts: EpubParts): Promise<Publication> {
  return valueOf(await epubOpener.open(fileOf(makeEpub(parts))), "the made-up book");
}

/** Opens a book with these chapters, each the text of a whole file, and more lines and files when they are given. */
export function openChapters(
  chapters: Readonly<Record<string, string>>,
  { items = "", files = {} }: Pick<EpubParts, "items" | "files"> = {},
): Promise<Publication> {
  const names = Object.keys(chapters);
  const lines = names.map(
    (name) => `<item id="${name}" href="${name}" media-type="application/xhtml+xml"/>`,
  );
  const spine = names.map((name) => `<itemref idref="${name}"/>`).join("");
  const texts = Object.entries(chapters).map(([name, text]) => [`OEBPS/${name}`, text] as const);
  const list = `<manifest>${lines.join("")}${items}</manifest><spine>${spine}</spine>`;
  return openMade({ files: { "OEBPS/book.opf": list, ...Object.fromEntries(texts), ...files } });
}
