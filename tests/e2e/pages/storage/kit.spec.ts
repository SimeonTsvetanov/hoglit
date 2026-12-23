// The IndexedDB body keeps every promise of the storage kit in a real browser. Playwright gives each test a browser
// context of its own, so each promise begins with an empty database.
import { STORAGE_KIT } from "@app/platform/storage/kit";
import { expect, test } from "../../support/test.ts";

test.beforeEach(({ page }) => page.goto("/storage/"));

test.describe("the IndexedDB body", () => {
  for (const { promise } of STORAGE_KIT) {
    test(promise, ({ page }) =>
      page.evaluate((name) => window.storagePage.runPromise(name, "real"), promise),
    );
  }
});

// Without this test a runner that never ran a promise would look the same as a body that keeps them all.
test("a broken body fails the kit in the browser too", async ({ page }) => {
  const run = page.evaluate(() =>
    window.storagePage.runPromise(
      "counts all of 100 changes made by two open bodies at once",
      "broken",
    ),
  );
  await expect(run).rejects.toThrow("The count should be 100, but is");
});
