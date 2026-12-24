// What a body promises about mistakes in our own code: the call rejects, loudly, and nothing is stored.
import { defineFact, defineRecord, type FactKind } from "@app/core/contracts";
import { assertEqual, assertRejects, valueOf } from "@app/core/contracts/kit";
import * as z from "zod/mini";
import type { StorageBody } from "../eraser-port.ts";
import type { AnyKind } from "../kind-rules.ts";
import { type StorageCheck, storageCheck } from "./bench.ts";
import { ALL_STEPS, FINISH_V1, FIRST_STEP, PLACE_COUNT, PLACE_V1 } from "./fixtures.ts";

const bookOnly = { bookId: z.string() };
const FIELDS = { bookId: "b" };
const NO_RECORDS = { records: [], unread: [] };

/** Makes every call that takes this kind, one after the other. Each has to reject. */
async function assertAllReject(
  storage: StorageBody,
  kind: AnyKind<typeof FIELDS>,
  bug: string,
): Promise<void> {
  await assertRejects(storage.read(kind, "a"), `Reading ${bug}`);
  await assertRejects(storage.list(kind), `Listing ${bug}`);
  const looking = storage.erase(({ list }) => {
    list(kind);
    return { gone: [] };
  });
  await assertRejects(looking, `Looking at ${bug} before deleting`);
  await assertRejects(
    storage.erase(() => ({ gone: [{ kind, ids: ["a"] }] })),
    `Deleting ${bug}`,
  );
  if (kind.keeps === "all") {
    await assertRejects(storage.add(kind, "a", FIELDS), `Adding ${bug}`);
    const turned = storage.turnInto(PLACE_COUNT, "a", { factKind: kind, facts: [] });
    await assertRejects(turned, `Turning a record into ${bug}`);
    return;
  }
  const changed = storage.change(kind, "a", () => FIELDS);
  await assertRejects(changed, `Changing ${bug}`);
  await assertRejects(storage.remove(kind, "a"), `Removing ${bug}`);
  const turned = storage.turnInto(kind, "a", { factKind: FINISH_V1, facts: [] });
  await assertRejects(turned, `Turning ${bug}`);
  await assertRejects(
    storage.erase(() => ({ gone: [], stays: { kind, id: "a", fields: FIELDS } })),
    `Leaving ${bug} after deleting`,
  );
  await assertRejects(storage.claim(kind, "a"), `Claiming ${bug}`);
}

/** Kinds that disagree with their steps, and calls that would store something wrong. */
export const BUG_CHECKS: readonly StorageCheck[] = [
  storageCheck("rejects a kind that no storage step creates", async ({ open }) => {
    const storage = open(FIRST_STEP);
    const description = { name: "kitNobody", version: 1, fields: bookOnly };
    await assertAllReject(storage, defineRecord(description), "a record without a step");
    await assertAllReject(storage, defineFact(description), "a fact without a step");
  }),
  storageCheck("rejects a kind whose version is not that of its last step", async ({ open }) => {
    const older = defineRecord({ name: "kitPlace", version: 1, fields: bookOnly });
    await assertAllReject(open(ALL_STEPS), older, "a record of an old version");
    await assertAllReject(open(ALL_STEPS), FINISH_V1, "a fact of an old version");
    const newerRecord = defineRecord({ name: "kitPlace", version: 2, fields: bookOnly });
    const newerFact = defineFact({ name: "kitFinish", version: 2, fields: bookOnly });
    await assertAllReject(open(FIRST_STEP), newerRecord, "a record without its new step");
    await assertAllReject(open(FIRST_STEP), newerFact, "a fact without its new step");
  }),
  storageCheck("rejects a kind that keeps something else than its step says", async ({ open }) => {
    const storage = open(FIRST_STEP);
    const factAsRecord = defineRecord({ name: "kitFinish", version: 1, fields: bookOnly });
    const recordAsFact = defineFact({ name: "kitPlace", version: 1, fields: bookOnly });
    await assertAllReject(storage, factAsRecord, "a fact described as a record");
    await assertAllReject(storage, recordAsFact, "a record described as a fact");
  }),
  storageCheck("rejects a kind of record in `add`", async ({ open }) => {
    const storage = open(FIRST_STEP);
    // because the types already refuse this, and a body has to refuse it as well when a cast hides the mistake
    const inDisguise = PLACE_COUNT as unknown as FactKind<{ readonly count: number }>;
    await assertRejects(storage.add(inDisguise, "a", { count: 1 }), "Adding a record");
    assertEqual(valueOf(await storage.read(PLACE_COUNT, "a")), undefined, "The record");
  }),
  storageCheck(
    "rejects fields that fail the check, before or after they are JSON, and stores nothing",
    async ({ open }) => {
      const storage = open(FIRST_STEP);
      // `NaN` does not pass the check; JSON makes it `null`, and that does.
      const notANumber = storage.change(PLACE_V1, "a", () => ({ chapter: 1, percent: Number.NaN }));
      await assertRejects(notANumber, "A percentage that is not a number");
      // The gap passes the check as it is; JSON makes it `null`, and that does not pass.
      const withGap = storage.change(PLACE_V1, "a", () => ({ chapter: 1, words: [undefined] }));
      await assertRejects(withGap, "A list with a gap");
      assertEqual(valueOf(await storage.list(PLACE_V1)), NO_RECORDS, "The list of places");
      // because the types already refuse this, and a wrong fact that a cast lets in could never be corrected
      const wrongFact = { bookId: 7 } as unknown as { readonly bookId: string };
      await assertRejects(storage.add(FINISH_V1, "f", wrongFact), "A fact with a wrong field");
      assertEqual(valueOf(await storage.list(FINISH_V1)), NO_RECORDS, "The list of facts");
      // because the first fact stays either way, and a quiet answer would hide the mistake of the caller
      valueOf(await storage.add(FINISH_V1, "f", FIELDS));
      await assertRejects(storage.add(FINISH_V1, "f", wrongFact), "A wrong fact under a used id");
    },
  ),
  storageCheck(
    "rejects a field that neither the kind nor the stored record knows",
    async ({ open, restore }) => {
      const stored = { id: "a", version: 1, chapter: 3 };
      await restore({ kitPlace: [stored] });
      const storage = open(FIRST_STEP);
      const misspelt = { chapter: 4, notes: "x" };
      await assertRejects(
        storage.change(PLACE_V1, "a", () => misspelt),
        "A misspelt field",
      );
      assertEqual(valueOf(await storage.read(PLACE_V1, "a")), stored, "The place");
      const misspeltFact = { bookId: "b", modes: "reading" };
      await assertRejects(storage.add(FINISH_V1, "f", misspeltFact), "A misspelt field of a fact");
      assertEqual(valueOf(await storage.read(FINISH_V1, "f")), undefined, "The fact");
    },
  ),
  storageCheck("rejects a `next` that returns a promise", async ({ open }) => {
    const storage = open(FIRST_STEP);
    // because a cast can hide the promise. This kind accepts an object without fields, which a promise looks like.
    const slow = (() => Promise.resolve({ count: 1 })) as unknown as () => { count: number };
    await assertRejects(storage.change(PLACE_COUNT, "a", slow), "A `next` that waits");
    assertEqual(valueOf(await storage.read(PLACE_COUNT, "a")), undefined, "The count");
  }),
  storageCheck(
    "rejects with the very error that `next` throws, and stores nothing",
    async ({ open }) => {
      const storage = open(FIRST_STEP);
      const bug = new Error("A bug in `next`");
      const changed = storage.change(PLACE_V1, "a", () => {
        throw bug;
      });
      const thrown = await assertRejects(changed, "A `next` that throws");
      assertEqual(thrown === bug, true, "Whether it is the same error");
      assertEqual(valueOf(await storage.read(PLACE_V1, "a")), undefined, "The place");
    },
  ),
];
