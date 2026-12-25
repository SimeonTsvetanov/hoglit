// The texts of this module, one file per language: those that it has from the first moment on, and apart from them those of the
// room and of the finds, which nobody needs before one of them is open.
import { defineWords } from "@app/core/contracts";
import type finds from "./finds/words/finds-en.json";
import type room from "./room-words/room-en.json";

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

/** What is said about the finds from the sea, and their names. Wait for them with `useFindWords` first. */
export const findWords = defineWords({
  en: () => import("./finds/words/finds-en.json"),
  bg: () => import("./finds/words/finds-bg.json"),
});

/** The keys of the texts of the finds. */
export type FindKey = keyof typeof finds;

/** The keys of the texts of the room. */
export type RoomKey = keyof typeof room;
