// Bodies that are wrong about records of another version, and about fields they do not know.
import * as z from "zod/mini";
import { keyOf } from "../../keys.ts";
import {
  type BrokenBody,
  brokenDevice,
  brokenSteps,
  brokenStorage,
  editCell,
  storeUnchecked,
} from "./break.ts";

/** Makes a record of today look one step older, so that its last step runs again. */
function oneStepOlder(stored: unknown): unknown {
  const isOfToday =
    typeof stored === "object" && stored !== null && "version" in stored && stored.version === 3;
  return isOfToday ? { ...stored, version: 2 } : stored;
}

/** Each breaks a promise of `test/versions.ts`. */
export const WRONG_ABOUT_VERSIONS: readonly BrokenBody[] = [
  {
    fault: "raises the version of an old record without running its steps",
    open: brokenSteps((steps) =>
      steps.map((step) => ({
        ...step,
        changes: Object.fromEntries(Object.keys(step.changes).map((name) => [name, () => ({})])),
      })),
    ),
    breaks: [
      "turns an older record into the forms of today",
      "deletes a record as well, shows older facts in their new form, and needs nothing to stay",
      "brings in what was copied out, and all of it is there again",
      "asks for each record that is there already, with everything that came in before it",
      "leaves out whatever is no record, and says how many there were",
      "brings in nothing when the device refuses in the middle",
      "rejects a mistake in what is chosen, and brings in nothing",
      "reads the saved copy of step 1 when the app has later steps",
      "leaves a record and a fact as they are stored when it only reads them",
      "shows `next` an older record in its new form, and stores that form",
      "keeps fields it does not know, at two depths, through a step and a change",
      "lists the good records beside damaged and newer ones, and names those",
    ],
  },
  {
    fault: "runs the last step again on a record that has been through it",
    open: brokenDevice((device) => ({ get: async (key) => oneStepOlder(await device.get(key)) })),
    breaks: [
      "turns an older record into the forms of today",
      "asks for each record that is there already, with everything that came in before it",
      "shows `next` an older record in its new form, and stores that form",
      "sets the id and version itself, and keeps an unknown field as stored, whatever `next` does",
    ],
  },
  {
    fault: "stores a record in its new form as soon as it is read",
    open: brokenStorage((storage, cells) => ({
      read: async (kind, id) => {
        const found = await storage.read(kind, id);
        editCell(cells, keyOf(kind.name, id), (record) =>
          found.ok && found.value && record.version < kind.version ? found.value : record,
        );
        return found;
      },
    })),
    breaks: ["leaves a record and a fact as they are stored when it only reads them"],
  },
  {
    fault: "stores every record of a list in its new form",
    open: brokenStorage((storage, cells) => ({
      list: async (kind) => {
        const listed = await storage.list(kind);
        const records = listed.ok ? listed.value.records : [];
        for (const record of records) storeUnchecked(cells, kind, record.id, record);
        return listed;
      },
    })),
    breaks: ["leaves a record and a fact as they are stored when it only reads them"],
  },
  {
    fault: "leaves the old version on a record that it changes",
    open: brokenStorage((storage, cells) => ({
      change: async (kind, id, next) => {
        const key = keyOf(kind.name, id);
        let version = kind.version;
        editCell(cells, key, (record) => {
          version = record.version;
          return record;
        });
        const written = await storage.change(kind, id, next);
        if (written.ok) editCell(cells, key, (record) => ({ ...record, version }));
        return written;
      },
    })),
    breaks: [
      "shows `next` an older record in its new form, and stores that form",
      "keeps fields it does not know, at two depths, through a step and a change",
    ],
  },
  {
    fault: "drops the fields it does not know when it writes",
    open: brokenStorage((storage, cells) => ({
      change: async (kind, id, next) => {
        const written = await storage.change(kind, id, next);
        if (!written.ok) return written;
        const known = new Set([...Object.keys(kind.fields), "id", "version"]);
        editCell(cells, keyOf(kind.name, id), (record) =>
          Object.fromEntries(Object.entries(record).filter(([field]) => known.has(field))),
        );
        return written;
      },
    })),
    breaks: [
      "keeps fields it does not know, at two depths, through a step and a change",
      "sets the id and version itself, and keeps an unknown field as stored, whatever `next` does",
    ],
  },
  {
    fault: "hands out what the schema returns, which lacks unknown fields one level down",
    open: brokenStorage((storage) => ({
      read: async (kind, id) => {
        const found = await storage.read(kind, id);
        if (!found.ok || !found.value) return found;
        return { ok: true, value: { ...found.value, ...z.object(kind.fields).parse(found.value) } };
      },
    })),
    breaks: ["keeps fields it does not know, at two depths, through a step and a change"],
  },
  {
    fault: "lets the caller set the id, the version and a field it does not know",
    open: brokenStorage((storage, cells) => ({
      change: async (kind, id, next) => {
        const given = {};
        const written = await storage.change(kind, id, (before) => {
          const fields = next(before);
          Object.assign(given, fields);
          return fields;
        });
        if (!written.ok) return written;
        const extra = Object.entries(given).filter(([field]) => !Object.hasOwn(kind.fields, field));
        editCell(cells, keyOf(kind.name, id), (record) => ({
          ...record,
          ...Object.fromEntries(extra),
        }));
        return written;
      },
    })),
    breaks: [
      "sets the id and version itself, and keeps an unknown field as stored, whatever `next` does",
    ],
  },
  {
    fault: "forgets a field that `next` takes out of the record it is shown",
    open: brokenStorage((storage, cells) => ({
      change: async (kind, id, next) => {
        let taken: readonly string[] = [];
        const written = await storage.change(kind, id, (before) => {
          const shown = Object.keys(before ?? {});
          const fields = next(before);
          const left = new Set(Object.keys(before ?? {}));
          taken = shown.filter((field) => !left.has(field));
          return fields;
        });
        editCell(cells, keyOf(kind.name, id), (record) =>
          Object.fromEntries(Object.entries(record).filter(([field]) => !taken.includes(field))),
        );
        return written;
      },
    })),
    breaks: [
      "sets the id and version itself, and keeps an unknown field as stored, whatever `next` does",
    ],
  },
];
