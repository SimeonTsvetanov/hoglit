// What a body promises about a record that becomes something else: all of it in one step, or nothing.
import type { Result } from "@app/core/contracts";
import { assertEqual, assertFails, assertRejects, valueOf } from "@app/core/contracts/kit";
import type { StoragePort } from "../port.ts";
import { type StorageCheck, storageCheck } from "./bench.ts";
import { ALL_STEPS, FINISH_V1, FINISH_V2, FIRST_STEP, PLACE_V1, PLACE_V3 } from "./fixtures.ts";

const PLACE = { id: "a", version: 1, chapter: 3 };

/** Turns the place "a" into the fact that a book was finished, under the id of the fact. */
function finish(storage: StoragePort, factId: string): Promise<Result<"done" | "gone">> {
  const facts = [{ id: factId, fields: { bookId: factId } }];
  return storage.turnInto(PLACE_V1, "a", { factKind: FINISH_V1, facts });
}

/** Fails unless the storage holds exactly these facts. */
async function assertFacts(storage: StoragePort, ids: readonly string[]): Promise<void> {
  const { records } = valueOf(await storage.list(FINISH_V1));
  assertEqual(records.map(({ id }) => id).toSorted(), ids, "The ids of the facts");
}

/** Turning a record into its next form, into facts, and into both. */
export const TURN_CHECKS: readonly StorageCheck[] = [
  storageCheck(
    "turns a record into its next form, and into facts and the record after it",
    async ({ open, restore }) => {
      await restore({ kitPlace: [PLACE] });
      const storage = open(FIRST_STEP);
      const next = { id: "a", fields: { chapter: 4 } };
      const saved = await storage.turnInto(PLACE_V1, "a", {
        factKind: FINISH_V1,
        facts: [],
        record: next,
      });
      assertEqual(valueOf(saved), "done", "The answer for the next form");
      assertEqual(valueOf(await storage.read(PLACE_V1, "a"))?.chapter, 4, "The next form");
      const replaced = await storage.turnInto(PLACE_V1, "a", {
        factKind: FINISH_V1,
        facts: ["f1", "f2"].map((id) => ({ id, fields: { bookId: "b" } })),
        record: { id: "after", fields: { chapter: 5 } },
      });
      assertEqual(valueOf(replaced), "done", "The answer for the facts and the record after it");
      await assertFacts(storage, ["f1", "f2"]);
      const { records } = valueOf(await storage.list(PLACE_V1));
      assertEqual(records, [{ id: "after", version: 1, chapter: 5 }], "The places");
    },
  ),
  storageCheck("writes nothing when the record to turn is gone", async ({ open }) => {
    const storage = open(FIRST_STEP);
    const turned = await storage.turnInto(PLACE_V1, "a", {
      factKind: FINISH_V1,
      facts: [{ id: "f", fields: { bookId: "b" } }],
      record: { id: "a", fields: { chapter: 4 } },
    });
    assertEqual(valueOf(turned), "gone", "The answer");
    await assertFacts(storage, []);
    assertEqual(valueOf(await storage.read(PLACE_V1, "a")), undefined, "The place");
  }),
  storageCheck(
    "lets only one of two open bodies turn a record when both do it at once",
    async ({ open, restore }) => {
      await restore({ kitPlace: [PLACE] });
      const turned = await Promise.all(["f1", "f2"].map((id) => finish(open(FIRST_STEP), id)));
      assertEqual(
        turned.map((one) => valueOf(one)).toSorted(),
        ["done", "gone"],
        "The two answers",
      );
      const { records } = valueOf(await open(FIRST_STEP).list(FINISH_V1));
      assertEqual(records.length, 1, "The number of facts");
    },
  ),
  storageCheck("keeps the first fact when a record turns into one with its id", async (bench) => {
    const first = { id: "f", version: 1, bookId: "first" };
    await bench.restore({ kitPlace: [PLACE], kitFinish: [first] });
    const storage = bench.open(FIRST_STEP);
    const facts = [
      { id: "f", fields: { bookId: "later" } },
      { id: "twice", fields: { bookId: "first" } },
      { id: "twice", fields: { bookId: "later" } },
    ];
    const turned = await storage.turnInto(PLACE_V1, "a", { factKind: FINISH_V1, facts });
    assertEqual(valueOf(turned), "done", "The answer");
    assertEqual(valueOf(await storage.read(FINISH_V1, "f")), first, "The fact that was there");
    const twice = valueOf(await storage.read(FINISH_V1, "twice"));
    assertEqual(twice?.bookId, "first", "The fact that is given twice");
    assertEqual(valueOf(await storage.read(PLACE_V1, "a")), undefined, "The place");
  }),
  storageCheck(
    "hands the fields it does not know on to what has the id of the record, and nothing else",
    async ({ open, restore }) => {
      await restore({ kitPlace: [{ ...PLACE, mood: "calm" }] });
      const storage = open(FIRST_STEP);
      const record = { id: "after", fields: { chapter: 4 } };
      const facts = ["a", "f"].map((id) => ({ id, fields: { bookId: "b" } }));
      valueOf(await storage.turnInto(PLACE_V1, "a", { factKind: FINISH_V1, facts, record }));
      const heir = { id: "a", version: 1, bookId: "b", mood: "calm" };
      assertEqual(valueOf(await storage.read(FINISH_V1, "a")), heir, "The fact with its id");
      const other = { id: "f", version: 1, bookId: "b" };
      assertEqual(valueOf(await storage.read(FINISH_V1, "f")), other, "The other fact");
      const after = { id: "after", version: 1, chapter: 4 };
      assertEqual(valueOf(await storage.read(PLACE_V1, "after")), after, "The record after it");
    },
  ),
  storageCheck("turns no record that it cannot read", async ({ open, restore }) => {
    const damaged = { id: "damaged", version: 1, chapter: "three" };
    await restore({ kitPlace: [damaged, { id: "newer", version: 9 }] });
    const storage = open(FIRST_STEP);
    for (const [id, code] of [
      ["damaged", "RECORD_DAMAGED"],
      ["newer", "RECORD_NEWER"],
    ] as const) {
      const facts = [{ id, fields: { bookId: "b" } }];
      const turned = await storage.turnInto(PLACE_V1, id, { factKind: FINISH_V1, facts });
      assertFails(turned, code);
      assertFails(await storage.read(PLACE_V1, id), code);
    }
    await assertFacts(storage, []);
  }),
  storageCheck("turns an older record into the forms of today", async ({ open, restore }) => {
    await restore({ kitPlace: [PLACE] });
    const storage = open(ALL_STEPS);
    const record = { id: "a", fields: { part: 4, title: "The sea" } };
    valueOf(await storage.turnInto(PLACE_V3, "a", { factKind: FINISH_V2, facts: [], record }));
    const place = valueOf(await storage.read(PLACE_V3, "a"));
    assertEqual(place, { id: "a", version: 3, part: 4, title: "The sea" }, "The place");
  }),
  storageCheck(
    "rejects a successor with a wrong field, and leaves the record",
    async ({ open, restore }) => {
      await restore({ kitPlace: [PLACE] });
      const storage = open(FIRST_STEP);
      const good = { id: "good", fields: { bookId: "b" } };
      const misspelt = { id: "f", fields: { bookId: "b", modes: "reading" } };
      const wrongFact = storage.turnInto(PLACE_V1, "a", {
        factKind: FINISH_V1,
        facts: [good, misspelt],
      });
      await assertRejects(wrongFact, "A fact with a misspelt field");
      const wrongRecord = storage.turnInto(PLACE_V1, "a", {
        factKind: FINISH_V1,
        facts: [good],
        record: { id: "a", fields: { chapter: Number.NaN } },
      });
      await assertRejects(wrongRecord, "A record with a wrong field");
      await assertFacts(storage, []);
      assertEqual(valueOf(await storage.read(PLACE_V1, "a")), PLACE, "The place");
    },
  ),
];
