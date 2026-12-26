// Opens a comic: pictures in an archive, in the order of their names. From here the way of a comic can be read from top to bottom: its
// files, its pages, what it says of itself, the publication. A page is a chapter that holds one picture and no text.
import {
  type BookFile,
  type BookOpener,
  type Bytes,
  charactersOf,
  measurePicture,
  type Picture,
  type Publication,
  type Result,
} from "@app/core/contracts";
import {
  createPublication,
  decodeText,
  failDamaged,
  failNotUnpacked,
  failTooLarge,
  findEncoding,
  findPictureType,
  makeChapter,
  makeElement,
  openArchive,
  readMarkup,
} from "@app/engines/books";
import { type ComicInfo, NO_INFO, readComicInfo } from "./comic-info.ts";
import { COMIC_LIMITS, MOST_POINTS } from "./limits.ts";
import { type ComicChapter, listFolders, listPages } from "./list-pages.ts";
import { openPacked } from "./packed/open-packed.ts";
import type { PageFiles } from "./page-files.ts";
import { openTar } from "./read-tar.ts";

/** Opens comics in a ZIP, a RAR, a 7z and a tar. */
export const comicOpener: BookOpener = { open: openComic };

async function openComic(file: BookFile): Promise<Result<Publication>> {
  const files = await openFiles(file);
  if (!files.ok) return files;
  const pages = listPages(files.value.paths);
  const info =
    pages.length === 0
      ? failNotUnpacked("The archive holds no page.")
      : await findInfo(files.value);
  if (info.ok) return { ok: true, value: publish(files.value, pages, info.value) };
  files.value.close?.();
  return info;
}

async function openFiles(file: BookFile): Promise<Result<PageFiles>> {
  const mark = await file.read(0, 2);
  if (!mark.ok) return mark;
  const letters = charactersOf(mark.value);
  if (letters === "PK") return openArchive(file, COMIC_LIMITS);
  return letters === "Ra" || letters === "7z" ? openPacked(file) : openTar(file, COMIC_LIMITS);
}

/** A damaged note keeps no comic closed. */
async function findInfo({ paths, read }: PageFiles): Promise<Result<ComicInfo>> {
  const path = paths.find((one) => /(?:^|\/)ComicInfo\.xml$/i.test(one));
  if (path === undefined) return { ok: true, value: NO_INFO };
  const bytes = await read(path);
  if (bytes.ok) {
    const text = decodeText(bytes.value, findEncoding(bytes.value));
    return { ok: true, value: readComicInfo(readMarkup(text)) };
  }
  return bytes.error.code === "READER_FILE_DAMAGED" ? { ok: true, value: NO_INFO } : bytes;
}

function publish(files: PageFiles, pages: readonly string[], info: ComicInfo): Publication {
  const { title, authors, language, series, isRightToLeft, coverPage = 0 } = info;
  const cover = nameOf(coverPage < pages.length ? coverPage : 0);
  const loadPicture = async (name: string): Promise<Result<Picture>> => {
    const path = pages[Number(/^p(\d+)$/.exec(name)?.[1])];
    if (path === undefined) throw new Error(`The comic gave no picture the name "${name}".`);
    const bytes = await files.read(path);
    return bytes.ok ? toPicture(bytes.value) : bytes;
  };
  const description = { format: "comic", title, authors, language, series, cover };
  const publication = createPublication<number>(description, {
    chapterCount: pages.length,
    readChapter: (page) => Promise.resolve({ ok: true, value: writePage(page, info) }),
    readLists: () => Promise.resolve({ ok: true, value: listContents(pages, info) }),
    goalAt: (page) => ({ chapter: page, id: "" }),
    loadPicture,
  });
  return {
    ...publication,
    fixedPages: {
      direction: isRightToLeft ? "rtl" : "ltr",
      draw: (page) => publication.loadPicture(nameOf(page)),
    },
    close: () => {
      publication.close();
      files.close?.();
    },
  };
}

const nameOf = (page: number): string => `p${String(page)}`;

function writePage(page: number, { language = "" }: ComicInfo) {
  const picture = makeElement("img", { src: nameOf(page) });
  return makeChapter(makeElement("html", {}, [makeElement("body", {}, [picture])]), {
    language,
    pictureAt: (address) => address,
    goalAt: () => undefined,
  });
}

function listContents(pages: readonly string[], { chapters }: ComicInfo) {
  const named = chapters.filter(({ page }) => page < pages.length);
  const listed: readonly ComicChapter[] = named.length > 0 ? named : listFolders(pages);
  return {
    contents: listed.map(({ title, page }) => ({ title, depth: 0, address: page })),
    printedPages: [],
  };
}

/** What the bytes are and not what the name says: many a "page.jpg" is a WebP. */
function toPicture(bytes: Bytes): Result<Picture> {
  const mediaType = findPictureType(bytes);
  if (mediaType === undefined) return failDamaged("The page is no picture.");
  const { width = 0, height = 0 } = measurePicture(bytes) ?? {};
  if (width * height > MOST_POINTS) {
    return failTooLarge(`The page has ${String(width)} by ${String(height)} points.`);
  }
  return { ok: true, value: { bytes, mediaType } };
}
