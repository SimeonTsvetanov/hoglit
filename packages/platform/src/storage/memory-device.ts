// The part of the memory body that keeps the records. JSON text, so that everything handed out is a copy.
import { assertPrefix, type StorageDevice, type Writes } from "./device.ts";

/** Returns what a cell holds. A text that is not JSON is returned as it is, and no kind accepts a text as a record. */
function parseCell(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    // because one broken cell is one damaged record, not a storage that cannot be read
    return text;
  }
}

/** Runs the work a moment later, as a real device does. Within it nothing waits, so no other call comes in between. */
export function soon<Value>(work: () => Value): Promise<Value> {
  return Promise.resolve().then(work);
}

/** Writes all of it or nothing: when the cells refuse a text, those before it are taken back. */
function writeAll(cells: Map<string, string>, writes: Writes): void {
  const before = new Map<string, string | undefined>();
  try {
    for (const [key, record] of writes) {
      if (record === undefined) continue;
      const old = cells.get(key);
      cells.set(key, JSON.stringify(record));
      before.set(key, old);
    }
  } catch (refusal: unknown) {
    for (const [key, old] of before) {
      if (old === undefined) cells.delete(key);
      else cells.set(key, old);
    }
    throw refusal;
  }
  // Removed last: cells that take nothing more have then lost nothing either.
  for (const [key, record] of writes) {
    if (record === undefined) cells.delete(key);
  }
}

/**
 * The names that are taken, by the cells they belong to: every device over the same cells is a window of the same browser.
 * A closed window lets go of its names, so a test that kills one opens the next over a copy of the cells.
 */
const takenNames = new WeakMap<Map<string, string>, Set<string>>();

/**
 * Makes a device out of a map: full key → JSON text.
 *
 * It is the smallest example of what a new body has to write; `create-storage.ts` does the rest.
 */
export function createMemoryDevice(cells: Map<string, string>): StorageDevice {
  const get = (key: string): unknown => {
    const text = cells.get(key);
    return text === undefined ? undefined : parseCell(text);
  };
  const taken = takenNames.get(cells) ?? new Set();
  takenNames.set(cells, taken);
  return {
    get: (key) => soon(() => get(key)),
    getAll: (keyPrefix) =>
      soon(() => {
        assertPrefix(keyPrefix);
        const keys = [...cells.keys()].filter((key) => key.startsWith(keyPrefix));
        return new Map(keys.map((key) => [key, get(key)]));
      }),
    replace: (keys, next) =>
      soon(() => {
        const asked = keys === "all" ? [...cells.keys()] : keys;
        writeAll(cells, next(new Map(asked.map((key) => [key, get(key)]))));
      }),
    remove: (key) =>
      soon(() => {
        cells.delete(key);
      }),
    claim: (name) =>
      soon(() => {
        if (taken.has(name)) return undefined;
        taken.add(name);
        let isMine = true;
        const release = () =>
          soon(() => {
            // Only once: a second call may not take the name from whoever has it by then.
            if (isMine) taken.delete(name);
            isMine = false;
          });
        return { release };
      }),
  };
}
