// What the shelf does when a book is closed: it puts the book back and shows its own top again. And it tells that a recording
// is among the books.
import { type RefObject, useEffect, useEffectEvent, useLayoutEffect, useState } from "react";
import { actsWithoutPointer, bookPage, useBookOn, useIsTop } from "../../shell/layers/index.ts";
import { expectRecordings, farFromTop, glideToTop, landCover } from "../../shell/motion/index.ts";
import type { ShelfView } from "./shelf-store.ts";
import { coverOnShelf, SCREEN_OF } from "./open-book.ts";

/**
 * Whether the glide would take the cover out from under a reader who cannot follow it: one who moves with keys or a screen
 * reader stands on the cover of the closed book, and a book that was only looked into has not moved to the top of the shelf.
 */
function wouldLoseReader(cover: Element | null): boolean {
  if (cover === null || !actsWithoutPointer()) return false;
  return cover.getBoundingClientRect().bottom + farFromTop(cover) > window.innerHeight;
}

/**
 * Shows it each time that the reader comes back from a book to the shelf itself, and not to a sheet over it. The shelf glides to
 * its top meanwhile, wherever it was left: the book that was just read stands there, and the hedgehog.
 *
 * @param inShelf - Anything that lies on the shelf: what scrolls around it is what glides.
 */
export function usePuttingBack(inShelf: RefObject<Element | null>): void {
  const [text, recording] = [useBookOn(SCREEN_OF.text), useBookOn(SCREEN_OF.audio)];
  const open = text ?? recording;
  const isTop = useIsTop();
  const [last, setLast] = useState({ open, closed: undefined as string | undefined });
  if (last.open !== open) setLast({ open, closed: last.open });
  const { closed } = last;
  const putBack = useEffectEvent((bookId: string) => {
    const shelf = inShelf.current;
    // The scene first: it begins with the shelf as it stands, and asks where things are when the glide is over.
    const endLanding = isTop ? landCover(() => coverOnShelf(bookId), bookPage()) : undefined;
    // Whether anything lies over the shelf, and not whether it is the last screen: beside the hinge of an open phone the room of
    // the hedgehog is that, and the shelf is as free as ever.
    const isFree = shelf?.closest("[inert]") === null;
    const endGlide =
      shelf && isFree && !wouldLoseReader(coverOnShelf(bookId)) ? glideToTop(shelf) : undefined;
    return () => {
      endLanding?.();
      endGlide?.();
    };
  });
  // Before the shelf is painted, or it would be seen for a moment without the page that leaves it.
  // It ends when the book is opened again, as with the button "Forward", which is no touch of the shelf.
  useLayoutEffect(() => (closed === undefined ? undefined : putBack(closed)), [closed]);
}

/** Tells whoever shows how a recording is started that there is one. */
export function useRecordingsTold(view: ShelfView): void {
  const has =
    view.state === "read" &&
    [view.shelf.toContinue, ...view.shelf.others].some((book) => book?.medium === "audio");
  useEffect(() => {
    if (has) expectRecordings();
  }, [has]);
}
