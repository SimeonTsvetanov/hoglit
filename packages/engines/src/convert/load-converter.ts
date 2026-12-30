// Fetches the converter when it is needed: it is large, and most days nobody converts a book.
import type { convertBook, findPossible } from "./convert-book.ts";

/** What converts a book. */
export interface Converter {
  readonly convertBook: typeof convertBook;
  readonly findPossible: typeof findPossible;
}

/** Loads the converter. */
export const loadConverter = (): Promise<Converter> => import("./convert-book.ts");
