// Which files of an EPUB hold its contents and its printed pages.
import type { Result } from "@app/core/contracts";
import type { Archive } from "../archive.ts";
import { isDamage } from "../failures.ts";
import { EPUB_LIMITS } from "../limits.ts";
import { decodeText } from "../markup/decode-text.ts";
import { readHtml, readMarkup } from "../markup/read-markup.ts";
import type { PackageDocument, PackageItem } from "../package-document.ts";
import type { BookAddress } from "../paths.ts";
import { type BookLists, type ContentsLine, readNavigation, readNcx } from "./read-contents.ts";

/**
 * Reads the lists of a book: from the page of EPUB 3 and, where that leads nowhere, from the file of EPUB 2.
 *
 * @param leads - Says whether a chapter of the book is at an address.
 * @returns Empty lists when the book has none, or only damaged ones. A failure only when the file of the book is out of reach.
 */
export async function findContents(
  archive: Archive,
  { items }: PackageDocument,
  leads: (address: BookAddress) => boolean,
): Promise<Result<BookLists>> {
  const all = [...items.values()];
  const candidates: readonly (readonly [PackageItem | undefined, ReadLists])[] = [
    [all.find(({ properties }) => properties.includes("nav")), readNavigationText],
    [all.find(isNcx), readNcxText],
  ];
  const isUseful = (lines: readonly ContentsLine[]): boolean =>
    lines.some(({ address }) => address !== undefined && leads(address));
  let found: BookLists = { contents: [], printedPages: [] };
  for (const [item, readLists] of candidates) {
    if (item === undefined) continue;
    const bytes = await archive.read(item.path, EPUB_LIMITS.textBytes);
    if (!bytes.ok && !isDamage(bytes.error)) return bytes;
    if (!bytes.ok) continue;
    const { contents, printedPages } = readLists(decodeText(bytes.value), item.path);
    found = {
      contents: isUseful(found.contents) ? found.contents : contents,
      printedPages: isUseful(found.printedPages) ? found.printedPages : printedPages,
    };
  }
  return { ok: true, value: found };
}

/** Reads the lists out of the text of a file. */
type ReadLists = (text: string, path: string) => BookLists;
const readNavigationText: ReadLists = (text, path) => readNavigation(readHtml(text), path);
const readNcxText: ReadLists = (text, path) => readNcx(readMarkup(text), path);

function isNcx({ mediaType, path }: PackageItem): boolean {
  return mediaType === "application/x-dtbncx+xml" || path.toLowerCase().endsWith(".ncx");
}
