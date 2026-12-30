// Leads the reader to one book on the shelf.
import { useEffect, useState } from "react";
import { openScreen } from "../../shell/layers/index.ts";

/**
 * Returns the function that shows a book. It does so after the next drawing and not at once: what the same press takes away,
 * such as the panel with the answers, no longer lies over the book then. A row shows only its first books: of any other one the
 * sheet opens, unless the caller has something of its own to do then, `onShown`.
 */
export function useShowBook(): (bookId: string, onShown?: () => void) => void {
  // An object, because the same book can be asked for twice.
  const [asked, setAsked] = useState<{ readonly bookId: string; readonly onShown?: () => void }>();
  useEffect(() => {
    if (asked === undefined) return;
    const isDrawn = goToBook(asked.bookId);
    if (asked.onShown) asked.onShown();
    else if (!isDrawn) openScreen("sheet.book", { bookId: asked.bookId });
  }, [asked]);
  return (bookId, onShown) => {
    setAsked({ bookId, ...(onShown && { onShown }) });
  };
}

/**
 * Brings a book into the middle of what the buttons leave free and gives it the focus, so that a screen reader says which one
 * it is. Returns whether the shelf has drawn it.
 *
 * It can take the focus only from here, and only until it loses it. Otherwise a tap would focus it too, and the ring would
 * look as if something had been chosen.
 */
function goToBook(bookId: string): boolean {
  const book = document.querySelector<HTMLElement>(`[data-book="${CSS.escape(bookId)}"]`);
  if (book === null) return false;
  book.tabIndex = -1;
  const forget = (): void => {
    book.removeAttribute("tabindex");
  };
  book.addEventListener("blur", forget, { once: true });
  book.scrollIntoView({ block: "center" });
  book.focus({ preventScroll: true });
  return true;
}
