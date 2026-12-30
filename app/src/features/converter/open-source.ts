// The book that is to be converted, out of a file of the reader or from the shelf, opened and looked into.
import type { BookFile, ModuleContext, Publication, Result } from "@app/core/contracts";
import { BOOK, describeBook, EDITION, FILE, shelfByLastUse } from "@app/core/library";
import type { Converter, Possible } from "@app/engines/convert";
import { loadConverter } from "@app/engines/convert";
import { storagePort, storedFilesPort } from "@app/platform/storage";
import { type BookOnItsWay, checkCover } from "../../shell/import/index.ts";

/** An opened book. Whoever has it closes its publication. */
export interface SourceBook extends BookOnItsWay, Possible {
  readonly authors: readonly string[];
  /** Whether it has pages whose pictures cannot go along, as a PDF with text. */
  readonly isTextAlone: boolean;
  readonly publication: Publication;
}

/** A book of the shelf whose file is on this device. */
export interface ShelfChoice {
  readonly id: string;
  readonly title: string;
  readonly authors: readonly string[];
}

/** A recording, for which there is no way yet. */
export const IS_SOUND = "sound";

/** The end of the name of a file, such as ".cbz" or ".fb2.zip". It would stand in the middle of the new name. */
const FILE_ENDING = /(\.fb2)?\.[a-z\d]{2,5}$/i;

/** Loads what converts books, or says that it did not come. */
export const fetchConverter = (): Promise<Result<Converter>> =>
  loadConverter().then(
    (value) => ({ ok: true, value }),
    (cause: unknown) => ({ ok: false, error: { code: "PART_NOT_SHOWN", cause } }),
  );

/** Lists the books that can be converted without asking for a file, the one that was added last first. */
export async function listShelf({ bodyOf }: ModuleContext): Promise<readonly ShelfChoice[]> {
  const storage = bodyOf(storagePort);
  const [books, editions, files] = await Promise.all([
    storage.list(BOOK),
    storage.list(EDITION),
    storage.list(FILE),
  ]);
  // The shelf is only the shorter way here: without it a file can still be chosen.
  if (!books.ok || !editions.ok || !files.ok) return [];
  const texts = editions.value.records.filter(({ medium }) => medium === "text");
  const here = new Set(files.value.records.map(({ id }) => id));
  const usable = new Set(texts.map(({ bookId }) => bookId).filter((id) => here.has(id)));
  const usableBooks = books.value.records.filter(({ id }) => usable.has(id));
  return shelfByLastUse(usableBooks, () => undefined);
}

/** Opens the file of a book on the shelf. */
export async function openFromShelf(
  context: ModuleContext,
  id: string,
): Promise<Result<SourceBook | typeof IS_SOUND>> {
  const [book, file] = await Promise.all([
    context.bodyOf(storagePort).read(BOOK, id),
    context.bodyOf(storedFilesPort).open(id),
  ]);
  if (!file.ok) return file;
  if (file.value === undefined) {
    return { ok: false, error: { code: "FILE_NOT_READ", cause: "The book has no file here." } };
  }
  const opened = await openSource(context, file.value, "");
  if (!opened.ok || opened.value === IS_SOUND || !book.ok || book.value === undefined) {
    return opened;
  }
  // The reader knows it by the name that it has on the shelf.
  const { title, authors } = book.value;
  return { ok: true, value: { ...opened.value, title, authors } };
}

/**
 * Opens a file and finds out what it can become.
 *
 * @param name - Of the file. It is the title of a book that says none.
 */
export async function openSource(
  context: ModuleContext,
  file: BookFile,
  name: string,
): Promise<Result<SourceBook | typeof IS_SOUND>> {
  if (file.size === 0) return { ok: false, error: { code: "FILE_EMPTY" } };
  const [opener, converter] = await Promise.all([context.openerOf(file), fetchConverter()]);
  if (!opener.ok) return opener;
  if (!converter.ok) return converter;
  if (opener.value.medium === "audio") return { ok: true, value: IS_SOUND };
  const opened = await opener.value.open(file);
  if (!opened.ok) return opened;
  const publication = opened.value;
  const possible = await converter.value.findPossible(publication);
  if (!possible.ok) {
    publication.close();
    return possible;
  }
  const { title, authors } = describeBook(publication, name.replace(FILE_ENDING, ""));
  const cover = await loadCover(publication);
  const isTextAlone = publication.fixedPages !== undefined && possible.value.nature === "text";
  const value = { title, authors, cover, isTextAlone, publication, ...possible.value };
  return { ok: true, value };
}

async function loadCover({ cover, loadPicture }: Publication): Promise<BookOnItsWay["cover"]> {
  if (cover === undefined) return undefined;
  const picture = await loadPicture(cover);
  return picture.ok ? checkCover(picture.value) : undefined;
}
