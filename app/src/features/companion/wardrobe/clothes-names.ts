// The name of every piece of clothing, by its permanent code. The names may change, the codes never.
import type { ClothesCode } from "@app/core/companion";
import type { ClothesKey } from "../later-words.ts";

/** The key of each name. */
export const CLOTHES_NAMES = {
  scarf: "wear.scarf",
  sunglasses: "wear.sunglasses",
  beret: "wear.beret",
  "bow-tie": "wear.bow-tie",
  "straw-hat": "wear.straw-hat",
  "star-glasses": "wear.star-glasses",
  neckerchief: "wear.neckerchief",
  "flower-wreath": "wear.flower-wreath",
  monocle: "wear.monocle",
  "party-hat": "wear.party-hat",
  "striped-scarf": "wear.striped-scarf",
  "heart-glasses": "wear.heart-glasses",
  "detective-hat": "wear.detective-hat",
  pearls: "wear.pearls",
  "wizard-hat": "wear.wizard-hat",
  "half-glasses": "wear.half-glasses",
  lei: "wear.lei",
  "chef-hat": "wear.chef-hat",
  bell: "wear.bell",
  "eye-patch": "wear.eye-patch",
  "pirate-hat": "wear.pirate-hat",
  ruff: "wear.ruff",
  "top-hat": "wear.top-hat",
  crown: "wear.crown",
} as const satisfies Readonly<Record<ClothesCode, ClothesKey>>;
