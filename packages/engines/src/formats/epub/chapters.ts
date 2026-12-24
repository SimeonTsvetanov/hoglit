// The chapters of an open EPUB, as `Publication` gives them. Nothing of a chapter is kept: each is read from the archive
// when somebody asks. To read the code, go on with `chapter/read-chapter.ts`, which follows one from its file to its HTML.
import type { ChapterDocument, Outline, Publication, Result } from "@app/core/contracts";
import type { Archive } from "./archive.ts";
import { collectStyles } from "./chapter/collect-styles.ts";
import { readLinkName } from "./chapter/link-names.ts";
import { pointAt } from "./chapter/measure-text.ts";
import { type ChapterBook, readChapter, type ReadChapter } from "./chapter/read-chapter.ts";
import { countOutline } from "./contents/count-outline.ts";
import type { PackageDocument } from "./package-document.ts";
import type { Pictures } from "./pictures.ts";

/** The chapters of one book. */
export interface Chapters {
  readonly count: number;
  readonly countOutline: () => Promise<Result<Outline>>;
  readonly load: (chapter: number) => Promise<Result<ChapterDocument>>;
  readonly findLink: NonNullable<Publication["findLink"]>;
}

/** What the chapters are read from. */
interface ChapterSource {
  readonly archive: Archive;
  /** Only what the archive holds. */
  readonly listed: PackageDocument;
  readonly pictures: Pictures;
  readonly language: string | undefined;
}

/** Makes the chapters of a book. */
export function createChapters(source: ChapterSource): Chapters {
  const { archive, listed, pictures, language } = source;
  const { spine } = listed;
  const numbers = new Map(spine.map(({ path }, chapter) => [path, chapter]));
  const book: ChapterBook = {
    archive,
    language: language ?? "",
    pictureAt: ({ path }) => pictures.nameOf(archive.find(path) ?? ""),
    goalAt: ({ path, id }) => {
      const chapter = numbers.get(archive.find(path) ?? "");
      return chapter === undefined ? undefined : { chapter, id };
    },
  };
  const read = async (chapter: number): Promise<Result<ReadChapter>> => {
    const item = spine[chapter];
    if (item !== undefined) return readChapter(item, book);
    throw new Error(`The book has ${String(spine.length)} chapters and no ${String(chapter)}.`);
  };
  return {
    count: spine.length,
    countOutline: () => countOutline(book, listed),
    load: async (chapter) => {
      const found = await read(chapter);
      if (!found.ok) return found;
      const { file, html, ownStyles } = found.value;
      const path = spine[chapter]?.path ?? "";
      const styles = await collectStyles(file, { archive, path });
      if (!styles.ok) return styles;
      return { ok: true, value: { html, styles: [...styles.value, ...ownStyles] } };
    },
    findLink: async (name) => {
      const goal = readLinkName(name);
      if (goal === undefined) throw new Error(`The book gave no link the name "${name}".`);
      const found = await read(goal.chapter);
      return found.ok ? { ok: true, value: pointAt(goal, found.value) } : found;
    },
  };
}
