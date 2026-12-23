// The part of the memory body that keeps the records. JSON text, so that everything handed out is a copy.
import type { StorageDevice } from "./device.ts";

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
function soon<Value>(work: () => Value): Promise<Value> {
  return Promise.resolve().then(work);
}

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
  return {
    get: (key) => soon(() => get(key)),
    getAll: (keyPrefix) =>
      soon(() => {
        const keys = [...cells.keys()].filter((key) => key.startsWith(keyPrefix));
        return new Map(keys.map((key) => [key, get(key)]));
      }),
    replace: (key, next) =>
      soon(() => {
        const record = next(get(key));
        if (record !== undefined) cells.set(key, JSON.stringify(record));
      }),
    remove: (key) =>
      soon(() => {
        cells.delete(key);
      }),
  };
}
