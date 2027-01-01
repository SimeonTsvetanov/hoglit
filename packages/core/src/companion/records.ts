// The eight kinds that keep something of the hedgehog itself. Why each field is there: docs/adr/001-what-a-reader-keeps.md.
import * as z from "zod/mini";
import {
  defineRecord,
  filledTextField,
  type RecordKind,
  refusalOf,
  type SchemasOf,
  wholeNumberField,
} from "../contracts/index.ts";
import type { Growth } from "./units.ts";

/** Growth without its sessions: what is left of them after "Delete my reading history". */
export interface EarlierGrowth extends Growth {
  /**
   * The ids of the sessions that it stands for. They are random and say nothing of what was read or when. A backup made before the
   * deletion still has those sessions, and by their ids it is known that they are counted already. Missing in a sum from
   * before version 0.21.
   */
  readonly counted?: readonly string[] | undefined;
}

/** The storage step that began the kind: the version of a kind is the number of its last step. */
const EARLIER_GROWTH_STEP = 9;

/** The id of the only record of {@link EARLIER_GROWTH}. */
export const EARLIER_GROWTH_ID = "app";

/**
 * The kind `earlierGrowth`: what the sessions had earned that the reader has deleted. It is not there before the first
 * deletion, and then counts as `NO_GROWTH`.
 */
export const EARLIER_GROWTH: RecordKind<EarlierGrowth> = defineRecord({
  name: "earlierGrowth",
  version: EARLIER_GROWTH_STEP,
  fields: {
    tenths: wholeNumberField("tenths", { min: 0 }),
    days: wholeNumberField("days", { min: 0 }),
    counted: z.optional(z.array(filledTextField("counted"), refusalOf("counted", "a list of ids"))),
  } satisfies SchemasOf<EarlierGrowth>,
});

/** The storage step that began the name. */
const COMPANION_NAME_STEP = 13;

/** The id of the only record of {@link COMPANION_NAME}. */
export const COMPANION_NAME_ID = "app";

/**
 * The kind `companionName`: what the reader calls the hedgehog. It is not there before the reader has chosen or kept a name.
 * Whoever writes it sends `companion.renamed`.
 */
export const COMPANION_NAME: RecordKind<{ readonly name: string }> = defineRecord({
  name: "companionName",
  version: COMPANION_NAME_STEP,
  fields: { name: filledTextField("name") },
});

/** The storage step that began the goal of a day. */
const DAILY_GOAL_STEP = 21;

/** The id of the only record of {@link DAILY_GOAL}. */
export const DAILY_GOAL_ID = "app";

/**
 * The kind `dailyGoal`: how many minutes a day the reader wants to read. It is not there before another than `USUAL_GOAL` was
 * chosen, so the usual one can improve for everybody who never chose. The latest wins: no number of the past depends on it.
 */
export const DAILY_GOAL: RecordKind<{ readonly minutes: number }> = defineRecord({
  name: "dailyGoal",
  version: DAILY_GOAL_STEP,
  fields: { minutes: wholeNumberField("minutes", { min: 1 }) },
});

/** The storage step that began the reminder. */
const REMINDER_STEP = 35;

/** The id of the only record of {@link REMINDER}. */
export const REMINDER_ID = "app";

/** When the hedgehog reminds the reader of the book, once a day. */
export interface ReminderChoice {
  readonly isOn: boolean;
  /** The minute of the day on the clock of the reader: 1200 is 20:00. */
  readonly minute: number;
}

/** What holds until the reader has chosen: every evening at eight. Whether the phone shows it, it asks the reader first. */
export const USUAL_REMINDER: ReminderChoice = { isOn: true, minute: 20 * 60 };

/** The kind `reminder`. It is not there before the reader has chosen, as with {@link DAILY_GOAL}. */
export const REMINDER: RecordKind<ReminderChoice> = defineRecord({
  name: "reminder",
  version: REMINDER_STEP,
  fields: { isOn: z.boolean(), minute: wholeNumberField("minute", { min: 0 }) },
});

/** The storage step that began the things of the room. */
const ROOM_THING_STEP = 23;

/**
 * One thing that the reader has unwrapped, pulled out of the sea or put somewhere. Its id is the code of the gift or of the piece of
 * furniture, or `reward-` and the code of the reward; this version may not know every one.
 */
export interface RoomThing {
  /** The name of the place where the reader has put it. Without one it lies in the chest. */
  readonly place?: string | undefined;
}

/**
 * The kind `roomThing`: a record for each gift that was unwrapped, and for each reward that was put somewhere. What the levels have given is known from the growth, so a gift
 * without a record waits in its box. The latest place wins; of two things in one place the gift of the higher level is seen.
 */
export const ROOM_THING: RecordKind<RoomThing> = defineRecord({
  name: "roomThing",
  version: ROOM_THING_STEP,
  fields: { place: z.optional(filledTextField("place")) } satisfies SchemasOf<RoomThing>,
});

/** The storage step that began the finds that were taken out of the boat. */
const OPENED_FINDS_STEP = 24;

/** The id of the only record of {@link OPENED_FINDS}. */
export const OPENED_FINDS_ID = "app";

/**
 * The kind `openedFinds`: the finds of how many steps the reader has taken out of the boat. What each step brought is known from its
 * number, so nothing else is kept. It never becomes less.
 */
export const OPENED_FINDS: RecordKind<{ readonly count: number }> = defineRecord({
  name: "openedFinds",
  version: OPENED_FINDS_STEP,
  fields: { count: wholeNumberField("count", { min: 0 }) },
});

/** The storage step that began the clothes. */
const OUTFIT_STEP = 25;

/** The id of the only record of {@link OUTFIT}. */
export const OUTFIT_ID = "app";

/** Stands for a place on which the reader wants nothing. */
export const WEARS_NOTHING = "none";

/** What the reader has chosen for each place. */
export interface Outfit {
  /** The code of a piece, of which this version may not know every one, or `WEARS_NOTHING`. Without one: what its age wears. */
  readonly head?: string | undefined;
  readonly eyes?: string | undefined;
  readonly neck?: string | undefined;
  /** How many pieces the reader has seen in the wardrobe. It never becomes less, so none is lost with the reading history. */
  readonly seen: number;
}

/** The kind `outfit`: what the hedgehog wears. It is not there before the reader has opened the wardrobe. */
export const OUTFIT: RecordKind<Outfit> = defineRecord({
  name: "outfit",
  version: OUTFIT_STEP,
  fields: {
    head: z.optional(filledTextField("head")),
    eyes: z.optional(filledTextField("eyes")),
    neck: z.optional(filledTextField("neck")),
    seen: wholeNumberField("seen", { min: 0 }),
  } satisfies SchemasOf<Outfit>,
});

/** The storage step that began the voyage and the colours of the cabins. */
const SHIP_STEP = 31;

/** The id of the only record of {@link VOYAGE}. */
export const VOYAGE_ID = "app";

/** How far this device has seen the ship grow. Neither number ever becomes less. */
export interface Voyage {
  /** The highest level that was ever reached. The level of the hedgehog never falls below it. */
  readonly level: number;
  /** How many cabins the reader has seen open. 0 until the story of the ship was told. */
  readonly cabins: number;
}

/** The kind `voyage`. It is not there before the hedgehog was drawn once, and then counts as level 1 with nothing seen. */
export const VOYAGE: RecordKind<Voyage> = defineRecord({
  name: "voyage",
  version: SHIP_STEP,
  fields: {
    level: wholeNumberField("level", { min: 1 }),
    cabins: wholeNumberField("cabins", { min: 0 }),
  } satisfies SchemasOf<Voyage>,
});

/** The paints of a cabin. Without one the furniture has its own colours. */
export interface CabinColours {
  /** The code of a paint, of which this version may not know every one. */
  readonly wood?: string | undefined;
  readonly cloth?: string | undefined;
}

/** The kind `cabinColours`: a record for each cabin that was painted. Its id is the code of the cabin. The latest wins. */
export const CABIN_COLOURS: RecordKind<CabinColours> = defineRecord({
  name: "cabinColours",
  version: SHIP_STEP,
  fields: {
    wood: z.optional(filledTextField("wood")),
    cloth: z.optional(filledTextField("cloth")),
  } satisfies SchemasOf<CabinColours>,
});
