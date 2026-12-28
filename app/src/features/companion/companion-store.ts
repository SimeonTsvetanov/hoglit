// What is known of the hedgehog while it is drawn: its name and all that was read, from the storage, and anew when an event
// says that something has changed.
import {
  CABIN_COLOURS,
  type CabinColours,
  COMPANION_NAME,
  COMPANION_NAME_ID,
  DAILY_GOAL,
  DAILY_GOAL_ID,
  OPENED_FINDS,
  OPENED_FINDS_ID,
  OUTFIT,
  OUTFIT_ID,
  type Outfit,
  ROOM_THING,
  USUAL_GOAL,
  VOYAGE,
  VOYAGE_ID,
} from "@app/core/companion";
import { createSubscribers, type Failure } from "@app/core/contracts";
import type { ReadingRecords } from "@app/core/metrics";
import { REWARD } from "@app/core/rewards";
import type { StoragePort } from "@app/platform/storage";
import { readKeptReading } from "../../shell/recorder/index.ts";
import { type MedalCode, medalsOf } from "./thing-codes.ts";

/** What is known of the hedgehog now. */
export type CompanionView =
  | { readonly state: "reading" }
  /** The storage gives nothing. A level would be untrue then, and so would "nothing read yet". */
  | { readonly state: "unreadable"; readonly failure: Failure }
  | {
      readonly state: "read";
      /** Missing until the reader has given one. */
      readonly name: string | undefined;
      readonly records: ReadingRecords;
      /** How many minutes a day the reader wants to read. */
      readonly goal: number;
      /** The gifts that were unwrapped, the furniture that was pulled out of the sea and the rewards that hang somewhere, by their code, each with the name of its place. `undefined` is the chest. */
      readonly things: ReadonlyMap<string, string | undefined>;
      /** The rewards that were earned, as things for the room. */
      readonly medals: readonly MedalCode[];
      /** The finds of how many steps were taken out of the boat. The others wait in it. */
      readonly openedFinds: number;
      /** How many cabins of the ship the reader has seen open. 0 until its story was told. */
      readonly cabins: number;
      /** The paints of each cabin that has any, by its code. */
      readonly colours: ReadonlyMap<string, CabinColours>;
      /** What the hedgehog wears, and how many of its clothes were seen. */
      readonly outfit: Outfit;
      /** Why something is missing in the numbers. */
      readonly failure: Failure | undefined;
    };

/** The hedgehog of one place on the screen. */
export interface CompanionStore {
  readonly current: () => CompanionView;
  readonly subscribe: (onChange: () => void) => () => void;
  /** Reads everything anew. Calls that come while it reads are answered by one more reading together. */
  readonly reload: () => Promise<void>;
}

interface StoreParts {
  readonly storage: StoragePort;
  /** The reader's day at this moment, YYYY-MM-DD. */
  readonly today: () => string;
}

/** Creates the store. It has read nothing before the first `reload`. */
export function createCompanionStore({ storage, today }: StoreParts): CompanionStore {
  let view: CompanionView = { state: "reading" };
  let underWay: Promise<void> | undefined;
  let isOutdated = false;
  const subscribers = createSubscribers((cause) => {
    console.error("A function given to subscribe of the hedgehog failed. Repair it:", cause);
  });

  const readUntilFresh = async (): Promise<void> => {
    try {
      while (isOutdated) {
        isOutdated = false;
        view = await readView(storage, today());
        subscribers.callAll();
      }
    } finally {
      underWay = undefined; // in the step in which the loop ends, or a call between the two would wait for nothing
    }
  };

  return {
    current: () => view,
    subscribe: subscribers.add,
    reload: () => {
      isOutdated = true;
      underWay ??= readUntilFresh();
      return underWay;
    },
  };
}

async function readView(storage: StoragePort, today: string): Promise<CompanionView> {
  const [kept, name, goal, things, rewards, finds, outfit, voyage, colours] = await Promise.all([
    readKeptReading(storage, today),
    storage.read(COMPANION_NAME, COMPANION_NAME_ID),
    storage.read(DAILY_GOAL, DAILY_GOAL_ID),
    storage.list(ROOM_THING),
    storage.list(REWARD),
    storage.read(OPENED_FINDS, OPENED_FINDS_ID),
    storage.read(OUTFIT, OUTFIT_ID),
    storage.read(VOYAGE, VOYAGE_ID),
    storage.list(CABIN_COLOURS),
  ]);
  if (kept.state === "unreadable") return kept;
  return {
    ...kept,
    name: name.ok ? name.value?.name : undefined,
    goal: (goal.ok ? goal.value?.minutes : undefined) ?? USUAL_GOAL,
    // One that cannot be read waits in its box again: unwrapping it repairs it.
    things: new Map(things.ok ? things.value.records.map(({ id, place }) => [id, place]) : []),
    medals: medalsOf(new Set(rewards.ok ? rewards.value.records.map(({ id }) => id) : [])),
    openedFinds: (finds.ok ? finds.value?.count : undefined) ?? 0,
    cabins: (voyage.ok ? voyage.value?.cabins : undefined) ?? 0,
    colours: new Map(colours.ok ? colours.value.records.map((record) => [record.id, record]) : []),
    outfit: (outfit.ok ? outfit.value : undefined) ?? { seen: 0 },
  };
}
