// What a body promises about records that leave the device and come back, as with a backup.
import type { StoredRecord } from "@app/core/contracts";
import { assertEqual, assertFails, assertRejects, valueOf } from "@app/core/contracts/kit";
import { incoming } from "../carrier-port.ts";
import type { StorageBody } from "../eraser-port.ts";
import type { SavedCopy } from "../step.ts";
import { type StorageCheck, storageCheck } from "./bench.ts";
import {
  ALL_STEPS,
  FINISH_V1,
  FINISH_V2,
  FIRST_STEP,
  PLACE_COUNT,
  PLACE_V1,
  PLACE_V3,
} from "./fixtures.ts";

const OLD_PLACE = { id: "a", version: 1, chapter: 3, mood: "calm" };
const DAMAGED = { id: "damaged", version: 1, chapter: "three" };
const NEWER = { id: "newer", version: 9, somewhere: true };
const FACT = { id: "f", version: 1, bookId: "b" };
/** Records of every sort, as a device can have them. */
const KEPT: SavedCopy = {
  kitPlace: [OLD_PLACE, DAMAGED, NEWER],
  kitPlaceCount: [{ id: "app", version: 1, count: 5 }],
  kitFinish: [FACT],
};

const inOrder = (records: readonly StoredRecord[] | undefined): readonly StoredRecord[] =>
  [...(records ?? [])].toSorted((one, other) => one.id.localeCompare(other.id));

/** Brings in places, each of which wins over the one that is there. */
const bringPlaces = (
  storage: StorageBody,
  records: readonly unknown[],
): ReturnType<StorageBody["bringIn"]> =>
  storage.bringIn([incoming({ kind: PLACE_V3, records, choose: (_, coming) => coming })]);

/** Copying out and bringing in. */
export const CARRY_CHECKS: readonly StorageCheck[] = [
  storageCheck(
    "copies the records of the chosen kinds as they are stored, whatever they are",
    async ({ open, restore }) => {
      await restore(KEPT);
      const copies = valueOf(await open(ALL_STEPS).copyOut([PLACE_V3, FINISH_V2]));
      assertEqual([...copies.keys()], ["kitPlace", "kitFinish"], "The kinds");
      assertEqual(inOrder(copies.get("kitPlace")), [OLD_PLACE, DAMAGED, NEWER], "The places");
      assertEqual(copies.get("kitFinish"), [FACT], "The facts");
    },
  ),
  storageCheck(
    "brings in what was copied out, and all of it is there again",
    async ({ open, restore }) => {
      await restore(KEPT);
      const storage = open(ALL_STEPS);
      const copies = valueOf(await storage.copyOut([PLACE_V3, PLACE_COUNT, FINISH_V2]));
      valueOf(
        await storage.erase(() => ({
          gone: [
            { kind: PLACE_V3, ids: ["a", "damaged", "newer"] },
            { kind: PLACE_COUNT, ids: ["app"] },
            { kind: FINISH_V2, ids: ["f"] },
          ],
        })),
      );
      const brought = await storage.bringIn([
        incoming({
          kind: PLACE_V3,
          records: copies.get("kitPlace") ?? [],
          choose: (_, coming) => coming,
        }),
        incoming({
          kind: PLACE_COUNT,
          records: copies.get("kitPlaceCount") ?? [],
          choose: (_, coming) => coming,
        }),
        incoming({
          kind: FINISH_V2,
          records: copies.get("kitFinish") ?? [],
          choose: (_, coming) => coming,
        }),
      ]);
      assertEqual(valueOf(brought).damaged, 1, "How many were damaged");
      const place = { id: "a", version: 3, part: 3, title: "Part 3", mood: "calm" };
      assertEqual(valueOf(await storage.read(PLACE_V3, "a")), place, "The place, in its new form");
      assertFails(await storage.read(PLACE_V3, "newer"), "RECORD_NEWER");
      assertEqual(valueOf(await storage.read(PLACE_COUNT, "app"))?.count, 5, "The count");
      // As with every fact, the form in which it was written stays.
      assertEqual(valueOf(await open(FIRST_STEP).read(FINISH_V1, "f")), FACT, "The fact");
    },
  ),
  storageCheck(
    "asks for each record that is there already, with everything that came in before it",
    async ({ open, restore }) => {
      await restore({ kitPlace: [OLD_PLACE], kitFinish: [FACT] });
      const storage = open(ALL_STEPS);
      const facts = [
        { id: "f", version: 1, bookId: "another" },
        { id: "g", version: 1, bookId: "b" },
      ];
      const seen: unknown[] = [];
      const brought = await storage.bringIn([
        incoming({ kind: FINISH_V2, records: facts, choose: (_, coming) => coming }),
        incoming({
          kind: PLACE_V3,
          records: [
            { id: "a", version: 3, part: 7, title: "Seven", from: "the backup" },
            { id: "b", version: 3, part: 8, title: "Eight" },
          ],
          choose: (here, coming, kept) => {
            seen.push([here?.part, coming.part, kept.list(FINISH_V2).records.length]);
            return here === undefined ? undefined : { part: coming.part, title: here.title };
          },
        }),
      ]);
      valueOf(brought);
      assertEqual(
        seen,
        [
          [3, 7, 2],
          [undefined, 8, 2],
        ],
        "What it was asked",
      );
      const place = {
        id: "a",
        version: 3,
        part: 7,
        title: "Part 3",
        mood: "calm",
        from: "the backup",
      };
      assertEqual(valueOf(await storage.read(PLACE_V3, "a")), place, "The place that was chosen");
      assertEqual(valueOf(await storage.read(PLACE_V3, "b")), undefined, "The place that was not");
      assertEqual(valueOf(await storage.read(FINISH_V2, "f"))?.bookId, "b", "The first fact stays");
    },
  ),
  storageCheck(
    "writes over a damaged record and never over a newer one",
    async ({ open, restore }) => {
      await restore({ kitPlace: [DAMAGED, NEWER] });
      const storage = open(ALL_STEPS);
      const places = ["damaged", "newer"].map((id) => ({ id, version: 3, part: 1, title: "One" }));
      valueOf(await bringPlaces(storage, places));
      assertEqual(valueOf(await storage.read(PLACE_V3, "damaged"))?.part, 1, "The damaged one");
      assertFails(await storage.read(PLACE_V3, "newer"), "RECORD_NEWER");
      // Neither does a newer one that comes in take the place of what this app can read.
      valueOf(await bringPlaces(storage, [{ id: "damaged", version: 9 }]));
      assertEqual(valueOf(await storage.read(PLACE_V3, "damaged"))?.part, 1, "The readable one");
    },
  ),
  storageCheck(
    "leaves out whatever is no record, and says how many there were",
    async ({ open }) => {
      const nonsense = [
        null,
        7,
        "a",
        [],
        {},
        { id: "", version: 1 },
        { id: "x" },
        { id: 7, version: 1 },
      ];
      const brought = await bringPlaces(open(ALL_STEPS), [...nonsense, { ...OLD_PLACE }]);
      assertEqual(valueOf(brought).damaged, nonsense.length, "How many were left out");
      const { records, unread } = valueOf(await open(ALL_STEPS).list(PLACE_V3));
      assertEqual([records.length, unread.length], [1, 0], "What is there");
    },
  ),
  storageCheck(
    "brings in nothing when the device refuses in the middle",
    async ({ open, refuseWrites }) => {
      const storage = open(ALL_STEPS);
      refuseWrites("STORAGE_FULL", 1);
      const places = ["a", "b", "c"].map((id) => ({ ...OLD_PLACE, id }));
      assertFails(await bringPlaces(storage, places), "STORAGE_FULL");
      assertEqual(valueOf(await storage.list(PLACE_V3)).records, [], "What is there");
    },
  ),
  storageCheck("rejects a mistake in what is chosen, and brings in nothing", async ({ open }) => {
    const storage = open(ALL_STEPS);
    const bringWrong = (choose: () => object): Promise<unknown> =>
      storage.bringIn([
        incoming({ kind: FINISH_V2, records: [FACT], choose: () => undefined }),
        incoming({ kind: PLACE_V3, records: [OLD_PLACE], choose }),
      ]);
    const thrown = bringWrong(() => {
      throw new Error("A bug in `choose`");
    });
    await assertRejects(thrown, "A bug in `choose`");
    await assertRejects(
      bringWrong(() => ({ prat: 1 })),
      "A misspelt field",
    );
    await assertRejects(storage.copyOut([PLACE_V1]), "A kind that is not as its steps say");
    assertEqual(valueOf(await storage.list(FINISH_V2)).records, [], "The facts");
  }),
];
