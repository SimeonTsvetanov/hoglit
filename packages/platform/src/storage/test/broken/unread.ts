// Bodies that are wrong about records they cannot read.
import type { Failure, Result } from "@app/core/contracts";
import { keyOf } from "../../keys.ts";
import { type BrokenBody, brokenStorage, DONE, editCell } from "./break.ts";

/** Calls a newer record damaged, and leaves every other outcome as it is. */
function asDamaged<Value>(result: Result<Value>): Result<Value> {
  if (result.ok || result.error.code !== "RECORD_NEWER") return result;
  const error: Failure = { ...result.error, code: "RECORD_DAMAGED" };
  return { ok: false, error };
}

/** Each breaks a promise of `test/unread.ts`. */
export const WRONG_ABOUT_UNREAD: readonly BrokenBody[] = [
  {
    fault: "calls a newer record damaged",
    open: brokenStorage((storage) => ({
      read: async (kind, id) => asDamaged(await storage.read(kind, id)),
      change: async (kind, id, next) => asDamaged(await storage.change(kind, id, next)),
    })),
    breaks: [
      "leaves an older, a damaged and a newer fact as stored when its id is used again",
      "turns no record that it cannot read",
      "brings in what was copied out, and all of it is there again",
      "writes over a damaged record and never over a newer one",
      "shows `next` an older record in its new form, and stores that form",
      "tells about a newer record, and reads it whole once the app has its step",
      "does not call `next` for a record it cannot read, and does not write over it",
    ],
  },
  {
    fault: "gives up a list at the first record it cannot read",
    open: brokenStorage((storage) => ({
      list: async (kind) => {
        const listed = await storage.list(kind);
        const [unread] = listed.ok ? listed.value.unread : [];
        return unread ? { ok: false, error: unread.error } : listed;
      },
    })),
    breaks: ["lists the good records beside damaged and newer ones, and names those"],
  },
  {
    fault: "leaves unreadable records out of a list without a word",
    open: brokenStorage((storage) => ({
      list: async (kind) => {
        const listed = await storage.list(kind);
        return listed.ok ? { ok: true, value: { ...listed.value, unread: [] } } : listed;
      },
    })),
    breaks: ["lists the good records beside damaged and newer ones, and names those"],
  },
  {
    fault: "starts afresh when it changes a record that it cannot read",
    open: brokenStorage((storage, cells) => ({
      change: async (kind, id, next) => {
        const before = await storage.read(kind, id);
        if (!before.ok) cells.delete(keyOf(kind.name, id));
        return storage.change(kind, id, next);
      },
    })),
    breaks: [
      "tells about a newer record, and reads it whole once the app has its step",
      "does not call `next` for a record it cannot read, and does not write over it",
    ],
  },
  {
    fault: "removes only what it can read",
    open: brokenStorage((storage) => ({
      remove: async (kind, id) => {
        const before = await storage.read(kind, id);
        return before.ok ? storage.remove(kind, id) : before;
      },
    })),
    breaks: ["removes a record that it cannot read, so that a new one can take its place"],
  },
  {
    fault: "names every record that it cannot read twice",
    open: brokenStorage((storage) => ({
      list: async (kind) => {
        const listed = await storage.list(kind);
        if (!listed.ok) return listed;
        const { records, unread } = listed.value;
        return { ok: true, value: { records, unread: [...unread, ...unread] } };
      },
    })),
    breaks: ["lists the good records beside damaged and newer ones, and names those"],
  },
  {
    fault: "calls `next` also for a record that it cannot read",
    open: brokenStorage((storage) => ({
      change: async (kind, id, next) => {
        const before = await storage.read(kind, id);
        if (!before.ok) next(undefined);
        return storage.change(kind, id, next);
      },
    })),
    breaks: ["does not call `next` for a record it cannot read, and does not write over it"],
  },
  {
    fault: "clears a damaged record away after it could not change it",
    open: brokenStorage((storage, cells) => ({
      change: async (kind, id, next) => {
        const written = await storage.change(kind, id, next);
        if (!written.ok && written.error.code === "RECORD_DAMAGED") {
          cells.delete(keyOf(kind.name, id));
        }
        return written;
      },
    })),
    breaks: ["does not call `next` for a record it cannot read, and does not write over it"],
  },
  {
    fault: "says that it changed a record which is damaged",
    open: brokenStorage((storage) => ({
      change: async (kind, id, next) => {
        const written = await storage.change(kind, id, next);
        return !written.ok && written.error.code === "RECORD_DAMAGED" ? DONE : written;
      },
    })),
    breaks: ["does not call `next` for a record it cannot read, and does not write over it"],
  },
  {
    fault: "starts afresh when a step throws on the record that it changes",
    open: brokenStorage((storage, cells) => ({
      change: async (kind, id, next) => {
        const key = keyOf(kind.name, id);
        let version = kind.version;
        editCell(cells, key, (record) => {
          version = record.version;
          return record;
        });
        const written = await storage.change(kind, id, next);
        const isOlder = version < kind.version;
        if (written.ok || written.error.code !== "RECORD_DAMAGED" || !isOlder) return written;
        cells.delete(key);
        return storage.change(kind, id, next);
      },
    })),
    breaks: ["does not call `next` for a record it cannot read, and does not write over it"],
  },
  {
    fault: "leaves unreadable facts out of a list without a word",
    open: brokenStorage((storage) => ({
      list: async (kind) => {
        const listed = await storage.list(kind);
        if (!listed.ok || kind.keeps === "latest") return listed;
        return { ok: true, value: { ...listed.value, unread: [] } };
      },
    })),
    breaks: ["lists the good records beside damaged and newer ones, and names those"],
  },
];
