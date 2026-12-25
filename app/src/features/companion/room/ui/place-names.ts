// How the places of the gifts are called, for whoever does not see them shine.
import { fillText, useWords } from "../../../../shell/words/index.ts";
import { roomWords } from "../../words.ts";
import type { GiftPlace } from "../gift-places.ts";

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
  "bookcase-2": ["place.bookcase", 2],
  "left-wall-1": ["place.leftWall", 1],
  "left-wall-2": ["place.leftWall", 2],
  "right-wall-1": ["place.rightWall", 1],
  "right-wall-2": ["place.rightWall", 2],
  sill: ["place.sill"],
  desk: ["place.desk"],
  floor: ["place.floor"],
} as const satisfies Readonly<Record<GiftPlace, readonly [key: string, number?: number]>>;

/** Returns how to say where something is. */
export function usePlaceName(): (place: GiftPlace) => string {
  const say = useWords(roomWords);
  return (place) => {
    const [key, number] = NAMES[place];
    return fillText(say(key), { number: String(number) });
  };
}
