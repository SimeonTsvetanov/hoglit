// Bodies that are wrong about the device they stand on.
import type { PlainErrorCode, Result } from "@app/core/contracts";
import { type BrokenBody, brokenDevice, brokenStorage, DONE } from "./break.ts";

/** Tells whether the device refused the write. A record that cannot be read is another failure. */
function isRefused(written: Result<void>): boolean {
  return !written.ok && written.error.code.startsWith("STORAGE_");
}

/** Tells every refused write with one code, whatever the device said. */
function alwaysTelling(code: PlainErrorCode): BrokenBody["open"] {
  const retell = (written: Result<void>): Result<void> =>
    isRefused(written) ? { ok: false, error: { code } } : written;
  return brokenStorage((storage) => ({
    change: async (kind, id, next) => retell(await storage.change(kind, id, next)),
    add: async (kind, id, fact) => retell(await storage.add(kind, id, fact)),
  }));
}

/** Each breaks a promise of `test/device.ts`. */
export const WRONG_ABOUT_THE_DEVICE: readonly BrokenBody[] = [
  {
    fault: "calls a full device blocked",
    open: alwaysTelling("STORAGE_BLOCKED"),
    breaks: ["answers STORAGE_FULL when the device refuses a write, and has lost nothing"],
  },
  {
    fault: "calls a blocked device full",
    open: alwaysTelling("STORAGE_FULL"),
    breaks: ["answers STORAGE_BLOCKED when the device refuses a write, and has lost nothing"],
  },
  {
    fault: "says that it added a fact which the device refused",
    open: brokenStorage((storage) => ({
      add: async (kind, id, fact) => {
        await storage.add(kind, id, fact);
        return DONE;
      },
    })),
    breaks: [
      "answers STORAGE_FULL when the device refuses a write, and has lost nothing",
      "answers STORAGE_BLOCKED when the device refuses a write, and has lost nothing",
    ],
  },
  {
    fault: "says that it changed a record which the device refused",
    open: brokenStorage((storage) => ({
      change: async (kind, id, next) => {
        const written = await storage.change(kind, id, next);
        return isRefused(written) ? DONE : written;
      },
    })),
    breaks: [
      "answers STORAGE_FULL when the device refuses a write, and has lost nothing",
      "answers STORAGE_BLOCKED when the device refuses a write, and has lost nothing",
    ],
  },
  {
    fault: "clears a record before it writes the new one",
    open: brokenDevice((device, cells) => ({
      replace: (keys, next) =>
        device.replace(keys, (kept) => {
          const writes = next(kept);
          for (const key of writes.keys()) cells.delete(key);
          return writes;
        }),
    })),
    breaks: [
      "deletes nothing when the device refuses what stays",
      "answers STORAGE_FULL when the device refuses a write, and has lost nothing",
      "answers STORAGE_BLOCKED when the device refuses a write, and has lost nothing",
      "writes nothing at all when the device refuses the second of two records",
    ],
  },
  {
    fault: "keeps the first of two records when the device refuses the second",
    open: brokenDevice((device, cells) => ({
      replace: (keys, next) =>
        device.replace(keys, (kept) => {
          const writes = next(kept);
          for (const [key, record] of writes) {
            if (record !== undefined) cells.set(key, JSON.stringify(record));
          }
          return new Map([...writes].filter(([, record]) => record === undefined));
        }),
    })),
    breaks: [
      "brings in nothing when the device refuses in the middle",
      "writes nothing at all when the device refuses the second of two records",
    ],
  },
  {
    fault: "keeps a note under a name of its own",
    open: brokenStorage((storage, cells) => ({
      change: async (kind, id, next) => {
        const written = await storage.change(kind, id, next);
        if (written.ok) cells.set("lastChange", id);
        return written;
      },
    })),
    breaks: ["begins every name it uses on the device with the internal id"],
  },
];
