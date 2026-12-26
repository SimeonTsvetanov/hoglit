// Bodies that hide a bug of the caller, or do not see it.
import { keyOf } from "../../keys.ts";
import type { OpenOverCells } from "../memory-bench.ts";
import {
  type BrokenBody,
  brokenStorage,
  DONE,
  orInstead,
  silentAbout,
  storeUnchecked,
} from "./break.ts";

/** Words of the message for fields that the check of the kind refuses. */
const REFUSED_BY_CHECK = "are not a valid";

const WRONG_KIND_PROMISES = [
  "rejects a kind that no storage step creates",
  "rejects a kind whose version is not that of its last step",
  "rejects a kind that keeps something else than its step says",
];

/** Checks a changed record in one form only: as it was given, or as JSON brings it back. A right body checks both. */
function checkingOnly(formOf: (record: object) => unknown): OpenOverCells {
  return brokenStorage((storage, cells) => ({
    change: (kind, id, next) =>
      orInstead(storage.change(kind, id, next), REFUSED_BY_CHECK, (bug) => {
        const fields = next(undefined);
        if (!kind.check(formOf({ ...fields, id, version: kind.version })).ok) throw bug;
        return storeUnchecked(cells, kind, id, fields);
      }),
  }));
}

/** Each breaks a promise of `test/bugs.ts`. */
export const WRONG_ABOUT_BUGS: readonly BrokenBody[] = [
  {
    fault: "does not mind a kind without a step",
    open: silentAbout("No storage step creates"),
    breaks: ["rejects a kind that no storage step creates"],
  },
  {
    fault: "does not mind a kind of an old version",
    open: silentAbout("has version 1, but step"),
    breaks: [
      "rejects a mistake in what is chosen, and brings in nothing",
      "rejects a kind whose version is not that of its last step",
    ],
  },
  {
    fault: "does not mind a new version without its step",
    open: silentAbout("has version 2, but step 1 is"),
    breaks: ["rejects a kind whose version is not that of its last step"],
  },
  {
    fault: "does not mind a kind that keeps something else",
    open: silentAbout("A released step never changes"),
    breaks: ["rejects a kind that keeps something else than its step says"],
  },
  {
    fault: "takes a record for a fact",
    open: silentAbout("`add` takes only facts"),
    breaks: ["rejects a kind of record in `add`"],
  },
  ...(["read", "list"] as const).map((call) => ({
    fault: `does not mind a wrong kind in \`${call}\``,
    open: silentAbout('kind "', call),
    breaks: WRONG_KIND_PROMISES,
  })),
  ...(["change", "add"] as const).map((call) => ({
    fault: `does not mind a wrong kind or a misspelt field in \`${call}\``,
    open: silentAbout('kind "', call),
    breaks: [
      ...WRONG_KIND_PROMISES,
      "rejects a field that neither the kind nor the stored record knows",
    ],
  })),
  {
    fault: "stores a misspelt field",
    open: brokenStorage((storage, cells) => ({
      change: (kind, id, next) =>
        orInstead(storage.change(kind, id, next), "has no field", () =>
          storeUnchecked(cells, kind, id, next(undefined)),
        ),
    })),
    breaks: ["rejects a field that neither the kind nor the stored record knows"],
  },
  {
    fault: "does not mind a `next` that waits",
    open: silentAbout("came as a promise"),
    breaks: ["rejects a `next` that returns a promise"],
  },
  {
    fault: "checks the fields only before they are JSON",
    open: checkingOnly((record) => record),
    breaks: [
      "rejects fields that fail the check, before or after they are JSON, and stores nothing",
    ],
  },
  {
    fault: "checks the fields only after they are JSON",
    open: checkingOnly((record) => JSON.parse(JSON.stringify(record)) as unknown),
    breaks: [
      "rejects fields that fail the check, before or after they are JSON, and stores nothing",
    ],
  },
  {
    fault: "adds a fact without checking it",
    open: brokenStorage((storage, cells) => ({
      add: (kind, id, fact) =>
        orInstead(storage.add(kind, id, fact), REFUSED_BY_CHECK, () =>
          storeUnchecked(cells, kind, id, fact),
        ),
    })),
    breaks: [
      "rejects fields that fail the check, before or after they are JSON, and stores nothing",
    ],
  },
  {
    fault: "does not look at a fact whose id is already used",
    open: brokenStorage((storage, cells) => ({
      add: (kind, id, fact) =>
        cells.has(keyOf(kind.name, id)) ? Promise.resolve(DONE) : storage.add(kind, id, fact),
    })),
    breaks: [
      "rejects fields that fail the check, before or after they are JSON, and stores nothing",
    ],
  },
  {
    fault: "stores what it then refuses",
    open: brokenStorage((storage, cells) => ({
      change: (kind, id, next) =>
        orInstead(storage.change(kind, id, next), "", (bug) => {
          storeUnchecked(cells, kind, id, {});
          throw bug;
        }),
      add: (kind, id, fact) =>
        orInstead(storage.add(kind, id, fact), "", (bug) => {
          if (!cells.has(keyOf(kind.name, id))) storeUnchecked(cells, kind, id, fact);
          throw bug;
        }),
    })),
    breaks: [
      "rejects changing or removing a fact, and still has it",
      "rejects a kind of record in `add`",
      "rejects fields that fail the check, before or after they are JSON, and stores nothing",
      "rejects a field that neither the kind nor the stored record knows",
      "rejects a `next` that returns a promise",
      "rejects with the very error that `next` throws, and stores nothing",
    ],
  },
  {
    fault: "wraps the error that `next` throws in one of its own",
    open: brokenStorage((storage) => ({
      change: async (kind, id, next) => {
        try {
          return await storage.change(kind, id, next);
        } catch (cause: unknown) {
          throw new Error("The change failed.", { cause });
        }
      },
    })),
    breaks: ["rejects with the very error that `next` throws, and stores nothing"],
  },
  {
    fault: "tells the reader that the storage is blocked when `next` throws",
    open: brokenStorage((storage) => ({
      change: async (kind, id, next) => {
        const thrown: unknown[] = [];
        try {
          return await storage.change(kind, id, (before) => {
            try {
              return next(before);
            } catch (bug: unknown) {
              thrown.push(bug);
              throw bug;
            }
          });
        } catch (cause: unknown) {
          if (thrown.length === 0) throw cause;
          return { ok: false, error: { code: "STORAGE_BLOCKED", cause } };
        }
      },
    })),
    breaks: ["rejects with the very error that `next` throws, and stores nothing"],
  },
];
