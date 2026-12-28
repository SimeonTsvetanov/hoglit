// The gift of each level: a thing for the room. The list is the rule, so that two devices give the same without asking anybody.

/**
 * Where a thing can be. What stands needs a board below it. What hangs has a hook, and can lean on a board too. A garland goes
 * along the ceiling. A piece of furniture stands on the floor, and a rug lies there under the hedgehog.
 */
export type Holding = "stands" | "hangs" | "garland" | "floor" | "rug";

/** One thing for the room. */
interface GiftRow {
  /** Its permanent code. Never renamed and never used for another thing: it lies on the devices of readers. */
  readonly code: string;
  readonly holding: Holding;
}

const stands = <Code extends string>(code: Code) => ({ code, holding: "stands" }) as const;
const hangs = <Code extends string>(code: Code) => ({ code, holding: "hangs" }) as const;
const garland = <Code extends string>(code: Code) => ({ code, holding: "garland" }) as const;

/** The gifts in the order of the levels: the first belongs to level 2. A new one is added at the end. */
export const GIFTS = [
  hangs("boat-picture"),
  stands("mug"),
  stands("tulip"),
  garland("lights"),
  stands("rubber-duck"),
  hangs("kite"),
  // Level 8: the hedgehog is no baby any more.
  hangs("portrait-baby"),
  stands("lantern"),
  stands("paper-boat"),
  stands("snow-globe"),
  hangs("compass"),
  garland("flags"),
  stands("rocket"),
  hangs("bell"),
  // Level 16.
  hangs("portrait-young"),
  stands("moon-lamp"),
  hangs("straw-hat"),
  stands("ship-bottle"),
  stands("cactus"),
  hangs("treasure-map"),
  stands("robot"),
  stands("yarn"),
  stands("dinosaur"),
  stands("telescope"),
  garland("paper-stars"),
  hangs("anchor"),
  stands("music-box"),
  stands("hourglass"),
  // Level 30.
  hangs("portrait-explorer"),
  hangs("leaf-picture"),
  stands("castle"),
  hangs("dream-catcher"),
  stands("whale"),
  hangs("violin"),
  stands("mushroom-lamp"),
  stands("crystal"),
  hangs("ship-wheel"),
  stands("typewriter"),
  garland("autumn-leaves"),
  hangs("balloon"),
  stands("dragon"),
  hangs("mask"),
  stands("aquarium"),
  stands("wizard-hat"),
  stands("knight-helmet"),
  hangs("northern-lights"),
  stands("crown"),
  stands("train"),
  hangs("planets"),
  stands("star-lamp"),
  // Levels 52 to 58: the voyage.
  stands("sextant"),
  hangs("figurehead"),
  hangs("barometer"),
  stands("spyglass"),
  hangs("signal-flags"),
  stands("ships-log"),
  stands("harbour-lamp"),
  // Levels 59 to 65: the tales.
  stands("beanstalk"),
  stands("gingerbread-house"),
  hangs("magic-mirror"),
  stands("spinning-wheel"),
  stands("pumpkin-coach"),
  hangs("flying-carpet"),
  stands("enchanted-rose"),
  // Levels 66 to 72: the music.
  stands("harp"),
  hangs("trumpet"),
  stands("accordion"),
  stands("xylophone"),
  hangs("tambourine"),
  stands("grand-piano"),
  hangs("golden-record"),
  // Levels 73 to 79: the garden.
  stands("bonsai"),
  hangs("butterfly-frame"),
  stands("beehive"),
  hangs("bird-house"),
  stands("sunflower"),
  stands("terrarium"),
  stands("orchid"),
  // Levels 80 to 86: the inventions.
  stands("light-bulb"),
  hangs("airship"),
  stands("steam-engine"),
  stands("orrery"),
  stands("submarine"),
  stands("camera"),
  hangs("flying-machine"),
  // Levels 87 to 93: the sky.
  hangs("comet"),
  hangs("sun-mask"),
  stands("cloud-lamp"),
  stands("meteorite"),
  hangs("rainbow"),
  stands("moon-rover"),
  hangs("star-map"),
  // Levels 94 to 100: the legends.
  stands("phoenix"),
  stands("unicorn"),
  stands("mermaid"),
  stands("dragon-egg"),
  hangs("round-shield"),
  stands("golden-book"),
  stands("golden-hedgehog"),
] as const satisfies readonly GiftRow[];

/** The permanent code of a gift. */
export type GiftCode = (typeof GIFTS)[number]["code"];

/** The first level that gives something: at level 1 the hedgehog itself has just come. */
const FIRST_LEVEL_WITH_GIFT = 2;

/** Returns what a level gives, or `undefined` for the first one and for those whose gift is not drawn yet. */
export function giftOfLevel(level: number): GiftCode | undefined {
  return GIFTS[level - FIRST_LEVEL_WITH_GIFT]?.code;
}

/** Lists what every level up to this one has given, in the order in which it came. */
export function giftsUpTo(level: number): readonly GiftCode[] {
  return GIFTS.slice(0, Math.max(0, level - FIRST_LEVEL_WITH_GIFT + 1)).map(({ code }) => code);
}

/** Returns the level that gives this. */
export function levelOfGift(code: GiftCode): number {
  return GIFTS.findIndex((gift) => gift.code === code) + FIRST_LEVEL_WITH_GIFT;
}

/** Returns where a gift can be. */
export function holdingOf(code: GiftCode): Holding {
  // Every code is in the list, so it is always found; `??` only tells the compiler.
  return (GIFTS.find((gift) => gift.code === code) ?? GIFTS[0]).holding;
}

/** Tells a code of this list from one that only a newer version of the app knows. */
export function isGiftCode(code: string): code is GiftCode {
  return GIFTS.some((gift) => gift.code === code);
}
