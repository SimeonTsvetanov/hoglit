// The texts of this module, one file per language: those that it has from the first moment on, and apart from them those of the
// room, of the finds, of the wardrobe and of the books on their way, which nobody needs before one of them is open.
import { defineWords } from "@app/core/contracts";
import type bringing from "./bringing/words/bringing-en.json";
import type clothes from "./wardrobe/words/clothes-en.json";
import type finds from "./finds/words/finds-en.json";
import type room from "./room-words/room-en.json";
import type ship from "./ship-words/ship-en.json";

/** The word files of `feature.companion`. */
export const companionWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});

/** What stands in the room, and the names of the gifts. Wait for them with `useRoomWords` first. */
export const roomWords = defineWords({
  en: () => import("./room-words/room-en.json"),
  bg: () => import("./room-words/room-bg.json"),
});

/** What is said on the ship, and the names of its cabins and of the furniture. Wait for them with `useShipWords` first. */
export const shipWords = defineWords({
  en: () => import("./ship-words/ship-en.json"),
  bg: () => import("./ship-words/ship-bg.json"),
});

/** The keys of the texts of the ship. */
export type ShipKey = keyof typeof ship;

/** What is said about the finds from the sea, and their names. Wait for them with `useFindWords` first. */
export const findWords = defineWords({
  en: () => import("./finds/words/finds-en.json"),
  bg: () => import("./finds/words/finds-bg.json"),
});

/** The keys of the texts of the finds. */
export type FindKey = keyof typeof finds;

/** What the wardrobe says, and the names of the clothes. Wait for them with `useClothesWords` first. */
export const clothesWords = defineWords({
  en: () => import("./wardrobe/words/clothes-en.json"),
  bg: () => import("./wardrobe/words/clothes-bg.json"),
});

/** The keys of the texts of the wardrobe. */
export type ClothesKey = keyof typeof clothes;

/** What the hedgehog says while it brings a book. Wait for them with `bringing/use-bringing-words.ts` first. */
export const bringingWords = defineWords({
  en: () => import("./bringing/words/bringing-en.json"),
  bg: () => import("./bringing/words/bringing-bg.json"),
});

/** The keys of the texts while a book comes. */
export type BringingKey = keyof typeof bringing;

/** The keys of the texts of the room. */
export type RoomKey = keyof typeof room;
