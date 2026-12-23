// What a body promises about the device it stands on: how a refusal is told, and which names it uses there.
import { INTERNAL_ID } from "@app/core/contracts";
import { assertEqual, assertFails, valueOf } from "@app/core/contracts/kit";
import { type StorageCheck, storageCheck } from "./bench.ts";
import { FINISH_V1, FIRST_STEP, PLACE_V1 } from "./fixtures.ts";

function refusedWrite(reason: "STORAGE_FULL" | "STORAGE_BLOCKED"): StorageCheck {
  return storageCheck(
    `answers ${reason} when the device refuses a write, and has lost nothing`,
    async ({ open, restore, refuseWrites }) => {
      const stored = { id: "a", version: 1, chapter: 3 };
      await restore({ kitPlace: [stored] });
      const storage = open(FIRST_STEP);
      refuseWrites(reason);
      assertFails(await storage.change(PLACE_V1, "a", () => ({ chapter: 4 })), reason);
      assertFails(await storage.add(FINISH_V1, "f", { bookId: "b" }), reason);
      const facts = [{ id: "f", fields: { bookId: "b" } }];
      assertFails(await storage.turnInto(PLACE_V1, "a", { factKind: FINISH_V1, facts }), reason);
      assertEqual(valueOf(await storage.read(PLACE_V1, "a")), stored, "The place");
      assertEqual(valueOf(await storage.read(FINISH_V1, "f")), undefined, "The refused fact");
    },
  );
}

/** Refused writes and the names that others on the same device can see. */
export const DEVICE_CHECKS: readonly StorageCheck[] = [
  refusedWrite("STORAGE_FULL"),
  refusedWrite("STORAGE_BLOCKED"),
  storageCheck(
    "writes nothing at all when the device refuses the second of two records",
    async ({ open, restore, refuseWrites }) => {
      const stored = { id: "a", version: 1, chapter: 3 };
      await restore({ kitPlace: [stored] });
      const storage = open(FIRST_STEP);
      refuseWrites("STORAGE_FULL", 1);
      const turned = await storage.turnInto(PLACE_V1, "a", {
        factKind: FINISH_V1,
        facts: [{ id: "f", fields: { bookId: "b" } }],
        record: { id: "after", fields: { chapter: 4 } },
      });
      assertFails(turned, "STORAGE_FULL");
      assertEqual(valueOf(await storage.read(FINISH_V1, "f")), undefined, "The first write");
      assertEqual(valueOf(await storage.read(PLACE_V1, "a")), stored, "The place");
    },
  ),
  storageCheck(
    "begins every name it uses on the device with the internal id",
    async ({ open, names }) => {
      const storage = open(FIRST_STEP);
      valueOf(await storage.change(PLACE_V1, "a", () => ({ chapter: 1 })));
      valueOf(await storage.add(FINISH_V1, "f", { bookId: "b" }));
      valueOf(await storage.claim(PLACE_V1, "a"));
      const used = await names();
      assertEqual(used.length > 0, true, "Whether the bench found a name");
      const foreign = used.filter((name) => !name.startsWith(INTERNAL_ID));
      assertEqual(foreign, [], "The names without the internal id");
    },
  ),
];
