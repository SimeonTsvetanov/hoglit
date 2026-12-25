// What the hedgehog wears: what the reader has chosen, or what belongs to its age.
import {
  type Age,
  type ClothesCode,
  isClothesCode,
  type Outfit,
  WEAR_PLACES,
  type WearPlace,
  WEARS_NOTHING,
} from "@app/core/companion";

/** What belongs to an age and is not earned. */
export type OwnClothesCode = "beanie" | "round-glasses" | "laurel";

type OwnClothes = Readonly<Partial<Record<WearPlace, OwnClothesCode>>>;

const YOUNG: OwnClothes = { head: "beanie" };
const GROWN: OwnClothes = { eyes: "round-glasses" };

/** What each age wears by itself. */
export const OWN_CLOTHES: Readonly<Record<Age, OwnClothes>> = {
  baby: YOUNG,
  littleOne: YOUNG,
  explorer: YOUNG,
  bookLover: GROWN,
  storyteller: GROWN,
  sage: { eyes: "round-glasses", head: "laurel" },
};

/** Whatever it can wear: its own, or earned with a book. */
export type WornCode = OwnClothesCode | ClothesCode;

/** What the reader has chosen, without how much of it was seen. */
export type Chosen = Pick<Outfit, WearPlace>;

/** From the neck up: a hat lies over the glasses, and those over a scarf. */
const FROM_THE_NECK_UP: readonly WearPlace[] = WEAR_PLACES.toReversed();

/** Lists what is drawn, the lowest first. A code that this version does not know leaves what belongs to the age. */
export function wornBy(age: Age, chosen: Chosen): readonly WornCode[] {
  return FROM_THE_NECK_UP.flatMap((place): readonly WornCode[] => {
    const code = chosen[place];
    if (code === WEARS_NOTHING) return [];
    if (code !== undefined && isClothesCode(code)) return [code];
    const own = OWN_CLOTHES[age][place];
    return own === undefined ? [] : [own];
  });
}
