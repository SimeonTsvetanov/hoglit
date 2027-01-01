// A DjVu as a row of pages. A file of one page is that page; in a larger one a list says where each part lies. Only the list is read when
// the book is opened, and each page when it is needed.
import { type BookFile, type Bytes, charactersOf, type Result } from "@app/core/contracts";
import { type ContentsLine, failDamaged, failNotUnpacked, failTooLarge } from "@app/engines/books";
import { MOST_BYTES_OF_LIST, MOST_BYTES_OF_PAGE, MOST_PAGES } from "../limits.ts";
import { b32 } from "./large-numbers.ts";
import { type Chunk, HEAD, readChunks } from "./read-chunks.ts";
import { readContents } from "./read-contents.ts";
import { isSpread, nameIn, type Part, readDirectory } from "./read-directory.ts";

/** An opened book. */
export interface DjvuDocument {
  readonly pageCount: number;
  /** Reads the chunks of a page, and in their places those that it has in common with others. */
  readonly readPage: (page: number) => Promise<Result<readonly Chunk[]>>;
  readonly contents: readonly ContentsLine<number>[];
}

/** Every file begins with this mark, and behind it stands one chunk that holds all others: its name, its length and its kind. */
const MARK = 4;
/** Before the chunks of a part: the name "FORM", its length and its kind. */
const HEAD_OF_PART = HEAD + 4;

/** Opens the file. */
export async function openDocument(file: BookFile): Promise<Result<DjvuDocument>> {
  const head = await readBetween(file, 0, MARK + HEAD_OF_PART);
  if (!head.ok) return head;
  const kind = charactersOf(head.value.subarray(MARK + HEAD));
  if (kind === "DJVU") {
    const page: Part = { names: [], isPage: true, from: MARK, to: file.size };
    return { ok: true, value: makeDocument(file, [page], []) };
  }
  if (kind !== "DJVM") return failDamaged(`The file holds "${kind}" and no book.`);
  return openParts(file);
}

async function openParts(file: BookFile): Promise<Result<DjvuDocument>> {
  const directory = await readChunkAt(file, MARK + HEAD_OF_PART);
  if (!directory.ok) return directory;
  if (directory.value.name !== "DIRM") return failDamaged("The list of the pages is missing.");
  const { bytes } = directory.value;
  if (isSpread(bytes)) return failNotUnpacked("Each page lies in a file of its own.");
  const parts = readDirectory(bytes, file.size);
  const pages = parts?.filter(({ isPage }) => isPage) ?? [];
  if (parts === undefined || pages.length === 0) return failDamaged("The book has no page.");
  if (pages.length > MOST_PAGES) return failTooLarge(`It has ${String(pages.length)} pages.`);
  const next = MARK + HEAD_OF_PART + HEAD + bytes.length;
  const outline = await readChunkAt(file, next + (next % 2));
  const contents =
    outline.ok && outline.value.name === "NAVM" ? readContents(outline.value.bytes, pages) : [];
  return { ok: true, value: makeDocument(file, parts, contents) };
}

function makeDocument(
  file: BookFile,
  parts: readonly Part[],
  contents: DjvuDocument["contents"],
): DjvuDocument {
  const pages = parts.filter(({ isPage }) => isPage);
  const byName = new Map(parts.flatMap((part) => part.names.map((name) => [name, part] as const)));
  /** Reads a part and those that it names, each once. */
  const gather = async (part: Part, seen: Set<Part>): Promise<Result<readonly Chunk[]>> => {
    seen.add(part);
    if (part.to - part.from > MOST_BYTES_OF_PAGE) return failTooLarge("A page is too large.");
    const bytes = await readBetween(file, part.from, part.to);
    if (!bytes.ok) return bytes;
    if (charactersOf(bytes.value.subarray(0, 4)) !== "FORM") {
      return failDamaged("A page does not lie where the list says.");
    }
    const all: Chunk[] = [];
    for (const chunk of readChunks(bytes.value, HEAD_OF_PART)) {
      const other = chunk.name === "INCL" ? byName.get(nameIn(chunk.bytes)) : undefined;
      if (chunk.name !== "INCL") all.push(chunk);
      if (other === undefined || seen.has(other)) continue;
      const shared = await gather(other, seen);
      if (!shared.ok) return shared;
      all.push(...shared.value);
    }
    return { ok: true, value: all };
  };
  return {
    pageCount: pages.length,
    readPage: async (page) => {
      const part = pages[page];
      return part === undefined ? failDamaged("No such page.") : gather(part, new Set());
    },
    contents,
  };
}

async function readChunkAt(file: BookFile, at: number): Promise<Result<Chunk>> {
  const head = await readBetween(file, at, at + HEAD);
  if (!head.ok) return head;
  const length = b32(head.value, 4);
  if (length > MOST_BYTES_OF_LIST) return failTooLarge(`A list has ${String(length)} bytes.`);
  const bytes = await readBetween(file, at + HEAD, at + HEAD + length);
  if (!bytes.ok) return bytes;
  return { ok: true, value: { name: charactersOf(head.value.subarray(0, 4)), bytes: bytes.value } };
}

/** Reads what the file has between two places. */
const readBetween = (file: BookFile, from: number, to: number): Promise<Result<Bytes>> =>
  file.read(Math.min(from, file.size), Math.min(to, file.size));
