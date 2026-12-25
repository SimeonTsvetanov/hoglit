// How the reader has arranged the room: which gifts wait in their box, what lies in the chest, and what is where. Only rules;
// what they decide is kept by ../things.ts.
import { type GiftCode, GIFTS, giftsUpTo } from "@app/core/companion";
import type { MedalCode, ThingCode } from "../thing-codes.ts";
import { fits, type GiftPlace, isGiftPlace } from "./gift-places.ts";

/** The things that were unwrapped or put somewhere, by their code, each with the name of its place. `undefined` is the chest. */
export type KeptThings = ReadonlyMap<string, string | undefined>;

/** Where every thing is. */
export interface Arrangement {
  /** Not unwrapped yet, the gift of the lowest level first. */
  readonly waiting: readonly GiftCode[];
  /** The gifts that are nowhere. */
  readonly chest: readonly GiftCode[];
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
 * a newer version knows, or one of two things that two devices have put into the same place.
 *
 * @param medals - The rewards that were earned.
 */
export function arrange(
  level: number,
  things: KeptThings,
  medals: readonly MedalCode[],
): Arrangement {
  const unwrapped = GIFTS.map(({ code }) => code).filter((code) => things.has(code));
  const placed = new Map<GiftPlace, ThingCode>();
  for (const code of [...unwrapped, ...medals]) {
    const place = things.get(code);
    // Of two in one place the later one of these lists stays: on every device the same one.
    if (place !== undefined && isGiftPlace(place) && fits(code, place)) placed.set(place, code);
  }
  const inPlace = new Set<ThingCode>(placed.values());
  return {
    waiting: giftsUpTo(level).filter((code) => !things.has(code)),
    chest: unwrapped.filter((code) => !inPlace.has(code)),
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
