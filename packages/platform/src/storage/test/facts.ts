// What a body promises about facts: they are only ever added.
import type { RecordKind } from "@app/core/contracts";
import { assertEqual, assertFails, assertRejects, valueOf } from "@app/core/contracts/kit";
import { type StorageCheck, storageCheck } from "./bench.ts";
import { ALL_STEPS, FINISH_V1, FINISH_V2, FIRST_STEP } from "./fixtures.ts";

/** Adding facts, and the refusal to do anything else to them. */
export const FACT_CHECKS: readonly StorageCheck[] = [
  storageCheck("keeps every fact, and the first one when an id is used again", async ({ open }) => {
    const storage = open(FIRST_STEP);
    valueOf(await storage.add(FINISH_V1, "f1", { bookId: "first" }));
    valueOf(await storage.add(FINISH_V1, "f2", { bookId: "second" }));
    valueOf(await storage.add(FINISH_V1, "f1", { bookId: "too late" }));
    const { records } = valueOf(await storage.list(FINISH_V1));
    const facts = records.toSorted((a, b) => (a.id < b.id ? -1 : 1));
    const expected = [
      { id: "f1", version: 1, bookId: "first" },
      { id: "f2", version: 1, bookId: "second" },
    ];
    assertEqual(facts, expected, "The facts");
  }),
  // From one open body, because the calls of two tabs have no order that the kit could ask for.
  storageCheck("keeps the first of two facts added at once under one id", async ({ open }) => {
    const storage = open(FIRST_STEP);
    const added = await Promise.all([
      storage.add(FINISH_V1, "f", { bookId: "first" }),
      storage.add(FINISH_V1, "f", { bookId: "second" }),
    ]);
    for (const outcome of added) valueOf(outcome);
    assertEqual(valueOf(await storage.read(FINISH_V1, "f"))?.bookId, "first", "The fact");
  }),
  storageCheck(
    "leaves an older, a damaged and a newer fact as stored when its id is used again",
    async ({ open, restore }) => {
      const older = { id: "older", version: 1, bookId: "b" };
      const damaged = { id: "damaged", version: 1, bookId: 7 };
      const newer = { id: "newer", version: 9, bookId: "b" };
      await restore({ kitFinish: [older, damaged, newer] });
      const today = open(ALL_STEPS);
      for (const { id } of [older, damaged, newer]) {
        valueOf(await today.add(FINISH_V2, id, { bookId: "too late", mode: "reading" }));
      }
      // The older app can read its fact only as long as nobody stored it in the new form.
      const olderApp = open(FIRST_STEP);
      assertEqual(valueOf(await olderApp.read(FINISH_V1, "older")), older, "The older fact");
      assertFails(await olderApp.read(FINISH_V1, "damaged"), "RECORD_DAMAGED");
      assertFails(await today.read(FINISH_V2, "newer"), "RECORD_NEWER");
    },
  ),
  storageCheck(
    "rejects changing or removing a fact, and still has it",
    async ({ open, restore }) => {
      await restore({ kitFinish: [{ id: "f", version: 1, bookId: "b" }] });
      const storage = open(FIRST_STEP);
      // because the types already refuse this, and a body has to refuse it as well when a cast hides the mistake
      const inDisguise = FINISH_V1 as unknown as RecordKind<{ readonly bookId: string }>;
      const changed = storage.change(inDisguise, "f", () => ({ bookId: "other" }));
      await assertRejects(changed, "Changing a fact");
      await assertRejects(storage.remove(inDisguise, "f"), "Removing a fact");
      assertEqual(valueOf(await storage.read(FINISH_V1, "f"))?.bookId, "b", "The fact");
    },
  ),
];
