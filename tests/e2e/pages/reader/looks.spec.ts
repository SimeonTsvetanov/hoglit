// A note about a failure over an open book, before the checks of the screen matrix, which itself sees only an open book
// without one.
import { LOOKS } from "../../../../app/src/shell/look/index.ts";
import { setTextSize, SMALLEST_WINDOW } from "../../matrix/open-screen.ts";
import { runChecks } from "../../matrix/run-checks.ts";
import { DRAWING_CHECKS, loadBrowserChecks } from "../../matrix/screen-checks.ts";
import { readerOf } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { setWindow } from "../../support/windows.ts";
import { openBook, openShelfWithBook, turnOnFullDisk } from "./open-book.ts";

test.use({ locale: "bg" }); // the longer words

for (const look of LOOKS) {
  // The largest letters in the smallest window: the note may not take all of the page, nor push the way out of the window.
  for (const size of [100, 200]) {
    test(`a note over a book, ${look}, text at ${String(size)} %`, async ({ page }) => {
      await setWindow(page, SMALLEST_WINDOW.shape);
      await openShelfWithBook(page);
      await page.evaluate((one) => (document.documentElement.dataset["look"] = one), look);
      await setTextSize(page, size);
      await openBook(page);
      await turnOnFullDisk(page);
      const reader = readerOf(page);
      const pages = await reader.locator("[data-book-pages]").boundingBox();
      expect(pages?.height).toBeGreaterThan(SMALLEST_WINDOW.shape.height / 4);
      await expect(reader.getByRole("button")).toBeInViewport({ ratio: 1 });
      await loadBrowserChecks(page);
      await runChecks(DRAWING_CHECKS, reader, `text at ${String(size)} %`);
    });
  }
}
