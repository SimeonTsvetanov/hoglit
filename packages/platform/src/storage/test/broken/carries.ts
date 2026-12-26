// Bodies that lose, change or forget records on their way out and in.
import type { StoredRecord } from "@app/core/contracts";
import type { IncomingRecords } from "../../carrier-port.ts";
import type { StorageBody } from "../../eraser-port.ts";
import { type BrokenBody, brokenStorage, silentAbout } from "./break.ts";

const COPIES = "copies the records of the chosen kinds as they are stored, whatever they are";
const COMES_BACK = "brings in what was copied out, and all of it is there again";
const ASKS = "asks for each record that is there already, with everything that came in before it";
const OVER_DAMAGED = "writes over a damaged record and never over a newer one";
const NO_RECORD = "leaves out whatever is no record, and says how many there were";
const REFUSED = "brings in nothing when the device refuses in the middle";
const MISTAKES = "rejects a mistake in what is chosen, and brings in nothing";

/** Changes what goes in, one kind after the other. */
const brokenIn = (
  breakIt: (records: IncomingRecords<object>, storage: StorageBody) => IncomingRecords<object>,
): BrokenBody["open"] =>
  brokenStorage((storage) => ({
    bringIn: (incoming) => storage.bringIn(incoming.map((one) => breakIt(one, storage))),
  }));

/** Changes what goes out. */
const brokenOut = (
  breakIt: (records: readonly StoredRecord[]) => readonly StoredRecord[],
): BrokenBody["open"] =>
  brokenStorage((storage) => ({
    copyOut: async (kinds) => {
      const copies = await storage.copyOut(kinds);
      if (!copies.ok) return copies;
      const value = new Map([...copies.value].map(([name, records]) => [name, breakIt(records)]));
      return { ok: true, value };
    },
  }));

/** Each breaks a promise of `test/carries.ts`. */
export const WRONG_ABOUT_CARRIES: readonly BrokenBody[] = [
  {
    fault: "copies only what this version of the app understands",
    open: brokenOut((records) => records.filter(({ version }) => version < 9)),
    breaks: [COPIES, COMES_BACK],
  },
  {
    fault: "copies records without the fields that nobody knows",
    open: brokenOut((records) =>
      records.map((record) => ("mood" in record ? { ...record, mood: undefined } : record)),
    ),
    breaks: [COPIES, COMES_BACK],
  },
  {
    fault: "takes whatever comes in, without asking",
    open: brokenIn((one) => ({ ...one, choose: (_, coming) => coming })),
    breaks: [ASKS, MISTAKES],
  },
  {
    fault: "shows the records as they were before anything came in",
    open: brokenIn((one) => ({
      ...one,
      choose: (here, coming, kept) =>
        one.choose(here, coming, {
          list: (kind) => ({ ...kept.list(kind), records: kept.list(kind).records.slice(0, 1) }),
        }),
    })),
    breaks: [ASKS],
  },
  {
    fault: "leaves a damaged record where it is",
    open: brokenStorage((storage) => ({
      bringIn: async (incoming) => {
        const unread = new Set<string>();
        for (const { kind } of incoming) {
          const kept = await storage.list(kind);
          if (kept.ok) for (const { id } of kept.value.unread) unread.add(id);
        }
        return storage.bringIn(
          incoming.map((one) => ({
            ...one,
            records: one.records.filter((record) => !unread.has((record as StoredRecord).id)), // because it is only compared
          })),
        );
      },
    })),
    breaks: [OVER_DAMAGED, NO_RECORD],
  },
  {
    fault: "does not say that it has left something out",
    open: brokenStorage((storage) => ({
      bringIn: async (incoming) => {
        const brought = await storage.bringIn(incoming);
        return brought.ok ? { ok: true, value: { damaged: 0 } } : brought;
      },
    })),
    breaks: [COMES_BACK, NO_RECORD],
  },
  {
    fault: "brings in one kind and one record after the other",
    open: brokenStorage((storage) => ({
      bringIn: async (incoming) => {
        let damaged = 0;
        for (const one of incoming) {
          for (const record of one.records) {
            const brought = await storage.bringIn([{ ...one, records: [record] }]);
            if (!brought.ok) return brought;
            damaged += brought.value.damaged;
          }
        }
        return { ok: true, value: { damaged } };
      },
    })),
    breaks: [REFUSED, MISTAKES],
  },
  {
    fault: "says that it brought all in, and does nothing",
    open: brokenStorage(() => ({
      bringIn: () => Promise.resolve({ ok: true, value: { damaged: 0 } }),
    })),
    breaks: [COMES_BACK, ASKS, OVER_DAMAGED, NO_RECORD, REFUSED, MISTAKES],
  },
  {
    fault: "calls a mistake in what is chosen a success",
    open: silentAbout("A bug in `choose`", "bringIn"),
    breaks: [MISTAKES],
  },
];
