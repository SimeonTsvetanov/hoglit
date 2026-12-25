// What other modules have to say on the shelf, above its buttons, such as that the app was updated.
import { type ReactNode, useState } from "react";
import { SlotParts, useIsTop } from "../../../shell/layers/index.ts";

/** Draws the note of every running module that has one. */
export function ShelfNews(): ReactNode {
  const isTop = useIsTop();
  const [wasSeen, setWasSeen] = useState(isTop);
  if (isTop && !wasSeen) setWasSeen(true);
  if (!wasSeen) return null; // below the first run or a book nobody would read it, and its code can come later
  return <SlotParts slot="shelf.news" />;
}
