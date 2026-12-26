// Opens an EPUB. This is what the manifest loads when the first book is opened, and with it the zip package. From here the
// way of a book can be read from top to bottom: archive, lock, container, package document, publication.
import type { BookFile, BookOpener, Publication, Result } from "@app/core/contracts";
import {
  type Archive,
  createPublication,
  decodeText,
  failDamaged,
  failLocked,
  failTooLarge,
  type MarkupElement,
  openArchive,
  readMarkup,
} from "@app/engines/books";
import { createChapters } from "./chapters.ts";
import { describeEpub, type EpubDescription } from "./describe-epub.ts";
import { findLock } from "./find-lock.ts";
import { keepHeld } from "./held-files.ts";
import { EPUB_LIMITS } from "./limits.ts";
import { findPackagePath, type PackageDocument, readPackage } from "./package-document.ts";
import { collectPictures, findCover } from "./pictures.ts";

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
  return describeBook(archive.value, keepHeld(archive.value, listed.value));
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

/** @param listed - Only what the archive holds, see `keepHeld`. */
function describeBook(archive: Archive, listed: PackageDocument): Result<Publication> {
  if (listed.spine.length === 0) {
    return failDamaged("The package document names no chapter that is there.");
  }
  const said: EpubDescription = describeEpub(listed.metadata);
  const pictures = collectPictures(archive, listed);
  const description = { format: "epub", ...said, cover: findCover(pictures, listed) };
  const chapters = createChapters({ archive, listed, pictures, language: said.language });
  return {
    ok: true,
    value: createPublication(description, { ...chapters, loadPicture: pictures.load }),
  };
}
