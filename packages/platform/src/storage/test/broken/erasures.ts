// Bodies that delete too much, too little, or not in one step.
import type { Failure } from "@app/core/contracts";
import type { StorageView } from "../../eraser-port.ts";
import { keyOf } from "../../keys.ts";
import { type BrokenBody, brokenStorage, DONE, silentAbout } from "./break.ts";

const DELETES = "deletes the chosen facts, also those it cannot read, and writes what stays";
const DELETES_RECORDS =
  "deletes a record as well, shows older facts in their new form, and needs nothing to stay";
const STAYS_WINS = "writes what stays also over a record that was to go";
const REFUSED = "deletes nothing when the device refuses what stays";
const ONCE = "deletes and counts a record once while another open body turns it into a fact";
const UNREADABLE =
  "writes what stays over a damaged record, and deletes nothing when that one is newer";
const MISTAKES = "rejects a mistake in what it is told to delete, and deletes nothing";
const WRONG_KINDS = [
  "rejects a kind that no storage step creates",
  "rejects a kind whose version is not that of its last step",
  "rejects a kind that keeps something else than its step says",
];

/** Shows no fact and no record that cannot be read. */
const hideUnread = ({ list }: StorageView): StorageView => ({
  list: (kind) => ({ ...list(kind), unread: [] }),
});

/** Each breaks a promise of `test/erasures.ts`. */
export const WRONG_ABOUT_ERASURES: readonly BrokenBody[] = [
  {
    fault: "deletes in one step and writes what stays in another",
    open: brokenStorage((storage) => ({
      erase: async (choose) => {
        let later = (): Promise<unknown> => Promise.resolve();
        const erased = await storage.erase((kept) => {
          const { gone, stays } = choose(kept);
          if (stays) later = () => storage.change(stays.kind, stays.id, () => stays.fields);
          return { gone };
        });
        if (erased.ok) await later();
        return erased;
      },
    })),
    breaks: [REFUSED, UNREADABLE, MISTAKES],
  },
  {
    fault: "forgets what stays",
    open: brokenStorage((storage) => ({
      erase: (choose) => storage.erase((kept) => ({ gone: choose(kept).gone })),
    })),
    breaks: [DELETES, STAYS_WINS, REFUSED, ONCE, UNREADABLE, MISTAKES, ...WRONG_KINDS],
  },
  {
    fault: "deletes what stays when that was to go as well",
    open: brokenStorage((storage) => ({
      erase: (choose) =>
        storage.erase((kept) => {
          const { gone, stays } = choose(kept);
          const isToGo = gone.some(
            ({ kind, ids }) => kind.name === stays?.kind.name && ids.includes(stays.id),
          );
          return isToGo ? { gone } : { gone, stays };
        }),
    })),
    breaks: [STAYS_WINS],
  },
  {
    fault: "says nothing of the facts that it cannot read",
    open: brokenStorage((storage) => ({
      erase: (choose) => storage.erase((kept) => choose(hideUnread(kept))),
    })),
    breaks: [DELETES],
  },
  {
    fault: "deletes facts and no records",
    open: brokenStorage((storage) => ({
      erase: (choose) =>
        storage.erase((kept) => {
          const { gone, stays } = choose(kept);
          const onlyFacts = gone.map((one) =>
            one.kind.keeps === "all" ? one : { ...one, ids: [] },
          );
          return { gone: onlyFacts, stays };
        }),
    })),
    breaks: [DELETES_RECORDS, ONCE],
  },
  {
    fault: "deletes the whole kind when a part of it was chosen",
    open: brokenStorage((storage) => ({
      erase: (choose) =>
        storage.erase((kept) => {
          const { gone, stays } = choose(kept);
          const all = (kind: (typeof gone)[number]["kind"]): readonly string[] =>
            kept.list(kind).records.map(({ id }) => id);
          return {
            gone: gone.map(({ kind, ids }) => ({ kind, ids: [...ids, ...all(kind)] })),
            stays,
          };
        }),
    })),
    breaks: [DELETES],
  },
  {
    fault: "writes over the record of a newer app",
    open: brokenStorage((storage, cells) => ({
      erase: async (choose) => {
        let key = "";
        const erased = await storage.erase((kept) => {
          const chosen = choose(kept);
          if (chosen.stays) key = keyOf(chosen.stays.kind.name, chosen.stays.id);
          return chosen;
        });
        if (erased.ok || erased.error.code !== "RECORD_NEWER") return erased;
        cells.delete(key);
        return storage.erase(choose);
      },
    })),
    breaks: [UNREADABLE],
  },
  {
    fault: "gives up when the record of what stays is damaged",
    open: brokenStorage((storage) => ({
      erase: async (choose) => {
        const failures: Failure[] = [];
        const erased = await storage.erase((kept) => {
          const { gone, stays } = choose(kept);
          const wrong = stays && kept.list(stays.kind).unread.find(({ id }) => id === stays.id);
          if (wrong === undefined) return { gone, stays };
          failures.push(wrong.error);
          return { gone: [] };
        });
        const [error] = failures;
        return error === undefined ? erased : { ok: false, error };
      },
    })),
    breaks: [UNREADABLE],
  },
  {
    fault: "calls a mistake in `choose` a success",
    open: silentAbout("A bug in `choose`", "erase"),
    breaks: [MISTAKES],
  },
  {
    fault: "does not mind a misspelt field of what stays",
    open: silentAbout("has no field", "erase"),
    breaks: [MISTAKES],
  },
  {
    fault: "does not mind a fact in the place of what stays",
    open: silentAbout("a fact is never changed", "erase"),
    breaks: [MISTAKES],
  },
  {
    fault: "says that it deleted, and does nothing",
    open: brokenStorage(() => ({ erase: () => Promise.resolve(DONE) })),
    breaks: [
      DELETES,
      DELETES_RECORDS,
      STAYS_WINS,
      REFUSED,
      ONCE,
      UNREADABLE,
      MISTAKES,
      ...WRONG_KINDS,
    ],
  },
];
