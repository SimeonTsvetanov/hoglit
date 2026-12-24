// What a tap on the page means, by where it lands (docs/SPEC.md S-008).
import type { TurnWay } from "@app/core/contracts";

/** The left quarter of the page goes back. */
const BACK_ENDS = 0.25;
/** The last 37.5 % go forward: they are wider, because nearly every turn goes there. */
const FORWARD_BEGINS = 0.625;

/**
 * Returns the way of the turn that a tap asks for, or `undefined` in the middle.
 *
 * TODO(W1-34): a tap in the middle shows and hides the bars.
 *
 * @param across - Where the tap was, from 0 at the left edge of the page to 1 at the right.
 */
export function chooseTurn(across: number): TurnWay | undefined {
  if (across < BACK_ENDS) return "back";
  return across >= FORWARD_BEGINS ? "forward" : undefined;
}
