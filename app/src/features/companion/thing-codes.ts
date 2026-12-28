// What the reader can put into a cabin: a gift that a level has given, a piece of furniture from the sea, or a reward that was earned.
import {
  type FurnitureCode,
  furnitureOf,
  type GiftCode,
  type Holding,
  holdingOf,
  isFurnitureCode,
} from "@app/core/companion";
import { isMedal, type MedalCode } from "./medal-codes.ts";

/** The permanent code of a thing in a cabin. */
export type ThingCode = GiftCode | FurnitureCode | MedalCode;

/** Returns where a thing can be. A reward has a ribbon to hang by, and leans on a board as well. */
export function holdingOfThing(code: ThingCode): Holding {
  if (isMedal(code)) return "hangs";
  return isFurnitureCode(code) ? furnitureOf(code).holding : holdingOf(code);
}
