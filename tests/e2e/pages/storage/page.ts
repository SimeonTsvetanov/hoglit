// The page of the storage tests: an app that is nothing but the IndexedDB body. It draws nothing; the specs beside it
// call the functions below inside the browser, through `window.storagePage`.
import { type ErrorCode, INTERNAL_ID, type Result } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import type { RecordList } from "@app/platform/storage";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import { STORAGE_KIT, type StorageBench } from "@app/platform/storage/kit";
import { createStorage } from "../../../../packages/platform/src/storage/create-storage.ts";
import { createIndexedDbDevice } from "../../../../packages/platform/src/storage/indexed-db-device.ts";
import { APP_KIND } from "../../../../packages/platform/src/storage/test/app-kind.ts";
import { waitingReplace } from "../../../../packages/platform/src/storage/test/broken/waiting-replace.ts";
import {
  FINISH_V1,
  FIRST_STEP,
  PLACE_COUNT,
  PLACE_V1,
} from "../../../../packages/platform/src/storage/test/fixtures.ts";
import { createIndexedDbBench } from "../../../../packages/platform/src/storage/test/indexed-db-bench.ts";

/** The one body of this page, open as long as the page is. */
const storage = createIndexedDbStorage({ steps: FIRST_STEP });

/** Opens a body that loses changes: it waits between reading and writing. */
const openBrokenBody: StorageBench["open"] = (steps) => {
  const device = createIndexedDbDevice(INTERNAL_ID);
  return createStorage({ ...device, replace: waitingReplace(device) }, steps);
};

/** Runs one promise of the storage kit, and rejects when the body breaks it. The database has to be empty. */
async function runPromise(promise: string, body: "real" | "broken"): Promise<void> {
  const check = STORAGE_KIT.find((candidate) => candidate.promise === promise);
  if (check === undefined) {
    throw new Error(`The kit has no promise "${promise}". Copy its sentence from STORAGE_KIT.`);
  }
  await check.run(createIndexedDbBench(body === "broken" ? openBrokenBody : undefined));
}

/** Saves the one place that the tests use. Returns the code when the reader would be told of a failure. */
async function savePlace(chapter: number, note = ""): Promise<"saved" | ErrorCode> {
  const written = await storage.change(PLACE_V1, "a", () => ({ chapter, note }));
  return written.ok ? "saved" : written.error.code;
}

/** Reads the chapter that {@link savePlace} saved. */
async function readPlace(): Promise<number | "nothing" | ErrorCode> {
  const found = await storage.read(PLACE_V1, "a");
  return found.ok ? (found.value?.chapter ?? "nothing") : found.error.code;
}

/** Removes the place that {@link savePlace} saved. Returns the code when the reader would be told of a failure. */
async function removePlace(): Promise<"removed" | ErrorCode> {
  const removed = await storage.remove(PLACE_V1, "a");
  return removed.ok ? "removed" : removed.error.code;
}

/** Turns the place that {@link savePlace} saved into a fact. Returns the code when the reader would be told of a failure. */
async function finishPlace(): Promise<"done" | "gone" | ErrorCode> {
  const facts = [{ id: "a", fields: { bookId: "b" } }];
  const turned = await storage.turnInto(PLACE_V1, "a", { factKind: FINISH_V1, facts });
  return turned.ok ? turned.value : turned.error.code;
}

/** Counts the facts that {@link finishPlace} has added. */
async function countFacts(): Promise<number> {
  return valueOf(await storage.list(FINISH_V1)).records.length;
}

/** Takes the place for this tab, for as long as the tab is open. Returns whether it got it. */
async function claimPlace(): Promise<boolean | ErrorCode> {
  const claimed = await storage.claim(PLACE_V1, "a");
  return claimed.ok ? claimed.value !== undefined : claimed.error.code;
}

/** Lists a kind of the app from the body as the app creates it, with nothing handed over. */
function listAppKind(): Promise<Result<RecordList<unknown>>> {
  return createIndexedDbStorage().list(APP_KIND);
}

/** Adds one to a stored number, again and again, each time after the last. Returns every number it wrote. */
async function countUp(times: number): Promise<readonly number[]> {
  const written: number[] = [];
  for (let turn = 0; turn < times; turn += 1) {
    const changed = await storage.change(PLACE_COUNT, "a", (before) => {
      const count = (before?.count ?? 0) + 1;
      written.push(count);
      return { count };
    });
    valueOf(changed);
  }
  return written;
}

const storagePage = {
  runPromise,
  savePlace,
  readPlace,
  removePlace,
  finishPlace,
  countFacts,
  claimPlace,
  listAppKind,
  countUp,
};

declare global {
  interface Window {
    /** What a spec may call inside the browser. */
    storagePage: typeof storagePage;
  }
}

window.storagePage = storagePage;
