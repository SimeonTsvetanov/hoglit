// Opens a CHM: pages of HTML in an archive of its own. From here the way of a book can be read from top to bottom: its files, what it says
// of itself, its contents, the order of its pages, the publication.
import type { BookFile, BookOpener, Bytes, Publication, Result } from "@app/core/contracts";
import {
  type BookAddress,
  collectPictures,
  type ContentsLine,
  createPublication,
  decodeText,
  failDamaged,
  guessEncoding,
  isDamage,
  makePages,
  MOST_TEXT_BYTES,
  readHtml,
} from "@app/engines/books";
import { type ChmDescription, describeChm } from "./describe-chm.ts";
import { type ChmArchive, openChm } from "./open-chm.ts";
import { readContents, tidyAddress } from "./read-contents.ts";

/** Opens CHM. */
export const chmOpener: BookOpener = { open: openBook };

/** The list of contents, with the encoding in which it was written. */
interface FoundContents {
  readonly lines: readonly ContentsLine<BookAddress>[];
  readonly encoding: string | undefined;
}

async function openBook(file: BookFile): Promise<Result<Publication>> {
  const archive = await openChm(file);
  if (!archive.ok) return archive;
  const said = await describeChm(archive.value);
  if (!said.ok) return said;
  const contents = await findContents(archive.value, said.value);
  if (!contents.ok) return contents;
  const pages = orderPages(archive.value, said.value.firstPath, contents.value.lines);
  if (pages.length === 0) return failDamaged("It holds no page.");
  return { ok: true, value: publish(archive.value, said.value, { pages, ...contents.value }) };
}

/** A book without contents can be read, so a missing or damaged list is left out. */
async function findContents(
  archive: ChmArchive,
  { contentsPath, encoding }: ChmDescription,
): Promise<Result<FoundContents>> {
  const list = await archive.read(contentsPath, MOST_TEXT_BYTES);
  if (!list.ok) {
    return isDamage(list.error) ? { ok: true, value: { lines: [], encoding: undefined } } : list;
  }
  const found = guessEncoding(list.value, encoding);
  const lines = readContents(readHtml(decodeText(list.value, found)), contentsPath);
  return { ok: true, value: { lines, encoding: found } };
}

/** The first page, then those of the contents in their order, and then the ones that no line names: links lead there. */
function orderPages(
  { paths, find }: ChmArchive,
  first: string,
  lines: readonly ContentsLine<BookAddress>[],
): readonly string[] {
  const isPage = (path: string | undefined): path is string =>
    path !== undefined && /\.x?html?$/i.test(path);
  const listed = lines.map(({ address }) => find(address?.path ?? "")).filter(isPage);
  const opening = [find(first)].filter(isPage).filter((path) => !listed.includes(path));
  return [...new Set([...opening, ...listed, ...paths.filter(isPage)])];
}

const PICTURE_TYPES: ReadonlyMap<string, string> = new Map([
  ["jpg", "image/jpeg"],
  ["jpeg", "image/jpeg"],
  ["png", "image/png"],
  ["gif", "image/gif"],
  ["bmp", "image/bmp"],
  ["webp", "image/webp"],
  ["svg", "image/svg+xml"],
]);

function publish(
  archive: ChmArchive,
  said: ChmDescription,
  { pages, lines, encoding }: FoundContents & { readonly pages: readonly string[] },
): Publication {
  const decode = (bytes: Bytes): string => decodeText(bytes, guessEncoding(bytes, said.encoding));
  // A book in Cyrillic that says "English" was only made on an English computer.
  const isMistaken = said.encoding === undefined && encoding === "windows-1251";
  const language = isMistaken ? undefined : said.language;
  const files = archive.paths.map((path) => ({
    path,
    mediaType: PICTURE_TYPES.get(path.slice(path.lastIndexOf(".") + 1).toLowerCase()) ?? "",
  }));
  const description = { format: "chm", title: decode(said.title).trim(), authors: [], language };
  const parts = makePages({
    archive,
    pages,
    pictures: collectPictures(archive, files),
    language,
    tidyAddress,
    readLists: () => Promise.resolve({ ok: true, value: { contents: lines, printedPages: [] } }),
    readPage: async (path) => {
      const bytes = await archive.read(path, MOST_TEXT_BYTES);
      return bytes.ok ? { ok: true, value: readHtml(decode(bytes.value)) } : bytes;
    },
  });
  return createPublication(description, {
    ...parts,
    readStyles: async (chapter, number) => {
      const styles = await parts.readStyles?.(chapter, number);
      return styles?.ok === false ? styles : { ok: true, value: [...(styles?.value ?? []), PAGE] };
    },
  });
}

/**
 * The page of a help file was made for a small window: its letters are small, its paper is white, and its titles hang out into a margin
 * that a book does not have.
 */
const PAGE =
  "body { font: inherit; color: inherit; background: none; margin: 0; padding: 0; width: auto; } " +
  "h1, h2, h3, h4, h5, h6 { margin-left: 0; }";
