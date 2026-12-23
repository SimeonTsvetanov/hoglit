// The bench of the IndexedDB body. It works only inside a page of a real browser: tests/e2e/pages/storage opens one.
import { INTERNAL_ID } from "@app/core/contracts";
import { createIndexedDbDevice } from "../indexed-db-device.ts";
import { answerOf, createConnection, RECORDS } from "../indexed-db-connection.ts";
import { createIndexedDbStorage } from "../indexed-db.ts";
import { keyOf } from "../keys.ts";
import { deviceError, type StorageBench } from "./bench.ts";

/**
 * Creates the bench over the browser's own database, which has to be empty: every promise needs a new browser context.
 *
 * @param open - The body on the bench: the IndexedDB body, or a deliberately broken one that shows what the kit finds.
 */
export function createIndexedDbBench(
  open: StorageBench["open"] = (steps) => createIndexedDbStorage({ steps }),
): StorageBench {
  return {
    open,
    restore: async (copy) => {
      const device = createIndexedDbDevice(INTERNAL_ID);
      for (const [kindName, records] of Object.entries(copy)) {
        for (const record of records) {
          await device.replace(keyOf(kindName, record.id), () => record);
        }
      }
    },
    // For the rest of this page. A disk that is really full is tried in tests/e2e/pages/storage/refusals.spec.ts.
    refuseWrites: (reason) => {
      IDBObjectStore.prototype.put = () => {
        throw deviceError(reason);
      };
    },
    names: async () => {
      const databases = await indexedDB.databases();
      const transaction = await createConnection(INTERNAL_ID).begin("readonly");
      const keys = await answerOf(transaction.objectStore(RECORDS).getAllKeys());
      const settings = Object.keys(localStorage);
      return [...databases.map(({ name }) => String(name)), ...keys.map(String), ...settings];
    },
  };
}
