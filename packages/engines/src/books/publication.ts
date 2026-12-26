// The publication that an engine gives out, made of the few things that only the engine of a format knows: what the file says of
// itself, and how to read one chapter, one picture and the lists.
import type { ChapterDocument, Picture, Publication, Result } from "@app/core/contracts";
import { type LinkGoal, nameLink, readLinkName } from "./chapter/link-names.ts";
import { pointAt } from "./chapter/measure-text.ts";
import { translateChapter } from "./chapter/translate-chapter.ts";
import { writeChapter, type WrittenChapter } from "./chapter/write-chapter.ts";
import { countOutline, type CountedBook } from "./contents/count-outline.ts";
import type { MarkupElement } from "./markup/markup.ts";

/** What a book says of itself. */
export type BookDescription = Pick<
  Publication,
  "format" | "title" | "authors" | "language" | "series" | "cover"
>;

/** A chapter that was read, with its measures. */
export interface ReadChapter extends WrittenChapter {
  /** The styles that stood in its elements. They count after all others. */
  readonly ownStyles: readonly string[];
  /** The tree of its file. */
  readonly file: MarkupElement;
}

/** What stands in a chapter for its addresses. */
export interface ChapterNames {
  /** The language of a chapter that names none. */
  readonly language: string;
  /** Returns the name of the picture at an address, or `undefined` when the book has none there. */
  readonly pictureAt: (address: string) => string | undefined;
  /** Returns where a link to an address leads, or `undefined` when no chapter is there. */
  readonly goalAt: (address: string) => LinkGoal | undefined;
}

/** Turns the tree of a chapter, as `readHtml` gives it, into HTML with its measures. */
export function makeChapter(
  file: MarkupElement,
  { language, pictureAt, goalAt }: ChapterNames,
): ReadChapter {
  const chapter = translateChapter(file, {
    pictureAt,
    linkTo: (address) => {
      const goal = goalAt(address);
      return goal && nameLink(goal);
    },
  });
  return { ...writeChapter(chapter, language), ownStyles: chapter.ownStyles, file };
}

/** The parts of a book, each read from its file when somebody asks for it. */
export interface BookParts<Address> extends Omit<CountedBook<Address>, "measure"> {
  /** Reads a chapter that the book has. Counting and showing both ask here, so what is counted is what is shown. */
  readonly readChapter: (chapter: number) => Promise<Result<ReadChapter>>;
  /** Reads the style sheets of a chapter without an address in them. Missing when the format has none. */
  readonly readStyles?: (
    chapter: ReadChapter,
    number: number,
  ) => Promise<Result<readonly string[]>>;
  /** Reads a picture anew each time. A name that the book did not give rejects. */
  readonly loadPicture: (name: string) => Promise<Result<Picture>>;
}

/** Makes the publication of a book. Once it is closed it holds nothing any more, and rejects every call. */
export function createPublication<Address>(
  description: BookDescription,
  opened: BookParts<Address>,
): Publication {
  let parts: BookParts<Address> | undefined = opened;
  /** Throws once the book is closed. The callers are async, so the reader of the book sees a rejection. */
  const requireParts = (): BookParts<Address> => {
    if (parts === undefined) throw new Error("The book is closed. Open its file again.");
    return parts;
  };
  const read = async (chapter: number): Promise<Result<ReadChapter>> => {
    const { chapterCount, readChapter } = requireParts();
    if (Number.isInteger(chapter) && chapter >= 0 && chapter < chapterCount) {
      return readChapter(chapter);
    }
    throw new Error(`The book has ${String(chapterCount)} chapters and no ${String(chapter)}.`);
  };
  return {
    ...description,
    chapterCount: opened.chapterCount,
    countOutline: async () => countOutline({ ...requireParts(), measure: read }),
    loadChapter: async (chapter) => {
      const { readStyles } = requireParts();
      const found = await read(chapter);
      if (!found.ok) return found;
      const styles = (await readStyles?.(found.value, chapter)) ?? NO_STYLES;
      return styles.ok ? { ok: true, value: writeDocument(found.value, styles.value) } : styles;
    },
    loadPicture: async (name) => requireParts().loadPicture(name),
    findLink: async (name) => {
      const goal = readLinkName(name);
      if (goal === undefined) throw new Error(`The book gave no link the name "${name}".`);
      const found = await read(goal.chapter);
      return found.ok ? { ok: true, value: pointAt(goal, found.value) } : found;
    },
    close: () => {
      parts = undefined;
    },
  };
}

const NO_STYLES: Result<readonly string[]> = { ok: true, value: [] };

function writeDocument(
  { html, ownStyles }: ReadChapter,
  styles: readonly string[],
): ChapterDocument {
  return { html, styles: [...styles, ...ownStyles] };
}
