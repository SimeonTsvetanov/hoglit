// Opens a text without a format of its own. From here the way of a book can be read from top to bottom: its file, its kind, its blocks, its
// chapters, the publication. All of it stays in memory: a novel has a megabyte, and nothing in it says where to begin to read.
import {
  type BookFile,
  type BookOpener,
  charactersOf,
  FIRST_BYTES,
  type Publication,
  type Result,
} from "@app/core/contracts";
import { failDamaged, publishWritten, type WrittenText } from "@app/engines/books";
import { createOwnPictures } from "./own-pictures.ts";
import { readFile, readLetters } from "./read-file.ts";
import { readLines } from "./read-lines.ts";
import { isMarkdown, readMarkdown } from "./read-markdown.ts";
import { isPage, readPage } from "./read-page.ts";
import { isSfb, readSfb } from "./read-sfb.ts";
import { isSavedPage, readSavedPage } from "./saved-page/read-saved-page.ts";

/** Opens TXT, Markdown, HTML, MHTML and SFB. */
export const plainOpener: BookOpener = { open: openPlain };

async function openPlain(file: BookFile): Promise<Result<Publication>> {
  const read = await readFile(file);
  if (!read.ok) return read;
  if (isSavedPage(charactersOf(read.value.subarray(0, FIRST_BYTES)))) {
    const page = readSavedPage(read.value);
    return page.ok
      ? { ok: true, value: publishWritten(page.value.text, page.value.pictures) }
      : page;
  }
  const text = readLetters(read.value);
  if (text.trim() === "") return failDamaged("There is no text in it.");
  return { ok: true, value: publishWritten(readKind(text), createOwnPictures()) };
}

/** The kinds in the order in which they are asked: whatever is none of them is a plain text. */
function readKind(text: string): WrittenText {
  if (isPage(text)) return readPage(text);
  if (isSfb(text)) return readSfb(text);
  return isMarkdown(text) ? readMarkdown(text) : readLines(text);
}
