// The private folder keeps every promise of the kit for files in a real browser. Each test has a browser context of its
// own, so each promise begins with an empty folder.
import { STORED_FILES_KIT } from "@app/platform/storage/kit";
import { test } from "../../support/profile.ts";
import { expect } from "../../support/test.ts";

test.beforeEach(({ page }) => page.goto("/storage/"));

test.describe("the private folder", () => {
  for (const { promise } of STORED_FILES_KIT) {
    test(promise, ({ page }) =>
      page.evaluate((name) => window.storedFilesPage.runPromise(name, "real"), promise),
    );
  }
});

// Without this test a runner that never ran a promise would look the same as a body that keeps them all.
test("a broken private folder fails the kit in the browser too", async ({ page }) => {
  const run = page.evaluate(() =>
    window.storedFilesPage.runPromise(
      "removes a file, frees its space and touches no other",
      "broken",
    ),
  );
  await expect(run).rejects.toThrow("The removed file should be nothing");
});
