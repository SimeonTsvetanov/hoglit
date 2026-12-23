// Finds the hinge between the parts into which a browser says a foldable divides its window.
import type { Hinge } from "./port.ts";

/** One undivided part of the window, by its edges. */
type Segment = Readonly<Record<"left" | "right" | "top" | "bottom", number>>;

/**
 * Returns the hinge between the first two segments, or `undefined` when there are not two.
 *
 * A browser lists them row by row from the top left, so the second lies beside the first or below it. A device that folds
 * twice has three: the app then keeps to the first hinge, because it never shows more than two pages.
 */
export function readHinge([first, second]: readonly Segment[]): Hinge | undefined {
  if (first === undefined || second === undefined) return undefined;
  // Not ">": a crease has no width, and the second segment then begins where the first one ends.
  return second.left >= first.right
    ? { runs: "down", start: first.right, size: second.left - first.right }
    : { runs: "across", start: first.bottom, size: second.top - first.bottom };
}
