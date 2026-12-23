// The six ages of the hedgehog. An age is asked by level and not by growth: from wave 4 on the level that is shown is the
// highest one ever reached. The units may have fallen behind it, but the age has to match it (R1).

/** The six ages, from the first to the last. The names are for the code; what a reader sees comes with the screens of wave 4. */
const AGES = [
  { age: "baby", fromLevel: 1 },
  { age: "littleOne", fromLevel: 10 },
  { age: "explorer", fromLevel: 25 },
  { age: "bookLover", fromLevel: 45 },
  { age: "storyteller", fromLevel: 70 },
  { age: "sage", fromLevel: 100 },
] as const;

/** One of the six stages of the hedgehog's life. */
export type Age = (typeof AGES)[number]["age"];

/**
 * Returns the age at a level.
 *
 * @param level - 1 to 100: from `levelOf`, or the highest level ever reached, which wave 4 stores.
 */
export function ageOf(level: number): Age {
  // Level 1 is the lowest there is, so the first age is always found; `??` only tells the compiler.
  return (AGES.findLast(({ fromLevel }) => fromLevel <= level) ?? AGES[0]).age;
}
