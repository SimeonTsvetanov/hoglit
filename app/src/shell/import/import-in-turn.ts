// What an import does while it holds the shelf. It loads with the first import, because the first screen has to come without it.
import type { Failure, ModuleContext } from "@app/core/contracts";
import type { GivenFile } from "@app/platform/files";
import { noteArrivals, removeArrivals } from "./arrivals.ts";
import { askToPersist } from "./ask-to-persist.ts";
import { gatherBooks } from "./gather-books.ts";
import type { ImportAnswer, ImportOptions } from "./import-books.ts";
import { importFile } from "./import-file.ts";
import { stopReading } from "./stop-reading.ts";
import type { ShelfAnswer } from "./put-on-shelf.ts";
import { createTellers } from "./tell-progress.ts";

/** Refusals for which the file can do nothing: another time it may come in. */
const PASSING: ReadonlySet<Failure["code"]> = new Set([
  "ENGINE_NOT_LOADED",
  "NO_SPACE_FOR_BOOK",
  "STORAGE_BLOCKED",
  "STORAGE_FULL",
]);

/**
 * Imports the files one after another. Only for whoever holds the shelf: `importBooks` says all else about it.
 *
 * @returns One answer for each book that was begun.
 */
export async function importInTurn(
  context: ModuleContext,
  files: readonly GivenFile[],
  { onProgress, onSettled, signal, called }: ImportOptions,
): Promise<readonly ImportAnswer[]> {
  const answers: ImportAnswer[] = [];
  const books = await gatherBooks(context, files);
  const notedFiles = await noteArrivals(
    context,
    books.map(({ file }) => file),
  );
  const tellers = createTellers(
    books.map(({ file }) => file),
    onProgress,
  );
  const toRemove = new Set(notedFiles.map(({ arrivalId }) => arrivalId));
  try {
    for (const [at, noted] of notedFiles.entries()) {
      if (signal?.aborted) break;
      const { name } = noted.arrival;
      const teller = tellers[at];
      teller?.begin(name);
      const stoppable = { ...noted, file: stopReading(noted.file, signal) };
      const shelved = await importFile(context, stoppable, { teller, called });
      // The arrival of an added book has gone already, and one that is half done is for the next start to finish.
      if (shelved.ok || shelved.isHalfDone) toRemove.delete(noted.arrivalId);
      // The file that the reader has stopped gets no answer, like those that were not begun: the reader knows what became of it.
      if (!shelved.ok && signal?.aborted) break;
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
