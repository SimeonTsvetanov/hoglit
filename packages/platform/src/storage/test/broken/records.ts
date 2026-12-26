// Bodies that are wrong about records of today's version.
import { createMemoryStorage } from "../../memory.ts";
import { EVERY_KEY, keyOf } from "../../keys.ts";
import { type BrokenBody, brokenDevice, brokenStorage } from "./break.ts";
import { waitingReplace } from "./waiting-replace.ts";

/** Each breaks a promise of `test/records.ts`. */
export const WRONG_ABOUT_RECORDS: readonly BrokenBody[] = [
  {
    fault: "hands out a record without its version",
    open: brokenStorage((storage) => ({
      read: async (kind, id) => {
        const found = await storage.read(kind, id);
        if (found.ok && found.value) Reflect.deleteProperty(found.value, "version");
        return found;
      },
    })),
    breaks: [
      "reads back what was written, with its id and version",
      "shows `next` the stored record, and keeps only the fields it returns",
      "leaves an older, a damaged and a newer fact as stored when its id is used again",
      "keeps the first fact when a record turns into one with its id",
      "hands the fields it does not know on to what has the id of the record, and nothing else",
      "turns an older record into the forms of today",
      "rejects a successor with a wrong field, and leaves the record",
      "deletes the chosen facts, also those it cannot read, and writes what stays",
      "deletes a record as well, shows older facts in their new form, and needs nothing to stay",
      "deletes nothing when the device refuses what stays",
      "writes what stays over a damaged record, and deletes nothing when that one is newer",
      "rejects a mistake in what it is told to delete, and deletes nothing",
      "brings in what was copied out, and all of it is there again",
      "asks for each record that is there already, with everything that came in before it",
      "reads the saved copy of step 1 when the app has later steps",
      "leaves a record and a fact as they are stored when it only reads them",
      "shows `next` an older record in its new form, and stores that form",
      "keeps fields it does not know, at two depths, through a step and a change",
      "sets the id and version itself, and keeps an unknown field as stored, whatever `next` does",
      "tells about a newer record, and reads it whole once the app has its step",
      "rejects a field that neither the kind nor the stored record knows",
      "answers STORAGE_FULL when the device refuses a write, and has lost nothing",
      "answers STORAGE_BLOCKED when the device refuses a write, and has lost nothing",
      "writes nothing at all when the device refuses the second of two records",
    ],
  },
  {
    fault: "takes a missing record for a damaged one",
    open: brokenDevice((device) => ({ get: async (key) => (await device.get(key)) ?? null })),
    breaks: [
      "finds nothing where nothing was written",
      "removes one record and no other, and does not mind when it is not there",
      "writes nothing when the record to turn is gone",
      "keeps the first fact when a record turns into one with its id",
      "claims one record and no other, and keeps nobody from reading or writing it",
      "deletes a record as well, shows older facts in their new form, and needs nothing to stay",
      "writes what stays over a damaged record, and deletes nothing when that one is newer",
      "asks for each record that is there already, with everything that came in before it",
      "rejects a kind of record in `add`",
      "rejects a field that neither the kind nor the stored record knows",
      "rejects a `next` that returns a promise",
      "rejects with the very error that `next` throws, and stores nothing",
      "answers STORAGE_FULL when the device refuses a write, and has lost nothing",
      "answers STORAGE_BLOCKED when the device refuses a write, and has lost nothing",
      "writes nothing at all when the device refuses the second of two records",
    ],
  },
  {
    fault: "does not show `next` what is stored",
    open: brokenStorage((storage) => ({
      change: (kind, id, next) => storage.change(kind, id, () => next(undefined)),
    })),
    breaks: [
      "shows `next` the stored record, and keeps only the fields it returns",
      "counts all of 100 changes made by two open bodies at once",
      "shows `next` an older record in its new form, and stores that form",
      "keeps fields it does not know, at two depths, through a step and a change",
    ],
  },
  {
    fault: "calls `next` twice",
    open: brokenDevice((device) => ({
      replace: (key, next) =>
        device.replace(key, (kept) => {
          next(kept);
          return next(kept);
        }),
    })),
    breaks: [
      "shows `next` the stored record, and keeps only the fields it returns",
      "deletes a record as well, shows older facts in their new form, and needs nothing to stay",
      "brings in what was copied out, and all of it is there again",
      "asks for each record that is there already, with everything that came in before it",
      "leaves out whatever is no record, and says how many there were",
      "shows `next` an older record in its new form, and stores that form",
    ],
  },
  {
    fault: "adds the returned fields to the stored ones",
    open: brokenStorage((storage) => ({
      change: (kind, id, next) =>
        storage.change(kind, id, (before) => ({ ...before, ...next(before) })),
    })),
    breaks: [
      "shows `next` the stored record, and keeps only the fields it returns",
      "shows `next` an older record in its new form, and stores that form",
      "rejects a `next` that returns a promise",
    ],
  },
  {
    fault: "mixes up kinds whose names begin alike",
    open: brokenDevice((device) => ({
      getAll: async (keyPrefix) => {
        const all = await device.getAll(EVERY_KEY);
        return new Map([...all].filter(([key]) => key.startsWith(keyPrefix.slice(0, -1))));
      },
    })),
    breaks: ["lists and reads every record of a kind, whatever its id, and none of another kind"],
  },
  {
    fault: "ends its list at the last small English letter",
    open: brokenDevice((device) => ({
      getAll: async (keyPrefix) => {
        const all = await device.getAll(keyPrefix);
        return new Map([...all].filter(([key]) => key <= `${keyPrefix}z`));
      },
    })),
    breaks: ["lists and reads every record of a kind, whatever its id, and none of another kind"],
  },
  {
    fault: "ends its list at the last character there is",
    open: brokenDevice((device) => ({
      getAll: async (keyPrefix) => {
        const all = await device.getAll(keyPrefix);
        return new Map([...all].filter(([key]) => key <= `${keyPrefix}\uFFFF`));
      },
    })),
    breaks: ["lists and reads every record of a kind, whatever its id, and none of another kind"],
  },
  {
    fault: "reads the keys of its list first and the records a moment later",
    open: brokenDevice((device) => ({
      getAll: async (keyPrefix) => {
        const keys = [...(await device.getAll(keyPrefix)).keys()];
        const records = [...(await device.getAll(keyPrefix)).values()];
        return new Map(keys.map((key, index) => [key, records[index]]));
      },
    })),
    breaks: ["lists every record under its own id while another open body removes one"],
  },
  {
    fault: "finds only ids in English letters",
    open: brokenDevice((device) => ({
      get: async (key) => (/^[ -~]*$/u.test(key) ? device.get(key) : undefined),
    })),
    breaks: ["lists and reads every record of a kind, whatever its id, and none of another kind"],
  },
  {
    fault: "removes every record whose id begins alike",
    open: brokenDevice((_device, cells) => ({
      remove: async (key) => {
        const alike = [...cells.keys()].filter((other) => other.startsWith(key));
        await Promise.resolve(alike.map((other) => cells.delete(other)));
      },
    })),
    breaks: ["removes one record and no other, and does not mind when it is not there"],
  },
  {
    fault: "fails when the record to remove is not there",
    open: brokenDevice((_device, cells) => ({
      remove: (key) => (cells.delete(key) ? Promise.resolve() : Promise.reject(new Error(key))),
    })),
    breaks: ["removes one record and no other, and does not mind when it is not there"],
  },
  {
    fault: "keeps what it writes to itself until it is closed",
    open: ({ cells, steps }) => createMemoryStorage({ cells: new Map(cells), steps }),
    breaks: [
      "still has everything when it is opened again",
      "counts all of 100 changes made by two open bodies at once",
      "lets only one of two open bodies turn a record when both do it at once",
      "gives a record to one at a time, and again once it is free",
      "claims one record and no other, and keeps nobody from reading or writing it",
      "deletes the chosen facts, also those it cannot read, and writes what stays",
      "deletes nothing when the device refuses what stays",
      "deletes and counts a record once while another open body turns it into a fact",
      "writes what stays over a damaged record, and deletes nothing when that one is newer",
      "leaves out whatever is no record, and says how many there were",
      "brings in nothing when the device refuses in the middle",
      "shows `next` an older record in its new form, and stores that form",
      "answers STORAGE_FULL when the device refuses a write, and has lost nothing",
      "answers STORAGE_BLOCKED when the device refuses a write, and has lost nothing",
      "writes nothing at all when the device refuses the second of two records",
      "begins every name it uses on the device with the internal id",
    ],
  },
  {
    fault: "waits between reading and writing",
    open: brokenDevice((device) => ({ replace: waitingReplace(device) })),
    breaks: [
      "counts all of 100 changes made by two open bodies at once",
      "keeps the first of two facts added at once under one id",
      "lets only one of two open bodies turn a record when both do it at once",
      "deletes and counts a record once while another open body turns it into a fact",
    ],
  },
  {
    fault: "hands out the object it keeps",
    open: brokenStorage((storage) => {
      const first = new Map<string, unknown>();
      return {
        read: async (kind, id) => {
          const found = await storage.read(kind, id);
          if (!found.ok) return found;
          const key = keyOf(kind.name, id);
          if (!first.has(key)) first.set(key, found.value);
          // because it came from the same call for the same kind
          return { ok: true, value: first.get(key) as typeof found.value };
        },
      };
    }),
    breaks: [
      "hands out and keeps copies, so a later change to an object changes nothing stored",
      "writes what stays over a damaged record, and deletes nothing when that one is newer",
    ],
  },
];
