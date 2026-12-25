// The storage of a reader who had the app before it could open books. Its records are the saved copies of the storage steps
// that were released by then: they lie on real devices, so the app has to open them for ever.
import { INTERNAL_ID } from "@app/core/contracts";
import type { Page } from "@playwright/test";
import facts from "../../../packages/platform/src/storage/steps/005-facts.json" with { type: "json" };
import firstRun from "../../../packages/platform/src/storage/steps/003-first-run.json" with { type: "json" };
import language from "../../../packages/platform/src/storage/steps/002-language.json" with { type: "json" };
import personalSwitch from "../../../packages/platform/src/storage/steps/001-personal-switch.json" with { type: "json" };
import { pick, sample } from "../support/given-files.ts";
import { PREPARED_BOOK } from "../support/go-to-screen.ts";
import { shelfOf } from "../support/open-book.ts";
import { expect, test } from "../support/test.ts";

/** Every record that the app without books could have written, by its key. */
const OLD_RECORDS = Object.entries({
  ...personalSwitch,
  ...language,
  ...firstRun,
  ...facts,
}).flatMap(([kind, records]) =>
  records.map((record) => [`${INTERNAL_ID}:${kind}:${record.id}`, record] as const),
);

type RawRecords = readonly (readonly [key: string, record: unknown])[];

/** Writes records as they are, past the app, into the database that it has made. */
const putRaw = (page: Page, records: RawRecords): Promise<void> =>
  page.evaluate(
    async ([name, entries]) => {
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const opening = indexedDB.open(name);
        opening.onsuccess = () => {
          resolve(opening.result);
        };
        opening.onerror = () => {
          reject(new Error(`The database did not open: ${String(opening.error)}`));
        };
      });
      const writing = database.transaction("records", "readwrite");
      for (const [key, record] of entries) writing.objectStore("records").put(record, key);
      await new Promise<void>((resolve, reject) => {
        writing.oncomplete = () => {
          resolve();
        };
        writing.onabort = () => {
          reject(new Error(`The records were not written: ${String(writing.error)}`));
        };
      });
      database.close();
    },
    [INTERNAL_ID, records] as const,
  );

/** Reads the same records again, past the app. */
const readRaw = (page: Page, keys: readonly string[]): Promise<readonly unknown[]> =>
  page.evaluate(
    async ([name, asked]) => {
      const database = await new Promise<IDBDatabase>((resolve) => {
        const opening = indexedDB.open(name);
        opening.onsuccess = () => {
          resolve(opening.result);
        };
      });
      const records = database.transaction("records").objectStore("records");
      const found = await Promise.all(
        asked.map(
          (key) =>
            new Promise((resolve) => {
              const reading = records.get(key);
              reading.onsuccess = () => {
                resolve(reading.result);
              };
            }),
        ),
      );
      database.close();
      return found;
    },
    [INTERNAL_ID, keys] as const,
  );

test("the records from before the first book still open, and stay as they are", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /^Read and listen/ })).toBeVisible();
  await putRaw(page, OLD_RECORDS);
  await page.goto("about:blank"); // a reload would open the first run again, which this window has open
  await page.goto("/");
  // The language and the first run are read: the shelf is Bulgarian, and nothing lies over it.
  await expect(shelfOf(page).getByRole("heading", { level: 1 })).toHaveText("Начало");
  await expect(page.locator('[data-screen]:not([data-screen="companion.home"])')).toHaveCount(1);

  await pick(page, [sample(PREPARED_BOOK)]);
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(1);
  expect(
    await readRaw(
      page,
      OLD_RECORDS.map(([key]) => key),
    ),
  ).toEqual(OLD_RECORDS.map(([, record]) => record));
});
