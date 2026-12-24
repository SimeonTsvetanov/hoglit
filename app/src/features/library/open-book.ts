// The way from the shelf into a book.
import { useCanImport } from "../../shell/import/index.ts";
import { openScreen, useHasScreen } from "../../shell/layers/index.ts";

/** The screen that shows a book. It belongs to another module, which a build can leave out. */
const READER = "full.reader";

/**
 * Tells whether a tap on a cover can open the book: this build has the reading screen, and an engine that is on. Without
 * them a cover is a picture and no button, because a button that does nothing looks broken.
 */
export function useCanOpen(): boolean {
  const hasReader = useHasScreen(READER);
  const hasEngine = useCanImport();
  return hasReader && hasEngine;
}

/** Opens a book where the reader was. */
export function openBook(bookId: string): void {
  openScreen(READER, { bookId });
}
