// How the reader has arranged the room: which gifts wait in their box, which lie in the chest, and what is where. Only rules;
// what they decide is kept by ../things.ts.
import { type GiftCode, GIFTS, giftsUpTo } from "@app/core/companion";
import { fits, type GiftPlace, isGiftPlace } from "./gift-places.ts";

/** The things that were unwrapped, by their code, each with the name of its place. `undefined` is the chest. */
export type KeptThings = ReadonlyMap<string, string | undefined>;

/** Where every gift is. */
export interface Arrangement {
  /** Not unwrapped yet, the gift of the lowest level first. */
  readonly waiting: readonly GiftCode[];
  readonly chest: readonly GiftCode[];
  readonly placed: ReadonlyMap<GiftPlace, GiftCode>;
}

/** What has to be kept when something is moved. */
export interface Move {
  readonly code: GiftCode;
  readonly place: GiftPlace | undefined;
}

/**
 * Works out where everything is. Whatever has no place here lies in the chest, so that nothing is ever lost: a place that only
 * a newer version knows, or one of two things that two devices have put into the same place.
 */
export function arrange(level: number, things: KeptThings): Arrangement {
  const unwrapped = GIFTS.map(({ code }) => code).filter((code) => things.has(code));
  const placed = new Map<GiftPlace, GiftCode>();
  for (const code of unwrapped) {
    const place = things.get(code);
    // Of two in one place the later gift stays: on every device the same one.
    if (place !== undefined && isGiftPlace(place) && fits(code, place)) placed.set(place, code);
  }
  const inPlace = new Set(placed.values());
  return {
    waiting: giftsUpTo(level).filter((code) => !things.has(code)),
    chest: unwrapped.filter((code) => !inPlace.has(code)),
    placed,
  };
}

/** Returns the place of a thing, or `undefined` for one in the chest. */
export function placeOfGift({ placed }: Arrangement, code: GiftCode): GiftPlace | undefined {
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
  code: GiftCode,
  to: GiftPlace | undefined,
): readonly Move[] {
  const from = placeOfGift(arrangement, code);
  const before = to && arrangement.placed.get(to);
  const move: Move = { code, place: to };
  if (before === undefined || before === code) return [move];
  const goesBack = from !== undefined && fits(before, from);
  return [{ code: before, place: goesBack ? from : undefined }, move];
}
