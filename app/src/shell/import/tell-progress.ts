// What an import tells of itself while it goes on: which book, and how much of all that was given is on the shelf.
import type { GivenFile } from "@app/platform/files";
import type { BookOnItsWay, ImportOptions } from "./import-books.ts";

/** Hears of one book, step by step. */
export interface BookTeller {
  /** The file is about to be read. */
  readonly begin: (name: string) => void;
  /** The file has said what it is. */
  readonly known: (book: BookOnItsWay) => void;
  /** So many of its bytes are kept. */
  readonly kept: (bytes: number) => void;
}

/**
 * Makes the teller of each book. A book counts as much as it has bytes, so ten texts beside one recording do not pretend that nearly
 * everything is done.
 *
 * @param files - All that are to come, in their order.
 */
export function createTellers(
  files: readonly GivenFile[],
  onProgress: ImportOptions["onProgress"],
): readonly BookTeller[] {
  const total = files.reduce((sum, { size }) => sum + size, 0);
  let before = 0;
  return files.map(({ size }, at) => {
    const start = before;
    before += size;
    let name = "";
    let book: BookOnItsWay | undefined;
    let bytes = 0;
    const tell = (): void => {
      onProgress?.({
        name,
        number: at + 1,
        count: files.length,
        part: total === 0 ? 0 : Math.min(1, (start + bytes) / total),
        book,
      });
    };
    return {
      begin: (called) => {
        name = called;
        tell();
      },
      known: (read) => {
        book = read;
        tell();
      },
      kept: (done) => {
        bytes = done;
        tell();
      },
    };
  });
}
