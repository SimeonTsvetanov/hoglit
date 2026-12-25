// What the boat brings from the sea: one find with every step. Which one is fixed by the number of the step, so that two devices
// bring the same without asking anybody, and nobody can win or lose by luck.

/** How rare a find is: a common one, one with every seventh step, or with every thirtieth a treasure out of a known book. */
export type FindRarity = "common" | "seldom" | "treasure";

/** Every so many steps one of these comes. A common one comes with all other steps. */
export const STEPS_BETWEEN = { seldom: 7, treasure: 30 } as const;

/**
 * The codes of all finds. A code is never renamed, and none of these lists ever gets shorter, longer or another order: that would
 * change what readers have already found. New finds come as a list of their own, with steps of its own.
 */
export const FINDS = {
  common: [
    "scallop",
    "white-pebble",
    "feather",
    "green-glass",
    "starfish",
    "cork",
    "mussel",
    "crab",
    "button",
    "spiral-shell",
    "driftwood",
    "striped-pebble",
    "sea-urchin",
    "knot",
    "blue-glass",
    "sand-dollar",
    "seaweed",
    "heart-pebble",
  ],
  seldom: [
    "message-bottle",
    "pearl",
    "old-key",
    "seahorse",
    "captain-hat",
    "amber",
    "nautilus",
    "glass-float",
    "pocket-watch",
    "red-coral",
    "silver-spoon",
    "mermaid-comb",
  ],
  treasure: [
    "doubloon",
    "drink-me",
    "tin-soldier",
    "magic-lamp",
    "diving-helmet",
    "glass-slipper",
    "harpoon",
    "golden-fish",
    "goatskin-umbrella",
    "trident",
    "golden-fleece",
    "excalibur",
  ],
} as const satisfies Readonly<Record<FindRarity, readonly string[]>>;

/** The permanent code of a find. */
export type FindCode = (typeof FINDS)[FindRarity][number];

/** Returns how rare the find of a step is. The thirtieth step wins over the seventh. */
export function rarityOfStep(step: number): FindRarity {
  if (step % STEPS_BETWEEN.treasure === 0) return "treasure";
  return step % STEPS_BETWEEN.seldom === 0 ? "seldom" : "common";
}

/** How many of this rarity the first steps have brought. */
function countUpTo(steps: number, rarity: FindRarity): number {
  const treasures = Math.floor(steps / STEPS_BETWEEN.treasure);
  if (rarity === "treasure") return treasures;
  // Every 210th step is a thirtieth and a seventh, and brings the treasure alone.
  const both = Math.floor(steps / (STEPS_BETWEEN.treasure * STEPS_BETWEEN.seldom));
  const seldom = Math.floor(steps / STEPS_BETWEEN.seldom) - both;
  return rarity === "seldom" ? seldom : steps - treasures - seldom;
}

/** So many places the order moves with every new round of a list: common finds do not come in the same order again. */
const TURN = 5;

/** Returns what a step brings: first every find of its rarity once, then all of them again. The first step is number 1. */
export function findOfStep(step: number): FindCode {
  const rarity = rarityOfStep(step);
  const codes: readonly FindCode[] = FINDS[rarity];
  const index = countUpTo(step, rarity) - 1;
  const round = Math.floor(index / codes.length);
  // The index is inside the list whatever the step, so `??` only tells the compiler.
  return codes[(index + round * TURN) % codes.length] ?? codes[0] ?? FINDS.common[0];
}

/** Lists what these steps have brought, in the order in which it came. */
export function findsBetween(after: number, upTo: number): readonly FindCode[] {
  return Array.from({ length: Math.max(0, upTo - after) }, (_, index) =>
    findOfStep(after + index + 1),
  );
}

/** Returns how many steps are missing until the next find of this rarity, 1 when the next step brings it. */
export function stepsUntil(rarity: Exclude<FindRarity, "common">, steps: number): number {
  let step = steps + 1;
  while (rarityOfStep(step) !== rarity) step += 1;
  return step - steps;
}
