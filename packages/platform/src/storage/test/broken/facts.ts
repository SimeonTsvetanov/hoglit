// Bodies that do more to a fact than add it.
import { keyOf } from "../../keys.ts";
import { type BrokenBody, brokenStorage, DONE, silentAbout, storeUnchecked } from "./break.ts";

/** Each breaks a promise of `test/facts.ts`. */
export const WRONG_ABOUT_FACTS: readonly BrokenBody[] = [
  {
    fault: "lets the last fact with an id win",
    open: brokenStorage((storage, cells) => ({
      add: (kind, id, fact) => {
        cells.delete(keyOf(kind.name, id));
        return storage.add(kind, id, fact);
      },
    })),
    breaks: [
      "keeps every fact, and the first one when an id is used again",
      "leaves an older, a damaged and a newer fact as stored when its id is used again",
    ],
  },
  {
    fault: "removes whatever it is asked to, also a fact",
    open: brokenStorage((_storage, cells) => ({
      remove: (kind, id) => {
        cells.delete(keyOf(kind.name, id));
        return Promise.resolve(DONE);
      },
    })),
    breaks: [
      "rejects changing or removing a fact, and still has it",
      "rejects a kind that no storage step creates",
      "rejects a kind whose version is not that of its last step",
      "rejects a kind that keeps something else than its step says",
    ],
  },
  {
    fault: "changes whatever it is asked to, also a fact",
    open: brokenStorage((storage, cells) => ({
      change: (kind, id, next) => {
        const keeps: string = kind.keeps; // because its type leaves out what a cast can bring here
        if (keeps === "latest") return storage.change(kind, id, next);
        return Promise.resolve(storeUnchecked(cells, kind, id, next(undefined)));
      },
    })),
    breaks: ["rejects changing or removing a fact, and still has it"],
  },
  ...(["change", "remove"] as const).map((call) => ({
    fault: `does nothing when \`${call}\` gets a fact, and does not say so`,
    open: silentAbout("a fact is never changed", call),
    breaks: ["rejects changing or removing a fact, and still has it"],
  })),
  {
    fault: "adds a fact again when it cannot read the one it has",
    open: brokenStorage((storage, cells) => ({
      add: async (kind, id, fact) => {
        const before = await storage.read(kind, id);
        if (!before.ok) cells.delete(keyOf(kind.name, id));
        return storage.add(kind, id, fact);
      },
    })),
    breaks: ["leaves an older, a damaged and a newer fact as stored when its id is used again"],
  },
  {
    fault: "stores an older fact in its new form when its id is used again",
    open: brokenStorage((storage, cells) => ({
      add: async (kind, id, fact) => {
        const before = await storage.read(kind, id);
        if (before.ok && before.value) storeUnchecked(cells, kind, id, before.value);
        return storage.add(kind, id, fact);
      },
    })),
    breaks: ["leaves an older, a damaged and a newer fact as stored when its id is used again"],
  },
];
