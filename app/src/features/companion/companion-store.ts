// What is known of the hedgehog while it is drawn: its name and all that was read, from the storage, and anew when an event
// says that something has changed.
import {
  COMPANION_NAME,
  COMPANION_NAME_ID,
  DAILY_GOAL,
  DAILY_GOAL_ID,
  EARLIER_GROWTH,
  EARLIER_GROWTH_ID,
  NO_GROWTH,
  USUAL_GOAL,
} from "@app/core/companion";
import { createSubscribers, type Failure } from "@app/core/contracts";
import { BOOK, EDITION } from "@app/core/library";
import { PLACE } from "@app/core/locator";
import type { ReadingRecords } from "@app/core/metrics";
import { FACT, SESSION } from "@app/core/sessions";
import type { StoragePort } from "@app/platform/storage";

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

const unreadable = (failure: Failure): CompanionView => ({ state: "unreadable", failure });

async function readView(storage: StoragePort, today: string): Promise<CompanionView> {
  const [sessions, facts, books, editions, places, growth, name, goal] = await Promise.all([
    storage.list(SESSION),
    storage.list(FACT),
    storage.list(BOOK),
    storage.list(EDITION),
    storage.list(PLACE),
    storage.read(EARLIER_GROWTH, EARLIER_GROWTH_ID),
    storage.read(COMPANION_NAME, COMPANION_NAME_ID),
    storage.read(DAILY_GOAL, DAILY_GOAL_ID),
  ]);
  if (!sessions.ok) return unreadable(sessions.error);
  if (!facts.ok) return unreadable(facts.error);
  if (!books.ok) return unreadable(books.error);
  if (!editions.ok) return unreadable(editions.error);
  if (!places.ok) return unreadable(places.error);
  const unread = [sessions, facts].flatMap(({ value }) => value.unread);
  return {
    state: "read",
    name: name.ok ? name.value?.name : undefined,
    records: {
      sessions: sessions.value.records,
      facts: facts.value.records,
      books: books.value.records,
      editions: editions.value.records,
      places: places.value.records,
      earlierGrowth: (growth.ok ? growth.value : undefined) ?? NO_GROWTH,
      today,
    },
    goal: (goal.ok ? goal.value?.minutes : undefined) ?? USUAL_GOAL,
    failure: unread[0]?.error ?? (growth.ok ? undefined : growth.error),
  };
}

/** The hedgehogs that are drawn now: on the shelf, on its own screen, or none. */
const drawn = new Set<CompanionStore>();

/** Lets one hear of changes for as long as it is drawn. Returns the function that ends it. */
export function followChanges(store: CompanionStore): () => void {
  drawn.add(store);
  return () => {
    drawn.delete(store);
  };
}

/** Lets every hedgehog that is drawn read anew. */
export async function tellCompanions(): Promise<void> {
  await Promise.all([...drawn].map(({ reload }) => reload()));
}
