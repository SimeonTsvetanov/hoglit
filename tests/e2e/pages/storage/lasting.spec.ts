// What the storage kit does not try: loading the page again, a second tab, how the records lie in the browser, and the
// body as the app creates it.
import { openWithProfile } from "../../support/profile.ts";
import { expect, test } from "../../support/test.ts";

test("what was saved is still there after the page is loaded again", async ({ page }) => {
  await page.goto("/storage/");
  expect(await page.evaluate(() => window.storagePage.readPlace())).toBe("nothing");
  expect(await page.evaluate(() => window.storagePage.savePlace(3))).toBe("saved");
  await page.reload();
  expect(await page.evaluate(() => window.storagePage.readPlace())).toBe(3);
});

test("what was saved is still there after the browser is closed and opened again", async ({
  playwright,
  browserName,
  launchOptions,
  baseURL,
}, testInfo) => {
  const openBrowser = () =>
    openWithProfile(
      { playwright, browserName, launchOptions, baseURL },
      testInfo.outputPath("profile"),
    );
  const today = await openBrowser();
  const page = await today.newPage();
  await page.goto("/storage/");
  // More than one try, because once WebKit took longer than the time limit of an opening to make the database of a new
  // profile (GitHub, 2026-12-24). A later call then uses it after all; when it never comes, this still fails.
  const save = () => page.evaluate(() => window.storagePage.savePlace(3));
  await expect.poll(save, { timeout: 20_000 }).toBe("saved");
  await today.close();
  const tomorrow = await openBrowser();
  const samePage = await tomorrow.newPage();
  await samePage.goto("/storage/");
  expect(await samePage.evaluate(() => window.storagePage.readPlace())).toBe(3);
  await tomorrow.close();
});

test("two tabs count 100 changes each and lose none", async ({ context }) => {
  const tabs = await Promise.all([context.newPage(), context.newPage()]);
  await Promise.all(tabs.map((tab) => tab.goto("/storage/")));
  const written = await Promise.all(
    tabs.map((tab) => tab.evaluate(() => window.storagePage.countUp(100))),
  );
  const everyNumberOnce = Array.from({ length: 200 }, (_, index) => index + 1);
  expect(written.flat().toSorted((a, b) => a - b)).toEqual(everyNumberOnce);
});

test("the body reads with the steps of the app when none are handed over", async ({ page }) => {
  await page.goto("/storage/");
  const list = await page.evaluate(() => window.storagePage.listAppKind());
  expect(list).toEqual({ ok: true, value: { records: [], unread: [] } });
});

test("a record lies in the database of the internal id, as an object under its full key", async ({
  page,
}) => {
  await page.goto("/storage/");
  await page.evaluate(() => window.storagePage.savePlace(3));
  const kept = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const opening = indexedDB.open("pagenest");
        opening.onsuccess = () => {
          const records = opening.result.transaction("records").objectStore("records");
          const reading = records.get("pagenest:kitPlace:a");
          reading.onsuccess = () => {
            resolve(reading.result);
          };
        };
      }),
  );
  expect(kept).toEqual({ id: "a", version: 1, chapter: 3, note: "" });
});
