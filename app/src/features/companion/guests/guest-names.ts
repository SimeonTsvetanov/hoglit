// The name of every guest and the book that it comes from, by the permanent code. The names may change, the codes never.
import type { VisitorCode } from "@app/core/companion";
import type { RoomKey } from "../later-words.ts";

/** The keys of both texts of each guest. */
export const GUEST_TEXTS = {
  "white-rabbit": { name: "guest.white-rabbit", story: "guest.white-rabbit.story" },
  fox: { name: "guest.fox", story: "guest.fox.story" },
  mole: { name: "guest.mole", story: "guest.mole.story" },
  "puss-in-boots": { name: "guest.puss-in-boots", story: "guest.puss-in-boots.story" },
  tortoise: { name: "guest.tortoise", story: "guest.tortoise.story" },
  owl: { name: "guest.owl", story: "guest.owl.story" },
  bear: { name: "guest.bear", story: "guest.bear.story" },
  "frog-prince": { name: "guest.frog-prince", story: "guest.frog-prince.story" },
  "ugly-duckling": { name: "guest.ugly-duckling", story: "guest.ugly-duckling.story" },
  wolf: { name: "guest.wolf", story: "guest.wolf.story" },
  raven: { name: "guest.raven", story: "guest.raven.story" },
  lion: { name: "guest.lion", story: "guest.lion.story" },
} as const satisfies Readonly<
  Record<VisitorCode, { readonly name: RoomKey; readonly story: RoomKey }>
>;
