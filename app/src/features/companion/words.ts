// The texts of this module, one file per language: those that it has from the first moment on, and apart from them those
// of the room with the names of the gifts, which nobody needs before the room or the trail is open.
import { defineWords } from "@app/core/contracts";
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

/** The keys of the texts of the room. */
export type RoomKey = keyof typeof room;
