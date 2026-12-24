// How large a dot is, as a class: dot-size.css has a line for each step.
import "./dot-size.css";

/** So many steps the eye can tell apart in a small dot. */
const STEPS = 6;

/** Returns the class for a size from 0 to 1. */
export function dotSize(size: number): string {
  return `stats-size-${String(Math.round(size * STEPS))}`;
}
