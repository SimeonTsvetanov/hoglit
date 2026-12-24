// Opens an EPUB. This is what the manifest loads when the first book is opened, and with it the zip package. From here the
// way of a book can be read from top to bottom: archive, lock, container, package document, publication.
import type { BookFile, BookOpener, Publication, Result } from "@app/core/contracts";
import { type Archive, openArchive } from "./archive.ts";
import { type Chapters, createChapters } from "./chapters.ts";
import { describeEpub, type EpubDescription } from "./describe-epub.ts";
import { failDamaged, failLocked, failTooLarge } from "./failures.ts";
import { findLock } from "./find-lock.ts";
import { keepHeld } from "./held-files.ts";
import { EPUB_LIMITS } from "./limits.ts";
import { decodeText } from "./markup/decode-text.ts";
import type { MarkupElement } from "./markup/markup.ts";
import { readMarkup } from "./markup/read-markup.ts";
import { findPackagePath, type PackageDocument, readPackage } from "./package-document.ts";
import { collectPictures, findCover, type Pictures } from "./pictures.ts";

const CONTAINER = "META-INF/container.xml";
const ENCRYPTION = "META-INF/encryption.xml";

/** Opens EPUB 2, EPUB 3 and KEPUB. */
export const epubOpener: BookOpener = { open: openEpub };

async function openEpub(file: BookFile): Promise<Result<Publication>> {
  const archive = await openArchive(file);
  if (!archive.ok) return archive;
  // Asked first, because in a locked book any other file may be noise, and "damaged" would be the wrong word for it.
  if (archive.value.find(ENCRYPTION) !== undefined) {
    const encryption = await readDocument(archive.value, ENCRYPTION);
    if (!encryption.ok) return encryption;
    const lock = findLock(encryption.value);
    if (lock !== undefined) return failLocked(lock);
  }
  const listed = await readPackageDocument(archive.value);
  if (!listed.ok) return listed;
  return createPublication(archive.value, keepHeld(archive.value, listed.value));
}

async function readPackageDocument(archive: Archive): Promise<Result<PackageDocument>> {
  const container = await readDocument(archive, CONTAINER);
  if (!container.ok) return container;
  const path = findPackagePath(container.value);
  if (path === undefined) return failDamaged(`${CONTAINER} names no package document.`);
  if (path.length > EPUB_LIMITS.packagePathLength) {
    return failTooLarge(`The path of its package document has ${String(path.length)} characters.`);
  }
  const document = await readDocument(archive, path);
  return document.ok ? { ok: true, value: readPackage(document.value, path) } : document;
}

/** Reads one of the files that say how the book is made. The chapters have a way of their own. */
async function readDocument(archive: Archive, path: string): Promise<Result<MarkupElement>> {
  const bytes = await archive.read(path, EPUB_LIMITS.documentBytes);
  return bytes.ok ? { ok: true, value: readMarkup(decodeText(bytes.value)) } : bytes;
}

/** What an open book holds: the ways to its chapters and pictures, but none of their bytes. */
interface BookParts {
  readonly chapters: Chapters;
  readonly pictures: Pictures;
}

/** @param listed - Only what the archive holds, see `keepHeld`. */
function createPublication(archive: Archive, listed: PackageDocument): Result<Publication> {
  if (listed.spine.length === 0) {
    return failDamaged("The package document names no chapter that is there.");
  }
  const said: EpubDescription = describeEpub(listed.metadata);
  const pictures = collectPictures(archive, listed);
  const chapters = createChapters({ archive, listed, pictures, language: said.language });
  const cover = findCover(pictures, listed);

  let parts: BookParts | undefined = { chapters, pictures };
  /** Throws once the book is closed. The callers are async, so the reader of the book sees a rejection. */
  const requireParts = (): BookParts => {
    if (parts === undefined) throw new Error("The book is closed. Open its file again.");
    return parts;
  };
  return {
    ok: true,
    value: {
      format: "epub",
      ...said,
      cover,
      chapterCount: chapters.count,
      countOutline: async () => requireParts().chapters.countOutline(),
      loadChapter: async (chapter) => requireParts().chapters.load(chapter),
      loadPicture: async (name) => requireParts().pictures.load(name),
      findLink: async (name) => requireParts().chapters.findLink(name),
      close: () => {
        parts = undefined;
      },
    },
  };
}
