// How the reader has arranged the ship: which gifts wait in their box, which furniture is still in the sea, what lies in the chest, and
// what is where. Only rules; what they decide is kept by ../things.ts.
import {
  type CabinCode,
  cabinsUpTo,
  FURNITURE,
  type FurnitureCode,
  furnitureUpTo,
  type GiftCode,
  GIFTS,
  giftsUpTo,
} from "@app/core/companion";
import type { MedalCode } from "../medal-codes.ts";
import type { ThingCode } from "../thing-codes.ts";
import { cabinOf, fits, type GiftPlace, isGiftPlace, placesIn } from "./gift-places.ts";

/** The things that were unwrapped or put somewhere, by their code, each with the name of its place. `undefined` is the chest. */
export type KeptThings = ReadonlyMap<string, string | undefined>;

/** Where every thing is. */
export interface Arrangement {
  /** Not unwrapped yet, the gift of the lowest level first. */
  readonly waiting: readonly GiftCode[];
  /** The furniture that bites and was not pulled out yet, the oldest first. */
  readonly inSea: readonly FurnitureCode[];
  /** The gifts and the furniture that are nowhere, the newest furniture first. */
  readonly chest: readonly (GiftCode | FurnitureCode)[];
  /** The rewards that are nowhere. Whoever earns one finds it here at once. */
  readonly medals: readonly MedalCode[];
  readonly placed: ReadonlyMap<GiftPlace, ThingCode>;
}

/** What has to be kept when something is moved. */
export interface Move {
  readonly code: ThingCode;
  readonly place: GiftPlace | undefined;
}

/**
 * Works out where everything is. Whatever has no place here lies in the chest, so that nothing is ever lost: a place that only
 * a newer version knows, one in a cabin that is not open on this device yet, or one of two things that two devices have put into
 * the same place.
 *
 * @param steps - How many steps the hedgehog has made: they bring the furniture.
 * @param medals - The rewards that were earned.
 */
export function arrange(
  { level, steps }: { readonly level: number; readonly steps: number },
  things: KeptThings,
  medals: readonly MedalCode[],
): Arrangement {
  const open: ReadonlySet<CabinCode> = new Set(cabinsUpTo(level));
  const pulled = FURNITURE.map(({ code }) => code).filter((code) => things.has(code));
  const unwrapped = GIFTS.map(({ code }) => code).filter((code) => things.has(code));
  const placed = new Map<GiftPlace, ThingCode>();
  for (const code of [...unwrapped, ...pulled, ...medals]) {
    const place = things.get(code);
    // Of two in one place the later one of these lists stays: on every device the same one.
    if (place === undefined || !isGiftPlace(place)) continue;
    if (fits(code, place) && open.has(cabinOf(place))) placed.set(place, code);
  }
  const inPlace = new Set<ThingCode>(placed.values());
  return {
    waiting: giftsUpTo(level).filter((code) => !things.has(code)),
    inSea: furnitureUpTo(steps).filter((code) => !things.has(code)),
    chest: [...pulled.toReversed(), ...unwrapped].filter((code) => !inPlace.has(code)),
    medals: medals.filter((code) => !inPlace.has(code)),
    placed,
  };
}

/** Returns the place of a thing, or `undefined` for one in the chest. */
export function placeOfThing({ placed }: Arrangement, code: ThingCode): GiftPlace | undefined {
  return [...placed].find(([, there]) => there === code)?.[0];
}

/**
 * Lists what changes when a thing goes to a place. What was there before changes places with it, or goes into the chest where
 * it does not fit.
 *
 * @param to - `undefined` puts it into the chest.
 */
export function movesFor(
  arrangement: Arrangement,
  code: ThingCode,
  to: GiftPlace | undefined,
): readonly Move[] {
  const from = placeOfThing(arrangement, code);
  const before = to && arrangement.placed.get(to);
  const move: Move = { code, place: to };
  if (before === undefined || before === code) return [move];
  const goesBack = from !== undefined && fits(before, from);
  return [{ code: before, place: goesBack ? from : undefined }, move];
}

/** Lists what lies in the chest and has a place in this cabin. A cupboard does not fit into the first one. */
export const fitsIn =
  (cabin: CabinCode) =>
  (code: ThingCode): boolean =>
    placesIn(cabin).some((place) => fits(code, place));
