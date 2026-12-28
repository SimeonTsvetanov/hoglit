// One way to name everything that the hedgehog can have: `family.set.name`. The devices of readers keep the shorter codes of before,
// which are never changed; the same word is a code in two of those lists, and only the full one tells the two apart.
import { CLOTHES } from "./clothes.ts";
import { FINDS } from "./finds.ts";
import { GIFTS } from "./gifts.ts";

/** What a short code belongs to. Furniture, paints and cabins have had their full code from the start. */
export type ThingFamily = "gift" | "find" | "wear";

/** The sets of the gifts, each with the level of its first one. */
const GIFT_SETS = [
  ["keepsake", 2],
  ["voyage", 52],
  ["tales", 59],
  ["music", 66],
  ["garden", 73],
  ["inventions", 80],
  ["sky", 87],
  ["legends", 94],
] as const;

function setOfGift(code: string): string | undefined {
  const index = GIFTS.findIndex((gift) => gift.code === code);
  return index < 0 ? undefined : GIFT_SETS.findLast(([, from]) => from <= index + 2)?.[0];
}

const SET_IN: Readonly<Record<ThingFamily, (code: string) => string | undefined>> = {
  gift: setOfGift,
  find: (code) =>
    Object.entries(FINDS).find(([, codes]) => (codes as readonly string[]).includes(code))?.[0],
  wear: (code) => (CLOTHES.some((piece) => piece.code === code) ? "books" : undefined),
};

/**
 * Returns the full code of a thing that is kept under a shorter one, or `undefined` when the family does not have it.
 *
 * @example
 * fullCodeOf("gift", "crown"); // "gift.keepsake.crown"
 */
export function fullCodeOf(family: ThingFamily, code: string): string | undefined {
  const set = SET_IN[family](code);
  return set && `${family}.${set}.${code}`;
}
