// One file on its way to the shelf. The order of the steps is the whole point: whenever the app ends, the next start can
// tell what to finish and what to remove (left-arrivals.ts).
import type { Failure, ModuleContext } from "@app/core/contracts";
import type { GivenFile } from "@app/platform/files";
import { storedFilesPort } from "@app/platform/storage";
import { type NotedFile, noteFingerprint, noteRefusal, removeArrivals } from "./arrivals.ts";
import type { ImportOptions } from "./import-books.ts";
import type { ShelfAnswer } from "./put-on-shelf.ts";
import { type BookInFile, readBook } from "./read-book.ts";
import { shelveBook } from "./shelve-book.ts";
import type { BookTeller } from "./tell-progress.ts";
import { removeUnnamed } from "./unnamed-files.ts";
import { watchReading } from "./watch-reading.ts";

/** What comes with a file. */
interface OnItsWay {
  /** Hears what the book is, and how much of it is kept. */
  readonly teller?: Pick<BookTeller, "known" | "kept"> | undefined;
  /** What is known better than the file says it. */
  readonly called?: ImportOptions["called"];
}

/**
 * Brings one file to the shelf and sends `book.added` when it is a new book. Only for who holds the shelf.
 *
 * 1. Its arrival is written already, with the name of the file.
 * 2. The file is recognised and read. Nothing of a file that is no book is ever kept.
 * 3. The original is kept, and the arrival names its fingerprint; then the cover.
 * 4. The records are written, the one that says "every byte is there" last.
 * 5. The event is sent.
 * 6. The arrival is removed. That of a refused file says so and stays until the reader has the answer; one whose failure
 *    could not be taken back stays as it is, so that the next start can finish the book.
 */
export async function importFile(
  context: ModuleContext,
  noted: NotedFile,
  { teller, called }: OnItsWay = {},
): Promise<ShelfAnswer> {
  const { file, arrivalId, written } = noted;
  const said = written.ok ? await readOrRefuse(context, file) : written;
  const read = said.ok ? { ok: true as const, value: rename(said.value, called) } : said;
  if (read.ok) teller?.known({ title: read.value.description.title, cover: read.value.cover });
  const kept = teller?.kept;
  const watched = kept ? { ...noted, file: watchReading(file, kept) } : noted;
  const shelved: ShelfAnswer = read.ok ? await keepBook(context, watched, read.value) : read;
  if (shelved.ok) {
    await removeArrivals(context, [arrivalId]);
    return shelved;
  }
  if (!shelved.isHalfDone) await noteRefusal(context, noted);
  return { ...shelved, error: await tellSpace(context, file, shelved.error) };
}

const rename = (book: BookInFile, called: OnItsWay["called"]): BookInFile => ({
  ...book,
  description: { ...book.description, ...called },
});

/** Reads the book. A file on which an engine makes a mistake is refused like a damaged one: the others still have to come. */
async function readOrRefuse(
  context: ModuleContext,
  file: GivenFile,
): Promise<Awaited<ReturnType<typeof readBook>>> {
  try {
    return await readBook(context, file);
  } catch (cause: unknown) {
    console.error(
      "An engine ended on a file, and the reader is told that the file is damaged:",
      cause,
    );
    return { ok: false, error: { code: "READER_FILE_DAMAGED", cause } };
  }
}

/** Keeps the bytes and shelves the book. After a failure nothing of either is left, unless the answer says `isHalfDone`. */
async function keepBook(
  context: ModuleContext,
  noted: NotedFile,
  book: BookInFile,
): Promise<ShelfAnswer> {
  const original = await context.bodyOf(storedFilesPort).keep(noted.file);
  if (!original.ok) return original;
  const editionId = original.value.fingerprint;
  const named = await noteFingerprint(context, noted, editionId);
  const shelved: ShelfAnswer = named.ok ? await shelveBook(context, book, original.value) : named;
  if (!shelved.ok && !shelved.isHalfDone) {
    await removeUnnamed(context, [editionId], { except: [noted.arrivalId] });
  }
  return shelved;
}

/**
 * Adds to a full disk what the reader can weigh: how much this file needs and how much the app uses. Never how much is free,
 * because no browser says it (docs/adr/003-where-the-files-of-books-lie.md).
 */
async function tellSpace(
  context: ModuleContext,
  file: GivenFile,
  error: Failure,
): Promise<Failure> {
  if (error.code !== "STORAGE_FULL") return error;
  const used = await context.bodyOf(storedFilesPort).countBytes();
  if (!used.ok) return error;
  const values = { needed: file.size, used: used.value };
  return { code: "NO_SPACE_FOR_BOOK", values, cause: error.cause };
}
