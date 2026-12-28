// Which cabin a new piece of furniture suits, so that the reader comes to a place that is free for it.
import { type CabinCode, type FurnitureCode, furnitureOf } from "@app/core/companion";
import type { Arrangement } from "../room/arrangement.ts";
import { fits, type GiftPlace, placesIn } from "../room/gift-places.ts";

/** The cabin for which a set was made. The others go wherever there is room. */
const CABIN_OF_SET: Readonly<Partial<Record<string, CabinCode>>> = {
  galley: "galley",
  reading: "library",
  music: "music",
  treasure: "finds",
  guest: "guest",
  cloud: "guest",
  chart: "chart",
  garden: "garden",
  forest: "garden",
  picnic: "garden",
  stars: "lookout",
};

const freeFor = (cabin: CabinCode, code: FurnitureCode, placed: Arrangement["placed"]): number =>
  placesIn(cabin).filter((place: GiftPlace) => fits(code, place) && !placed.has(place)).length;

/**
 * Chooses the cabin: that of its set when it is open and has room, else the one with the most room, the newest of several.
 *
 * @param open - The open cabins, the first one first.
 * @returns `undefined` when the piece fits into no open cabin, full or not.
 */
export function suitableCabin(
  code: FurnitureCode,
  open: readonly CabinCode[],
  placed: Arrangement["placed"],
): CabinCode | undefined {
  const own = CABIN_OF_SET[furnitureOf(code).set];
  if (own !== undefined && open.includes(own) && freeFor(own, code, placed) > 0) return own;
  const possible = open.filter((cabin) => placesIn(cabin).some((place) => fits(code, place)));
  return possible
    .toReversed()
    .toSorted((one, other) => freeFor(other, code, placed) - freeFor(one, code, placed))[0];
}
