// The ship of somebody who has read for years: every cabin is open, and every thing stands where it suits.
import {
  type CabinCode,
  CABINS,
  CLOTHES,
  FURNITURE,
  GIFTS,
  LAST_LEVEL,
  type Outfit,
  type Voyage,
} from "@app/core/companion";
import { REWARDS } from "@app/core/rewards";
import { medalOf } from "../medal-codes.ts";
import { fits, type GiftPlace, placesIn } from "../room/gift-places.ts";
import { suitableCabin } from "../ship/suitable-cabin.ts";
import type { ThingCode } from "../thing-codes.ts";

const CABIN_CODES: readonly CabinCode[] = CABINS.map(({ code }) => code);

/** Level 100, and every cabin was seen: the story of the ship is not told again. */
export const FINISHED_VOYAGE: Voyage = { level: LAST_LEVEL, cabins: CABINS.length };
/** Every piece of clothing hangs in the wardrobe, and none is new. */
export const FULL_WARDROBE: Outfit = { seen: CLOTHES.length };

/** Puts every thing into the first free place where it fits, the furniture into the cabin of its set. The rest lies in the chest. */
export function placeEverything(): ReadonlyMap<ThingCode, GiftPlace | undefined> {
  const placed = new Map<GiftPlace, ThingCode>();
  const things = new Map<ThingCode, GiftPlace | undefined>();
  const put = (code: ThingCode, cabins: readonly CabinCode[]): void => {
    const place = cabins.flatMap(placesIn).find((name) => fits(code, name) && !placed.has(name));
    if (place !== undefined) placed.set(place, code);
    things.set(code, place);
  };
  for (const { code } of FURNITURE) {
    const own = suitableCabin(code, CABIN_CODES, placed);
    put(code, own === undefined ? CABIN_CODES : [own, ...CABIN_CODES]);
  }
  for (const { code } of GIFTS) put(code, CABIN_CODES);
  for (const { code } of REWARDS) put(medalOf(code), CABIN_CODES);
  return things;
}
