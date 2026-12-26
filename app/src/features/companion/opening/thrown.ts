// The way of a thing that is thrown: it rises, and falls down on its goal. Only numbers.

/** In how many straight pieces the way is drawn. */
const PIECES = 16;

/** How something lies at one moment, seen from where it began. */
export interface ThrownStep {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** How much of its time has passed, from 0 to 1. */
  readonly part: number;
}

/**
 * Lists the steps of its way, evenly over its time.
 *
 * @param falls - From so high it falls on the goal at its end.
 */
export function thrownTo(
  { x, y, size }: Omit<ThrownStep, "part">,
  falls: number,
): readonly ThrownStep[] {
  const rises = falls - y;
  const top = Math.sqrt(rises) / (Math.sqrt(rises) + Math.sqrt(falls));
  return Array.from({ length: PIECES + 1 }, (_, at) => {
    const part = at / PIECES;
    return {
      x: x * part,
      y: rises * ((part - top) / top) ** 2 - rises,
      size: 1 + (size - 1) * part,
      part,
    };
  });
}
