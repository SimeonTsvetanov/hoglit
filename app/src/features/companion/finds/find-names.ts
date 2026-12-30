// The name of every find, and the book that a treasure comes from, by the permanent code. The names may change, the codes never.
import type { FindCode, FINDS } from "@app/core/companion";
import type { FindKey } from "../later-words.ts";

/** The key of each name. */
export const FIND_NAMES = {
  scallop: "find.scallop",
  "white-pebble": "find.white-pebble",
  feather: "find.feather",
  "green-glass": "find.green-glass",
  starfish: "find.starfish",
  cork: "find.cork",
  mussel: "find.mussel",
  crab: "find.crab",
  button: "find.button",
  "spiral-shell": "find.spiral-shell",
  driftwood: "find.driftwood",
  "striped-pebble": "find.striped-pebble",
  "sea-urchin": "find.sea-urchin",
  knot: "find.knot",
  "blue-glass": "find.blue-glass",
  "sand-dollar": "find.sand-dollar",
  seaweed: "find.seaweed",
  "heart-pebble": "find.heart-pebble",
  "message-bottle": "find.message-bottle",
  pearl: "find.pearl",
  "old-key": "find.old-key",
  seahorse: "find.seahorse",
  "captain-hat": "find.captain-hat",
  amber: "find.amber",
  nautilus: "find.nautilus",
  "glass-float": "find.glass-float",
  "pocket-watch": "find.pocket-watch",
  "red-coral": "find.red-coral",
  "silver-spoon": "find.silver-spoon",
  "mermaid-comb": "find.mermaid-comb",
  doubloon: "find.doubloon",
  "drink-me": "find.drink-me",
  "tin-soldier": "find.tin-soldier",
  "magic-lamp": "find.magic-lamp",
  "diving-helmet": "find.diving-helmet",
  "glass-slipper": "find.glass-slipper",
  harpoon: "find.harpoon",
  "golden-fish": "find.golden-fish",
  "goatskin-umbrella": "find.goatskin-umbrella",
  trident: "find.trident",
  "golden-fleece": "find.golden-fleece",
  excalibur: "find.excalibur",
} as const satisfies Readonly<Record<FindCode, FindKey>>;

/** The key of the line about each treasure. */
const STORIES: Readonly<Record<(typeof FINDS)["treasure"][number], FindKey>> = {
  doubloon: "story.doubloon",
  "drink-me": "story.drink-me",
  "tin-soldier": "story.tin-soldier",
  "magic-lamp": "story.magic-lamp",
  "diving-helmet": "story.diving-helmet",
  "glass-slipper": "story.glass-slipper",
  harpoon: "story.harpoon",
  "golden-fish": "story.golden-fish",
  "goatskin-umbrella": "story.goatskin-umbrella",
  trident: "story.trident",
  "golden-fleece": "story.golden-fleece",
  excalibur: "story.excalibur",
};

/** Returns the key of the line that says which book a find comes from. Only treasures have one. */
export const storyOf = (code: FindCode): FindKey | undefined =>
  Object.entries(STORIES).find(([treasure]) => treasure === code)?.[1];
