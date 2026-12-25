// The one way in for every book. Every screen that takes files calls this one function.
import type { Failure, ModuleContext, Result } from "@app/core/contracts";
import type { GivenFile } from "@app/platform/files";
import { noteArrivals, removeArrivals } from "./arrivals.ts";
import { askToPersist } from "./ask-to-persist.ts";
import { gatherBooks } from "./gather-books.ts";
import type { importFile } from "./import-file.ts";
import type { ShelfAnswer } from "./put-on-shelf.ts";
import { waitForShelf } from "./shelf-claim.ts";

/** What became of one file. */
export type ImportAnswer = {
  /** The name of the file as it was given. A recording of several files is called what their names have in common. */
  readonly name: string;
  /** Of how many files the book is made. Missing when it is one. */
  readonly fileCount?: number;
} & (
  | {
      /** `"alreadyThere"`: these very bytes are a book on the shelf, whatever the file was called then. */
      readonly outcome: "added" | "alreadyThere";
      readonly bookId: string;
    }
  | { readonly outcome: "refused"; readonly error: Failure }
);

/** Which file is next, such as "3 of 20: walden.epub". */
export interface ImportProgress {
  readonly name: string;
  /** Its place among the files, from 1. */
  readonly number: number;
  /** How many files there are. */
  readonly count: number;
}

/** What a screen may add to an import. */
export interface ImportOptions {
  /** Hears of each file before it is read. */
  readonly onProgress?: (progress: ImportProgress) => void;
  /** Stops the import after the file that is under way: that one still gets its answer. */
  readonly signal?: AbortSignal;
  /**
   * Hears after each book which files need not be given again: it is on the shelf, or refused for what it is. Files that were
   * refused because there was no space, for example, are not named.
   */
  readonly onSettled?: (files: readonly GivenFile[]) => void;
}

/** Refusals for which the file can do nothing: another time it may come in. */
const PASSING: ReadonlySet<Failure["code"]> = new Set([
  "ENGINE_NOT_LOADED",
  "NO_SPACE_FOR_BOOK",
  "STORAGE_BLOCKED",
  "STORAGE_FULL",
]);

/**
 * Brings files to the shelf, one after another, and sends `book.added` once for each new book, after all of it is kept. One
 * import waits for the other, in this window and in all others, so a drop during a long import does not disturb it.
 *
 * @remarks
 * When a file is refused, the shelf is as before and the next file goes on. Only when the storage cannot even take a record
 * back, the book can stand there without its file until the next start finishes it. When the app ends in the middle, the next
 * start names the files that did not arrive, also those that were refused before or not begun.
 *
 * After the first import that added a book, the browser is asked to promise that it keeps the data, and once more in the
 * installed app when it said no. The answers do not wait for that.
 *
 * @param context - The context of `shell.import`.
 * @param files - Picked or dropped files.
 * @returns One answer for each book, in the order of the files: sounds that belong together have one. After a stop there are
 * fewer: none for a book that was not begun.
 * @throws Error, as a rejection, for a mistake of ours with the records. What was added before stays. A file on which an engine
 * makes a mistake is refused as damaged, and the next one goes on.
 *
 * @example
 * const stop = new AbortController();
 * const answers = await importBooks(context.contextOf("shell.import"), await files.pick({ several: true }), {
 *   onProgress: showProgress,
 *   signal: stop.signal,
 * });
 */
export async function importBooks(
  context: ModuleContext,
  files: readonly GivenFile[],
  options: ImportOptions = {},
): Promise<readonly ImportAnswer[]> {
  if (files.length === 0 || options.signal?.aborted) return [];
  const refuseAll = (error: Failure): readonly ImportAnswer[] =>
    files.map(({ name }) => ({ name, outcome: "refused", error }));
  const loaded = await loadImportFile();
  if (!loaded.ok) return refuseAll(loaded.error);
  const shelf = await waitForShelf(context, options.signal);
  if (!shelf.ok) return refuseAll(shelf.error);
  if (shelf.value === undefined) return []; // because it was stopped before the shelf was free
  try {
    return await importHoldingShelf(context, files, { ...options, importOne: loaded.value });
  } finally {
    await shelf.value.release();
  }
}

/** Loads what only an import needs, with the first one: the first screen has to come without it. */
function loadImportFile(): Promise<Result<typeof importFile>> {
  return import("./import-file.ts").then(
    (file) => ({ ok: true, value: file.importFile }),
    (cause: unknown) => ({ ok: false, error: { code: "ENGINE_NOT_LOADED", cause } }),
  );
}

async function importHoldingShelf(
  context: ModuleContext,
  files: readonly GivenFile[],
  {
    onProgress,
    onSettled,
    signal,
    importOne,
  }: ImportOptions & { readonly importOne: typeof importFile },
): Promise<readonly ImportAnswer[]> {
  const answers: ImportAnswer[] = [];
  const books = await gatherBooks(context, files);
  const notedFiles = await noteArrivals(
    context,
    books.map(({ file }) => file),
  );
  const toRemove = new Set(notedFiles.map(({ arrivalId }) => arrivalId));
  try {
    for (const [at, noted] of notedFiles.entries()) {
      if (signal?.aborted) break;
      const { name, number } = noted.arrival;
      onProgress?.({ name, number, count: books.length });
      const shelved = await importOne(context, noted);
      // The arrival of an added book has gone already, and one that is half done is for the next start to finish.
      if (shelved.ok || shelved.isHalfDone) toRemove.delete(noted.arrivalId);
      const madeOf = books[at]?.madeOf ?? [];
      const fileCount = madeOf.length;
      answers.push({ ...answerOf(name, shelved), ...(fileCount > 1 && { fileCount }) });
      if (shelved.ok || !PASSING.has(shelved.error.code)) onSettled?.(madeOf);
    }
    // Only now: of a refused file the reader hears with these answers, and before them the app can end. Those that were not
    // begun go too, because the reader has stopped them.
    await removeArrivals(context, [...toRemove]);
  } finally {
    // Also after a mistake of ours, because the books that were added before it stay.
    if (answers.some(({ outcome }) => outcome === "added")) {
      // Nobody waits, because some browsers show the reader a question, and it can stay open for long.
      void askToPersist(context);
    }
  }
  return answers;
}

function answerOf(name: string, shelved: ShelfAnswer): ImportAnswer {
  if (!shelved.ok) return { name, outcome: "refused", error: shelved.error };
  const { bookId, isNew } = shelved.value;
  return { name, outcome: isNew ? "added" : "alreadyThere", bookId };
}
