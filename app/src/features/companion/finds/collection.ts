// What the reader has of the finds, worked out from the steps and from how many of them were taken out of the boat.
import {
  type FindCode,
  type FindRarity,
  FINDS,
  findsBetween,
  growthOf,
  stepsOf,
  stepsUntil,
} from "@app/core/companion";
import type { ReadingRecords } from "@app/core/metrics";

/** One find of the collection. */
export interface CollectedFind {
  readonly code: FindCode;
  /** How often it has come. 0 when it was not found yet. */
  readonly times: number;
}

/** What waits in the boat, and what is in the jar. */
export interface Collection {
  /** All steps so far: taking out what waits brings `openedFinds` to this number. */
  readonly steps: number;
  /** What the boat has brought since it was emptied, the oldest first. */
  readonly waiting: readonly FindCode[];
  /** Every find by its rarity. What still waits is not told here. */
  readonly groups: Readonly<Record<FindRarity, readonly CollectedFind[]>>;
  /** How many different ones are in the jar, and how many there are. */
  readonly found: number;
  readonly all: number;
  /** The different ones that came last, the newest first. */
  readonly newest: readonly FindCode[];
  /** In how many steps the next rare one and the next treasure come. */
  readonly until: Readonly<Record<Exclude<FindRarity, "common">, number>>;
}

/** Works out the collection. A count above the steps, which only another device can have written, counts as all of them. */
export function collectionOf(records: ReadingRecords, openedFinds: number): Collection {
  const steps = stepsOf(growthOf(records.sessions, records.earlierGrowth));
  const opened = findsBetween(0, Math.min(openedFinds, steps));
  const times = Map.groupBy(opened, (code) => code);
  const collected = (codes: readonly FindCode[]): readonly CollectedFind[] =>
    codes.map((code) => ({ code, times: times.get(code)?.length ?? 0 }));
  return {
    steps,
    waiting: findsBetween(openedFinds, steps),
    groups: {
      common: collected(FINDS.common),
      seldom: collected(FINDS.seldom),
      treasure: collected(FINDS.treasure),
    },
    found: times.size,
    all: Object.values(FINDS).flat().length,
    newest: [...new Set(opened.toReversed())],
    until: { seldom: stepsUntil("seldom", steps), treasure: stepsUntil("treasure", steps) },
  };
}

/** Returns how rare a find is. */
export function rarityOf(code: FindCode): FindRarity {
  const isIn = (codes: readonly FindCode[]): boolean => codes.includes(code);
  if (isIn(FINDS.treasure)) return "treasure";
  return isIn(FINDS.seldom) ? "seldom" : "common";
}
