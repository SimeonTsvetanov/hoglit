// What the last app has left on the way, when it ended in the middle of an import: a book whose file was kept whole is
// finished, the rest is removed and named to the reader.
import type { ErrorCode, Failure, ModuleContext, Result, Stored } from "@app/core/contracts";
import { BOOK, EDITION, FILE } from "@app/core/library";
import { storagePort, type StoredFile, storedFilesPort } from "@app/platform/storage";
import { noteFingerprint, removeArrivals } from "./arrivals.ts";
import type { ShelfAnswer } from "./put-on-shelf.ts";
import { readBook } from "./read-book.ts";
import { ARRIVAL, type Arrival } from "./records.ts";
import { claimShelf } from "./shelf-claim.ts";
import { shelveBook } from "./shelve-book.ts";
import { findUnnamed } from "./unnamed-files.ts";

/** Tells the reader of a failure that no screen has asked for. */
type TellReader = (failure: Failure) => void;

/**
 * What says nothing against the file: with a connection, a switch or some space, the same book gets in. So it stays on its
 * way, and the next start tries again.
 */
const PASSING: ReadonlySet<ErrorCode> = new Set([
  "ENGINE_NOT_LOADED",
  "FORMAT_OFF",
  "STORAGE_BLOCKED",
  "STORAGE_FULL",
]);

const NOTHING_TO_DO: Result<void> = { ok: true, value: undefined };

/**
 * Finishes or removes what an interrupted import has left, in the background. For the start of the app, `show-app.tsx`.
 *
 * @remarks
 * A file that ends the app each time it is read cannot end every start: it was read once before its bytes were kept.
 *
 * @param context - The context of `shell.import`.
 * @param tellReader - Hears of each book that has to wait, with the reason, and once, by name, of all that did not arrive.
 * @returns When it is done. It never rejects and nobody has to wait: whatever goes wrong here, the app opens all the same.
 */
export async function finishLeftImports(
  context: ModuleContext,
  tellReader: TellReader,
): Promise<void> {
  try {
    const shelf = await claimShelf(context);
    if (!shelf.ok) {
      tellReader(shelf.error);
      return;
    }
    // Another window is importing, so what is on its way may be its own. A later start finds what is not.
    if (shelf.value === undefined) return;
    try {
      await finishHoldingShelf(context, tellReader);
    } finally {
      await shelf.value.release();
    }
  } catch (cause: unknown) {
    console.error(
      "What the last import has left was not cleared up. It is still stored, and the next start tries again. The cause " +
        "follows: a refusal of the storage is told to the reader, so this is a mistake of ours.",
      cause,
    );
  }
}

async function finishHoldingShelf(context: ModuleContext, tellReader: TellReader): Promise<void> {
  const found = await context.bodyOf(storagePort).list(ARRIVAL);
  if (!found.ok) {
    tellReader(found.error);
    return;
  }
  const { records, unread } = found.value;
  // Nearly every start: it asks for nothing more.
  if (records.length + unread.length === 0) return;
  // Nobody can say any more what a damaged one was. One of a newer app waits for its app.
  const lost: Pick<Stored<Arrival>, "id" | "name">[] = unread
    .filter(({ error }) => error.code === "RECORD_DAMAGED")
    .map(({ id }) => ({ id, name: "" }));
  const unnamed = await findUnnamed(context, { except: lost.map(({ id }) => id) });
  if (!unnamed.ok && PASSING.has(unnamed.error.code)) {
    // Without that list a book whose bytes are kept looks like one that is lost, so all of them wait.
    tellReader(unnamed.error);
    return;
  }
  let isAnyWaiting = false;
  for (const left of matchKeptFiles(records, unnamed.ok ? unnamed.value : [])) {
    const end = await endArrival(context, left, tellReader);
    if (end === "finished") await removeArrivals(context, [left.arrival.id]);
    else if (end === "lost") lost.push(left.arrival);
    else isAnyWaiting = true;
  }
  if (lost.length > 0) {
    // Told before they go: an app that ends right here tells it once more, and otherwise nobody ever would.
    tellReader({ code: "BOOKS_NOT_ARRIVED", values: { names: lost.map(({ name }) => name) } });
  }
  const lostIds = lost.map(({ id }) => id);
  // A book that waits may have bytes without a name, so they all stay until it is finished.
  if (!isAnyWaiting) await removeLeftFiles(context, lostIds);
  await removeArrivals(context, lostIds);
}

/** An arrival that the last app has left. */
interface LeftArrival {
  readonly arrival: Stored<Arrival>;
  /** The fingerprint of its file, when that was kept whole and the app ended before it was noted. */
  readonly found?: string | undefined;
}

/**
 * Puts the arrivals into the order of their import, and gives a file that was kept whole before its fingerprint could be
 * noted to the arrival it belongs to. Its size is all there is to know it by. When several have that size, it is the first
 * one: those before it were finished or refused, and those after it had not begun.
 */
function matchKeptFiles(
  arrivals: readonly Stored<Arrival>[],
  unnamed: readonly StoredFile[],
): readonly LeftArrival[] {
  const left = new Set(unnamed);
  return arrivals
    .toSorted((one, other) => one.number - other.number)
    .map((arrival) => {
      if (arrival.isRefused || arrival.editionId !== undefined) return { arrival };
      const file = [...left].find(({ bytes }) => bytes === arrival.bytes);
      if (file === undefined) return { arrival };
      left.delete(file);
      return { arrival, found: file.fingerprint };
    });
}

/** Finishes one arrival if it can. When it has to wait, the reader hears why, and the others go on. */
async function endArrival(
  context: ModuleContext,
  { arrival, found }: LeftArrival,
  tellReader: TellReader,
): Promise<"finished" | "lost" | "waiting"> {
  try {
    // Noted first, as in an import: once the file has a record, a later start would not find it for this arrival again, and
    // would call a book lost that stands on the shelf. When it cannot be noted, the book is finished all the same.
    if (found !== undefined) {
      await noteFingerprint(context, { arrivalId: arrival.id, arrival }, found);
    }
    const { name, editionId = found } = arrival;
    const ended = await finishArrival(context, { name, editionId });
    if (ended.ok) return ended.value;
    tellReader(ended.error);
  } catch (cause: unknown) {
    console.error(
      "A book that the last import has left was not finished. Its file is still stored, and the next start tries again. " +
        "The cause follows: it is a mistake of ours.",
      cause,
    );
  }
  return "waiting";
}

/**
 * Brings a book to the shelf from the bytes that are kept already.
 *
 * @returns `"lost"` when the file has to be added again, or a failure that passes: the book then stays on its way.
 */
async function finishArrival(
  context: ModuleContext,
  { name, editionId }: Pick<Arrival, "name" | "editionId">,
): Promise<Result<"finished" | "lost">> {
  if (editionId === undefined) return { ok: true, value: "lost" };
  const opened = await context.bodyOf(storedFilesPort).open(editionId);
  if (!opened.ok) return opened;
  if (opened.value !== undefined) {
    const read = await readBook(context, { ...opened.value, name });
    const original = { fingerprint: editionId, bytes: opened.value.size };
    const shelved: ShelfAnswer = read.ok ? await shelveBook(context, read.value, original) : read;
    if (shelved.ok) return { ok: true, value: "finished" };
    if (PASSING.has(shelved.error.code) || shelved.isHalfDone) return shelved;
  }
  const taken = await takeOffShelf(context, editionId);
  // While the arrival stays, the next start tries again. Nothing else tells that this book has no file.
  // What is damaged stays so: waiting for that would tell the reader the same at every start.
  if (!taken.ok && PASSING.has(taken.error.code)) return taken;
  return { ok: true, value: "lost" };
}

/**
 * Takes a book off the shelf that stands there without a file. Its records stay, because they can be older than this import:
 * a book that comes back keeps what is known of it.
 */
async function takeOffShelf(context: ModuleContext, editionId: string): Promise<Result<void>> {
  const storage = context.bodyOf(storagePort);
  const editions = await storage.list(EDITION);
  if (!editions.ok) return editions;
  const files = await storage.list(FILE);
  if (!files.ok) return files;
  const bookId = editions.value.records.find(({ id }) => id === editionId)?.bookId;
  if (bookId === undefined) return NOTHING_TO_DO;
  const whole = new Set(files.value.records.map(({ id }) => id));
  const isWhole = editions.value.records.some((one) => one.bookId === bookId && whole.has(one.id));
  if (isWhole) return NOTHING_TO_DO;
  const book = await storage.read(BOOK, bookId);
  if (!book.ok) return book;
  if (!book.value?.isOnShelf) return NOTHING_TO_DO;
  const known = book.value;
  return storage.change(BOOK, bookId, (now = known) => ({ ...now, isOnShelf: false }));
}

/** Removes the bytes that a cut-off import has left. Only space is lost when it does not work, so nobody hears of it. */
async function removeLeftFiles(context: ModuleContext, lostIds: readonly string[]): Promise<void> {
  const files = context.bodyOf(storedFilesPort);
  await files.removeUnfinished();
  const unnamed = await findUnnamed(context, { except: lostIds });
  if (!unnamed.ok) return;
  for (const { fingerprint } of unnamed.value) await files.remove(fingerprint);
}
