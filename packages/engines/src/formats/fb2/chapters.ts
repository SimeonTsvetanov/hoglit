// The chapters of an open FB2. Of the text only the places of the chapters are kept: each is read from the file when somebody asks.
import type { BookFile, Result } from "@app/core/contracts";
import {
  type BookParts,
  type ContentsLine,
  decodeText,
  elementsIn,
  failTooLarge,
  makeChapter,
  makeElement,
  type MarkupElement,
  MOST_TEXT_BYTES,
  readMarkup,
} from "@app/engines/books";
import type { Chapter } from "./cut-chapters.ts";
import { type Fb2Description, idIn } from "./describe-fb2.ts";
import { FB2_STYLES } from "./fb2-styles.ts";
import type { PictureNames, Pictures } from "./pictures.ts";
import { nameSection, translateFb2 } from "./translate-fb2.ts";

/** What the chapters are read from. */
interface ChapterSource {
  readonly file: BookFile;
  readonly encoding: string;
  readonly said: Fb2Description;
  readonly pictures: Pictures;
  readonly chapters: readonly Chapter[];
  readonly contents: readonly ContentsLine<string>[];
  /** By the id of an element, the number of its chapter in `chapters`. */
  readonly ids: ReadonlyMap<string, number>;
}

/** Makes the chapters of a book, and what finds its contents. An address in it is the id of an element. */
export function createChapters({
  file,
  encoding,
  said,
  pictures,
  chapters,
  contents,
  ids,
}: ChapterSource): Omit<BookParts<string>, "loadPicture"> {
  const front = makeFront(said);
  const before = front === undefined ? 0 : 1;
  const goalAt = (id: string): { chapter: number; id: string } | undefined => {
    const chapter = ids.get(id) ?? findMadeUp(id, chapters);
    return chapter === undefined ? undefined : { chapter: chapter + before, id };
  };
  return {
    chapterCount: before + chapters.length,
    goalAt,
    readLists: () => Promise.resolve({ ok: true, value: { contents, printedPages: [] } }),
    readChapter: async (number) => {
      const chapter = chapters[number - before];
      const tree: Result<MarkupElement> =
        chapter === undefined
          ? { ok: true, value: front ?? makeElement("") }
          : await readTree(chapter, file, encoding);
      if (!tree.ok) return tree;
      const names = hasPicture(tree.value) ? await pictures.list() : NO_NAMES;
      if (!names.ok) return names;
      const made = makeChapter(tree.value, {
        language: said.language ?? "",
        pictureAt: (address) => names.value(idIn(address) ?? ""),
        goalAt: (address) => goalAt(idIn(address) ?? ""),
      });
      return { ok: true, value: made };
    },
    readStyles: () => Promise.resolve({ ok: true, value: [FB2_STYLES] }),
  };
}

/** Asked first, because the pictures of a book are looked for in the whole end of its file. */
const hasPicture = (chapter: MarkupElement): boolean => elementsIn(chapter, "img").length > 0;

const NO_NAMES: Result<PictureNames> = { ok: true, value: () => undefined };

/** Makes the page in front of the text: the cover, and what the book is about. None when the file has neither. */
function makeFront({ cover, annotation }: Fb2Description): MarkupElement | undefined {
  const picture = makeElement("image", { href: `#${cover ?? ""}` });
  const content = [...(cover === undefined ? [] : [picture]), ...(annotation ? [annotation] : [])];
  if (content.length === 0) return undefined;
  const page = makeElement("body", {}, content);
  return translateFb2(
    { ...makeElement(""), content: [page] },
    { firstSection: 0, depth: 0, isNotes: false },
  );
}

async function readTree(
  chapter: Chapter,
  file: BookFile,
  encoding: string,
): Promise<Result<MarkupElement>> {
  if (chapter.to - chapter.from > MOST_TEXT_BYTES) return failTooLarge("The chapter is too long.");
  const bytes = await file.read(chapter.from, chapter.to);
  if (!bytes.ok) return bytes;
  return { ok: true, value: translateFb2(readMarkup(decodeText(bytes.value, encoding)), chapter) };
}

/** Finds the chapter of a section by the id that `nameSection` made for it. */
function findMadeUp(id: string, chapters: readonly Chapter[]): number | undefined {
  const number = Number(/\d+$/.exec(id)?.[0] ?? Number.NaN);
  if (id !== nameSection(number)) return undefined;
  const chapter = chapters.findLastIndex(({ firstSection }) => firstSection <= number);
  return chapter === -1 ? undefined : chapter;
}
