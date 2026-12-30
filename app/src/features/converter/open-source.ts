// The book that is to be converted, out of a file of the reader or from the shelf, opened and looked into.
import type {
  BookFile,
  ModuleContext,
  Publication,
  Result,
  SoundBook,
  SoundOpener,
} from "@app/core/contracts";
import type { Target } from "@app/core/convert";
import { BOOK, describeBook, EDITION, FILE, shelfByLastUse } from "@app/core/library";
import { loadConverter, loadSoundConverter } from "@app/engines/convert";
import type { GivenFile } from "@app/platform/files";
import { storagePort, storedFilesPort } from "@app/platform/storage";
import { type BookOnItsWay, checkCover, gatherBooks } from "../../shell/import/index.ts";

/** What every opened book has. */
interface AnySource extends BookOnItsWay {
  readonly authors: readonly string[];
  /** What it can become. Never empty. */
  readonly targets: readonly Target[];
  /** Whether other books were chosen with it. They are left alone: one book at a time. */
  readonly isOneOfMany?: boolean;
}

/** A book with pages. */
export interface PageSource extends AnySource {
  readonly medium: "text";
  /** Whether it has pages whose pictures cannot go along, as a PDF with text. */
  readonly isTextAlone: boolean;
  readonly publication: Publication;
}

/** A recording. */
export interface SoundSource extends AnySource {
  readonly medium: "audio";
  readonly file: BookFile;
  readonly sound: SoundBook;
}

/** An opened book. Whoever has it closes it with {@link closeSource}. */
export type SourceBook = PageSource | SoundSource;

/** Lets go of a book. */
export function closeSource(book: SourceBook): void {
  if (book.medium === "text") book.publication.close();
}

/** A book of the shelf whose file is on this device. */
export interface ShelfChoice {
  readonly id: string;
  readonly title: string;
  readonly authors: readonly string[];
  readonly medium: SourceBook["medium"];
}

/** A recording whose sound would have to be packed anew, such as FLAC: some of it would be lost. */
export const IS_UNCUT = "uncut";

/** The end of the name of a file, such as ".cbz" or ".fb2.zip". It would stand in the middle of the new name. */
const FILE_ENDING = /(\.fb2)?\.[a-z\d]{2,5}$/i;

/** Loads what converts books, or says that it did not come. */
export const fetchConverter = <Converter>(
  load: () => Promise<Converter>,
): Promise<Result<Converter>> =>
  load().then(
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
  const here = new Set(files.value.records.map(({ id }) => id));
  const mediumOf = new Map(editions.value.records.map(({ bookId, medium }) => [bookId, medium]));
  const usable = books.value.records.filter(({ id }) => here.has(id) && mediumOf.has(id));
  return shelfByLastUse(usable, () => undefined).map((book) => ({
    ...book,
    medium: mediumOf.get(book.id) ?? "text",
  }));
}

/** Opens the file of a book on the shelf. */
export async function openFromShelf(
  context: ModuleContext,
  id: string,
): Promise<Result<SourceBook | typeof IS_UNCUT>> {
  const [book, file] = await Promise.all([
    context.bodyOf(storagePort).read(BOOK, id),
    context.bodyOf(storedFilesPort).open(id),
  ]);
  if (!file.ok) return file;
  if (file.value === undefined) {
    return { ok: false, error: { code: "FILE_NOT_READ", cause: "The book has no file here." } };
  }
  const opened = await openSource(context, file.value, "");
  if (!opened.ok || opened.value === IS_UNCUT || !book.ok || book.value === undefined) {
    return opened;
  }
  // The reader knows it by the name that it has on the shelf.
  const { title, authors } = book.value;
  return { ok: true, value: { ...opened.value, title, authors } };
}

/** Opens what was picked. The files of one recording are one book, and of several books only the first is taken. */
export async function openPicked(
  context: ModuleContext,
  files: readonly GivenFile[],
): Promise<Result<SourceBook | typeof IS_UNCUT>> {
  const [first, ...others] = await gatherBooks(context, files);
  if (first === undefined) return { ok: false, error: { code: "FILE_EMPTY" } };
  const opened = await openSource(context, first.file, first.file.name);
  if (!opened.ok || opened.value === IS_UNCUT) return opened;
  return { ok: true, value: { ...opened.value, isOneOfMany: others.length > 0 } };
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
): Promise<Result<SourceBook | typeof IS_UNCUT>> {
  if (file.size === 0) return { ok: false, error: { code: "FILE_EMPTY" } };
  const [opener, converter] = await Promise.all([
    context.openerOf(file),
    fetchConverter(loadConverter),
  ]);
  if (!opener.ok) return opener;
  if (opener.value.medium === "audio") return openSound(opener.value, file, name);
  if (!converter.ok) return converter;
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
  const { targets } = possible.value;
  const value = { title, authors, cover, isTextAlone, publication, targets };
  return { ok: true, value: { medium: "text", ...value } };
}

async function openSound(
  opener: SoundOpener,
  file: BookFile,
  name: string,
): Promise<Result<SoundSource | typeof IS_UNCUT>> {
  const [opened, converter] = await Promise.all([
    opener.open(file),
    fetchConverter(loadSoundConverter),
  ]);
  if (!opened.ok) return opened;
  if (!converter.ok) return converter;
  const { value: sound } = opened;
  const targets = await converter.value.findSoundTargets(file, sound);
  if (!targets.ok) return targets;
  if (targets.value.length === 0) return { ok: true, value: IS_UNCUT };
  const { title, authors } = describeBook(sound, name.replace(FILE_ENDING, ""));
  const cover = sound.cover && checkCover(sound.cover);
  const value = { title, authors, cover, file, sound, targets: targets.value };
  return { ok: true, value: { medium: "audio", ...value } };
}

async function loadCover({ cover, loadPicture }: Publication): Promise<BookOnItsWay["cover"]> {
  if (cover === undefined) return undefined;
  const picture = await loadPicture(cover);
  return picture.ok ? checkCover(picture.value) : undefined;
}
