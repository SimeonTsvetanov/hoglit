// What a body promises about the one way to delete facts: everything that was chosen goes in one step, or nothing does.
import { assertEqual, assertFails, assertRejects, valueOf } from "@app/core/contracts/kit";
import type { Erasure, StorageBody } from "../eraser-port.ts";
import type { SavedCopy } from "../step.ts";
import { type StorageCheck, storageCheck } from "./bench.ts";
import { ALL_STEPS, FINISH_V1, FINISH_V2, FIRST_STEP, PLACE_COUNT, PLACE_V1 } from "./fixtures.ts";

const PLACE = { id: "a", version: 1, chapter: 3 };
const COUNT = { id: "app", version: 1, count: 5, mood: "calm" };
const FACT = { id: "f", version: 1, bookId: "b" };
/** A place, a count and a fact. */
const HISTORY: SavedCopy = { kitPlace: [PLACE], kitPlaceCount: [COUNT], kitFinish: [FACT] };

/** Deletes every fact but those of the book "kept", and adds the number of the readable ones to the count. */
function countAndDelete(storage: StorageBody): ReturnType<StorageBody["erase"]> {
  return storage.erase(({ list }) => {
    const { records: facts, unread } = list(FINISH_V1);
    const records = facts.filter(({ bookId }) => bookId !== "kept");
    const earlier = list(PLACE_COUNT).records[0]?.count ?? 0;
    return {
      gone: [{ kind: FINISH_V1, ids: [...records, ...unread].map(({ id }) => id) }],
      stays: { kind: PLACE_COUNT, id: "app", fields: { count: earlier + records.length } },
    };
  });
}

/** Returns the ids of all facts, also of those that cannot be read. */
async function idsOfFacts(storage: StorageBody): Promise<readonly string[]> {
  const { records, unread } = valueOf(await storage.list(FINISH_V1));
  return [...records, ...unread].map(({ id }) => id).toSorted();
}

/** Fails unless the fact, the place and the count are as {@link HISTORY} has them. */
async function assertNothingLost(storage: StorageBody): Promise<void> {
  assertEqual(valueOf(await storage.read(FINISH_V1, "f")), FACT, "The fact");
  assertEqual(valueOf(await storage.read(PLACE_V1, "a")), PLACE, "The place");
  assertEqual(valueOf(await storage.read(PLACE_COUNT, "app")), COUNT, "The count");
}

/** Deleting facts and records, and the sum that stays of them. */
export const ERASURE_CHECKS: readonly StorageCheck[] = [
  storageCheck(
    "deletes the chosen facts, also those it cannot read, and writes what stays",
    async ({ open, restore }) => {
      const damaged = { id: "damaged", version: 1, bookId: 7 };
      const newer = { id: "newer", version: 9, bookId: "b" };
      const kept = { id: "kept", version: 1, bookId: "kept" };
      await restore({ ...HISTORY, kitFinish: [FACT, damaged, newer, kept] });
      const storage = open(FIRST_STEP);
      valueOf(await countAndDelete(storage));
      assertEqual(await idsOfFacts(open(FIRST_STEP)), ["kept"], "The facts after a restart");
      // With the field that the kind does not know, as after every other write.
      const count = { id: "app", version: 1, count: 6, mood: "calm" };
      assertEqual(valueOf(await storage.read(PLACE_COUNT, "app")), count, "What stays");
      assertEqual(valueOf(await storage.read(PLACE_V1, "a")), PLACE, "The place nobody chose");
    },
  ),
  storageCheck(
    "deletes a record as well, shows older facts in their new form, and needs nothing to stay",
    async ({ open, restore }) => {
      await restore({ kitPlaceCount: [COUNT], kitFinish: [FACT] });
      const storage = open(ALL_STEPS);
      const shown: unknown[] = [];
      const erased = await storage.erase(({ list }) => {
        shown.push(...list(FINISH_V2).records);
        return { gone: [{ kind: PLACE_COUNT, ids: ["app", "nobody"] }] };
      });
      valueOf(erased);
      assertEqual(shown, [{ id: "f", version: 2, bookId: "b", mode: "reading" }], "What it saw");
      assertEqual(valueOf(await storage.read(PLACE_COUNT, "app")), undefined, "The count");
      // The older app can read its fact only as long as nobody stored it in the new form.
      assertEqual(valueOf(await open(FIRST_STEP).read(FINISH_V1, "f")), FACT, "The fact");
    },
  ),
  storageCheck("writes what stays also over a record that was to go", async ({ open, restore }) => {
    await restore(HISTORY);
    const storage = open(FIRST_STEP);
    const erased = await storage.erase(() => ({
      gone: [{ kind: PLACE_COUNT, ids: ["app"] }],
      stays: { kind: PLACE_COUNT, id: "app", fields: { count: 6 } },
    }));
    valueOf(erased);
    assertEqual(valueOf(await storage.read(PLACE_COUNT, "app"))?.count, 6, "What stays");
  }),
  storageCheck(
    "deletes nothing when the device refuses what stays",
    async ({ open, restore, refuseWrites }) => {
      await restore(HISTORY);
      const storage = open(FIRST_STEP);
      refuseWrites("STORAGE_FULL");
      assertFails(await countAndDelete(storage), "STORAGE_FULL");
      await assertNothingLost(storage);
    },
  ),
  // The race of two windows: in one the history is deleted while a session ends in the other. In two steps the record would
  // be counted and deleted, and the fact that it became would stay.
  storageCheck(
    "deletes and counts a record once while another open body turns it into a fact",
    async ({ open, restore }) => {
      await restore({ kitPlace: ["a", "b"].map((id) => ({ ...PLACE, id })) });
      const [reader, eraser] = [open(FIRST_STEP), open(FIRST_STEP)];
      const finish = (id: string) => {
        const facts = [{ id, fields: { bookId: "b" } }];
        return reader.turnInto(PLACE_V1, id, { factKind: FINISH_V1, facts });
      };
      const turnedBefore = finish("a");
      const erased = eraser.erase(({ list }) => {
        const places = list(PLACE_V1).records.map(({ id }) => id);
        const facts = list(FINISH_V1).records.map(({ id }) => id);
        const gone = [
          { kind: PLACE_V1, ids: places },
          { kind: FINISH_V1, ids: facts },
        ];
        const fields = { count: places.length + facts.length };
        return { gone, stays: { kind: PLACE_COUNT, id: "app", fields } };
      });
      const turnedAfter = finish("b");
      for (const outcome of [turnedBefore, turnedAfter]) valueOf(await outcome);
      valueOf(await erased);
      assertEqual(await idsOfFacts(reader), [], "The ids of the facts");
      assertEqual(valueOf(await reader.read(PLACE_COUNT, "app"))?.count, 2, "The count");
    },
  ),
  storageCheck(
    "writes what stays over a damaged record, and deletes nothing when that one is newer",
    async ({ open, restore }) => {
      await restore({ ...HISTORY, kitPlaceCount: [{ id: "app", version: 9 }] });
      const storage = open(FIRST_STEP);
      assertFails(await countAndDelete(storage), "RECORD_NEWER");
      assertEqual(
        valueOf(await storage.read(FINISH_V1, "f")),
        FACT,
        "The fact beside a newer count",
      );
      await restore({ kitPlaceCount: [{ id: "app", version: 1, count: "many" }] });
      valueOf(await countAndDelete(storage));
      assertEqual(valueOf(await storage.read(FINISH_V1, "f")), undefined, "The fact");
      assertEqual(valueOf(await storage.read(PLACE_COUNT, "app"))?.count, 1, "What stays");
    },
  ),
  storageCheck(
    "rejects a mistake in what it is told to delete, and deletes nothing",
    async ({ open, restore }) => {
      await restore(HISTORY);
      const storage = open(FIRST_STEP);
      const gone = [{ kind: FINISH_V1, ids: ["f"] }];
      const bug = new Error("A bug in `choose`");
      const throwing = storage.erase(() => {
        throw bug;
      });
      const thrown = await assertRejects(throwing, "A `choose` that throws");
      assertEqual(thrown === bug, true, "Whether it is the same error");
      const misspelt = { kind: PLACE_COUNT, id: "app", fields: { count: 1, counts: 1 } };
      await assertRejects(
        storage.erase(() => ({ gone, stays: misspelt })),
        "A misspelt field of what stays",
      );
      // because the types already refuse this: a fact is added with `add`, which keeps the first one of an id
      const fact = { kind: FINISH_V1, id: "after", fields: { bookId: "b" } };
      const factThatStays = { gone, stays: fact } as unknown as Erasure<{
        readonly bookId: string;
      }>;
      await assertRejects(
        storage.erase(() => factThatStays),
        "A fact that is written over",
      );
      await assertNothingLost(storage);
    },
  ),
];
