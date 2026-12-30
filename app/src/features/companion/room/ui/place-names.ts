// How the places of the gifts are called, for whoever does not see them shine.
import { fillText, useWords } from "../../../../shell/words/index.ts";
import { roomWords, shipWords } from "../../later-words.ts";
import { type CabinPlace, cabinOf, type GiftPlace, nameInCabin } from "../gift-places.ts";

/** The key of each name, and which of several alike it is. */
const NAMES = {
  garland: ["place.garland"],
  "shelf-1": ["place.shelf", 1],
  "shelf-2": ["place.shelf", 2],
  "shelf-3": ["place.shelf", 3],
  "shelf-4": ["place.shelf", 4],
  "shelf-5": ["place.shelf", 5],
  "shelf-6": ["place.shelf", 6],
  "bookcase-1": ["place.bookcase", 1],
  "bookcase-3": ["place.bookcase", 2],
  "bookcase-2": ["place.bookcase", 3],
  "left-wall-1": ["place.leftWall", 1],
  "left-wall-2": ["place.leftWall", 2],
  "left-wall-3": ["place.leftWall", 3],
  "left-wall-4": ["place.leftWall", 4],
  "right-wall-1": ["place.rightWall", 1],
  "right-wall-3": ["place.rightWall", 2],
  "right-wall-4": ["place.rightWall", 3],
  "right-wall-5": ["place.rightWall", 4],
  "right-wall-6": ["place.rightWall", 5],
  "right-wall-7": ["place.rightWall", 6],
  "right-wall-2": ["place.rightWall", 7],
  "right-wall-8": ["place.rightWall", 8],
  sill: ["place.sill"],
  desk: ["place.desk"],
  floor: ["place.floor", 1],
  "floor-2": ["place.floor", 2],
} as const satisfies Readonly<Partial<Record<GiftPlace, readonly [key: string, number?: number]>>>;

/** The same for a later cabin, and for the rug of the first one. */
const NAMES_IN_CABIN = {
  garland: undefined,
  "shelf-1": ["place.boards", 1],
  "shelf-2": ["place.boards", 2],
  "shelf-3": ["place.boards", 3],
  "left-1": ["place.left", 1],
  "left-2": ["place.left", 2],
  "right-1": ["place.right", 1],
  "right-2": ["place.right", 2],
  rug: ["place.rug"],
  "floor-1": ["place.large", 1],
  "floor-2": ["place.large", 2],
  "floor-3": ["place.large", 3],
} as const satisfies Readonly<
  Record<CabinPlace, readonly [key: string, number?: number] | undefined>
>;

const isNamedAtHome = (place: GiftPlace): place is keyof typeof NAMES => place in NAMES;

/** Returns how to say where something is. */
export function usePlaceName(): (place: GiftPlace) => string {
  const say = useWords(roomWords);
  const sayShip = useWords(shipWords);
  return (place) => {
    if (cabinOf(place) === "home" && isNamedAtHome(place)) {
      const [key, number] = NAMES[place];
      return fillText(say(key), { number: String(number) });
    }
    const name = NAMES_IN_CABIN[nameInCabin(place)];
    if (name === undefined) return say("place.garland");
    return fillText(sayShip(name[0]), { number: String(name[1]) });
  };
}
