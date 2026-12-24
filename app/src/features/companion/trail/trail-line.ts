// The line of the trail: it winds from side to side as one goes up, and each level draws only its own piece.

/** How many levels the trail needs from one side to the other and back. `trail-row.css` has a line for each. */
export const LEVELS_PER_TURN = 9;
/** How far it goes to each side of the middle, in per cent of its column. The same as in `trail-row.css`. */
const REACH = 26;
/** Enough for a line that looks round. */
const PIECES = 8;

/** Returns where the trail is at a level, or between two, in per cent of its column. */
function trailAt(level: number): number {
  return 50 + REACH * Math.sin((level * 2 * Math.PI) / LEVELS_PER_TURN);
}

/**
 * Returns the points of the line past one level, for a drawing 100 wide and 100 high: from halfway to the next one at the top
 * to halfway from the one before at the bottom. The first and the last level have only one half.
 */
export function pointsOfStep(level: number, lastLevel: number): string {
  const [top, bottom] = [level === lastLevel ? 50 : 0, level === 1 ? 50 : 100];
  return Array.from({ length: PIECES + 1 }, (_, index) => {
    const y = top + ((bottom - top) * index) / PIECES;
    return `${trailAt(level + 0.5 - y / 100).toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
}
