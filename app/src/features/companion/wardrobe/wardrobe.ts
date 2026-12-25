// What is in the wardrobe: how many pieces the finished books have brought, and which of them are new.
import { CLOTHES, type ClothesCode, clothesOf, type Outfit } from "@app/core/companion";
import type { ReadingRecords } from "@app/core/metrics";
import { finishedBooks } from "@app/core/rewards";

/** The clothes of a reader. */
export interface Wardrobe {
  /** All that hang in it, in the order in which they came. */
  readonly owned: readonly ClothesCode[];
  /** Those that the reader has not seen yet. */
  readonly fresh: ReadonlySet<ClothesCode>;
  /** How many there are at all. */
  readonly all: number;
}

/** Looks into the wardrobe. What was seen once stays, also when the reading history is deleted. */
export function wardrobeOf(records: ReadingRecords, { seen }: Pick<Outfit, "seen">): Wardrobe {
  const owned = clothesOf(Math.max(seen, finishedBooks(records)));
  return { owned, fresh: new Set(owned.slice(seen)), all: CLOTHES.length };
}
