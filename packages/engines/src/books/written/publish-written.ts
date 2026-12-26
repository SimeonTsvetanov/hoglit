// From a written text to a publication: its chapters, its contents, its notes and its links. All of it stays in memory: a novel has a
// megabyte, and nothing in it says where to begin to read.
import type { Picture, Publication, Result } from "@app/core/contracts";
import { freeOfAddresses } from "../chapter/style-addresses.ts";
import { makeElement } from "../markup/markup.ts";
import { createPublication, makeChapter } from "../publication.ts";
import { cutBlocks } from "./cut-blocks.ts";
import { listContents, listTitles, mapIds } from "./list-titles.ts";
import { placeNotes } from "./place-notes.ts";
import type { WrittenText } from "./written-text.ts";

/** Where the pictures of a text come from. */
export interface WrittenPictures {
  /** Returns the name of the picture at an address, the same for the same one, or `undefined` when there is none to show. */
  readonly nameOf: (address: string) => string | undefined;
  /** Reads a picture anew each time. A name that was not given out rejects. */
  readonly load: (name: string) => Promise<Result<Picture>>;
}

/** Makes the publication of a text. */
export function publishWritten(text: WrittenText, pictures: WrittenPictures): Publication {
  const { blocks, styles, notes, language, ...said } = text;
  const { chapters, titles } = listTitles(placeNotes(cutBlocks(blocks), notes));
  const ids = mapIds(chapters);
  const goalAt = (id: string): { chapter: number; id: string } | undefined => {
    const chapter = ids.get(id);
    return chapter === undefined ? undefined : { chapter, id };
  };
  /** Only an address in the book itself begins with "#". */
  const goalOf = (address: string): ReturnType<typeof goalAt> =>
    address.startsWith("#") ? goalAt(address.slice(1)) : undefined;
  const lists = { contents: listContents(titles), printedPages: [] };
  const sheets = styles.map((sheet) => freeOfAddresses(sheet).css);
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
