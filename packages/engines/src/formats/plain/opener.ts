// Opens a text without a format of its own. From here the way of a book can be read from top to bottom: its file, its kind, its blocks, its
// chapters, the publication. All of it stays in memory: a novel has a megabyte, and nothing in it says where to begin to read.
import type { BookFile, BookOpener, Publication, Result } from "@app/core/contracts";
import {
  createPublication,
  failDamaged,
  freeOfAddresses,
  makeChapter,
  makeElement,
} from "@app/engines/books";
import { cutBlocks } from "./cut-blocks.ts";
import { listContents, listTitles, mapIds } from "./list-titles.ts";
import { createOwnPictures } from "./own-pictures.ts";
import { PLAIN_STYLES } from "./plain-styles.ts";
import { readFile } from "./read-file.ts";
import { readLines } from "./read-lines.ts";
import { isMarkdown, readMarkdown } from "./read-markdown.ts";
import { isPage, readPage } from "./read-page.ts";
import { isSfb, readSfb } from "./read-sfb.ts";
import type { WrittenText } from "./written-text.ts";

/** Opens TXT, Markdown, HTML and SFB. */
export const plainOpener: BookOpener = { open: openPlain };

async function openPlain(file: BookFile): Promise<Result<Publication>> {
  const read = await readFile(file);
  if (!read.ok) return read;
  if (read.value.trim() === "") return failDamaged("There is no text in it.");
  return { ok: true, value: publish(readKind(read.value)) };
}

/** The kinds in the order in which they are asked: whatever is none of them is a plain text. */
function readKind(text: string): WrittenText {
  if (isPage(text)) return readPage(text);
  if (isSfb(text)) return readSfb(text);
  return isMarkdown(text) ? readMarkdown(text) : readLines(text);
}

function publish({ blocks, styles, language, ...said }: WrittenText): Publication {
  const { chapters, titles } = listTitles(cutBlocks(blocks));
  const ids = mapIds(chapters);
  const pictures = createOwnPictures();
  const goalAt = (id: string): { chapter: number; id: string } | undefined => {
    const chapter = ids.get(id);
    return chapter === undefined ? undefined : { chapter, id };
  };
  /** Only an address in the book itself begins with "#". */
  const goalOf = (address: string): ReturnType<typeof goalAt> =>
    address.startsWith("#") ? goalAt(address.slice(1)) : undefined;
  const lists = { contents: listContents(titles), printedPages: [] };
  const sheets = (styles ?? [PLAIN_STYLES]).map((sheet) => freeOfAddresses(sheet).css);
  return createPublication(
    { ...said, language, series: undefined, cover: undefined },
    {
      chapterCount: chapters.length,
      goalAt,
      readLists: () => Promise.resolve({ ok: true, value: lists }),
      readChapter: (number) => {
        const tree = makeElement("", {}, chapters[number] ?? []);
        const names = { language: language ?? "", pictureAt: pictures.nameOf, goalAt: goalOf };
        return Promise.resolve({ ok: true, value: makeChapter(tree, names) });
      },
      readStyles: () => Promise.resolve({ ok: true, value: sheets }),
      loadPicture: pictures.load,
    },
  );
}
