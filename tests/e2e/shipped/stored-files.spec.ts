// The files of books in the app as it ships: the worker that writes them is among the files for use without a connection,
// and the security policy lets it start. What it does in detail is tried in ../pages/storage.
import { answersOn, pick, sample } from "../support/given-files.ts";
import { PREPARED_BOOK } from "../support/go-to-screen.ts";
import { passFirstRunByHand, shelfOf } from "../support/open-book.ts";
import { expect, test } from "../support/test.ts";
import { waitUntilKept } from "./versions.ts";

test("the app keeps a book without a connection, also when it never kept one before", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await passFirstRunByHand(page);
  await waitUntilKept(page);
  await context.setOffline(true);
  await page.reload();
  await pick(page, [sample(PREPARED_BOOK)]);
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(1);
  await page.reload();
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(1);
});

test.describe("a browser that cannot keep a file", () => {
  test.use({ serviceWorkers: "block" }); // or it answers with the worker as we ship it

  for (const [what, breakIt] of [
    [
      "has no private folder",
      'StorageManager.prototype.getDirectory = () => Promise.reject(new DOMException("", "SecurityError"));',
    ],
    ["cannot write in it", "delete FileSystemFileHandle.prototype.createSyncAccessHandle;"],
  ] as const) {
    test(`says so before the book is on the shelf: it ${what}`, async ({ page }) => {
      await page.route("**/copy-worker-*.js", async (route) => {
        const response = await route.fetch();
        await route.fulfill({ response, body: `${breakIt}\n${await response.text()}` });
      });
      await page.goto("/#main.shelf");
      await pick(page, [sample(PREPARED_BOOK)]);
      const answer = answersOn(shelfOf(page));
      await expect(answer).toContainText("The app cannot save anything on this device.");
      await expect(answer).toContainText("use a normal window, not a private one");
      await expect(shelfOf(page).locator("[data-book]")).toHaveCount(0);
    });
  }
});
