// Bodies that do not turn a record in one step, or not only that record.
import { keyOf } from "../../keys.ts";
import { type BrokenBody, brokenStorage, silentAbout, storeUnchecked } from "./break.ts";

const NEXT_FORMS = "turns a record into its next form, and into facts and the record after it";
const GONE = "writes nothing when the record to turn is gone";
const ONLY_ONE = "lets only one of two open bodies turn a record when both do it at once";
const FIRST_FACT = "keeps the first fact when a record turns into one with its id";
const UNKNOWN_FIELDS =
  "hands the fields it does not know on to what has the id of the record, and nothing else";
const UNREADABLE = "turns no record that it cannot read";
/** A promise of `test/erasures.ts`: a session that ends while the history is deleted does not come back. */
const DELETED_ONCE =
  "deletes and counts a record once while another open body turns it into a fact";
const OLDER = "turns an older record into the forms of today";
const WRONG_FIELD = "rejects a successor with a wrong field, and leaves the record";
const WRONG_KINDS = [
  "rejects a kind that no storage step creates",
  "rejects a kind whose version is not that of its last step",
  "rejects a kind that keeps something else than its step says",
];
const ALL_OR_NOTHING = "writes nothing at all when the device refuses the second of two records";
const REFUSED = [
  "answers STORAGE_FULL when the device refuses a write, and has lost nothing",
  "answers STORAGE_BLOCKED when the device refuses a write, and has lost nothing",
];

/** Each breaks a promise of `test/turns.ts`. */
export const WRONG_ABOUT_TURNS: readonly BrokenBody[] = [
  {
    fault: "turns a record in one step for each thing it writes",
    open: brokenStorage((storage) => ({
      turnInto: async (kind, id, { record, factKind, facts }) => {
        const before = await storage.read(kind, id);
        if (!before.ok) return before;
        if (before.value === undefined) return { ok: true, value: "gone" };
        for (const fact of facts) await storage.add(factKind, fact.id, fact.fields);
        if (record?.id !== id) await storage.remove(kind, id);
        if (record !== undefined) await storage.change(kind, record.id, () => record.fields);
        return { ok: true, value: "done" };
      },
    })),
    breaks: [
      ONLY_ONE,
      UNKNOWN_FIELDS,
      WRONG_FIELD,
      DELETED_ONCE,
      ...WRONG_KINDS,
      ...REFUSED,
      ALL_OR_NOTHING,
    ],
  },
  {
    fault: "writes the successors of a record that is gone",
    open: brokenStorage((storage) => ({
      turnInto: async (kind, id, into) => {
        const turned = await storage.turnInto(kind, id, into);
        for (const { id: factId, fields } of into.facts) {
          await storage.add(into.factKind, factId, fields);
        }
        return turned;
      },
    })),
    breaks: [GONE, ONLY_ONE, UNREADABLE, DELETED_ONCE],
  },
  {
    fault: "says that it turned a record which was gone",
    open: brokenStorage((storage) => ({
      turnInto: async (kind, id, into) => {
        const turned = await storage.turnInto(kind, id, into);
        return turned.ok ? { ok: true, value: "done" } : turned;
      },
    })),
    breaks: [GONE, ONLY_ONE],
  },
  {
    fault: "lets the last fact with an id win when a record turns into it",
    open: brokenStorage((storage, cells) => ({
      turnInto: (kind, id, into) => {
        for (const fact of into.facts) cells.delete(keyOf(into.factKind.name, fact.id));
        return storage.turnInto(kind, id, into);
      },
    })),
    breaks: [FIRST_FACT],
  },
  {
    fault: "removes a record that it cannot turn",
    open: brokenStorage((storage, cells) => ({
      turnInto: async (kind, id, into) => {
        const turned = await storage.turnInto(kind, id, into);
        if (!turned.ok && turned.error.code.startsWith("RECORD_")) {
          cells.delete(keyOf(kind.name, id));
        }
        return turned;
      },
    })),
    breaks: [UNREADABLE],
  },
  {
    fault: "forgets the record that comes after a turned one",
    open: brokenStorage((storage) => ({
      turnInto: (kind, id, { factKind, facts }) => storage.turnInto(kind, id, { factKind, facts }),
    })),
    breaks: [NEXT_FORMS, UNKNOWN_FIELDS, OLDER, WRONG_FIELD, ALL_OR_NOTHING],
  },
  {
    fault: "turns a record and loses the fields it does not know",
    open: brokenStorage((storage, cells) => ({
      turnInto: async (kind, id, into) => {
        const before = await storage.read(kind, id);
        const known = Object.keys(kind.fields);
        if (before.ok && before.value) {
          const kept = Object.entries(before.value).filter(([field]) => known.includes(field));
          storeUnchecked(cells, kind, id, Object.fromEntries(kept));
        }
        return storage.turnInto(kind, id, into);
      },
    })),
    breaks: [UNKNOWN_FIELDS, DELETED_ONCE, ...REFUSED],
  },
  {
    fault: "does not mind a misspelt field of a successor",
    open: silentAbout("has no field", "turnInto"),
    breaks: [WRONG_FIELD],
  },
  {
    fault: "does not mind a wrong field of a successor",
    open: silentAbout("are not a valid", "turnInto"),
    breaks: [WRONG_FIELD],
  },
];
