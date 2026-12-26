// What the shelf does for the covers that fly: it puts a closed book back, and tells that a recording is among them.
import { useEffect, useEffectEvent, useLayoutEffect, useState } from "react";
import { bookPage, useBookOn, useIsTop } from "../../shell/layers/index.ts";
import { expectRecordings, landCover } from "../../shell/motion/index.ts";
import type { ShelfView } from "./shelf-store.ts";
import { coverOnShelf, SCREEN_OF } from "./open-book.ts";

/** Shows it each time that the reader comes back from a book to the shelf itself, and not to a sheet over it. */
export function usePuttingBack(): void {
  const [text, recording] = [useBookOn(SCREEN_OF.text), useBookOn(SCREEN_OF.audio)];
  const open = text ?? recording;
  const isTop = useIsTop();
  const [last, setLast] = useState({ open, closed: undefined as string | undefined });
  if (last.open !== open) setLast({ open, closed: last.open });
  const { closed } = last;
  const putBack = useEffectEvent((bookId: string) =>
    isTop ? landCover(() => coverOnShelf(bookId), bookPage()) : undefined,
  );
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
