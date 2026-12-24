// The one way in for every book. Every screen that takes files calls this one function.
import type { Failure, ModuleContext } from "@app/core/contracts";
import type { GivenFile } from "@app/platform/files";
import { askToPersist } from "./ask-to-persist.ts";
import { importFile } from "./import-file.ts";

/** What became of one file. */
export type ImportAnswer = {
  /** The name of the file as it was given. */
  readonly name: string;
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
}

/** The end of the last import of each started app. */
const lastImports = new WeakMap<ModuleContext, Promise<unknown>>();

/**
 * Brings files to the shelf, one after another, and sends `book.added` once for each new book, after all of it is kept. A
 * second import waits for the first one, so a drop during a long import does not disturb it.
 *
 * @remarks
 * When a file is refused, the shelf is as before and the next file goes on. Only when the storage cannot even take a record
 * back, the book can stand there without its file until the next start finishes it.
 *
 * After the first import that added a book, the browser is asked to promise that it keeps the data, and once more in the
 * installed app when it said no. The answers do not wait for that.
 *
 * @param context - The context of `shell.import`.
 * @param files - Picked or dropped files.
 * @returns One answer for each file, in the same order. After a stop there are fewer: none for a file that was not begun.
 * @throws Error, as a rejection, for a mistake of ours, such as two engines that know one file. What was added before stays.
 *
 * @example
 * const stop = new AbortController();
 * const answers = await importBooks(context.contextOf("shell.import"), await files.pick({ several: true }), {
 *   onProgress: showProgress,
 *   signal: stop.signal,
 * });
 */
export function importBooks(
  context: ModuleContext,
  files: readonly GivenFile[],
  options: ImportOptions = {},
): Promise<readonly ImportAnswer[]> {
  const answers = (lastImports.get(context) ?? Promise.resolve()).then(() =>
    importInTurn(context, files, options),
  );
  // because whoever began a failed import hears of it, and the next one begins all the same
  lastImports.set(
    context,
    answers.catch(() => undefined),
  );
  return answers;
}

async function importInTurn(
  context: ModuleContext,
  files: readonly GivenFile[],
  { onProgress, signal }: ImportOptions,
): Promise<readonly ImportAnswer[]> {
  const answers: ImportAnswer[] = [];
  try {
    for (const [index, file] of files.entries()) {
      if (signal?.aborted) break;
      onProgress?.({ name: file.name, number: index + 1, count: files.length });
      answers.push(await answerFor(context, file));
    }
  } finally {
    // Also after a mistake of ours, because the books that were added before it stay.
    if (answers.some(({ outcome }) => outcome === "added")) {
      // Nobody waits, because some browsers show the reader a question, and it can stay open for long.
      void askToPersist(context);
    }
  }
  return answers;
}

async function answerFor(context: ModuleContext, file: GivenFile): Promise<ImportAnswer> {
  const { name } = file;
  const shelved = await importFile(context, file);
  if (!shelved.ok) return { name, outcome: "refused", error: shelved.error };
  const { bookId, isNew } = shelved.value;
  return { name, outcome: isNew ? "added" : "alreadyThere", bookId };
}
