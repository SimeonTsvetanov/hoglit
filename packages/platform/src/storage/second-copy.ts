// A device whose records lie in a second place too. The database of a page belongs to the browser, which may empty it when the
// phone runs out of space; the second place belongs to the app. Whatever the database loses as a whole comes back from there.
import { INTERNAL_ID, type StoredRecord } from "@app/core/contracts";
import type { StorageDevice, Writes } from "./device.ts";
import type { CountingDevice } from "./indexed-db-device.ts";

/** One record in the second place: its full key and its JSON. Without JSON the record is taken away. */
export type CopiedCell = readonly [key: string, json?: string];

/** The second place. It takes calls in the order in which they were made, and rejects when it has not kept one. */
export interface SecondCopy {
  readonly readAll: () => Promise<readonly CopiedCell[]>;
  readonly write: (cells: readonly CopiedCell[]) => Promise<void>;
  /** Forgets everything, and keeps these. */
  readonly replaceAll: (cells: readonly CopiedCell[]) => Promise<void>;
}

/** What {@link createCopiedDevice} is made of. */
interface CopiedDeviceOptions {
  readonly device: CountingDevice;
  readonly copy: SecondCopy;
  /** Remembers beside the database whether both places hold the same. */
  readonly memory: Pick<Storage, "getItem" | "setItem" | "removeItem">;
  /** Calls when the app has nothing more urgent to do. */
  readonly whenQuiet: (act: () => void) => void;
  /** Called after the database was empty and has got its records back. The files beside it are gone all the same. */
  readonly onBroughtBack: () => void;
}

/** Stands in the memory only while the second place holds what the database holds. */
const IN_STEP = `${INTERNAL_ID}:copy:in-step`;

/**
 * Makes a device that writes each change into the second place as well, and takes everything back from there when it finds its
 * database empty.
 *
 * @remarks
 * Nobody waits for the second place, and when it refuses nobody hears of it: the reader's change is kept. That it was refused is
 * remembered, and so is a change that the end of the app has cut off; the next start then copies everything anew.
 *
 * What is deleted goes from both. A database that still holds one record is never written over: it is the newer of the two.
 */
export function createCopiedDevice(options: CopiedDeviceOptions): StorageDevice {
  const { device } = options;
  const follower = createFollower(options);
  let beginning: Promise<void> | undefined;
  /** Everything waits for this once. When it fails, the next call tries again: no app may begin anew over what was lost. */
  const begin = (): Promise<void> => {
    beginning ??= bringBack(options).then(
      () => {
        options.whenQuiet(follower.catchUp);
      },
      (cause: unknown) => {
        beginning = undefined;
        throw cause;
      },
    );
    return beginning;
  };
  return {
    get: async (key) => {
      await begin();
      return device.get(key);
    },
    getAll: async (keyPrefix) => {
      await begin();
      return device.getAll(keyPrefix);
    },
    replace: async (keys, next) => {
      await begin();
      let writes: Writes = new Map();
      await follower.follow(
        () => device.replace(keys, (kept) => (writes = next(kept))),
        () => [...writes].map(toCell),
      );
    },
    remove: async (key) => {
      await begin();
      await follower.follow(
        () => device.remove(key),
        () => [[key]],
      );
    },
    claim: device.claim,
  };
}

const toCell = ([key, record]: readonly [string, unknown]): CopiedCell =>
  record === undefined ? [key] : [key, JSON.stringify(record)];

/** Fills an empty database from the second place. A new reader has nothing there either. */
async function bringBack({ device, copy, onBroughtBack }: CopiedDeviceOptions): Promise<void> {
  if (!(await device.isEmpty())) return;
  const cells = await readCopy(copy);
  // because only this file writes there, and it writes records
  const records = cells.map(
    ([key, json = "null"]) => [key, JSON.parse(json) as StoredRecord] as const,
  );
  if (records.length === 0) return;
  await device.replace("all", (kept) => new Map(kept.size === 0 ? records : []));
  onBroughtBack();
}

/** Without an answer there is nothing to bring back, and that must not keep anybody from reading. */
async function readCopy(copy: SecondCopy): Promise<readonly CopiedCell[]> {
  try {
    return await copy.readAll();
  } catch (cause: unknown) {
    console.error("The second copy of the records cannot be read:", cause);
    return [];
  }
}

/** Keeps the second place in step with the database. */
interface Follower {
  /** Does something to the database, and then the same to the second place. */
  readonly follow: (act: () => Promise<void>, cells: () => readonly CopiedCell[]) => Promise<void>;
  /** Copies everything, when the two are not in step. */
  readonly catchUp: () => void;
}

function createFollower({ device, copy, memory }: CopiedDeviceOptions): Follower {
  let isInStep = memory.getItem(IN_STEP) !== null;
  /** How many changes one of the two places does not have yet. */
  let underWay = 0;
  /** Says beforehand that the two differ, so that also an app that ends in the middle knows it at its next start. */
  const follow = async (send: () => Promise<void>): Promise<void> => {
    underWay += 1;
    memory.removeItem(IN_STEP);
    try {
      await send();
    } catch (cause: unknown) {
      isInStep = false;
      console.warn("The second copy of the records is behind until the next start:", cause);
    }
    underWay -= 1;
    if (underWay === 0 && isInStep) memory.setItem(IN_STEP, "yes");
  };
  return {
    follow: async (act, cells) => {
      const kept = Promise.withResolvers<readonly CopiedCell[]>();
      void follow(async () => {
        const changed = await kept.promise;
        if (changed.length > 0) await copy.write(changed);
      });
      try {
        await act();
        kept.resolve(cells());
      } catch (cause: unknown) {
        kept.resolve([]); // the database has kept nothing of it
        throw cause;
      }
    },
    catchUp: () => {
      if (isInStep) return;
      void follow(async () => {
        const all = await device.getAll(`${INTERNAL_ID}:`);
        // Said before the answer: what fails from here on, also another change, takes it back.
        isInStep = true;
        await copy.replaceAll([...all].map(toCell));
      });
    },
  };
}
