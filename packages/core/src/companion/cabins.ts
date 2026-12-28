// The ship of the hedgehog: how it grows from a small boat, and which cabins it has. Everything here follows from the level, so
// two devices show the same ship without asking anybody.

interface CabinRow {
  /** Its permanent code. Never renamed: the places in it lie on the devices of readers under this name. */
  readonly code: string;
  /** The level that opens it. It may ever only fall, or a cabin would close in front of its reader. */
  readonly fromLevel: number;
}

/**
 * The cabins in the order in which they open. No level of theirs is one with which an age begins: two great moments never fall
 * on one day.
 */
export const CABINS = [
  { code: "home", fromLevel: 1 },
  { code: "galley", fromLevel: 10 },
  { code: "library", fromLevel: 20 },
  { code: "music", fromLevel: 27 },
  { code: "finds", fromLevel: 38 },
  { code: "guest", fromLevel: 52 },
  { code: "chart", fromLevel: 66 },
  { code: "garden", fromLevel: 80 },
  { code: "lookout", fromLevel: 92 },
] as const satisfies readonly CabinRow[];

/** The permanent code of a cabin. */
export type CabinCode = (typeof CABINS)[number]["code"];

/** The levels with which the ship grows: a boat, a sailboat, a little ship, a ship, a great ship. */
const STAGES_FROM = [1, 10, 27, 52, 80] as const;

/** How far the ship has grown: 1 is the small boat, 5 the great ship. */
export type ShipStage = 1 | 2 | 3 | 4 | 5;

/** Returns how far the ship has grown at a level. */
export function stageOf(level: number): ShipStage {
  const grown = STAGES_FROM.filter((from) => from <= level).length;
  return Math.max(1, grown) as ShipStage; // because there are five rows
}

/** Lists the cabins that are open at a level, the first one first. */
export function cabinsUpTo(level: number): readonly CabinCode[] {
  return CABINS.filter(({ fromLevel }) => fromLevel <= level).map(({ code }) => code);
}

/** Returns the level that opens a cabin. */
export function levelOfCabin(code: CabinCode): number {
  // Every code is in the list, so it is always found; `??` only tells the compiler.
  return (CABINS.find((cabin) => cabin.code === code) ?? CABINS[0]).fromLevel;
}

/** Returns the cabin that opens next, or `undefined` when all are open. */
export function nextCabin(level: number): CabinCode | undefined {
  return CABINS.find(({ fromLevel }) => fromLevel > level)?.code;
}

/** Tells a cabin from what only a newer version of the app knows. */
export function isCabinCode(code: string): code is CabinCode {
  return CABINS.some((cabin) => cabin.code === code);
}
