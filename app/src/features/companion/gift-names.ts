// The name of every gift, by its permanent code. The names may change, the codes never.
import type { GiftCode } from "@app/core/companion";
import { useWords } from "../../shell/words/index.ts";
import { type RoomKey, roomWords } from "./words.ts";

/** The key of each name in the word files. */
const NAME_OF = {
  "boat-picture": "gift.boat-picture",
  mug: "gift.mug",
  tulip: "gift.tulip",
  lights: "gift.lights",
  "rubber-duck": "gift.rubber-duck",
  kite: "gift.kite",
  "portrait-baby": "gift.portrait-baby",
  lantern: "gift.lantern",
  "paper-boat": "gift.paper-boat",
  "snow-globe": "gift.snow-globe",
  compass: "gift.compass",
  flags: "gift.flags",
  rocket: "gift.rocket",
  bell: "gift.bell",
  "portrait-young": "gift.portrait-young",
  "moon-lamp": "gift.moon-lamp",
  "straw-hat": "gift.straw-hat",
  "ship-bottle": "gift.ship-bottle",
  cactus: "gift.cactus",
  "treasure-map": "gift.treasure-map",
  robot: "gift.robot",
  yarn: "gift.yarn",
  dinosaur: "gift.dinosaur",
  telescope: "gift.telescope",
  "paper-stars": "gift.paper-stars",
  anchor: "gift.anchor",
  "music-box": "gift.music-box",
  hourglass: "gift.hourglass",
  "portrait-explorer": "gift.portrait-explorer",
  "leaf-picture": "gift.leaf-picture",
  castle: "gift.castle",
  "dream-catcher": "gift.dream-catcher",
  whale: "gift.whale",
  violin: "gift.violin",
  "mushroom-lamp": "gift.mushroom-lamp",
  crystal: "gift.crystal",
  "ship-wheel": "gift.ship-wheel",
  typewriter: "gift.typewriter",
  "autumn-leaves": "gift.autumn-leaves",
  balloon: "gift.balloon",
  dragon: "gift.dragon",
  mask: "gift.mask",
  aquarium: "gift.aquarium",
  "wizard-hat": "gift.wizard-hat",
  "knight-helmet": "gift.knight-helmet",
  "northern-lights": "gift.northern-lights",
  crown: "gift.crown",
  train: "gift.train",
  planets: "gift.planets",
  "star-lamp": "gift.star-lamp",
} as const satisfies Readonly<Record<GiftCode, RoomKey>>;

/** Returns how to say what a gift is. Only for what is drawn after `useRoomWords`. */
export function useGiftName(): (code: GiftCode) => string {
  const say = useWords(roomWords);
  return (code) => say(NAME_OF[code]);
}
