// Who comes to see the hedgehog: with every fifth step an animal out of an old book, which stays until the next step. Who it is
// is fixed by the number of the step, as with the finds: nothing is stored, and two devices see the same guest.

/** A guest comes every so many steps. */
export const STEPS_BETWEEN_VISITORS = 5;

/**
 * The codes of all guests, in the order in which they come. A code is never renamed, and the list never gets shorter, longer or
 * another order: that would change who has already been here. New guests come as a list of their own.
 */
export const VISITORS = [
  "white-rabbit",
  "fox",
  "mole",
  "puss-in-boots",
  "tortoise",
  "owl",
  "bear",
  "frog-prince",
  "ugly-duckling",
  "wolf",
  "raven",
  "lion",
] as const;

/** The permanent code of a guest. */
export type VisitorCode = (typeof VISITORS)[number];

/** So many places the order moves with every new round: they do not come in the same order again. */
const TURN = 5;

function visitorNumber(number: number): VisitorCode {
  const index = number - 1;
  const round = Math.floor(index / VISITORS.length);
  // The index is inside the list whatever the number, so `??` only tells the compiler.
  return VISITORS[(index + round * TURN) % VISITORS.length] ?? VISITORS[0];
}

/** Lists everybody who has come with so many steps, in the order in which they came. First each once, then all again. */
export const visitorsUpTo = (steps: number): readonly VisitorCode[] =>
  Array.from({ length: Math.floor(steps / STEPS_BETWEEN_VISITORS) }, (_, index) =>
    visitorNumber(index + 1),
  );

/** Returns who is here after so many steps. Nobody has to leave because of a day without reading: only the next step ends a visit. */
export const visitorNow = (steps: number): VisitorCode | undefined =>
  steps > 0 && steps % STEPS_BETWEEN_VISITORS === 0
    ? visitorNumber(steps / STEPS_BETWEEN_VISITORS)
    : undefined;

/** Returns how many steps are missing until the next guest, 1 when the next step brings one. */
export const stepsUntilVisitor = (steps: number): number =>
  STEPS_BETWEEN_VISITORS - (steps % STEPS_BETWEEN_VISITORS);
