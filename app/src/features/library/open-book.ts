// The way from the shelf into a book.
import { useCanOpenTexts } from "../../shell/import/index.ts";
import {
  bookPage,
  isScreenOpen,
  openScreen,
  type ScreenName,
  useHasScreen,
} from "../../shell/layers/index.ts";
import { liftCover } from "../../shell/motion/index.ts";
import type { ShelfBook } from "./arrange-shelf.ts";

/** The screens that show a book. They belong to other modules, which a build can leave out. */
export const SCREEN_OF = {
  text: "full.reader",
  audio: "full.player",
} as const satisfies Readonly<Record<ShelfBook["medium"], ScreenName>>;

/** Tells of a book whether a tap on its cover can open it. */
export type CanOpen = (book: Pick<ShelfBook, "medium" | "isPaper">) => boolean;

/**
 * Returns the function that tells whether a book can be opened: this build has the screen for it, and a text needs an engine
 * that is on. The player plays from what is on the shelf, without the engine that has brought it there. Without these a cover is
 * a picture and no button, because a button that does nothing looks broken. A book of paper lies beside the reader, and not here.
 */
export function useCanOpen(): CanOpen {
  const hasScreenOf = {
    text: useHasScreen(SCREEN_OF.text),
    audio: useHasScreen(SCREEN_OF.audio),
  };
  const hasTextEngine = useCanOpenTexts();
  return ({ medium, isPaper = false }) =>
    !isPaper && hasScreenOf[medium] && (medium === "audio" || hasTextEngine);
}

/** Tells the places of a book apart: its usual one, and those on the shelves of the reader. */
export const placeId = (bookId: string, shelfId?: string): string =>
  shelfId === undefined ? bookId : `${shelfId}-${bookId}`;

/** Returns the `id` of the button that a cover is. By it the focus finds the cover again, and a book that opens its cover. */
export const coverId = (bookId: string, shelfId?: string): string =>
  `cover-${placeId(bookId, shelfId)}`;

/**
 * Finds the cover of a book on the shelf, without the button that it is. A new book that stands on a shelf of the reader is not
 * among the new ones, so its cover there will do.
 */
export const coverOnShelf = (bookId: string, shelfId?: string): Element | null =>
  (
    document.getElementById(coverId(bookId, shelfId)) ??
    document.querySelector(`[data-book="${CSS.escape(bookId)}"] .library-cover-button`)
  )?.firstElementChild ?? null;

/**
 * Opens a book where the reader or the listener was. Its cover flies there: the hedgehog opens a text, and starts a recording.
 *
 * @param leave - Closes the screen that the reader comes from. Called when the book opens: a Back before that only closes it.
 * @param shelfId - The shelf of the reader from which the cover flies.
 */
export function openBook(
  { id, medium }: Pick<ShelfBook, "id" | "medium">,
  leave?: () => void,
  shelfId?: string,
): void {
  const open = (): void => {
    leave?.();
    openScreen(SCREEN_OF[medium], { bookId: id });
  };
  liftCover(coverOnShelf(id, shelfId), medium === "text" ? bookPage() : undefined, {
    open,
    isOpen: () => isScreenOpen(SCREEN_OF[medium]),
  });
}
