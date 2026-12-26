// Puts a text that was closed back to its cover on the shelf.
import { useEffectEvent, useLayoutEffect, useState } from "react";
import { bookPage, useBookOn, useIsTop } from "../../shell/layers/index.ts";
import { landCover } from "../../shell/motion/index.ts";
import { coverOnShelf, SCREEN_OF } from "./open-book.ts";

/** Shows it each time that the reader comes back from a text to the shelf itself, and not to a sheet over it. */
export function usePuttingBack(): void {
  const open = useBookOn(SCREEN_OF.text);
  const isTop = useIsTop();
  const [last, setLast] = useState({ open, closed: undefined as string | undefined });
  if (last.open !== open) setLast({ open, closed: last.open });
  const { closed } = last;
  const putBack = useEffectEvent((bookId: string) =>
    isTop ? landCover(coverOnShelf(bookId), bookPage()) : undefined,
  );
  // Before the shelf is painted, or it would be seen for a moment without the page that leaves it.
  // It ends when the book is opened again, as with the button "Forward", which is no touch of the shelf.
  useLayoutEffect(() => (closed === undefined ? undefined : putBack(closed)), [closed]);
}
