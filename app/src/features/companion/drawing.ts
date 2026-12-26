// Which of the approved drawings shows which age, and in which mood. There are three, and six ages: each stands for two of them
// until the others are drawn. The moods of one drawing differ only in the face, which app/test/hedgehog-drawings.test.ts checks;
// rolled up it has a drawing of its own.
import type { Age, Mood } from "@app/core/companion";
import boat from "./pictures/boat.svg";
import curled from "./pictures/hedgehog-curled.svg";
import grownAsleep from "./pictures/hedgehog-grown-asleep.svg";
import grownHungry from "./pictures/hedgehog-grown-hungry.svg";
import grownProud from "./pictures/hedgehog-grown-proud.svg";
import grown from "./pictures/hedgehog-grown.svg";
import oldAsleep from "./pictures/hedgehog-old-asleep.svg";
import oldCurled from "./pictures/hedgehog-old-curled.svg";
import oldHungry from "./pictures/hedgehog-old-hungry.svg";
import oldProud from "./pictures/hedgehog-old-proud.svg";
import old from "./pictures/hedgehog-old.svg";
import youngAsleep from "./pictures/hedgehog-young-asleep.svg";
import youngHungry from "./pictures/hedgehog-young-hungry.svg";
import youngProud from "./pictures/hedgehog-young-proud.svg";
import young from "./pictures/hedgehog-young.svg";

/** The address of the boat alone. */
export const BOAT: string = boat;

type Moods = Readonly<Record<Mood, string>>;

const YOUNG: Moods = {
  proud: youngProud,
  lively: young,
  hungry: youngHungry,
  asleep: youngAsleep,
  curled,
};
const GROWN: Moods = {
  proud: grownProud,
  lively: grown,
  hungry: grownHungry,
  asleep: grownAsleep,
  curled, // only its coat is seen, and that is the one of the young
};
const OLD: Moods = {
  proud: oldProud,
  lively: old,
  hungry: oldHungry,
  asleep: oldAsleep,
  curled: oldCurled,
};

const BY_AGE: Readonly<Record<Age, Moods>> = {
  baby: YOUNG,
  littleOne: YOUNG,
  explorer: YOUNG,
  bookLover: GROWN,
  storyteller: GROWN,
  sage: OLD,
};

/** Where each drawing has its head: all clothes are drawn for one head, and are moved onto it. */
const YOUNG_HEAD = "translate(64 171.36) scale(.88)";
const GROWN_HEAD = "translate(84.48 148.55) scale(.7776)";
const OLD_HEAD = "translate(88 138) scale(.76)";

/** Rolled up it is a small head in the middle of the coat, at every age. */
const CURLED_HEAD = "translate(118 258.6) scale(.61)";

const HEAD_OF: Readonly<Record<Age, string>> = {
  baby: YOUNG_HEAD,
  littleOne: YOUNG_HEAD,
  explorer: YOUNG_HEAD,
  bookLover: GROWN_HEAD,
  storyteller: GROWN_HEAD,
  sage: OLD_HEAD,
};

/** Returns the way from the head of the clothes to the head of the hedgehog. */
export const headOf = (age: Age, mood?: Mood): string =>
  mood === "curled" ? CURLED_HEAD : HEAD_OF[age];

/** Returns the address of the drawing of the hedgehog at an age. Without a mood it is lively. */
export function drawingOf(age: Age, mood: Mood = "lively"): string {
  return BY_AGE[age][mood];
}
