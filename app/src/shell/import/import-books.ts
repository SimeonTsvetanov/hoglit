// The one way in for every book. Every screen that takes files calls this one function.
import type { Failure, ModuleContext, Picture, Result } from "@app/core/contracts";
import type { BookDescription } from "@app/core/library";
import type { GivenFile } from "@app/platform/files";
import type { importInTurn } from "./import-in-turn.ts";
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

/** What is known of a book before all of it is there. */
export interface BookOnItsWay {
  readonly title: string;
  /** Missing when the file has none that can be shown. */
  readonly cover: Picture | undefined;
}

/** Which file is on its way, such as "3 of 20: walden.epub", and how far all of them are. */
export interface ImportProgress {
  readonly name: string;
  /** Its place among the files, from 1. */
  readonly number: number;
  /** How many files there are. */
  readonly count: number;
  /** How much of all files is kept, from 0 to 1. A small file goes from its beginning to its end in one step. */
  readonly part: number;
  /** Missing until the file has said what it is. */
  readonly book: BookOnItsWay | undefined;
}

/** What a screen may add to an import. */
export interface ImportOptions {
  /** Hears of each file before it is read, when it is known what it is, and after every 4 MB that are kept. */
  readonly onProgress?: (progress: ImportProgress) => void;
  /** Stops the import at once. The file that is under way is let go of, unless every byte of it was read already. */
  readonly signal?: AbortSignal;
  /**
   * What the book is called, when somebody knows it better than its file: the recordings of LibriVox write "[Bulgarian]Stihotvorenia"
   * into theirs. Only for the files of one book.
   */
  readonly called?: Partial<BookDescription>;
  /**
   * Hears after each book which files need not be given again: it is on the shelf, or refused for what it is. Files that were
   * refused because there was no space, for example, are not named.
   */
  readonly onSettled?: (files: readonly GivenFile[]) => void;
}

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
 * fewer: none for a book that was not begun, nor for the one that was under way.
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
  const loaded = await loadImport();
  if (!loaded.ok) return refuseAll(loaded.error);
  const shelf = await waitForShelf(context, options.signal);
  if (!shelf.ok) return refuseAll(shelf.error);
  if (shelf.value === undefined) return []; // because it was stopped before the shelf was free
  try {
    return await loaded.value(context, files, options);
  } finally {
    await shelf.value.release();
  }
}

/** Loads what only an import needs, with the first one: the first screen has to come without it. */
function loadImport(): Promise<Result<typeof importInTurn>> {
  const loading = import("./import-in-turn.ts");
  return loading.then(
    (file) => ({ ok: true, value: file.importInTurn }),
    (cause: unknown) => ({ ok: false, error: { code: "ENGINE_NOT_LOADED", cause } }),
  );
}
