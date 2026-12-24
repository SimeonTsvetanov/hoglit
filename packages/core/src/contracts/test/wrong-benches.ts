// How a bench is made on which one thing is wrong. For the broken openers only.
import type { BookFile } from "../book-file.ts";
import type { BookOpener } from "../book-opener.ts";
import type { ContentsEntry, Outline } from "../edition.ts";
import type { ChapterDocument, Picture, Publication } from "../publication.ts";
import type { Result } from "../result.ts";
import { valueOf } from "./assertions.ts";
import { createTaleBench } from "./made-up-opener.ts";
import { loadTextOpener, type OpenerBench } from "./opener-kit.ts";

type Opened = Result<Publication>;

/** Creates a bench on which the opener answers otherwise than the sound one. */
export function answering(change: (opened: Opened, file: BookFile) => Opened): OpenerBench {
  const sound = createTaleBench().opens;
  const open: BookOpener["open"] = async (file) =>
    change(await (await loadTextOpener(sound)).open(file), file);
  return createTaleBench({ opener: () => Promise.resolve({ open }) });
}

/** Creates a bench on which the opener has the whole file in memory before it begins. */
export function readingAll(): OpenerBench {
  const sound = createTaleBench().opens;
  const open: BookOpener["open"] = async (file) => {
    const all = await file.read(0, file.size);
    return all.ok ? (await loadTextOpener(sound)).open(file) : all;
  };
  return createTaleBench({ opener: () => Promise.resolve({ open }) });
}

/** Replaces a part of a value, and leaves a failure as it is. */
const breaking = <Value>(
  result: Result<Value>,
  breakIt: (value: Value) => Partial<Value>,
): Result<Value> =>
  result.ok ? { ok: true, value: { ...result.value, ...breakIt(result.value) } } : result;

/** Creates a bench on which every opened book is wrong in one place. */
export const giving = (
  breakIt: (book: Publication, file: BookFile) => Partial<Publication>,
): OpenerBench => answering((opened, file) => breaking(opened, (book) => breakIt(book, file)));

/** Creates a bench on which every chapter is wrong in one place. */
export const givingChapters = (
  breakIt: (chapter: ChapterDocument) => Partial<ChapterDocument>,
): OpenerBench =>
  giving(({ loadChapter }) => ({
    loadChapter: async (chapter) => breaking(await loadChapter(chapter), breakIt),
  }));

/** Creates a bench on which every picture is wrong in one place. */
export const givingPictures = (breakIt: (picture: Picture) => Partial<Picture>): OpenerBench =>
  giving(({ loadPicture }) => ({
    loadPicture: async (name) => breaking(await loadPicture(name), breakIt),
  }));

/** Creates a bench on which every outline is wrong in one place. */
export const counting = (breakIt: (outline: Outline) => Partial<Outline>): OpenerBench =>
  giving(({ countOutline }) => ({
    countOutline: async () => breaking(await countOutline(), breakIt),
  }));

/** Creates a bench on which every entry of the contents is wrong in one place. */
export const misplacing = (wrong: Partial<ContentsEntry>): OpenerBench =>
  counting(({ contents }) => ({ contents: contents.map((entry) => ({ ...entry, ...wrong })) }));

/** Finds a link of the book, as `Publication` says it. */
type FindLink = NonNullable<Publication["findLink"]>;

/** Creates a bench on which every opened book finds its links in a wrong way. */
export function findingLinks(
  change: (findLink: FindLink, file: BookFile) => FindLink,
): OpenerBench {
  return giving(({ findLink }, file) =>
    findLink === undefined ? {} : { findLink: change(findLink, file) },
  );
}

/** Creates a bench on which every link leads to a place that is wrong in one part. */
export const misleading = (wrong: Partial<ContentsEntry>): OpenerBench =>
  findingLinks((findLink) => async (name) => breaking(await findLink(name), () => wrong));

/** Reads the file again before it answers, as a real engine does, but throws when that is not possible. */
async function rereading<Value>(file: BookFile, answer: () => Promise<Value>): Promise<Value> {
  valueOf(await file.read(0, 1), "a part of the file");
  return answer();
}

/** For each part of a book, a bench on which asking for it throws once the file is gone. */
export const THROWING_WHEN_GONE: Readonly<Record<string, OpenerBench>> = {
  outline: giving(({ countOutline }, file) => ({
    countOutline: () => rereading(file, countOutline),
  })),
  chapter: giving(({ loadChapter }, file) => ({
    loadChapter: (chapter) => rereading(file, () => loadChapter(chapter)),
  })),
  picture: giving(({ loadPicture }, file) => ({
    loadPicture: (name) => rereading(file, () => loadPicture(name)),
  })),
  link: findingLinks((findLink, file) => (name) => rereading(file, () => findLink(name))),
};
