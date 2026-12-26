// Opens a text without a format of its own. From here the way of a book can be read from top to bottom: its file, its kind, its blocks, its
// chapters, the publication. All of it stays in memory: a novel has a megabyte, and nothing in it says where to begin to read.
import type { BookFile, BookOpener, Publication, Result } from "@app/core/contracts";
import { failDamaged, publishWritten, type WrittenText } from "@app/engines/books";
import { createOwnPictures } from "./own-pictures.ts";
import { readFile } from "./read-file.ts";
import { readLines } from "./read-lines.ts";
import { isMarkdown, readMarkdown } from "./read-markdown.ts";
import { isPage, readPage } from "./read-page.ts";
import { isSfb, readSfb } from "./read-sfb.ts";

/** Opens TXT, Markdown, HTML and SFB. */
export const plainOpener: BookOpener = { open: openPlain };

async function openPlain(file: BookFile): Promise<Result<Publication>> {
  const read = await readFile(file);
  if (!read.ok) return read;
  if (read.value.trim() === "") return failDamaged("There is no text in it.");
  return { ok: true, value: publishWritten(readKind(read.value), createOwnPictures()) };
}

/** The kinds in the order in which they are asked: whatever is none of them is a plain text. */
function readKind(text: string): WrittenText {
  if (isPage(text)) return readPage(text);
  if (isSfb(text)) return readSfb(text);
  return isMarkdown(text) ? readMarkdown(text) : readLines(text);
}
