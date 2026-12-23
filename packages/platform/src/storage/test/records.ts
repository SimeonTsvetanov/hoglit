// What a body promises about records of which the latest state is kept.
import { assertEqual, valueOf } from "@app/core/contracts/kit";
import { type StorageCheck, storageCheck } from "./bench.ts";
import { FINISH_V1, FIRST_STEP, PLACE_COUNT, PLACE_V1 } from "./fixtures.ts";

/** Writing, reading, listing and removing records, also from two open bodies. */
export const RECORD_CHECKS: readonly StorageCheck[] = [
  storageCheck("reads back what was written, with its id and version", async ({ open }) => {
    const storage = open(FIRST_STEP);
    valueOf(await storage.change(PLACE_V1, "a", () => ({ chapter: 3, note: "x" })));
    const place = valueOf(await storage.read(PLACE_V1, "a"));
    assertEqual(place, { id: "a", version: 1, chapter: 3, note: "x" }, "The place");
  }),
  storageCheck("finds nothing where nothing was written", async ({ open }) => {
    const storage = open(FIRST_STEP);
    assertEqual(valueOf(await storage.read(PLACE_V1, "a")), undefined, "The missing place");
    const list = valueOf(await storage.list(FINISH_V1));
    assertEqual(list, { records: [], unread: [] }, "The empty list");
  }),
  storageCheck(
    "shows `next` the stored record, and keeps only the fields it returns",
    async ({ open, restore }) => {
      await restore({ kitPlace: [{ id: "a", version: 1, chapter: 3, note: "x" }] });
      const storage = open(FIRST_STEP);
      const seen: unknown[] = [];
      for (const id of ["a", "new"]) {
        const written = await storage.change(PLACE_V1, id, (before) => {
          seen.push(before?.chapter ?? "nothing");
          return { chapter: 4 };
        });
        valueOf(written);
      }
      assertEqual(seen, [3, "nothing"], "What `next` saw");
      const place = valueOf(await storage.read(PLACE_V1, "a"));
      assertEqual(place, { id: "a", version: 1, chapter: 4 }, "The place");
    },
  ),
  storageCheck(
    "lists and reads every record of a kind, whatever its id, and none of another kind",
    async ({ open, restore }) => {
      // The last one lies behind every bound that a list by key prefix could be given by adding a character.
      const ids = ["a", "A", "b:c", "a/b", "глава", "📖", "\uFFFF\uFFFF"].toSorted();
      await restore({
        kitPlace: ids.map((id) => ({ id, version: 1, chapter: 1 })),
        kitPlaceCount: [{ id: "a", version: 1, count: 1 }],
      });
      const storage = open(FIRST_STEP);
      const places = valueOf(await storage.list(PLACE_V1));
      const counts = valueOf(await storage.list(PLACE_COUNT));
      assertEqual(places.records.map(({ id }) => id).toSorted(), ids, "The ids of the places");
      assertEqual(places.unread, [], "The unread places");
      assertEqual(counts.records, [{ id: "a", version: 1, count: 1 }], "The counts");
      for (const id of ids) {
        assertEqual(valueOf(await storage.read(PLACE_V1, id))?.id, id, "The id of the place");
      }
    },
  ),
  storageCheck(
    "lists every record under its own id while another open body removes one",
    async ({ open, restore }) => {
      // The one that is removed lies first, so without it every other one moves up in the list.
      const places = ["a", "b", "c"].map((id) => ({ id, version: 1, chapter: 1 }));
      await restore({ kitPlace: places });
      const [reader, writer] = [open(FIRST_STEP), open(FIRST_STEP)];
      for (let round = 0; round < 10; round += 1) {
        const [listed, removed] = await Promise.all([
          reader.list(PLACE_V1),
          writer.remove(PLACE_V1, "a"),
        ]);
        assertEqual(valueOf(listed).unread, [], "The unread places");
        valueOf(removed);
        valueOf(await writer.change(PLACE_V1, "a", () => ({ chapter: 1 })));
      }
    },
  ),
  storageCheck(
    "removes one record and no other, and does not mind when it is not there",
    async ({ open, restore }) => {
      await restore({
        kitPlace: [
          { id: "a", version: 1, chapter: 1 },
          { id: "ab", version: 1, chapter: 2 },
        ],
        kitPlaceCount: [{ id: "a", version: 1, count: 1 }],
      });
      const storage = open(FIRST_STEP);
      valueOf(await storage.remove(PLACE_V1, "a"));
      valueOf(await storage.remove(PLACE_V1, "a"));
      assertEqual(valueOf(await storage.read(PLACE_V1, "a")), undefined, "The removed place");
      assertEqual(valueOf(await storage.read(PLACE_V1, "ab"))?.chapter, 2, "The other place");
      assertEqual(valueOf(await storage.read(PLACE_COUNT, "a"))?.count, 1, "The other kind");
    },
  ),
  storageCheck("still has everything when it is opened again", async ({ open }) => {
    const beforeRestart = open(FIRST_STEP);
    valueOf(await beforeRestart.change(PLACE_V1, "a", () => ({ chapter: 3 })));
    valueOf(await beforeRestart.add(FINISH_V1, "f", { bookId: "b" }));
    const afterRestart = open(FIRST_STEP);
    assertEqual(valueOf(await afterRestart.read(PLACE_V1, "a"))?.chapter, 3, "The place");
    assertEqual(valueOf(await afterRestart.read(FINISH_V1, "f"))?.bookId, "b", "The fact");
  }),
  storageCheck("counts all of 100 changes made by two open bodies at once", async ({ open }) => {
    const tabs = [open(FIRST_STEP), open(FIRST_STEP)];
    const changes = Array.from({ length: 50 }, () =>
      tabs.map((tab) =>
        tab.change(PLACE_COUNT, "a", (before) => ({ count: (before?.count ?? 0) + 1 })),
      ),
    );
    for (const written of await Promise.all(changes.flat())) valueOf(written);
    const stored = valueOf(await open(FIRST_STEP).read(PLACE_COUNT, "a"));
    assertEqual(stored?.count, 100, "The count");
  }),
  storageCheck(
    "hands out and keeps copies, so a later change to an object changes nothing stored",
    async ({ open }) => {
      const storage = open(FIRST_STEP);
      const near = { before: "the sea" };
      valueOf(await storage.change(PLACE_V1, "a", () => ({ chapter: 1, near })));
      near.before = "changed after writing";
      const read = valueOf(await storage.read(PLACE_V1, "a"));
      assertEqual(read?.near, { before: "the sea" }, "The place after its source changed");
      if (read?.near) read.near.before = "changed after reading";
      const [listed] = valueOf(await storage.list(PLACE_V1)).records;
      assertEqual(listed?.near, { before: "the sea" }, "The place after a read copy changed");
      if (listed?.near) listed.near.before = "changed after listing";
      const again = valueOf(await storage.read(PLACE_V1, "a"));
      assertEqual(again?.near, { before: "the sea" }, "The place after a listed copy changed");
    },
  ),
];
